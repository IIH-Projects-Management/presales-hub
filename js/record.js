/* ============ RECORD LAYOUT (v5.2.0, agreed 29 Dec 2026) ============
   Clients pages share one pattern: a section tab bar (Client accounts · Leads · Client engagements), and record pages
   with a stage path (key figures + guidance for the current stage), three areas (summary · nested tabs · related
   records). Every tab keeps the content it had; the nine lead tabs are grouped into five with sub-tabs. */

/* ---- Clients section tabs ---- */
/* v5.4.0: one search box and product filter, at the right of the page, on Client accounts, Leads and Engagements */
let CFQ={accounts:{q:'',product:''},eng:{q:'',product:''}};
function cfBar(key,ph){const f=CFQ[key];return `<div class="filters cfbar"><input class="txt" aria-label="${L('Search','بحث')}" placeholder="${ph}" value="${esc(f.q)}" oninput="CFQ['${key}'].q=this.value;clearTimeout(window._cf);window._cf=setTimeout(()=>{render();const i=document.querySelector('.cfbar input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)">
   <select class="txt" aria-label="${L('Product','المنتج')}" onchange="CFQ['${key}'].product=this.value;render()"><option value="">${L('All products','كل المنتجات')}</option>${PRODUCTS.map(p=>`<option value="${p.id}" ${f.product===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
   ${f.q||f.product?`<button class="btn" onclick="CFQ['${key}']={q:'',product:''};render()">${L('Clear filters','مسح التصفية')}</button>`:''}</div>`}
const cfHit=(key,text,prods)=>{const f=CFQ[key],q=f.q.trim().toLowerCase();return (!q||String(text||'').toLowerCase().includes(q))&&(!f.product||(prods||[]).includes(f.product))};
function clientsTabs(active){const t=[];
  if(typeof canOps==='function'&&canOps())t.push(['accounts',L('Client accounts','حسابات العملاء'),Object.values(typeof ACC!=='undefined'?ACC:{}).filter(a=>!accPromoted(a)&&!a.notPromoted).length,"accView='np';go('eng','accounts')"]);
  if(typeof canLeads==='function'&&canLeads())t.push(['leads',L('Leads','الفرص'),(typeof LEADS!=='undefined'?LEADS:[]).filter(leadOpen).length,"go('leads')"]);
  /* v5.4.0: Client engagements moved to its own header tab, Engagements */
  if(typeof canContacts==='function'&&canContacts())t.push(['contacts',L('Contacts','جهات الاتصال'),typeof contactsAll==='function'?contactsAll().length:0,"go('contacts')"]); /* v5.5.0 */
  if(t.length<2)return '';
  return `<nav class="sectabs" aria-label="${L('Clients sections','أقسام العملاء')}">${t.map(([k,n,c,js])=>`<button type="button" class="${k===active?'on':''}" ${k===active?'aria-current="page"':''} onclick="${js}">${n} <span class="n">${c}</span></button>`).join('')}</nav>`}
function crumbs(items){return `<nav class="crumbs" aria-label="${L('You are here','أنت هنا')}">${items.map(([t,js],i)=>i<items.length-1?`<a href="javascript:${js}">${t}</a><span aria-hidden="true">›</span>`:`<b>${t}</b>`).join('')}</nav>`}

/* ---- Lead record: grouped tabs ---- */
const LEAD_GROUPS=[
  ['overview',['Overview','نظرة عامة'],['overview']],
  ['opp',['Opportunity','الفرصة'],['contacts','products','opps']],
  ['disc',['Discovery & demo','الاستكشاف والعرض'],['disc','demos','prep']],
  ['deliver',['Proposal & delivery','العرض والتنفيذ'],['scope','timeline']],
  ['activity',['Activity','سجل النشاط'],['activity']]];
let leadGroupLast={};
const leadGroupOf=t=>(LEAD_GROUPS.find(g=>g[2].includes(t))||LEAD_GROUPS[0])[0];
function leadSubName(id,l){const n=x=>` <span class="n">${x}</span>`,acts=(typeof ENG!=='undefined'&&ENG[l.id]?ENG[l.id].activities:l.activities)||[];
  return ({overview:L('Overview','نظرة عامة'),contacts:L('Contacts','جهات الاتصال')+n(lc(l).length),products:L('Products','المنتجات')+n((l.products||[]).length),opps:L('Opportunities','الفرص')+n((l.opps||[]).length),
    disc:L('Checklist','القائمة')+n(discCount(l)+'/'+DISC_ITEMS.length),demos:L('Demo sessions','جلسات العرض')+n(((l.discovery||{}).demos||[]).length),prep:L('Meeting prep','تحضير الاجتماع'),
    scope:L('Scope & Vision','النطاق والرؤية'),timeline:L('Delivery timeline','الجدول الزمني للتنفيذ'),activity:L('Activity','سجل النشاط')+n(acts.length)})[id]}
function leadGo(t){leadGroupLast[leadGroupOf(t)]=t;leadTab=t;render()}
function lDemos(l,ed){discInit(l);return `<div class="card"><h3 class="h3s">${L('Demo sessions','جلسات العرض')}</h3><p class="small muted">${L('One session per product the client wants to see. Once a session is held, record its outcome.','جلسة لكل منتج يريد العميل رؤيته. بعد عقد الجلسة سجّل نتيجتها.')}</p>${demoSessions(l,ed)}</div>${saveBar(ed)}`}

/* ---- Lead record: stage path with key figures and guidance ---- */
const STAGE_GUIDE={
  new:['Record the source and the need, add the main contact, then start qualifying.','سجّل المصدر والمطلوب وأضف جهة الاتصال الرئيسية، ثم ابدأ التأهيل.'],
  contacted:['Qualify at least one opportunity (Opportunity → Opportunities) and record the Go, Hold or No-bid decision on the Overview.','أهّل فرصة واحدة على الأقل (الفرصة ← الفرص) وسجّل قرار نكمل أو إيقاف مؤقت أو لن نقدّم في النظرة العامة.'],
  discovery:['Record who attended and what interests them, their pains and what success looks like, then plan one demo per product.','سجّل من حضر وما يهمهم وتحدياتهم وكيف يبدو النجاح، ثم خطط لعرض لكل منتج.'],
  demo:['Hold each demo session and record its outcome: success, satisfaction and whether the benefit was shown.','اعقد كل جلسة عرض وسجّل نتيجتها: النجاح والرضا وهل عُرضت الفائدة.'],
  scope:['Agree the Scope & Vision with the client, then prepare the proposal.','اتفق مع العميل على النطاق والرؤية، ثم جهّز العرض.'],
  proposal:['Submit the proposal. It counts as done once submitted; negotiation has its own clock.','قدّم العرض. يُعد منجزاً بمجرد تقديمه؛ وللتفاوض مؤقته الخاص.'],
  negotiation:['Agree the terms, then record the outcome as Won or Lost.','اتفق على الشروط، ثم سجّل النتيجة فوزاً أو خسارة.'],
  won:['Won. The clock has stopped; delivery continues in the client engagement.','تم الفوز. توقف المؤقت؛ ويستمر التنفيذ في ارتباط العميل.'],
  lost:['Lost. The clock has stopped and the reason is recorded.','لم تنجح. توقف المؤقت وسُجّل السبب.']};
function leadKeys(l){const d=leadDays(l),closed=['won','lost'].includes(l.stage),lv=closed?'grey':tLevel(l.stage,d),D=(l.discovery||{}),dm=(D.demos||[]).filter(x=>x.status!=='cancelled'),held=dm.filter(x=>x.status==='done');
  const k=[[L('Days in stage','أيام في المرحلة'),closed?L('Clock stopped','توقف المؤقت'):`${d==null?'—':d} · ${L(T_LV[lv][2][0],T_LV[lv][2][1]).toLowerCase()}`,T_LV[lv][1]]];
  if(['new','contacted'].includes(l.stage)){const o=l.opps||[];k.push([L('Qualified opportunities','الفرص المؤهلة'),`${o.filter(x=>['qualified','won'].includes(x.status)).length} ${L('of','من')} ${o.length}`],[L('Contacts','جهات الاتصال'),lc(l).length])}
  else if(['discovery','demo','scope'].includes(l.stage)){k.push([L('Checklist','القائمة'),`${discCount(l)} ${L('of','من')} ${DISC_ITEMS.length}`],[L('Demo sessions','جلسات العرض'),`${held.length}/${dm.length} ${L('held','عُقدت')}`]);
    const sat=held.map(x=>(x.outcome||{}).satisfaction).filter(Boolean);if(sat.length)k.push([L('Satisfaction','الرضا'),'★ '+(sat.reduce((a,b)=>a+b,0)/sat.length).toFixed(1)])}
  if(l.stage==='negotiation'){const e=engOfLead(l);k.push([L('Client evaluation','تقييم العميل'),e?`${negDone(e)} ${L('of','من')} ${NEG_CHECK.length}`:'—'])}
  if(l.stage==='won'){const e=engOfLead(l),jp=e?journeyPos(e,l):'won';if(jp!=='won')k.push([L('Delivery','التنفيذ'),esc(jName(jp))])}
  else if(!closed)k.push([L('Value','القيمة'),leadHasVal(l)?sar(leadVal(l)):L('Not set','غير محددة')],[L('Win chance','احتمالية الفوز'),leadProb(l)+'%']);
  return k}
function leadPath(l,ed){const si=STAGES.findIndex(s=>s.id===l.stage),flow=STAGES.filter(s=>s.id!=='lost'),closed=['won','lost'].includes(l.stage);
  const nx=!closed?flow[flow.findIndex(s=>s.id===l.stage)+1]:null,g=STAGE_GUIDE[l.stage]||['',''];
  const btn=!ed||closed?'':l.stage==='negotiation'?`<button class="btn green" onclick="setStage('won')">🏆 ${L('Won','فوز')}</button><button class="btn" onclick="setStage('lost')">✕ ${L('Lost','خسارة')}</button>`:nx?`<button class="btn primary" onclick="setStage('${nx.id}')">${L('Move to','انقل إلى')} ${esc(L(nx.en,nx.ar))} →</button>`:'';
  return `<ol class="path" aria-label="${L('Stage path','مسار المراحل')}">${flow.map((s,i)=>{const done=si>i&&l.stage!=='lost',on=l.stage===s.id;
     return `<li><button type="button" class="${done?'done':''} ${on?'on':''} ${PB_REC==='L'+l.id&&PB_SEL===s.id?'sel':''}" ${on?'aria-current="step"':''} onclick="pbView('${s.id}','L${l.id}')">${esc(L(s.en,s.ar))}</button></li>`}).join('')}
     ${(()=>{const e=engOfLead(l),jp=e?journeyPos(e,l):l.stage;return J_POST.map(([id,en,ar])=>{const pi=J_POST.findIndex(p=>p[0]===jp),me=J_POST.findIndex(p=>p[0]===id);return `<li><button type="button" class="post ${jp===id?'on':''} ${pi>me?'done':''} ${PB_REC==='L'+l.id&&PB_SEL===id?'sel':''}" title="${L('Moved on the client engagement after a win','يُنقل من ارتباط العميل بعد الفوز')}" onclick="pbView('${id}','L${l.id}')">${esc(L(en,ar))}</button></li>`}).join('')})()}
     <li><button type="button" class="lost ${l.stage==='lost'?'on':''}" ${ed&&l.stage!=='lost'?`onclick="setStage('lost')"`:'disabled'}>✕ ${L('Lost','لم تنجح')}</button></li></ol>
   <div class="card pathkey">${leadKeys(l).map(([t,v,c])=>`<div><small>${t}</small><b ${c?`style="color:${c}"`:''}>${v}</b></div>`).join('')}<p><b>${L('Guidance for this stage','إرشاد لهذه المرحلة')}:</b> ${L(g[0],g[1])}</p><div class="pk-act">${btn}</div></div>${(()=>{const e=engOfLead(l),jp=e?journeyPos(e,l):l.stage;return playbook(pbSel('L'+l.id,jp==='lost'?null:jp),{l,e,cur:jp,onLead:true,ed,com:canLeadsRead()})})()}`}

/* ---- Lead record: left summary and right related records ---- */
function leadSide(l,ed){const ini=(l.org||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase(),n=withNext(l),c=lc(l).find(x=>x.primary)||lc(l)[0];
  const src=(LEAD_SOURCES.find(x=>x[0]===l.sourceType)||[]);
  const q=(t,i,js)=>`<button type="button" class="qb" onclick="${js}" aria-label="${t}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${i}"/></svg>${t}</button>`;
  return `<div class="card rec-hi"><div class="rec-av">${esc(ini)}</div><h1>${esc(l.org||L('New lead','فرصة جديدة'))}</h1><div class="small muted">${esc([l.sector,l.city].filter(Boolean).join(' · ')||L('Lead','فرصة'))}</div>
    <div class="meta" style="margin-top:8px"><span class="spill" style="--c:${stg(l.stage).c}">${stageName(l.stage)}</span>${salesPill(l)}</div>
    ${l.outcome&&['won','lost'].includes(l.stage)?`<div class="oc ${l.stage}">${l.stage==='won'?'🏆 '+L('Won','تم الفوز'):'✕ '+L('Lost','لم تنجح')} — ${(()=>{const r=(l.stage==='won'?WIN_REASONS:LOSS_REASONS).find(x=>x[0]===l.outcome.reason);return r?L(r[1],r[2]):''})()}${l.outcome.competitor?' ('+esc(l.outcome.competitor)+')':''}</div>`:''}
    ${isNew()?'':`<div class="qbs">${q(L('Note','ملاحظة'),'M4 4h16v12H8l-4 4z',"leadGo('activity')")}${q(L('Meeting','اجتماع'),'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5',"leadGo('prep')")}${q(L('Next step','الخطوة التالية'),'M4 12l5 5L20 6',"leadGo('overview')")}${c&&c.email?q(L('E-mail','بريد'),'M3 6h18v12H3zM3 7l9 7 9-7',`location.href='mailto:${esc(c.email)}'`):''}</div>`}
    ${ed&&!isNew()?`<button class="btn sm" style="margin-top:10px" onclick="delLead()">🗑 ${L('Delete','حذف')}</button>`:''}</div>
   <div class="card rec-keys"><p class="rk-h">${L('KEY INFORMATION','المعلومات الأساسية')}</p>
    ${[[L('Owner','المسؤول'),esc(l.owner||'—')],[L('Source','المصدر'),src[1]?esc(L(src[1],src[2])):'—'],[L('Lead ID','معرّف الفرصة'),esc(l.code||(/^LD-/.test(l.id)?l.id:'')||'—')],[L('Client code','رمز العميل'),esc(typeof leadCodeOf==='function'&&leadCodeOf(l)||'—')],[L('Route','المسار'),l.partner&&l.partner.id?'🤝 '+esc(l.partner.name||''):L('Direct','مباشر')],[L('Value','القيمة'),leadHasVal(l)?sar(leadVal(l)):L('Not set','غير محددة')],[L('Win chance','احتمالية الفوز'),leadProb(l)+'%'],
      [L('Next step','الخطوة التالية'),esc(n.nextStep||'—')],[L('Due','الاستحقاق'),n.nextDate?`<span class="${n.nextDate<todayStr()&&!['won','lost'].includes(l.stage)?'late':''}">${esc(n.nextDate)}</span>`:'—'],[L('Updated','آخر تحديث'),esc((l.updatedAt||'').slice(0,10)||'—')]]
      .map(([t,v])=>`<div class="rk"><span>${t}</span><b>${v}</b></div>`).join('')}</div>`}
/* v5.5.0: the lead page is one full-width box. A slim bar names the client and holds small boxes for the client's
   engagements, contacts and account, plus the quick actions; the key facts sit in one line under it. */
function leadBar(l,ed){const n=withNext(l),c=lc(l).find(x=>x.primary)||lc(l)[0],ops=typeof canReadOps==='function'&&canReadOps();
  const e=typeof engOfLead==='function'?engOfLead(l):(typeof ENG!=='undefined'&&ENG[l.id]),a=e&&typeof ACC!=='undefined'&&ACC[e.accountId],es=a&&typeof accEngs==='function'?accEngs(a.id):(e?[e]:[]);
  const ic=d=>`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const box=(t,sub,d,js)=>`<button type="button" class="lbx" onclick="${js}">${ic(d)}<span><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span></button>`;
  const eJs=es.length===1?`go('eng','eng','${es[0].id}')`:a?`go('eng','acct','${a.id}')`:'';
  const src=(LEAD_SOURCES.find(x=>x[0]===l.sourceType)||[]);
  const facts=[[L('Owner','المسؤول'),l.owner],[L('Lead ID','معرّف الفرصة'),l.code||(/^LD-/.test(l.id)?l.id:'')],[L('Route','المسار'),l.partner&&l.partner.name?L('Via','عبر')+' '+l.partner.name:L('Direct','مباشر')],[L('Source','المصدر'),src[1]?L(src[1],src[2]):''],[L('Next step','الخطوة التالية'),n.nextStep?(n.nextStep+(n.nextDate?' · '+n.nextDate:'')):'']].filter(x=>x[1]);
  return `<div class="card lbar"><div class="lbar-t"><div><h1>${esc(l.org||L('New lead','فرصة جديدة'))}</h1><div class="small muted">${esc([l.sector,l.city].filter(Boolean).join(' · '))}</div></div>
     <div class="meta"><span class="spill" style="--c:${stg(l.stage).c}">${stageName(l.stage)}</span>${salesPill(l)}</div></div>
   ${isNew()?'':`<div class="lbxs">
     ${ops&&es.length?box(L('Engagements','الارتباطات')+' '+es.length,es.length===1?esc(es[0].name||''):L('Open the list','افتح القائمة'),'M4 7h16v13H4zM9 7V4h6v3',eJs):''}
     ${box(L('Contacts','جهات الاتصال')+' '+lc(l).length,c?esc(c.name||''):L('Add a contact','أضف جهة اتصال'),'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',lc(l).length?`CFQ.contacts={q:${JSON.stringify(String(l.org||'')).replace(/"/g,'&quot;')},product:''};go('contacts')`:"leadGo('contacts')")}
     ${a&&ops?box(L('Client account','حساب العميل'),esc(a.name),'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1',`go('eng','acct','${a.id}')`):''}
     <span class="lbx-sep" aria-hidden="true"></span>
     ${typeof canSubmitUpd==='function'&&canSubmitUpd()?box(L('Submit an update','إرسال تحديث'),L('Minutes, note or voice','محضر أو ملاحظة أو صوت'),'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',`updForm('lead:${l.id}')`):''}
     ${box(L('Note','ملاحظة'),'','M4 4h16v12H8l-4 4z',"leadGo('activity')")}
     ${box(L('Meeting','اجتماع'),'','M4 6h16v14H4zM4 10h16M9 3v5M15 3v5',"leadGo('prep')")}
     ${c&&c.email?`<a class="lbx" href="mailto:${esc(c.email)}">${ic('M3 6h18v12H3zM3 7l9 6 9-6')}<span><b>${L('E-mail','بريد')}</b></span></a>`:''}
   </div>`}
   ${facts.length?`<div class="lfacts">${facts.map(([k,v])=>`<span><i>${k}</i> ${esc(v)}</span>`).join('')}</div>`:''}</div>`}
function leadRelated(l){const e=typeof ENG!=='undefined'&&ENG[l.id],a=e&&typeof ACC!=='undefined'&&ACC[e.accountId],ops=typeof canReadOps==='function'&&canReadOps();
  const box=(h,act,rows)=>`<div class="card rel"><div class="rel-h"><span>${h}</span>${act||''}</div>${rows||`<div class="small muted">—</div>`}</div>`,row=(t,v)=>`<div class="rel-r"><b>${t}</b><span>${v}</span></div>`;
  const cs=lc(l),os=l.opps||[];
  return `${a&&ops?box(L('CLIENT ACCOUNT','حساب العميل'),`<a href="javascript:go('eng','acct','${a.id}')">${L('Open','فتح')}</a>`,row(esc(a.name),`${accEngs(a.id).length} ${L('engagement(s)','ارتباط')}`)):''}
   ${e&&ops?box(L('ENGAGEMENT','الارتباط'),`<a href="javascript:go('eng','eng','${e.id}')">${L('Open','فتح')}</a>`,row(esc((stages().find(s=>s.id===curStage(e))||{en:''}).en?L(stages().find(s=>s.id===curStage(e)).en,stages().find(s=>s.id===curStage(e)).ar):''),(()=>{try{const h=HEALTH[engHealth(e).s];return h?`<span style="color:${h[2]};font-weight:700">${L(h[0],h[1])}</span>`:''}catch(x){return ''}})())):''}
   ${box(L('CONTACTS','جهات الاتصال'),cs.length?`<a href="javascript:leadGo('contacts')">${L('All','الكل')} ${cs.length}</a>`:'',cs.slice(0,3).map(c=>row(esc(c.name||''),esc(c.position||c.role||''))).join(''))}
   ${box(L('OPPORTUNITIES','الفرص'),os.length?`<a href="javascript:leadGo('opps')">${L('All','الكل')} ${os.length}</a>`:'',os.slice(0,3).map(o=>row(esc(o.title||o.name||'—'),esc(oppS(o.status)))).join(''))}
   ${box(L('PRODUCTS','المنتجات'),'',(l.products||[]).length?`<div>${(l.products||[]).map(id=>{const p=PRODUCTS.find(x=>x.id===id);return p?`<span class="pchip" style="--c:${p.color}">${esc(p.short)}</span>`:''}).join('')}</div>`:'')}`}

/* ---- Lead record page ---- */
function vLeadRecord(){
  if(leadsLocked())return lockedCard();
  const l=getLead();if(!l)return dbState==='connecting'?`<div class="empty">${L('Loading…','جارٍ التحميل…')}</div>`:`<div class="empty">${L('Lead not found.','لم يتم العثور على الفرصة.')} <a href="javascript:go('leads')">${L('Back to leads','العودة إلى الفرص')}</a></div>`;
  const ed=canEditLeads();if(!LEAD_GROUPS.some(g=>g[2].includes(leadTab)))leadTab='overview';
  const grp=leadGroupOf(leadTab),G=LEAD_GROUPS.find(g=>g[0]===grp);
  const body=(typeof ENG!=='undefined'&&ENG[l.id]&&['contacts','activity'].includes(leadTab))?leadEngPanel(l,leadTab):({overview:lOverview,contacts:lContacts,products:lProducts,opps:lOpps,disc:lDiscovery,demos:lDemos,prep:lPrep,timeline:lTimeline,scope:lScope,activity:lActivity})[leadTab](l,ed);
  return `${dbBanner()}${crumbs([[L('Clients','العملاء'),"go('leads')"],[L('Leads','الفرص'),"leadDraft=null;go('leads')"],[esc(l.org||L('New lead','فرصة جديدة')),'']])}
  ${leadPath(l,ed)}
  ${leadBar(l,ed)}
  <div class="rec1">
   <section class="rec-m card"><nav class="rtabs" aria-label="${L('Lead sections','أقسام الفرصة')}">${LEAD_GROUPS.map(([id,n,subs])=>`<button type="button" class="${grp===id?'on':''}" onclick="leadGo('${leadGroupLast[id]||subs[0]}')">${L(n[0],n[1])}</button>`).join('')}</nav>
    ${G[2].length>1?`<div class="rsubs" role="group">${G[2].map(s=>`<button type="button" class="${leadTab===s?'on':''}" onclick="leadGo('${s}')">${leadSubName(s,l)}</button>`).join('')}</div>`:''}
    <div id="leadForm" class="rec-body">${contactWarn(l)}${body}</div></section></div>`}

function vLead(){return vLeadRecord()}

/* v5.2.0 shared record shell, used by client account and engagement records */
const recInitials=n=>String(n||'?').replace(/\(.*?\)/g,'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
const recKeys=rows=>rows.map(([k,v])=>`<div class="rk"><span>${esc(k)}</span><b>${esc(v||'—')}</b></div>`).join('');
const healthDot=h=>{const x=h&&HEALTH[h.s];return x?`<span style="color:${x[2]};font-weight:700">● ${L(x[0],x[1])}</span>`:''};
function recRel(title,allGo,rows){return `<div class="card rel"><div class="rel-h"><span>${title}</span>${allGo?`<a href="javascript:void 0" onclick="${allGo}">${L('All','الكل')}</a>`:''}</div>${rows.length?rows.join(''):'<div class="small muted">—</div>'}</div>`}
function recShell(left,tabs,active,subs,subActive,body,right){
  return `<div class="rec3"><aside class="rec-l">${left}</aside>
   <div class="card rec-m"><nav class="rtabs" role="tablist">${tabs.map(([k,n,on])=>`<button role="tab" class="${k===active?'on':''}" onclick="${on}">${n}</button>`).join('')}</nav>
    ${subs.length?`<div class="rsubs">${subs.map(([k,n,on])=>`<button class="${k===subActive?'on':''}" onclick="${on}">${n}</button>`).join('')}</div>`:''}
    <div class="rec-body">${body}</div></div>
   <aside class="rec-r">${right}</aside></div>`}
/* lead names on account records: only roles the database lets read leads */
const canLeadsRead=()=>['leadership','csuite','lead'].includes(realRole);
