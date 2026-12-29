/* ============ PARTNERSHIP PIPELINE (v5.3.0, agreed 29 Dec 2026) ============
   Three columns: Potential partners (working toward a partnership) → Existing partners (partnership in place)
   → Partners with spend (closed deals add to the partner's total spend).
   Collection: partners/{PT-<code>} = {name, code, json, createdAt, updatedAt, updatedBy}. Deal values are commercial:
   only Leadership, C-suite and account managers can read partners; Leadership and account managers can change them.
   A lead or client account can name its partner (lead.partner / account.partner); that changes the proposal path. */
let PARTNERS={},partnersState='off',partnersUnsub=null;
const P_STAGES=[['potential','Potential partners','شركاء محتملون','Working toward a partnership','العمل نحو الشراكة'],['existing','Existing partners','شركاء حاليون','Partnership in place','الشراكة قائمة'],['spend','Partners with spend','شركاء لديهم إنفاق','Track spend from closed deals','تتبع الإنفاق من الصفقات المغلقة']];
const P_TYPES=[['implementation','Implementation partner','شريك تنفيذ'],['reseller','Reseller','موزّع'],['technology','Technology partner','شريك تقني'],['consulting','Consulting partner','شريك استشاري'],['referral','Referral partner','شريك إحالة'],['other','Other','أخرى']];
const canPartners=()=>['leadership','csuite','lead'].includes(realRole),canEditPartners=()=>['leadership','lead'].includes(realRole);
function partnerBlank(){return {id:'',name:'',code:'',type:'implementation',stage:'potential',status:'',since:'',website:'',notes:'',contacts:[],accounts:[],deals:[],history:[],createdAt:'',createdBy:''}}
function initPartners(){if(partnersUnsub){try{partnersUnsub()}catch(e){}partnersUnsub=null}
  if(!canPartners()){partnersState='off';return}partnersState='connecting';
  partnersUnsub=DB.collection('partners').onSnapshot(q=>{const m={};q.docs.forEach(d=>{let x={};try{x=JSON.parse(d.data().json||'{}')}catch(e){}m[d.id]={...partnerBlank(),...x,id:d.id,name:d.data().name||x.name||''}});PARTNERS=m;partnersState='live';
    if(['partners','partner'].includes(cur.view))render();else if(typeof renderTabs==='function')renderTabs()},e=>{partnersState='error';if(['partners','partner'].includes(cur.view))render()})}
const pSpend=p=>(p.deals||[]).reduce((s,d)=>s+(+d.amount||0),0); /* card total assumes one currency per partner, as entered */
const pColumn=p=>(p.deals||[]).length?'spend':p.stage==='existing'?'existing':'potential';
const pMoney=(n,cur_)=>`${(cur_||'SAR')} ${Math.round(+n||0).toLocaleString('en-US')}`;
async function savePartner(p){p.updatedAt=nowIso();const body={...p};delete body.id;
  await DB.collection('partners').doc(p.id).set({name:p.name,code:p.code,json:JSON.stringify(body),createdAt:p.createdAt||p.updatedAt,updatedAt:p.updatedAt,updatedBy:ME.id});PARTNERS[p.id]={...p}}
