/* v5.2.0 — Product knowledge score (Proposal A, approved 29 Dec 2026).
   How ready a product's knowledge is for presales to use without the product owner, from stored content only.
   Check score: missing or placeholder 0 · present but not complete 50 · complete, not validated 75 · validated by the owner 100.
   Stars: 0–19 one, 20–39 two, 40–59 three, 60–79 four, 80–100 five. Five stars also need the Demo kit and Technical
   domains validated. Owner validation is one new optional field on the product record: validation[domain] = {by, at, owner}.
   Shown to Leadership as a preview until Leadership switches it on for everyone (config/stages → kscore.live). */
const KS_PH=/to assign|content needed|unassigned|\btbd\b|lorem|placeholder|coming soon/i;
const ksT=v=>{const s=String(v==null?'':v).trim();return s.length>0&&!KS_PH.test(s)};
const ksA=a=>Array.isArray(a)?a:[];
const ksN=(a,f)=>ksA(a).filter(f).length;
/* check(id, en, ar, editor section, present(p), complete(p)) */
const ksC=(id,en,ar,sec,pr,co)=>({id,en,ar,sec,pr,co});
const KS_DOMAINS=[
 {id:'sales',w:15,en:'Sales foundation',ar:'أساس البيع',checks:[
  ksC('pitch','Pitch and four things to remember','العرض المختصر والنقاط الأربع','basics',p=>ksT(p.pitch)||ksN(p.elevator,ksT)>0,p=>ksT(p.pitch)&&ksN(p.elevator,ksT)>=3),
  ksC('personas','Personas and ideal customer','الشخصيات والعميل المثالي','buyers',p=>ksN(p.personas,x=>ksT(x&&x.r))>0||!!(p.icp&&Object.values(p.icp).some(ksT)),p=>ksN(p.personas,x=>ksT(x&&x.r)&&ksT(x.c))>=2&&!!(p.icp&&ksT(p.icp.sector)&&ksT(p.icp.trigger))),
  ksC('pains','Pain points with discovery questions','المشكلات مع أسئلة الاستكشاف','pains',p=>ksN(p.pains,x=>ksT(x&&x.p))>0,p=>ksN(p.pains,x=>ksT(x&&x.p)&&ksT(x.q))>=3)]},
 {id:'features',w:20,en:'Features and use cases',ar:'الميزات وحالات الاستخدام',checks:[
  ksC('features','Features with a stated benefit','ميزات مع فائدتها','features',p=>ksN(p.features,x=>ksT(x&&x.f))>0,p=>{const f=ksA(p.features).filter(x=>ksT(x&&x.f));return f.length>=3&&f.every(x=>ksT(x.b))}),
  ksC('cases','Success stories with a named source','قصص نجاح بمصدر مسمّى','cases',p=>ksN(p.cases,x=>ksT(x&&(x.c||x.o)))>0,p=>ksN(p.cases,x=>ksT(x&&x.ref)&&ksT(x.c)&&ksT(x.o))>=1),
  ksC('integ','Integrations','التكاملات','integration',p=>ksN(p.integ,x=>ksT(x&&(x.t||x.with)))>0,p=>ksN(p.integ,x=>ksT(x&&x.t)&&ksT(x.s))>=1)]},
 {id:'demo',w:20,en:'Demo kit',ar:'عدة العرض',checks:[
  ksC('videos','At least one demo video','فيديو عرض واحد على الأقل','demo',p=>ksN(p.videos,x=>ksT(x&&(x.t||x.src)))>0,p=>ksN(p.videos,x=>ksT(x&&x.src))>=1),
  ksC('shots','Screenshots','لقطات الشاشة','demo',p=>ksN(p.shots,x=>ksT(x&&(x.img||x.t)))>0,p=>ksN(p.shots,x=>ksT(x&&x.img))>=3),
  ksC('script','Demo script of several steps','خطوات عرض متعددة','demo',p=>ksN(p.demoScript,x=>ksT(typeof x==='string'?x:x&&(x.t||x.s)))>0,p=>ksN(p.demoScript,x=>ksT(typeof x==='string'?x:x&&(x.t||x.s)))>=4),
  ksC('docs','Demo documents','مستندات العرض','demo',p=>ksN(p.docs,x=>ksT(x&&(x.t||x.url)))>0,p=>ksN(p.docs,x=>ksT(x&&x.url))>=1)]},
 {id:'tech',w:20,en:'Technical readiness',ar:'الجاهزية الفنية',checks:[
  ksC('tech','Technical and compliance answers','الإجابات الفنية والامتثال','tech',p=>ksN(p.tech,x=>Array.isArray(x)?ksT(x[0])||ksT(x[1]):ksT(x))>0,p=>ksN(p.tech,x=>Array.isArray(x)&&ksT(x[0])&&ksT(x[1]))>=5),
  ksC('integhow','Integration details (how it works)','تفاصيل التكامل (آلية العمل)','integration',p=>ksN(p.integ,x=>ksT(x&&x.how))>0,p=>{const i=ksA(p.integ).filter(x=>ksT(x&&(x.t||x.with)));return i.length>0&&i.every(x=>ksT(x.how))})]},
 {id:'commercial',w:15,en:'Commercial and competitive',ar:'التجاري والمنافسة',checks:[
  ksC('tiers','Pricing (internal)','التسعير (داخلي)','pricing',p=>ksN(p.tiers,x=>ksT(x&&x.n))>0||ksT(p.disc),p=>ksN(p.tiers,x=>ksT(x&&x.n)&&ksT(x.p))>=1||ksT(p.disc)),
  ksC('comp','Battle cards','بطاقات المنافسة','compete',p=>ksN(p.comp,x=>ksT(x&&x.x))>0,p=>ksN(p.comp,x=>ksT(x&&x.x)&&ksT(x.w)&&ksT(x.l))>=2),
  ksC('obj','Objections with responses','الاعتراضات مع الردود','objections',p=>ksN(p.obj,x=>ksT(x&&x.o))>0,p=>ksN(p.obj,x=>ksT(x&&x.o)&&ksT(x.r))>=3),
  ksC('rfp','Ready-made RFP answers','إجابات جاهزة لطلبات العروض','rfp',p=>ksN(p.rfp,x=>ksT(x&&x.q))>0,p=>ksN(p.rfp,x=>ksT(x&&x.q)&&ksT(x.a))>=5),
  ksC('qual','Qualification criteria (buying triggers and budget)','معايير التأهيل (محفزات الشراء والميزانية)','buyers',p=>!!(p.icp&&(ksT(p.icp.trigger)||ksT(p.icp.budget))),p=>!!(p.icp&&ksT(p.icp.trigger)&&ksT(p.icp.budget)))]},
 {id:'gov',w:10,en:'Governance',ar:'الحوكمة',checks:[
  ksC('arabic','Arabic content present','وجود المحتوى العربي','arabic',p=>!!(p.ar&&(ksT(p.ar.tagline)||ksT(p.ar.pitch))),p=>!!(p.ar&&ksT(p.ar.tagline)&&ksT(p.ar.pitch)&&ksN(p.ar.elevator,ksT)>=3)),
  ksC('owner','Product owner named','تسمية مالك المنتج','basics',p=>ksT(p.owner),p=>ksT(p.owner)),
  ksC('source','Sources noted on success stories','ذكر مصادر قصص النجاح','cases',p=>ksN(p.cases,x=>ksT(x&&x.ref))>0,p=>{const c=ksA(p.cases).filter(x=>ksT(x&&(x.c||x.o)));return c.length>0&&c.every(x=>ksT(x.ref))}),
  ksC('files','Every file and video has a path','لكل ملف وفيديو مسار','demo',p=>ksA(p.videos).length+ksA(p.docs).length+ksA(p.shots).length>0,p=>{const all=[...ksA(p.videos).map(x=>x&&x.src),...ksA(p.docs).map(x=>x&&x.url),...ksA(p.shots).map(x=>x&&x.img)];return all.length>0&&all.every(ksT)})]}];
