/* ============ PIPELINE: stage timers, board, client accounts not yet promoted (v5.2.0) ============
   Each stage has a timer counted from the day the account or lead entered it:
   green = on track, orange = follow up, red = action needed. Won, lost and "not promoted" stop the clock.
   Starting numbers come from the agreed board design; Leadership can change them in Portal settings → Stage timers.
   Timers are stored inside the existing config/stages record (no new collection, no rules change). */
const TIMER_DEFAULTS={account:[14,24],new:[10,19],contacted:[10,19],discovery:[40,54],demo:[40,54],scope:[40,54],proposal:[7,14],negotiation:[7,14],techscope:[14,29]};
const TIMER_ROWS=[['account','Client account (not yet promoted)','حساب عميل (لم يُرقَّ بعد)'],...['new','contacted','discovery','demo','scope','proposal','negotiation'].map(id=>[id,null,null]),['techscope','Technical scope & readiness (after a win)','النطاق الفني والجاهزية (بعد الفوز)']];
const timers=()=>({...TIMER_DEFAULTS,...((typeof STAGECFG!=='undefined'&&STAGECFG&&STAGECFG.timers)||{})});
const T_LV={green:['#E8F6EE','#1E8E5A',['On track','على المسار']],orange:['#FFF3E0','#B26A00',['Follow up','تحتاج متابعة']],red:['#FDECEA','#C0392B',['Action needed','يلزم إجراء']],grey:['#F1F1F4','#6E6A7C',['Closed','مغلقة']]};
function tLevel(key,days){const t=timers()[key];if(!t||days==null||isNaN(days))return 'grey';return days<=t[0]?'green':days<=t[1]?'orange':'red'}
function tRange(key){const t=timers()[key];if(!t)return '';return L(`Green 0–${t[0]}d · Orange ${t[0]+1}–${t[1]}d · Red ${t[1]+1}d+`,`أخضر 0–${t[0]} يوم · برتقالي ${t[0]+1}–${t[1]} · أحمر ${t[1]+1}+`)}
function daysSince(iso){if(!iso)return null;const t=Date.parse(String(iso).length===10?iso+'T00:00:00':iso);if(isNaN(t))return null;return Math.max(0,Math.floor((Date.now()-t)/864e5))}
/* date the lead entered its current stage: the latest "Stage changed: … → <stage>" note, otherwise the day it was created */
function leadStageSince(l){const s=(typeof STAGES!=='undefined'?STAGES:[]).find(x=>x.id===l.stage);if(!s)return l.createdAt||'';
  const hit=(l.activities||[]).filter(a=>/^(Stage changed|تغيّرت المرحلة)/.test(a.text||'')&&(String(a.text).endsWith('→ '+s.en)||String(a.text).endsWith('→ '+s.ar))).map(a=>a.d).sort().pop();
  return hit||(l.createdAt||'').slice(0,10)}
const leadDays=l=>daysSince(leadStageSince(l));
/* an account is promoted once it has a lead or an engagement */
/* v5.4.0: promotion means a lead, and only a lead. An account with engagements but no lead is still a client account. */
const accPromoted=a=>!!(a&&(a.leadId||(typeof LEADS!=='undefined'&&LEADS.some(l=>('A'+l.id)===a.id||(typeof ENG!=='undefined'&&ENG[l.id]&&ENG[l.id].accountId===a.id)))));
const accDays=a=>daysSince((a.createdAt||'').slice(0,10));
const NP_REASONS=[['budget','No budget','لا توجد ميزانية'],['fit','Not a fit for our products','لا يناسب منتجاتنا'],['noresp','No response','لا يوجد رد'],['timing','Not the right time','التوقيت غير مناسب'],['competitor','Chose another provider','اختار مزوداً آخر'],['other','Other','أخرى']];
const npName=k=>{const r=NP_REASONS.find(x=>x[0]===k);return r?L(r[1],r[2]):k||''};
const accEditable=()=>typeof isOps==='function'&&isOps();

