/* ---- Release 1 of the redesign (v5.0.0): top menu with hover drop-downs, and Home ("My work") ----
   No data changes: the menu and Home read the same leads, engagements, actions and risks as before.
   Landing page: Leadership → Leadership summary (under Home since v5.2.0); account managers, PMs and others → Home; clients → Products. */
/* v5.2.0: three views. Admin = Leadership (sees and edits everything); C-suite = view only, every tab, starts on the
   Leadership summary; Sales = account managers, PMs, technical team and viewers (Home, Clients, Products, Platform guide). */
const canExec=()=>['leadership','csuite'].includes(role)&&['leadership','csuite'].includes(realRole);
const landing=()=>role==='client'?'home':canExec()?'exec':'work';
function goLanding(){go(landing())}
const ICO={cog:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37 1 .608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>',chev:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  gear:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>'};
const canOps=()=>['leadership','csuite','lead','pm','viewer'].includes(role)&&['leadership','csuite','lead','pm','viewer'].includes(realRole);
const canLeads=()=>!['pm','viewer','client'].includes(role);
function mnClose(){const g=$('#gear');if(g)g.querySelectorAll('.mi.open').forEach(x=>x.classList.remove('open'));const t=$('#tabs');if(t){t.querySelectorAll('.mi.open').forEach(x=>x.classList.remove('open'));t.classList.add('mn-x');if(document.activeElement&&t.contains(document.activeElement))document.activeElement.blur()}}
function mnItem(title,sub,js,extra){return `<button type="button" class="mn-it" onclick="mnClose();${js}"><b>${title}${extra||''}</b>${sub?`<small>${sub}</small>`:''}</button>`}
function mnGroup(key,label,on,items,cls){return `<div class="mi ${cls||''}"><button type="button" class="mt ${on?'on':''}" aria-haspopup="true" onclick="this.focus()">${label} ${ICO.chev}</button><div class="dd ${items.length<4?'one':''}" role="menu">${items.join('')}</div></div>`}
/* v5.2.0: five header tabs (Home, Clients, Products, Platform guide, Administration). Each opens one panel with
   headed columns and, where useful, a small "needs attention" box. Insights is removed: Leadership summary sits
   under Home (Leadership only), Engagement dashboard under Clients, Audit trail under Administration (admins only). */
function mnSec(h,items,cols){return items.length?`<div class="mn-sec ${cols===2?'c2':''}"><p class="mn-h">${h}</p><div class="mn-list">${items.join('')}</div></div>`:''}
function mnAside(h,title,rows,btn,js){return `<aside class="mn-aside"><p class="mn-h">${h}</p><b class="mn-at">${title}</b>${rows.map(([t,v,c,j])=>`<button type="button" class="mn-row" onclick="mnClose();${j}"><span>${t}</span><b style="color:${c}">${v}</b></button>`).join('')}${btn?`<button type="button" class="btn primary mn-cta" onclick="mnClose();${js}">${btn}</button>`:''}</aside>`}
/* v5.3.0: the tab name opens its page; the small arrow beside it opens the extra menu */
/* v5.4.0: Engagements is its own tab; Portal settings moved to the gear beside the avatar */
const MN_OPEN={home:()=>go(landing()),clients:()=>canLeads()?go('leads'):(accView='np',go('eng','accounts')),engagements:()=>canOps()?go('eng','dash'):go('eng','actions','mine'),products:()=>go('home'),guide:()=>{if(typeof HELP_ART!=='undefined')HELP_ART=null;go('setup')},admin:()=>go('users')};
function mnMega(key,label,on,secs,aside,cls){const body=secs.filter(Boolean).join('');if(!body)return '';
  return `<div class="mi ${cls||''}" data-k="${key}"><button type="button" class="mt ${on?'on':''}" onclick="mnClose();MN_OPEN['${key}']&&MN_OPEN['${key}']()">${label}</button><button type="button" class="mt mchev" aria-haspopup="true" aria-expanded="false" aria-label="${L('More','المزيد')}: ${label}" onclick="mnToggle(this)">${ICO.chev}</button><div class="dd mega ${aside?'has-aside':''}" role="menu"><div class="mn-cols">${body}</div>${aside||''}</div></div>`}
