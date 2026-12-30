/* v5.5.0 Submit an update: anyone on staff (not view-only roles) sends minutes, a note or a voice note for a client or
   lead. Updates wait in the `updates` queue. Twice a day during working hours Claude reads the queue and saves, on each
   update only, the action items, requirements, decisions and risks it found (status "proposed"). Nothing reaches a
   client's records until an account manager, the engagement's PM or Leadership approves items on "Updates to review";
   approving uses the hub's own create functions, so codes and audit entries are written as usual. */
let UPDATES=[];
const canSubmitUpd=()=>['leadership','lead','pm','presales'].includes(role);
const canReviewUpd=()=>['leadership','lead','pm'].includes(role);
/* Lead-targeted updates can hold commercial content: only Leadership, account managers and the sender read them.
   PMs read account updates. Each query matches the Firestore rules (v4.5) so it is never refused. */
const canLeadUpd=()=>['leadership','lead'].includes(role);
const canReviewU=u=>canLeadUpd()||(canReviewUpd()&&u.targetType==='account');
function initUpdates(){if(!(canSubmitUpd()||canReviewUpd()))return;const parts={};
  const merge=()=>{const m={};Object.values(parts).forEach(a=>a.forEach(u=>m[u.id]=u));UPDATES=Object.values(m).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));if(cur.view==='updates')render();else renderTabs()};
  const watch=(k,q)=>q.onSnapshot(s=>{parts[k]=s.docs.map(d=>({id:d.id,...d.data()}));merge()},e=>console.warn('updates',k,e&&e.code));
  const C=DB.collection('updates');
  if(canLeadUpd())watch('all',C);else{watch('mine',C.where('byUid','==',ME.id));if(canReviewUpd())watch('acc',C.where('targetType','==','account'))}}
const UPD_KINDS=[['mom','Minutes of meeting','محضر اجتماع'],['note','Quick note','ملاحظة سريعة'],['voice','Voice note','ملاحظة صوتية']];
const updTargets=()=>{const t=[];if(typeof canLeadsRead==='function'&&canLeadsRead())(LEADS||[]).forEach(l=>t.push({k:'lead:'+l.id,label:l.org||l.id,kind:L('Lead','فرصة')}));
  Object.values(ACC||{}).forEach(a=>{if(!t.some(x=>x.label===a.name))t.push({k:'acc:'+a.id,label:a.name,kind:L('Client account','حساب العميل')})});return t.sort((a,b)=>a.label.localeCompare(b.label))};
function updEngs(k){if(!k)return [];const [ty,id]=k.split(':');if(ty==='lead'){const l=LEADS.find(x=>x.id===id),e=l&&typeof engOfLead==='function'?engOfLead(l):null;return e&&ACC[e.accountId]?accEngs(e.accountId):(e?[e]:[])}return typeof accEngs==='function'?accEngs(id):[]}
function updForm(pre){if(!canSubmitUpd())return toast(L('Your access level cannot submit updates.','لا يسمح مستوى وصولك بإرسال التحديثات.'));
  const ts=updTargets(),k=pre||'';window._updRec=null;
  modal(L('Submit an update','إرسال تحديث'),`<p class="small muted">${L('Paste minutes, write a note or speak. Twice a day the action items, requirements, decisions and risks are picked out for the account manager or PM to approve. Nothing is added to the client until they approve.','الصق المحضر أو اكتب ملاحظة أو تحدّث. مرتين يومياً تُستخرج الإجراءات والمتطلبات والقرارات والمخاطر ليعتمدها مدير الحساب أو مدير المشروع. لا يُضاف شيء للعميل قبل الاعتماد.')}</p>
   <div class="field"><label for="up_t">${L('Client or lead','العميل أو الفرصة')} *</label><select class="txt" id="up_t" onchange="updEngPick()"><option value="">—</option>${ts.map(t=>`<option value="${t.k}" ${t.k===k?'selected':''}>${esc(t.label)} · ${t.kind}</option>`).join('')}</select></div>
   <div class="field" id="up_ew"></div>
   <fieldset class="field upk"><legend>${L('Type of update','نوع التحديث')}</legend>${UPD_KINDS.map(([v,en,ar],i)=>`<label><input type="radio" name="up_k" value="${v}" ${i===0?'checked':''} onchange="updKind()"> ${L(en,ar)}</label>`).join('')}</fieldset>
   <div class="field"><label for="up_d">${L('Date of the meeting or note','تاريخ الاجتماع أو الملاحظة')}</label><input class="txt" type="date" id="up_d" value="${todayStr()}"></div>
   <div class="field"><label for="up_x">${L('Text','النص')} *</label><textarea class="txt nofmt" id="up_x" rows="8" placeholder="${L('Paste the minutes or write the update…','الصق المحضر أو اكتب التحديث…')}"></textarea>
    <div class="upmic"><button type="button" class="btn" id="up_mic" onclick="updMic()" aria-pressed="false">🎙 ${L('Speak','تحدّث')}</button>
     <select class="txt" id="up_lang" aria-label="${L('Speech language','لغة الكلام')}"><option value="ar-SA" ${lang==='ar'?'selected':''}>العربية</option><option value="en-US" ${lang!=='ar'?'selected':''}>English</option></select>
     <span class="small muted" id="up_ms" aria-live="polite"></span></div></div>
   <div class="savebar"><button class="btn primary" onclick="updSave()">${L('Submit update','إرسال التحديث')}</button></div>`);updEngPick()}
