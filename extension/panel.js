'use strict';
const get=id=>document.getElementById(id);
const draft=get('draft'),result=get('result'),copy=get('copy'),count=get('count');
function update(){
 result.value='';copy.disabled=true;
 try{
  const scan=makeRedactor(),r=scan(draft.value,'local');
  if(scan(r.text,'local').n)throw Error();
  result.value=r.text;
  count.textContent=r.n?Object.entries(r.summary).map(([k,v])=>k+' × '+v).join(' · '):draft.value?'No matches found. Check for missed details.':'Review the preview before copying.';
  copy.disabled=!r.text.trim()
 }catch{count.textContent='Check quoted values and keep drafts under 40,000 characters.'}
}
draft.oninput=update;
get('sample').onclick=()=>{if(draft.value&&!confirm('Replace your current draft?'))return;draft.value='Compare alice@example.com with bob@example.com.\nPassword="synthetic demo value"';update()};
get('clear').onclick=()=>{draft.value='';update();draft.focus()};
copy.onclick=async()=>{try{await navigator.clipboard.writeText(result.value);count.textContent='Preview copied to your clipboard.'}catch{result.select();count.textContent='Press Ctrl+C or ⌘C to copy the selection.'}};