function mnToggle(b){const mi=b.closest('.mi'),open=!mi.classList.contains('open');document.querySelectorAll('#tabs .mi.open,#gear .mi.open').forEach(x=>{x.classList.remove('open');const c=x.querySelector('.mchev');if(c)c.setAttribute('aria-expanded','false')});if(open){mi.classList.add('open');b.setAttribute('aria-expanded','true')}}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#tabs .mi,#gear .mi'))document.querySelectorAll('#tabs .mi.open,#gear .mi.open').forEach(x=>x.classList.remove('open'))});
function renderTabs(){
  const v=cur.view,n=x=>x?` <span class="n">${x}</span>`:'',sub=cur.prod;let t='';
  const lead=canExec();
  if(role!=='client'){
    if(lead)t+=mnMega('home',L('Home','الرئيسية'),v==='work'||v==='exec',[mnSec(L('HOME','الرئيسية'),[
      mnItem(L('My work','عملي'),L('Your actions, follow-ups, risks and what is coming up','إجراءاتك ومتابعاتك ومخاطرك والقادم'),"go('work')"),
      mnItem(L('Leadership summary','ملخص القيادة'),L('Pipeline, forecast, owners, wins, risks, e-mail and deck','خط الفرص والتوقعات والمسؤولون والفوز والمخاطر والبريد والعرض'),"go('exec')")])],'','narrow');
    else t+=`<div class="mi"><button type="button" class="mt ${v==='work'?'on':''}" onclick="mnClose();go('work')">${L('Home','الرئيسية')}</button></div>`}
  /* v5.4.0 (30 Dec): Clients = Client accounts (not yet promoted to a lead) + Leads. Engagements has its own tab. */
  const eSub=cur.prod||'dash',accSub=v==='eng'&&['accounts','acct'].includes(eSub);
  if(role!=='client'&&canOps()){const items=[];
    const np=Object.values(typeof ACC!=='undefined'?ACC:{}).filter(a=>!accPromoted(a)&&!a.notPromoted).length;
    items.push(mnItem(L('Client accounts','حسابات العملاء'),L('Clients not yet promoted to a lead','عملاء لم يُرقَّوا بعد إلى فرصة'),"accView='np';go('eng','accounts')",n(np)));
    if(canLeads())items.push(mnItem(L('Leads','الفرص'),L('Every lead on the pipeline board, with stage timers','كل الفرص على لوحة المسار مع مؤقتات المراحل'),"go('leads')"));
    items.push(mnItem(L('Contacts','جهات الاتصال'),L('A card for every client contact','بطاقة لكل جهة اتصال لدى العملاء'),"CFQ.contacts={q:'',product:''};go('contacts')")); /* v5.5.0 */
    let aside='';if(canLeads()){const red=LEADS.filter(l=>leadOpen(l)&&tLevel(l.stage,leadDays(l))==='red').length,stale=LEADS.filter(l=>leadOpen(l)&&l.nextDate&&l.nextDate<todayStr()).length;
      aside=mnAside(L('NEEDS ATTENTION','يحتاج إلى اهتمام'),L('Across your leads today','لدى فرصك اليوم'),[[L('Leads past their stage timer','فرص تجاوزت مؤقت مرحلتها'),red,red?'#B3261E':'#1E6B40',"leadView='board';go('leads')"],[L('Overdue lead follow-ups','متابعات فرص متأخرة'),stale,stale?'#B3261E':'#1E6B40',"go('leads')"]],L('Open My work','افتح عملي'),"go('work')")}
    t+=mnMega('clients',L('Clients','العملاء'),['leads','lead','contacts'].includes(v)||accSub,[mnSec(L('CLIENTS','العملاء'),items)],aside,aside?'wide':'narrow')}
  if(role!=='client'&&canOps()){
    const items=[mnItem(L('Dashboard','لوحة المتابعة'),L('Health, overview and what needs attention','الحالة والنظرة العامة وما يحتاج إلى اهتمام'),"go('eng','dash')"),
      mnItem(L('All engagements','كل الارتباطات'),L('Every client engagement, with health and stage','كل ارتباطات العملاء مع الحالة والمرحلة'),"ACF='';go('eng','engs')"),
      mnItem(L('Actions & commitments','الإجراءات والالتزامات'),L('Who owes what, and by when','من عليه ماذا ومتى'),"go('eng','actions')"),
      mnItem(L('Client requirements','متطلبات العميل'),L('What each client asked for','ما طلبه كل عميل'),"go('eng','reqs')"),
      mnItem(L('Decisions, risks & blockers','القرارات والمخاطر والعوائق'),L('Open risks, blockers and decisions needed','المخاطر والعوائق المفتوحة والقرارات المطلوبة'),"go('eng','risks')"),
      mnItem(L('Submit an update','إرسال تحديث'),L('Minutes, a note or a voice note for a client','محضر أو ملاحظة أو ملاحظة صوتية لعميل'),"updForm()"),
      mnItem(L('Updates to review','تحديثات للمراجعة'),L('Items picked out of submitted updates, waiting for approval','عناصر مستخرجة من التحديثات المرسلة بانتظار الاعتماد'),"go('updates')",n((typeof UPDATES!=='undefined'?UPDATES:[]).filter(u=>u.status==='proposed').length))]; /* v5.5.0 */
    const od=ACTIONS.filter(isOverdue).length,blk=(typeof RISKS!=='undefined'?RISKS:[]).filter(r=>r.type==='blocker'&&!['closed','resolved'].includes(r.status)).length;
    const aside=mnAside(L('NEEDS ATTENTION','يحتاج إلى اهتمام'),L('Across your engagements today','لدى ارتباطاتك اليوم'),[[L('Overdue actions','إجراءات متأخرة'),od,od?'#B3261E':'#1E6B40',"go('eng','actions')"],[L('Open blockers','عوائق مفتوحة'),blk,blk?'#B3261E':'#1E6B40',"go('eng','risks')"]],L('Open My work','افتح عملي'),"go('work')");
    t+=mnMega('engagements',L('Engagements','الارتباطات'),(v==='eng'&&!accSub)||v==='updates',[mnSec(L('CLIENT ENGAGEMENTS','ارتباطات العملاء'),items)],aside,'wide')}
  else if(role==='presales'){const mine=ACTIONS.filter(a=>a.ownerUid===ME.id&&openA(a)).length;
    t+=`<div class="mi"><button type="button" class="mt ${v==='eng'?'on':''}" onclick="mnClose();go('eng','actions','mine')">${L('My actions','إجراءاتي')}${n(mine)}</button></div><div class="mi"><button type="button" class="mt ${v==='updates'?'on':''}" onclick="mnClose();go('updates')">${L('My updates','تحديثاتي')}</button></div>`}
  /* v5.3.2: Partners is its own tab in the top bar (Leadership, C-suite and account managers) */
  if(role!=='client'&&typeof canPartners==='function'&&canPartners())t+=`<div class="mi" data-k="partners"><button type="button" class="mt ${['partners','partner'].includes(v)?'on':''}" onclick="mnClose();go('partners')">${L('Partners','الشركاء')}</button></div>`;
  {const ps=PRODUCTS.filter(p=>role!=='client'||p.status!=='Draft'),by=id=>ps.find(p=>p.id===id);
    /* same grouping and logos as the product library (vHome): Qiyas four integrated products, intelligence layer, platform capabilities, more IIH products */
    const pi=p=>`<button type="button" class="mn-it mn-prod" style="--c:${p.color}" onclick="mnClose();go('product','${p.id}')"><span class="mn-logo">${logoImg(p,p.logo==='qiyas'?18:26)}</span><span class="mn-pt"><b>${esc(p.name)}${p.status==='Draft'?` <span class="pill" style="font-size:10px">${L('Draft','مسودة')}</span>`:''}</b><small>${esc(PT(p,'cat')||'')}</small></span></button>`;
    const core=['mape','hasad','pulse','uno'].map(by).filter(Boolean),intel=['cockpit'].map(by).filter(Boolean),plat=['agent','datahub'].map(by).filter(Boolean),
      other=ps.filter(p=>!['cockpit','mape','hasad','pulse','uno','agent','datahub'].includes(p.id));
    const tools=[mnItem(L('All products','كل المنتجات'),L('The product library','مكتبة المنتجات'),"go('home')")];
    if(role!=='client')tools.push(mnItem(L('Product finder','مكتشف المنتج'),L('Match a client need to products','طابق احتياج العميل مع المنتجات'),"go('finder')"),mnItem(L('Templates','القوالب'),L('Scope & Vision, delivery timeline','النطاق والرؤية، الجدول الزمني'),"go('templates')"));
    const qh=`<img src="${LOGOS.qiyas}" alt="Qiyas AI" class="mn-qlogo"> ${L('FOUR INTEGRATED PRODUCTS','أربعة منتجات متكاملة')}`;
    const aside=role==='client'?'':mnAside(L('START HERE','ابدأ من هنا'),L('Not sure which product fits?','لست متأكداً أي منتج يناسب؟'),[[L('Products ready to sell','منتجات جاهزة للبيع'),ps.filter(p=>p.status!=='Draft').length,'#1E6B40',"go('home')"],[L('Products in preparation','منتجات قيد الإعداد'),ps.filter(p=>p.status==='Draft').length,'#8A5300',"go('home')"]],L('Open Product finder','افتح مكتشف المنتج'),"go('finder')");
    t+=mnMega('products',L('Products','المنتجات'),['home','product','finder','templates','pedit'].includes(v),
      [mnSec(qh,core.map(pi),2),mnSec(L('INTELLIGENCE LAYER','طبقة الذكاء'),intel.map(pi))+mnSec(L('PLATFORM CAPABILITIES','قدرات المنصة'),plat.map(pi)),mnSec(L('MORE IIH PRODUCTS','منتجات أخرى من IIH'),other.map(pi),other.length>4?2:1),mnSec(L('TOOLS','الأدوات'),tools)],aside,'wide')}
  if(role!=='client')t+=mnMega('guide',L('Platform guide','دليل المنصة'),v==='setup',[
    mnSec(L('START','ابدأ'),[mnItem(L('Platform guide','دليل المنصة'),L('Help centre by role and by area','مركز المساعدة حسب الدور والمجال'),"HELP_ART=null;go('setup')"),
      mnItem(L('Frequently asked questions','الأسئلة الشائعة'),L('Short answers, by topic','إجابات قصيرة حسب الموضوع'),"openHelp('faq')")]),
    mnSec(L('POPULAR ARTICLES','مقالات شائعة'),[mnItem(L('Formatting text','تنسيق النص'),L('Bold, italics, headings, lists and links','الغامق والمائل والعناوين والقوائم والروابط'),"openHelp('formatting')"),
      mnItem(L('Opportunities and roadmap','الفرص وخارطة الطريق'),L('Register, goals, phases and documents','السجل والأهداف والمراحل والوثائق'),"openHelp('lead-opps')"),
      mnItem(L('Lead tabs','تبويبات الفرصة'),L('What each tab of a lead is for','الغرض من كل تبويب في الفرصة'),"openHelp('lead-tabs')")])],'','narrow end');
  let gear='';if(isAdmin())gear=mnMega('admin',L('Portal settings','إعدادات المنصة'),['users','astages','atimers','aaudit','aks'].includes(v),[mnSec(L('PORTAL SETTINGS AND CONFIGURATIONS · ADMINS ONLY','إعدادات المنصة والتهيئة · للمسؤولين فقط'),[
    mnItem(L('Access levels','مستويات الوصول'),L('Roles, invitations, sign-ups and domains','الأدوار والدعوات والتسجيلات والنطاقات'),"go('users')"),
    mnItem(L('Engagement stages','مراحل الارتباط'),L('Names, colours and exit criteria','الأسماء والألوان ومعايير الخروج'),"go('astages')"),
    mnItem(L('Stage timers','مؤقتات المراحل'),L('Green, orange and red days for each stage','أيام الأخضر والبرتقالي والأحمر لكل مرحلة'),"go('atimers')"),
    mnItem(L('Knowledge score','درجة المعرفة'),L('How ready each product\'s content is for presales','مدى جاهزية محتوى كل منتج لفريق ما قبل البيع'),"go('aks')"),
    mnItem(L('Audit trail','سجل التدقيق'),L('Who changed what, and when','من غيّر ماذا ومتى'),"go('aaudit')")])],'','narrow end');
  {const g=$('#gear');if(g){const on=['users','astages','atimers','aaudit','aks'].includes(v);
    g.innerHTML=gear?gear.replace(/^<div class="mi narrow end" data-k="admin"><button type="button" class="mt [^"]*"[^>]*>[\s\S]*?<\/button><button type="button" class="mt mchev"[^>]*>[\s\S]*?<\/button>/,`<div class="mi gear narrow end" data-k="admin"><button type="button" class="mt gear-b ${on?'on':''}" aria-haspopup="true" aria-expanded="false" aria-label="${L('Portal settings','إعدادات المنصة')}" title="${L('Portal settings','إعدادات المنصة')}" onclick="mnToggle(this)">${ICO.cog}</button>`):''}}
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
  const engOf=a=>ENG[a.engagementId];const aRow=a=>{const e=engOf(a);return `<div class="w-row" role="button" tabindex="0" onclick="go('eng','actions','${isMine(a)?'mine':''}')" onkeydown="if(event.key==='Enter')this.click()"><span class="w-dot" style="background:${isOverdue(a)?'#C0392B':a.status==='pendclient'?'#E0A13A':'#DA1A5D'}"></span><div style="flex:1;min-width:0"><b>${esc(a.title)}</b><div class="muted small">${esc(e?(accName(e.accountId)||e.name):a.engName||'')}${a.status==='pendclient'?' · '+L('waiting on client','بانتظار العميل'):''}</div></div><span class="small ${isOverdue(a)?'w-late':''}">${wdmy(a.due)}</span></div>`};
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
      ${myLeads.length?`<div class="w-sh" style="margin-top:14px"><h2>${lead?L('Open leads','الفرص المفتوحة'):L('My leads','فرصي')}</h2><button class="lnk" onclick="go('leads')">${L('All leads','كل الفرص')}</button></div>${myLeads.slice(0,6).map(l=>`<div class="w-row" role="button" tabindex="0" onclick="go('lead','${l.id}')" onkeydown="if(event.key==='Enter')this.click()"><span class="w-dot" style="background:#DA1A5D"></span><div style="flex:1;min-width:0"><b>${esc(l.org)}</b><div class="muted small">${stageName(l.stage)}${(l.opps||[]).length?` · ${l.opps.length} ${L('opportunities','فرص')}`:''}${l.nextStep?' · '+esc(l.nextStep):''}</div></div><span class="small">${wdmy(l.nextDate)}</span></div>`).join('')}`:''}
    </section>
    <div class="w-side"><section class="card" aria-label="${L('Needs attention','يحتاج إلى متابعة')}"><h2>${L('Needs attention','يحتاج إلى متابعة')}</h2>${att.length?att.slice(0,6).map(x=>`<div class="w-att ${x.c}" role="button" tabindex="0" onclick="${x.js}" onkeydown="if(event.key==='Enter')this.click()"><b>${x.t}</b>${x.s?`<div class="muted small">${x.s}</div>`:''}</div>`).join(''):`<div class="empty small">${L('Nothing needs attention right now.','لا شيء يحتاج إلى متابعة الآن.')}</div>`}</section>
     <section class="card" aria-label="${L('Coming up','القادم')}"><h2>${L('Coming up — next 14 days','القادم — خلال 14 يوماً')}</h2>${meets.length?meets.slice(0,6).map(m=>{const d=new Date(m.d+'T12:00:00');return `<div class="w-meet" role="button" tabindex="0" onclick="${m.js}" onkeydown="if(event.key==='Enter')this.click()"><div class="w-cal"><span>${d.toLocaleDateString(lang==='ar'?'ar-SA-u-ca-gregory-nu-latn':'en-GB',{month:'short'})}</span><b>${d.getDate()}</b></div><div style="min-width:0"><b>${esc(m.title)}</b><div class="muted small">${esc(m.who)}${m.time?' · '+esc(m.time):''}${m.lead?' · '+L('lead next step','خطوة الفرصة التالية'):''}</div></div></div>`}).join(''):`<div class="empty small">${L('No meetings or next steps planned in the next 14 days.','لا اجتماعات أو خطوات مخطط لها خلال 14 يوماً.')}</div>`}</section></div></div>`;
}
