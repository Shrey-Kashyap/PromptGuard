'use strict';
// Tiny multinomial naive Bayes baseline. Training examples are synthetic.
// Only proposes extra masks. Never overrides another detector.
const likelyPersonal=(()=>{
 const classes=[
  ['install package','upgrade library','deploy service','compile module','update software','debug function','import package','release version'],
  ['contact client','call patient','notify customer','invite employee','email colleague','contact applicant','notify recipient','call manager']
 ].map(rows=>{
  const counts=new Map();
  for(const word of rows.join(' ').split(' ')) counts.set(word,(counts.get(word)||0)+1);
  return counts
 });
 return context=>{
  let odds=1;
  for(const w of context.toLowerCase().match(/[a-z]+/g)||[])
   odds*=((classes[1].get(w)||0)+1)/((classes[0].get(w)||0)+1);
  return odds>=2
 }
})();
function makeRedactor(){
 let scope, map, counts;
 return function mask(text,context=location.pathname,keep=null){
  if(text.length>40000) throw Error('Limit exceeded');
  if(context!==scope || !map){scope=context;map=new Map();counts={}}
  const rules=[
   ['Person',/\b(?:[Nn]ame|[Pp]atient|[Cc]ustomer|[Ee]mployee|[Ff]rom|[Tt]o|[Aa]ssigned to|[Mm]y name is)\b["']?[ \t]*[:=]?[ \t]*["']?([A-Z][a-z'-]{1,30}(?:[ \t]+[A-Z][a-z'-]{1,30}){0,3})\b/g],
   ['Person',/\b([A-Z][a-z'-]{1,30}(?: [A-Z][a-z'-]{1,30})?)\s*(?=(?:emailed|called|replied|reported|paid|sent)\b)/g],
   ['DOB',/\b(?:dob|date of birth|born on)["']?\s*[:=]?\s*["']?(\d{1,4}[./-]\d{1,2}[./-]\d{2,4})\b/gi],
   ['ID',/\b(?:customer[ _-]?id|employee[ _-]?id|patient[ _-]?id|tracking number|mrn|account number|passport)["']?\s*[:=#]\s*["']?([\w-]+)/gi],
   ['Address',/\b(?:shipping address|address|ship to)["']?\s*[:=]\s*["']?([^\n;"|]{2,180})/gi],
   ['Location',/(?<!\d)-?\d{1,2}\.\d{4,},\s*-?\d{1,3}\.\d{4,}\b/g],
   ['IP',/\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
   ['ID',/\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b/g],

   ['Secret',/-----BEGIN [\w ]*PRIVATE KEY-----[\s\S]*?(?:-----END [\w ]*PRIVATE KEY-----|$)/g],
   ['Secret',/\bBearer[ \t]+([^\s"',;]+)/gi],
   ['Secret',/\b(?:password|passwd|api[_-]?key|access[_-]?token|secret|token|client_secret|pwd)["']?\s*[:=]\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;}]+)/gi],
   ['Secret',/\b(?:sk-[\w-]{12,}|github_pat_[\w-]{12,}|gh[pousr]_[\w]{16,}|eyJ[\w-]+\.[\w-]+\.[\w-]+)/g],
   ['Email',/[\w.+%-]{1,100}@[\w.-]+\.[A-Za-z]{2,}/g],
   ['PAN',/\b[A-Z]{5}\d{4}[A-Z]\b/g],
   ['ID',/\b\d{3}-\d{2}-\d{4}\b/g],
   ['Card',/(?<!\w)\d(?:[ -]?\d){15,18}(?!\w)/g],
   ['Phone',/(?<!\w)\+?\d(?:[ ().-]*\d){9,14}(?!\w)/g]
  ];
  const matches=[], secrets=new Map(), summary={};
  for(const [type,re] of rules) for(const m of text.matchAll(re)){
   let value=m[1]||m[0], end=m.index+m[0].lastIndexOf(value)+value.length,start=end-value.length;
   if(m[1] && /^["']/.test(value)){
    if(value.length<2||value.at(-1)!==value[0])throw Error('Incomplete quoted value');
    start++;end--;value=value.slice(1,-1)
   }
   if(/^\[\w+_\d+\]$/.test(value)||!value||/^\[Secret_\d+\]$/.test(value))continue;
   if(type==='Person' && /^(?:ID|Id|Name|Support|Service|Portal|Address|Number|Date|The|This|From|To|Customer|User|Patient|Employee)$/.test(value))continue;
   matches.push({start,end,type})
  }
  for(const m of text.matchAll(/\b([A-Za-z]+(?: [a-z]+){0,2}) ([A-Z][a-z]+ [A-Z][a-z]+)\b/g)){
   if(likelyPersonal(m[1])){
    const end=m.index+m[0].length;
    matches.push({start:end-m[2].length,end,type:'Person'})
   }
  }
  // Propagate only exact full strings from this draft, preserving role labels.
  const names=new Set(matches.filter(m=>m.type==='Person').map(m=>text.slice(m.start,m.end)));
  if(names.size>100)throw Error('Too many names');
  for(const name of names){
   for(let i=text.indexOf(name);i>=0;i=text.indexOf(name,i+name.length)){
    if(!/[\w@.]/.test(text[i-1]||'')&&!/[\w@]/.test(text[i+name.length]||''))matches.push({start:i,end:i+name.length,type:'Person'})
   }
  }
  matches.sort((a,b)=>a.start-b.start||b.end-a.end);
  const ranges=[];
  for(const item of matches){
   const last=ranges.at(-1);
   if(last&&item.start<last.end){
    last.end=Math.max(last.end,item.end);
    if(item.type==='Secret'||(item.type!=='Person'&&last.type==='Person'))last.type=item.type;
   }else ranges.push(item)
  }
  const people=ranges.filter(x=>x.type==='Person');
  let cursor=0,out='',kept=null;
  
  for(const {start,end,type} of ranges){
   if(type==='Person'&&keep?.start===start&&keep.end===end){
    const offset=out.length+start-cursor;
    kept={start:offset,end:offset+end-start};
    continue
   }
   const key=type+text.slice(start,end),store=type==='Secret'?secrets:map;
   if(!store.has(key)){
    let token;
    do{counts[type]=(counts[type]||0)+1;token='['+type+'_'+counts[type]+']'}while(text.includes(token));
    store.set(key,token);
    if(store.size>2000)store.delete(store.keys().next().value)
   }
   summary[type]=(summary[type]||0)+1;
   out+=text.slice(cursor,start)+store.get(key);
   cursor=end
  }
  return {text:out+text.slice(cursor),n:ranges.length-Number(!!kept),summary,people,kept}
 }
}
if(typeof module!=='undefined')module.exports=makeRedactor;