const KS_BANDS=[[80,5],[60,4],[40,3],[20,2],[0,1]];
function ksScore(p){const V=p.validation||{};let total=0;const doms=KS_DOMAINS.map(d=>{const val=V[d.id]&&V[d.id].at?V[d.id]:null;
    const checks=d.checks.map(c=>{let pr=false,co=false;try{pr=!!c.pr(p);co=pr&&!!c.co(p)}catch(e){}const s=!pr?0:!co?50:val?100:75;return {...c,s}});
    const pct=Math.round(checks.reduce((a,c)=>a+c.s,0)/checks.length);total+=pct*d.w/100;return {...d,checks,pct,val}});
  total=Math.round(total);let stars=KS_BANDS.find(([m])=>total>=m)[1];
  const gate=!!(doms.find(d=>d.id==='demo').val&&doms.find(d=>d.id==='tech').val);const capped=stars===5&&!gate;if(capped)stars=4;
  const gaps=doms.flatMap(d=>d.checks.filter(c=>c.s<100).map(c=>({...c,dom:d,gain:(100-c.s)*d.w/d.checks.length/100}))).sort((a,b)=>b.gain-a.gain);
  return {total,stars,doms,gaps,capped,gate}}
const ksLive=()=>!!(typeof STAGECFG!=='undefined'&&STAGECFG&&STAGECFG.kscore&&STAGECFG.kscore.live);
const ksVisible=()=>ksLive()||(typeof isAdmin==='function'&&isAdmin());
const ksStars=(n,lab)=>`<span class="ks-st" role="img" aria-label="${n} ${L('of 5 stars','من 5 نجوم')}">${'★'.repeat(n)}<span class="ks-off">${'★'.repeat(5-n)}</span></span>${lab?`<span class="ks-lab">${lab}</span>`:''}`;
const KS_SLAB=[null,['Getting started','بداية'],['Basic','أساسي'],['Usable with help','قابل للاستخدام بمساعدة'],['Ready','جاهز'],['Fully ready, validated','جاهز تماماً ومعتمد']];
function ksBadge(p){if(!ksVisible())return '';const k=ksScore(p);return `<button type="button" class="ks-badge" onclick="ksOpen('${p.id}')" title="${L('Knowledge score','درجة المعرفة')}">${ksStars(k.stars)} <b>${k.total}%</b>${ksLive()?'':` <span class="ks-prev">${L('preview','معاينة')}</span>`}</button>`}
/* detail panel: domains, gaps (biggest gain first), owner validation */
function ksOpen(id){const p=PRODUCTS.find(x=>x.id===id);if(!p)return;const k=ksScore(p),adm=typeof isAdmin==='function'&&isAdmin();
  const lvl=s=>s===100?['#1E8E5A',L('Validated','معتمد')]:s===75?['#4CB57E',L('Complete','مكتمل')]:s===50?['#E0A13A',L('Started','بدأ')]:['#C0392B',L('Missing','ناقص')];
  modal(`${L('Knowledge score','درجة المعرفة')} · ${esc(p.name)}`,`<div class="ks-top">${ksStars(k.stars)}<div><b style="font-size:22px">${k.total}%</b> <span class="muted">· ${L(...KS_SLAB[k.stars])}</span>${k.capped?`<div class="small" style="color:#B26A00">${L('Five stars need the Demo kit and Technical content validated by the product owner.','تتطلب النجوم الخمس اعتماد عدة العرض والمحتوى الفني من مالك المنتج.')}</div>`:''}${ksLive()?'':`<div class="small muted">${L('Preview for Leadership. Switch it on for everyone in Portal settings → Knowledge score.','معاينة للقيادة. فعّلها للجميع من إعدادات المنصة ← درجة المعرفة.')}</div>`}</div></div>
   <div class="ks-doms">${k.doms.map(d=>`<div class="ks-dom"><div class="ks-dh"><b>${L(d.en,d.ar)}</b><span class="small muted">${L('weight','الوزن')} ${d.w}% · ${d.pct}%</span>${d.val?`<span class="spill" style="--c:#1E8E5A">${L('Validated','معتمد')} · ${esc(d.val.owner||d.val.by||'')} ${esc(String(d.val.at).slice(0,10))}</span>`:''}${adm?`<button class="btn sm" onclick="ksValidate('${p.id}','${d.id}',${d.val?0:1})">${d.val?L('Remove validation','إلغاء الاعتماد'):L('Record owner validation','تسجيل اعتماد المالك')}</button>`:''}</div>
     <div class="bar"><i style="width:${d.pct}%"></i></div>
     ${d.checks.map(c=>{const [col,t]=lvl(c.s);return `<div class="ks-ck"><i style="background:${col}"></i><span>${L(c.en,c.ar)}</span><small style="color:${col}">${t}</small></div>`}).join('')}</div>`).join('')}</div>
   ${k.gaps.length?`<h3 class="h3s" style="margin-top:14px">${L('What is missing for 5 stars','الناقص للوصول إلى 5 نجوم')}</h3><p class="small muted">${L('Biggest gain first.','الأعلى أثراً أولاً.')}</p>${k.gaps.slice(0,10).map(g=>`<div class="fu-row"><b>${L(g.en,g.ar)}</b><span class="small muted">— ${L(g.dom.en,g.dom.ar)} · +${Math.round(g.gain*10)/10}%</span><span style="flex:1"></span>${adm?`<button class="btn sm" onclick="closeModal();PE=null;PE_SEC='${g.sec}';go('pedit','${p.id}')">✎ ${L('Edit section','تعديل القسم')}</button>`:`<button class="btn sm" onclick="closeModal();feedbackForm('${p.id}','${ksCat(g.sec)}')">${L('Request content','طلب محتوى')}</button>`}</div>`).join('')}`:''}`)}
