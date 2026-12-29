(()=>{
'use strict';
let busy=false,replay=null,status;
let approval;
function review(e){
 approval=null;
 const raw=read(e), people=mask(raw).people;
 if(!people.length)return show('No eligible names detected');
 const labels=people.map(({start,end},i)=>(i+1)+'. '+raw.slice(start,end)+' (position '+(start+1)+')');
 const index=Number(window.prompt('Keep one name for the next send. Enter its number or cancel to mask all.\n'+labels.join('\n')))-1;
 if(!people[index])return show('No exception selected');
 const ticket={e,raw,url:location.href,span:people[index],expires:Date.now()+60000};
 approval=ticket;
 setTimeout(()=>{if(approval===ticket){approval=null;show('Name exception expired')}},60000);
 show('One name will stay visible · edit to cancel')
}
window.addEventListener('input',()=>{if(approval){approval=null;show('Name exception cleared')}},true);
window.addEventListener('pagehide',()=>{approval=null});
const mask=makeRedactor();
function show(msg){
 if(!status){status=document.createElement('div');status.role='status';status.style.cssText='position:fixed;bottom:6px;left:8px;z-index:2147483647;background:#153c38;color:white;padding:5px 10px;border-radius:12px;font:12px system-ui;pointer-events:none';document.body.append(status)}
 status.textContent='PromptGuard · '+msg
}
const editor=()=>document.querySelector('#prompt-textarea');
const button=()=>document.querySelector('button[data-testid="send-button"]');
const read=e=>e.value??e.innerText;
function intercept(ev){
 const e=editor(), b=button();
 if(ev.type==='keydown'){
 if(ev.isTrusted&&ev.altKey&&ev.shiftKey&&ev.code==='KeyK'&&e?.contains(ev.target)&&!busy){
  ev.preventDefault();ev.stopImmediatePropagation();
  try{review(e)}catch{show('Review unavailable')}
  return
 }
 if(!e||!e.contains(ev.target)||ev.key!=='Enter'||ev.shiftKey||ev.altKey||ev.isComposing||ev.keyCode===229)return
 }else if(ev.type==='click'){
 if(!b||!ev.composedPath().includes(b))return
 }else if(!e||!ev.target.contains(e))return;
 if(replay&&replay.b===b&&e===replay.e&&read(e)===replay.text&&location.href===replay.url&&replay.allowed.delete(ev.type))return;
 ev.preventDefault();ev.stopImmediatePropagation();
 if(busy||ev.repeat)return;
 if(!b||!e||b.disabled||!ev.cancelable)return show('Cannot verify send. Check draft.');
 busy=true;
 process(e,b,location.href).catch(()=>show('Check draft and submission status before retrying')).finally(()=>{replay=null;busy=false})
}
async function process(e,b,url){
 const raw=read(e);
 if(!raw.trim()||raw.length>40000||e.querySelector('img,[contenteditable=false]'))return show('Paused · use plain text under 40k characters');
 const ticket=approval;
 approval=null;
 const span=ticket?.e===e&&Date.now()<ticket.expires&&ticket.raw===raw&&ticket.url===url?ticket.span:null;
 const {text,n,kept}=mask(raw,location.pathname,span);
 if(n && mask(text,location.pathname,kept).n) return show('Paused · review overlapping matches');
 if(n){
 e.focus();
 if(e.tagName==='TEXTAREA'){
 Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,text);
 e.dispatchEvent(new Event('input',{bubbles:true}))
 }else{
 const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r);
 if(!document.execCommand('insertText',false,text))return show('Paused · could not replace draft')
 }
 await new Promise(resolve=>setTimeout(resolve,80))
 }
 if(editor()!==e||button()!==b||b.disabled||read(e)!==text||location.href!==url)return show('Paused · draft changed. Review before retrying');
 replay={e,b,url,text,allowed:new Set(['click','submit'])};
 try{b.click()}finally{replay=null}
 show(kept?'One name kept · send attempted':n?n+' masked · send attempted':'No matches · send attempted')
}
for(const type of ['keydown','click','submit'])window.addEventListener(type,intercept,true);
if(typeof MutationObserver!=='undefined'){
 let previous;
 function refresh(){
  const state=!editor()?'Composer unavailable':button()?'Send detected · text only':'Waiting for Send';
  if(state!==previous){previous=state;show(state)}
 }
 window.addEventListener('DOMContentLoaded',()=>{
  refresh();
  new MutationObserver(refresh).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-testid']})
 });
}
})();