function tBadge(lv,txt){const s=T_LV[lv];return `<span class="tbadge" style="--tb:${s[0]};--tc:${s[1]}">${txt}</span>`}
function tLegend(){return `<div class="tleg"><b>${L('Stage timers','مؤقتات المراحل')}</b>${['green','orange','red'].map(k=>`<span class="tchip" style="--tb:${T_LV[k][0]};--tc:${T_LV[k][1]}">${L(T_LV[k][2][0],T_LV[k][2][1])}</span>`).join('')}${isAdmin()?`<a href="javascript:go('atimers')" class="small">${L('Change the timers','تغيير المؤقتات')}</a>`:''}</div>`}

/* ---- Pipeline board (Leads page) ---- */
const BOARD_COLS=[
  {id:'acc',t:['Accounts','الحسابات'],s:['Companies & contacts','الشركات وجهات الاتصال'],key:'account'},
  {id:'lead',t:['Leads','الفرص'],s:['Qualify opportunities','تأهيل الفرص'],st:['new','contacted'],key:'new'},
  {id:'disc',t:['Discovery phase','مرحلة الاستكشاف'],s:['Validate fit: discovery, demo, scope','التحقق من الملاءمة: استكشاف وعرض ونطاق'],st:['discovery','demo','scope'],key:'discovery'},
  {id:'prop',t:['Proposal','العرض'],s:['Submit & negotiate','التقديم والتفاوض'],st:['proposal','negotiation'],key:'proposal'},
  {id:'won',t:['Won / Lost / Closed','فوز / خسارة / مغلقة'],s:['Record outcome','تسجيل النتيجة'],st:['won','lost']}];
function boardCard(l,col){const c=lc(l).find(x=>x.primary)||lc(l)[0],closed=['won','lost'].includes(l.stage),d=leadDays(l),lv=closed?'grey':tLevel(l.stage,d);
  const multi=col.st&&col.st.length>1,val=leadHasVal(l)?sar(leadVal(l)):'';
  return `<button type="button" class="bcard t-${lv}" onclick="go('lead','${l.id}')"><span class="bc-top"><b class="bc-n">${esc(l.org||L('(no name)','(بدون اسم)'))}</b>${tBadge(lv,closed?(l.stage==='won'?L('Won','فوز'):L('Lost','خسارة')):(d==null?'—':d+L('d',' ي')))}</span>
   ${closed?`<span class="bc-m">${l.stage==='won'?L('Won','فوز'):L('Lost','خسارة')}${val?' · '+val:''}${l.stage==='lost'&&l.outcome&&l.outcome.reason?' · '+esc((r=>r?L(r[1],r[2]):l.outcome.reason)(LOSS_REASONS.find(x=>x[0]===l.outcome.reason))):''}</span>`
   :`${c?`<span class="bc-m">${L('Contact','جهة الاتصال')}: ${esc(c.name)}</span>`:''}<span class="bc-m">${L('Owner','المسؤول')}: ${esc(l.owner||'—')}${val?' · '+val+' '+L('est.','تقديري'):''}</span>
   ${(l.products||[]).length?`<span class="bc-p">${(l.products||[]).slice(0,4).map(id=>{const p=PRODUCTS.find(x=>x.id===id);return p?`<span class="pchip" style="--c:${p.color}">${esc(p.short||p.name)}</span>`:''}).join('')}${(l.products||[]).length>4?`<span class="pchip pmore" style="--c:#6E6A7C" title="${esc((l.products||[]).slice(4).map(id=>(PRODUCTS.find(x=>x.id===id)||{}).name||id).join(', '))}">+${(l.products||[]).length-4}</span>`:''}</span>`:''}
   ${(n=>n.nextStep?`<span class="bc-m bc-nx">${L('Next','التالي')}: ${esc(String(n.nextStep).replace(/[*#_>\[\]]/g,'').slice(0,90))}${String(n.nextStep).length>90?'…':''}${n.nextDate?` · ${esc(n.nextDate)}`:''}</span>`:'')(typeof withNext==='function'?withNext(l):l)}
   ${['discovery','demo','scope'].includes(l.stage)&&typeof discCount==='function'?`<span class="bc-m">${L('Discovery checklist','قائمة الاستكشاف')} ${discCount(l)}/${DISC_ITEMS.length}</span>`:''}
   <span class="bc-d">${multi?esc(stageName(l.stage))+' · ':''}<b>${d==null?'—':d+L('d in stage',' يوم في المرحلة')}</b></span>`}</button>`}
