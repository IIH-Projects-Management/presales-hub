/* ---- Release 1 of the redesign (v5.0.0): top menu with hover drop-downs, and Home ("My work") ----
   No data changes: the menu and Home read the same leads, engagements, actions and risks as before.
   Landing page: Leadership → Insights (Leadership summary); account managers, PMs and others → Home; clients → Products. */
const landing=()=>role==='client'?'home':(role==='leadership'&&realRole==='leadership')?'exec':'work';
function goLanding(){go(landing())}
const ICO={chev:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  gear:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>'};
const canOps=()=>['leadership','lead','pm','viewer'].includes(role)&&['leadership','lead','pm','viewer'].includes(realRole);
const canLeads=()=>!['pm','viewer','client'].includes(role);
function mnClose(){const t=$('#tabs');if(t){t.classList.add('mn-x');if(document.activeElement&&t.contains(document.activeElement))document.activeElement.blur()}}
function mnItem(title,sub,js,extra){return `<button type="button" class="mn-it" onclick="mnClose();${js}"><b>${title}${extra||''}</b>${sub?`<small>${sub}</small>`:''}</button>`}
function mnGroup(key,label,on,items,cls){return `<div class="mi ${cls||''}"><button type="button" class="mt ${on?'on':''}" aria-haspopup="true" onclick="this.focus()">${label} ${ICO.chev}</button><div class="dd ${items.length<4?'one':''}" role="menu">${items.join('')}</div></div>`}
function renderTabs(){
  const v=cur.view,n=x=>x?` <span class="n">${x}</span>`:'';let t='';
  if(role!=='client')t+=`<div class="mi"><button type="button" class="mt ${v==='work'?'on':''}" onclick="mnClose();go('work')">${L('Home','الرئيسية')}</button></div>`;
  if(role!=='client'){const it=[];
    if(canLeads()){it.push(mnItem(L('Leads','الفرص'),L('Sales opportunities and their journey','فرص المبيعات ورحلتها'),"go('leads')",n(LEADS.filter(leadOpen).length)));
      if(typeof canEditLeads==='function'&&canEditLeads())it.push(mnItem('＋ '+L('New lead','فرصة جديدة'),L('Register a new client need','تسجيل احتياج عميل جديد'),"go('leads');addLead()"))}
    if(canOps()){const od=ACTIONS.filter(isOverdue).length;
      it.push(mnItem(L('Client engagements','ارتباطات العملاء'),L('Dashboard of every client engagement','لوحة كل ارتباطات العملاء'),"go('eng')"),
        mnItem(L('Client accounts','حسابات العملاء'),L('Profiles, people and engagements','الملفات والأشخاص والارتباطات'),"go('eng','accounts')"),
        mnItem(L('Actions','الإجراءات'),L('Owners, due dates and status','المسؤولون والمواعيد والحالة'),"go('eng','actions')",od?` <span class="n" style="background:#C0392B;color:#fff">${od}</span>`:''),
        mnItem(L('Risks and issues','المخاطر والمشكلات'),L('Open risks, blockers and dependencies','المخاطر والعوائق والاعتماديات المفتوحة'),"go('eng','risks')"),
        mnItem(L('Decisions','القرارات'),L('Taken and pending','المتخذة والمعلقة'),"go('eng','decs')"),
        mnItem(L('Requirements','المتطلبات'),L('What each client asked for','ما طلبه كل عميل'),"go('eng','reqs')"))}
    else if(role==='presales'){const mine=ACTIONS.filter(a=>a.ownerUid===ME.id&&openA(a)).length;it.push(mnItem(L('My actions','إجراءاتي'),L('What you owe clients and colleagues','ما عليك للعملاء والزملاء'),"go('eng','actions','mine')",n(mine)))}
    if(it.length)t+=mnGroup('clients',L('Clients','العملاء'),['leads','lead','eng'].includes(v)&&!(v==='eng'&&['stages','audit'].includes(cur.prod)),it)}
  {const ps=PRODUCTS.filter(p=>role!=='client'||p.status!=='Draft');const it=ps.map(p=>mnItem(esc(p.name)+(p.status==='Draft'?` <span class="pill" style="font-size:10px">${L('Draft','مسودة')}</span>`:''),esc(PT(p,'cat')||''),`go('product','${p.id}')`));
    it.push(mnItem(L('All products','كل المنتجات'),L('The product library','مكتبة المنتجات'),"go('home')"));
    if(role!=='client')it.push(mnItem(L('Product finder','مكتشف المنتج'),L('Match a client need to products','طابق احتياج العميل مع المنتجات'),"go('finder')"),mnItem(L('Templates','القوالب'),L('Scope & Vision, delivery timeline','النطاق والرؤية، الجدول الزمني'),"go('templates')"));
    t+=mnGroup('products',L('Products','المنتجات'),['home','product','finder','templates','pedit'].includes(v),it,'wide')}
  if(role==='leadership'&&realRole==='leadership')t+=mnGroup('insights',L('Insights','المؤشرات'),v==='exec'||(v==='eng'&&cur.prod==='audit'),[
    mnItem(L('Leadership summary','ملخص القيادة'),L('Pipeline, owners, wins, risks and the management email','خط الفرص والمسؤولون والفوز والمخاطر ورسالة الإدارة'),"go('exec')"),
    mnItem(L('Engagement dashboard','لوحة الارتباطات'),L('Health of every client engagement','سلامة كل ارتباطات العملاء'),"go('eng')"),
    mnItem(L('Audit trail','سجل التدقيق'),L('Who changed what, and when','من غيّر ماذا ومتى'),"go('eng','audit')")]);
  if(role!=='client')t+=mnGroup('guide',L('Platform guide','دليل المنصة'),v==='setup',[
    mnItem(L('Platform guide','دليل المنصة'),L('Help centre by role and by area','مركز المساعدة حسب الدور والمجال'),"HELP_ART=null;go('setup')"),
    mnItem(L('Formatting text','تنسيق النص'),L('Bold, bullets and numbers','الغامق والنقاط والترقيم'),"openHelp('formatting')"),
    mnItem(L('Opportunities and roadmap','الفرص وخارطة الطريق'),L('Register, goals, phases and documents','السجل والأهداف والمراحل والوثائق'),"openHelp('lead-opps')"),
    mnItem(L('Lead tabs','تبويبات الفرصة'),L('What each tab of a lead is for','الغرض من كل تبويب في الفرصة'),"openHelp('lead-tabs')")]);
  if(role!=='client'){const it=[mnItem(L('Access levels','مستويات الوصول'),L('Who can see and edit what','من يرى ويعدّل ماذا'),"go('users')")];
    if(realRole==='leadership'&&canOps())it.push(mnItem(L('Engagement stages','مراحل الارتباط'),L('Names, colours and exit criteria','الأسماء والألوان ومعايير الخروج'),"go('eng','stages')"));
    t+=`<div class="mi set"><button type="button" class="mt ${v==='users'||(v==='eng'&&cur.prod==='stages')?'on':''}" aria-haspopup="true" aria-label="${L('Settings','الإعدادات')}" title="${L('Settings','الإعدادات')}" onclick="this.focus()">${ICO.gear}</button><div class="dd one end" role="menu">${it.join('')}</div></div>`}
  const tb=$('#tabs');tb.innerHTML=t;tb.onmouseleave=()=>tb.classList.remove('mn-x');tb.onfocusin=null;
  if(!tb._k){tb._k=1;tb.addEventListener('keydown',e=>{if(e.key==='Escape'){mnClose();setTimeout(()=>tb.classList.remove('mn-x'),300)}})}
  setTimeout(()=>tb.classList.remove('mn-x'),400);
}

/* ---------------- Home: My work ---------------- */
const isMine=a=>a&&(a.ownerUid&&a.ownerUid===ME.id||canonName(a.ownerName)===canonName(myName()));
const canonName=s=>String(s||'').toLowerCase().replace(/[^a-z؀-ۿ]+/g,'');
const leadMine=l=>l.ownerUid===ME.id||canonName(l.owner)===canonName(myName())||(typeof ownerCanon==='function'&&canonName(ownerCanon(l))===canonName(myName()));
const engMine=e=>e&&[e.am,e.pm,e.techLead].some(p=>p&&(p.uid===ME.id||(p.name&&canonName(p.name)===canonName(myName()))));
const wdmy=d=>{if(!d)return '—';const x=new Date(String(d).slice(0,10)+'T12:00:00');return x.toLocaleDateString(lang==='ar'?'ar-SA-u-ca-gregory-nu-latn':'en-GB',{weekday:'short',day:'numeric',month:'short'})};
function workTile(label,val,sub,js,col){return `<button class="card w-tile" onclick="${js}"><span class="muted small">${label}</span><b style="${col?'color:'+col:''}">${val}</b>${sub?`<span class="muted small">${sub}</span>`:''}</button>`}
function vWork(){
  if(role==='client')return vHome();
  const t=todayStr(),in14=typeof dAdd==='function'?dAdd(14):t,es=Object.values(ENG||{});
  const myEngs=new Set(es.filter(engMine).map(e=>e.id));const lead=role==='leadership';
  const acts=ACTIONS.filter(a=>openA(a)&&isMine(a));
  const due=acts.filter(a=>a.due&&a.due<=in14).sort((a,b)=>String(a.due).localeCompare(String(b.due)));
  const over=acts.filter(isOverdue);
  const scopeEng=a=>lead?true:(myEngs.has(a.engagementId)||isMine(a));
  const waiting=ACTIONS.filter(a=>openA(a)&&a.status==='pendclient'&&scopeEng(a));
  const risks=RISKS.filter(r=>['open','monitoring'].includes(r.status)&&(lead||myEngs.has(r.engagementId)));
  const myLeads=canLeads()?LEADS.filter(l=>leadOpen(l)&&(lead||leadMine(l))):[];
  const noNext=myLeads.filter(l=>!String(l.nextStep||'').trim());
  const lateNext=myLeads.filter(l=>l.nextDate&&l.nextDate<t);
  const noContact=myLeads.filter(l=>typeof CONTACT_GATE!=='undefined'&&CONTACT_GATE.includes(l.stage)&&!lc(l).some(c=>String(c.name||'').trim()));
  const meets=[];es.forEach(e=>{if(!lead&&!myEngs.has(e.id))return;(e.activities||[]).forEach(a=>{if(a.status==='planned'&&a.d>=t&&a.d<=in14)meets.push({d:a.d,time:a.time||'',title:a.title,who:accName(e.accountId)||e.name,js:`go('eng','eng','${e.id}')`})})});
  myLeads.forEach(l=>{if(l.nextDate&&l.nextDate>=t&&l.nextDate<=in14)meets.push({d:l.nextDate,time:'',title:l.nextStep||L('Next step','الخطوة التالية'),who:l.org,js:`go('lead','${l.id}')`,lead:1})});
  meets.sort((a,b)=>(a.d+a.time).localeCompare(b.d+b.time));
  const hr=new Date().getHours(),hi=hr<12?L('Good morning','صباح الخير'):hr<17?L('Good afternoon','مساء الخير'):L('Good evening','مساء الخير');
  const first=(ME.name||'').split(' ')[0]||'';const today=new Date().toLocaleDateString(lang==='ar'?'ar-SA-u-ca-gregory-nu-latn':'en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const engOf=a=>ENG[a.engagementId];const aRow=a=>{const e=engOf(a);return `<div class="w-row" role="button" tabindex="0" onclick="go('eng','actions','${isMine(a)?'mine':''}')" onkeydown="if(event.key==='Enter')this.click()"><span class="w-dot" style="background:${isOverdue(a)?'#C0392B':a.status==='pendclient'?'#E0A13A':'#6B009D'}"></span><div style="flex:1;min-width:0"><b>${esc(a.title)}</b><div class="muted small">${esc(e?(accName(e.accountId)||e.name):a.engName||'')}${a.status==='pendclient'?' · '+L('waiting on client','بانتظار العميل'):''}</div></div><span class="small ${isOverdue(a)?'w-late':''}">${wdmy(a.due)}</span></div>`};
  const att=[...over.map(a=>({c:'r',t:L('Overdue','متأخر')+': '+esc(a.title),s:esc(engOf(a)?accName(engOf(a).accountId)||engOf(a).name:''),js:"go('eng','actions','mine')"})),
    ...lateNext.map(l=>({c:'r',t:L('Next step date passed','فات موعد الخطوة التالية')+': '+esc(l.org),s:esc(l.nextStep||'')+' · '+wdmy(l.nextDate),js:`go('lead','${l.id}')`})),
    ...noContact.map(l=>({c:'a',t:L('No client contact','لا جهة اتصال لدى العميل')+': '+esc(l.org),s:stageName(l.stage),js:`go('lead','${l.id}');leadTab='contacts';render()`})),
    ...noNext.map(l=>({c:'a',t:L('No next step','لا خطوة تالية')+': '+esc(l.org),s:stageName(l.stage),js:`go('lead','${l.id}')`})),
    ...risks.filter(r=>r.status==='open'&&['blocker','issue'].includes(r.type)).map(r=>({c:'a',t:esc(r.title),s:esc(accName((ENG[r.engagementId]||{}).accountId)||r.engName||''),js:"go('eng','risks')"}))];
  return `<div class="w-head"><div><div class="muted small">${today}</div><h1>${hi}${first?L(', ','، ')+esc(first):''}</h1></div><div class="w-cta">
     ${canLeads()&&typeof canEditLeads==='function'&&canEditLeads()?`<button class="btn primary" onclick="go('leads');addLead()">＋ ${L('New lead','فرصة جديدة')}</button>`:''}
     ${canOps()?`<button class="btn" onclick="go('eng')">${L('Client engagements','ارتباطات العملاء')}</button>`:''}</div></div>
   <div class="grid g4 w-tiles">${workTile(L('My actions due in 14 days','إجراءاتي المستحقة خلال 14 يوماً'),due.length,over.length?`${over.length} ${L('overdue','متأخرة')}`:'',"go('eng','actions','mine')",over.length?'#C0392B':'')}
     ${workTile(L('Waiting on clients','بانتظار العملاء'),waiting.length,'',"go('eng','actions')")}
     ${workTile(lead?L('Open risks','المخاطر المفتوحة'):L('Open risks on my clients','المخاطر المفتوحة لدى عملائي'),risks.length,'',"go('eng','risks')",risks.length?'#B23A3A':'')}
     ${canLeads()?workTile(lead?L('Open leads','الفرص المفتوحة'):L('My open leads','فرصي المفتوحة'),myLeads.length,noNext.length?`${noNext.length} ${L('without a next step','بلا خطوة تالية')}`:'',"go('leads')"):workTile(L('Meetings in 14 days','اجتماعات خلال 14 يوماً'),meets.length,'',"go('eng')")}</div>
   <div class="w-cols"><section class="card w-main" aria-label="${L('Due soon','مستحقة قريباً')}"><div class="w-sh"><h2>${L('Due soon','مستحقة قريباً')}</h2><button class="lnk" onclick="go('eng','actions','mine')">${L('All my actions','كل إجراءاتي')}</button></div>
      ${due.length?due.slice(0,8).map(aRow).join(''):`<div class="empty small">${L('Nothing due in the next 14 days.','لا شيء مستحق خلال 14 يوماً.')}</div>`}
      ${waiting.filter(a=>!isMine(a)).length?`<div class="w-sh" style="margin-top:14px"><h2>${L('Waiting on clients','بانتظار العملاء')}</h2></div>${waiting.filter(a=>!isMine(a)).slice(0,5).map(aRow).join('')}`:''}
      ${myLeads.length?`<div class="w-sh" style="margin-top:14px"><h2>${lead?L('Open leads','الفرص المفتوحة'):L('My leads','فرصي')}</h2><button class="lnk" onclick="go('leads')">${L('All leads','كل الفرص')}</button></div>${myLeads.slice(0,6).map(l=>`<div class="w-row" role="button" tabindex="0" onclick="go('lead','${l.id}')" onkeydown="if(event.key==='Enter')this.click()"><span class="w-dot" style="background:#B700A5"></span><div style="flex:1;min-width:0"><b>${esc(l.org)}</b><div class="muted small">${stageName(l.stage)}${(l.opps||[]).length?` · ${l.opps.length} ${L('opportunities','فرص')}`:''}${l.nextStep?' · '+esc(l.nextStep):''}</div></div><span class="small">${wdmy(l.nextDate)}</span></div>`).join('')}`:''}
    </section>
    <div class="w-side"><section class="card" aria-label="${L('Needs attention','يحتاج إلى متابعة')}"><h2>${L('Needs attention','يحتاج إلى متابعة')}</h2>${att.length?att.slice(0,6).map(x=>`<div class="w-att ${x.c}" role="button" tabindex="0" onclick="${x.js}" onkeydown="if(event.key==='Enter')this.click()"><b>${x.t}</b>${x.s?`<div class="muted small">${x.s}</div>`:''}</div>`).join(''):`<div class="empty small">${L('Nothing needs attention right now.','لا شيء يحتاج إلى متابعة الآن.')}</div>`}</section>
     <section class="card" aria-label="${L('Coming up','القادم')}"><h2>${L('Coming up — next 14 days','القادم — خلال 14 يوماً')}</h2>${meets.length?meets.slice(0,6).map(m=>{const d=new Date(m.d+'T12:00:00');return `<div class="w-meet" role="button" tabindex="0" onclick="${m.js}" onkeydown="if(event.key==='Enter')this.click()"><div class="w-cal"><span>${d.toLocaleDateString(lang==='ar'?'ar-SA-u-ca-gregory-nu-latn':'en-GB',{month:'short'})}</span><b>${d.getDate()}</b></div><div style="min-width:0"><b>${esc(m.title)}</b><div class="muted small">${esc(m.who)}${m.time?' · '+esc(m.time):''}${m.lead?' · '+L('lead next step','خطوة الفرصة التالية'):''}</div></div></div>`}).join(''):`<div class="empty small">${L('No meetings or next steps planned in the next 14 days.','لا اجتماعات أو خطوات مخطط لها خلال 14 يوماً.')}</div>`}</section></div></div>`;
}