const ksCat=sec=>({basics:'overview',buyers:'icp',pains:'pains',features:'features',integration:'integration',demo:'demo',cases:'cases',compete:'compete',objections:'objections',pricing:'pricing',tech:'tech',rfp:'assets',arabic:'overview'})[sec]||'overview';
/* owner validation: additive field on the product record; previous JSON kept in prev for the one-step undo */
async function ksValidate(id,dom,on){if(typeof isAdmin!=='function'||!isAdmin())return;
  let owner='';if(on){owner=(prompt(L('Who validated this content? (product owner name)','من اعتمد هذا المحتوى؟ (اسم مالك المنتج)'),'')||'').trim();if(!owner)return}
  try{const ref=DB.collection('products').doc(id),snap=await ref.get(),od=snap.data()||{},data=JSON.parse(od.json||'{}');data.validation=data.validation||{};
    if(on)data.validation[dom]={owner,by:myName(),at:nowIso()};else delete data.validation[dom];
    await ref.set({...od,json:JSON.stringify(data),prev:od.json||'',updatedAt:FBTS(),updatedBy:ME.id,updatedByName:ME.name||ME.email});
    const i=PRODUCTS.findIndex(x=>x.id===id);PRODUCTS[i]={...data,id};computeReadiness();
    try{audit('product',id,`${L('Knowledge score','درجة المعرفة')} — ${L(...(()=>{const d=KS_DOMAINS.find(x=>x.id===dom);return [d.en,d.ar]})())}: ${on?L('validated by','اعتمده')+' '+owner:L('validation removed','أُلغي الاعتماد')}`,[],{})}catch(e){}
    toast(L('Saved','تم الحفظ'));ksOpen(id);render()}
  catch(e){toast(isDenied(e)?L('Only Leadership can change products.','تعديل المنتجات متاح للقيادة فقط.'):L('Could not save: ','تعذّر الحفظ: ')+e.message)}}