function accCard(a){const np=a.notPromoted,d=accDays(a),lv=np?'grey':tLevel('account',d),cs=(a.stakeholders||[]).slice(0,2).map(s=>s.name).filter(Boolean);
  return `<button type="button" class="bcard t-${lv}" onclick="go('eng','acct','${a.id}')"><span class="bc-top"><b class="bc-n">${esc(a.name)}</b>${tBadge(lv,np?L('Closed','مغلق'):(d==null?'—':d+L('d',' ي')))}</span>
   ${np?`<span class="bc-m">${L('Not promoted','لم يُرقَّ')} · ${esc(npName(np.reason))}</span>`:`<span class="bc-d"><b>${d==null?'—':d+L('d in pipeline',' يوم في المسار')}</b></span>${cs.length?`<span class="bc-m">${L('Contacts','جهات الاتصال')}: ${esc(cs.join(', '))}</span>`:''}`}</button>`}
function pipelineBoard(list){
  /* v5.6.0: client accounts not yet promoted stay on the Client accounts tab; the Leads board starts at Leads */
  const accs=null,cols=BOARD_COLS.filter(c=>c.id!=='acc');
  return `${tLegend()}<div class="board" style="--cols:${cols.length}">${cols.map(c=>{
    const items=c.id==='acc'?accs.sort((a,b)=>(accDays(b)||0)-(accDays(a)||0)).map(accCard):list.filter(l=>c.st.includes(l.stage)).sort((a,b)=>(leadDays(b)||0)-(leadDays(a)||0)).map(l=>boardCard(l,c));
    const lvs=c.id==='acc'?accs.map(a=>a.notPromoted?'grey':tLevel('account',accDays(a))):list.filter(l=>c.st.includes(l.stage)).map(l=>['won','lost'].includes(l.stage)?'grey':tLevel(l.stage,leadDays(l))),cnt=k=>lvs.filter(x=>x===k).length;
    return `<section class="bcol"><header><button type="button" class="bcol-h" onclick="bcolInfo('${c.id}')" aria-label="${L('What this column means','ماذا يعني هذا العمود')}: ${L(c.t[0],c.t[1])}"><h3>${L(c.t[0],c.t[1])} <span class="n">${items.length}</span><span class="bcol-i" aria-hidden="true">i</span></h3><p>${L(c.s[0],c.s[1])}</p></button><small>${c.key?tRange(c.key):L('Timer stops at close','يتوقف المؤقت عند الإغلاق')}</small>${c.key&&lvs.length?`<div class="bsplit" aria-hidden="true"><i style="flex:${cnt('green')};background:#4CB57E"></i><i style="flex:${cnt('orange')};background:#F0A23B"></i><i style="flex:${cnt('red')};background:#E2574C"></i></div>`:''}</header>
     <div class="bcol-b">${items.join('')||`<p class="small muted" style="text-align:center;margin:14px 0">${L('Nothing here','لا شيء هنا')}</p>`}</div></section>`}).join('')}</div>`}

/* v5.6.0: click a column heading to see what it means: its stages, who owns them, what is needed to move on and the timer */
const BCOL_INFO={
 lead:['A new lead is captured and qualified: who the client is, what they need, and whether we go ahead.','تُسجَّل الفرصة الجديدة وتؤهَّل: من هو العميل، وما الذي يحتاجه، وهل نكمل.'],
 disc:['We confirm the fit: understand the client, show each product in its own demo, and agree the scope and vision.','نتحقق من الملاءمة: نفهم العميل، ونعرض كل منتج في عرض خاص، ونتفق على النطاق والرؤية.'],
 prop:['The proposal is submitted and the terms are negotiated until the client decides.','يُقدَّم العرض ويُتفاوض على الشروط حتى يقرر العميل.'],
 won:['The outcome is recorded. Won leads hand over to the project manager on the engagement; lost leads keep the reason so we learn from it.','تُسجَّل النتيجة. الفرص الفائزة تُسلَّم لمدير المشروع في الارتباط؛ والفرص الخاسرة تحتفظ بالسبب لنتعلم منه.']};
