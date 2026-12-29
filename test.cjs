global.makeRedactor=require('./extension/core.js');
const assert=require('node:assert/strict'), events={}, sent=[];
global.window={addEventListener:(k,f)=>events[k]=f};
global.location={pathname:'/c/test',href:'https://chatgpt.com/c/test'};
global.HTMLTextAreaElement=class {set value(s){this.v=s} get value(){return this.v}};
const e=Object.assign(new HTMLTextAreaElement(),{tagName:'TEXTAREA',focus(){},dispatchEvent(){},querySelector(){},contains:t=>t===e});
function trigger(type,key='Enter',shiftKey=false){
 let blocked=false;
 events[type]({type,key,shiftKey,target:type==="submit"?{contains:t=>t===e}:e,composedPath:()=>[b],cancelable:true,preventDefault(){blocked=true},stopImmediatePropagation(){}});
 return blocked
}
const b={click(){if(!trigger('click')&&!trigger('submit'))sent.push(e.value)}};
global.document={querySelector:q=>q.startsWith('#')?e:b,createElement:()=>({style:{}}),body:{append(){}}};
require('./extension/guard.js');
(async()=>{
for(const [input,expected,kind] of [
 ['a@example.com a@example.com','[Email_1] [Email_1]','click'],
 ['password=demo123 a@example.com','password=[Secret_1] [Email_1]','keydown'],
 ['+1 202-555-0100','[Phone_1]','submit'],
 ['hello','hello','click'],
 ['[Email_1]','[Email_1]','keydown']]){
 e.value=input;
 const n=sent.length;
 assert(trigger(kind));assert(trigger(kind));
 await new Promise(r=>setTimeout(r,110));
 assert.deepEqual(sent.slice(n),[expected])
}
assert(!trigger('keydown','Enter',true));
e.value='b@example.com';trigger('click');e.value='changed';
await new Promise(r=>setTimeout(r,110));assert.equal(sent.length,5);
window.prompt=()=>"1";
const delay=global.setTimeout;global.setTimeout=(cb,ms)=>delay(cb,ms).unref();
e.value="Alice emailed alice@example.com";
events.keydown({type:"keydown",isTrusted:true,altKey:true,shiftKey:true,code:"KeyK",target:e,preventDefault(){},stopImmediatePropagation(){}});
global.setTimeout=delay;trigger("click");await new Promise(r=>delay(r,110));assert.equal(sent.at(-1),"Alice emailed [Email_3]");
e.value="Alice emailed alice@example.com";trigger("keydown");await new Promise(r=>delay(r,110));assert.equal(sent.at(-1),"[Person_1] emailed [Email_3]");
console.log('PASS: 7 single submissions including exception and reset, repeated gestures suppressed, newline preserved, stale draft blocked')
})();