/* ---- board ---- */
function vPartners(){
  if(!canPartners())return `<div class="card empty">🔒 ${L('Partners are visible to Leadership, C-suite and account managers.','الشركاء متاحون للقيادة والإدارة التنفيذية ومديري الحسابات.')}</div>`;
  const ed=canEditPartners(),all=Object.values(PARTNERS).sort((a,b)=>a.name.localeCompare(b.name));
  const tot={};all.forEach(p=>(p.deals||[]).forEach(d=>{const c=d.currency||'SAR';tot[c]=(tot[c]||0)+(+d.amount||0)}));const total=Object.entries(tot).map(([c,n])=>pMoney(n,c)).join(' + ');
  const col=([k,t,ta,s,sa])=>{const ps=all.filter(p=>pColumn(p)===k);
    return `<section class="pcol"><header><h3>${L(t,ta)} <span class="n">${ps.length}</span></h3><p>${L(s,sa)}</p></header><div class="pcol-b">${ps.map(p=>pCard(p,ed)).join('')||`<div class="small muted" style="padding:14px;text-align:center">${L('None yet','لا يوجد بعد')}</div>`}</div></section>`};
  return `${clientsTabs('partners')}<div class="page-hd"><div><h1>${L('Partnership pipeline','مسار الشراكات')}</h1><p class="muted">${L('Each closed deal adds to the partner\'s total spend.','كل صفقة مغلقة تُضاف إلى إجمالي إنفاق الشريك.')}${total?` · ${L('Total spend','إجمالي الإنفاق')}: <b>${total}</b>`:''}</p></div>
   ${ed?`<button class="btn primary" onclick="partnerForm()">＋ ${L('New partner','شريك جديد')}</button>`:''}</div>
   ${partnersState==='error'?`<div class="note-warn">${L('Could not load partners. If the new database rules were not published yet, ask Leadership to publish them.','تعذّر تحميل الشركاء. إذا لم تُنشر قواعد قاعدة البيانات الجديدة بعد، اطلب من القيادة نشرها.')}</div>`:''}
   <div class="pboard">${P_STAGES.map(col).join('<div class="parr" aria-hidden="true">→</div>')}</div>`}
function pCard(p,ed){const k=pColumn(p),sp=pSpend(p),cur_=(p.deals[0]||{}).currency||'SAR';
  const pill=k==='potential'?`<span class="spill" style="--c:#B26A00">${esc(p.status||L('Partnership in progress','الشراكة قيد التقدم'))}</span>`:`<span class="spill" style="--c:#1E8E5A">${esc(p.status||L('Active partnership','شراكة فعالة'))}</span>`;
  return `<div class="card pcard" onclick="go('partner','${p.id}')"><div class="pc-h"><b>${esc(p.name)}</b>${k==='spend'?`<span class="pc-sum">${pMoney(sp,cur_)}</span>`:''}</div>
   <div class="small muted">${esc(p.code||'')}${p.type?' · '+esc(lbl(P_TYPES,p.type)):''}</div>${k!=='spend'?pill:`<div class="small muted">${L('Total spend','إجمالي الإنفاق')}</div>`}
   ${k==='spend'?`<div class="pdeals"><div class="pd-h">${L('Closed deals','الصفقات المغلقة')}</div>${p.deals.map(d=>`<div class="pd"><span>${esc(d.title||d.id)}</span><b>${pMoney(d.amount,d.currency)}</b></div>`).join('')}${ed?`<button class="btn sm pd-add" onclick="event.stopPropagation();dealForm('${p.id}')">＋ ${L('Add closed deal','إضافة صفقة مغلقة')}</button>`:''}</div>`:''}
   ${(p.accounts||[]).length?`<div class="small" style="margin-top:6px">${L('Clients','العملاء')}: ${p.accounts.map(id=>esc((ACC[id]||{}).name||id)).join(', ')}</div>`:''}</div>`}
