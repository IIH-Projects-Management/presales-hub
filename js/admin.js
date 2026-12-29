/* ===== v5.1.0 Administration =====
   Settings is an admin-only panel with exactly two tabs: Access levels and Engagement stages.
   Admin = the existing Leadership & admin role (no new role). While Leadership previews another
   role, the panel is hidden, as it would be for that role. Non-admins who open #users or #astages
   by URL are sent to their start page; Firestore rules still refuse admin writes on their own.
   The one-off migration tools are kept, but only inside a closed "Legacy tools" box at the foot of
   the Engagement stages tab, and they still need backup, dry run and an explicit run click. */
const isAdmin=()=>realRole==='leadership'&&role==='leadership';
function adminDenied(){setTimeout(()=>go(landing()),0);return `<div class="card empty">🔒 ${L('This page is for Leadership & admin only.','هذه الصفحة لفريق القيادة والإدارة فقط.')}</div>`}
function adminShell(tab,body){
  const b=(k,lab,sub,ico)=>`<button type="button" role="tab" aria-selected="${tab===k}" class="adm-tab ${tab===k?'on':''}" onclick="go('${k}')"><span class="adm-ico">${ico}</span><span><b>${lab}</b><small>${sub}</small></span></button>`;
  return `<div class="adm-hd"><div><div class="small muted">${L('Portal settings and configurations · admins only','إعدادات المنصة والتهيئة · للمسؤولين فقط')}</div><h1>${L('Administration','الإدارة')}</h1></div></div>
  <div class="adm-tabs" role="tablist" aria-label="${L('Administration','الإدارة')}">${b('users',L('Access levels','مستويات الوصول'),L('Roles, invitations, sign-ups and domains','الأدوار والدعوات والتسجيلات والنطاقات'),'👥')}${b('astages',L('Engagement stages','مراحل الارتباط'),L('Names, colours, order, exit criteria, At-risk days','الأسماء والألوان والترتيب ومعايير الخروج وأيام الخطر'),'🪜')}${b('atimers',L('Stage timers','مؤقتات المراحل'),L('Green, orange and red days per stage','أيام الأخضر والبرتقالي والأحمر لكل مرحلة'),'⏱')}${b('aks',L('Knowledge score','درجة المعرفة'),L('How ready each product\'s content is, and the switch to show it','جاهزية محتوى كل منتج، وزر إظهارها'),'★')}${b('aaudit',L('Audit trail','سجل التدقيق'),L('Who changed what, and when','من غيّر ماذا ومتى'),'🕘')}</div>
  <div class="adm-body">${body}</div>`}
function vAdminUsers(){return isAdmin()?adminShell('users',vUsers()):adminDenied()}
function vAdminAudit(){return isAdmin()?adminShell('aaudit',typeof auditView==='function'?auditView():''):adminDenied()}
function vAdminStages(){return isAdmin()?adminShell('astages',(typeof stageConfigView==='function'?stageConfigView():'')+legacyTools()):adminDenied()}
function legacyTools(){if(typeof migrationPanel!=='function')return '';const p=migrationPanel();if(!p)return '';
  return `<details class="card legacy-tools" style="margin-top:22px"><summary><b>🗄 ${L('Legacy tools: one-off data migration','أدوات قديمة: ترحيل البيانات لمرة واحدة')}</b> <span class="small muted">${L('closed by default','مغلق افتراضياً')}</span></summary>
   <p class="note-warn small" style="margin:10px 0">${L('This migration already ran in November 2026. Do not run it again without separate written approval, a fresh backup and a dry run. Validation and undo of past batches are read-only checks unless you press Undo.','تم تنفيذ هذا الترحيل في نوفمبر 2026. لا تشغّله مرة أخرى دون موافقة كتابية منفصلة ونسخة احتياطية جديدة وتجربة. التحقق من الدفعات السابقة للقراءة فقط ما لم تضغط تراجع.')}</p>${p}</details>`}
