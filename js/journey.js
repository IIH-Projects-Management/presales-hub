/* v5.2.0 — One client journey (agreed 29 Dec 2026).
   Sales stages run on the lead; after a win the engagement continues with Technical scope & readiness, then Handover / closure.
   Display only: saved engagement stages are NEVER rewritten. Each old engagement stage is shown under its journey name.
   Option A: the client's evaluation is two checklist points inside Negotiation, ticked by the PM on the engagement (no prices). */
const J_POST=[['techscope','Technical scope & readiness','النطاق الفني والجاهزية'],['handover','Handover / closure','التسليم / الإغلاق']];
const ENG_J={intake:'new',planning:'contacted',discovery:'discovery',demo:'demo',alignment:'scope',evaluation:'negotiation',scope:'techscope',handover:'handover'};
const J_ENG={techscope:'scope',handover:'handover'};
const NEG_CHECK=[['clar','Client clarifications answered','الإجابة على إيضاحات العميل'],['dec','Client decision or feedback recorded','تسجيل قرار العميل أو ملاحظاته']];
function journeySteps(){return [...STAGES.filter(s=>s.id!=='lost').map(s=>[s.id,s.en,s.ar]),...J_POST]}
const jName=id=>{const s=journeySteps().find(x=>x[0]===id);return s?L(s[1],s[2]):id==='lost'?L('Lost','لم تنجح'):id};
function engOfLead(l){if(typeof ENG==='undefined'||!l)return null;return ENG[l.id]||ENG['E'+l.id]||Object.values(ENG).find(e=>e.leadId===l.id)||null}
function leadOfEng(e){if(typeof LEADS==='undefined'||!e)return null;return LEADS.find(l=>l.id===e.leadId||l.id===e.id||'E'+l.id===e.id)||null}
/* where the client is on the journey */
function journeyPos(e,l){
  const sales=l?l.stage:(e&&e.salesStage)||null;
  if(sales==='lost')return 'lost';
  if(sales&&sales!=='won')return sales;
  const es=e?ENG_J[curStage(e)]:null;
  if(e&&e.outcome&&e.outcome!=='active')return 'handover';
  if(sales==='won')return es==='handover'||es==='techscope'?es:'won';
  return es||'new';
}
function techDays(e){if(!e)return null;const le=[...(e.stageLog||[])].reverse().find(x=>x.stage==='scope'&&x.enteredAt);return le?daysSince(le.enteredAt):null}
/* when the saved delivery step is already Client evaluation, its own exit criteria ARE the two points: one list, no duplicate */
const negOnCrit=e=>e&&curStage(e)==='evaluation';
const negDone=e=>{if(!e)return 0;if(negOnCrit(e)){const le=[...(e.stageLog||[])].reverse().find(x=>x.stage==='evaluation'&&!x.exitedAt)||{checks:{}};return Object.values(le.checks||{}).filter(c=>c&&c.s).length}return NEG_CHECK.filter(([k])=>e.negCheck&&e.negCheck[k]&&e.negCheck[k].s).length};
async function negSet(id,k,on){const e=clone(ENG[id]);e.negCheck=e.negCheck||{};e.negCheck[k]=on?{s:'done',by:myName(),at:nowIso()}:null;
  if(await saveSafe(saveEng,e)){const c=NEG_CHECK.find(x=>x[0]===k);audit('engagement',id,`${L('Negotiation checklist','قائمة التفاوض')} — ${L(c[1],c[2])}: ${on?L('done','تم'):L('reopened','أعيد فتحه')}`,[],ctxOf(id))}}
function negCard(e,ed){return `<div class="card neg-card"><h3 class="h3s">${L('Negotiation · client evaluation','التفاوض · تقييم العميل')} <span class="small muted">${negDone(e)}/${NEG_CHECK.length}</span></h3>
  <p class="small muted" style="margin:0 0 6px">${L('The account manager agrees the terms; the delivery team answers the client\'s questions. Tick each point when it is done.','يتفق مدير الحساب على الشروط، ويجيب فريق التنفيذ على أسئلة العميل. حدّد كل نقطة عند إنجازها.')}</p>
  ${NEG_CHECK.map(([k,en,ar])=>{const c=e.negCheck&&e.negCheck[k];return `<label class="crit"><input type="checkbox" ${c&&c.s?'checked':''} ${ed?`onchange="negSet('${e.id}','${k}',this.checked)"`:'disabled'}> ${L(en,ar)}${c&&c.s?` <span class="small muted">· ${esc(c.by||'')} ${esc(String(c.at||'').slice(0,10))}</span>`:''}</label>`}).join('')}</div>`}