/* ---- partner record ---- */
function vPartner(){const p=PARTNERS[cur.prod];if(!canPartners())return vPartners();
  if(!p)return `${clientsTabs('partners')}<div class="empty">${partnersState==='live'?L('Partner not found.','لم يُعثر على الشريك.'):L('Loading…','جارٍ التحميل…')}</div>`;
  const ed=canEditPartners(),k=pColumn(p),leads=(typeof LEADS!=='undefined'?LEADS:[]).filter(l=>l.partner&&l.partner.id===p.id),accs=Object.values(ACC).filter(a=>(p.accounts||[]).includes(a.id)||(a.partner&&a.partner.id===p.id));
  const left=`<div class="card rec-hi"><div class="rec-av">${esc(p.code||recInitials(p.name))}</div><h1>${esc(p.name)}</h1><div class="small muted">${esc(lbl(P_TYPES,p.type))}</div>
    <div style="margin-top:8px">${k==='potential'?`<span class="spill" style="--c:#B26A00">${esc(p.status||L('Partnership in progress','الشراكة قيد التقدم'))}</span>`:`<span class="spill" style="--c:#1E8E5A">${esc(p.status||L('Active partnership','شراكة فعالة'))}</span>`}</div>
    ${ed?`<div class="rec-btns"><button class="btn sm" onclick="partnerForm('${p.id}')">✎ ${L('Edit partner','تعديل الشريك')}</button>${k==='potential'?`<button class="btn primary sm" onclick="partnerStage('${p.id}','existing')">✓ ${L('Partnership in place','الشراكة قائمة')}</button>`:p.stage==='existing'&&!(p.deals||[]).length?`<button class="btn sm" onclick="partnerStage('${p.id}','potential')">↩ ${L('Back to potential','العودة إلى محتمل')}</button>`:''}<button class="btn sm" onclick="dealForm('${p.id}')">＋ ${L('Closed deal','صفقة مغلقة')}</button></div>`:''}</div>
   <div class="card"><h4 class="rk-h">${L('KEY INFORMATION','أهم البيانات')}</h4>${recKeys([[L('Partner ID','معرّف الشريك'),p.id],[L('Partner since','شريك منذ'),p.since],[L('Website','الموقع'),p.website],[L('Total spend','إجمالي الإنفاق'),(p.deals||[]).length?pMoney(pSpend(p),(p.deals[0]||{}).currency):''],[L('Closed deals','الصفقات المغلقة'),String((p.deals||[]).length)],[L('Updated','آخر تحديث'),p.updatedAt&&String(p.updatedAt).slice(0,10)]])}</div>`;
  const deals=`<div class="card"><h3 class="h3s">${L('Closed deals','الصفقات المغلقة')} (${(p.deals||[]).length})</h3>${(p.deals||[]).length?`<table class="leads"><thead><tr><th>${L('Deal ID','معرّف الصفقة')}</th><th>${L('Deal','الصفقة')}</th><th>${L('Client','العميل')}</th><th>${L('Closed','الإغلاق')}</th><th style="text-align:end">${L('Amount','المبلغ')}</th></tr></thead><tbody>${p.deals.map((d,i)=>`<tr ${ed?`onclick="dealForm('${p.id}',${i})"`:''}><td>${esc(d.id)}</td><td>${esc(d.title||'')}</td><td>${esc((ACC[d.accountId]||{}).name||d.client||'—')}</td><td>${esc(d.date||'')}</td><td style="text-align:end"><b>${pMoney(d.amount,d.currency)}</b></td></tr>`).join('')}</tbody></table>`:`<p class="small muted">${L('No closed deals yet. Each closed deal adds to the partner\'s total spend.','لا توجد صفقات مغلقة بعد. كل صفقة مغلقة تُضاف إلى إجمالي إنفاق الشريك.')}</p>`}</div>`;
  const ctx=`<div class="card"><h3 class="h3s">${L('Contacts','جهات الاتصال')}</h3>${(p.contacts||[]).length?p.contacts.map(c=>`<div class="rel-r"><b>${esc(c.name)}</b><span>${esc([c.role,c.email,c.phone].filter(Boolean).join(' · '))}</span></div>`).join(''):'<div class="small muted">—</div>'}</div>
   ${p.notes?`<div class="card"><h3 class="h3s">${L('Notes','ملاحظات')}</h3>${typeof rich==='function'?rich(p.notes):`<p style="white-space:pre-wrap">${esc(p.notes)}</p>`}</div>`:''}
   <div class="card"><h3 class="h3s">${L('History','السجل')}</h3>${(p.history||[]).slice().reverse().map(h=>`<div class="small" style="padding:4px 0;border-top:1px solid #F0F2F5"><span class="muted">${esc(String(h.at).slice(0,10))} · ${esc(h.by||'')}</span> — ${esc(h.note||'')}</div>`).join('')||'<div class="small muted">—</div>'}</div>`;
  const right=`${recRel(L('CLIENT ACCOUNTS','حسابات العملاء'),'',accs.map(a=>`<div class="rel-r" style="cursor:pointer" onclick="go('eng','acct','${a.id}')"><b>${esc(a.name)}</b><span>${esc(a.code||'')}</span></div>`))}
   ${recRel(L('LEADS THROUGH THIS PARTNER','الفرص عبر هذا الشريك'),'',leads.map(l=>`<div class="rel-r" style="cursor:pointer" onclick="go('lead','${l.id}')"><b>${esc(l.org)}</b><span>${esc(lbl(PARTNER_ROLES,l.partner.role))}</span></div>`))}`;
  return `${clientsTabs('partners')}${crumbs([[L('Clients','العملاء'),"go('leads')"],[L('Partners','الشركاء'),"go('partners')"],[esc(p.name)]])}
   <div class="rec3"><aside class="rec-l">${left}</aside><div class="rec-m" style="display:flex;flex-direction:column;gap:12px">${deals}${ctx}</div><aside class="rec-r">${right}</aside></div>`}
