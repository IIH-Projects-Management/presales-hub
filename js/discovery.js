/* ============ DISCOVERY & DEMO (v5.2.0, agreed 29 Dec 2026) ============
   Journey: a promoted account starts as a New lead → its opportunities are qualified → only a lead with a qualified
   opportunity moves on to Discovery. The Discovery checklist captures what the demo needs; each product the client wants
   to see gets its own demo session, and each held session records its outcome.
   Everything is stored inside the lead record (lead.discovery), so no new collection or database rule is needed. */
const DISC_ITEMS=[
  ['audience',['Who attended the discovery meeting, and which products caught their interest','من حضر اجتماع الاستكشاف، وما المنتجات التي لفتت اهتمامهم']],
  ['process',['Their current process and systems','العملية والأنظمة الحالية لديهم']],
  ['pains',['Their main pains','أبرز التحديات لديهم']],
  ['success',['What success looks like','كيف يبدو النجاح بالنسبة لهم']],
  ['scenario',['The demo scenario they want to see','سيناريو العرض الذي يريدون رؤيته']],
  ['demos',['Products to demo, each with its own session','المنتجات المطلوب عرضها، لكل منتج جلسة خاصة']]];
const DEMO_ST=[['planned','Planned','مخطط لها'],['done','Held','عُقدت'],['cancelled','Cancelled','أُلغيت']];
const YPN=[['yes','Yes','نعم'],['partly','Partly','جزئياً'],['no','No','لا']];
function discInit(l){const d=l.discovery=l.discovery||{};d.attendees=d.attendees||[];d.interest=d.interest||[];d.demos=d.demos||[];['process','pains','success','scenario'].forEach(k=>{if(d[k]==null)d[k]=''});return d}
function discDone(l){const d=l.discovery||{},t=k=>String(d[k]||'').replace(/[\s*#\-•\[\]()]/g,'').length>0;
  return {audience:(d.attendees||[]).some(a=>String(a.name||'').trim())&&(d.interest||[]).length>0,process:t('process'),pains:t('pains'),success:t('success'),scenario:t('scenario'),demos:(d.demos||[]).some(x=>x.product&&x.status!=='cancelled')}}
const discCount=l=>Object.values(discDone(l)).filter(Boolean).length;
const hasQualifiedOpp=l=>(l.opps||[]).some(o=>['qualified','won'].includes(o.status));
const stIdx=s=>STAGES.findIndex(x=>x.id===s);

/* gate used by setStage: New lead / Qualification → Discovery or later needs a qualified opportunity */
function journeyGate(l,s){const di=stIdx('discovery');
  if(s!=='lost'&&stIdx(s)>=di&&stIdx(l.stage)<di&&!hasQualifiedOpp(l)){
    toast(L('Qualify at least one opportunity first (set its status to Qualified on the Opportunities tab). Then the lead can move to Discovery.','أهّل فرصة واحدة على الأقل أولاً (اجعل حالتها «مؤهلة» في تبويب الفرص). بعدها يمكن نقل الفرصة إلى الاستكشاف.'));
    leadTab='opps';render();return false}
  if(s==='demo'&&stIdx(l.stage)<stIdx('demo')){const n=discCount(l);
    if(n<DISC_ITEMS.length&&!confirm(L(`The Discovery checklist is ${n} of ${DISC_ITEMS.length} complete. Move to Demo anyway?`,`قائمة الاستكشاف مكتملة ${n} من ${DISC_ITEMS.length}. هل تنقلها إلى العرض التوضيحي على أي حال؟`))){leadTab='disc';render();return false}}
  return true}

function discChk(ok){return `<span class="dchk ${ok?'ok':''}" aria-label="${ok?L('Complete','مكتمل'):L('Not yet','لم يكتمل')}">${ok?'✓':''}</span>`}
function lDiscovery(l,ed){const d=discInit(l),done=discDone(l),n=discCount(l),N=DISC_ITEMS.length;
  const head=(k,i)=>`<h3 class="h3s dh">${discChk(done[k])}<span>${i+1}. ${L(DISC_ITEMS[i][1][0],DISC_ITEMS[i][1][1])}</span></h3>`;
  const area=(k,ph)=>ed?`<textarea class="txt" rows="3" placeholder="${esc(ph)}" oninput="leadDraft.discovery.${k}=this.value">${esc(d[k]||'')}</textarea>`:`<div class="ro fmt-on">${d[k]?fmtTxt(d[k]):'—'}</div>`;
  const prods=PRODUCTS;
  const gate=stIdx(l.stage)<stIdx('discovery')&&!hasQualifiedOpp(l)?`<div class="note-info" style="margin-bottom:12px">${L('This lead moves to Discovery once at least one opportunity is Qualified (Opportunities tab). You can start filling the checklist now.','تنتقل هذه الفرصة إلى الاستكشاف بعد تأهيل فرصة واحدة على الأقل (تبويب الفرص). يمكنك البدء بتعبئة القائمة الآن.')}</div>`:'';
  return `${gate}<div class="card disc-hd"><div><b>${L('Discovery checklist','قائمة الاستكشاف')}</b> <span class="small muted">${L('What the team needs before the demo, so each demo session is built on facts.','ما يحتاجه الفريق قبل العرض، لتُبنى كل جلسة عرض على حقائق.')}</span></div>
    <div class="disc-prog"><b>${n} ${L('of','من')} ${N}</b> ${L('complete','مكتمل')}<div class="meter" style="width:160px"><i style="width:${Math.round(n/N*100)}%;background:${n===N?'#1E8E5A':'#DA1A5D'}"></i></div></div></div>
   <div class="card">${head('audience',0)}
    <table class="leads dtab"><thead><tr><th>${L('Name','الاسم')}</th><th>${L('Role','المنصب')}</th><th>${L('Side','الجهة')}</th>${ed?'<th></th>':''}</tr></thead><tbody>
    ${d.attendees.map((a,i)=>`<tr><td>${ed?`<input class="txt" value="${esc(a.name||'')}" aria-label="${L('Name','الاسم')}" oninput="leadDraft.discovery.attendees[${i}].name=this.value">`:esc(a.name||'')}</td>
      <td>${ed?`<input class="txt" value="${esc(a.role||'')}" aria-label="${L('Role','المنصب')}" oninput="leadDraft.discovery.attendees[${i}].role=this.value">`:esc(a.role||'')}</td>
      <td>${ed?`<select class="txt" aria-label="${L('Side','الجهة')}" onchange="leadDraft.discovery.attendees[${i}].side=this.value"><option value="client" ${a.side!=='iih'?'selected':''}>${L('Client','العميل')}</option><option value="iih" ${a.side==='iih'?'selected':''}>IIH</option></select>`:(a.side==='iih'?'IIH':L('Client','العميل'))}</td>
      ${ed?`<td><button class="btn sm" aria-label="${L('Remove','إزالة')}" onclick="leadDraft.discovery.attendees.splice(${i},1);render()">✕</button></td>`:''}</tr>`).join('')||`<tr><td colspan="4" class="small muted">${L('No attendees recorded yet.','لم يُسجَّل حضور بعد.')}</td></tr>`}</tbody></table>
    ${ed?`<div class="row-actions" style="margin-top:8px"><button class="btn sm" onclick="leadDraft.discovery.attendees.push({name:'',role:'',side:'client'});render()">＋ ${L('Add attendee','إضافة حاضر')}</button>${lc(l).length?`<button class="btn sm" onclick="discAddContacts()">${L('Add the lead contacts','إضافة جهات اتصال الفرصة')}</button>`:''}</div>`:''}
    <p class="small" style="margin:14px 0 6px"><b>${L('Products that caught their interest','المنتجات التي لفتت اهتمامهم')}</b></p>
    <div class="dchips">${prods.map(p=>{const on=d.interest.includes(p.id);return `<button type="button" class="pchip dpi ${on?'on':''}" style="--c:${p.color}" ${ed?`onclick="discToggle('${p.id}')"`:'disabled'} aria-pressed="${on}">${on?'✓ ':''}${esc(p.short||p.name)}</button>`}).join('')}</div></div>
   <div class="card">${head('process',1)}${area('process',L('How they work today, and which systems they use','كيف يعملون اليوم وما الأنظمة التي يستخدمونها'))}</div>
   <div class="card">${head('pains',2)}${area('pains',L('What is not working, in their words','ما الذي لا يعمل، بكلماتهم'))}</div>
   <div class="card">${head('success',3)}${area('success',L('What result would make this a success for them','ما النتيجة التي تجعل هذا نجاحاً بالنسبة لهم'))}</div>
   <div class="card">${head('scenario',4)}${area('scenario',L('The story to show in the demo: who, which task, which data','القصة التي نعرضها: من، وأي مهمة، وأي بيانات'))}</div>
   <div class="card">${head('demos',5)}${demoSummary(l,ed)}</div>${saveBar(ed)}`}
function demoSummary(l,ed){const d=discInit(l),missing=d.interest.filter(id=>!d.demos.some(x=>x.product===id&&x.status!=='cancelled'));
  const pn=id=>{const p=PRODUCTS.find(x=>x.id===id);return p?p.name:'—'};
  return `${d.demos.length?`<div class="dsum">${d.demos.map(x=>`<div><b>${esc(pn(x.product))}</b> <span class="small muted">${esc(x.date||L('date to set','التاريخ لم يُحدد'))}</span> <span class="spill" style="--c:${x.status==='done'?'#1E8E5A':x.status==='cancelled'?'#6E6A7C':'#DA1A5D'}">${L(...(DEMO_ST.find(s=>s[0]===x.status)||DEMO_ST[0]).slice(1))}</span>${x.status==='done'&&x.outcome&&x.outcome.satisfaction?` <span class="small">${'★'.repeat(x.outcome.satisfaction)}</span>`:''}</div>`).join('')}</div>`:`<p class="small muted">${L('No demo sessions yet.','لا توجد جلسات عرض بعد.')}</p>`}
   <div class="row-actions" style="margin-top:8px">${ed&&missing.length?`<button class="btn green sm" onclick="demoPlanAll()">＋ ${L('Plan a session for each product of interest','خطط لجلسة لكل منتج مهم')} (${missing.length})</button>`:''}<button class="btn sm" onclick="leadGo('demos')">${L('Open demo sessions','افتح جلسات العرض')} →</button></div>`}
function discToggle(id){const d=discInit(leadDraft),i=d.interest.indexOf(id);if(i>=0)d.interest.splice(i,1);else d.interest.push(id);render()}
function discAddContacts(){const d=discInit(leadDraft),have=new Set(d.attendees.map(a=>String(a.name||'').trim().toLowerCase()));
  lc(leadDraft).forEach(c=>{const n=String(c.name||'').trim();if(n&&!have.has(n.toLowerCase()))d.attendees.push({name:n,role:c.position||c.role||'',side:'client'})});render()}

/* ---- demo sessions: one per product, each with its own date, attendees and outcome ---- */
function demoSessions(l,ed){const d=discInit(l),pn=id=>{const p=PRODUCTS.find(x=>x.id===id);return p?p.name:L('Choose a product','اختر منتجاً')};
  const missing=d.interest.filter(id=>!d.demos.some(x=>x.product===id&&x.status!=='cancelled'));
  const sel=(v,opts,js,lab)=>`<select class="txt" aria-label="${lab}" onchange="${js}">${opts.map(o=>`<option value="${o[0]}" ${v===o[0]?'selected':''}>${L(o[1],o[2])}</option>`).join('')}</select>`;
  const rows=d.demos.map((x,i)=>{const o=x.outcome||{},P=`leadDraft.discovery.demos[${i}]`;
    return `<div class="demo ${x.status}"><div class="demo-hd"><b>${esc(pn(x.product))}</b>${x.date?`<span class="small muted">${esc(x.date)}</span>`:''}<span class="spill" style="--c:${x.status==='done'?'#1E8E5A':x.status==='cancelled'?'#6E6A7C':'#DA1A5D'}">${L(...(DEMO_ST.find(s=>s[0]===x.status)||DEMO_ST[0]).slice(1))}</span>${x.status==='done'&&o.satisfaction?`<span class="small">${'★'.repeat(o.satisfaction)}${'☆'.repeat(5-o.satisfaction)}</span>`:''}</div>
     ${ed?`<div class="grid g4" style="gap:8px"><div class="field"><label>${L('Product','المنتج')}</label><select class="txt" onchange="${P}.product=this.value;render()"><option value="">—</option>${PRODUCTS.map(p=>`<option value="${p.id}" ${x.product===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
      <div class="field"><label>${L('Date','التاريخ')}</label><input class="txt" type="date" value="${esc(x.date||'')}" onchange="${P}.date=this.value"></div>
      <div class="field"><label>${L('Attendees','الحضور')}</label><input class="txt" value="${esc(x.attendees||'')}" oninput="${P}.attendees=this.value" placeholder="${L('Names, separated by commas','الأسماء مفصولة بفواصل')}"></div>
      <div class="field"><label>${L('Status','الحالة')}</label>${sel(x.status,DEMO_ST,`${P}.status=this.value;render()`,L('Status','الحالة'))}</div></div>`
     :`<div class="small muted">${L('Attendees','الحضور')}: ${esc(x.attendees||'—')}</div>`}
     ${x.status==='done'?`<div class="demo-out"><b class="small">${L('Outcome','النتيجة')}</b><div class="grid g4" style="gap:8px;margin-top:6px">
       <div class="field"><label>${L('Was it successful?','هل كان ناجحاً؟')}</label>${ed?sel(o.successful||'',[['','—','—'],...YPN],`${P}.outcome=Object.assign(${P}.outcome||{},{successful:this.value})`,L('Was it successful?','هل كان ناجحاً؟')):`<div class="ro">${o.successful?L(...YPN.find(y=>y[0]===o.successful).slice(1)):'—'}</div>`}</div>
       <div class="field"><label>${L('Client satisfaction','رضا العميل')}</label><div class="stars" role="radiogroup" aria-label="${L('Client satisfaction, 1 to 5','رضا العميل من 1 إلى 5')}">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${o.satisfaction===n}" aria-label="${n}" class="${(o.satisfaction||0)>=n?'on':''}" ${ed?`onclick="${P}.outcome=Object.assign(${P}.outcome||{},{satisfaction:${n}});render()"`:'disabled'}>★</button>`).join('')}</div></div>
       <div class="field"><label>${L('Was the benefit they care about shown?','هل عُرضت الفائدة التي تهمهم؟')}</label>${ed?sel(o.benefit||'',[['','—','—'],...YPN],`${P}.outcome=Object.assign(${P}.outcome||{},{benefit:this.value})`,L('Benefit shown','عرض الفائدة')):`<div class="ro">${o.benefit?L(...YPN.find(y=>y[0]===o.benefit).slice(1)):'—'}</div>`}</div>
       <div class="field"><label>${L('Notes','ملاحظات')}</label>${ed?`<input class="txt" value="${esc(o.notes||'')}" oninput="${P}.outcome=Object.assign(${P}.outcome||{},{notes:this.value})">`:`<div class="ro">${esc(o.notes||'—')}</div>`}</div></div></div>`:''}
     ${ed?`<div style="text-align:end"><button class="btn sm" onclick="leadDraft.discovery.demos.splice(${i},1);render()">${L('Remove session','حذف الجلسة')}</button></div>`:''}</div>`}).join('');
  return `${rows||`<p class="small muted">${L('No demo sessions yet. Pick the products of interest above, then plan one session per product.','لا توجد جلسات عرض بعد. اختر المنتجات المهمة أعلاه، ثم خطط لجلسة لكل منتج.')}</p>`}
   ${ed?`<div class="row-actions" style="margin-top:8px">${missing.length?`<button class="btn green sm" onclick="demoPlanAll()">＋ ${L('Plan a session for each product of interest','خطط لجلسة لكل منتج مهم')} (${missing.length})</button>`:''}<button class="btn sm" onclick="leadDraft.discovery.demos.push({id:'D'+Date.now().toString(36),product:'',date:'',attendees:'',status:'planned'});render()">＋ ${L('Add a demo session','إضافة جلسة عرض')}</button></div>`:''}`}
function demoPlanAll(){const d=discInit(leadDraft);d.interest.filter(id=>!d.demos.some(x=>x.product===id&&x.status!=='cancelled')).forEach((id,k)=>d.demos.push({id:'D'+Date.now().toString(36)+k,product:id,date:'',attendees:'',status:'planned'}));render()}
