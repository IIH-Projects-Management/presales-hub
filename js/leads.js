/* ============ LEADS (shared database) ============ */
const STAGES=[
 {id:'new',en:'New lead',ar:'فرصة جديدة',c:'#9A97A8'},
 {id:'contacted',en:'Qualification',ar:'التأهيل',c:'#223266'},
 {id:'discovery',en:'Discovery',ar:'الاستكشاف',c:'#8A2A6B'},
 {id:'demo',en:'Demo',ar:'العرض التوضيحي',c:'#DA1A5D'},
 {id:'scope',en:'Scope & Vision',ar:'النطاق والرؤية',c:'#DA1A5D'},
 {id:'proposal',en:'Proposal',ar:'العرض الفني والمالي',c:'#D9468F'},
 {id:'negotiation',en:'Negotiation',ar:'التفاوض',c:'#E0A13A'},
 {id:'won',en:'Won',ar:'تم الفوز',c:'#1FA27A'},
 {id:'lost',en:'Lost',ar:'لم تنجح',c:'#C0392B'}];
const ACT_TYPES=[['call','Call','مكالمة'],['meeting','Meeting','اجتماع'],['email','Email','بريد إلكتروني'],['demo','Demo','عرض توضيحي'],['note','Note','ملاحظة']];
const STG_NAMES=[['Requirements and analysis','التحليل وجمع المتطلبات'],['Design','التصميم'],['Development and configuration','التطوير والإعداد'],['Testing and UAT','الاختبار وقبول المستخدم (UAT)'],['Deployment and go-live','الإطلاق والتشغيل']];
const stg=id=>STAGES.find(s=>s.id===id)||STAGES[0];
const stageName=id=>L(stg(id).en,stg(id).ar);
const STAGE_PROB={new:5,contacted:10,discovery:20,demo:35,scope:50,proposal:65,negotiation:80,won:100,lost:0};
const LOSS_REASONS=[['price','Price','السعر'],['competitor','Lost to a competitor','خسرنا أمام منافس'],['budget','No budget','لا توجد ميزانية'],['nodecision','No decision / project paused','لا قرار / توقف المشروع'],['fit','Requirements not met','المتطلبات غير مستوفاة'],['timing','Timing','التوقيت'],['incumbent','Incumbent / relationship','مورّد حالي / علاقة'],['other','Other','أخرى']];
const WIN_REASONS=[['fit','Product fit','ملاءمة المنتج'],['value','Price / value','السعر / القيمة'],['relationship','Relationship','العلاقة'],['speed','Speed of delivery','سرعة التنفيذ'],['local','Arabic & local support','الدعم العربي والمحلي'],['compliance','Compliance / hosting in KSA','الامتثال / الاستضافة في المملكة'],['other','Other','أخرى']];
const leadHasVal=l=>(l.valueNum!=null&&l.valueNum!=='')||/\d/.test(String(l.value||''));
const leadVal=l=>{if(l.valueNum!=null&&l.valueNum!=='')return +l.valueNum||0;const n=parseFloat(String(l.value||'').replace(/[^\d.]/g,''));return isNaN(n)?0:n};
const leadProb=l=>['won','lost'].includes(l.stage)?STAGE_PROB[l.stage]:(l.prob!=null&&l.prob!==''?+l.prob:STAGE_PROB[l.stage]??0);
const sar=n=>(n>=1e6?(n/1e6).toFixed(n>=1e7?0:1)+'M':n>=1e3?Math.round(n/1e3)+'K':String(Math.round(n)))+' '+L('SAR','ر.س');
const stageProgress=id=>id==='lost'?0:Math.round((STAGES.findIndex(s=>s.id===id)+1)/8*100);

