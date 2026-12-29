/* v5.2.0 — Stage playbook. Each journey stage shows: what it is for, who owns it, what is needed to move on (checked live
   against the record), and the templates and tools to use. Clicking a stage on the path previews its playbook;
   moving stage is a separate, explicit button. Commercial items are shown only to roles that can read leads. */
let PB_SEL=null,PB_REC=null;
function pbView(id,rec){PB_SEL=id;PB_REC=rec;render()}
const pbSel=(rec,cur)=>PB_REC===rec&&PB_SEL?PB_SEL:cur;
const txt=v=>String(v||'').replace(/[\s*#\-•\[\]()]/g,'').length>0;
const docLike=(l,re)=>(l.docs||[]).some(d=>re.test(String(d.t||'')+' '+String(d.where||'')));
const engCritDone=(e,st)=>{if(!e)return null;const crit=(stageOf(st)||{}).crit||[];if(!crit.length)return null;const le=[...(e.stageLog||[])].reverse().find(x=>x.stage===st)||{checks:{}};return crit.every((c,i)=>le.checks&&le.checks[i]&&le.checks[i].s)};
/* r(en,ar,test,com): test(l,e) -> true | false | null (not known here) */
const r=(en,ar,t,com)=>({en,ar,t,com});
/* tool kinds: tab = lead sub-tab, etab = engagement tab, lib = product library section for this lead's products, fn = action */
const PLAYBOOK={
 new:{own:['Account manager','مدير الحساب'],info:['Capture who the client is, what they need and how we met them.','سجّل من هو العميل وما الذي يحتاجه وكيف تعرّفنا عليه.'],
  req:[r('Client name, sector and city','اسم العميل والقطاع والمدينة',l=>txt(l.org)&&txt(l.sector)),r('What is needed, in brief','المطلوب باختصار',l=>txt(l.need)),r('Lead source','مصدر الفرصة',l=>!!l.sourceType),
       r('At least one contact','جهة اتصال واحدة على الأقل',l=>lc(l).length>0),r('At least one opportunity in the register','فرصة واحدة على الأقل في السجل',l=>(l.opps||[]).length>0),r('Next step with a date','الخطوة التالية مع تاريخها',l=>txt(l.nextStep)&&!!l.nextDate)],
  tools:[['tab','contacts','Contacts','جهات الاتصال'],['tab','opps','Opportunity register','سجل الفرص'],['lib','overview','Overview & pitch','نظرة عامة والعرض المختصر'],['lib','icp','Ideal customer & personas','العميل المثالي والشخصيات'],['lib','qualify','Lead qualification','تأهيل الفرص']],
  tips:[['Book the discovery meeting before you leave this stage.','احجز اجتماع الاستكشاف قبل مغادرة هذه المرحلة.']]},
 contacted:{own:['Account manager','مدير الحساب'],info:['Decide go, hold or no-bid, and qualify at least one opportunity.','قرّر: نكمل أو نوقف مؤقتاً أو لا نقدّم، وأهّل فرصة واحدة على الأقل.'],
  req:[r('Qualification decision recorded','تسجيل قرار التأهيل',l=>!!(l.qual&&l.qual.decision)),r('Decision is Go','القرار: نكمل',l=>!!(l.qual&&l.qual.decision==='go')),r('At least one opportunity marked Qualified','فرصة واحدة على الأقل «مؤهلة»',l=>hasQualifiedOpp(l)),
       r('Main contact marked','تحديد جهة الاتصال الرئيسية',l=>lc(l).some(c=>c.primary)),r('Estimated value','القيمة التقديرية',l=>leadHasVal(l),true)],
  tools:[['tab','overview','Qualification decision','قرار التأهيل'],['tab','opps','Opportunity register','سجل الفرص'],['lib','qualify','Lead qualification','تأهيل الفرص'],['lib','tech','Technical & compliance','الجوانب الفنية والامتثال']],
  tips:[['A tender can be qualified from its documents, without a contact person.','يمكن تأهيل منافسة من وثائقها دون جهة اتصال.']]},
 discovery:{own:['Account manager with presales','مدير الحساب مع فريق ما قبل البيع'],info:['Understand their process, pains and what success looks like, then plan one demo per product.','افهم عملياتهم وتحدياتهم وكيف يبدو النجاح، ثم خطط لعرض لكل منتج.'],
  req:DISC_ITEMS.map(([k,t])=>r(t[0],t[1],l=>!!discDone(l)[k])),
  tools:[['tab','disc','Discovery checklist','قائمة الاستكشاف'],['tab','prep','Meeting prep brief','موجز تحضير الاجتماع'],['lib','pains','Pain points & discovery questions','التحديات وأسئلة الاستكشاف'],['lib','icp','Personas','الشخصيات']],
  tips:[['Ask about success in their words; it becomes the demo scenario.','اسأل عن النجاح بكلماتهم؛ فهو يصبح سيناريو العرض.']]},
 demo:{own:['Presales','فريق ما قبل البيع'],info:['Show each product of interest in its own session and record how it landed.','اعرض كل منتج مهم في جلسة خاصة وسجّل أثرها.'],
  req:[r('A session for each product of interest','جلسة لكل منتج مهم',l=>{const d=l.discovery||{};return (d.interest||[]).length>0&&(d.interest||[]).every(p=>(d.demos||[]).some(x=>x.product===p&&x.status!=='cancelled'))}),
       r('Every session held','عُقدت كل الجلسات',l=>{const d=(l.discovery||{}).demos||[];const a=d.filter(x=>x.status!=='cancelled');return a.length>0&&a.every(x=>x.status==='done')}),
       r('Outcome recorded for each session','تسجيل نتيجة كل جلسة',l=>{const d=((l.discovery||{}).demos||[]).filter(x=>x.status==='done');return d.length>0&&d.every(x=>x.outcome&&x.outcome.successful&&x.outcome.satisfaction)}),
       r('Benefit shown in every session','عرض الفائدة في كل جلسة',l=>{const d=((l.discovery||{}).demos||[]).filter(x=>x.status==='done');return d.length>0&&d.every(x=>x.outcome&&x.outcome.benefit==='yes')})],
  tools:[['tab','demos','Demo sessions','جلسات العرض'],['tab','prep','Meeting prep brief','موجز تحضير الاجتماع'],['lib','demo','Demo kit: videos & screenshots','حقيبة العرض: فيديو وصور'],['lib','cases','Use cases & success stories','حالات الاستخدام وقصص النجاح']],
  tips:[['Run the scenario they described, not a feature tour.','اعرض السيناريو الذي وصفوه، لا جولة على الميزات.']]},
 scope:{own:['Presales with solution architecture','ما قبل البيع مع هندسة الحلول'],info:['Agree what is in and out of scope, the vision and a delivery timeline.','اتفق على ما يدخل في النطاق وما يخرج عنه، والرؤية، والجدول الزمني للتنفيذ.'],
  req:[r('Scope & Vision: vision and overview written','النطاق والرؤية: كتابة الرؤية والنظرة العامة',l=>{const S=l.scope||{};return txt(S.vision)&&txt(S.overview)}),r('In scope and out of scope listed','تحديد ما يدخل وما يخرج عن النطاق',l=>{const S=l.scope||{};return (S.inScope||[]).length>0&&(S.outScope||[]).length>0}),
       r('Assumptions and constraints','الافتراضات والقيود',l=>{const S=l.scope||{};return (S.assumptions||[]).length>0}),r('Delivery timeline has phases','للجدول الزمني مراحل',l=>{const t=l.timeline;return !!(t&&((t.phases||t).length))}),r('Main contact marked','تحديد جهة الاتصال الرئيسية',l=>lc(l).some(c=>c.primary))],
  tools:[['tab','scope','Scope & Vision (Word, EN / AR)','النطاق والرؤية (Word، عربي / إنجليزي)'],['tab','timeline','Delivery timeline (Excel)','الجدول الزمني للتنفيذ (Excel)'],['lib','integration','Integrations','التكاملات'],['lib','tech','Technical & compliance','الجوانب الفنية والامتثال']],
  tips:[['Write out-of-scope items now; it saves the negotiation later.','اكتب ما يخرج عن النطاق الآن؛ فهذا يختصر التفاوض لاحقاً.']]},
 proposal:{own:['Account manager','مدير الحساب'],info:['Submit the proposal. It counts as done once submitted; negotiation has its own clock.','قدّم العرض. يُعد منجزاً بمجرد تقديمه؛ وللتفاوض مؤقته الخاص.'],
  req:[r('Proposal document on file','وثيقة العرض محفوظة',l=>docLike(l,/propos|عرض|rfp|offer/i)),r('Deal value','قيمة الصفقة',l=>leadHasVal(l),true),r('Expected close date','تاريخ الإغلاق المتوقع',l=>!!l.closeDate,true),r('Next step with a date','الخطوة التالية مع تاريخها',l=>txt(l.nextStep)&&!!l.nextDate)],
  tools:[['tab','opps','Documents on file','الوثائق المحفوظة'],['lib','assets','Proposal & RFP library','مكتبة العروض والمنافسات'],['lib','pricing','Pricing & packaging','التسعير والباقات',true],['tab','scope','Scope & Vision','النطاق والرؤية']],
  tips:[['Attach the Scope & Vision document so the proposal and scope match.','أرفق وثيقة النطاق والرؤية ليتطابق العرض مع النطاق.']]},
 negotiation:{own:['Account manager; delivery team answers questions','مدير الحساب؛ ويجيب فريق التنفيذ على الأسئلة'],info:['Agree the terms while the delivery team answers the client\'s questions, then record Won or Lost.','اتفق على الشروط بينما يجيب فريق التنفيذ على أسئلة العميل، ثم سجّل الفوز أو الخسارة.'],
  req:[r('Client clarifications answered','الإجابة على إيضاحات العميل',(l,e)=>e?negPoint(e,0):null),r('Client decision or feedback recorded','تسجيل قرار العميل أو ملاحظاته',(l,e)=>e?negPoint(e,1):null),
       r('Deal value confirmed','تأكيد قيمة الصفقة',l=>leadHasVal(l),true),r('Expected close date','تاريخ الإغلاق المتوقع',l=>!!l.closeDate,true)],
  tools:[['lib','objections','Objection handling','التعامل مع الاعتراضات'],['lib','compete','Competitive battle cards','بطاقات المنافسة'],['lib','pricing','Pricing & packaging','التسعير والباقات',true],['etab','risks','Risks & decisions','المخاطر والقرارات']],
  tips:[['Agree the start date and the first milestone as part of the terms.','اتفق على تاريخ البدء وأول معلم ضمن الشروط.']]},
 won:{own:['Account manager hands over to the PM','مدير الحساب يسلّم لمدير المشروع'],info:['Record why we won, then start Technical scope & readiness on the engagement.','سجّل سبب الفوز، ثم ابدأ النطاق الفني والجاهزية في الارتباط.'],
  req:[r('Win reason recorded','تسجيل سبب الفوز',l=>!!(l.outcome&&l.outcome.reason)),r('Client engagement exists','وجود ارتباط العميل',(l,e)=>!!e),r('PM assigned','تعيين مدير المشروع',(l,e)=>e?!!(e.pm&&e.pm.name):null)],
  tools:[['lib','cases','Use cases & success stories','حالات الاستخدام وقصص النجاح'],['etab','overview','Open the engagement','فتح الارتباط']],
  tips:[['A short success story now is easier than one written months later.','قصة نجاح قصيرة الآن أسهل من كتابتها بعد أشهر.']]},
 techscope:{own:['PM with solution architecture','مدير المشروع مع هندسة الحلول'],info:['Validate scope, assumptions and dependencies so delivery can start cleanly.','تحقق من النطاق والافتراضات والاعتماديات ليبدأ التنفيذ بوضوح.'],
  req:[r('Delivery exit criteria met','تحقق معايير الخروج للتنفيذ',(l,e)=>engCritDone(e,'scope')),r('Client requirements recorded','تسجيل متطلبات العميل',(l,e)=>e?engReqs(e.id).length>0:null),r('No open blockers','لا عوائق مفتوحة',(l,e)=>e?!engRisks(e.id).some(x=>openR(x)&&x.type==='blocker'):null),r('Next milestone with a date','المعلم القادم مع تاريخه',(l,e)=>e?!!(e.nextMilestone&&e.nextMilestone.title&&e.nextMilestone.date):null)],
  tools:[['etab','reqs','Client requirements','متطلبات العميل'],['etab','risks','Risks & blockers','المخاطر والعوائق'],['tab','scope','Scope & Vision','النطاق والرؤية'],['lib','integration','Integrations','التكاملات'],['lib','tech','Technical & compliance','الجوانب الفنية والامتثال']],
  tips:[['Confirm every dependency has an owner on the client side.','تأكد أن لكل اعتمادية مسؤولاً لدى العميل.']]},
 handover:{own:['PM','مدير المشروع'],info:['Hand over or close formally and record the outcome. The clock stops here.','سلّم أو أغلق رسمياً وسجّل النتيجة. يتوقف المؤقت هنا.'],
  req:[r('Outcome recorded','تسجيل النتيجة',(l,e)=>e?!!(e.outcome&&e.outcome!=='active'):null),r('No open actions','لا إجراءات مفتوحة',(l,e)=>e?!engActions(e.id).some(openA):null),r('No open risks','لا مخاطر مفتوحة',(l,e)=>e?!engRisks(e.id).some(openR):null)],
  tools:[['etab','activities','Activity','النشاط'],['etab','docs','Documents','المستندات'],['lib','cases','Use cases & success stories','حالات الاستخدام وقصص النجاح']],
  tips:[['Close every open action before handover so nothing is lost.','أغلق كل إجراء مفتوح قبل التسليم حتى لا يضيع شيء.']]}};
function negPoint(e,i){if(negOnCrit(e)){const le=[...(e.stageLog||[])].reverse().find(x=>x.stage==='evaluation'&&!x.exitedAt)||{checks:{}};return !!(le.checks&&le.checks[i]&&le.checks[i].s)}const k=NEG_CHECK[i][0];return !!(e.negCheck&&e.negCheck[k]&&e.negCheck[k].s)}
const PB_TIMER={new:'new',contacted:'contacted',discovery:'discovery',demo:'demo',scope:'scope',proposal:'proposal',negotiation:'negotiation',techscope:'techscope'};
/* ctx: {l (lead or null), e (engagement or null), cur (current journey id), onLead (bool), ed (can move), com (can see commercial)} */
function playbook(sel,ctx){const P=PLAYBOOK[sel];if(!P)return '';const {l,e,cur,onLead,ed,com}=ctx;
  const pr=l&&l.partner&&l.partner.id&&['scope','proposal','negotiation'].includes(sel)?[r('Proposal path agreed with '+(l.partner.name||'the partner')+': who submits, role split and pricing','الاتفاق على مسار العرض مع '+(l.partner.name||'الشريك')+': من يقدّم العرض وتقسيم الأدوار والتسعير',x=>!!(x.partner&&x.partner.agreed))]:[];
  const reqs=[...P.req,...pr].filter(x=>com||!x.com).map(x=>{let v=null;try{v=(!l&&x.t.length<2)?null:x.t(l||{},e)}catch(err){v=null}return [x,v]});
  const known=reqs.filter(([,v])=>v!==null),done=known.filter(([,v])=>v).length;
  const prods=l?(l.products||[]):e?(e.products||[]):[];
  const tool=([k,t,en,ar,c])=>{if(c&&!com)return '';const n=L(en,ar);
    if(k==='tab')return l&&onLead?`<button class="pb-t" onclick="leadGo('${t}')">${n}</button>`:l&&com?`<button class="pb-t" onclick="leadTab='${t}';go('lead','${l.id}')">${n}</button>`:'';
    if(k==='etab')return e&&typeof canReadOps==='function'&&canReadOps()?`<button class="pb-t" onclick="go('eng','eng','${e.id}~${t}')">${n}</button>`:'';
    if(k==='lib'){const ps=prods.map(id=>PRODUCTS.find(p=>p.id===id)).filter(Boolean);if(!ps.length)return `<span class="pb-t pb-lib"><span>${n}</span><small>${L('Pick a product first','اختر منتجاً أولاً')}</small></span>`;
      return `<span class="pb-t pb-lib"><span>${n}</span><small>${ps.map(p=>`<a href="javascript:void 0" onclick="go('product','${p.id}','${t}')">${esc(p.short||p.name)}</a>`).join(' · ')}</small></span>`}return ''};
  const isCur=sel===cur,steps=journeySteps(),si=steps.findIndex(s=>s[0]===sel),ci=steps.findIndex(s=>s[0]===cur);
  const canMove=ed&&!isCur&&onLead&&l&&!J_ENG[sel]&&!['won','lost'].includes(l.stage);
  const bk=!onLead&&e&&!isCur&&typeof jBack==='function'?jBack(e,l,sel,ed):null;
  const tk=PB_TIMER[sel],tr=tk?tRange(tk):L('Clock stopped','المؤقت متوقف');
  const prob=com&&typeof STAGE_PROB!=='undefined'&&STAGE_PROB[sel]!=null?STAGE_PROB[sel]+'%':'';
  const ptool=l&&l.partner&&l.partner.id&&typeof canPartners==='function'&&canPartners()?`<button class="pb-t" onclick="go('partner','${l.partner.id}')">🤝 ${esc(l.partner.name||'')} <small>${esc(lbl(PARTNER_ROLES,l.partner.role))}</small></button>`:'';
  return `<section class="card pb" aria-label="${L('Stage playbook','دليل المرحلة')}"><header class="pb-h"><div><small>${L('Stage playbook','دليل المرحلة')}</small><h3>${esc(jName(sel))} <span class="spill" style="--c:${isCur?'#DA1A5D':si<ci?'#1E8E5A':'#6E6A7C'}">${isCur?L('Current stage','المرحلة الحالية'):si<ci?L('Completed','مكتملة'):L('Coming up','قادمة')}</span></h3></div>
   <div class="pb-meta"><span><small>${L('Owner','المسؤول')}</small><b>${L(...P.own)}</b></span><span><small>${L('Timer','المؤقت')}</small><b>${tr}</b></span>${prob?`<span><small>${L('Typical win chance','احتمالية الفوز المعتادة')}</small><b>${prob}</b></span>`:''}
   ${!isCur?`<span class="pb-act"><button class="btn sm" onclick="pbView(null,null)">${L('Back to current stage','العودة للمرحلة الحالية')}</button>${canMove?`<button class="btn primary sm" onclick="PB_SEL=null;setStage('${sel}')">${L('Move to this stage','انقل إلى هذه المرحلة')}</button>`:''}${bk&&!bk.blocked?`<button class="btn primary sm" onclick="jBackForm('${e.id}','${sel}')">← ${L('Move back to this stage','انقل للخلف إلى هذه المرحلة')}</button>`:''}${bk&&bk.blocked?`<small class="muted">${L('To move back, set the engagement outcome to Active first.','للعودة، اجعل نتيجة الارتباط «نشط» أولاً.')}</small>`:''}</span>`:''}</div></header>
   <div class="pb-g"><div><h4>${L('What this stage is for','الغرض من المرحلة')}</h4><p>${L(...P.info)}</p>${(P.tips||[]).map(t=>`<p class="pb-tip">${L(...t)}</p>`).join('')}</div>
    <div><h4>${L('Needed to move on','المطلوب للانتقال')} ${known.length?`<span class="muted">${done} ${L('of','من')} ${known.length}</span>`:''}</h4><ul class="pb-req">${reqs.map(([x,v])=>`<li class="${v===true?'ok':v===false?'no':'na'}"><i aria-hidden="true"></i><span>${L(x.en,x.ar)}</span>${v===null?`<small>${L('tracked on the lead','يُتابع في الفرصة')}</small>`:''}</li>`).join('')}</ul></div>
    <div><h4>${L('Templates & tools','القوالب والأدوات')}</h4><div class="pb-tools">${ptool}${P.tools.map(tool).join('')||'<span class="small muted">—</span>'}</div></div></div></section>`}