/* Portal settings → Knowledge score: portfolio, lowest first, and the switch */
function vAdminKs(){if(!isAdmin())return adminDenied();const rows=PRODUCTS.map(p=>({p,k:ksScore(p)})).sort((a,b)=>a.k.total-b.k.total);const live=ksLive(),K=(STAGECFG&&STAGECFG.kscore)||{};
  const body=`<div class="card"><div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div><h3 class="h3s" style="margin:0">${L('Product knowledge score','درجة معرفة المنتج')}</h3>
    <p class="small muted" style="margin:4px 0 0;max-width:760px">${L('How ready each product\'s knowledge is for presales to use without the product owner. Built only from stored content: missing 0, started 50%, complete 75%, validated by the owner 100%. Weights: Sales foundation 15, Features 20, Demo kit 20, Technical 20, Commercial 15, Governance 10.','مدى جاهزية معرفة كل منتج ليستخدمها فريق ما قبل البيع دون مالك المنتج. تُحسب من المحتوى المحفوظ فقط: ناقص 0، بدأ 50٪، مكتمل 75٪، معتمد من المالك 100٪. الأوزان: أساس البيع 15، الميزات 20، عدة العرض 20، الفني 20، التجاري 15، الحوكمة 10.')}</p></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><span class="spill" style="--c:${live?'#1E8E5A':'#6E6A7C'}">${live?L('Shown to all staff','ظاهر لجميع الموظفين'):L('Preview — admins only','معاينة — للمسؤولين فقط')}</span>
     <button class="btn ${live?'':'primary'}" onclick="ksSetLive(${live?0:1})">${live?L('Hide from staff','إخفاء عن الموظفين'):L('Show stars to all staff','إظهار النجوم لجميع الموظفين')}</button>${K.at?`<small class="muted">${esc(K.by||'')} · ${esc(String(K.at).slice(0,10))}</small>`:''}</div></div></div>
   <div class="card" style="padding:0;overflow:auto"><table class="leads ks-tab"><thead><tr><th>${L('Product','المنتج')}</th><th>${L('Score','الدرجة')}</th>${KS_DOMAINS.map(d=>`<th title="${L(d.en,d.ar)}">${L(d.en,d.ar)}<br><small class="muted">${d.w}%</small></th>`).join('')}<th>${L('Biggest gaps','أكبر الفجوات')}</th></tr></thead><tbody>
   ${rows.map(({p,k})=>`<tr onclick="ksOpen('${p.id}')"><td><b>${esc(p.name)}</b><div class="small muted">${esc(ksT(p.owner)?p.owner:L('Owner not named','المالك غير مسمّى'))}</div></td><td style="white-space:nowrap">${ksStars(k.stars)}<div class="small"><b>${k.total}%</b></div></td>
     ${k.doms.map(d=>`<td><div class="bar" style="min-width:60px"><i style="width:${d.pct}%"></i></div><small>${d.pct}%${d.val?' ✓':''}</small></td>`).join('')}<td class="small">${k.gaps.slice(0,3).map(g=>esc(L(g.en,g.ar))).join(' · ')||'—'}</td></tr>`).join('')}</tbody></table></div>`;
  return adminShell('aks',body)}
async function ksSetLive(on){try{const json={...(STAGECFG||{}),kscore:{live:!!on,by:myName(),at:nowIso()}};
  await DB.collection('config').doc('stages').set({json:JSON.stringify(json),updatedAt:nowIso(),updatedBy:myName()});STAGECFG=json;
  audit('config','kscore',on?L('Knowledge score shown to all staff','إظهار درجة المعرفة لجميع الموظفين'):L('Knowledge score hidden from staff','إخفاء درجة المعرفة عن الموظفين'),[],{});toast(L('Saved','تم الحفظ'));render()}catch(e){toast(L('Could not save.','تعذّر الحفظ.'))}}
