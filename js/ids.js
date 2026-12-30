/* ============ READABLE IDS (v5.3.0, agreed 29 Dec 2026) ============
   Every client gets a short code made from its name (MOMAH, IMSIU, HEF), unique across the hub and never reused.
   Everything else counts up under that code:
     client CL-<code> · lead LD-<code>-01 · engagement EN-<code>-01 · partner PT-<code> · partner deal PT-<code>-D01
     action / follow-up <code>-A001 · activity <code>-M001 · risk <code>-R001 · decision <code>-D001 · requirement <code>-Q001
   A record whose client has no code yet falls back to the older format, so nothing is ever left without an ID.
   v5.4.0: existing records get readable codes too (recodePlan / recodeApply). The database document IDs never change;
   only the visible code does, and the old code is kept as legacyCode so a search for it still finds the record. */
const ID_STOP=new Set(['al','el','the','of','and','for','co','company','ltd','llc','group','inc','est']);
const codeOk=c=>/^[A-Z][A-Z0-9]{1,7}$/.test(String(c||''));
/* v5.5.0 client code rule (Mahmoud, 30 Dec 2026):
   first letter of the first word + first two letters of the second word (Noor Khoy → NKH, AL Faisal Academy → AFA);
   if taken: first letter of the first word + first and last letters of the second word (Noor Khoy → NKY);
   still taken: a number is added (codeUnique). One-word names: first three letters. */
const CODE_SKIP=new Set(['the','of','and','for']); /* 'AL' is kept: AL Faisal Academy → AFA */
const codeWords=name=>String(name||'').replace(/\(.*?\)/g,' ').replace(/[^A-Za-z0-9\s-]/g,' ').split(/[\s-]+/).filter(x=>x&&!CODE_SKIP.has(x.toLowerCase()));
function codeSuggest(name,taken){const w=codeWords(name);if(!w.length)return 'CL';
  if(w.length===1)return w[0].slice(0,3).toUpperCase();
  const a=(w[0][0]+w[1].slice(0,2)).toUpperCase();
  const used=taken||(typeof codesInUse==='function'?codesInUse():new Set());
  if(!used.has(a)||w[1].length<2)return a;
  const b=(w[0][0]+w[1][0]+w[1][w[1].length-1]).toUpperCase();
  return used.has(b)?a:b}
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

/* ---- v5.4.0: readable codes for records created before 5.3.0 ----
   recodePlan({accountId:'AFA',...}) works out every old → new code, oldest record first, without writing anything.
   recodeApply(plan) writes them (Leadership only): a full backup goes to the audit trail first, then one audit entry
   lists every change. Document IDs are untouched. */
function recodePlan(map){const rows=[],ts=x=>String(x.createdAt||x.at||x.d||x.updatedAt||'');
  const byAcc=accId=>Object.values(ENG).filter(e=>e.accountId===accId).sort((a,b)=>ts(a).localeCompare(ts(b)));
  Object.entries(map).forEach(([accId,code])=>{const a=ACC[accId];if(!a||!codeOk(code))return;code=code.toUpperCase();
    if(a.code!==code)rows.push({col:'accounts',id:accId,label:a.name,old:a.code?'CL-'+a.code:'—',now:'CL-'+code,set:{code}});
    const es=byAcc(accId),ls=LEADS.filter(l=>es.some(e=>e.id===l.id)||l.id===a.leadId).sort((x,y)=>ts(x).localeCompare(ts(y)));
    ls.forEach((l,i)=>{const c='LD-'+code+'-'+pad(i+1,2);if(l.code!==c||l.clientCode!==code)rows.push({col:'leads',id:l.id,label:l.org||'',old:l.code||l.id,now:c,set:{code:c,clientCode:code,legacyCode:l.code||l.id}})});
    es.forEach((e,i)=>{const c='EN-'+code+'-'+pad(i+1,2);if(e.code!==c)rows.push({col:'engagements',id:e.id,label:e.name||'',old:e.code||e.id,now:c,set:{code:c,legacyCode:e.code||''}})});
    const eIds=new Set(es.map(e=>e.id));
    [['actions','A',typeof ACTIONS!=='undefined'?ACTIONS:[]],['risks','R',typeof RISKS!=='undefined'?RISKS:[]],['decisions','D',typeof DECS!=='undefined'?DECS:[]],['requirements','Q',typeof REQS!=='undefined'?REQS:[]]].forEach(([col,k,arr])=>{
      arr.filter(x=>eIds.has(x.engagementId||x.clientId)||(x.engagements||[]).some(id=>eIds.has(id))).sort((x,y)=>ts(x).localeCompare(ts(y))).forEach((x,i)=>{const c=code+'-'+k+pad(i+1,3);
        if(x.code!==c)rows.push({col,id:x.id,label:x.title||'',old:x.code||x.id,now:c,set:{code:c,legacyCode:x.code||''}})})})});
  return rows}
async function recodeApply(rows){if(!isAdmin())throw new Error('Leadership only');if(!rows.length)return 0;
  const snap={};for(const r of rows){const d=await DB.collection(r.col).doc(r.id).get();snap[r.col+'/'+r.id]=d.exists?d.data():null}
  const bk=await DB.collection('audit').add({at:nowIso(),byUid:ME.id,byName:myName(),entity:'backup',entityId:'recode-v5.4.0',accountId:'',engagementId:'',summary:'Backup before readable-ID update (v5.4.0)',snapshot:JSON.stringify(snap),changes:[]});
  let n=0;for(const r of rows){const ref=DB.collection(r.col).doc(r.id),d=snap[r.col+'/'+r.id];if(!d)continue;
    if(['accounts','engagements','leads'].includes(r.col)){const body=JSON.parse(d.json||'{}');Object.assign(body,r.set);await ref.update({json:JSON.stringify(body),updatedAt:nowIso(),updatedBy:ME.id})}
    else{await ref.update({...r.set,updatedAt:nowIso(),updatedBy:ME.id})}n++}
  await DB.collection('audit').add({at:nowIso(),byUid:ME.id,byName:myName(),entity:'recode',entityId:'recode-v5.4.0',accountId:'',engagementId:'',summary:`Readable IDs given to ${n} existing records (backup ${bk.id})`,changes:rows.map(r=>({f:r.col+'/'+r.id,prev:String(r.old),next:String(r.now)}))});
  return n}