function bcolInfo(id){const c=BOARD_COLS.find(x=>x.id===id);if(!c)return;const P=typeof PLAYBOOK!=='undefined'?PLAYBOOK:{};const com=typeof canLeadsRead==='function'&&canLeadsRead();
  const n=LEADS.filter(l=>(c.st||[]).includes(l.stage)).length;
  const body=(c.st||[]).map(st=>{const p=P[st]||{},req=(p.req||[]).filter(x=>!x.com||com);
    return `<div class="bci-s"><h4><span class="spill" style="--c:${stg(st).c}">${esc(stageName(st))}</span>${p.own?`<small>${L('Owner','المسؤول')}: ${L(p.own[0],p.own[1])}</small>`:''}</h4>
     ${p.info?`<p>${L(p.info[0],p.info[1])}</p>`:''}
     ${req.length&&!['won','lost'].includes(st)?`<div class="small"><b>${L('Needed to move on','المطلوب للانتقال')}</b><ul>${req.map(x=>`<li>${L(x.en,x.ar)}</li>`).join('')}</ul></div>`:''}
     ${typeof timers==='function'&&timers()[st]?`<div class="small muted">${L('Timer','المؤقت')}: ${tRange(st)}</div>`:''}</div>`}).join('');
  $('#mt').textContent=L(c.t[0],c.t[1]);
  $('#mb').innerHTML=`<p>${L(BCOL_INFO[id][0],BCOL_INFO[id][1])}</p><p class="small muted">${L(`${n} lead${n===1?'':'s'} in this column now.`,`${n} من الفرص في هذا العمود الآن.`)} ${L('Open a lead to see its full playbook for its stage.','افتح أي فرصة لترى دليل مرحلتها كاملاً.')}</p>${body}
   <div class="row-actions"><button class="btn primary" onclick="closeModal()">${L('Got it','تم')}</button></div>`;
  $('#modal').classList.add('show')}

/* ---- Client accounts not yet promoted to a lead ---- */
function accPromoteList(){const all=Object.values(ACC).filter(a=>!accPromoted(a));
  const aProds=a=>[...(a.products||[]),...(typeof accEngs==='function'?accEngs(a.id):[]).flatMap(e=>e.products||[])],aText=a=>[a.name,a.code,a.sector,a.city,...(a.stakeholders||[]).map(x=>[x.name,x.email,x.position].join(' '))].join(' ');
  const bar=all.length?cfBar('accounts',L('Search client or contact…','ابحث عن عميل أو جهة اتصال…')):'';
  const list=all.filter(a=>cfHit('accounts',aText(a),aProds(a))).sort((a,b)=>(!!a.notPromoted-!!b.notPromoted)||((accDays(b)||0)-(accDays(a)||0)));
  if(!all.length)return `<div class="empty">${L('Clients not yet promoted to a lead appear here. None are waiting right now.','يظهر هنا العملاء الذين لم يُرقَّوا بعد إلى فرصة. لا يوجد أي عميل بانتظار الترقية حالياً.')}</div>`;
  if(!list.length)return `${bar}<div class="card empty">${L('No client accounts match these filters.','لا توجد حسابات عملاء تطابق هذه التصفية.')}</div>`;
  return `${bar}${tLegend()}<div class="grid g3">${list.map(a=>{const np=a.notPromoted,d=accDays(a),lv=np?'grey':tLevel('account',d);
    return `<div class="card acc-np t-${lv}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><a class="lk" href="javascript:go('eng','acct','${a.id}')"><b>${esc(a.name)}</b></a><div class="small muted">${esc([a.sector,a.city].filter(Boolean).join(' · '))}</div></div>
      ${np?tBadge('grey',L('Not promoted','لم يُرقَّ')):tBadge(lv,`${d==null?'—':d}${L('d in pipeline',' يوم في المسار')}`)}</div>
     ${(a.stakeholders||[]).length?`<div class="small" style="margin-top:8px">${L('Contacts','جهات الاتصال')}: ${esc((a.stakeholders||[]).slice(0,3).map(s=>s.name).join(', '))}</div>`:''}
     <div class="small muted">${L('Account manager','مدير الحساب')}: ${esc(a.am&&a.am.name||'—')}</div>
     ${np?`<div class="np-box"><b>${esc(npName(np.reason))}</b>${np.note?`<div class="small fmt-on">${fmtTxt(np.note)}</div>`:''}<div class="small muted">${esc(np.d||'')} · ${esc(np.by||'')}</div></div>`:''}
     <div class="row-actions">${!np&&typeof canEditLeads==='function'&&canEditLeads()?`<button class="btn green sm" onclick="accPromote('${a.id}')">↗ ${L('Promote to lead','ترقية إلى فرصة')}</button>`:''}
      ${accEditable()?(np?`<button class="btn sm" onclick="accReopen('${a.id}')">${L('Reopen','إعادة الفتح')}</button>`:`<button class="btn sm" onclick="accNotPromotedForm('${a.id}')">${L('Record why not promoted','سجّل سبب عدم الترقية')}</button>`):''}</div></div>`}).join('')}</div>`}