let leadView='board'; /* v5.2.0: pipeline board by default */
let LEADS=[], dbState='connecting', dbWritable=null, leadDraft=null, leadTab='overview', leadFilter={q:'',stage:'',product:''};
const todayStr=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const canEditLeads=()=>['leadership','lead'].includes(role)&&dbWritable!==false&&dbState!=='error';
/* Leads live in Firestore (collection "leads"). The security rules let only Leadership and Presales leads read or write them. */
let leadsUnsub=null;
function initLeads(){
  if(!['leadership','lead','csuite'].includes(realRole)){dbState='live';dbWritable=false;return}
  leadsUnsub=DB.collection('leads').onSnapshot(q=>{
    LEADS=q.docs.map(d=>{let x={};try{x=JSON.parse(d.data().json||'{}')}catch(e){}return {...x,id:d.id}}).sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
    dbState='live';refreshLeads()},e=>{dbState='error';refreshLeads()});
}
function refreshLeads(){if(typeof cur==='undefined')return;if(cur.view==='leads'||(cur.view==='exec'&&document.activeElement?.tagName!=='TEXTAREA'&&!document.activeElement?.isContentEditable)||(cur.view==='lead'&&!document.activeElement?.closest?.('#leadForm')))render()}
let writeQ=Promise.resolve();
function saveLead(l){
  l.updatedAt=new Date().toISOString();
  const body=JSON.parse(JSON.stringify(l)); delete body.id;
  const i=LEADS.findIndex(x=>x.id===l.id); if(i>=0)LEADS[i]=JSON.parse(JSON.stringify(l)); else LEADS.unshift(JSON.parse(JSON.stringify(l)));
  writeQ=writeQ.then(async()=>{let error=null;try{await DB.collection('leads').doc(l.id).set({org:l.org||'',stage:l.stage||'new',owner:l.owner||'',json:JSON.stringify(body),updatedAt:l.updatedAt,updatedBy:ME.id})}catch(e){error=e}
    if(error){if(isDenied(error)){dbWritable=false;toast(L('You have read-only access to leads.','لديك صلاحية قراءة فقط للفرص.'))}else toast(L('Could not save — please try again.','تعذّر الحفظ، حاول مرة أخرى.'));render();throw error}
    if(typeof syncEngFromLead==='function')await syncEngFromLead(l)});
  return writeQ.then(()=>true).catch(()=>false);
}
const lc=l=>{const e=typeof ENG!=='undefined'&&ENG[l.id],a=e&&typeof ACC!=='undefined'&&ACC[e.accountId];return a?(a.stakeholders||[]).map(c=>({...c,position:c.role||c.position||''})):e?(e.contacts||l.contacts||[]):(l.contacts||[])};
function newId(){return 'L'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function blankLead(){return {id:newId(),org:'',dept:'',sector:'',city:'',website:'',source:'',owner:'',value:'',stage:'new',nextStep:'',nextDate:'',notes:'',products:[],contacts:[],activities:[],timeline:{start:nextSunday(),phases:[]},scope:null,createdAt:new Date().toISOString()}}
function nextSunday(){const d=new Date();d.setDate(d.getDate()+((7-d.getDay())%7||7));return d.toISOString().slice(0,10)}

/* ---- Leads list ---- */
function dbBanner(){
  if(dbState==='live')return dbWritable===false?`<div class="viewer-note" style="display:block">👁 ${L('You have read-only access to leads.','لديك صلاحية قراءة فقط للفرص.')}</div>`:'';
  if(dbState==='connecting')return `<div class="note-info">⏳ ${L('Connecting to the shared lead database…','جارٍ الاتصال بقاعدة بيانات الفرص المشتركة…')}</div>`;
  return `<div class="note-warn">⚠ ${L('Could not reach the lead database. Check your connection and reload the page.','تعذّر الوصول إلى قاعدة بيانات الفرص. تحقق من الاتصال وأعد تحميل الصفحة.')}</div>`;
}
function leadsLocked(){return ['presales','client','pm','viewer'].includes(role)||(dbState==='live'&&dbWritable===false)}
function lockedCard(){return `<div class="card" style="text-align:center;padding:40px"><div style="font-size:34px">🔒</div><h2>${L('Leads are visible to the sales team only','الفرص متاحة لفريق المبيعات فقط')}</h2><p class="muted" style="max-width:560px;margin:8px auto 0">${L('Client names, e-mails and mobile numbers are restricted. Ask the hub owner for Contributor access if you need to work on leads.','أسماء العملاء وبريدهم الإلكتروني وأرقام الجوال محمية. اطلب من مالك المركز صلاحية "مساهم" إذا كنت تحتاج للعمل على الفرص.')}</p></div>`}
function vLeads(){
  if(leadsLocked())return lockedCard();
  const f=leadFilter, q=f.q.toLowerCase();
  const list=LEADS.filter(l=>(!f.stage||l.stage===f.stage)&&(!f.product||(l.products||[]).includes(f.product))&&(!q||[l.org,l.dept,l.sector,l.owner,l.id,l.code,l.legacyCode,l.clientCode,...(l.contacts||[]).map(c=>c.name+' '+(c.email||'')+' '+(c.position||'')),...lc(l).map(c=>c.name+' '+(c.email||'')+' '+(c.position||c.role||'')),ownerCanon(l)].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
  const openL=LEADS.filter(leadOpen), wonL=LEADS.filter(l=>l.stage==='won');
  const pipe=openL.reduce((s,l)=>s+leadVal(l),0), wtd=openL.reduce((s,l)=>s+leadVal(l)*leadProb(l)/100,0), wonV=wonL.reduce((s,l)=>s+leadVal(l),0);
  const closed=LEADS.filter(l=>l.outcome&&['won','lost'].includes(l.stage));
  return `${dbBanner()}
  <div class="page-hd"><div><h1>${L('Leads','الفرص')}</h1><p class="muted">${L('Every client we have started talking to: progress, products, contacts, delivery timeline and scope document.','كل العملاء الذين بدأنا التواصل معهم: التقدم والمنتجات وجهات الاتصال والجدول الزمني ووثيقة النطاق.')}</p></div>
   ${canEditLeads()?`<button class="btn green" onclick="addLead()">＋ ${L('New lead','فرصة جديدة')}</button>`:''}</div>
  ${clientsTabs('leads')}<div class="grid g4 kpi-slim" style="margin-bottom:12px">${[[L('Open leads','الفرص المفتوحة'),openL.length,L('of','من')+' '+LEADS.length+' '+L('leads','فرصة')],[L('Open pipeline','قيمة الفرص المفتوحة'),openL.length&&openL.every(l=>!leadHasVal(l))?L('Not set','غير محددة'):sar(pipe),(()=>{const n=openL.filter(l=>!leadHasVal(l)).length;return n?`<span class="late">⚠ ${L(`${n} open lead${n>1?'s have':' has'} no value yet`,`${n} من الفرص المفتوحة بلا قيمة بعد`)}</span>`:L('total deal value','إجمالي قيمة الصفقات')})()],[L('Weighted forecast','التوقع المرجّح'),openL.length&&openL.every(l=>!leadHasVal(l))?L('Not set','غير محددة'):sar(wtd),L('value × win probability','القيمة × احتمالية الفوز')],[L('Won','تم الفوز'),sar(wonV),wonL.length+' '+L('deals','صفقة')]].map(([a,b,c])=>`<div class="card kpi-c"><span class="muted small">${a}</span><b>${b}</b><span class="small muted">${c}</span></div>`).join('')}</div>
  ${leadView==='board'?'':followUps()+(closed.length?outcomeSummary(closed):'')}
  ${leadView==='board'?'':`<div class="pipe">${STAGES.map(s=>{const n=LEADS.filter(l=>l.stage===s.id).length;return `<button class="pipe-s ${f.stage===s.id?'on':''}" style="--c:${s.c}" onclick="leadFilter.stage=leadFilter.stage==='${s.id}'?'':'${s.id}';render()"><b>${n}</b><span>${stageName(s.id)}</span></button>`}).join('')}</div>`}
  <div class="filters cfbar"><input class="txt" aria-label="${L('Search','بحث')}" placeholder="${L('Search client, contact or owner…','ابحث عن عميل أو جهة اتصال أو مسؤول…')}" value="${esc(f.q)}" oninput="leadFilter.q=this.value;clearTimeout(window._lf);window._lf=setTimeout(()=>{render();const i=document.querySelector('.cfbar input');i.focus();i.setSelectionRange(i.value.length,i.value.length)},250)">
   <select class="txt" aria-label="${L('Product','المنتج')}" onchange="leadFilter.product=this.value;render()"><option value="">${L('All products','كل المنتجات')}</option>${PRODUCTS.map(p=>`<option value="${p.id}" ${f.product===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
   ${f.stage||f.product||f.q?`<button class="btn" onclick="leadFilter={q:'',stage:'',product:''};render()">${L('Clear filters','مسح التصفية')}</button>`:''}</div>
  <div class="seg" role="group" aria-label="${L('View','العرض')}"><button class="${leadView==='board'?'on':''}" onclick="leadView='board';render()">▦ ${L('Board','لوحة')}</button><button class="${leadView==='list'?'on':''}" onclick="leadView='list';render()">☰ ${L('List','قائمة')}</button></div>
  ${leadView==='board'?pipelineBoard(list)+followUps()+(closed.length?outcomeSummary(closed):''):list.length?`<div class="card" style="padding:0;overflow:auto"><table class="leads"><thead><tr><th>${L('Client','العميل')}</th><th>${L('Stage','المرحلة')}</th><th>${L('Products','المنتجات')}</th><th>${L('Main contact','جهة الاتصال الرئيسية')}</th><th>${L('Value','القيمة')}</th><th>${L('Next step','الخطوة التالية')}</th><th>${L('Owner','المسؤول')}</th></tr></thead><tbody>
  ${list.map(l=>{const c=lc(l).find(x=>x.primary)||lc(l)[0];return `<tr onclick="go('lead','${l.id}')">
   <td><b class="lk">${esc(l.org||L('(no name)','(بدون اسم)'))}</b><div class="small muted">${esc([l.dept,l.city].filter(Boolean).join(' · '))}</div></td>
   <td><span class="spill" style="--c:${stg(l.stage).c}">${stageName(l.stage)}</span> ${salesPill(l)}<div class="meter" style="margin-top:6px;width:110px"><i style="width:${stageProgress(l.stage)}%;background:${stg(l.stage).c}"></i></div></td>
   <td>${(l.products||[]).map(id=>{const p=PRODUCTS.find(x=>x.id===id);return p?`<span class="pchip" style="--c:${p.color}">${esc(p.short)}</span>`:''}).join('')||'<span class="muted small">—</span>'}</td>
   <td>${c?`<b>${esc(c.name)}</b><div class="small muted">${esc(c.position||'')}</div>`:'<span class="muted small">—</span>'}</td>
   <td>${leadHasVal(l)?`<b>${sar(leadVal(l))}</b><div class="small muted">${leadProb(l)}% ${l.closeDate?'· '+esc(l.closeDate):''}</div>`:'<span class="muted small">—</span>'}</td>
   ${(()=>{const n=withNext(l);return `<td>${esc(n.nextStep||'—')}${n.nextSrc?` <span class="small muted" title="${L('From the action tracker','من متتبع الإجراءات')}">✓${n.nextMore?' +'+n.nextMore:''}</span>`:''}${n.nextDate?`<div class="small ${n.nextDate<todayStr()&&!['won','lost'].includes(l.stage)?'late':'muted'}">${esc(n.nextDate)}</div>`:''}</td>`})()}
   <td class="small">${esc(l.owner||'—')}</td></tr>`}).join('')}</tbody></table></div>`
  :`<div class="empty">${LEADS.length?L('No leads match these filters.','لا توجد فرص تطابق التصفية.'):L('No leads yet.','لا توجد فرص بعد.')+(canEditLeads()?` <a href="javascript:addLead()">${L('Add the first lead','أضف أول فرصة')}</a>`:'')}</div>`}`;
}
function followUps(){const today=todayStr(), wk=new Date(Date.now()+7*864e5).toISOString().slice(0,10),UN='__none';
  const owners=[...new Set(LEADS.map(ownerCanon).filter(Boolean))].sort(), me=leadFilter.owner||'';
  const mine=l=>!me||(me===UN?!(l.owner||'').trim():ownerCanon(l)===me);
  const due=LEADS.filter(l=>leadOpen(l)&&mine(l)).map(withNext).filter(l=>l.nextDate&&l.nextDate<=wk).sort((a,b)=>a.nextDate.localeCompare(b.nextDate));
  if(!LEADS.length)return '';
  const unN=LEADS.filter(l=>leadOpen(l)&&!(l.owner||'').trim()).length;
  const row=l=>`<div class="fu-row" onclick="go('lead','${l.id}')"><span class="${l.nextDate<today?'late':'muted'} small" style="min-width:92px">${l.nextDate<today?'⚠ ':''}${esc(l.nextDate)}</span><b>${esc(l.org)}</b><span class="muted">— ${esc(l.nextStep||L('(no next step written)','(لم تُكتب خطوة تالية)'))}${l.nextSrc?` <span title="${L('From the action tracker','من متتبع الإجراءات')}">✓${l.nextMore?' +'+l.nextMore:''}</span>`:''}</span><span style="flex:1"></span><span class="small muted">${esc(l.nextOwner||l.owner||L('Unassigned','غير مسند'))}</span></div>`;
  const groups=[[L('Overdue','متأخرة'),due.filter(l=>l.nextDate<today),'late'],[L('Today','اليوم'),due.filter(l=>l.nextDate===today),''],[L('Rest of the week','بقية الأسبوع'),due.filter(l=>l.nextDate>today),'']];
  return `<div class="card fu"><div class="fu-hd"><h3 class="h3s" style="margin:0">⏰ ${L('Follow-ups: overdue and due this week','المتابعات: المتأخرة والمستحقة هذا الأسبوع')}</h3><select class="txt" style="width:auto" onchange="leadFilter.owner=this.value;render()"><option value="">${L('Everyone','الجميع')}</option>${owners.map(o=>`<option ${o===me?'selected':''}>${esc(o)}</option>`).join('')}<option value="${UN}" ${me===UN?'selected':''}>${L('Unassigned','غير مسند')} (${unN})</option></select></div>
   ${due.length?groups.filter(g=>g[1].length).map(([t,a,c])=>`<div class="small ${c}" style="font-weight:700;margin:10px 0 4px">${t} <span class="muted">(${a.length})</span></div>${a.map(row).join('')}`).join(''):`<div class="small muted">${me===UN?L('No unassigned leads are due this week.','لا توجد فرص غير مسندة مستحقة هذا الأسبوع.'):L('Nothing overdue or due this week.','لا توجد متابعات متأخرة أو مستحقة هذا الأسبوع.')}</div>`}</div>`}
function outcomeSummary(closed){const cnt=(type,list)=>list.map(r=>[r,closed.filter(l=>l.stage===type&&l.outcome.reason===r[0]).length]).filter(x=>x[1]);
  const lost=cnt('lost',LOSS_REASONS), won=cnt('won',WIN_REASONS), comps=closed.filter(l=>l.stage==='lost'&&l.outcome.competitor).map(l=>l.outcome.competitor);
  const bars=(arr,c)=>arr.map(([r,n])=>`<div class="ob"><span>${L(r[1],r[2])}</span><i style="width:${n*28}px;background:${c}"></i><b>${n}</b></div>`).join('')||`<span class="small muted">—</span>`;
  return `<div class="grid g2" style="margin-bottom:14px"><div class="card"><h3 class="h3s">${L('Why we win','لماذا نفوز')}</h3>${bars(won,'#25A27F')}</div><div class="card"><h3 class="h3s">${L('Why we lose','لماذا نخسر')}</h3>${bars(lost,'#B23A3A')}${comps.length?`<div class="small muted" style="margin-top:8px">${L('Lost to','خسرنا أمام')}: ${esc([...new Set(comps)].join(', '))}</div>`:''}</div></div>`}
function addLead(){const l=blankLead();leadDraft=l;leadTab='overview';cur={view:'lead',prod:l.id,cat:'new'};history.replaceState(null,'','#leads');render();}

/* ---- Lead detail ---- */
function getLead(){if(leadDraft&&leadDraft.id===cur.prod)return leadDraft;const l=LEADS.find(x=>x.id===cur.prod);leadDraft=l?JSON.parse(JSON.stringify(l)):null;return leadDraft}
const isNew=()=>!LEADS.find(x=>x.id===cur.prod);
function vLeadOld(){ /* pre-v5.2.0 layout, kept for reference; vLead now renders the record layout (record.js) */
  if(leadsLocked())return lockedCard();
  const l=getLead(); if(!l)return dbState==='connecting'?`<div class="empty">${L('Loading…','جارٍ التحميل…')}</div>`:`<div class="empty">${L('Lead not found.','لم يتم العثور على الفرصة.')} <a href="javascript:go('leads')">${L('Back to leads','العودة إلى الفرص')}</a></div>`;
  const ed=canEditLeads(), tabs=[['overview',L('Overview','نظرة عامة')],['contacts',L('Contacts','جهات الاتصال')+` <span class="n">${lc(l).length}</span>`],['products',L('Products','المنتجات')+` <span class="n">${l.products.length}</span>`],['opps',L('Opportunities','الفرص')+` <span class="n">${(l.opps||[]).length}</span>`],['disc','🔎 '+L('Discovery','الاستكشاف')+` <span class="n">${discCount(l)}/${DISC_ITEMS.length}</span>`],['prep','📋 '+L('Meeting prep','تحضير الاجتماع')],['timeline',L('Delivery timeline','الجدول الزمني للتنفيذ')],['scope',L('Scope & Vision','النطاق والرؤية')],['activity',L('Activity','سجل النشاط')+` <span class="n">${(typeof ENG!=='undefined'&&ENG[l.id]?ENG[l.id].activities:l.activities).length}</span>`]];
  const si=STAGES.findIndex(s=>s.id===l.stage);
  return `${dbBanner()}<button class="back" onclick="leadDraft=null;go('leads')">${L('← All leads','→ كل الفرص')}</button>
  <div class="card lead-hd"><div style="flex:1"><div class="pc-cat">${esc(l.sector||L('Lead','فرصة'))}</div><h1>${esc(l.org||L('New lead','فرصة جديدة'))}</h1><div class="muted">${esc([l.dept,l.city].filter(Boolean).join(' · '))}</div>
   <div class="meta"><span class="spill" style="--c:${stg(l.stage).c}">${stageName(l.stage)}</span>${salesPill(l)}<span>${L('Owner','المسؤول')}: ${esc(l.owner||'—')}</span>${l.updatedAt?`<span>${L('Updated','آخر تحديث')}: ${esc(l.updatedAt.slice(0,10))}</span>`:''}${leadHasVal(l)?`<span>${L("Value","القيمة")}: <b>${sar(leadVal(l))}</b> · ${leadProb(l)}%</span>`:''}</div>
   ${l.outcome&&['won','lost'].includes(l.stage)?`<div class="oc ${l.stage}">${l.stage==='won'?'🏆 '+L('Won','تم الفوز'):'✕ '+L('Lost','لم تنجح')} — ${(()=>{const r=(l.stage==='won'?WIN_REASONS:LOSS_REASONS).find(x=>x[0]===l.outcome.reason);return r?L(r[1],r[2]):''})()}${l.outcome.competitor?' ('+esc(l.outcome.competitor)+')':''}${l.outcome.note?` · <span class="muted">${esc(l.outcome.note)}</span>`:''}</div>`:''}</div>
   ${ed&&!isNew()?`<button class="btn" onclick="delLead()">🗑 ${L('Delete','حذف')}</button>`:''}</div>
  <div class="stepper">${STAGES.filter(s=>s.id!=='lost').map((s,i)=>`<button class="step ${l.stage===s.id?'on':''} ${si>i&&l.stage!=='lost'?'done':''}" style="--c:${s.c}" ${ed?`onclick="setStage('${s.id}')"`:'disabled'}><i>${si>i&&l.stage!=='lost'?'✓':i+1}</i><span>${L(s.en,s.ar)}</span></button>`).join('')}
   <button class="step lost ${l.stage==='lost'?'on':''}" ${ed?`onclick="setStage('lost')"`:'disabled'}><i>✕</i><span>${L('Lost','لم تنجح')}</span></button></div>
  <div class="ptabs">${tabs.map(([id,n])=>`<button class="pt ${leadTab===id?'on':''}" onclick="leadTab='${id}';render()">${n}</button>`).join('')}</div>
  <div id="leadForm">${contactWarn(l)}${(typeof ENG!=='undefined'&&ENG[l.id]&&['contacts','activity'].includes(leadTab))?leadEngPanel(l,leadTab):({overview:lOverview,contacts:lContacts,products:lProducts,opps:lOpps,disc:lDiscovery,prep:lPrep,timeline:lTimeline,scope:lScope,activity:lActivity})[leadTab](l,ed)}</div>`;
}
function fld(l,k,label,ed,type,ph){return `<div class="field"><label>${label}</label>${ed?(type==='area'?`<textarea class="txt" rows="3" oninput="leadDraft.${k}=this.value">${esc(l[k]||'')}</textarea>`:`<input class="txt" type="${type||'text'}" value="${esc(l[k]||'')}" placeholder="${esc(ph||'')}" oninput="leadDraft.${k}=this.value">`):`<div class="ro">${esc(l[k]||'—')}</div>`}</div>`}
function saveBar(ed,label){return ed?`<div class="savebar"><button class="btn primary" onclick="commitLead()">💾 ${label||L('Save','حفظ')}</button>${isNew()?`<button class="btn" onclick="leadDraft=null;go('leads')">${L('Cancel','إلغاء')}</button>`:''}</div>`:''}
function commitLead(msg){const l=leadDraft;if(!l.org.trim()){toast(L('Enter the client name first.','أدخل اسم العميل أولاً.'));leadTab='overview';render();return}
  if(isNew()&&(!l.sourceType||!String(l.need||'').trim())){toast(L('A new lead needs its source and what is needed, in brief.','تحتاج الفرصة الجديدة إلى مصدرها والمطلوب باختصار.'));leadTab='overview';render();return}
  const wasNew=isNew();if(wasNew)leadAssignCode(l);saveLead(l).then(()=>{toast(msg||L('Saved','تم الحفظ'));if(wasNew){cur.cat='';history.replaceState(null,'','#lead-'+l.id)}render()});}
function setStage(s,force){const l=leadDraft;if(l.stage===s)return;if(!contactGate(l,s))return;if(typeof journeyGate==='function'&&!journeyGate(l,s))return;if((s==='won'||s==='lost')&&!force){outcomeForm(s);return}const from=l.stage;l.stage=s;l.activities.unshift({d:todayStr(),type:'note',text:`${L('Stage changed','تغيّرت المرحلة')}: ${stageName(from)} → ${stageName(s)}`});if(isNew()){render();return}commitLead(L('Stage updated','تم تحديث المرحلة'));;if(!isNew())journeyMirror(l)}
function outcomeForm(s){const W=s==='won',R=W?WIN_REASONS:LOSS_REASONS;window._oc={type:s,reason:'',competitor:'',note:''};
  $('#mt').textContent=W?L('Mark as won','تسجيل الفوز'):L('Mark as lost','تسجيل عدم النجاح');
  $('#mb').innerHTML=`<p class="muted" style="margin-top:0">${W?L('What made us win? This feeds the success stories.','ما سبب الفوز؟ يُستخدم في قصص النجاح.'):L('Why did we lose? This feeds the battle cards and product feedback.','لماذا لم ننجح؟ يُستخدم في بطاقات المنافسة وملاحظات المنتج.')}</p>
   <div class="field"><label>${L('Main reason','السبب الرئيسي')} *</label><div class="seg">${R.map(r=>`<label><input type="radio" name="ocr" onchange="_oc.reason='${r[0]}';segOn(this);document.getElementById('ocC').style.display=('${r[0]}'==='competitor')?'block':'none'">${L(r[1],r[2])}</label>`).join('')}</div></div>
   <div class="field" id="ocC" style="display:none"><label>${L('Which competitor?','أي منافس؟')}</label><input class="txt" oninput="_oc.competitor=this.value"></div>
   <div class="field"><label>${L('What happened (optional)','ماذا حدث (اختياري)')}</label><textarea class="txt" rows="3" oninput="_oc.note=this.value"></textarea></div>
   ${W?'':`<div class="field"><label>${L('Close date','تاريخ الإغلاق')}</label><input class="txt" type="date" value="${todayStr()}" oninput="_oc.date=this.value"></div>`}
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="closeModal()">${L('Cancel','إلغاء')}</button><button class="btn primary" onclick="saveOutcome()">${L('Save','حفظ')}</button></div>`;$('#modal').classList.add('show');}
function saveOutcome(){const o=_oc;if(!o.reason){toast(L('Choose the main reason.','اختر السبب الرئيسي.'));return}
  o.date=o.date||todayStr();leadDraft.outcome=o;leadDraft.closeDate=leadDraft.closeDate||o.date;closeModal();
  const R=o.type==='won'?WIN_REASONS:LOSS_REASONS,r=R.find(x=>x[0]===o.reason);setStage(o.type,true);
  leadDraft.activities[0].text+=` · ${L('Reason','السبب')}: ${r[1]}${o.competitor?' ('+o.competitor+')':''}${o.note?' — '+o.note:''}`;if(!isNew())saveLead(leadDraft);}
function delLead(){const l=leadDraft;$('#mt').textContent=L('Delete lead','حذف الفرصة');$('#mb').innerHTML=`<p>${L('Delete','حذف')} <b>${esc(l.org)}</b> ${L('and all its contacts, timeline and scope? This cannot be undone.','وكل جهات الاتصال والجدول الزمني والنطاق؟ لا يمكن التراجع عن ذلك.')}</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="closeModal()">${L('Cancel','إلغاء')}</button><button class="btn" style="background:#B23A3A;color:#fff;border-color:#B23A3A" onclick="doDelLead()">${L('Delete','حذف')}</button></div>`;$('#modal').classList.add('show');}
function doDelLead(){const id=leadDraft.id;closeModal();
  writeQ=writeQ.then(async()=>{await DB.collection('leads').doc(id).delete();LEADS=LEADS.filter(x=>x.id!==id);toast(L('Lead deleted','تم حذف الفرصة'));leadDraft=null;go('leads')}).catch(()=>toast(L('Could not delete.','تعذّر الحذف.')));}

function lOverview(l,ed){return `<div class="grid g2"><div class="card"><h3 class="h3s">${L('Client details','بيانات العميل')}</h3>
  ${orgField(l,ed)}${fld(l,'dept',L('Department / sector','الإدارة / القطاع'),ed)}
  <div class="grid g2" style="gap:12px">${fld(l,'sector',L('Industry','المجال'),ed,'text',L('Government, banking…','حكومي، مصرفي…'))}${fld(l,'city',L('City','المدينة'),ed)}</div>
  <div class="grid g2" style="gap:12px">${fld(l,'website',L('Website','الموقع الإلكتروني'),ed)}${sourceField(l,ed)}</div>${needField(l,ed)}
  <div class="grid g2" style="gap:12px">${leadCodeField(l,ed)}${partnerRouteField(l,ed)}</div></div>
  <div class="card"><h3 class="h3s">${L('Progress','التقدم')}</h3>${qualPanel(l,ed)}
  <div class="grid g2" style="gap:12px">${ownerField(l,ed)}<div class="field"><label>${L('Deal value (SAR)','قيمة الصفقة (ر.س)')}</label>${ed?`<input class="txt" type="number" min="0" step="1000" value="${leadVal(l)||''}" placeholder="0" oninput="leadDraft.valueNum=this.value===''?'':+this.value">`:`<div class="ro">${leadHasVal(l)?sar(leadVal(l)):L("Not set","غير محددة")}</div>`}</div></div>
  <div class="grid g2" style="gap:12px">${fld(l,'closeDate',L('Expected close date','تاريخ الإغلاق المتوقع'),ed,'date')}<div class="field"><label>${L('Win probability (%)','احتمالية الفوز (%)')}</label>${ed&&!['won','lost'].includes(l.stage)?`<input class="txt" type="number" min="0" max="100" value="${leadProb(l)}" oninput="leadDraft.prob=this.value===''?'':Math.max(0,Math.min(100,+this.value))"><small class="muted">${L('Stage default','الافتراضي للمرحلة')}: ${STAGE_PROB[l.stage]}%</small>`:`<div class="ro">${leadProb(l)}%</div>`}</div></div>
  ${leadNextPanel(l,ed)}${fld(l,'nextStep',L('Next step','الخطوة التالية'),ed)}${fld(l,'nextDate',L('Next step date','تاريخ الخطوة التالية'),ed,'date')}${fld(l,'notes',L('Notes','ملاحظات'),ed,'area')}</div></div><div style="margin-top:14px">${profileCard(l,ed)}</div>${saveBar(ed,isNew()?L('Create lead','إنشاء الفرصة'):'')}`}

function lContacts(l,ed){return `${l.contacts.length?`<div class="grid g2">${l.contacts.map((c,i)=>`<div class="card contact">${ed?`<div class="grid g2" style="gap:10px">
   <div class="field"><label>${L('Full name','الاسم الكامل')}</label><input class="txt" value="${esc(c.name)}" oninput="leadDraft.contacts[${i}].name=this.value"></div>
   <div class="field"><label>${L('Position','المنصب')}</label><input class="txt" value="${esc(c.position)}" oninput="leadDraft.contacts[${i}].position=this.value"></div>
   <div class="field"><label>${L('Email','البريد الإلكتروني')}</label><input class="txt" type="email" dir="ltr" value="${esc(c.email)}" oninput="leadDraft.contacts[${i}].email=this.value"></div>
   <div class="field"><label>${L('Mobile','الجوال')}</label><input class="txt" type="tel" dir="ltr" value="${esc(c.mobile)}" placeholder="+966 5x xxx xxxx" oninput="leadDraft.contacts[${i}].mobile=this.value"></div></div>
   <div style="display:flex;justify-content:space-between;align-items:center"><label class="small"><input type="radio" name="prim" ${c.primary?'checked':''} onchange="leadDraft.contacts.forEach((x,j)=>x.primary=j===${i})"> ${L('Main contact','جهة الاتصال الرئيسية')}</label><button class="btn" onclick="leadDraft.contacts.splice(${i},1);render()">🗑</button></div>`
   :`<div style="display:flex;justify-content:space-between"><div><b style="font-size:16px;color:var(--navy)">${esc(c.name)}</b>${c.primary?` <span class="pill green">${L('Main contact','جهة الاتصال الرئيسية')}</span>`:''}<div class="muted">${esc(c.position||'')}</div></div><div class="avatar2">${esc((c.name||'?').trim().slice(0,1))}</div></div>
   <div class="cline">✉ <span dir="ltr">${esc(c.email||'—')}</span>${c.email?`<button class="btn mini" onclick="copyText('${esc(c.email)}')">⎘</button>`:''}</div><div class="cline">📱 <span dir="ltr">${esc(c.mobile||'—')}</span>${c.mobile?`<button class="btn mini" onclick="copyText('${esc(c.mobile)}')">⎘</button>`:''}</div>`}</div>`).join('')}</div>`:`<div class="empty">${L('No contacts yet.','لا توجد جهات اتصال بعد.')}</div>`}
  ${ed?`<div class="savebar"><button class="btn" onclick="leadDraft.contacts.push({name:'',position:'',email:'',mobile:'',primary:!leadDraft.contacts.length});render()">＋ ${L('Add contact','إضافة جهة اتصال')}</button><button class="btn primary" onclick="commitLead()">💾 ${L('Save contacts','حفظ جهات الاتصال')}</button></div>`:''}`}

function lProducts(l,ed){return `<p class="muted">${L('Select the products this client needs. They feed the delivery timeline and the scope document.','اختر المنتجات التي يحتاجها العميل. تُستخدم في الجدول الزمني ووثيقة النطاق.')}</p>
  <div class="grid g4">${PRODUCTS.map(p=>{const on=l.products.includes(p.id);return `<div class="card psel ${on?'on':''}" style="--c:${p.color}" ${ed?`onclick="togProd('${p.id}')"`:''}><div class="ck">${on?'✓':''}</div><div style="height:40px;display:flex;align-items:center">${logoImg(p,p.logo!=='qiyas'?40:24)}</div><b>${esc(p.name)}</b><div class="small muted">${esc(PT(p,'cat'))}</div><a class="small" href="javascript:void(0)" onclick="event.stopPropagation();go('product','${p.id}')">${L('Open product kit →','افتح ملف المنتج ←')}</a></div>`}).join('')}</div>${saveBar(ed,L('Save products','حفظ المنتجات'))}`}
function togProd(id){const a=leadDraft.products,i=a.indexOf(id);i>=0?a.splice(i,1):a.push(id);render()}

function lActivity(l,ed){return `${ed?`<div class="card" style="margin-bottom:14px"><div style="display:grid;grid-template-columns:150px 160px 1fr auto;gap:10px;align-items:end">
   <div class="field" style="margin:0"><label>${L('Date','التاريخ')}</label><input class="txt" type="date" id="acD" value="${todayStr()}"></div>
   <div class="field" style="margin:0"><label>${L('Type','النوع')}</label><select class="txt" id="acT">${ACT_TYPES.map(t=>`<option value="${t[0]}">${L(t[1],t[2])}</option>`).join('')}</select></div>
   <div class="field" style="margin:0"><label>${L('What happened','ماذا حدث')}</label><input class="txt" id="acX" placeholder="${L('e.g. Demo of Qiyas MAPE to HR director','مثال: عرض Qiyas MAPE لمدير الموارد البشرية')}"></div>
   <button class="btn primary" onclick="addAct()">＋ ${L('Log','تسجيل')}</button></div></div>`:''}
  ${l.activities.length?`<div class="card"><div class="feed">${l.activities.map((a,i)=>{const t=ACT_TYPES.find(x=>x[0]===a.type)||ACT_TYPES[4];return `<div><span class="ico" style="background:var(--soft)">${{call:'📞',meeting:'👥',email:'✉',demo:'▶',note:'✎'}[a.type]||'✎'}</span><div style="flex:1"><b>${L(t[1],t[2])}</b> · <span class="small muted">${esc(a.d)}</span><div>${esc(a.text)}</div></div>${ed?`<button class="btn mini" onclick="leadDraft.activities.splice(${i},1);commitLead()">🗑</button>`:''}</div>`}).join('')}</div></div>`:`<div class="empty">${L('No activity logged yet.','لا يوجد نشاط مسجل بعد.')}</div>`}`}
function addAct(){const x=$('#acX').value.trim();if(!x)return;leadDraft.activities.unshift({d:$('#acD').value,type:$('#acT').value,text:x});commitLead(L('Activity logged','تم تسجيل النشاط'))}

/* ---- Delivery timeline (IIH template rules, form-based) ---- */
const fmtD=t=>{const d=new Date(t);return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`};
function lTimeline(l,ed){
  const tl=normTl(l.timeline||(l.timeline={start:nextSunday(),phases:[]}));
  if(tl.titleAr==null)tl.titleAr=l.org||''; if(tl.titleEn==null)tl.titleEn=l.org||'';
  const rows=timelineRows(tl), weeks=Math.max(12,...rows.filter(r=>r.kind!=='phase').map(r=>r.sw+r.dur+1));
  const end=rows.filter(r=>r.kind==='item').reduce((m,r)=>Math.max(m,r.end),0), startT=new Date(tl.start+'T00:00:00').getTime();
  const itemRow=id=>rows.find(r=>r.kind==='item'&&r.id===id);
  const settings=`<div class="card" style="margin-bottom:14px"><h3 class="h3s">${L('Timeline details','بيانات الجدول الزمني')}</h3>
   ${ed?`<div class="grid g4" style="gap:12px;align-items:end">
    <div class="field" style="margin:0"><label>${L('Project start date','تاريخ بداية المشروع')}</label><input class="txt" type="date" value="${tl.start}" onchange="leadDraft.timeline.start=this.value;render()"></div>
    <div class="field" style="margin:0"><label>${L('Version','الإصدار')}</label><input class="txt" value="${esc(tl.version)}" oninput="leadDraft.timeline.version=this.value"></div>
    <div class="field" style="margin:0"><label>${L('Client name in the title (Arabic)','اسم العميل في العنوان (عربي)')}</label><input class="txt" dir="rtl" value="${esc(tl.titleAr)}" oninput="leadDraft.timeline.titleAr=this.value"></div>
    <div class="field" style="margin:0"><label>${L('Client name in the title (English)','اسم العميل في العنوان (إنجليزي)')}</label><input class="txt" dir="ltr" value="${esc(tl.titleEn)}" oninput="leadDraft.timeline.titleEn=this.value"></div></div>
    <div class="savebar"><button class="btn" onclick="phaseForm()">＋ ${L('Add phase','إضافة مرحلة')}</button><button class="btn" onclick="tlFromProducts()">⚡ ${L('Draft from selected products','مسودة من المنتجات المختارة')}</button><span style="flex:1"></span><button class="btn primary" onclick="commitLead(L('Timeline saved','تم حفظ الجدول الزمني'))">💾 ${L('Save timeline','حفظ الجدول الزمني')}</button></div>`
   :`<div class="tl-sum" style="margin:0"><span>${L('Version','الإصدار')}: <b>${esc(tl.version)}</b></span><span>${esc(lang==='ar'?tl.titleAr:tl.titleEn)}</span></div>`}</div>`;
  const phRows=rows.filter(r=>r.kind==='phase');
  const phDates=(ph,r)=>{if(!r||(!ph.items.length&&!ph.start&&!ph.end))return '';const w=[];
    if(r.early.length)w.push(L('Starts before the phase start','يبدأ قبل بداية المرحلة')+': '+r.early.join(', '));if(r.late.length)w.push(L('Ends after the phase end','ينتهي بعد نهاية المرحلة')+': '+r.late.join(', '));
    return `<div class="small" style="margin-top:2px">📅 ${fmtD(r.startD)} – ${fmtD(r.end)}${r.fixedStart||r.fixedEnd?` <span class="pill" title="${L('Dates typed on the phase','تواريخ مُدخلة على المرحلة')}">${L('Set dates','تواريخ محددة')}</span>`:''}</div>${w.map(x=>`<div class="small" style="color:#B23A3A">⚠ ${esc(x)}</div>`).join('')}`};
  const phases=tl.phases.map((ph,pi)=>`<div class="card tl-phase"><div class="tl-ph-hd"><span class="ph-badge">${pi+1}</span><div style="flex:1"><b>${esc(lang==='ar'?(ph.nameAr||ph.nameEn):(ph.nameEn||ph.nameAr))||L('Phase','مرحلة')+' '+(pi+1)}</b><div class="small muted">${esc(lang==='ar'?ph.nameEn:ph.nameAr)}</div>${phDates(ph,phRows[pi])}</div>
     ${ed?`<button class="btn mini" onclick="phaseForm(${pi})">✎ ${L('Edit','تعديل')}</button><button class="btn mini" onclick="if(leadDraft.timeline.phases[${pi}].items.length&&!window._cfm${pi}){window._cfm${pi}=1;toast(L('Click again to delete the phase and its items','اضغط مرة أخرى لحذف المرحلة وبنودها'));return}leadDraft.timeline.phases.splice(${pi},1);render()">🗑</button>`:''}</div>
    ${ph.items.length?ph.items.map((it,ii)=>{const r=itemRow(it.id);return `<div class="tl-item"><span class="opp">${esc(it.opp)}</span><div style="flex:1 1 220px;min-width:0"><b>${esc(r.name||L('(unnamed item)','(بند بلا اسم)'))}</b>
       <div class="small muted">${fmtD(r.startD)} → ${fmtD(r.end)} · ${r.dur} ${L('weeks','أسابيع')} · ${L('starts week','يبدأ الأسبوع')} ${r.sw}${it.startMode==='after'&&itemRow(it.after)?` (${L('after','بعد')} ${esc(itemRow(it.after).code)})`:''}</div>
       <div class="mini-bar">${it.durs.map((d,di)=>`<i style="flex:${Math.max(+d,0.0001)};background:#${STAGE_COL[di]}" title="${L(STG_NAMES[di][0],STG_NAMES[di][1])}: ${d}"></i>`).join('')}</div></div>
       <div class="tl-tags">${it.products.map(id=>{const p=PRODUCTS.find(x=>x.id===id);return p?`<span class="pchip" style="--c:${p.color}">${esc(p.short)}</span>`:''}).join('')}<span class="pill ${it.type==='build'?'orange':'green'}">${it.type==='build'?L('New build','تطوير جديد'):L('Ready product','منتج جاهز')}</span></div>
       ${ed?`<button class="btn mini" onclick="itemForm(${pi},${ii})">✎</button><button class="btn mini" onclick="leadDraft.timeline.phases[${pi}].items.splice(${ii},1);render()">🗑</button>`:''}</div>`}).join('')
     :`<div class="small muted" style="padding:6px 0">${L('No items in this phase yet.','لا توجد بنود في هذه المرحلة بعد.')}</div>`}
    ${ed?`<button class="btn" style="margin-top:8px" onclick="itemForm(${pi})">＋ ${L('Add item','إضافة بند')}</button>`:''}</div>`).join('');
  const head=`<div class="tl-sum"><span>${L('Start','البداية')}: <b>${fmtD(startT)}</b></span><span>${L('Expected project end','نهاية المشروع المتوقعة')}: <b>${end?fmtD(end):'—'}</b></span><span>${L('Work week Sunday to Thursday','أسبوع العمل من الأحد إلى الخميس')}</span><span style="flex:1"></span>${rows.some(r=>r.kind==='item')?`<button class="btn green" onclick="dlTimeline()">⬇ ${L('Download Excel (AR + EN)','تنزيل Excel (عربي + إنجليزي)')}</button>`:''}</div>
   <div class="legend">${STG_NAMES.map((s,i)=>`<span><i style="background:#${STAGE_COL[i]}"></i>${L(s[0],s[1])}</span>`).join('')}</div>`;
  const gantt=rows.some(r=>r.kind==='item')?`<div class="gantt-wrap"><table class="gantt"><tr><th class="gl">${L('Item and stage','البند والمرحلة')}</th><th>${L('Start','البداية')}</th><th>${L('End','النهاية')}</th>${Array.from({length:weeks},(_,w)=>{const d=new Date(startT+7*w*864e5);return `<th class="wk">${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}</th>`}).join('')}</tr>
   ${rows.map(r=>{const col=r.kind==='stage'?'#'+STAGE_COL[r.stage]:r.kind==='item'?'#C0C6E3':'#DA1A5D';
     const label=r.kind==='stage'?L(STG_NAMES[r.stage][0],STG_NAMES[r.stage][1]):r.kind==='item'?`<b>${esc(r.code)}</b> ${esc(r.name||'')}`:esc(r.name);
     return `<tr class="${r.kind}"><td class="gl">${label}</td><td class="dt">${r.dur?fmtD(r.startD):''}</td><td class="dt">${r.dur?fmtD(r.end):''}</td>${Array.from({length:weeks},(_,w)=>`<td class="wk">${w>=r.sw&&w<r.sw+r.dur?`<i style="background:${col}"></i>`:''}</td>`).join('')}</tr>`}).join('')}</table></div>
   <p class="small muted">${L('Durations are first estimates pending confirmation by the technical team and the client. Each item has five sequential SDLC stages, each starting when the previous one ends. For ready products, development means configuration and customisation; for new builds it means actual development.','المدد تقديرات أولية بانتظار تأكيد الفريق التقني والعميل. لكل بند خمس مراحل متتالية، تبدأ كل منها عند انتهاء السابقة. في المنتجات الجاهزة، مرحلة التطوير تعني الإعداد والتخصيص. وفي الحلول الجديدة تعني تطويراً فعلياً.')}</p>`:'';
  return settings+(tl.phases.length?`<div class="grid g2" style="margin-bottom:14px">${phases}</div>`:`<div class="empty" style="margin-bottom:14px">${L('No phases yet.','لا توجد مراحل بعد.')} ${ed?L('Add a phase, then add each item with the form.','أضف مرحلة، ثم أضف كل بند من خلال النموذج.'):''}</div>`)+head+gantt;
}
function phaseForm(pi){const ph=pi!=null?leadDraft.timeline.phases[pi]:{nameAr:'المرحلة '+['الأولى','الثانية','الثالثة','الرابعة','الخامسة'][leadDraft.timeline.phases.length]||'',nameEn:'Phase '+(leadDraft.timeline.phases.length+1)+': ',items:[]};
  window._ph={...ph};$('#mt').textContent=pi!=null?L('Edit phase','تعديل المرحلة'):L('Add phase','إضافة مرحلة');
  $('#mb').innerHTML=`<div class="field"><label>${L('Phase name (Arabic)','اسم المرحلة (عربي)')}</label><input class="txt" dir="rtl" value="${esc(_ph.nameAr||'')}" placeholder="المرحلة الأولى: الأساس" oninput="_ph.nameAr=this.value"></div>
   <div class="field"><label>${L('Phase name (English)','اسم المرحلة (إنجليزي)')}</label><input class="txt" dir="ltr" value="${esc(_ph.nameEn||'')}" placeholder="Phase 1: Foundation" oninput="_ph.nameEn=this.value"></div>
   <div class="grid g2" style="gap:12px"><div class="field"><label>${L('Start date','تاريخ البداية')}</label><input class="txt" type="date" value="${esc(_ph.start||'')}" oninput="_ph.start=this.value"></div>
    <div class="field"><label>${L('End date','تاريخ النهاية')}</label><input class="txt" type="date" value="${esc(_ph.end||'')}" oninput="_ph.end=this.value"></div></div>
   <p class="small muted" style="margin-top:-4px">${L('Optional. Leave empty to take the dates from the items in the phase.','اختياري. اتركها فارغة لتؤخذ التواريخ من بنود المرحلة.')}</p>
   ${pi!=null&&ph.items.length?`<label class="small" style="display:block;margin-bottom:12px"><input type="checkbox" id="phMove" checked> ${L('Move the items of this phase so they start on the new start date','نقل بنود هذه المرحلة لتبدأ في تاريخ البداية الجديد')}</label>`:''}
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="closeModal()">${L('Cancel','إلغاء')}</button><button class="btn primary" onclick="savePhase(${pi!=null?pi:'null'})">${L('Save phase','حفظ المرحلة')}</button></div>`;$('#modal').classList.add('show');}
function savePhase(pi){const tl=leadDraft.timeline,s=_ph.start||'',e=_ph.end||'';
  if(s&&e&&e<s){toast(L('The end date is before the start date.','تاريخ النهاية قبل تاريخ البداية.'));return}
  if(s&&s<tl.start){toast(L('The phase starts before the project start date. Change the project start date first.','تبدأ المرحلة قبل تاريخ بداية المشروع. غيّر تاريخ بداية المشروع أولاً.'));return}
  let moved=0;
  if(pi==null)tl.phases.push({id:'P'+Date.now().toString(36),nameAr:_ph.nameAr,nameEn:_ph.nameEn,start:s,end:e,items:[]});
  else{const ph=tl.phases[pi],mv=$('#phMove');
    if(s&&s!==(ph.start||'')&&mv&&mv.checked&&ph.items.length){
      /* items that start in a set week move; items that start right after another item keep following it */
      const all=tl.phases.flatMap(p=>p.items),free=ph.items.filter(it=>it.startMode!=='after'||!all.some(x=>x.id===it.after&&x.id!==it.id));
      if(free.length){const fid=new Set(free.map(i=>i.id)),rows=timelineRows(JSON.parse(JSON.stringify(tl))).filter(r=>r.kind==='item'&&fid.has(r.id));
        const cur=Math.min(...rows.map(r=>r.sw)),to=Math.floor((new Date(s+'T00:00:00')-new Date(tl.start+'T00:00:00'))/(7*864e5)),d=to-cur;
        if(d)free.forEach(it=>{const r=rows.find(x=>x.id===it.id);it.startMode='week';it.week=Math.max(0,r.sw+d);moved++})}}
    Object.assign(ph,{nameAr:_ph.nameAr,nameEn:_ph.nameEn,start:s,end:e})}
  closeModal();render();toast(moved?L(`Phase saved — ${moved} item(s) moved. Press Save timeline.`,`تم حفظ المرحلة — نُقل ${moved} بند. اضغط حفظ الجدول الزمني.`):L('Phase saved — press Save timeline.','تم حفظ المرحلة — اضغط حفظ الجدول الزمني.'))}
function itemForm(pi,ii){const tl=leadDraft.timeline,all=tl.phases.flatMap(p=>p.items),nextOpp='Opp'+(new Set(all.map(i=>i.opp)).size+1);
  const it=ii!=null?JSON.parse(JSON.stringify(tl.phases[pi].items[ii])):{id:'I'+Date.now().toString(36),opp:nextOpp,nameAr:'',nameEn:'',products:[],type:'ready',startMode:all.length?'after':'week',after:all.length?all[all.length-1].id:'',week:0,durs:[1,1,2,1,1],notes:''};
  window._it=it;window._itPos=[pi,ii];$('#mt').textContent=ii!=null?L('Edit item','تعديل البند'):L('Add item','إضافة بند');
  const others=all.filter(x=>x.id!==it.id), opps=[...new Set(all.map(i=>i.opp))];
  $('#mb').innerHTML=`<div class="itf">
   <div class="grid g2" style="gap:12px"><div class="field"><label>${L('Phase','المرحلة')}</label><select class="txt" onchange="_itPos[2]=+this.value">${tl.phases.map((p,i)=>`<option value="${i}" ${i===pi?'selected':''}>${esc(lang==='ar'?(p.nameAr||p.nameEn):(p.nameEn||p.nameAr))}</option>`).join('')}</select></div>
    <div class="field"><label>${L('Opportunity code','رمز الفرصة')}</label><input class="txt" list="oppList" dir="ltr" value="${esc(it.opp)}" oninput="_it.opp=this.value"><datalist id="oppList">${(leadDraft.opps||[]).map(o=>`<option value="${esc(o.code)}" label="${esc(bi(o,'name'))}">`).join('')}${opps.filter(o=>!(leadDraft.opps||[]).some(x=>x.code===o)).map(o=>`<option value="${esc(o)}">`).join('')}</datalist><small class="muted">${L('Items under the same opportunity share a code, e.g. Opp1.','البنود التابعة للفرصة نفسها تشترك في الرمز، مثل Opp1.')}</small></div></div>
   <div class="grid g2" style="gap:12px"><div class="field"><label>${L('Item name (Arabic)','اسم البند (عربي)')} *</label><input class="txt" dir="rtl" value="${esc(it.nameAr)}" placeholder="تفعيل قياس في إدارة الموارد البشرية" oninput="_it.nameAr=this.value"></div>
    <div class="field"><label>${L('Item name (English)','اسم البند (إنجليزي)')} *</label><input class="txt" dir="ltr" value="${esc(it.nameEn)}" placeholder="Qiyas activation in the HR department" oninput="_it.nameEn=this.value"></div></div>
   <div class="field"><label>${L('Products in this item','المنتجات في هذا البند')}</label><div class="chips">${PRODUCTS.map(p=>`<label class="chip ${it.products.includes(p.id)?'on':''}" style="--c:${p.color}"><input type="checkbox" ${it.products.includes(p.id)?'checked':''} onchange="itProd('${p.id}',this)">${esc(p.short)}</label>`).join('')}</div></div>
   <div class="field"><label>${L('Type of work','نوع العمل')}</label><div class="seg"><label class="${it.type==='ready'?'on':''}"><input type="radio" name="ty" ${it.type==='ready'?'checked':''} onchange="_it.type='ready';segOn(this)">${L('Ready product — configuration and customisation','منتج جاهز — إعداد وتخصيص')}</label><label class="${it.type==='build'?'on':''}"><input type="radio" name="ty" ${it.type==='build'?'checked':''} onchange="_it.type='build';segOn(this)">${L('New build — actual development','تطوير جديد — تطوير فعلي')}</label></div></div>
   <div class="field"><label>${L('When does it start?','متى يبدأ؟')}</label><div class="startopt">
     <label><input type="radio" name="sm" ${it.startMode!=='after'?'checked':''} onchange="_it.startMode='week';itPrev()"> ${L('In week','في الأسبوع')} <input class="txt num" type="number" min="0" value="${it.week}" oninput="_it.week=+this.value;_it.startMode='week';this.closest('.startopt').querySelectorAll('input[name=sm]')[0].checked=true;itPrev()"> <span class="muted small">${L('(0 = project start week)','(0 = أسبوع بداية المشروع)')}</span></label>
     ${others.length?`<label><input type="radio" name="sm" ${it.startMode==='after'?'checked':''} onchange="_it.startMode='after';itPrev()"> ${L('Right after','مباشرة بعد انتهاء')} <select class="txt" style="width:auto;max-width:340px" onchange="_it.after=this.value;_it.startMode='after';this.closest('.startopt').querySelectorAll('input[name=sm]')[1].checked=true;itPrev()">${others.map(o=>`<option value="${o.id}" ${it.after===o.id?'selected':''}>${esc(o.opp)} — ${esc(lang==='ar'?(o.nameAr||o.nameEn):(o.nameEn||o.nameAr))}</option>`).join('')}</select></label>`:''}</div></div>
   <div class="field"><label>${L('Duration of each stage (weeks)','مدة كل مرحلة (بالأسابيع)')}</label><div class="durs">${STG_NAMES.map((s,i)=>`<div><span class="sdot" style="background:#${STAGE_COL[i]}"></span><small>${L(s[0],s[1])}</small><input class="txt num" type="number" min="0" step="1" value="${it.durs[i]}" oninput="_it.durs[${i}]=+this.value;itPrev()"></div>`).join('')}</div></div>
   <div class="itprev" id="itPrev"></div>
   <div class="field"><label>${L('Notes (optional)','ملاحظات (اختياري)')}</label><textarea class="txt" rows="2" oninput="_it.notes=this.value">${esc(it.notes)}</textarea></div>
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" onclick="closeModal()">${L('Cancel','إلغاء')}</button><button class="btn primary" onclick="saveItem()">${L('Save item','حفظ البند')}</button></div></div>`;
  $('#modal').classList.add('show');itPrev();}
function segOn(el){el.closest('.seg').querySelectorAll('label').forEach(l=>l.classList.toggle('on',l.contains(el)))}
function itProd(id,el){const a=_it.products,i=a.indexOf(id);el.checked?(i<0&&a.push(id)):(i>=0&&a.splice(i,1));el.parentElement.classList.toggle('on',el.checked);
  if(el.checked&&!_it.nameEn&&!_it.nameAr){const p=PRODUCTS.find(x=>x.id===id);const ins=document.querySelectorAll('.itf input[dir]');_it.nameEn=p.name+' implementation';_it.nameAr='تفعيل '+p.name;ins[1].value=_it.nameAr;ins[2].value=_it.nameEn}}
function itPrev(){const tl=JSON.parse(JSON.stringify(leadDraft.timeline)),[pi,ii]=_itPos;const ph=tl.phases[pi];if(ii!=null)ph.items[ii]=_it;else ph.items.push(_it);
  const r=timelineRows(tl).find(x=>x.kind==='item'&&x.id===_it.id);const e=document.getElementById('itPrev');if(!e||!r)return;
  e.innerHTML=`📅 ${L('Starts','يبدأ')} <b>${fmtD(r.startD)}</b> (${L('week','الأسبوع')} ${r.sw}) · ${L('ends','وينتهي')} <b>${fmtD(r.end)}</b> · ${L('total','الإجمالي')} <b>${r.dur}</b> ${L('weeks','أسابيع')}`}
function saveItem(){const it=_it;{const o=(leadDraft.opps||[]).find(x=>x.code===String(it.opp||'').trim());if(o)it.oppId=o.id;else delete it.oppId}if(!it.nameAr.trim()&&!it.nameEn.trim()){toast(L('Enter the item name (Arabic or English).','أدخل اسم البند (عربي أو إنجليزي).'));return}
  if(!it.opp.trim())it.opp='Opp1';const tl=leadDraft.timeline,[pi,ii,np]=_itPos,dest=np!=null?np:pi;
  if(ii!=null)tl.phases[pi].items.splice(ii,1,...(dest===pi?[it]:[]));if(ii==null||dest!==pi)tl.phases[dest].items.push(it);
  closeModal();if(isNew())render();else commitLead(L('Item saved','تم حفظ البند'));}
function tlFromProducts(){const l=leadDraft;if(!l.products.length){toast(L('Select products first (Products tab).','اختر المنتجات أولاً (تبويب المنتجات).'));return}
  const core=l.products.filter(id=>id!=='orbit'), other=l.products.filter(id=>id==='orbit');let n=0,prev=null;
  const mk=(ids,offset)=>ids.map((id,i)=>{n++;const p=PRODUCTS.find(x=>x.id===id),it={id:'I'+Date.now().toString(36)+n,opp:'Opp'+n,nameAr:'تفعيل '+p.name,nameEn:p.name+' implementation',products:[id],type:'ready',startMode:'week',week:offset+i,durs:[1,1,2,1,1],notes:''};return it});
  l.timeline.phases=[{id:'P1',nameAr:'المرحلة الأولى',nameEn:'Phase 1',items:mk(core.length?core:other,0)}];
  if(core.length&&other.length)l.timeline.phases.push({id:'P2',nameAr:'المرحلة الثانية',nameEn:'Phase 2',items:mk(other,8)});
  render();toast(L('Draft created — edit each item with ✎, then save.','تم إنشاء مسودة — عدّل كل بند بزر ✎ ثم احفظ.'));}
function saveBlob(name,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},1500)}
const dl={save:async({filename,data})=>saveBlob(filename,data)};
async function dlTimeline(){const l=leadDraft;const blob=buildTimelineXlsx(l);
  const name=`IIH_Delivery_Timeline_${(l.org||'client').replace(/[^\w؀-ۿ]+/g,'_')}.xlsx`;
  if(!dl){toast(L('Downloads are not available in this view.','التنزيل غير متاح في هذا العرض.'));return}
  try{await dl.save({filename:name,data:blob})}catch(e){if(e&&e.code!=='declined')toast(L('Download failed.','تعذّر التنزيل.'))}}

/* ---- Scope & Vision (IIH template) ---- */
const SC_LISTS=[['drivers','2. Background — drivers','2. الخلفية — الدوافع'],['problems','3. Problem definition','3. تعريف المشكلة'],['value','6. Expected business value','6. القيمة المتوقعة للأعمال'],['inScope','7.1 In scope','7.1 ضمن النطاق'],['outScope','7.2 Out of scope','7.2 خارج النطاق'],['assumptions','13. Assumptions','13. الافتراضات'],['constraints','14. Constraints','14. القيود']];
const SC_TABLES={objectives:[['o','Objective','الهدف'],['d','Description','الوصف']],stakeholders:[['n','Stakeholder','صاحب المصلحة'],['r','Role','الدور'],['i','Influence','مستوى التأثير']],users:[['u','User category','فئة المستخدم'],['t','Tasks','المهام'],['n','Main need','الاحتياج الرئيسي']],ai:[['a','Agent / capability','الوكيل / القدرة'],['m','Mission','المهمة'],['f','Function and outputs','الوظيفة والمخرجات']],kpis:[['i','Indicator','المؤشر'],['d','Definition','التعريف'],['b','Baseline','خط الأساس'],['t','Target','المستهدف'],['f','Frequency','الدورية']],risks:[['r','Risk','الخطر'],['o','Owner','المسؤول'],['i','Impact','الأثر'],['p','Probability','الاحتمالية'],['m','Mitigation','إجراء التخفيف']],next:[['m','Milestone','المحطة'],['o','Owner','المسؤول'],['d','Target date','التاريخ المستهدف']]};
const SC_TNAMES={objectives:['5. Strategic objectives','5. الأهداف الاستراتيجية'],stakeholders:['8. Stakeholders','8. أصحاب المصلحة'],users:['9. Target users','9. المستخدمون المستهدفون'],ai:['10. Expected AI capabilities','10. قدرات الذكاء الاصطناعي المتوقعة'],kpis:['12. Success measurement indicators','12. مؤشرات قياس النجاح'],risks:['15. Risks','15. المخاطر'],next:['16. Next steps','16. الخطوات التالية']};
const dmy=d=>{const x=d?new Date(d+'T00:00:00'):new Date();return `${String(x.getDate()).padStart(2,'0')}-${String(x.getMonth()+1).padStart(2,'0')}-${x.getFullYear()}`};
function prefillScope(l,lang){const A=lang==='ar', prods=l.products.map(id=>PRODUCTS.find(p=>p.id===id)).filter(Boolean);
  const S=l.scope||{}; const keep=(k,v)=>S[k]&&(Array.isArray(S[k])?S[k].length:String(S[k]).trim())?S[k]:v;
  return {lang, client:keep('client',l.org), dept:keep('dept',l.dept), solution:keep('solution',prods.map(p=>p.name).join(', ')), version:keep('version','0.1'), date:keep('date',dmy()), classification:keep('classification',A?'سري، للاستخدام الداخلي':'Confidential, for internal use'), preparedBy:keep('preparedBy',l.owner),
   exec:keep('exec',''), background:keep('background',''), vision:keep('vision',''), overview:keep('overview',''),
   drivers:keep('drivers',[]), problems:keep('problems',[]), value:keep('value',A?['الكفاءة: ','الجودة: ','دعم القرار: ','الخدمة: ']:['Efficiency: ','Quality: ','Decision support: ','Service: ']), inScope:keep('inScope',prods.map(p=>p.name+(A?' — ':' — ')+(A?(PROD_AR[p.id]||{}).cat||p.cat:p.cat))), outScope:keep('outScope',[]), assumptions:keep('assumptions',[]), constraints:keep('constraints',[]),
   objectives:keep('objectives',[]), stakeholders:keep('stakeholders',lc(l).map(c=>({n:c.name+(c.position?(A?'، ':', ')+c.position:''),r:c.primary?(A?'مالك الأعمال والمعتمد':'Business owner and approver'):'',i:c.primary?(A?'عالٍ':'High'):(A?'متوسط':'Medium')}))),
   users:keep('users',[]), ai:keep('ai',prods.map(p=>({a:p.name,m:A?(PROD_AR[p.id]||{}).tagline||p.tagline:p.tagline,f:''}))), kpis:keep('kpis',[]), risks:keep('risks',[]),
   next:keep('next',(A?[['اعتماد وثيقة النطاق والرؤية','مالك الحل'],['جلسات جمع المتطلبات مع كل إدارة','محلل الأعمال'],['تسليم وثيقة المتطلبات واعتمادها','محلل الأعمال / مالك الحل'],['تصميم الحل','فريق التنفيذ'],['التطوير والاختبار والإطلاق','فريق التنفيذ']]:[['Scope and Vision sign-off','Solution owner'],['Requirements sessions with each department','Business analyst'],['BRD submission and approval','Business analyst / solution owner'],['Solution design','Implementation team'],['Build, testing and go-live','Implementation team']]).map(([m,o])=>({m,o,d:''})))}}
function lScope(l,ed){
  if(!l.scope)return `<div class="card" style="text-align:center;padding:30px"><img src="assets/iih.png" alt="IIH" style="height:44px;margin-bottom:10px"><h3>${L('Scope and Vision document','وثيقة النطاق والرؤية')}</h3><p class="muted" style="max-width:620px;margin:6px auto 16px">${L('The first document after discovery. It fixes what the solution covers before any BRD work starts. We pre-fill it from this lead (client, department, products, contacts) using the IIH template; the sales team completes the rest and downloads it as Word to share with the client.','أول وثيقة بعد مرحلة الاكتشاف، وتثبّت ما يغطيه الحل قبل البدء في وثيقة متطلبات الأعمال. نعبئها مبدئياً من بيانات هذه الفرصة (العميل والإدارة والمنتجات وجهات الاتصال) باستخدام قالب IIH، ويكمل فريق المبيعات الباقي ثم ينزّلها بصيغة Word لمشاركتها مع العميل.')}</p>
   ${ed?`<button class="btn primary" onclick="leadDraft.scope=prefillScope(leadDraft,'en');render()">${L('Start in English','ابدأ بالإنجليزية')}</button> <button class="btn primary" onclick="leadDraft.scope=prefillScope(leadDraft,'ar');render()">${L('Start in Arabic','ابدأ بالعربية')}</button>`:''}</div>`;
  const S=l.scope, A=S.lang==='ar', dirA=A?'rtl':'ltr';
  const inp=(k,lab,area)=>`<div class="field"><label>${lab}</label>${ed?(area?`<textarea class="txt" dir="${dirA}" rows="${area}" oninput="leadDraft.scope.${k}=this.value">${esc(S[k]||'')}</textarea>`:`<input class="txt" dir="${dirA}" value="${esc(S[k]||'')}" oninput="leadDraft.scope.${k}=this.value">`):`<div class="ro" dir="${dirA}">${esc(S[k]||'—')}</div>`}</div>`;
  const list=([k,en,ar])=>`<div class="sc-blk"><h4>${A?ar:en}</h4>${(S[k]||[]).map((v,i)=>ed?`<div class="li"><span>•</span><input class="txt" dir="${dirA}" value="${esc(v)}" oninput="leadDraft.scope.${k}[${i}]=this.value"><button class="btn mini" onclick="leadDraft.scope.${k}.splice(${i},1);render()">✕</button></div>`:`<div class="li ro" dir="${dirA}">• ${esc(v)}</div>`).join('')}${ed?`<button class="btn mini" onclick="leadDraft.scope.${k}.push('');render()">＋ ${L('Add line','إضافة سطر')}</button>`:''}</div>`;
  const table=k=>{const cols=SC_TABLES[k];return `<div class="sc-blk"><h4>${A?SC_TNAMES[k][1]:SC_TNAMES[k][0]}</h4><table class="sc-t" dir="${dirA}"><tr>${cols.map(c=>`<th>${A?c[2]:c[1]}</th>`).join('')}${ed?'<th></th>':''}</tr>${(S[k]||[]).map((row,i)=>`<tr>${cols.map(c=>`<td>${ed?`<input class="txt" value="${esc(row[c[0]]||'')}" oninput="leadDraft.scope.${k}[${i}].${c[0]}=this.value">`:esc(row[c[0]]||'')}</td>`).join('')}${ed?`<td><button class="btn mini" onclick="leadDraft.scope.${k}.splice(${i},1);render()">✕</button></td>`:''}</tr>`).join('')}</table>${ed?`<button class="btn mini" onclick="leadDraft.scope.${k}.push({});render()">＋ ${L('Add row','إضافة صف')}</button>`:''}</div>`};
  return `<div class="card sc-bar"><img src="assets/iih.png" alt="IIH" style="height:30px"><div style="flex:1"><b>${L('Scope and Vision document','وثيقة النطاق والرؤية')}</b> · <span class="muted small">${L('Document language','لغة الوثيقة')}: ${A?'العربية':'English'}${l.scopeAlt?' · '+L('Arabic and English versions','نسختان عربية وإنجليزية'):''}</span></div>
   ${l.scopeAlt?`<button class="btn" onclick="scopeSwap()">⇄ ${A?L('Open the English version','فتح النسخة الإنجليزية'):L('Open the Arabic version','فتح النسخة العربية')}</button>`:''}${ed&&!l.scopeAlt?`<button class="btn" onclick="scopeAddLang()">＋ ${A?L('Add an English version','إضافة نسخة إنجليزية'):L('Add an Arabic version','إضافة نسخة عربية')}</button><button class="btn" onclick="leadDraft.scope.lang=leadDraft.scope.lang==='ar'?'en':'ar';render()">⇄ ${A?L('Switch to English template','التحويل إلى القالب الإنجليزي'):L('Switch to Arabic template','التحويل إلى القالب العربي')}</button>`:''}
   ${ed?`<button class="btn" onclick="leadDraft.scope=prefillScope({...leadDraft,scope:{...leadDraft.scope,client:'',dept:'',solution:'',stakeholders:[],ai:[],inScope:[],preparedBy:''}},leadDraft.scope.lang);render();toast(L('Refreshed from lead details','تم التحديث من بيانات الفرصة'))">↻ ${L('Refresh from lead','تحديث من بيانات الفرصة')}</button><button class="btn primary" onclick="commitLead(L('Scope saved','تم حفظ النطاق'))">💾 ${L('Save','حفظ')}</button>`:''}
   ${typeof ENG!=='undefined'&&ENG[l.id]&&ed?`<button class="btn" onclick="scopeToReqs()">📋 ${L('Add confirmed requirements','إضافة المتطلبات المؤكدة')}</button>`:''}<button class="btn green" onclick="dlScope()">⬇ ${L('Download Word','تنزيل Word')}</button>${l.scopeAlt?`<button class="btn green" onclick="dlScope(1)">⬇ ${L('Download both versions','تنزيل النسختين')}</button>`:''}</div>
  <div class="grid g2 sc" dir="${dirA}"><div class="card"><h4>${A?'ضبط الوثيقة':'Document control'}</h4>${inp('client',A?'الجهة':'Client')}${inp('dept',A?'الإدارة / القطاع':'Department / sector')}${inp('solution',A?'اسم الحل':'Solution name')}
    <div class="grid g2" style="gap:10px">${inp('version',A?'الإصدار':'Version')}${inp('date',A?'التاريخ':'Date')}</div>${inp('classification',A?'التصنيف':'Classification')}${inp('preparedBy',A?'المُعِد':'Prepared by')}</div>
   <div class="card">${inp('exec',A?'1. الملخص التنفيذي':'1. Executive summary',4)}${inp('background',A?'2. خلفية المبادرة':'2. Background of the initiative',3)}${inp('vision',A?'4. رؤية المبادرة':'4. Vision of the initiative',2)}${inp('overview',A?'11. التصور العام للحل':'11. High-level overview of the solution',3)}</div></div>
  <div class="grid g2 sc" dir="${dirA}"><div class="card">${SC_LISTS.slice(0,3).map(list).join('')}</div><div class="card">${SC_LISTS.slice(3).map(list).join('')}</div></div>
  <div class="card sc" dir="${dirA}">${Object.keys(SC_TABLES).map(table).join('')}</div>
  <p class="small muted">${L('The approvals table (solution owner, project manager, technology lead) is left blank in the Word file for signatures.','يُترك جدول الاعتمادات (مالك الحل، مدير المشروع، قائد التقنية) فارغاً في ملف Word للتوقيع.')}</p>`;
}
async function dlScope(both){const l=leadDraft;
  if(!dl){toast(L('Downloads are not available in this view.','التنزيل غير متاح في هذا العرض.'));return}
  toast(L('Preparing document…','جارٍ تجهيز الوثيقة…'));
  for(const S of (both&&l.scopeAlt?[l.scope,l.scopeAlt]:[l.scope]))
  try{const blob=await buildScopeDocx(S,S.lang);const name=`IIH_Scope_Vision_${(l.org||'client').replace(/[^\w؀-ۿ]+/g,'_')}_${S.lang.toUpperCase()}.docx`;await dl.save({filename:name,data:blob})}
  catch(e){if(!e||e.code!=='declined')toast(L('Download failed.','تعذّر التنزيل.'));return}}
/* A lead can hold the Scope & Vision document in both languages: "scope" is the version on screen, "scopeAlt" the other one. */
function scopeSwap(){const d=leadDraft;if(!d.scopeAlt)return;[d.scope,d.scopeAlt]=[d.scopeAlt,d.scope];render()}
function scopeAddLang(){const d=leadDraft,o=d.scope.lang==='ar'?'en':'ar';d.scopeAlt=d.scope;d.scope=prefillScope({...d,scope:null},o);render();toast(L('Fill the new version, then press Save.','املأ النسخة الجديدة ثم اضغط حفظ.'))}

/* ---- Meeting prep pack (built from the lead's products) ---- */
const KW={hr:['hr','human','chro','people','talent','recruit','موارد','بشرية','توظيف','استقطاب','مواهب'],it:['cio','cto','it ','technology','digital','ciso','security','تقنية','رقمي','أمن'],proc:['procure','purchas','contract','مشتريات','عقود'],exec:['ceo','secretary','general manager','gm','owner','president','minister','deputy','وكيل','مدير عام','رئيس','أمين'],fin:['cfo','finance','financial','مالية','مالي'],strat:['strategy','pmo','transformation','planning','استراتيج','تخطيط','تحول'],ops:['operation','عمليات','تشغيل'],data:['data','بيانات'],cx:['customer','experience','beneficiar','عملاء','تجربة','مستفيد'],mgr:['manager','head','director','lead','مدير','رئيس قسم']};
const kwOf=t=>{t=' '+String(t||'').toLowerCase()+' ';return Object.keys(KW).filter(k=>KW[k].some(w=>/^[a-z ]+$/.test(w)?new RegExp('(^|[^a-z])'+w.trim()).test(t):t.includes(w)))};
const GOALS={new:['Qualify interest and book a discovery meeting','تأهيل الاهتمام وحجز اجتماع استكشاف'],contacted:['Decide go, hold or no-bid, with the reason and the next step','قرّر: نكمل أو نوقف مؤقتاً أو لا نقدّم، مع السبب والخطوة التالية'],discovery:['Confirm the pain, the decision maker, budget and timeline','تأكيد المشكلة وصاحب القرار والميزانية والتوقيت'],demo:['Show the 3 benefits that match their pains and agree the next step','عرض 3 فوائد تطابق مشكلاتهم والاتفاق على الخطوة التالية'],scope:['Agree the Scope & Vision document and the delivery timeline','الاتفاق على وثيقة النطاق والرؤية والجدول الزمني'],proposal:['Walk through the proposal and handle objections','استعراض العرض والتعامل مع الاعتراضات'],negotiation:['Close open terms and agree the signature date','إغلاق البنود المفتوحة والاتفاق على موعد التوقيع'],won:['Kick-off and handover to delivery','بدء المشروع والتسليم لفريق التنفيذ'],lost:['Learn why and keep the relationship','فهم السبب والحفاظ على العلاقة']};
function lPrep(l){
  const prods=l.products.map(id=>PRODUCTS.find(p=>p.id===id)).filter(Boolean);
  if(!prods.length)return `<div class="empty">${L('Select the products this client needs (Products tab) and the meeting prep pack builds itself.','اختر المنتجات التي يحتاجها العميل (تبويب المنتجات) وسيُنشأ ملف تحضير الاجتماع تلقائياً.')}</div>`;
  const g=GOALS[l.stage]||GOALS.new;
  const people=lc(l).map(c=>{const k=kwOf(c.position+' '+c.name);const m=[];prods.forEach(p=>p.personas.forEach(ps=>{const pk=kwOf(ps.r);if(k.length&&pk.some(x=>k.includes(x)&&x!=='mgr'))m.push({p,ps})}));return {c,m:m.slice(0,3)}});
  const checks=[[!!lc(l).find(c=>c.primary),L('Main contact identified','تحديد جهة الاتصال الرئيسية')],[lc(l).some(c=>kwOf(c.position).includes('exec')),L('Decision maker among the contacts','صاحب القرار ضمن جهات الاتصال')],[leadVal(l)>0,L('Deal value estimated','تقدير قيمة الصفقة')],[!!l.closeDate,L('Expected close date set','تحديد تاريخ الإغلاق المتوقع')],[!!(l.nextStep&&l.nextDate),L('Next step and date agreed','الاتفاق على الخطوة التالية وتاريخها')],[!!l.scope,L('Scope & Vision started','بدء وثيقة النطاق والرؤية')],[(l.timeline&&l.timeline.phases||[]).some(p=>p.items&&p.items.length),L('Delivery timeline drafted','إعداد الجدول الزمني المبدئي')]];
  return `<div class="card prep-hd"><div style="flex:1"><div class="pc-cat">${L('Meeting prep pack','ملف تحضير الاجتماع')} · ${stageName(l.stage)}</div><h2 style="margin:4px 0">${L('Goal of the next meeting','هدف الاجتماع القادم')}: ${L(g[0],g[1])}</h2>
   <div class="muted small">${L('Built automatically from this lead\'s products and contacts. Detailed product content is in English.','يُنشأ تلقائياً من منتجات الفرصة وجهات الاتصال. المحتوى التفصيلي للمنتجات باللغة الإنجليزية.')}</div></div>
   <button class="btn primary" onclick="copyText(prepText(),L('Brief copied — paste it into an e-mail or notes','تم نسخ الملخص — الصقه في بريد أو ملاحظات'))">⎘ ${L('Copy brief','نسخ الملخص')}</button></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card"><h3 class="h3s">👥 ${L('Who is in the room','من سيحضر')}</h3>
   ${people.length?people.map(({c,m})=>`<div class="pp"><div class="avatar2">${esc((c.name||'?').trim().slice(0,1))}</div><div style="flex:1"><b>${esc(c.name)}</b> <span class="muted small">${esc(c.position||'')}</span>${c.primary?` <span class="pill green">${L('Main','رئيسي')}</span>`:''}
     ${m.length?m.map(({p,ps})=>`<div class="small" style="margin-top:4px"><span class="pchip" style="--c:${p.color}">${esc(p.short)}</span> <b>${esc(ps.r)}</b> — ${L('cares about','يهتم بـ')}: ${esc(ps.c)}. <i>${L('Show','اعرض')}: ${esc(ps.s)}</i></div>`).join(''):`<div class="small muted" style="margin-top:4px">${L('No buyer profile matched this position — ask what they care about.','لم يطابق المنصب أي شخصية — اسأل عمّا يهمه.')}</div>`}</div></div>`).join(''):`<div class="small muted">${L('No contacts yet — add them on the Contacts tab.','لا توجد جهات اتصال — أضفها من تبويب جهات الاتصال.')}</div>`}</div>
   <div class="card"><h3 class="h3s">✅ ${L('Before you go','قبل الاجتماع')}</h3>${checks.map(([ok,t])=>`<div class="ck-row ${ok?'ok':''}"><span>${ok?'✓':'○'}</span>${t}</div>`).join('')}</div></div>
  ${prods.map(p=>`<details class="acc prep-p" open><summary><span class="pchip" style="--c:${p.color}">${esc(p.short)}</span> ${esc(p.name)}</summary><div class="body">
    ${p.notYet?`<div class="note-warn">⚠ ${esc(PT(p,'notYet'))}</div>`:''}
    <div class="label">${L('30-second pitch','العرض المختصر')}</div><div class="pitch" style="font-size:16px">${esc(PT(p,'pitch'))}</div>
    <div class="grid g2" style="gap:16px">
     <div><div class="label">${L('Discovery questions','أسئلة الاستكشاف')} <span id="prepSt" class="${prepStCls()}" style="text-transform:none;letter-spacing:0">${prepStTxt()}</span> ${prepSel(l,p.id).length?`<span class="pill green">${prepSel(l,p.id).length} ${L('selected · saved','محددة · محفوظة')}</span>`:`<span class="small muted">${L('tick the ones to ask — saved on this lead','حدّد ما ستسأله — يُحفظ على هذه الفرصة')}</span>`}</div>${p.pains.length?p.pains.map(x=>`<label class="q"><input type="checkbox" ${prepSel(l,p.id).includes(x.q)?'checked':''} ${canEditLeads()?'':'disabled'} onchange="prepToggle('${p.id}',${esc(JSON.stringify(x.q))},this.checked)"><div><b>${esc(x.q)}</b><small>${L('Uncovers','يكشف')}: ${esc(x.p)}</small></div></label>`).join(''):`<div class="small muted">—</div>`}</div>
     <div><div class="label">${L('Benefits to lead with','الفوائد التي تبدأ بها')}</div>${p.features.slice(0,5).map(f=>`<div class="ben"><b>${esc(f.b)}</b><div class="small muted">${esc(f.f)}</div></div>`).join('')}
      ${p.obj.length?`<div class="label">${L('Objections to expect','اعتراضات متوقعة')}</div>${p.obj.slice(0,4).map(o=>`<div class="ben"><b>${esc(o.o)}</b><div class="small">${esc(o.r)}</div></div>`).join('')}`:''}</div></div>
    ${p.demoScript.length?`<div class="label">${L('Demo click-path','سيناريو العرض')}</div><ol class="small" style="margin:4px 0;padding-inline-start:20px">${p.demoScript.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}
    <a class="small" href="javascript:go('product','${p.id}')">${L('Open the full product kit →','افتح ملف المنتج كاملاً ←')}</a></div></details>`).join('')}`;
}
function prepText(){const l=leadDraft,prods=l.products.map(id=>PRODUCTS.find(p=>p.id===id)).filter(Boolean),g=GOALS[l.stage]||GOALS.new;
  let t=`MEETING PREP — ${l.org}\nStage: ${stg(l.stage).en} · Goal: ${g[0]}\n`;
  if(lc(l).length)t+=`\nWHO IS IN THE ROOM\n`+lc(l).map(c=>`- ${c.name}${c.position?', '+c.position:''}`).join('\n')+'\n';
  prods.forEach(p=>{t+=`\n=== ${p.name} ===\n${p.notYet?'NOTE: '+p.notYet+'\n':''}Pitch: ${p.pitch}\n\n`+(()=>{const sel=prepSel(l,p.id),qs=sel.length?p.pains.filter(x=>sel.includes(x.q)):p.pains;return (sel.length?'Questions to ask:\n':'Discovery questions:\n')+qs.map((x,i)=>`${i+1}. ${x.q}`).join('\n')})()+`\n\nBenefits to lead with:\n`+p.features.slice(0,5).map(f=>`- ${f.b} (${f.f})`).join('\n');
    if(p.obj.length)t+=`\n\nObjections to expect:\n`+p.obj.slice(0,4).map(o=>`- ${o.o} → ${o.r}`).join('\n');t+='\n'});
  return plainTxt(t);}

/* Once a lead has a client account, contacts and the activity log live there (single source of truth). */
function leadEngPanel(l,tab){const e=ENG[l.id],a=(typeof ACC!=='undefined'&&e&&ACC[e.accountId])||null;
  const hd=`<div class="note-info">${L('Contacts and activities for this client are kept in its client account, so the project manager and sales see the same record.','تُحفظ جهات الاتصال والأنشطة لهذا العميل في حساب العميل، ليرى مدير المشروع والمبيعات السجل نفسه.')} <a href="javascript:go('eng','${a?'acct':'eng'}','${a?a.id+'~people':l.id+'~activities'}')">${L('Open the client account →','افتح حساب العميل ←')}</a></div>`;
  const cs=a?(a.stakeholders||[]):(e.contacts||[]);
  if(tab==='contacts')return hd+(cs.length?`<div class="grid g2">${cs.map(c=>`<div class="card contact"><b>${esc(c.name)}</b>${c.primary?' ★':''}<div class="small muted">${esc(c.role||c.position||'')}</div><div class="small">${c.email?'✉ '+esc(c.email)+' ':''}${c.mobile?'📱 <span dir="ltr">'+esc(c.mobile)+'</span>':''}</div></div>`).join('')}</div>`:`<div class="empty">—</div>`);
  const sales=salesStageHistory(l,e);
  const es=e.accountId?accEngs(e.accountId):[e];
  return hd+es.flatMap(x=>engActs(x).map(a=>({...a,en:es.length>1?x.name:''}))).sort((x,y)=>String(y.d).localeCompare(String(x.d))).map(a=>`<div class="fu-row"><span class="small muted" style="min-width:82px">${esc(a.d)}</span><b>${esc(a.title)}</b><span class="small muted">${a.status==='planned'?L('planned','مخطط'):lbl(EACT,a.type)}${a.en?' · '+esc(a.en):''}</span></div>`).join('')+(sales.length?`<details class="small" style="margin-top:12px"><summary>${L('Sales stage history','سجل مراحل البيع')} (${sales.length})</summary>${sales.map(a=>`<div>${esc(a.d)} — ${esc(a.text)}</div>`).join('')}</details>`:'');}
/* Scope & Vision → requirements register (only the items the team ticks as confirmed) */
function scopeToReqs(){const l=leadDraft,S=l.scope;if(!S||typeof ENG==='undefined'||!ENG[l.id])return toast(L('This lead has no engagement yet.','لا يوجد ارتباط لهذه الفرصة بعد.'));
  const have=new Set(REQS.filter(r=>r.engagementId===l.id).map(r=>norm(r.title))),src=[['inScope','functional'],['assumptions','assumption'],['constraints','constraint']];
  const items=src.flatMap(([k,c])=>(S[k]||[]).filter(v=>v&&String(v).trim()).map(v=>({t:String(v).trim(),c}))).filter(x=>!have.has(norm(x.t)));
  if(!items.length)return toast(L('Nothing new to add — in-scope items, assumptions and constraints are already in the register.','لا جديد للإضافة — البنود والافتراضات والقيود موجودة في السجل.'));
  $('#mt').textContent=L('Add confirmed requirements','إضافة المتطلبات المؤكدة');$('#mb').innerHTML=`<p class="small muted">${L('Tick the items that are confirmed. They are added to the engagement as requirements with status "Identified"; the scope document is not changed.','حدّد البنود المؤكدة. تُضاف إلى الارتباط كمتطلبات بحالة "مرصود"؛ ولا تتغير وثيقة النطاق.')}</p>${items.map((x,i)=>`<label class="small" style="display:block;margin:4px 0"><input type="checkbox" class="s2r" value="${i}"> ${esc(x.t)} <span class="muted">(${lbl(REQ_CAT,x.c)})</span></label>`).join('')}<div class="savebar"><button class="btn primary" id="s2rGo">＋ ${L('Add selected','إضافة المحدد')}</button></div>`;
  $('#modal').classList.add('show');$('#s2rGo').onclick=async()=>{const sel=[...document.querySelectorAll('.s2r:checked')].map(x=>items[+x.value]);const e=ENG[l.id],t=nowIso();let n=0;
    for(const x of sel){try{const f={title:x.t,category:x.c,engagementId:l.id,accountId:e.accountId,clientName:accName(e.accountId),engName:e.name,status:'identified',ownerName:'',techOwner:'',feasibility:'pending',description:L('From the Scope & Vision document','من وثيقة النطاق والرؤية'),feasNote:'',acceptance:'',code:recCode('Q',e.accountId,'REQ'),createdAt:t,createdBy:ME.id,updatedAt:t,updatedBy:myName(),history:[{at:t,by:myName(),note:L('Added from Scope & Vision','أُضيف من وثيقة النطاق')}]};REQS.push({...f});const r={id:await addReadable('requirements',f,'Q')};audit('requirement',r.id,L('Requirement recorded','تسجيل متطلب')+': '+x.t,[],{engagementId:l.id,accountId:e.accountId});n++}catch(err){}}
    toast(`${n} ${L('requirement(s) added','متطلب أُضيف')}`);closeModal()}}

/* ---- next steps: the nearest open step moved to the action tracker wins over the text field ---- */
function leadSteps(l){return typeof ACTIONS==='undefined'?[]:ACTIONS.filter(a=>(a.engagementId||a.clientId)===l.id&&a.origin==='lead'&&openA(a)).sort((a,b)=>String(a.due||'9999').localeCompare(String(b.due||'9999')))}
function withNext(l){const s=leadSteps(l);if(!s.length)return l;const a=s[0];return {...l,nextStep:a.title,nextDate:a.due||'',nextOwner:a.ownerName||'',nextSrc:'actions',nextMore:s.length-1}}
function leadNextPanel(l,ed){const s=leadSteps(l),e=typeof ENG!=='undefined'&&ENG[l.id],can=e&&['leadership','lead'].includes(realRole)&&engState==='live';
  return `${s.length?`<div class="note-info small" style="margin-bottom:10px"><b>${L('Next steps in the action tracker','الخطوات التالية في متتبع الإجراءات')} (${s.length})</b>${s.map(a=>`<div style="margin-top:4px;cursor:pointer" onclick="actionView('${a.id}')"><span class="${isOverdue(a)?'late':'muted'}">${esc(a.due||'—')}</span> · ${esc(a.title)} <span class="muted">· ${esc(a.ownerName||L('unassigned','غير مسند'))} · ${lbl(A_STATUS,a.status)}</span></div>`).join('')}<div class="muted" style="margin-top:4px">${L('The nearest open step is shown as this lead\'s next step everywhere. Close a step in the tracker when it is done.','تظهر أقرب خطوة مفتوحة كخطوة تالية لهذه الفرصة في كل مكان. أغلق الخطوة في المتتبع عند إنجازها.')}</div></div>`:''}
  ${can&&String(l.nextStep||'').trim()?`<button class="btn sm" style="margin-bottom:10px" onclick="nextToTracker('${l.id}')">✓ ${L('Move the next step(s) to the action tracker','انقل الخطوة/الخطوات التالية إلى متتبع الإجراءات')}</button>`:''}`}
function splitSteps(t){return String(t||'').split(/\n|;|؛|•|\s(?=\d{1,2}[\.\)\-]\s)/).map(x=>x.replace(/^\s*(\d{1,2}[\.\)\-]|[-*–])\s*/,'').trim()).filter(x=>x.length>1)}
function nextToTracker(id){const l=LEADS.find(x=>x.id===id),src=(typeof leadDraft!=='undefined'&&leadDraft&&leadDraft.id===id)?leadDraft:l,steps=splitSteps(src.nextStep);if(!steps.length)return;
  const d0=src.nextDate||todayStr();
  $('#mt').textContent=L('Move next steps to the action tracker','نقل الخطوات التالية إلى متتبع الإجراءات');
  $('#mb').innerHTML=`<p class="small muted">${L('Each step becomes an action on this client\'s engagement with its own owner and date. Project managers working on the engagement can see them.','تصبح كل خطوة إجراءً على ارتباط هذا العميل بمسؤول وتاريخ خاصين. يمكن لمديري المشاريع العاملين على الارتباط رؤيتها.')}</p>
   ${steps.map((t,i)=>`<div class="na-row"><label class="small"><input type="checkbox" id="ns_on${i}" checked></label><input class="txt" id="ns_t${i}" value="${esc(t)}">${ownerInput('ns_o'+i,src.owner||'')}<input class="txt" type="date" id="ns_d${i}" value="${esc(d0)}"><select class="txt" id="ns_p${i}">${optList(PRIO,'medium')}</select></div>`).join('')}
   <label class="small" style="display:block;margin-top:10px"><input type="checkbox" id="ns_clear" checked> ${L('Clear the Next step field afterwards (the steps live in the tracker)','امسح حقل الخطوة التالية بعد ذلك (الخطوات موجودة في المتتبع)')}</label>
   <div class="savebar"><button class="btn primary" id="nsGo">✓ ${L('Create actions','إنشاء الإجراءات')}</button></div>`;
  $('#modal').classList.add('show');
  $('#nsGo').onclick=async()=>{let n=0,dup=0;for(let i=0;i<steps.length;i++){if(!$('#ns_on'+i).checked)continue;const t=$('#ns_t'+i).value.trim();if(!t)continue;
      if(findDup(id,t)){dup++;continue}try{await actionCreate({engagementId:id,title:t,ownerName:$('#ns_o'+i).value.trim(),team:'presales',due:$('#ns_d'+i).value,priority:$('#ns_p'+i).value,source:'internal',origin:'lead',description:L('Moved from the lead\'s Next step','نُقل من الخطوة التالية للفرصة')});n++}catch(e){toast(isDenied(e)?L('Not allowed.','غير مسموح.'):e.message);return}}
    if($('#ns_clear').checked&&n){const c=JSON.parse(JSON.stringify(l));c.nextStep='';c.nextDate='';if(typeof leadDraft!=='undefined'&&leadDraft&&leadDraft.id===id){leadDraft.nextStep='';leadDraft.nextDate=''}await saveLead(c)}
    closeModal();toast(`${n} ${L('action(s) created','إجراء أُنشئ')}${dup?` · ${dup} ${L('already in the tracker','موجودة في المتتبع')}`:''}`);render()}}

/* Account owner: chosen from the people who have access to the portal */
let LEAD_PEOPLE=null;
function portalPeople(){if(typeof PEOPLE!=='undefined'&&PEOPLE.length)return PEOPLE;
  if(LEAD_PEOPLE===null){LEAD_PEOPLE=[];DB.collection('users').get().then(q=>{LEAD_PEOPLE=q.docs.map(d=>({uid:d.id,name:d.data().name||d.data().email,email:d.data().email,role:d.data().role})).filter(p=>p.role&&p.role!=='pending');render()}).catch(()=>{})}
  return LEAD_PEOPLE}
function ownerField(l,ed){const cur=(l.owner||'').trim();
  if(!ed)return `<div class="field"><label>${L('Account owner (IIH)','المسؤول عن الحساب (IIH)')}</label><div class="ro">${esc(cur||'—')}</div></div>`;
  const ppl=portalPeople().slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))),known=ppl.some(p=>p.name===cur);
  return `<div class="field"><label>${L('Account owner (IIH)','المسؤول عن الحساب (IIH)')}</label><select class="txt" onchange="const o=this.selectedOptions[0];leadDraft.owner=this.value;leadDraft.ownerUid=o.dataset.uid||'';">
   <option value="" ${cur?'':'selected'}>${L('— Unassigned —','— غير مسند —')}</option>
   ${cur&&!known?`<option value="${esc(cur)}" selected>${esc(cur)} ${L('(not a portal user)','(ليس مستخدماً في البوابة)')}</option>`:''}
   ${ppl.map(p=>`<option value="${esc(p.name)}" data-uid="${esc(p.uid)}" ${p.name===cur?'selected':''}>${esc(p.name)}${p.role?' · '+L(...(ROLES[p.role]||[p.role,p.role])):''}</option>`).join('')}</select>
   ${!ppl.length?`<small class="muted">${L('Loading the people with access…','جارٍ تحميل الأشخاص ذوي الوصول…')}</small>`:''}</div>`}

/* One owner, however the name was typed: matches the portal account when it is the same person
   (case, spaces and up to two typing slips ignored) and groups close spellings together. */
const ownNorm=s=>String(s||'').toLowerCase().replace(/[^a-z؀-ۿ0-9]/g,'');
function ownDist(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(a.length+1)].map((_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
function ownerCanon(l){const raw=(l.owner||'').trim();if(!raw)return '';const ppl=typeof portalPeople==='function'?portalPeople():[];
  if(l.ownerUid){const p=ppl.find(x=>x.uid===l.ownerUid);if(p)return p.name}
  const n=ownNorm(raw);const hit=ppl.find(p=>{const m=ownNorm(p.name);return m===n||(n.length>5&&ownDist(m,n)<=2)});if(hit)return hit.name;
  const other=LEADS.map(x=>(x.owner||'').trim()).filter(Boolean).sort().find(o=>{const m=ownNorm(o);return m===n||(n.length>5&&ownDist(m,n)<=2)});return other||raw}

/* Meeting prep: the questions ticked are saved on the lead, so preparation can be finished later */
const prepSel=(l,pid)=>((l.prep||{}).questions||{})[pid]||[];
let prepPending=0,prepState='',prepFor='';
window.addEventListener('beforeunload',e=>{if(prepPending){e.preventDefault();e.returnValue=''}});
function prepStatus(){const el=document.getElementById('prepSt');if(!el)return;el.className=prepStCls();el.textContent=prepStTxt()}
const prepStCls=()=>'small '+(prepState==='err'?'late':prepState==='ok'?'':'muted');
const prepStTxt=()=>prepFor!==(leadDraft&&leadDraft.id)?'':prepPending?L('⏳ Saving…','⏳ جارٍ الحفظ…'):prepState==='ok'?L('✓ Saved','✓ تم الحفظ'):prepState==='err'?L('⚠ Not saved — tick again to retry','⚠ لم يُحفظ — حدّد مرة أخرى لإعادة المحاولة'):'';
function prepToggle(pid,q,on){if(!canEditLeads())return;const upd=l=>{l.prep=l.prep||{};l.prep.questions=l.prep.questions||{};const a=new Set(l.prep.questions[pid]||[]);on?a.add(q):a.delete(q);l.prep.questions[pid]=[...a];l.prep.updatedAt=new Date().toISOString();l.prep.updatedBy=(ME&&(ME.name||ME.email))||''};
  if(leadDraft)upd(leadDraft);const base=LEADS.find(x=>x.id===(leadDraft&&leadDraft.id));if(!base)return;upd(base);
  prepPending++;prepState='';prepFor=base.id;prepStatus();
  saveLead(JSON.parse(JSON.stringify(base))).then(okd=>{prepPending--;if(!prepPending)prepState=okd===false?'err':'ok';else if(okd===false)prepState='err';prepStatus()})}


/* Sales stage history = what was copied at migration + any stage changes made on the lead since (nothing hidden) */
function salesStageHistory(l,e){const isN=a=>/^(Stage changed|تغيّرت المرحلة)/.test((a&&a.text)||'');const leg=((e&&e.legacyStageNotes)||[]).map(n=>({d:n.d||'',text:n.text||''}));
  const seen=new Set(leg.map(n=>n.d+'|'+n.text)),extra=(l.activities||[]).filter(isN).map(a=>({d:a.d||'',text:a.text||'',since:true})).filter(n=>!seen.has(n.d+'|'+n.text));
  return [...extra,...leg].sort((a,b)=>String(b.d).localeCompare(String(a.d)))}

/* ===== Journey phase 1: qualification, sales status, source, need, linking to an existing client ===== */
const LEAD_SOURCES=[['direct','Direct relationship','علاقة مباشرة'],['referral','Referral','إحالة'],['etimad','Etimad tender','منافسة اعتماد'],['other','Other','أخرى']];
const SALES_ST={open:['Open','مفتوحة','#DA1A5D'],onhold:['On hold','معلّقة','#E0A13A'],nobid:['No-bid','لن نقدّم','#6E6A7C'],won:['Won','تم الفوز','#1FA27A'],lost:['Lost','لم تنجح','#C0392B']};
const salesStatus=l=>['won','lost'].includes(l.stage)?l.stage:(l.salesStatus||'open');
const leadOpen=l=>!['won','lost'].includes(l.stage)&&salesStatus(l)!=='nobid';
const salesPill=l=>{const k=salesStatus(l),v=SALES_ST[k];return k==='open'?'':`<span class="spill" style="--c:${v[2]}">${L(v[0],v[1])}${k==='onhold'&&l.qual&&l.qual.reviewDate?' · '+L('review','مراجعة')+' '+esc(l.qual.reviewDate):''}</span>`};
function sourceField(l,ed){const k=l.sourceType||'',lab=L('Lead source','مصدر الفرصة');
  if(!ed){const v=LEAD_SOURCES.find(x=>x[0]===k);return `<div class="field"><label>${lab}</label><div class="ro">${v?L(v[1],v[2]):''}${l.source?(v?' — ':'')+esc(l.source):(v?'':'—')}</div></div>`}
  return `<div class="field"><label>${lab}${isNew()?' *':''}</label><select class="txt" onchange="leadDraft.sourceType=this.value"><option value="">${L('— choose —','— اختر —')}</option>${LEAD_SOURCES.map(x=>`<option value="${x[0]}" ${x[0]===k?'selected':''}>${L(x[1],x[2])}</option>`).join('')}</select><input class="txt" style="margin-top:6px" value="${esc(l.source||'')}" placeholder="${L('Detail (referred by, tender number…)','تفاصيل (من أحال، رقم المنافسة…)')}" oninput="leadDraft.source=this.value"></div>`}
function needField(l,ed){const lab=L('What is needed, in brief','المطلوب باختصار');
  return ed?`<div class="field"><label>${lab}${isNew()?' *':''}</label><textarea class="txt" rows="2" oninput="leadDraft.need=this.value">${esc(l.need||'')}</textarea></div>`:(l.need?`<div class="field"><label>${lab}</label><div class="ro" style="white-space:pre-wrap">${esc(l.need)}</div></div>`:'')}
/* same client typed again → join its account instead of creating a second one */
function accMatch(name){if(typeof ACC==='undefined'||!name)return null;const n=ownNorm(name);if(n.length<3)return null;return Object.values(ACC).find(a=>ownNorm(a.name)===n)||null}
function orgField(l,ed){const lab=L('Client / organisation name','اسم العميل / الجهة')+' *';
  if(!ed)return `<div class="field"><label>${lab}</label><div class="ro">${esc(l.org||'—')}</div></div>`;
  const hasEng=typeof ENG!=='undefined'&&ENG[l.id],m=!hasEng&&accMatch(l.org);
  return `<div class="field"><label>${lab}</label><input class="txt" list="accNames" value="${esc(l.org||'')}" oninput="leadDraft.org=this.value;const m=accMatch(this.value),h=document.getElementById('orgHint');if(h)h.innerHTML=m&&!(typeof ENG!=='undefined'&&ENG[leadDraft.id])?orgHintTxt(m):''"><datalist id="accNames">${typeof ACC!=='undefined'?Object.values(ACC).map(a=>`<option value="${esc(a.name)}">`).join(''):''}</datalist><small id="orgHint" class="muted">${m?orgHintTxt(m):''}</small></div>`}
const orgHintTxt=a=>`🔗 ${L('Existing client — this opportunity will be added to its account','عميل موجود — ستُضاف هذه الفرصة إلى حسابه')}: <b>${esc(a.name)}</b> (${accEngs(a.id).length} ${L('engagement(s)','ارتباط')})`;
/* qualification decision: go, hold (review date) or no-bid, with a reason; missing conditions become actions */
function qualPanel(l,ed){if(['won','lost'].includes(l.stage))return '';const q=l.qual,st=salesStatus(l);
  const can=ed||canEditLeads(),warn=!isNew()&&leadOpen(l)&&(!(l.owner||'').trim()||!withNext(l).nextDate);
  return `${warn?`<div class="note-warn small" style="margin-bottom:10px">⚠ ${L('A lead needs an owner and a first dated action.','تحتاج الفرصة إلى مسؤول وإجراء أول بتاريخ.')}</div>`:''}
  <div class="card" style="background:var(--soft);margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b>${L('Qualification decision','قرار التأهيل')}</b>${salesPill(l)}</div>
  ${q?`<div class="small" style="margin-top:6px">${q.decision==='go'?'✓ '+L('Go','نكمل'):q.decision==='hold'?'⏸ '+L('Hold','إيقاف مؤقت'):'✕ '+L('No-bid','لن نقدّم')} — ${esc(q.reason)} <span class="muted">· ${esc(q.by||'')} · ${esc(String(q.at||'').slice(0,10))}</span>${q.conditions&&q.conditions.length?`<div class="muted">${L('Missing conditions sent to the action tracker','شروط ناقصة أُرسلت إلى متتبع الإجراءات')}: ${q.conditions.map(esc).join(' · ')}</div>`:''}</div>`:`<div class="small muted" style="margin-top:6px">${L('Not decided yet. A tender can be qualified from its documents without a contact.','لم يُتخذ القرار بعد. يمكن تأهيل منافسة من وثائقها دون جهة اتصال.')}</div>`}
  ${can&&!isNew()?`<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" onclick="qualForm('go')">✓ ${L('Go','نكمل')}</button><button class="btn sm" onclick="qualForm('hold')">⏸ ${L('Hold','إيقاف مؤقت')}</button><button class="btn sm" onclick="qualForm('nobid')">✕ ${L('No-bid','لن نقدّم')}</button>${st!=='open'?`<button class="btn sm" onclick="qualForm('reopen')">↺ ${L('Reopen','إعادة فتح')}</button>`:''}</div>`:''}</div>`}
function qualForm(dec){const l=leadDraft,T={go:L('Go: continue with this opportunity','نكمل في هذه الفرصة'),hold:L('Hold: pause and review later','إيقاف مؤقت ومراجعة لاحقاً'),nobid:L('No-bid: we will not submit','لن نقدّم'),reopen:L('Reopen the opportunity','إعادة فتح الفرصة')};
  $('#mt').textContent=T[dec];
  $('#mb').innerHTML=`<div class="field"><label>${L('Reason','السبب')} *</label><textarea class="txt" id="qf_r" rows="3"></textarea></div>
   ${dec==='hold'?`<div class="field"><label>${L('Review date','تاريخ المراجعة')} *</label><input class="txt" type="date" id="qf_d" value="${dAdd(30)}"></div>`:''}
   ${dec==='go'||dec==='hold'?`<div class="field"><label>${L('Missing conditions (optional) — each becomes an action with an owner and a date','شروط ناقصة (اختياري) — يصبح كل منها إجراءً بمسؤول وتاريخ')}</label><div id="qf_c"></div><button class="btn sm" onclick="qfAdd()">＋ ${L('Condition','شرط')}</button></div>`:''}
   <div class="savebar"><button class="btn primary" onclick="qualSave('${dec}')">💾 ${L('Save decision','حفظ القرار')}</button></div>`;
  window._qfN=0;$('#modal').classList.add('show')}
function qfAdd(){const i=window._qfN++;const d=document.createElement('div');d.className='na-row';d.innerHTML=`<input class="txt" id="qc_t${i}" placeholder="${L('What is missing','ما الناقص')}">${ownerInput('qc_o'+i,leadDraft.owner||'')}<input class="txt" type="date" id="qc_d${i}" value="${dAdd(7)}">`;$('#qf_c').appendChild(d)}
async function qualSave(dec){const l=leadDraft,r=$('#qf_r').value.trim();if(!r)return toast(L('Write the reason.','اكتب السبب.'));
  const rd=dec==='hold'?$('#qf_d').value:'';if(dec==='hold'&&!rd)return toast(L('Choose a review date.','اختر تاريخ المراجعة.'));
  const conds=[];for(let i=0;i<(window._qfN||0);i++){const t=($('#qc_t'+i)||{}).value;if(t&&t.trim())conds.push({t:t.trim(),o:$('#qc_o'+i).value.trim(),d:$('#qc_d'+i).value})}
  const from=salesStatus(l);
  l.qual={decision:dec==='reopen'?(l.qual&&l.qual.decision)||'go':dec,reason:r,reviewDate:rd,conditions:conds.map(c=>c.t),by:(ME&&(ME.name||ME.email))||'',at:new Date().toISOString()};
  l.salesStatus=dec==='hold'?'onhold':dec==='nobid'?'nobid':'open';
  const lbl2={go:L('Qualified: go','التأهيل: نكمل'),hold:L('Put on hold','تم الإيقاف المؤقت'),nobid:L('No-bid','لن نقدّم'),reopen:L('Reopened','أعيد الفتح')}[dec];
  l.activities.unshift({d:todayStr(),type:'note',text:`${lbl2}: ${r}${rd?' · '+L('review','مراجعة')+' '+rd:''}`});
  if(dec==='go'&&['new','contacted'].includes(l.stage)){const f=l.stage;l.stage='discovery';l.activities.unshift({d:todayStr(),type:'note',text:`${L('Stage changed','تغيّرت المرحلة')}: ${stageName(f)} → ${stageName('discovery')}`})}
  closeModal();await saveLead(l);
  if(conds.length&&typeof ENG!=='undefined'&&ENG[l.id]&&typeof actionCreate==='function'){for(const c of conds){try{if(!findDup(l.id,c.t))await actionCreate({engagementId:l.id,title:c.t,ownerName:c.o,team:'presales',due:c.d,priority:'high',source:'internal',origin:'lead',description:L('Missing qualification condition','شرط تأهيل ناقص')})}catch(e){}}}
  toast(L('Decision saved','تم حفظ القرار'));render()}

/* ---- v5.3.0: readable lead and client IDs ---- */
function leadCodeOf(l){if(l.clientCode)return l.clientCode;const e=typeof ENG!=='undefined'&&(ENG[l.id]||null),a=e&&ACC[e.accountId];return a&&a.code||''}
function leadCodeField(l,ed){const nw=isNew(),ex=nw?accMatch(l.org):null;
  if(!nw)return codeField(leadCodeOf(l),false,'');
  if(ex)return `<div class="field"><label>${L('Client code','رمز العميل')}</label><div class="ro">${ex.code?`<b>${esc(ex.code)}</b> · ${L('from the existing client account','من حساب العميل الموجود')}`:L('The existing client account has no code yet: Leadership can set one on the account.','لا يوجد رمز لحساب العميل الحالي بعد: يمكن للقيادة تحديده من الحساب.')}</div></div>`;
  const sug=codeUnique(l.clientCode||codeSuggest(l.org));
  return codeField(l.clientCode||'',ed,"leadDraft.clientCode=this.value.toUpperCase().replace(/[^A-Z0-9]/g,'');this.value=leadDraft.clientCode;const h=this.nextElementSibling;if(h)h.textContent=codeHint(leadDraft.clientCode)",codeHint(l.clientCode)||L('Leave empty to use ','اتركه فارغاً لاستخدام ')+sug)}
function codeHint(c){if(!c)return '';if(!codeOk(c))return L('2–8 letters or digits, starting with a letter.','من 2 إلى 8 أحرف أو أرقام، يبدأ بحرف.');return codeTaken(c)?L('Already used by another client: ','مستخدم لعميل آخر: ')+codeUnique(c)+L(' will be used.',' سيُستخدم.'):L('Lead ID will be ','معرّف الفرصة سيكون ')+leadIdFor(c)}
function leadAssignCode(l){const ex=accMatch(l.org);let code='';
  if(ex){code=ex.code||'';if(!code)return}            /* existing account without a code: keep the older ID format */
  else{code=codeUnique(codeOk(l.clientCode)?l.clientCode:codeSuggest(l.org))}
  l.clientCode=code;const nid=leadIdFor(code);if(nid!==l.id){l.id=nid;cur.prod=nid}}
/* ---- v5.3.0: partner route on the lead (changes the proposal path) ---- */
const PARTNER_ROLES=[['prime','Partner is prime; IIH delivers through the partner','الشريك هو المتعاقد الرئيسي؛ وتنفذ IIH من خلاله'],['sub','IIH is prime; partner supports delivery','IIH المتعاقد الرئيسي؛ ويدعم الشريك التنفيذ'],['referral','Partner referred the client only','الشريك أحال العميل فقط']];
function partnerRouteField(l,ed){const p=l.partner||null,lab=L('Route to the client','المسار إلى العميل');
  if(!ed)return `<div class="field"><label>${lab}</label><div class="ro">${p&&p.id?`🤝 <b>${esc(p.name||p.id)}</b> · ${esc(lbl(PARTNER_ROLES,p.role)||'')}`:L('Direct (no partner)','مباشر (بدون شريك)')}</div></div>`;
  const list=Object.values(typeof PARTNERS!=='undefined'?PARTNERS:{}).sort((a,b)=>a.name.localeCompare(b.name));
  return `<div class="field"><label>${lab}</label><select class="txt" onchange="leadSetPartner(this.value)"><option value="">${L('Direct (no partner)','مباشر (بدون شريك)')}</option>${list.map(x=>`<option value="${x.id}" ${p&&p.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
   ${p&&p.id?`<select class="txt" style="margin-top:6px" onchange="leadDraft.partner.role=this.value">${PARTNER_ROLES.map(r=>`<option value="${r[0]}" ${p.role===r[0]?'selected':''}>${L(r[1],r[2])}</option>`).join('')}</select>
   <label class="small" style="display:flex;gap:6px;margin-top:6px"><input type="checkbox" ${p.agreed?'checked':''} onchange="leadDraft.partner.agreed=this.checked"> ${L('Proposal path agreed with the partner (who submits, role split, pricing)','تم الاتفاق مع الشريك على مسار العرض (من يقدّم، تقسيم الأدوار، التسعير)')}</label>`:''}
   ${!list.length?`<small class="muted">${L('Add partners in Clients → Partners first.','أضف الشركاء أولاً من العملاء ← الشركاء.')}</small>`:''}</div>`}
function leadSetPartner(id){if(!id){leadDraft.partner=null}else{const x=PARTNERS[id];leadDraft.partner={id,name:x?x.name:'',role:(leadDraft.partner&&leadDraft.partner.role)||'prime'}}render()}