function updEngPick(){const w=$('#up_ew');if(!w)return;const es=updEngs($('#up_t').value);
  w.innerHTML=es.length>1?`<label for="up_e">${L('Engagement','الارتباط')}</label><select class="txt" id="up_e">${es.map(e=>`<option value="${e.id}">${esc(engName(e))}</option>`).join('')}</select>`:es.length===1?`<input type="hidden" id="up_e" value="${es[0].id}"><p class="small muted">${L('Engagement','الارتباط')}: ${esc(engName(es[0]))}</p>`:`<input type="hidden" id="up_e" value=""><p class="small muted">${L('No engagement yet: the update goes to the lead.','لا يوجد ارتباط بعد: يذهب التحديث إلى الفرصة.')}</p>`}
function updKind(){const v=(document.querySelector('input[name=up_k]:checked')||{}).value;if(v==='voice'&&!window._updRec)updMic()}
function updMic(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition,b=$('#up_mic'),m=$('#up_ms');
  if(!SR){m.textContent=L('Voice typing is not available in this browser. Use Chrome, Edge or Safari, or type the note.','الإملاء الصوتي غير متاح في هذا المتصفح. استخدم Chrome أو Edge أو Safari، أو اكتب الملاحظة.');return}
  if(window._updRec){window._updRec.stop();return}
  const r=new SR();r.lang=$('#up_lang').value;r.continuous=true;r.interimResults=true;const x=$('#up_x'),base=x.value?x.value.replace(/\s*$/,' '):'';let fin='';
  r.onresult=e=>{let tmp='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=t+' ';else tmp+=t}x.value=base+fin+tmp};
  r.onend=()=>{window._updRec=null;b.setAttribute('aria-pressed','false');b.textContent='🎙 '+L('Speak','تحدّث');m.textContent=fin?L('Voice turned into text. Check it before submitting.','تحوّل الصوت إلى نص. راجعه قبل الإرسال.'):''};
  r.onerror=e=>{m.textContent=e.error==='not-allowed'?L('Allow the microphone to use voice.','اسمح باستخدام الميكروفون.'):L('Voice stopped: ','توقف الصوت: ')+e.error};
  r.start();window._updRec=r;b.setAttribute('aria-pressed','true');b.textContent='■ '+L('Stop','إيقاف');m.textContent=L('Listening…','جارٍ الاستماع…')}
async function updSave(){const k=$('#up_t').value,x=$('#up_x').value.trim(),kind=(document.querySelector('input[name=up_k]:checked')||{}).value||'note';
  if(!k)return toast(L('Choose the client or lead.','اختر العميل أو الفرصة.'));if(x.length<10)return toast(L('Write or speak the update first.','اكتب التحديث أو تحدّث أولاً.'));
  if(window._updRec)window._updRec.stop();const [ty,id]=k.split(':'),t=updTargets().find(z=>z.k===k);
  const doc={targetType:ty==='lead'?'lead':'account',targetId:id,targetName:t?t.label:'',engagementId:($('#up_e')||{}).value||'',kind,date:$('#up_d').value||todayStr(),text:x.slice(0,60000),lang:$('#up_lang').value,status:'queued',byUid:ME.id,byName:myName(),createdAt:nowIso()};
  try{await DB.collection('updates').add(doc);closeModal();toast(L('Update submitted. It will be reviewed with the next run.','أُرسل التحديث. ستتم مراجعته في الدورة القادمة.'))}catch(e){toast(L('Could not submit: ','تعذر الإرسال: ')+(e.code||e.message))}}
const UPD_TYPES={action:['Action','إجراء'],commitment:['Commitment','التزام'],requirement:['Requirement','متطلب'],decision:['Decision','قرار'],risk:['Risk','خطر'],blocker:['Blocker','عائق'],leadnote:['Lead note','ملاحظة على الفرصة']};
function updProp(u){try{return JSON.parse(u.proposal||'{}')}catch(e){return {}}}
function vUpdates(){if(!(canReviewUpd()||canSubmitUpd()))return `<div class="empty">${L('Updates are not part of your access level.','التحديثات ليست ضمن مستوى وصولك.')}</div>`;
  const mine=UPDATES,q=mine.filter(u=>u.status==='queued'),p=mine.filter(u=>u.status==='proposed'),d=mine.filter(u=>['done','rejected'].includes(u.status)).slice(0,20);
  const head=u=>`<div class="uph"><b>${esc(u.targetName||'')}</b> <span class="small muted">· ${L(...(UPD_KINDS.find(x=>x[0]===u.kind)||['', 'Note','ملاحظة']).slice(1))} · ${esc(u.date||'')} · ${esc(u.byName||'')}</span></div>`;
  const qCard=u=>`<div class="card upc">${head(u)}<div class="small" style="white-space:pre-wrap;max-height:120px;overflow:auto">${esc(u.text).slice(0,800)}</div><div class="small muted">${L('Waiting for the next run (twice a day).','بانتظار الدورة القادمة (مرتين يومياً).')}</div></div>`;
  const pCard=u=>{const P=updProp(u),its=P.items||[];return `<div class="card upc">${head(u)}${P.summary?`<p class="small">${esc(P.summary)}</p>`:''}
    ${canReviewU(u)?`<div class="upitems">${its.map((it,i)=>`<label class="upit"><input type="checkbox" data-u="${u.id}" data-i="${i}" checked> <span class="tagx">${L(...(UPD_TYPES[it.type]||['Item','عنصر']))}</span> <span><b>${esc(it.title||'')}</b>${it.ownerName||it.due?`<small> ${esc([it.ownerName,it.due].filter(Boolean).join(' · '))}</small>`:''}${it.description?`<small class="muted"> ${esc(it.description)}</small>`:''}</span></label>`).join('')||`<p class="small muted">${L('Nothing to add was found.','لم يُعثر على ما يُضاف.')}</p>`}</div>
     <details class="small"><summary>${L('Original text','النص الأصلي')}</summary><div style="white-space:pre-wrap">${esc(u.text)}</div></details>
     <div class="savebar"><button class="btn primary" onclick="updApprove('${u.id}')">${L('Add the ticked items','أضف العناصر المحددة')}</button><button class="btn" onclick="updReject('${u.id}')">${L('Reject all','رفض الكل')}</button></div>`:`<p class="small muted">${L('Waiting for approval.','بانتظار الاعتماد.')}</p>`}</div>`};
  return `<div class="page-hd"><div><h1>${L('Updates','التحديثات')}</h1><p class="muted">${L('Submitted minutes, notes and voice notes, and the items picked out of them for approval.','المحاضر والملاحظات والملاحظات الصوتية المرسلة، والعناصر المستخرجة منها للاعتماد.')}</p></div>${canSubmitUpd()?`<button class="btn green" onclick="updForm()">＋ ${L('Submit an update','إرسال تحديث')}</button>`:''}</div>
   ${p.length?`<h2>${L('To review','للمراجعة')} (${p.length})</h2>${p.map(pCard).join('')}`:''}
   <h2>${L('Waiting for the next run','بانتظار الدورة القادمة')} (${q.length})</h2>${q.length?q.map(qCard).join(''):`<div class="card empty">${L('Nothing waiting.','لا يوجد ما ينتظر.')}</div>`}
   ${d.length?`<details><summary>${L('Done','المنجزة')} (${d.length})</summary>${d.map(u=>`<div class="card upc">${head(u)}<div class="small muted">${u.status==='done'?L('Added','أضيفت')+': '+esc((u.results||[]).join(', ')):L('Rejected','مرفوض')}</div></div>`).join('')}</details>`:''}`}
async function regCreate(col,kind,prefix,f){const e=ENG[f.engagementId],t=nowIso();const doc={...f,accountId:e?e.accountId:'',clientName:e?accName(e.accountId)||'':'',code:recCode(kind,e?e.accountId:'',prefix),createdAt:t,createdBy:ME.id,updatedAt:t,history:[{at:t,by:myName(),note:L('From a submitted update','من تحديث مرسل')}]};
  const id=await addReadable(col,doc,kind);audit(col==='risks'?'risk':col==='decisions'?'decision':'requirement',id,L('Created from a submitted update','أُنشئ من تحديث مرسل')+': '+doc.title,[],{engagementId:doc.engagementId,accountId:doc.accountId});return doc.code||id}
async function updApprove(uid){const u=UPDATES.find(x=>x.id===uid);if(!u)return;const P=updProp(u),its=P.items||[],pick=[...document.querySelectorAll(`input[data-u="${uid}"]`)].filter(x=>x.checked).map(x=>its[+x.dataset.i]).filter(Boolean);
  const eid=u.engagementId||(u.targetType==='lead'?((LEADS.find(l=>l.id===u.targetId)&&engOfLead(LEADS.find(l=>l.id===u.targetId)))||{}).id:'')||'';const out=[];
  try{for(const it of pick){const base={title:it.title,description:it.description||'',engagementId:eid,ownerName:it.ownerName||''};
      if(['action','commitment'].includes(it.type)){if(!eid){out.push('—');continue}const id=await actionCreate({...base,due:it.due||'',team:it.team||'presales',priority:it.priority||'medium',commitment:it.type==='commitment',source:'update',origin:'update:'+uid});out.push(id)}
      else if(it.type==='requirement'&&eid)out.push(await regCreate('requirements','Q','REQ',{...base,category:it.category||'functional',status:'open'}));
      else if(it.type==='decision'&&eid)out.push(await regCreate('decisions','D','DEC',{...base,deadline:it.due||'',status:'pending',leadership:!!it.leadership}));
      else if(['risk','blocker'].includes(it.type)&&eid)out.push(await regCreate('risks','R','RSK',{...base,type:it.type==='blocker'?'blocker':'risk',impact:it.impact||'medium',priority:it.priority||'medium',status:'open',identified:u.date||todayStr(),target:it.due||''}));
      else if(it.type==='leadnote'&&u.targetType==='lead'){const l=clone(LEADS.find(x=>x.id===u.targetId));if(l){l.activities=l.activities||[];l.activities.unshift({d:u.date||todayStr(),type:'note',text:it.title+(it.description?' — '+it.description:'')});await saveLead(l);out.push(L('lead note','ملاحظة على الفرصة'))}}}
    await DB.collection('updates').doc(uid).update({status:'done',results:out.map(String),reviewedBy:myName(),reviewedAt:nowIso()});toast(L('Added: ','أضيفت: ')+out.length)}
  catch(e){toast(L('Could not add: ','تعذرت الإضافة: ')+(e.code||e.message))}}
async function updReject(uid){if(!confirm(L('Reject every item from this update?','رفض كل العناصر من هذا التحديث؟')))return;await DB.collection('updates').doc(uid).update({status:'rejected',reviewedBy:myName(),reviewedAt:nowIso()})}