function accPromote(aid){const a=ACC[aid];if(!a||!canEditLeads())return;const l=blankLead();
  Object.assign(l,{org:a.name||'',dept:a.dept||'',sector:a.sector||'',city:a.city||'',website:a.website||'',owner:(a.am&&a.am.name)||'',
    contacts:(a.stakeholders||[]).map(c=>({name:c.name||'',position:c.role||'',email:c.email||'',mobile:c.mobile||'',primary:!!c.primary,notes:''}))});
  leadDraft=l;leadTab='overview';cur={view:'lead',prod:l.id,cat:'new'};history.replaceState(null,'','#leads');render();
  toast(L('Fill in the lead and save it. It is added to this client account.','أكمل الفرصة واحفظها. ستُضاف إلى حساب العميل هذا.'))}
function accNotPromotedForm(aid){const a=ACC[aid];if(!a)return;
  $('#mt').textContent=L('Why is this account not promoted to a lead?','لماذا لم يُرقَّ هذا الحساب إلى فرصة؟');
  $('#mb').innerHTML=`<p class="small muted">${esc(a.name)}</p><div class="field"><label for="npR">${L('Reason','السبب')}</label><select id="npR" class="txt">${NP_REASONS.map(r=>`<option value="${r[0]}">${L(r[1],r[2])}</option>`).join('')}</select></div>
   <div class="field"><label for="npN">${L('Explanation','التوضيح')}</label><textarea id="npN" class="txt" rows="4" placeholder="${L('What happened, and what would change our mind','ما الذي حدث، وما الذي قد يغير رأينا')}"></textarea></div>
   <div class="row-actions"><button class="btn primary" id="npGo">${L('Save','حفظ')}</button><button class="btn" onclick="closeModal()">${L('Cancel','إلغاء')}</button></div>`;
  $('#modal').classList.add('show');if(typeof fmtAttachAll==='function')fmtAttachAll($('#mb'));
  $('#npGo').onclick=async()=>{const r=$('#npR').value,note=$('#npN').value.trim(),n=clone(ACC[aid]);
    n.notPromoted={reason:r,note,d:todayStr(),by:myName()};n.notPromotedLog=[...(n.notPromotedLog||[]),{...n.notPromoted,action:'recorded'}];
    try{await saveAcc(n);audit('account',aid,L('Recorded why the account was not promoted','سُجّل سبب عدم ترقية الحساب'),[['notPromoted','',npName(r)]],{accountId:aid});toast(L('Saved','تم الحفظ'));closeModal();render()}catch(e){toast(L('Could not save. Check your access.','تعذّر الحفظ. تحقق من صلاحيتك.'))}}}
