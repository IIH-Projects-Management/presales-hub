/* ============ LEADERSHIP VIEW (Leadership role only) ============
   Live summary of leads, progress and recent updates, plus a ready-to-send update e-mail and a PowerPoint progress deck.
   Everything is calculated in the browser from the leads Leadership can already read; nothing new is stored in the database.
   The narrative fields (key message, decisions needed) are kept only on this device. */
let execPeriod=14;
const EXEC_NOTE_KEY='hub-exec-notes';
function execNotes(){try{return JSON.parse(localStorage.getItem(EXEC_NOTE_KEY)||'{}')}catch(e){return {}}}
function setExecNote(k,v){const n=execNotes();n[k]=v;try{localStorage.setItem(EXEC_NOTE_KEY,JSON.stringify(n))}catch(e){}}
const dAdd=(days)=>{const d=new Date(Date.now()+days*864e5);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fmtDate=s=>{if(!s)return '';const d=new Date(String(s).slice(0,10)+'T12:00:00');return d.toLocaleDateString(lang==='ar'?'ar-SA-u-ca-gregory-nu-latn':'en-GB',{day:'numeric',month:'short',year:'numeric'})};
const isOpen=l=>typeof leadOpen==='function'?leadOpen(l):!['won','lost'].includes(l.stage);
const pName=id=>{const p=PRODUCTS.find(x=>x.id===id);return p?p.name:id};
const ACT_ICON={call:'📞',meeting:'👥',email:'✉',demo:'▶',note:'📝'};

/* ---- one place that computes every number used by the page, the e-mail and the deck ---- */
function execData(){
  const today=todayStr(), since=dAdd(-execPeriod), soon=dAdd(14), staleDate=dAdd(-14);
  const open=LEADS.filter(isOpen).map(l=>typeof withNext==='function'?withNext(l):l), won=LEADS.filter(l=>l.stage==='won'), lost=LEADS.filter(l=>l.stage==='lost');
  const sum=(a,f)=>a.reduce((s,l)=>s+f(l),0);
  const closeDate=l=>(l.outcome&&l.outcome.date)||l.closeDate||String(l.updatedAt||'').slice(0,10);
  const wonP=won.filter(l=>closeDate(l)>=since), lostP=lost.filter(l=>closeDate(l)>=since);
  const newP=LEADS.filter(l=>String(l.createdAt||'').slice(0,10)>=since);
  const decided=won.length+lost.length;
  const stages=STAGES.map(s=>{const a=LEADS.filter(l=>l.stage===s.id);return {id:s.id,name:stageName(s.id),c:s.c,n:a.length,v:sum(a,leadVal)}});
  const products=PRODUCTS.map(p=>{const a=open.filter(l=>(l.products||[]).includes(p.id));return {id:p.id,name:p.name,short:p.short||p.name,c:p.color||'#DA1A5D',n:a.length,v:sum(a,leadVal),won:won.filter(l=>(l.products||[]).includes(p.id)).length}}).filter(x=>x.n||x.won);
  const oKey=l=>ownerCanon(l)||L('Unassigned','غير مسند');const owners=[...new Set(open.map(oKey))].map(o=>{const a=open.filter(l=>oKey(l)===o);return {o,n:a.length,v:sum(a,leadVal),noVal:a.filter(l=>!leadHasVal(l)).length,anyVal:a.some(leadHasVal),late:a.filter(l=>l.nextDate&&l.nextDate<today).length,leads:a.slice().sort((x,y)=>leadVal(y)-leadVal(x)||String(x.org).localeCompare(String(y.org)))}}).sort((a,b)=>b.v-a.v||b.n-a.n);
  const top=open.slice().sort((a,b)=>leadVal(b)*leadProb(b)-leadVal(a)*leadProb(a)||leadVal(b)-leadVal(a)).slice(0,6);
  const updates=[];LEADS.forEach(l=>{const e=typeof ENG!=='undefined'&&ENG[l.id];if(e)(e.activities||[]).forEach(a=>{if(a.status!=='planned'&&a.d&&a.d>=since)updates.push({d:a.d,org:l.org,id:l.id,type:OLD_ACT[a.type]?a.type:'note',text:a.title+(a.summary&&a.summary!==a.title?' — '+a.summary.slice(0,140):'')})});else (l.activities||[]).forEach(a=>{if(a.d&&a.d>=since)updates.push({d:a.d,org:l.org,id:l.id,type:a.type,text:a.text})})});
  updates.sort((a,b)=>b.d.localeCompare(a.d));
  const overdue=open.filter(l=>l.nextDate&&l.nextDate<today).sort((a,b)=>a.nextDate.localeCompare(b.nextDate));
  const noNext=open.filter(l=>!l.nextStep&&!l.nextDate);
  const stale=open.filter(l=>String(l.updatedAt||l.createdAt||'').slice(0,10)<staleDate);
  const upcoming=open.filter(l=>l.nextDate&&l.nextDate>=today&&l.nextDate<=soon).sort((a,b)=>a.nextDate.localeCompare(b.nextDate));
  const closing=open.filter(l=>l.closeDate&&l.closeDate>=today&&l.closeDate<=dAdd(60)).sort((a,b)=>a.closeDate.localeCompare(b.closeDate));
  return {today,since,open,won,lost,wonP,lostP,newP,stages,products,owners,top,updates,overdue,noNext,stale,upcoming,closing,
    pipe:sum(open,leadVal),noVal:open.filter(l=>!leadHasVal(l)).length,wtd:sum(open,l=>leadVal(l)*leadProb(l)/100),wonV:sum(won,leadVal),wonPV:sum(wonP,leadVal),
    winRate:decided?Math.round(won.length/decided*100):null,total:LEADS.length};
}
const periodLabel=()=>L(`last ${execPeriod} days`,`آخر ${execPeriod} يوماً`);

/* ---- the page ---- */
function vExec(){
  if(!canExec())return `<div class="card" style="text-align:center;padding:40px"><div style="font-size:34px">🔒</div><h2>${L('Leadership only','للقيادة فقط')}</h2></div>`;
  if(dbState!=='live')return dbBanner();
  const D=execData(),N=execNotes();
  const kpi=(t,v,s,c)=>`<div class="card kpi-c" style="${c?`border-top:4px solid ${c}`:''}"><span class="muted small">${t}</span><b>${v}</b><span class="small muted">${s}</span></div>`;
  const maxN=Math.max(1,...D.stages.map(s=>s.n)), maxP=Math.max(1,...D.products.map(p=>p.n));
  const leadLink=l=>`<a class="lk" href="javascript:go('lead','${l.id}')">${esc(l.org||L('(no name)','(بدون اسم)'))}</a>`;
  const list=(arr,f,empty)=>arr.length?arr.map(f).join(''):`<div class="small muted">${empty}</div>`;
  /* v5.2.0: elegant overview for Leadership and C-suite — a plain-language headline, four explained KPI cards and a
     delivery snapshot. Every figure is calculated from the stored leads and engagements, as before. */
  const ico=d=>`<span class="xk-ico" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></span>`;
  const xk=(icon,t,v,expl,sub,c,js)=>`<button type="button" class="card xk" style="--c:${c}" onclick="${js}">${ico(icon)}<span class="xk-t">${t}</span><b class="xk-v">${v}</b><span class="xk-e">${expl}</span>${sub?`<span class="xk-s">${sub}</span>`:''}</button>`;
  const hr=new Date().getHours(),hi=hr<12?L('Good morning','صباح الخير'):hr<17?L('Good afternoon','مساء الخير'):L('Good evening','مساء الخير');
  const story=!D.total?L('No leads yet. Figures fill in automatically as the team adds leads.','لا توجد فرص بعد. تمتلئ الأرقام تلقائياً عند إضافة الفريق للفرص.')
    :L(`${D.open.length} open lead${D.open.length===1?'':'s'} worth ${pipeV(D,D.pipe)}. Based on each lead's chance of winning, we expect about ${pipeV(D,D.wtd)}. In the ${periodLabel()}: ${D.newP.length} new, ${D.wonP.length} won, ${D.lostP.length} lost.`,
       `${D.open.length} فرصة مفتوحة بقيمة ${pipeV(D,D.pipe)}. وبحسب احتمالية فوز كل فرصة نتوقع نحو ${pipeV(D,D.wtd)}. خلال ${periodLabel()}: ${D.newP.length} جديدة و${D.wonP.length} فوز و${D.lostP.length} خسارة.`);
  const es=typeof ENG!=='undefined'?Object.values(ENG):[],hc={ontrack:0,atrisk:0,blocked:0,hold:0};
  const act=es.filter(e=>(e.outcome||'active')==='active'||e.outcome==='onhold');
  act.forEach(e=>{try{const h=engHealth(e).s;if(h in hc)hc[h]++}catch(x){}});
  const dstg=typeof stages==='function'?stages().map(st=>({...st,n:act.filter(e=>curStage(e)===st.id).length})):[];
  const delivery=act.length?`<div class="card xd"><div class="xd-hd"><div><h3 class="h3s" style="margin:0">${L('Delivery at a glance','التنفيذ في لمحة')}</h3><span class="small muted">${act.length} ${L('active client engagements, by stage and health','ارتباط عميل نشط حسب المرحلة والسلامة')}</span></div>
     <div class="xd-health">${[['ontrack',L('On track','على المسار'),'#1E8E5A'],['atrisk',L('At risk','معرّض للخطر'),'#C77700'],['blocked',L('Blocked','متوقف'),'#C0392B'],['hold',L('On hold','معلّق'),'#6E6A7C']].map(([k,t,c])=>`<button type="button" class="xd-chip" style="--c:${c}" onclick="go('eng','dash')"><b>${hc[k]}</b>${t}</button>`).join('')}</div></div>
     <div class="xd-bar" role="img" aria-label="${L('Engagements by stage','الارتباطات حسب المرحلة')}">${dstg.filter(x=>x.n).map(x=>`<span style="flex:${x.n};background:${x.c||'#DA1A5D'}" title="${esc(L(x.en,x.ar))}: ${x.n}"></span>`).join('')}</div>
     <div class="xd-leg">${dstg.map(x=>`<span><i style="background:${x.c||'#DA1A5D'}"></i>${esc(L(x.en,x.ar))} <b>${x.n}</b></span>`).join('')}</div></div>`:'';
  return `<section class="xh" onmousemove="xhMove(event,this)">${XH_ART}<img class="xh-wm" src="assets/iih-white.png" alt="" aria-hidden="true"><div class="xh-txt"><span class="xh-ai"><i></i>${L('AI-powered Presales Hub','منصة ما قبل البيع المدعومة بالذكاء الاصطناعي')}</span><br><span class="xh-tag">★ ${L('Leadership summary','ملخص القيادة')}${role==='csuite'?' · '+L('view only','للعرض فقط'):''}</span>
     <h1>${hi}${L(', ','، ')}${esc((ME.name||'').split(' ')[0]||'')}</h1><p class="xh-story">${story}</p>${D.noVal?`<p class="xh-warn">⚠ ${noValNote(D)}</p>`:''}<span class="xh-asof">${L('Calculated from live records','محسوب من السجلات الحية')} · ${L('As of','حتى تاريخ')} ${fmtDate(D.today)}</span></div>
    <div class="xh-ctl"><label class="sr-only" for="xPer">${L('Period','الفترة')}</label><select id="xPer" class="txt" onchange="execPeriod=+this.value;render()">${[7,14,30,90].map(n=>`<option value="${n}" ${n===execPeriod?'selected':''}>${L(`Last ${n} days`,`آخر ${n} يوماً`)}</option>`).join('')}</select>
     <button class="btn xh-b" onclick="execEmail()">✉ ${L('Update e-mail','بريد التحديث')}</button><button class="btn xh-b xh-p" onclick="execDeck()">⬇ ${L('Progress deck','عرض التقدم')}</button></div></section>
  <div class="grid g4 xks">
   ${xk('M3 3h18v4H3zM5 7v13h14V7M9 12h6',L('Open leads','الفرص المفتوحة'),D.open.length,L('Opportunities still being worked','فرص ما زال العمل عليها جارياً'),`+${D.newP.length} ${L('new','جديدة')} · ${periodLabel()}`,'#DA1A5D',"go('leads')")}
   ${xk('M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',L('Open pipeline','قيمة الفرص المفتوحة'),pipeV(D,D.pipe),L('Total value of open leads','إجمالي قيمة الفرص المفتوحة'),`${L('Expected','المتوقع')}: ${pipeV(D,D.wtd)}`,'#8A2A6B',"go('leads')")}
   ${xk('M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',L('Won','تم الفوز'),sar(D.wonV),L('Value of deals won to date','قيمة الصفقات المكسوبة حتى الآن'),`${D.won.length} ${L('deals','صفقة')} · ${D.wonP.length} ${L('in period','خلال الفترة')}`,'#1E8E5A',"go('leads')")}
   ${xk('M12 2a10 10 0 1 0 10 10H12zM15 2.5A10 10 0 0 1 21.5 9H15z',L('Win rate','نسبة الفوز'),D.winRate==null?'—':D.winRate+'%',L('Won out of all decided deals','الفوز من كل الصفقات المحسومة'),`${D.won.length} ${L('won','فوز')} / ${D.lost.length} ${L('lost','خسارة')}`,'#C9A24B',"go('leads')")}</div>
  ${delivery}
  ${(()=>{const od=(typeof ACTIONS!=='undefined'?ACTIONS:[]).filter(a=>typeof isOverdue==='function'&&isOverdue(a)).length,blk=(typeof RISKS!=='undefined'?RISKS:[]).filter(r=>r.type==='blocker'&&!['closed','resolved'].includes(r.status)).length;
    const t=(n,lab,id,warn)=>`<button type="button" class="xp ${n&&warn?'warn':''}" onclick="exoOpen('${id}')"><b>${n}</b><span>${lab}</span></button>`;
    return `<section class="xpri" aria-label="${L('Priorities','الأولويات')}"><h3 class="h3s">${L('Priorities today','أولويات اليوم')}</h3><div class="xp-row">
     ${t(D.overdue.length,L('Overdue lead follow-ups','متابعات فرص متأخرة'),'att',1)}${t(od,L('Overdue client actions','إجراءات عملاء متأخرة'),'att',1)}${t(blk,L('Open blockers','عوائق مفتوحة'),'att',1)}${t(D.stale.length,L('Leads with no update 14+ days','فرص دون تحديث 14+ يوماً'),'att',1)}${t(D.upcoming.length,L('Next steps in 14 days','خطوات خلال 14 يوماً'),'soon',0)}</div></section>`})()}
  <div class="card xtop"><div class="xtop-h"><h3 class="h3s" style="margin:0">${L('Top opportunities','أهم الفرص')}</h3><span class="small muted">${L('by weighted value','حسب القيمة المرجحة')}</span></div>
   ${D.top.length?D.top.slice(0,5).map((l,i)=>`<button type="button" class="xo" onclick="go('lead','${l.id}')"><span class="xo-n">${i+1}</span><span class="xo-c"><b>${esc(l.org||'')}</b><small>${esc(stageName(l.stage))}${l.nextStep?' · '+esc(l.nextStep):''}</small></span><span class="xo-v">${leadVal(l)?sar(leadVal(l)):'—'}<small>${leadVal(l)?leadProb(l)+'%':''}</small></span></button>`).join(''):`<div class="small muted">${L('No open leads.','لا توجد فرص مفتوحة.')}</div>`}</div>
  <div class="xx-list">
  ${exo('att','⚠ '+L('Needs attention','يحتاج إلى اهتمام'),`${D.overdue.length} ${L('overdue','متأخرة')} · ${D.stale.length} ${L('stale','دون تحديث')} · ${D.noNext.length} ${L('without next step','دون خطوة تالية')}`,`
    ${[[L('Overdue follow-ups','متابعات متأخرة'),D.overdue,l=>`${leadLink(l)} <span class="late small">${esc(l.nextDate)}</span> <span class="small muted">${esc(l.nextStep||'')} · ${esc(l.owner||'')}</span>`],
       [L('No update for 14+ days','دون تحديث لأكثر من 14 يوماً'),D.stale,l=>`${leadLink(l)} <span class="small muted">${esc(String(l.updatedAt||'').slice(0,10))} · ${esc(l.owner||'')}</span>`],
       [L('No next step set','لا توجد خطوة تالية'),D.noNext,l=>`${leadLink(l)} <span class="small muted">${esc(l.owner||'')}</span>`]]
      .map(([t,a,f])=>`<div style="margin-bottom:10px"><b class="small">${t} (${a.length})</b>${a.length?`<div class="small" style="margin-top:4px;line-height:1.9">${a.slice(0,8).map(f).join('<br>')}${a.length>8?`<br><span class="muted">+${a.length-8}</span>`:''}</div>`:`<div class="small muted">✓ ${L('None','لا يوجد')}</div>`}</div>`).join('')}`)}
  ${exo('top','🏆 '+L('All open opportunities','كل الفرص المفتوحة'),`${D.top.length} ${L('listed by weighted value','حسب القيمة المرجحة')}`,`<div style="overflow:auto">
   ${D.top.length?`<table class="leads"><thead><tr><th>${L('Client','العميل')}</th><th>${L('Stage','المرحلة')}</th><th>${L('Products','المنتجات')}</th><th>${L('Value','القيمة')}</th><th>${L('Next step','الخطوة التالية')}</th><th>${L('Owner','المسؤول')}</th></tr></thead><tbody>${D.top.map(l=>`<tr onclick="go('lead','${l.id}')"><td><b class="lk">${esc(l.org||'')}</b></td><td><span class="spill" style="--c:${stg(l.stage).c}">${stageName(l.stage)}</span></td><td class="small">${(l.products||[]).map(pName).map(esc).join(', ')||'—'}</td><td>${leadVal(l)?`<b>${sar(leadVal(l))}</b> <span class="small muted">${leadProb(l)}%</span>`:'—'}</td><td class="small">${esc(l.nextStep||'—')}${l.nextDate?` <span class="${l.nextDate<D.today?'late':'muted'}">· ${esc(l.nextDate)}</span>`:''}</td><td class="small">${esc(l.owner||'—')}</td></tr>`).join('')}</tbody></table>`:`<div class="small muted" style="padding:0 16px 16px">${L('No open leads.','لا توجد فرص مفتوحة.')}</div>`}</div>`)}
  ${exo('pipe','📊 '+L('Pipeline by stage and demand by product','الفرص حسب المرحلة والطلب حسب المنتج'),`${D.open.length} ${L('open leads','فرصة مفتوحة')}${D.products[0]?' · '+L('most requested','الأكثر طلباً')+': '+esc(D.products[0].name):''}`,`<div class="grid g2"><div><h4 class="xx-h4">${L('Pipeline by stage','الفرص حسب المرحلة')}</h4>${D.stages.map(s=>`<div class="ob"><span style="min-width:150px">${esc(s.name)}</span><i style="width:${Math.round(s.n/maxN*200)}px;background:${s.c};min-width:${s.n?4:0}px"></i><b>${s.n}</b><span class="small muted" style="margin-inline-start:auto">${s.v?sar(s.v):''}</span></div>`).join('')}</div><div><h4 class="xx-h4">${L('Demand by product (open leads)','الطلب حسب المنتج (الفرص المفتوحة)')}</h4>${list(D.products,p=>`<div class="ob"><span style="min-width:150px">${esc(p.name)}</span><i style="width:${Math.round(p.n/maxP*200)}px;background:${p.c};min-width:${p.n?4:0}px"></i><b>${p.n}</b><span class="small muted" style="margin-inline-start:auto">${p.v?sar(p.v):''}${p.won?` · 🏆 ${p.won}`:''}</span></div>`,L('No products linked to leads yet.','لا توجد منتجات مرتبطة بالفرص بعد.'))}</div></div>`)}
  ${exo('moved','🔄 '+L('What moved','ما الذي تحرك')+' · '+periodLabel(),`${D.newP.length} ${L('new','جديدة')} · ${D.wonP.length} ${L('won','فوز')} · ${D.lostP.length} ${L('lost','خسارة')} · ${D.updates.length} ${L('updates','تحديثات')}`,`
    <div class="small" style="margin-bottom:8px">${[[L('New leads','فرص جديدة'),D.newP],[L('Won','فوز'),D.wonP],[L('Lost','خسارة'),D.lostP]].map(([t,a])=>`<b>${t}: ${a.length}</b>${a.length?' — '+a.map(leadLink).join(', '):''}`).join('<br>')}</div>
    <div class="exec-feed">${list(D.updates.slice(0,15),u=>`<div class="fu-row" onclick="go('lead','${u.id}')"><span class="small muted" style="min-width:82px">${esc(u.d)}</span><span>${ACT_ICON[u.type]||'•'}</span><b>${esc(u.org||'')}</b><span class="muted small">— ${esc(u.text||'')}</span></div>`,L('No updates logged in this period.','لا توجد تحديثات مسجلة خلال هذه الفترة.'))}</div>`)}
  ${exo('soon','📅 '+L('Coming up (next 14 days)','القادم (خلال 14 يوماً)'),`${D.upcoming.length} ${L('scheduled','مجدولة')}`,`${list(D.upcoming.slice(0,10),l=>`<div class="fu-row" onclick="go('lead','${l.id}')"><span class="small muted" style="min-width:82px">${esc(l.nextDate)}</span><b>${esc(l.org||'')}</b><span class="muted small">— ${esc(l.nextStep||'')}</span><span style="flex:1"></span><span class="small muted">${esc(l.owner||'')}</span></div>`,L('Nothing scheduled.','لا يوجد شيء مجدول.'))}`)}
  ${exo('own','👤 '+L('By owner','حسب المسؤول'),`${D.owners.length} ${L('owners','مسؤولين')}`,`${D.owners.length?`<table class="users"><tr><th>${L('Owner','المسؤول')}</th><th>${L('Open','مفتوحة')}</th><th>${L('Pipeline','القيمة')}</th><th>${L('Overdue','متأخرة')}</th></tr>${D.owners.map((o,k)=>{const x=OWNX.has(o.o);return `<tr class="own-row" style="cursor:pointer" onclick="ownToggle(${esc(JSON.stringify(o.o))})" title="${L('Show the leads','عرض الفرص')}"><td><span class="muted">${x?'▾':'▸'}</span> <b class="lk">${esc(o.o)}</b></td><td>${o.n}</td><td>${o.anyVal?sar(o.v):L('Not set','غير محددة')}${o.anyVal&&o.noVal?` <span class="small late">+${o.noVal} ${L('not set','غير محددة')}</span>`:''}</td><td class="${o.late?'late':''}">${o.late}</td></tr>${x?`<tr><td colspan="4" style="background:var(--soft);padding:8px 14px">${o.leads.map(l=>`<div class="fu-row" onclick="go('lead','${l.id}')"><b>${esc(l.org||L('(no name)','(بدون اسم)'))}</b><span class="small muted">${esc(stageName(l.stage))} · ${leadHasVal(l)?sar(leadVal(l)):L('Not set','غير محددة')}</span><span style="flex:1"></span><span class="small ${l.nextDate&&l.nextDate<D.today?'late':'muted'}">${l.nextDate&&l.nextDate<D.today?'⚠ ':''}${esc(l.nextStep||'—')}${l.nextDate?' · '+esc(l.nextDate):''}</span></div>`).join('')}</td></tr>`:''}`}).join('')}</table>`:`<div class="small muted">—</div>`}`)}
  ${typeof canPartners==='function'&&canPartners()&&typeof PARTNERS!=='undefined'?(()=>{const ps=Object.values(PARTNERS),c=k=>ps.filter(p=>pColumn(p)===k).length;return exo('part','🤝 '+L('Partners','الشركاء'),`${c('potential')} ${L('potential','محتمل')} · ${c('existing')} ${L('existing','حالي')} · ${c('spend')} ${L('with spend','لديهم إنفاق')}`,ps.length?ps.sort((a,b)=>pSpend(b)-pSpend(a)).map(p=>`<div class="fu-row" onclick="go('partner','${p.id}')"><b>${esc(p.name)}</b><span class="small muted">${esc(P_STAGES.find(s=>s[0]===pColumn(p))[1])}</span><span style="flex:1"></span>${(p.deals||[]).length?`<b>${pMoney(pSpend(p),(p.deals[0]||{}).currency)}</b>`:''}</div>`).join(''):`<div class="small muted">—</div>`)})():''}
  ${role==='csuite'?'':exo('msg','✍ '+L('Your message for the e-mail and deck','رسالتك للبريد والعرض'),N.msg||N.ask?L('Message written','تمت كتابة الرسالة'):L('Optional','اختياري'),`<p class="small muted" style="margin-top:0">${L('Optional. Saved on this device only, and added to the update e-mail and the deck.','اختياري. يُحفظ على هذا الجهاز فقط، ويُضاف إلى بريد التحديث والعرض.')}</p>
   <div class="grid g2"><div class="field"><label>${L('Key message / highlights','الرسالة الرئيسية / أبرز النقاط')}</label><textarea class="txt" rows="4" oninput="setExecNote('msg',this.value)" placeholder="${L('e.g. Two demos completed this week; Ministry of Culture moved to proposal.','مثال: أنجزنا عرضين توضيحيين هذا الأسبوع؛ وانتقلت وزارة الثقافة إلى مرحلة العرض.')}">${esc(N.msg||'')}</textarea></div>
   <div class="field"><label>${L('Decisions or support needed from leadership','القرارات أو الدعم المطلوب من القيادة')}</label><textarea class="txt" rows="4" oninput="setExecNote('ask',this.value)" placeholder="${L('One per line','بند في كل سطر')}">${esc(N.ask||'')}</textarea></div></div>`)}
  </div>`;
}

/* ---- update e-mail ---- */
function execEmailParts(){
  const D=execData(),N=execNotes(),rtl=lang==='ar',al=rtl?'right':'left',hub=location.origin+location.pathname;
  const subject=L(`Presales progress update — ${fmtDate(D.today)}`,`تحديث تقدم ما قبل البيع — ${fmtDate(D.today)}`);
  const asks=(N.ask||'').split('\n').map(s=>s.trim()).filter(Boolean);
  const S='font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1B2550;';
  const h=t=>`<h3 style="${S}font-size:15px;color:#DA1A5D;margin:18px 0 6px">${t}</h3>`;
  const ul=a=>a.length?`<ul style="${S}margin:0;padding-${rtl?'right':'left'}:20px">${a.map(x=>`<li style="margin:3px 0">${x}</li>`).join('')}</ul>`:`<p style="${S}color:#6B6680;margin:0">${L('None','لا يوجد')}</p>`;
  const kp=[[L('Open leads','الفرص المفتوحة'),D.open.length],[L('Open pipeline','قيمة الفرص المفتوحة'),pipeV(D,D.pipe)+(D.noVal?` (${noValNote(D)})`:'')],[L('Weighted forecast','التوقع المرجّح'),pipeV(D,D.wtd)],[L('Won to date','الفوز حتى الآن'),`${sar(D.wonV)} (${D.won.length})`],[L('Win rate','نسبة الفوز'),D.winRate==null?'—':D.winRate+'%']];
  const leadLine=l=>`<b>${esc(l.org||'')}</b> — ${esc(stageName(l.stage))}${leadVal(l)?`, ${sar(leadVal(l))}`:''}${l.nextStep?` · ${L('Next','التالي')}: ${esc(l.nextStep)}${l.nextDate?` (${esc(l.nextDate)})`:''}`:''}`;
  const moved=[...D.newP.map(l=>`🆕 ${L('New lead','فرصة جديدة')}: <b>${esc(l.org||'')}</b>${(l.products||[]).length?' ('+(l.products||[]).map(pName).map(esc).join(', ')+')':''}`),
    ...D.wonP.map(l=>`🏆 ${L('Won','فوز')}: <b>${esc(l.org||'')}</b>${leadVal(l)?' — '+sar(leadVal(l)):''}`),
    ...D.lostP.map(l=>`✕ ${L('Lost','خسارة')}: <b>${esc(l.org||'')}</b>${l.outcome&&l.outcome.competitor?' — '+L('to','أمام')+' '+esc(l.outcome.competitor):''}`)];
  const attn=[...D.overdue.map(l=>`${L('Overdue follow-up','متابعة متأخرة')}: <b>${esc(l.org||'')}</b> (${esc(l.nextDate)}, ${esc(l.owner||L('unassigned','غير مسند'))})`),
    ...D.stale.filter(l=>!D.overdue.includes(l)).map(l=>`${L('No update for 14+ days','دون تحديث لأكثر من 14 يوماً')}: <b>${esc(l.org||'')}</b>`)].slice(0,8);
  const html=`<div dir="${rtl?'rtl':'ltr'}" style="${S}text-align:${al};max-width:680px">
<p style="${S}">${L('Dear all,','السادة الكرام،')}</p>
<p style="${S}">${L(`Here is the presales progress as of ${fmtDate(D.today)}, covering the ${periodLabel()}.`,`فيما يلي تقدم أعمال ما قبل البيع حتى ${fmtDate(D.today)}، ويغطي ${periodLabel()}.`)}</p>
${N.msg?`<div style="${S}background:#FCEEF3;border-${rtl?'right':'left'}:4px solid #DA1A5D;padding:10px 12px">${fmtTxt(N.msg)}</div>`:''}
${h(L('Headline numbers','الأرقام الرئيسية'))}
<table cellpadding="8" cellspacing="0" style="border-collapse:collapse;${S}"><tr>${kp.map(([t,v])=>`<td style="border:1px solid #DFE1EE;text-align:center;min-width:100px"><div style="font-size:12px;color:#6B6680">${t}</div><div style="font-size:18px;font-weight:700;color:#DA1A5D">${v}</div></td>`).join('')}</tr></table>
${h(L('Pipeline by stage','الفرص حسب المرحلة'))}
<p style="${S}margin:0">${D.stages.filter(s=>s.n).map(s=>`${esc(s.name)}: <b>${s.n}</b>`).join(' · ')||L('No leads yet.','لا توجد فرص بعد.')}</p>
${D.products.length?`${h(L('Demand by product','الطلب حسب المنتج'))}<p style="${S}margin:0">${D.products.map(p=>`${esc(p.name)}: <b>${p.n}</b>`).join(' · ')}</p>`:''}
${h(L('What moved','ما الذي تحرك')+' · '+periodLabel())}${ul(moved)}
${h(L('Top opportunities','أهم الفرص'))}${ul(D.top.slice(0,5).map(leadLine))}
${h(L('Needs attention','يحتاج إلى اهتمام'))}${ul(attn)}
${asks.length?`${h(L('Decisions / support needed','القرارات / الدعم المطلوب'))}${ul(asks.map(x=>inlTxt(stripBullet(x).replace(/^\s*#{2,3}\s+/,''))))}`:''}
${h(L('Coming up (next 14 days)','القادم (خلال 14 يوماً)'))}${ul(D.upcoming.slice(0,6).map(l=>`${esc(l.nextDate)} — <b>${esc(l.org||'')}</b>: ${esc(l.nextStep||'')}`))}
<p style="${S}margin-top:18px">${L('Full details are in the Presales Hub','التفاصيل الكاملة في مركز ما قبل البيع')}: <a href="${hub}#exec">${hub}#exec</a></p>
<p style="${S}">${L('Best regards,','مع خالص التحية،')}<br>${esc(ME.name||ME.email)}</p></div>`;
  const tmp=document.createElement('div');tmp.innerHTML=html.replace(/<li[^>]*>/g,'<li>• ').replace(/<\/(p|h3|li|tr|ul)>/g,'$&\n').replace(/<td/g,' | <td');
  const text=tmp.innerText.replace(/\n{3,}/g,'\n\n').trim();
  return {subject,html,text};
}
let EXEC_TO=[];
async function execEmail(){
  try{const q=await DB.collection('users').where('role','==','leadership').get();EXEC_TO=q.docs.map(d=>d.data().email).filter(e=>e&&e!==ME.email)}catch(e){EXEC_TO=[]}
  const E=execEmailParts();
  $('#mt').textContent=L('Leadership update e-mail','بريد التحديث للقيادة');
  $('#mb').innerHTML=`<div class="field"><label>${L('To','إلى')}</label><input class="txt" id="exTo" dir="ltr" value="${esc(EXEC_TO.join('; '))}" placeholder="${L('Leadership e-mails, separated by ;','بريد القيادة، مفصول بـ ;')}"></div>
   <div class="field"><label>${L('Subject','الموضوع')}</label><input class="txt" id="exSub" value="${esc(E.subject)}"></div>
   <div class="field"><label>${L('Preview','معاينة')}</label><div style="border:1px solid #DFE1EE;border-radius:10px;padding:14px;max-height:46vh;overflow:auto;background:#fff">${E.html}</div></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
    <button class="btn" onclick="execCopy()">⎘ ${L('Copy (formatted)','نسخ (منسق)')}</button>
    <button class="btn" onclick="execMailto()">✉ ${L('Open in mail app','فتح في تطبيق البريد')}</button>
    <button class="btn primary" onclick="execEml()">⬇ ${L('Download as Outlook draft (.eml)','تنزيل كمسودة Outlook (.eml)')}</button></div>
   <p class="small muted" style="margin-bottom:0">${L('Best result: download the .eml and open it — Outlook opens it as a ready draft with the formatting. "Copy" lets you paste the formatted text into any e-mail.','أفضل نتيجة: نزّل ملف .eml وافتحه — يفتحه Outlook كمسودة جاهزة بالتنسيق. "نسخ" يتيح لصق النص المنسق في أي بريد.')}</p>`;
  $('#modal').classList.add('show');
}
async function execCopy(){const E=execEmailParts();
  try{await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([E.html],{type:'text/html'}),'text/plain':new Blob([E.text],{type:'text/plain'})})]);toast(L('Copied — paste into your e-mail','تم النسخ — الصقه في بريدك'))}
  catch(e){copyText(E.text,L('Copied as plain text','تم النسخ كنص عادي'))}}
function execMailto(){const E=execEmailParts();const to=$('#exTo').value.replace(/\s*;\s*/g,',');let body=E.text;if(body.length>1800)body=body.slice(0,1800)+'\n…\n'+location.origin+location.pathname+'#exec';
  location.href=`mailto:${encodeURIComponent(to).replace(/%2C/g,',').replace(/%40/g,'@')}?subject=${encodeURIComponent($('#exSub').value)}&body=${encodeURIComponent(body)}`}
function execEml(){const E=execEmailParts();const b64=s=>btoa(unescape(encodeURIComponent(s)));const sub=$('#exSub').value;
  const to=$('#exTo').value.split(/[;,]/).map(s=>s.trim()).filter(Boolean).join(', ');
  const eml=[`To: ${to}`,`Subject: =?UTF-8?B?${b64(sub)}?=`,'X-Unsent: 1','MIME-Version: 1.0','Content-Type: text/html; charset=UTF-8','Content-Transfer-Encoding: base64','',
    b64(`<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${E.html}</body></html>`).replace(/(.{76})/g,'$1\r\n')].join('\r\n');
  saveBlob(`Presales_update_${todayStr()}.eml`,new Blob([eml],{type:'message/rfc822'}));toast(L('Downloaded — open it to send from Outlook','تم التنزيل — افتحه للإرسال من Outlook'))}

/* ---- PowerPoint progress deck (pptxgenjs, loaded only when needed) — styled after iih.ai ---- */
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>bad(new Error('load '+src));document.head.appendChild(s)})}
async function imgData(u){const b=await (await fetch(u)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}
/* gradients are painted on a canvas because PowerPoint shapes from pptxgenjs only take flat colours.
   v5.3.3: IIH brand guide (IIH_Branding_Sept2024) — magenta #DA1A5D, navy #223266, gradient magenta → navy, Poppins */
function cvs(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c.toDataURL('image/png')}
const gradStrip=(w=1200,h=24,rtl)=>cvs(w,h,(g,W,H)=>{const x=g.createLinearGradient(rtl?W:0,0,rtl?0:W,0);x.addColorStop(0,'#DA1A5D');x.addColorStop(1,'#223266');g.fillStyle=x;g.fillRect(0,0,W,H)});
const glowBg=()=>cvs(1600,900,(g,W,H)=>{const base=g.createLinearGradient(0,0,W,H);base.addColorStop(0,'#141B3D');base.addColorStop(.55,'#223266');base.addColorStop(1,'#3A2460');g.fillStyle=base;g.fillRect(0,0,W,H);
  [[W*.9,H*.12,W*.45,'rgba(218,26,93,0.55)'],[W*.08,H*1.05,W*.5,'rgba(34,50,102,0.9)'],[W*.62,H*.7,W*.3,'rgba(138,42,107,0.35)']].forEach(([x,y,r,c])=>{const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,c);rg.addColorStop(1,'rgba(20,27,61,0)');g.fillStyle=rg;g.fillRect(0,0,W,H)});
  /* the logo's dots, large and faint */
  [[W*.80,H*.30,110,.07],[W*.93,H*.52,60,.10],[W*.72,H*.62,38,.12],[W*.88,H*.80,150,.05],[W*.66,H*.18,24,.16]].forEach(([x,y,r,a])=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=`rgba(255,255,255,${a})`;g.fill()});
  g.beginPath();g.arc(W*.95,H*.30,30,0,Math.PI*2);g.fillStyle='rgba(218,26,93,0.55)';g.fill()});
async function execDeck(){
  toast(L('Building the deck…','جارٍ إعداد العرض…'));
  try{if(!window.PptxGenJS)await loadScript('js/vendor/pptxgen.bundle.js');
    const D=execData(),N=execNotes(),rtl=lang==='ar',F=rtl?'Arial':'Poppins',FB=rtl?'Arial':'Poppins SemiBold',al=rtl?'right':'left';
    /* brand palette */
    const V='DA1A5D',M='DA1A5D',NV='223266',NI='141B3D',PN='1B2550',PL='8A2A6B',GR='9AA0BC',MU='5A5F7D',LI='F6F7FA',TI='FBE4EC',LN='E3E5EE',W='FFFFFF',INK='1B2550',OK='1E8E5A',WARN='C77700',BAD='C0392B';
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.rtlMode=rtl;pptx.author=ME.name||ME.email;pptx.company='Ideal Innovation House';pptx.title=L('Presales progress update','تحديث تقدم ما قبل البيع');
    let logoW=null,logo=null;try{logoW=await imgData('assets/iih-white.png');logo=await imgData('assets/iih.png')}catch(e){}
    /* v5.3.4: title and closing slides use the IIH deck background (navy → magenta, with the soft arcs) and the IIH robot, as in the IMSIU deck */
    let BG=null,ROBOT=null;try{BG=await imgData('assets/deck-bg.jpg')}catch(e){}try{ROBOT=await imgData('assets/robot.png')}catch(e){}if(BG&&rtl){try{BG=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(cvs(im.width,im.height,(g,Wd)=>{g.translate(Wd,0);g.scale(-1,1);g.drawImage(im,0,0)}));im.onerror=no;im.src=BG})}catch(e){}}if(!BG)BG=glowBg();
    const GS=gradStrip(1200,24,rtl),GV=cvs(24,600,(g,Wd,H)=>{const x=g.createLinearGradient(0,0,0,H);x.addColorStop(0,'#DA1A5D');x.addColorStop(1,'#223266');g.fillStyle=x;g.fillRect(0,0,Wd,H)});
    const T=(o)=>({fontFace:F,color:INK,rtlMode:rtl,align:al,...o});
    const rv=a=>rtl?a.slice().reverse():a, X=(x,w)=>rtl?13.33-x-w:x;   // mirror positions for Arabic
    let n=0,sec=0;
    const slide=(title,sub)=>{const s=pptx.addSlide();n++;sec++;s.background={color:W};
      s.addImage({data:GV,x:rtl?13.21:0,y:0,w:0.12,h:7.5});
      s.addText(String(sec).padStart(2,'0'),T({x:X(0.6,0.8),w:0.8,y:0.42,h:0.4,fontSize:13,bold:true,color:M}));
      s.addImage({data:GS,x:X(1.35,0.9),y:0.6,w:0.9,h:0.05});
      s.addText(title,T({x:X(0.6,10),y:0.82,w:10,h:0.62,fontSize:28,fontFace:FB,bold:true,color:NV}));
      if(sub)s.addText(sub,T({x:X(0.6,10),y:1.42,w:10,h:0.35,fontSize:12.5,color:MU}));
      if(logo)s.addImage({data:logo,x:X(11.25,1.5),y:0.45,w:1.5,h:0.42,sizing:{type:'contain',w:1.5,h:0.42}});
      s.addImage({data:GS,x:0.6,y:7.0,w:12.13,h:0.015});
      s.addText(`IIH · ${L('Presales progress update','تحديث تقدم ما قبل البيع')} · ${fmtDate(D.today)}`,T({x:X(0.6,8),y:7.05,w:8,h:0.3,fontSize:9,color:GR}));
      s.addText(String(n),{x:X(12.1,0.63),y:7.05,w:0.63,h:0.3,fontSize:9,bold:true,color:M,align:rtl?'left':'right',fontFace:F});return s};
    const empty=(s,t,y=2.0)=>s.addText(t,T({x:X(0.6,12),y,w:12,h:0.5,fontSize:14,color:MU,italic:true}));
    const tbl=(s,head,rows,opt={})=>{const o={x:0.6,y:2.0,w:12.13,...opt};o.x=X(o.x,o.w);if(o.colW)o.colW=rv(o.colW);
      s.addTable([rv(head).map(h=>({text:h,options:{bold:true,color:W,fill:{color:NV},fontFace:F,fontSize:o.fs?o.fs+0.5:12,align:al,valign:'middle'}})),...rows.map((r,i)=>rv(r).map(c=>({text:String(c),options:{fontFace:F,fontSize:o.fs||11.5,color:INK,align:al,valign:'middle',fill:{color:i%2?LI:W}}})))],{border:{type:'solid',pt:0.5,color:LN},autoPage:false,rowH:o.rowH||0.38,...o})};
    const darkCard=(s,x,y,w,h,label,value,sub,accent)=>{s.addShape(pptx.ShapeType.roundRect,{x,y,w,h,fill:{color:NV},line:{color:NV},rectRadius:0.12});
      s.addImage({data:GS,x:x+0.25,y:y+0.25,w:0.6,h:0.05});
      s.addText(label,T({x:x+0.25,y:y+0.38,w:w-0.5,h:0.35,fontSize:11.5,color:'C9CDE0'}));
      s.addText(value,T({x:x+0.25,y:y+0.72,w:w-0.5,h:0.7,fontSize:28,bold:true,fontFace:FB,color:accent||W}));
      if(sub)s.addText(sub,T({x:x+0.25,y:y+h-0.5,w:w-0.5,h:0.35,fontSize:10.5,color:'C9CDE0'}))};
    const tile=(s,x,y,w,h,num,label,c,bg)=>{s.addShape(pptx.ShapeType.roundRect,{x,y,w,h,fill:{color:bg},line:{color:bg},rectRadius:0.1});
      s.addText(String(num),T({x:x+0.2,y:y+0.15,w:w-0.4,h:0.75,fontSize:32,bold:true,fontFace:FB,color:c}));
      s.addText(label,T({x:x+0.2,y:y+0.9,w:w-0.4,h:h-1.0,fontSize:12,color:INK,valign:'top'}))};
    const chartOpt={catAxisLabelFrequency:1,valAxisHidden:true,valGridLine:{style:'none'},catAxisLabelFontFace:F,catAxisLabelFontSize:11,catAxisLabelColor:INK,catAxisLineShow:false,showValue:true,dataLabelFontSize:11,dataLabelColor:INK,dataLabelFontFace:F,showLegend:false};
    /* engagement, action, risk, decision and partner figures — the same rules as the hub's pages */
    const AC=typeof ACTIONS!=='undefined'?ACTIONS:[],RS=typeof RISKS!=='undefined'?RISKS:[],DC=typeof DECS!=='undefined'?DECS:[],ES=typeof ENG!=='undefined'?Object.values(ENG):[];
    const odA=AC.filter(a=>typeof isOverdue==='function'&&isOverdue(a)).sort((a,b)=>String(a.due||'').localeCompare(String(b.due||'')));
    const blk=RS.filter(r=>r.type==='blocker'&&!['closed','resolved'].includes(r.status));
    const decL=DC.filter(d=>d.status==='pending'&&d.leadership).sort((a,b)=>String(a.deadline||'9').localeCompare(String(b.deadline||'9')));
    const actE=ES.filter(e=>(e.outcome||'active')==='active'||e.outcome==='onhold'),hc={ontrack:0,atrisk:0,blocked:0,hold:0};
    const hOf=e=>{try{return engHealth(e).s}catch(x){return ''}};actE.forEach(e=>{const h=hOf(e);if(h in hc)hc[h]++});
    const eName=e=>{try{return engName(e)}catch(x){return e.name||''}},aName=e=>(typeof ACC!=='undefined'&&ACC[e.accountId]&&ACC[e.accountId].name)||'';
    const jOf=(e,l)=>{try{return journeyPos(e,l)}catch(x){return l?l.stage:'new'}};
    /* one journey: every lead once (won leads placed by their engagement), plus engagements with no lead */
    const steps=typeof journeySteps==='function'?journeySteps():STAGES.filter(x=>x.id!=='lost').map(x=>[x.id,x.en,x.ar]);
    const jc={};steps.forEach(([id])=>jc[id]={n:0,v:0});
    LEADS.filter(l=>l.stage!=='lost').forEach(l=>{const e=typeof engOfLead==='function'?engOfLead(l):null,p=l.stage==='won'&&e?jOf(e,l):l.stage;if(jc[p]){jc[p].n++;jc[p].v+=leadVal(l)}});
    ES.filter(e=>!(typeof leadOfEng==='function'&&leadOfEng(e))).forEach(e=>{const p=jOf(e,null);if(jc[p])jc[p].n++});
    const jName2=id=>{const st=steps.find(x=>x[0]===id);return st?L(st[1],st[2]):id};
    const showP=typeof canPartners==='function'&&canPartners()&&typeof PARTNERS!=='undefined';
    const PS=showP?Object.values(PARTNERS):[];

    // 1 Title — IIH deck background and robot
    let s=pptx.addSlide();n++;s.background={data:BG};
    if(logoW)s.addImage({data:logoW,x:X(0.55,3.6),y:0.45,w:3.6,h:1.0,sizing:{type:'contain',w:3.6,h:1.0}});
    if(ROBOT)s.addImage({data:ROBOT,x:X(9.75,2.75),y:1.55,w:2.75,h:4.18});
    s.addText(L('Empowering Innovation,\nEnriching Lives.','نُمكّن الابتكار،\nونُثري الحياة.'),T({x:X(9.2,3.9),y:5.85,w:3.9,h:0.8,fontSize:15,bold:true,fontFace:FB,color:W}));
    s.addText(L('PRESALES','ما قبل البيع'),T({x:X(0.62,8.2),y:2.05,w:8.2,h:0.4,fontSize:14,bold:true,color:'F7A8C4',charSpacing:rtl?0:4}));
    s.addText(L('Progress update','تحديث التقدم'),T({x:X(0.62,8.4),y:2.45,w:8.4,h:1.25,fontSize:54,bold:true,fontFace:FB,color:W}));
    s.addText(`${fmtDate(D.today)}  ·  ${periodLabel()}`,T({x:X(0.62,8.4),y:3.85,w:8.4,h:0.45,fontSize:18,color:'E4E7F2'}));
    s.addText(`${L('Prepared by','إعداد')}: ${ME.name||ME.email}`,T({x:X(0.62,8.4),y:4.35,w:8.4,h:0.4,fontSize:13,color:'D9DCEB'}));
    s.addShape(pptx.ShapeType.roundRect,{x:X(0.62,5.8),y:6.05,w:5.8,h:0.62,fill:{color:'141B3D'},line:{color:'141B3D'},rectRadius:0.08,shadow:{type:'outer',blur:6,offset:2,angle:90,color:'000000',opacity:0.35}});
    s.addText(L('USA  •  KSA  •  JORDAN  •  OMAN  •  QATAR','الولايات المتحدة  •  السعودية  •  الأردن  •  عُمان  •  قطر'),{x:X(0.62,5.8),y:6.05,w:5.8,h:0.62,fontSize:15,bold:true,fontFace:FB,color:W,align:'center',valign:'middle'});

    // 2 Executive summary
    s=slide(L('Executive summary','الملخص التنفيذي'),L(`Position as of ${fmtDate(D.today)}`,`الوضع حتى ${fmtDate(D.today)}`));
    const K=[[L('Open leads','الفرص المفتوحة'),String(D.open.length),`+${D.newP.length} ${L('new','جديدة')} · ${periodLabel()}`],[L('Open pipeline','قيمة الفرص المفتوحة'),pipeV(D,D.pipe),D.noVal?noValNote(D):`${L('Expected','المتوقع')}: ${sar(D.wtd)}`],[L('Won to date','الفوز حتى الآن'),sar(D.wonV),`${D.won.length} ${L('deals','صفقة')}`],[L('Win rate','نسبة الفوز'),D.winRate==null?'—':D.winRate+'%',`${D.won.length} ${L('won','فوز')} / ${D.lost.length} ${L('lost','خسارة')}`]];
    K.forEach(([t,v,sb],i)=>darkCard(s,X(0.6+(i%2)*3.15,3.0),2.0+Math.floor(i/2)*2.45,3.0,2.25,t,v,sb,i===2?'8FE3C0':i===1?'F7A8C4':W));
    s.addShape(pptx.ShapeType.roundRect,{x:X(7.1,5.63),y:2.0,w:5.63,h:4.7,fill:{color:TI},line:{color:TI},rectRadius:0.12});
    s.addText(L('Highlights','أبرز النقاط'),T({x:X(7.4,5),y:2.2,w:5,h:0.45,fontSize:16,bold:true,fontFace:FB,color:M}));
    const hl=[...(N.msg?N.msg.split('\n').filter(x=>x.trim()).map(x=>stripBullet(x)):[]),
      `${D.newP.length} ${L('new leads','فرص جديدة')}, ${D.wonP.length} ${L('won','فوز')}, ${D.lostP.length} ${L('lost','خسارة')} · ${periodLabel()}`,
      `${actE.length} ${L('active client engagements','ارتباطات عملاء نشطة')}: ${hc.ontrack} ${L('on track','في المسار')}, ${hc.atrisk} ${L('at risk','معرّضة للخطر')}, ${hc.blocked} ${L('blocked','متوقفة')}`,
      D.overdue.length||odA.length?`${L('Overdue','متأخرة')}: ${D.overdue.length} ${L('lead follow-ups','متابعات فرص')}, ${odA.length} ${L('client actions','إجراءات عملاء')}`:L('Nothing overdue','لا يوجد ما هو متأخر'),
      ...(decL.length?[`${decL.length} ${L('decisions waiting for leadership','قرارات بانتظار القيادة')}`]:[]),
      ...(D.top[0]?[`${L('Largest open opportunity','أكبر فرصة مفتوحة')}: ${D.top[0].org}${leadVal(D.top[0])?' ('+sar(leadVal(D.top[0]))+')':''}`]:[])];
    s.addText(pptBul(hl),T({x:X(7.4,5.1),y:2.7,w:5.1,h:3.8,fontSize:13.5,valign:'top',paraSpaceAfter:8}));

    // 3 Priorities today — the same five figures as the hub's Leadership summary
    s=slide(L('Priorities today','أولويات اليوم'),L('What needs action first, from the live records','ما يحتاج إلى إجراء أولاً، من السجلات الحية'));
    [[D.overdue.length,L('Overdue lead follow-ups','متابعات فرص متأخرة'),1],[odA.length,L('Overdue client actions','إجراءات عملاء متأخرة'),1],[blk.length,L('Open blockers','عوائق مفتوحة'),1],[D.stale.length,L('Leads with no update for 14+ days','فرص دون تحديث 14+ يوماً'),1],[D.upcoming.length,L('Next steps due in 14 days','خطوات مستحقة خلال 14 يوماً'),0]]
      .forEach(([v,t,warn],i)=>tile(s,X(0.6+i*2.47,2.3),2.0,2.3,1.75,v,t,v&&warn?BAD:v?NV:OK,v&&warn?'FDECEA':v?'EEF0F6':'E6F3EC'));
    const pr=[...D.overdue.slice(0,3).map(l=>[L('Lead follow-up','متابعة فرصة'),l.org||'',`${l.nextStep||''}${l.nextDate?' · '+l.nextDate:''}`,l.owner||'—']),
      ...odA.slice(0,3).map(a=>{const e=ENG[a.engagementId||a.clientId];return [L('Client action','إجراء عميل'),e?(aName(e)||eName(e)):'',`${a.title||''}${a.due?' · '+a.due:''}`,a.ownerName||'—']}),
      ...blk.slice(0,3).map(r=>{const e=ENG[r.engagementId||r.clientId];return [L('Blocker','عائق'),e?(aName(e)||eName(e)):'',r.title||'',r.ownerName||r.owner||'—']})];
    if(pr.length)tbl(s,[L('Type','النوع'),L('Client','العميل'),L('What','ماذا'),L('Owner','المسؤول')],pr.slice(0,7),{y:4.0,colW:[1.9,2.8,5.63,1.8],rowH:0.36,fs:11});
    else empty(s,L('Nothing overdue or blocked.','لا يوجد ما هو متأخر أو متوقف.'),4.1);

    // 4 Client journey — one journey for sales and delivery
    s=slide(L('Client journey','رحلة العميل'),L('Every client once, from first contact to handover; value from the leads','كل عميل مرة واحدة من أول تواصل حتى التسليم؛ والقيمة من الفرص'));
    if(D.total||ES.length){const js=steps.map(([id])=>({id,name:jName2(id),n:jc[id].n,v:jc[id].v,post:!!(typeof J_ENG!=='undefined'&&J_ENG[id])}));
      const shortN={techscope:L('Technical scope','النطاق الفني'),handover:L('Handover','التسليم')};
      s.addChart(pptx.ChartType.bar,[{name:L('Clients','العملاء'),labels:js.map(x=>shortN[x.id]||x.name),values:js.map(x=>x.n)}],{x:X(0.6,7.3),y:1.95,w:7.3,h:4.9,barDir:'bar',barGapWidthPct:35,catAxisLabelFontSize:10.5,chartColors:js.map(x=>x.post||x.id==='won'?NV:M),catAxisOrientation:'maxMin',...chartOpt});
      tbl(s,[L('Stage','المرحلة'),L('Clients','العملاء'),L('Value','القيمة')],js.map(x=>[x.name,String(x.n),x.v?sar(x.v):'—']),{x:8.2,y:2.0,w:4.53,colW:[2.3,0.9,1.33],fs:10,rowH:0.31});
      if(D.lost.length)s.addText(`${L('Lost (not on the journey)','خسارة (خارج الرحلة)')}: ${D.lost.length}`,T({x:X(8.2,4.53),y:5.6,w:4.53,h:0.3,fontSize:10,color:MU}))}
    else empty(s,L('No leads yet.','لا توجد فرص بعد.'));

    // 5 Top opportunities
    s=slide(L('Top opportunities','أهم الفرص'),L('Open leads ranked by value × win probability','الفرص المفتوحة مرتبة حسب القيمة × احتمالية الفوز'));
    if(D.top.length)tbl(s,[L('Client','العميل'),L('Stage','المرحلة'),L('Products','المنتجات'),L('Value','القيمة'),L('Win %','احتمال الفوز'),L('Next step','الخطوة التالية'),L('Owner','المسؤول')],
      D.top.map(l=>[l.org||'',stageName(l.stage),(l.products||[]).map(pName).join(', ')||'—',leadVal(l)?sar(leadVal(l)):'—',leadProb(l)+'%',(l.nextStep||'—')+(l.nextDate?` (${l.nextDate})`:''),(l.owner||'—')+(l.partner&&l.partner.name?`\n${L('via','عبر')} ${l.partner.name}`:'')]),{colW:[2.2,1.4,2.1,1.2,0.93,3.0,1.3],rowH:0.62});
    else empty(s,L('No open leads.','لا توجد فرص مفتوحة.'));

    // 6 Product demand
    s=slide(L('Demand by product','الطلب حسب المنتج'),L('Open leads that include each product','الفرص المفتوحة التي تتضمن كل منتج'));
    if(D.products.length){s.addChart(pptx.ChartType.bar,[{name:L('Open leads','الفرص المفتوحة'),labels:D.products.map(p=>p.name),values:D.products.map(p=>p.n)}],{x:X(0.6,7.3),y:1.95,w:7.3,h:4.9,barDir:'col',barGapWidthPct:55,chartColors:D.products.map((p,i)=>i%2?NV:M),...chartOpt});
      tbl(s,[L('Product','المنتج'),L('Open','مفتوحة'),L('Value','القيمة'),L('Won','فوز')],D.products.map(p=>[p.name,String(p.n),p.v?sar(p.v):'—',String(p.won)]),{x:8.2,y:2.05,w:4.53,colW:[1.9,0.75,1.2,0.68],fs:10.5,rowH:0.32})}
    else empty(s,L('No products linked to leads yet.','لا توجد منتجات مرتبطة بالفرص بعد.'));

    // 7 Delivery at a glance — client engagements by journey stage and health
    s=slide(L('Delivery at a glance','التنفيذ في لمحة'),`${actE.length} ${L('active client engagements, by stage and health','ارتباط عميل نشط حسب المرحلة والحالة')}`);
    [[hc.ontrack,L('On track','في المسار'),OK,'E6F3EC'],[hc.atrisk,L('At risk','معرّض للخطر'),WARN,'FFF3DC'],[hc.blocked,L('Blocked','متوقف'),BAD,'FDECEA'],[hc.hold,L('On hold','معلّق'),MU,'EEF0F6']]
      .forEach(([v,t,c,bg],i)=>tile(s,X(0.6+i*3.08,2.9),1.95,2.9,1.45,v,t,c,bg));
    if(actE.length){const hl2=h=>({ontrack:L('On track','في المسار'),atrisk:L('At risk','معرّض للخطر'),blocked:L('Blocked','متوقف'),hold:L('On hold','معلّق')}[h]||'—');
      const rows=actE.slice().sort((a,b)=>['blocked','atrisk','hold','ontrack'].indexOf(hOf(a))-['blocked','atrisk','hold','ontrack'].indexOf(hOf(b))).slice(0,8).map(e=>{const l=typeof leadOfEng==='function'?leadOfEng(e):null,np=typeof nextPlanned==='function'?nextPlanned(e):null;
        return [aName(e)||'',eName(e)||'',jName2(jOf(e,l)),hl2(hOf(e)),np?`${np.d} · ${np.title||''}`:'—',(e.pm&&e.pm.name)||'—']});
      tbl(s,[L('Client','العميل'),L('Engagement','الارتباط'),L('Journey stage','مرحلة الرحلة'),L('Health','الحالة'),L('Next activity','النشاط القادم'),L('PM','مدير المشروع')],rows,{y:3.65,colW:[2.2,2.6,1.9,1.2,2.9,1.33],rowH:0.36,fs:10.5})}
    else empty(s,L('No active client engagements.','لا توجد ارتباطات عملاء نشطة.'),3.8);

    // 8 Partners (Leadership, C-suite and account managers only)
    if(showP){s=slide(L('Partners','الشركاء'),L('Partnership pipeline: potential, existing, and partners with spend','مسار الشراكات: محتملون وحاليون وشركاء لديهم إنفاق'));
      const pc=k=>PS.filter(p=>pColumn(p)===k).length;
      [[pc('potential'),L('Potential partners','شركاء محتملون'),'F7A8C4'],[pc('existing'),L('Existing partners','شركاء حاليون'),W],[pc('spend'),L('Partners with spend','شركاء لديهم إنفاق'),'8FE3C0']].forEach(([v,t,c],i)=>darkCard(s,X(0.6+i*4.1,3.93),1.95,3.93,1.6,t,String(v),'',c));
      if(PS.length){const byCur={};PS.forEach(p=>(p.deals||[]).forEach(d=>{const c=d.currency||'SAR';byCur[c]=(byCur[c]||0)+(+d.amount||0)}));
        tbl(s,[L('Partner','الشريك'),L('Stage','المرحلة'),L('Closed deals','صفقات مغلقة'),L('Spend','الإنفاق'),L('Linked leads','فرص مرتبطة')],PS.slice().sort((a,b)=>pSpend(b)-pSpend(a)).slice(0,7).map(p=>[p.name||'',(P_STAGES.find(x=>x[0]===pColumn(p))||[])[rtl?2:1]||'',String((p.deals||[]).length),(p.deals||[]).length?pMoney(pSpend(p),(p.deals[0]||{}).currency):'—',String(LEADS.filter(l=>l.partner&&l.partner.id===p.id).length)]),{y:3.8,colW:[3.0,2.6,1.9,2.4,2.23],rowH:0.36,fs:11});
        const tot=Object.entries(byCur).map(([c,v])=>pMoney(v,c)).join(' · ');if(tot)s.addText(`${L('Total spend','إجمالي الإنفاق')}: ${tot}`,T({x:X(0.6,12),y:6.55,w:12,h:0.35,fontSize:12,bold:true,color:NV}))}
      else empty(s,L('No partners recorded yet.','لا يوجد شركاء مسجلون بعد.'),3.9)}

    // 9 What moved
    s=slide(L('What moved','ما الذي تحرك'),periodLabel());
    [[L('New leads','فرص جديدة'),D.newP,W],[L('Won','فوز'),D.wonP,'8FE3C0'],[L('Lost','خسارة'),D.lostP,'F7A8C4']].forEach(([t,a,c],i)=>darkCard(s,X(0.6+i*4.1,3.93),1.95,3.93,1.85,t,String(a.length),a.slice(0,3).map(l=>l.org||'').join(', ')||'—',c));
    if(D.updates.length)tbl(s,[L('Date','التاريخ'),L('Client','العميل'),L('Update','التحديث')],D.updates.slice(0,7).map(u=>[u.d,u.org||'',(u.text||'').slice(0,120)]),{y:4.0,colW:[1.4,2.6,8.13]});
    else empty(s,L('No updates logged in this period.','لا توجد تحديثات مسجلة خلال هذه الفترة.'),3.7);

    // 10 Attention and decisions
    s=slide(L('Needs attention & decisions','ما يحتاج إلى اهتمام وقرارات'),L('Where leadership support can unblock progress','حيث يمكن لدعم القيادة تسريع التقدم'));
    const att=[...D.overdue.map(l=>`${L('Overdue','متأخرة')}: ${l.org} — ${l.nextStep||''} (${l.nextDate}, ${l.owner||L('unassigned','غير مسند')})`),...D.stale.filter(l=>!D.overdue.includes(l)).map(l=>`${L('No update for 14+ days','دون تحديث لأكثر من 14 يوماً')}: ${l.org}`),...D.noNext.map(l=>`${L('No next step','لا توجد خطوة تالية')}: ${l.org}`),
      ...blk.map(r=>{const e=ENG[r.engagementId||r.clientId];return `${L('Blocker','عائق')}: ${e?(aName(e)||eName(e))+' — ':''}${r.title||''}`})].slice(0,8);
    const asks=[...decL.map(d=>`${d.clientName?d.clientName+': ':''}${d.title||''}${d.deadline?` (${L('by','قبل')} ${d.deadline})`:''}`),...(N.ask||'').split('\n').map(x=>stripBullet(x.trim())).filter(Boolean)].slice(0,8);
    const box=(x,title,items,dark,emptyT)=>{x=X(x,5.98);s.addShape(pptx.ShapeType.roundRect,{x,y:1.95,w:5.98,h:4.85,fill:{color:dark?NV:TI},line:{color:dark?NV:TI},rectRadius:0.12});
      s.addImage({data:GS,x:x+0.3,y:2.2,w:0.7,h:0.05});
      s.addText(title,T({x:x+0.3,y:2.32,w:5.4,h:0.5,fontSize:17,bold:true,fontFace:FB,color:dark?W:M}));
      s.addText(items.length?pptBul(items):[{text:emptyT,options:{italic:true}}],T({x:x+0.3,y:2.9,w:5.4,h:3.7,fontSize:12.5,valign:'top',paraSpaceAfter:6,color:dark?'E4E7F2':INK}))};
    box(0.6,L('Needs attention','يحتاج إلى اهتمام'),att,false,L('Nothing overdue or stalled.','لا يوجد ما هو متأخر أو متوقف.'));
    box(6.75,L('Decisions / support needed','القرارات / الدعم المطلوب'),asks,true,L('No decisions requested this period.','لا توجد قرارات مطلوبة في هذه الفترة.'));

    // 11 Coming up
    s=slide(L('Coming up','القادم'),L('Next steps due in the next 14 days, and deals expected to close in 60 days','الخطوات المستحقة خلال 14 يوماً، والصفقات المتوقع إغلاقها خلال 60 يوماً'));
    if(D.upcoming.length||D.closing.length){
      if(D.upcoming.length)tbl(s,[L('Date','التاريخ'),L('Client','العميل'),L('Next step','الخطوة التالية'),L('Owner','المسؤول')],D.upcoming.slice(0,6).map(l=>[l.nextDate,l.org||'',l.nextStep||'',l.owner||'—']),{colW:[1.4,3.0,5.93,1.8]});
      if(D.closing.length){const y=D.upcoming.length?4.75:2.0;s.addText(L('Expected to close','المتوقع إغلاقها'),T({x:X(0.6,6),y:y-0.45,w:6,h:0.4,fontSize:14,bold:true,color:M}));
        tbl(s,[L('Expected close','الإغلاق المتوقع'),L('Client','العميل'),L('Stage','المرحلة'),L('Value','القيمة')],D.closing.slice(0,4).map(l=>[l.closeDate,l.org||'',stageName(l.stage),leadVal(l)?sar(leadVal(l)):'—']),{y,colW:[1.8,4.3,3.43,2.6]})}}
    else empty(s,L('Nothing scheduled.','لا يوجد شيء مجدول.'));

    // 12 Closing — IIH deck background and robot
    s=pptx.addSlide();n++;s.background={data:BG};
    if(logoW)s.addImage({data:logoW,x:X(0.55,3.6),y:0.45,w:3.6,h:1.0,sizing:{type:'contain',w:3.6,h:1.0}});
    if(ROBOT)s.addImage({data:ROBOT,x:X(9.75,2.75),y:1.55,w:2.75,h:4.18});
    s.addText(L('Thank you','شكراً لكم'),T({x:X(0.62,8.4),y:2.6,w:8.4,h:1.1,fontSize:50,bold:true,fontFace:FB,color:W}));
    s.addImage({data:GS,x:X(0.62,1.6),y:3.75,w:1.6,h:0.07});
    s.addText(L('Full details in the Presales Hub','التفاصيل الكاملة في مركز ما قبل البيع'),T({x:X(0.62,8.4),y:3.95,w:8.4,h:0.45,fontSize:17,color:'E4E7F2'}));
    s.addText(location.origin+location.pathname,T({x:X(0.62,8.4),y:4.4,w:8.4,h:0.4,fontSize:13,color:'F7A8C4',hyperlink:{url:location.origin+location.pathname+'#exec'}}));
    s.addText(L('Empowering Innovation,\nEnriching Lives.','نُمكّن الابتكار،\nونُثري الحياة.'),T({x:X(9.2,3.9),y:5.85,w:3.9,h:0.8,fontSize:15,bold:true,fontFace:FB,color:W}));

    await pptx.writeFile({fileName:`IIH_Presales_Progress_${todayStr()}_${lang.toUpperCase()}.pptx`});
    toast(L('Deck downloaded','تم تنزيل العرض'));
  }catch(e){console.error(e);toast(L('Could not build the deck.','تعذّر إعداد العرض.')+' '+(e.message||''))}
}

/* pipeline shown honestly when some or all open leads have no value yet */
const pipeV=(D,v)=>D.open.length&&D.noVal===D.open.length?L('Not set','غير محددة'):sar(v);
const noValNote=D=>D.noVal?(D.noVal===D.open.length?L(`No value entered for the ${D.noVal} open lead${D.noVal>1?'s':''}`,`لم تُدخل قيمة لأي من الفرص المفتوحة (${D.noVal})`):L(`${D.noVal} open lead${D.noVal>1?'s have':' has'} no value yet`,`${D.noVal} من الفرص المفتوحة بلا قيمة بعد`)):'';

const OWNX=new Set();function ownToggle(o){OWNX.has(o)?OWNX.delete(o):OWNX.add(o);render()}

/* v5.1.0: bullet paragraphs for PowerPoint with bold, italics and links kept; a "## " line is a bold line without a bullet */
function pptBul(items){const out=[];items.forEach(t=>{t=String(t??'');const hm=t.match(/^\s*#{2,3}\s+(.*)$/),head=!!hm;if(hm)t=hm[1];const rs=boldRuns(t);
  rs.forEach((r,i)=>{const o={};if(r.b||head)o.bold=true;if(r.i)o.italic=true;if(r.href)o.hyperlink={url:r.href};if(i===0)o.bullet=head?false:{code:'25A0'};if(i===rs.length-1)o.breakLine=true;out.push({text:r.t,options:o})})});return out}

/* v5.3.0: management view — the most important figures stay on screen; the rest opens when clicked, and stays open */
const EXO=new Set();
function exo(id,title,teaser,body){return `<details class="card xx" data-x="${id}" ${EXO.has(id)?'open':''} ontoggle="this.open?EXO.add('${id}'):EXO.delete('${id}')"><summary><span class="xx-t">${title}</span><span class="xx-s">${teaser}</span></summary><div class="xx-b">${body}</div></details>`}
function exoOpen(id){EXO.add(id);const d=document.querySelector(`details[data-x="${id}"]`);if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}}

/* v5.5.1: AI banner — circuit lines and hexagons in IIH colours with a faded IIH logo; light runs along the lines on hover (sample A2, chosen 31 Dec 2026) */
const XH_ART=`<svg class="xh-fx" viewBox="0 0 1000 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><polygon points="638,17 626,24 614,17 614,3 626,-4 638,3" fill="#38BDF8" fill-opacity="0.13" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="690,17 678,24 666,17 666,3 678,-4 690,3" fill="#38BDF8" fill-opacity="0.27" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="742,17 730,24 718,17 718,3 730,-4 742,3" fill="#38BDF8" fill-opacity="0.26" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="898,17 886,24 874,17 874,3 886,-4 898,3" fill="#DA1A5D" fill-opacity="0.2" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="924,17 912,24 900,17 900,3 912,-4 924,3" fill="#DA1A5D" fill-opacity="0.24" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="1002,17 990,24 978,17 978,3 990,-4 1002,3" fill="#DA1A5D" fill-opacity="0.21" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="755,53 743,60 731,53 731,39 743,32 755,39" fill="#38BDF8" fill-opacity="0.21" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="885,53 873,60 861,53 861,39 873,32 885,39" fill="#DA1A5D" fill-opacity="0.07" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="963,53 951,60 939,53 939,39 951,32 963,39" fill="#DA1A5D" fill-opacity="0.16" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="989,53 977,60 965,53 965,39 977,32 989,39" fill="#DA1A5D" fill-opacity="0.06" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="612,89 600,96 588,89 588,75 600,68 612,75" fill="#38BDF8" fill-opacity="0.12" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="664,89 652,96 640,89 640,75 652,68 664,75" fill="#38BDF8" fill-opacity="0.27" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="716,89 704,96 692,89 692,75 704,68 716,75" fill="#38BDF8" fill-opacity="0.18" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="846,89 834,96 822,89 822,75 834,68 846,75" fill="#DA1A5D" fill-opacity="0.23" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="872,89 860,96 848,89 848,75 860,68 872,75" fill="#DA1A5D" fill-opacity="0.2" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="950,89 938,96 926,89 926,75 938,68 950,75" fill="#DA1A5D" fill-opacity="0.26" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="976,89 964,96 952,89 952,75 964,68 976,75" fill="#DA1A5D" fill-opacity="0.07" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="625,125 613,132 601,125 601,111 613,104 625,111" fill="#38BDF8" fill-opacity="0.19" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="651,125 639,132 627,125 627,111 639,104 651,111" fill="#38BDF8" fill-opacity="0.2" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="729,125 717,132 705,125 705,111 717,104 729,111" fill="#38BDF8" fill-opacity="0.17" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="807,125 795,132 783,125 783,111 795,104 807,111" fill="#DA1A5D" fill-opacity="0.11" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="885,125 873,132 861,125 861,111 873,104 885,111" fill="#DA1A5D" fill-opacity="0.16" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="989,125 977,132 965,125 965,111 977,104 989,111" fill="#DA1A5D" fill-opacity="0.08" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="612,161 600,168 588,161 588,147 600,140 612,147" fill="#38BDF8" fill-opacity="0.08" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="716,161 704,168 692,161 692,147 704,140 716,147" fill="#38BDF8" fill-opacity="0.26" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="768,161 756,168 744,161 744,147 756,140 768,147" fill="#38BDF8" fill-opacity="0.08" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="820,161 808,168 796,161 796,147 808,140 820,147" fill="#DA1A5D" fill-opacity="0.14" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="898,161 886,168 874,161 874,147 886,140 898,147" fill="#DA1A5D" fill-opacity="0.08" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="924,161 912,168 900,161 900,147 912,140 924,147" fill="#DA1A5D" fill-opacity="0.17" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="976,161 964,168 952,161 952,147 964,140 976,147" fill="#DA1A5D" fill-opacity="0.09" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="651,197 639,204 627,197 627,183 639,176 651,183" fill="#38BDF8" fill-opacity="0.22" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="677,197 665,204 653,197 653,183 665,176 677,183" fill="#38BDF8" fill-opacity="0.14" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="703,197 691,204 679,197 679,183 691,176 703,183" fill="#38BDF8" fill-opacity="0.13" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="729,197 717,204 705,197 705,183 717,176 729,183" fill="#38BDF8" fill-opacity="0.13" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="755,197 743,204 731,197 731,183 743,176 755,183" fill="#38BDF8" fill-opacity="0.27" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="781,197 769,204 757,197 757,183 769,176 781,183" fill="#38BDF8" fill-opacity="0.06" stroke="#38BDF8" stroke-opacity=".35"/><polygon points="833,197 821,204 809,197 809,183 821,176 833,183" fill="#DA1A5D" fill-opacity="0.07" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="859,197 847,204 835,197 835,183 847,176 859,183" fill="#DA1A5D" fill-opacity="0.25" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="885,197 873,204 861,197 861,183 873,176 885,183" fill="#DA1A5D" fill-opacity="0.26" stroke="#DA1A5D" stroke-opacity=".35"/><polygon points="963,197 951,204 939,197 939,183 951,176 963,183" fill="#DA1A5D" fill-opacity="0.07" stroke="#DA1A5D" stroke-opacity=".35"/><path d="M598 100 L638 100 L718 100 L766 76 L778 76 L826 52 L838 52" class="xh-tr" stroke="#38BDF8"/><path d="M598 100 L638 100 L718 100 L766 76 L778 76 L826 52 L838 52" class="xh-run" stroke="#38BDF8" style="animation-delay:0.00s"/><circle cx="838" cy="52" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M721 75 L749 51 L761 51 L789 75 L801 75 L861 75 L921 75 L981 75" class="xh-tr" stroke="#38BDF8"/><path d="M721 75 L749 51 L761 51 L789 75 L801 75 L861 75 L921 75 L981 75" class="xh-run" stroke="#38BDF8" style="animation-delay:0.23s"/><circle cx="981" cy="75" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M704 34 L764 34 L844 34 L924 34" class="xh-tr" stroke="#38BDF8"/><path d="M704 34 L764 34 L844 34 L924 34" class="xh-run" stroke="#38BDF8" style="animation-delay:0.46s"/><circle cx="924" cy="34" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M580 80 L660 80 L770 80 L798 104 L810 104 L798 80 L810 80 L878 104 L890 104" class="xh-tr" stroke="#38BDF8"/><path d="M580 80 L660 80 L770 80 L798 104 L810 104 L798 80 L810 80 L878 104 L890 104" class="xh-run" stroke="#38BDF8" style="animation-delay:0.69s"/><circle cx="890" cy="104" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M764 166 L764 166 L862 190 L874 190 L972 214 L984 214 L972 190 L984 190" class="xh-tr" stroke="#38BDF8"/><path d="M764 166 L764 166 L862 190 L874 190 L972 214 L984 214 L972 190 L984 190" class="xh-run" stroke="#38BDF8" style="animation-delay:0.92s"/><circle cx="984" cy="190" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M575 144 L643 168 L655 168 L753 192 L765 192 L765 192" class="xh-tr" stroke="#38BDF8"/><path d="M575 144 L643 168 L655 168 L753 192 L765 192 L765 192" class="xh-run" stroke="#38BDF8" style="animation-delay:1.15s"/><circle cx="765" cy="192" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M740 89 L808 65 L820 65 L868 41 L880 41 L920 41 L988 65 L1000 65" class="xh-tr" stroke="#38BDF8"/><path d="M740 89 L808 65 L820 65 L868 41 L880 41 L920 41 L988 65 L1000 65" class="xh-run" stroke="#38BDF8" style="animation-delay:1.38s"/><circle cx="1000" cy="65" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M704 174 L764 174 L804 174 L902 198 L914 198 L1012 174 L1024 174" class="xh-tr" stroke="#38BDF8"/><path d="M704 174 L764 174 L804 174 L902 198 L914 198 L1012 174 L1024 174" class="xh-run" stroke="#38BDF8" style="animation-delay:1.61s"/><circle cx="1024" cy="174" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M601 130 L669 106 L681 106 L681 106 L681 106" class="xh-tr" stroke="#38BDF8"/><path d="M601 130 L669 106 L681 106 L681 106 L681 106" class="xh-run" stroke="#38BDF8" style="animation-delay:1.84s"/><circle cx="681" cy="106" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M722 56 L790 32 L802 32 L790 56 L802 56 L870 80 L882 80 L962 80" class="xh-tr" stroke="#38BDF8"/><path d="M722 56 L790 32 L802 32 L790 56 L802 56 L870 80 L882 80 L962 80" class="xh-run" stroke="#38BDF8" style="animation-delay:2.07s"/><circle cx="962" cy="80" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M565 150 L645 150 L633 126 L645 126 L725 126" class="xh-tr" stroke="#38BDF8"/><path d="M565 150 L645 150 L633 126 L645 126 L725 126" class="xh-run" stroke="#38BDF8" style="animation-delay:2.30s"/><circle cx="725" cy="126" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M757 109 L837 109 L837 109 L885 85 L897 85" class="xh-tr" stroke="#38BDF8"/><path d="M757 109 L837 109 L837 109 L885 85 L897 85" class="xh-run" stroke="#38BDF8" style="animation-delay:2.53s"/><circle cx="897" cy="85" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M762 25 L872 25 L952 25 L940 1 L952 1 L980 -23 L992 -23" class="xh-tr" stroke="#38BDF8"/><path d="M762 25 L872 25 L952 25 L940 1 L952 1 L980 -23 L992 -23" class="xh-run" stroke="#38BDF8" style="animation-delay:2.76s"/><circle cx="992" cy="-23" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M719 141 L759 141 L747 165 L759 165 L807 189 L819 189 L819 189 L929 189" class="xh-tr" stroke="#38BDF8"/><path d="M719 141 L759 141 L747 165 L759 165 L807 189 L819 189 L819 189 L929 189" class="xh-run" stroke="#38BDF8" style="animation-delay:2.99s"/><circle cx="929" cy="189" r="3.2" fill="none" stroke="#38BDF8" stroke-width="1.5"/><path d="M945 39 L933 63 L945 63 L1005 63 L1103 39 L1115 39" class="xh-tr" stroke="#DA1A5D"/><path d="M945 39 L933 63 L945 63 L1005 63 L1103 39 L1115 39" class="xh-run" stroke="#DA1A5D" style="animation-delay:3.22s"/><circle cx="1115" cy="39" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M763 23 L803 23 L791 -1 L803 -1 L831 -25 L843 -25 L911 -49 L923 -49 L911 -25 L923 -25" class="xh-tr" stroke="#DA1A5D"/><path d="M763 23 L803 23 L791 -1 L803 -1 L831 -25 L843 -25 L911 -49 L923 -49 L911 -25 L923 -25" class="xh-run" stroke="#DA1A5D" style="animation-delay:3.45s"/><circle cx="923" cy="-25" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M968 167 L968 167 L1028 167 L1028 167 L1016 143 L1028 143 L1126 119 L1138 119" class="xh-tr" stroke="#DA1A5D"/><path d="M968 167 L968 167 L1028 167 L1028 167 L1016 143 L1028 143 L1126 119 L1138 119" class="xh-run" stroke="#DA1A5D" style="animation-delay:3.68s"/><circle cx="1138" cy="119" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M934 101 L922 77 L934 77 L982 53 L994 53 L1104 53 L1144 53 L1192 77 L1204 77" class="xh-tr" stroke="#DA1A5D"/><path d="M934 101 L922 77 L934 77 L982 53 L994 53 L1104 53 L1144 53 L1192 77 L1204 77" class="xh-run" stroke="#DA1A5D" style="animation-delay:3.91s"/><circle cx="1204" cy="77" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M823 147 L823 147 L811 123 L823 123 L921 99 L933 99 L1043 99 L1031 123 L1043 123" class="xh-tr" stroke="#DA1A5D"/><path d="M823 147 L823 147 L811 123 L823 123 L921 99 L933 99 L1043 99 L1031 123 L1043 123" class="xh-run" stroke="#DA1A5D" style="animation-delay:4.14s"/><circle cx="1043" cy="123" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M824 54 L934 54 L922 30 L934 30 L994 30" class="xh-tr" stroke="#DA1A5D"/><path d="M824 54 L934 54 L922 30 L934 30 L994 30" class="xh-run" stroke="#DA1A5D" style="animation-delay:4.37s"/><circle cx="994" cy="30" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M846 121 L894 145 L906 145 L934 121 L946 121 L1056 121 L1096 121" class="xh-tr" stroke="#DA1A5D"/><path d="M846 121 L894 145 L906 145 L934 121 L946 121 L1056 121 L1096 121" class="xh-run" stroke="#DA1A5D" style="animation-delay:4.60s"/><circle cx="1096" cy="121" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M786 76 L866 76 L914 100 L926 100 L1006 100" class="xh-tr" stroke="#DA1A5D"/><path d="M786 76 L866 76 L914 100 L926 100 L1006 100" class="xh-run" stroke="#DA1A5D" style="animation-delay:4.83s"/><circle cx="1006" cy="100" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M906 149 L974 125 L986 125 L974 101 L986 101 L974 77 L986 77 L1014 53 L1026 53" class="xh-tr" stroke="#DA1A5D"/><path d="M906 149 L974 125 L986 125 L974 101 L986 101 L974 77 L986 77 L1014 53 L1026 53" class="xh-run" stroke="#DA1A5D" style="animation-delay:5.06s"/><circle cx="1026" cy="53" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M901 104 L969 80 L981 80 L969 56 L981 56 L981 56 L1041 56" class="xh-tr" stroke="#DA1A5D"/><path d="M901 104 L969 80 L981 80 L969 56 L981 56 L981 56 L1041 56" class="xh-run" stroke="#DA1A5D" style="animation-delay:5.29s"/><circle cx="1041" cy="56" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M829 63 L817 39 L829 39 L877 63 L889 63 L929 63 L1039 63" class="xh-tr" stroke="#DA1A5D"/><path d="M829 63 L817 39 L829 39 L877 63 L889 63 L929 63 L1039 63" class="xh-run" stroke="#DA1A5D" style="animation-delay:5.52s"/><circle cx="1039" cy="63" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M838 147 L826 123 L838 123 L838 123 L898 123 L966 147 L978 147 L1058 147" class="xh-tr" stroke="#DA1A5D"/><path d="M838 147 L826 123 L838 123 L838 123 L898 123 L966 147 L978 147 L1058 147" class="xh-run" stroke="#DA1A5D" style="animation-delay:5.75s"/><circle cx="1058" cy="147" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M877 29 L925 53 L937 53 L937 53 L997 53" class="xh-tr" stroke="#DA1A5D"/><path d="M877 29 L925 53 L937 53 L937 53 L997 53" class="xh-run" stroke="#DA1A5D" style="animation-delay:5.98s"/><circle cx="997" cy="53" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/><path d="M851 73 L879 97 L891 97 L951 97 L979 121 L991 121" class="xh-tr" stroke="#DA1A5D"/><path d="M851 73 L879 97 L891 97 L951 97 L979 121 L991 121" class="xh-run" stroke="#DA1A5D" style="animation-delay:6.21s"/><circle cx="991" cy="121" r="3.2" fill="none" stroke="#DA1A5D" stroke-width="1.5"/></svg>`;
/* v5.3.2: live motion on the summary banner — a light follows the pointer while the brand gradient flows; v5.3.4: a pulse line runs across it */
function xhMove(ev,el){const r=el.getBoundingClientRect();el.style.setProperty('--mx',((ev.clientX-r.left)/r.width*100).toFixed(1)+'%');el.style.setProperty('--my',((ev.clientY-r.top)/r.height*100).toFixed(1)+'%')}