/* journey path on the engagement record; the detailed delivery steps stay available underneath */
function journeyBar(e,l,ed){
  const pos=journeyPos(e,l),steps=journeySteps(),pi=steps.findIndex(s=>s[0]===pos),won=pos==='won'||J_POST.some(p=>p[0]===pos);
  const sb=stageBar(e,ed),cut=sb.indexOf('<div class="card stage-card">'),stepper=cut>0?sb.slice(0,cut):'',card=cut>0?sb.slice(cut):sb;
  const canPost=ed&&won;
  const path=`<ol class="path" aria-label="${L('Client journey','رحلة العميل')}">${steps.map(([id,en,ar],i)=>{const done=pos!=='lost'&&pi>i,on=pos===id,post=!!J_ENG[id];
    return `<li><button type="button" class="${done?'done':''} ${on?'on':''} ${post?'post':''} ${PB_REC==='E'+e.id&&PB_SEL===id?'sel':''}" ${on?'aria-current="step"':''} onclick="pbView('${id}','E${e.id}')">${esc(L(en,ar))}</button></li>`}).join('')}
    ${pos==='lost'?`<li><button type="button" class="lost on" disabled>✕ ${L('Lost','لم تنجح')}</button></li>`:''}</ol>`;
  let keyTxt;
  if(pos==='techscope'){const d=techDays(e),lv=tLevel('techscope',d);keyTxt=`<div><small>${L('Days in stage','أيام في المرحلة')}</small><b style="color:${T_LV[lv][1]}">${d==null?'—':d} · ${L(...T_LV[lv][2]).toLowerCase()}</b></div>`}
  else if(pos==='handover')keyTxt=`<div><small>${L('Clock','المؤقت')}</small><b>${L('Stopped at handover or closure','توقف عند التسليم أو الإغلاق')}</b></div>`;
  else if(pos==='won')keyTxt=`<div><small>${L('Sales','المبيعات')}</small><b style="color:#1E8E5A">${L('Won','تم الفوز')}</b></div>`;
  else keyTxt=`<div><small>${L('Sales stage','مرحلة المبيعات')}</small><b>${esc(jName(pos))}</b></div>`;
  const guide=pos==='won'?L('Won. Start Technical scope & readiness to begin delivery.','تم الفوز. ابدأ النطاق الفني والجاهزية لبدء التنفيذ.'):pos==='techscope'?L('Validate scope, assumptions and dependencies, then hand over or close.','تحقق من النطاق والافتراضات والاعتماديات، ثم سلّم أو أغلق.'):pos==='handover'?L('Record the outcome; the clock has stopped.','سجّل النتيجة؛ توقف المؤقت.'):L('Sales stages are moved on the lead by the account manager. Keep this engagement\'s delivery checklist up to date below.','تُنقل مراحل المبيعات من الفرصة بواسطة مدير الحساب. حدّث قائمة التنفيذ لهذا الارتباط أدناه.');
  const nx=canPost?(pos==='won'?['techscope']:pos==='techscope'?['handover']:null):null;
  return `${path}<div class="card pathkey">${keyTxt}<p><b>${L('Guidance for this stage','إرشاد لهذه المرحلة')}:</b> ${guide}</p><div class="pk-act">${nx?`<button class="btn primary" onclick="stageForm('${e.id}','${J_ENG[nx[0]]}',[])">${L('Move to','انقل إلى')} ${esc(jName(nx[0]))} →</button>`:''}</div></div>
   ${pos==='lost'?'':playbook(pbSel('E'+e.id,pos),{l,e,cur:pos,onLead:false,ed,com:canLeadsRead()&&!!l})}
   ${pos==='negotiation'&&!negOnCrit(e)?negCard(e,ed):''}
   <details class="dsteps"><summary>${L('Delivery steps and exit criteria','خطوات التنفيذ ومعايير الخروج')} · <b>${esc(L(stageOf(curStage(e)).en,stageOf(curStage(e)).ar))}</b> <span class="muted">(${L('shown in the journey as','تظهر في الرحلة باسم')} ${esc(jName(ENG_J[curStage(e)]||'new'))})</span></summary>${stepper}</details>${card}`;
}
/* the lead stage is copied to its engagement so the delivery team sees the journey without seeing any prices */
async function journeyMirror(l){try{const e=engOfLead(l);if(!e||e.salesStage===l.stage||typeof isOps!=='function'||!isOps())return;const x=clone(e);x.salesStage=l.stage;await saveEng(x)}catch(err){console.warn('journey mirror',err)}}