async function accReopen(aid){const n=clone(ACC[aid]);if(!n||!n.notPromoted)return;n.notPromotedLog=[...(n.notPromotedLog||[]),{...n.notPromoted,action:'reopened',reopenedOn:todayStr(),reopenedBy:myName()}];n.notPromoted=null;
  try{await saveAcc(n);audit('account',aid,L('Account reopened for promotion','أُعيد فتح الحساب للترقية'),[['notPromoted',npName(ACC[aid]&&ACC[aid].notPromoted&&ACC[aid].notPromoted.reason),'']],{accountId:aid});render()}catch(e){toast(L('Could not save. Check your access.','تعذّر الحفظ. تحقق من صلاحيتك.'))}}

/* ---- Portal settings → Stage timers (admins) ---- */
function vAdminTimers(){if(!isAdmin())return adminDenied();const T=timers(),name=(id,en,ar)=>en?L(en,ar):esc(stageName(id));
  const body=`<div class="card"><h3 class="h3s">${L('Stage timers','مؤقتات المراحل')}</h3><p class="small muted">${L('Days counted from the day an account or lead entered its stage. Up to the first number it shows green (on track), up to the second orange (follow up), after that red (action needed). Won, lost and not-promoted accounts stop the clock.','الأيام محسوبة من يوم دخول الحساب أو الفرصة مرحلتها. حتى الرقم الأول يظهر أخضر (على المسار)، وحتى الثاني برتقالي (تحتاج متابعة)، وبعده أحمر (يلزم إجراء). الفوز والخسارة والحسابات غير المرقّاة توقف المؤقت.')}</p>
   <div style="overflow:auto"><table class="leads"><thead><tr><th>${L('Stage','المرحلة')}</th><th>${L('Green up to (days)','أخضر حتى (يوم)')}</th><th>${L('Orange up to (days)','برتقالي حتى (يوم)')}</th><th>${L('Red','أحمر')}</th></tr></thead><tbody>
   ${TIMER_ROWS.map(([id,en,ar])=>`<tr><td><b>${name(id,en,ar)}</b></td><td><input class="txt tm-g" data-k="${id}" type="number" min="0" step="1" value="${T[id][0]}" style="width:90px" aria-label="${L('Green up to','أخضر حتى')}"></td><td><input class="txt tm-o" data-k="${id}" type="number" min="1" step="1" value="${T[id][1]}" style="width:90px" aria-label="${L('Orange up to','برتقالي حتى')}"></td><td class="small muted">${L('after','بعد')} ${T[id][1]} ${L('days','يوم')}</td></tr>`).join('')}</tbody></table></div>
   <div class="row-actions" style="margin-top:12px"><button class="btn primary" onclick="timersSave()">${L('Save timers','حفظ المؤقتات')}</button><button class="btn" onclick="timersReset()">${L('Back to the starting numbers','العودة إلى الأرقام الأولية')}</button></div></div>`;
  return adminShell('atimers',body)}
async function timersWrite(T){const json={...(STAGECFG||{}),timers:T};
  await DB.collection('config').doc('stages').set({json:JSON.stringify(json),updatedAt:nowIso(),updatedBy:myName()});STAGECFG=json}
async function timersSave(){const T={},bad=[];
  document.querySelectorAll('.tm-g').forEach(g=>{const k=g.dataset.k,o=document.querySelector(`.tm-o[data-k="${k}"]`),a=parseInt(g.value,10),b=parseInt(o.value,10);
    if(!(a>=0&&b>a))bad.push(k);else T[k]=[a,b]});
  if(bad.length)return toast(L('Each orange number must be larger than its green number.','يجب أن يكون الرقم البرتقالي أكبر من الأخضر في كل صف.'));
  try{await timersWrite(T);audit('config','timers',L('Stage timers updated','حُدّثت مؤقتات المراحل'),[],{});toast(L('Timers saved','حُفظت المؤقتات'));render()}catch(e){toast(L('Could not save. Only admins can change the timers.','تعذّر الحفظ. يغيّر المسؤولون فقط المؤقتات.'))}}
async function timersReset(){try{await timersWrite({...TIMER_DEFAULTS});audit('config','timers',L('Stage timers reset to the starting numbers','أُعيدت المؤقتات إلى الأرقام الأولية'),[],{});render()}catch(e){toast(L('Could not save.','تعذّر الحفظ.'))}}