/* ---- forms ---- */
function partnerForm(id){if(!canEditPartners())return;const p=id?clone(PARTNERS[id]):{...partnerBlank(),createdAt:nowIso(),createdBy:ME.id};window._pf={p,isNew:!id};
  const acc=Object.values(ACC).sort((a,b)=>a.name.localeCompare(b.name));
  modal(id?L('Edit partner','تعديل الشريك'):L('New partner','شريك جديد'),`<div class="grid g2" style="gap:10px">
   <div class="field"><label>${L('Partner name','اسم الشريك')} *</label><input class="txt" id="pf_name" value="${esc(p.name)}"></div>
   <div class="field"><label>${L('Partner code','رمز الشريك')} <span class="small muted">PT-CODE</span></label>${p.code?`<div class="ro"><b>${esc(p.code)}</b></div>`:`<input class="txt" id="pf_code" dir="ltr" maxlength="8" style="text-transform:uppercase" placeholder="${L('from the name','من الاسم')}">`}</div>
   <div class="field"><label>${L('Type','النوع')}</label><select class="txt" id="pf_type">${P_TYPES.map(t=>`<option value="${t[0]}" ${p.type===t[0]?'selected':''}>${L(t[1],t[2])}</option>`).join('')}</select></div>
   <div class="field"><label>${L('Stage','المرحلة')}</label><select class="txt" id="pf_stage"><option value="potential" ${p.stage!=='existing'?'selected':''}>${L('Potential — working toward a partnership','محتمل — العمل نحو الشراكة')}</option><option value="existing" ${p.stage==='existing'?'selected':''}>${L('Existing — partnership in place','حالي — الشراكة قائمة')}</option></select></div>
   <div class="field"><label>${L('Status note','ملاحظة الحالة')}</label><input class="txt" id="pf_status" value="${esc(p.status)}" placeholder="${L('e.g. NDA signed, agreement under review','مثل: توقيع اتفاقية السرية، الاتفاقية قيد المراجعة')}"></div>
   <div class="field"><label>${L('Partner since','شريك منذ')}</label><input class="txt" type="date" id="pf_since" value="${esc(p.since)}"></div>
   <div class="field"><label>${L('Website','الموقع')}</label><input class="txt" id="pf_web" dir="ltr" value="${esc(p.website)}"></div>
   <div class="field"><label>${L('Clients worked on together','العملاء المشتركون')}</label><select class="txt" id="pf_acc" multiple size="4">${acc.map(a=>`<option value="${a.id}" ${(p.accounts||[]).includes(a.id)?'selected':''}>${esc(a.name)}</option>`).join('')}</select></div></div>
   <div class="field"><label>${L('Contacts — one per line: name; role; e-mail; phone','جهات الاتصال — سطر لكل شخص: الاسم؛ الدور؛ البريد؛ الهاتف')}</label><textarea class="txt nofmt" id="pf_contacts" rows="3" dir="auto">${esc((p.contacts||[]).map(c=>[c.name,c.role,c.email,c.phone].join('; ')).join('\n'))}</textarea></div>
   <div class="field"><label>${L('Notes','ملاحظات')}</label><textarea class="txt" id="pf_notes" rows="3">${esc(p.notes)}</textarea></div>
   <div class="savebar"><button class="btn primary" onclick="partnerSave()">💾 ${L('Save','حفظ')}</button></div>`)}
