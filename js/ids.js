/* ============ READABLE IDS (v5.3.0, agreed 29 Dec 2026) ============
   Every client gets a short code made from its name (MOMAH, IMSIU, HEF), unique across the hub and never reused.
   Everything else counts up under that code:
     client CL-<code> · lead LD-<code>-01 · engagement EN-<code>-01 · partner PT-<code> · partner deal PT-<code>-D01
     action / follow-up <code>-A001 · activity <code>-M001 · risk <code>-R001 · decision <code>-D001 · requirement <code>-Q001
   Records created before 5.3.0 keep their stored IDs and codes. A record whose client has no code yet falls back to the
   older format, so nothing is ever left without an ID. */
const ID_STOP=new Set(['al','el','the','of','and','for','co','company','ltd','llc','group','inc','est']);
const codeOk=c=>/^[A-Z][A-Z0-9]{1,7}$/.test(String(c||''));
function codeSuggest(name){
  const w=String(name||'').replace(/\(.*?\)/g,' ').replace(/[^A-Za-z0-9\s-]/g,' ').split(/[\s-]+/).filter(x=>x&&!ID_STOP.has(x.toLowerCase()));
  if(!w.length)return 'CL';
  if(w.length===1)return w[0].slice(0,5).toUpperCase();
  const ini=w.map(x=>x[0]).join('').toUpperCase();
  return (ini.length>=3?ini:(w[0].slice(0,3)+w.slice(1).map(x=>x[0]).join('')).toUpperCase()).slice(0,6)}
/* every code in use: client accounts, partners and leads that carry one */
function codesInUse(exceptAcc,exceptPartner){const s=new Set();
  Object.values(typeof ACC!=='undefined'?ACC:{}).forEach(a=>{if(a.code&&a.id!==exceptAcc)s.add(String(a.code).toUpperCase())});
  Object.values(typeof PARTNERS!=='undefined'?PARTNERS:{}).forEach(p=>{if(p.code&&p.id!==exceptPartner)s.add(String(p.code).toUpperCase())});
  (typeof LEADS!=='undefined'?LEADS:[]).forEach(l=>{if(l.clientCode&&!(exceptAcc&&ACC[exceptAcc]&&ACC[exceptAcc].code===l.clientCode))s.add(String(l.clientCode).toUpperCase())});
  return s}
function codeUnique(base,exceptAcc,exceptPartner){base=String(base||'CL').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7)||'CL';if(!/^[A-Z]/.test(base))base='C'+base;
  const used=codesInUse(exceptAcc,exceptPartner);if(!used.has(base)&&base.length>=2)return base;
  for(let n=2;n<999;n++){const c=(base.slice(0,6)+n);if(!used.has(c))return c}return base+Date.now().toString().slice(-3)}
const codeTaken=(c,exceptAcc,exceptPartner)=>codesInUse(exceptAcc,exceptPartner).has(String(c||'').toUpperCase());
const pad=(n,w)=>String(n).padStart(w,'0');
/* the next number after the highest one already used for this code and kind */
function seqNext(prefix,list,width){const re=new RegExp('^'+prefix.replace(/[-]/g,'\\-')+'(\\d+)$');let max=0;
  list.forEach(x=>{const m=re.exec(String(x||''));if(m)max=Math.max(max,+m[1])});return prefix+pad(max+1,width)}
const clientCodeOf=accountId=>{const a=typeof ACC!=='undefined'&&ACC[accountId];return a&&codeOk(a.code)?a.code:''};
const leadCodes=()=>(typeof LEADS!=='undefined'?LEADS:[]).map(l=>l.id);
const engCodes=()=>Object.values(typeof ENG!=='undefined'?ENG:{}).map(e=>e.code);
const actCodes=()=>Object.values(typeof ENG!=='undefined'?ENG:{}).flatMap(e=>(e.activities||[]).map(a=>a.code));
const REC_KIND={A:()=>ACTIONS,M:null,R:()=>RISKS,D:()=>DECS,Q:()=>REQS};
/* readable code for a new action, activity, risk, decision or requirement of a client; older format if the client has no code */
function recCode(kind,accountId,legacy){const c=clientCodeOf(accountId);if(!c)return mkCode(legacy);
  const list=kind==='M'?actCodes():(REC_KIND[kind]?REC_KIND[kind]()||[]:[]).map(x=>x.code);return seqNext(c+'-'+kind,list,3)}
const isReadable=code=>/^[A-Z][A-Z0-9]{1,7}-[AMRDQ]\d{3,}$/.test(String(code||''));
/* write a new record under its readable code; if that code was taken a moment ago by someone else, take the next one */
async function addReadable(col,doc,kind){
  if(!isReadable(doc.code)){const r=await DB.collection(col).add(doc);return r.id}
  for(let i=0;i<5;i++){const ref=DB.collection(col).doc(doc.code);let ex=false;try{ex=(await ref.get()).exists}catch(e){ex=false}
    if(!ex){await ref.set(doc);return doc.code}
    const m=/^(.*-[A-Z])(\d+)$/.exec(doc.code);doc.code=m[1]+pad(+m[2]+1,m[2].length)}
  const r=await DB.collection(col).add(doc);return r.id}
const leadIdFor=code=>seqNext('LD-'+code+'-',leadCodes(),2);
const engCodeFor=code=>seqNext('EN-'+code+'-',engCodes(),2);
/* client code field used on the lead and account forms */
function codeField(val,ed,oninput,hint){return `<div class="field"><label>${L('Client code','رمز العميل')} <span class="small muted">${L('used in every ID, e.g. LD-','يُستخدم في كل المعرّفات، مثل LD-')}${esc(val||'CODE')}-01</span></label>
  ${ed?`<input class="txt" dir="ltr" maxlength="8" value="${esc(val||'')}" style="text-transform:uppercase;max-width:200px" oninput="${oninput}">${hint?`<small class="muted">${hint}</small>`:''}`:`<div class="ro"><b>${esc(val||'—')}</b></div>`}</div>`}
