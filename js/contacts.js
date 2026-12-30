/* v5.5.0 Contacts: one card for every client contact, from client accounts (stakeholders) and from leads that have
   no account yet. Lead contacts are commercial, so they show only to roles that can read leads (Leadership, C-suite,
   account managers); account contacts show to every role that reads operational records. The same person (same e-mail,
   or same name at the same organisation) appears once, listing every place they belong to. */
const canContacts=()=>(typeof canReadOps==='function'&&canReadOps())||(typeof canLeadsRead==='function'&&canLeadsRead());
CFQ.contacts={q:'',product:''};
function contactsAll(){const out=new Map(),leadsOk=typeof canLeadsRead==='function'&&canLeadsRead(),ops=typeof canReadOps==='function'&&canReadOps();
  const key=(c,org)=>(c.email?String(c.email).trim().toLowerCase():(String(c.name||'').trim().toLowerCase()+'|'+String(org||'').trim().toLowerCase()));
  const add=(c,org,place)=>{if(!c||!(c.name||c.email))return;const k=key(c,org);let x=out.get(k);
    if(!x){x={name:c.name||'',role:c.position||c.role||'',email:c.email||'',phone:c.phone||c.mobile||'',org:org||'',primary:!!c.primary,places:[],products:new Set()};out.set(k,x)}
    else{x.role=x.role||c.position||c.role||'';x.phone=x.phone||c.phone||c.mobile||'';x.email=x.email||c.email||'';x.primary=x.primary||!!c.primary}
    if(!x.places.some(p=>p.go===place.go))x.places.push(place);(place.products||[]).forEach(p=>x.products.add(p))};
  if(ops)Object.values(typeof ACC!=='undefined'?ACC:{}).forEach(a=>{const es=typeof accEngs==='function'?accEngs(a.id):[];
    const prods=[...(a.products||[]),...es.flatMap(e=>e.products||[])];
    (a.stakeholders||[]).forEach(c=>add(c,a.name,{label:a.name,kind:L('Client account','حساب العميل'),go:`go('eng','acct','${a.id}')`,products:prods}))});
  if(leadsOk)(typeof LEADS!=='undefined'?LEADS:[]).forEach(l=>{const e=typeof engOfLead==='function'?engOfLead(l):null,a=e&&ACC[e.accountId];
    const place={label:l.org||'',kind:L('Lead','فرصة'),go:`go('lead','${l.id}')`,products:l.products||[]};
    (a?(a.stakeholders||[]):(l.contacts||[])).forEach(c=>add(c,l.org,place))});
  return [...out.values()].sort((x,y)=>(y.primary-x.primary)||x.name.localeCompare(y.name))}
function vContacts(){if(!canContacts())return `<div class="empty">${L('Contacts are not part of your access level.','جهات الاتصال ليست ضمن مستوى وصولك.')}</div>`;
  const all=contactsAll(),list=all.filter(c=>cfHit('contacts',[c.name,c.role,c.email,c.phone,c.org,...c.places.map(p=>p.label)].join(' '),[...c.products]));
  const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase();
  const card=c=>`<article class="ccard"><div class="ccard-h"><span class="cav">${esc(ini(c.name))}</span><div><b>${esc(c.name||c.email)}</b>${c.primary?` <span class="cprim">${L('Primary','رئيسي')}</span>`:''}<div class="small muted">${esc([c.role,c.org].filter(Boolean).join(' · '))}</div></div></div>
     <div class="ccard-l">${c.email?`<a href="mailto:${esc(c.email)}">✉ ${esc(c.email)}</a>`:''}${c.phone?`<a href="tel:${esc(String(c.phone).replace(/\s+/g,''))}">☎ ${esc(c.phone)}</a>`:''}${!c.email&&!c.phone?`<span class="small muted">${L('No e-mail or phone recorded','لا يوجد بريد أو هاتف مسجل')}</span>`:''}</div>
     <div class="ccard-p">${c.places.map(p=>`<button type="button" class="cplace" onclick="${p.go}"><i>${p.kind}</i> ${esc(p.label)}</button>`).join('')}</div></article>`;
  return `<div class="page-hd"><div><h1>${L('Contacts','جهات الاتصال')}</h1><p class="muted">${L('Every client contact in one place. Open a card\'s lead or account to edit it.','كل جهات اتصال العملاء في مكان واحد. افتح الفرصة أو الحساب في البطاقة لتعديلها.')}</p></div></div>
   ${clientsTabs('contacts')}
   ${cfBar('contacts',L('Search name, role, organisation, e-mail or phone…','ابحث بالاسم أو المنصب أو الجهة أو البريد أو الهاتف…'))}
   ${all.length?(list.length?`<div class="cgrid">${list.map(card).join('')}</div>`:`<div class="card empty">${L('No contacts match these filters.','لا توجد جهات اتصال تطابق هذه التصفية.')}</div>`):`<div class="card empty">${L('No contacts recorded yet. Add them on a lead (Overview → Contacts) or on a client account (Stakeholders).','لا توجد جهات اتصال مسجلة بعد. أضفها في الفرصة (نظرة عامة ← جهات الاتصال) أو في حساب العميل (أصحاب العلاقة).')}</div>`}`}