async function partnerSave(){const {p,isNew}=window._pf,before=clone(p);p.name=$('#pf_name').value.trim();if(!p.name)return toast(L('Enter the partner name.','أدخل اسم الشريك.'));
  if(isNew&&Object.values(PARTNERS).some(x=>norm(x.name)===norm(p.name)))return toast(L('A partner with this name already exists.','يوجد شريك بهذا الاسم مسبقاً.'));
  if(!p.code){const raw=($('#pf_code')&&$('#pf_code').value||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');let c=raw||codeSuggest(p.name);
    if(!codeOk(c))return toast(L('Partner code: 2–8 letters or digits, starting with a letter.','رمز الشريك: من 2 إلى 8 أحرف أو أرقام، يبدأ بحرف.'));
    if(codeTaken(c,null,p.id)){if(raw)return toast(L('This code is already used. Try ','هذا الرمز مستخدم. جرّب ')+codeUnique(c,null,p.id));c=codeUnique(c,null,p.id)}p.code=c;if(isNew)p.id='PT-'+c}
  p.type=$('#pf_type').value;p.stage=$('#pf_stage').value;p.status=$('#pf_status').value.trim();p.since=$('#pf_since').value;p.website=$('#pf_web').value.trim();p.notes=$('#pf_notes').value.trim();
  p.accounts=[...$('#pf_acc').selectedOptions].map(o=>o.value);
  p.contacts=$('#pf_contacts').value.split('\n').map(x=>x.split(';').map(y=>y.trim())).filter(x=>x[0]).map(([name,role,email,phone])=>({name,role:role||'',email:email||'',phone:phone||''}));
  p.history=[...(p.history||[]),{at:nowIso(),by:myName(),note:isNew?L('Partner added','إضافة الشريك'):L('Details updated','تحديث البيانات')}];
  try{await savePartner(p);audit('partner',p.id,(isNew?L('Partner added','إضافة شريك'):L('Partner updated','تحديث شريك'))+': '+p.name,isNew?[]:diffs(before,p,['name','type','stage','status','since']),{});closeModal();toast(L('Saved','تم الحفظ'));go('partner',p.id)}
  catch(e){toast(isDenied(e)?L('Only Leadership and account managers can change partners.','تعديل الشركاء متاح للقيادة ومديري الحسابات فقط.'):L('Could not save: ','تعذّر الحفظ: ')+e.message)}}
async function partnerStage(id,st){const p=clone(PARTNERS[id]);const from=p.stage;p.stage=st;if(st==='existing'&&!p.since)p.since=todayStr();
  p.history=[...(p.history||[]),{at:nowIso(),by:myName(),note:st==='existing'?L('Partnership in place','الشراكة قائمة'):L('Moved back to potential','أُعيد إلى محتمل')}];
  try{await savePartner(p);audit('partner',id,L('Partner stage','مرحلة الشريك')+': '+from+' → '+st,[['stage',from,st]],{});render()}catch(e){toast(L('Could not save.','تعذّر الحفظ.'))}}
function dealForm(pid,i){if(!canEditPartners())return;const p=PARTNERS[pid],d=i!=null?clone(p.deals[i]):{id:'',title:'',accountId:'',date:todayStr(),amount:'',currency:'SAR',note:''};window._df={pid,i,d};
  const acc=Object.values(ACC).sort((a,b)=>a.name.localeCompare(b.name));
  modal(`${i!=null?L('Edit closed deal','تعديل صفقة مغلقة'):L('Add closed deal','إضافة صفقة مغلقة')} · ${esc(p.name)}`,`<div class="grid g2" style="gap:10px">
   <div class="field"><label>${L('Deal','الصفقة')} *</label><input class="txt" id="df_title" value="${esc(d.title)}" placeholder="${L('e.g. Qiyas MAPE licences, year 1','مثل: تراخيص قياس MAPE، السنة الأولى')}"></div>
   <div class="field"><label>${L('Client','العميل')}</label><select class="txt" id="df_acc"><option value="">—</option>${acc.map(a=>`<option value="${a.id}" ${d.accountId===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></div>
   <div class="field"><label>${L('Closed on','تاريخ الإغلاق')}</label><input class="txt" type="date" id="df_date" value="${esc(d.date)}"></div>
   <div class="field"><label>${L('Amount','المبلغ')} *</label><div style="display:flex;gap:6px"><input class="txt" type="number" min="0" step="1000" id="df_amt" value="${esc(d.amount)}"><select class="txt" id="df_cur" style="max-width:90px">${['SAR','USD','AED','EUR'].map(c=>`<option ${d.currency===c?'selected':''}>${c}</option>`).join('')}</select></div></div></div>
   <div class="field"><label>${L('Note','ملاحظة')}</label><input class="txt" id="df_note" value="${esc(d.note||'')}"></div>
   <div class="savebar"><button class="btn primary" onclick="dealSave()">💾 ${L('Save','حفظ')}</button>${i!=null?`<button class="btn" onclick="dealSave(true)">🗑 ${L('Remove','إزالة')}</button>`:''}</div>`)}
async function dealSave(del){const {pid,i,d}=window._df,p=clone(PARTNERS[pid]);p.deals=p.deals||[];
  if(del){if(!confirmDel('deal'+pid+i))return;const x=p.deals.splice(i,1)[0];p.history=[...(p.history||[]),{at:nowIso(),by:myName(),note:L('Closed deal removed','إزالة صفقة مغلقة')+': '+(x.id||'')}]}
  else{d.title=$('#df_title').value.trim();d.accountId=$('#df_acc').value;d.date=$('#df_date').value;d.amount=$('#df_amt').value===''?'':+$('#df_amt').value;d.currency=$('#df_cur').value;d.note=$('#df_note').value.trim();
    if(!d.title)return toast(L('Name the deal.','أدخل اسم الصفقة.'));if(d.amount===''||!(d.amount>=0))return toast(L('Enter the amount.','أدخل المبلغ.'));
    if(i==null){d.id=seqNext(pid+'-D',p.deals.map(x=>x.id),2);p.deals.push(d);p.history=[...(p.history||[]),{at:nowIso(),by:myName(),note:L('Closed deal added','إضافة صفقة مغلقة')+': '+d.id}];if(p.stage!=='existing'){p.stage='existing';if(!p.since)p.since=d.date||todayStr()}}else p.deals[i]=d}
  try{await savePartner(p);audit('partner',pid,del?L('Closed deal removed','إزالة صفقة مغلقة'):L('Closed deal saved','حفظ صفقة مغلقة')+': '+d.title,[],{});closeModal();render()}catch(e){toast(L('Could not save.','تعذّر الحفظ.'))}}
/* partner select used on the client account form */
function partnerSelect(id,val){if(!canPartners())return '';const list=Object.values(PARTNERS).sort((a,b)=>a.name.localeCompare(b.name));
  return `<div class="field"><label>${L('Partner','الشريك')} <span class="small muted">${L('if the client is reached through a partner','إن كان الوصول للعميل عبر شريك')}</span></label><select class="txt" id="${id}"><option value="">${L('Direct (no partner)','مباشر (بدون شريك)')}</option>${list.map(p=>`<option value="${p.id}" ${val===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`}
