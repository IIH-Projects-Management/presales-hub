/* ---- Rich text (v4.10.0, editor and full formatting in v5.1.0) ----
   Storage stays plain text with light marks; existing text and marks are read as they are and nothing is
   converted in bulk. Marks: **bold**, *italic*, [text](https://… or mailto:…) links, lines starting with
   "## " (heading) or "### " (subheading), "- " (bullets) and "1. " (numbers).
   Every narrative text box is a visual editor. The original <textarea> stays in the page, hidden, and remains
   the source of truth: the editor writes the marks back into it and fires the same input/change events, so
   every existing save, validation and permission check works unchanged. Boxes that hold one item per line
   (lists such as Scope & Vision items) keep one line per item and offer Bold, Italic and Link only.
   Read mode shows the marks through one sanitised renderer: text is escaped first; only b, i, a (http, https
   and mailto only, opened in a new tab), ul, ol, li and line blocks are produced.
   Exports: Word and PowerPoint keep bold, italics, headings, lists and links (docgen.js, leadership.js);
   CSV and copied text are plain ("text (link)"). */
const FMT_RX=/^\s*(?:[-•*]|\d{1,3}[.)]|#{2,3})\s+\S/m;
/* Links: only web and e-mail addresses are ever kept */
const SAFE_URL=/^(?:https?:\/\/[^\s<>"'`]+|mailto:[^\s<>"'`@]+@[^\s<>"'`]+)$/i;
function safeUrl(u){u=String(u||'').trim();if(/^www\./i.test(u))u='https://'+u;else if(/^[^\s@\/:]+@[^\s@\/]+\.[^\s@\/]+$/.test(u))u='mailto:'+u;return SAFE_URL.test(u)?u:''}
const INL_SRC=String.raw`\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s()<>"]+)\)|\*\*\*([^*\n]+?)\*\*\*|\*\*((?:[^*\n]|\*(?!\*))+?)\*\*|(?<![*\w])\*(?=[^\s*])((?:[^*\n]|\*\*[^*\n]+?\*\*)*?[^\s*])\*(?![*\w])`;
/* Text split into styled runs: [{t,b,i,href}] */
function inlRuns(s,st){st=st||{};s=String(s??'');const out=[],rx=new RegExp(INL_SRC,'g');let i=0,m;
  while((m=rx.exec(s))){if(m.index>i)out.push({...st,t:s.slice(i,m.index)});
    if(m[1]!==undefined){const u=safeUrl(m[2]);if(st.href||!u)out.push({...st,t:m[0]});else out.push(...inlRuns(m[1],{...st,href:u}))}
    else if(m[3]!==undefined)out.push(...inlRuns(m[3],{...st,b:true,i:true}));
    else if(m[4]!==undefined)out.push(...inlRuns(m[4],{...st,b:true}));
    else out.push(...inlRuns(m[5],{...st,i:true}));
    i=rx.lastIndex}
  if(i<s.length)out.push({...st,t:s.slice(i)});return out}
const hasInl=s=>inlRuns(s).some(r=>r.b||r.i||r.href);
const hasFmt=s=>{s=String(s||'');return FMT_RX.test(s)||hasInl(s)};
/* runs grouped by link, so a link with mixed styles stays one link */
function runGroups(rs){const g=[];rs.forEach(r=>{const l=g[g.length-1];if(l&&l.href===(r.href||''))l.rs.push(r);else g.push({href:r.href||'',rs:[r]})});return g}
function inlTxt(t){return runGroups(inlRuns(t)).map(g=>{const h=g.rs.map(r=>{let x=esc(r.t);if(r.i)x=`<i>${x}</i>`;if(r.b)x=`<b>${x}</b>`;return x}).join('');
  return g.href?`<a href="${esc(g.href)}" target="_blank" rel="noopener noreferrer">${h}</a>`:h}).join('')}
/* Plain text of one line: marks removed, a link shown as "text (address)" */
function runsPlain(s){return runGroups(inlRuns(s)).map(g=>{const t=g.rs.map(r=>r.t).join('');if(!g.href)return t;const a=g.href.replace(/^mailto:/i,'');return t.trim()===a||t.trim()===g.href?t:`${t} (${a})`}).join('')}
const HEAD_RX=/^\s*(#{2,3})\s+(.*)$/;
function fmtTxt(s){const lines=String(s??'').split(/\r?\n/);let out='',list=null;const close=()=>{if(list){out+=`</${list}>`;list=null}};
  for(const ln of lines){let m;
    if((m=ln.match(HEAD_RX))){close();out+=`<div class="${m[1].length===2?'fmt-h':'fmt-h3'}">${inlTxt(m[2])}</div>`}
    else if((m=ln.match(/^\s*[-•*]\s+(.*)$/))){if(list!=='ul'){close();out+='<ul class="fmt-l">';list='ul'}out+=`<li>${inlTxt(m[1])}</li>`}
    else if((m=ln.match(/^\s*(\d{1,3})[.)]\s+(.*)$/))){if(list!=='ol'){close();out+=`<ol class="fmt-l" start="${+m[1]}">`;list='ol'}out+=`<li>${inlTxt(m[2])}</li>`}
    else{close();out+=ln.trim()?`<div>${inlTxt(ln)}</div>`:'<div class="fmt-gap"></div>'}}
  close();return out}
function plainTxt(s){return String(s??'').split('\n').map(ln=>runsPlain(ln.replace(/^(\s*)#{2,3}\s+/,'$1').replace(/^(\s*)[-*]\s+/,'$1• '))).join('\n')}
/* Lists shown as "• " lines but other marks kept, for exports that render them themselves (Word, PowerPoint) */
function listTxt(s){return String(s??'').replace(/^(\s*)[-*]\s+/gm,'$1• ')}
function stripBullet(s){return String(s??'').replace(/^\s*(?:[-•*]|\d{1,3}[.)])\s+/,'')}
/* Kept for existing callers: styled runs, never empty */
function boldRuns(s){const r=inlRuns(s);return r.length?r:[{t:''}]}

/* A box whose input splits into one item per line (lists) keeps one line per item: no headings or lists */
function fmtListBox(ta){return /split\(/.test((ta.getAttribute('oninput')||'')+(ta.getAttribute('onchange')||''))||!!ta.closest('.pe-row')}

/* ---- editor: marks → editable HTML ---- */
function fmtEdHtml(s,lines1){const lines=String(s??'').split(/\r?\n/);let out='',list=null;const close=()=>{if(list){out+=`</${list}>`;list=null}};
  for(const ln of lines){let m;
    if(!lines1&&(m=ln.match(HEAD_RX))){close();const h=m[1].length===2?'h3':'h4';out+=`<${h}>${inlTxt(m[2])||'<br>'}</${h}>`}
    else if(!lines1&&(m=ln.match(/^\s*[-•*]\s+(.*)$/))){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${inlTxt(m[1])||'<br>'}</li>`}
    else if(!lines1&&(m=ln.match(/^\s*(\d{1,3})[.)]\s+(.*)$/))){if(list!=='ol'){close();out+=`<ol start="${+m[1]}">`;list='ol'}out+=`<li>${inlTxt(m[2])||'<br>'}</li>`}
    else{close();out+=`<div>${ln?inlTxt(ln):'<br>'}</div>`}}
  close();return out||'<div><br></div>'}
/* ---- editor: editable HTML → marks (text, bold, italics and safe links only; other markup is dropped) ---- */
const rtBold=el=>el.tagName==='B'||el.tagName==='STRONG'||(el.style&&(el.style.fontWeight==='bold'||+el.style.fontWeight>=600));
const rtItal=el=>el.tagName==='I'||el.tagName==='EM'||(el.style&&el.style.fontStyle==='italic');
const rtBlock=t=>/^(DIV|P|UL|OL|LI|H[1-6]|BLOCKQUOTE|PRE)$/.test(t);
function rtSegs(n,st,out){for(const c of n.childNodes){
    if(c.nodeType===3)out.push({...st,t:c.nodeValue.replace(/\u00a0/g,' ').replace(/[\r\n]+/g,' ')});
    else if(c.nodeType===1){const t=c.tagName;if(t==='BR'){out.push({t:'\n'});continue}if(/^(SCRIPT|STYLE)$/.test(t))continue;
      const s2={...st};if(rtBold(c))s2.b=true;if(rtItal(c))s2.i=true;if(t==='A'){const u=safeUrl(c.getAttribute('href'));if(u)s2.href=u}
      if(rtBlock(t)){out.push({t:'\n'});rtSegs(c,s2,out);out.push({t:'\n'})}else rtSegs(c,s2,out)}}
  return out}
const rtWrap=(t,m)=>{const x=t.match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?x[1]+m+x[2]+m+x[3]:t};
function segLine(rs){const merged=[];rs.forEach(r=>{if(!r.t)return;const l=merged[merged.length-1];if(l&&!!l.b===!!r.b&&!!l.i===!!r.i&&(l.href||'')===(r.href||''))l.t+=r.t;else merged.push({...r})});
  const clean=t=>t.replace(/\*+/g,''),ital=r=>r.i?rtWrap(clean(r.t),'*'):r.t;
  return runGroups(merged).map(g=>{let md='',k=0;const rs=g.rs;
    while(k<rs.length){if(rs[k].b){let j=k;while(j<rs.length&&rs[j].b)j++;md+=rtWrap(rs.slice(k,j).map(r=>r.i?rtWrap(clean(r.t),'*'):clean(r.t)).join(''),'**');k=j}else md+=ital(rs[k++])}
    if(!g.href)return md;const x=md.replace(/[\[\]]/g,'').match(/^(\s*)([\s\S]*?)(\s*)$/);return x[2]?`${x[1]}[${x[2]}](${g.href})${x[3]}`:md}).join('')}
function rtInline(n){const segs=rtSegs(n,{},[]),lines=[[]];segs.forEach(s=>{if(s.t==='\n')lines.push([]);else lines[lines.length-1].push(s)});return lines.map(segLine).join('\n')}
function serEd(root,lines1){const out=[];const pushText=s=>{const parts=s.split('\n');if(parts.length>1&&parts[parts.length-1]==='')parts.pop();parts.forEach(x=>out.push(x))};
  const block=n=>{let run=[];const flush=()=>{if(!run.length)return;const sp=document.createElement('span');run.forEach(x=>sp.appendChild(x.cloneNode(true)));pushText(rtInline(sp));run=[]};
    for(const c of [...n.childNodes]){const t=c.nodeType===1?c.tagName:'';
      if(t==='UL'||t==='OL'){flush();let k=+(c.getAttribute('start')||1);
        for(const li of c.children){if(li.tagName!=='LI')continue;const tx=rtInline(li).split('\n').map(x=>x.trim()).filter(Boolean).join(' ');
          out.push(lines1?tx:(t==='UL'?'- ':(k++)+'. ')+tx)}}
      else if(/^H[1-6]$/.test(t)){flush();const tx=rtInline(c).split('\n').map(x=>x.trim()).filter(Boolean).join(' ');
        out.push(lines1||!tx?tx:(/^H[1-3]$/.test(t)?'## ':'### ')+tx)}
      else if(t&&rtBlock(t)){flush();if([...c.children].some(x=>rtBlock(x.tagName)))block(c);else pushText(rtInline(c))}
      else run.push(c)}
    flush()};
  block(root);while(out.length&&!out[out.length-1].trim())out.pop();return out.map(x=>x.replace(/\s+$/,'')).join('\n')}

/* Link button / Ctrl+K: asks for the address; an empty answer removes the link */
function rtLink(ed,sync){const sel=getSelection();if(!sel.rangeCount||!ed.contains(sel.anchorNode)){ed.focus();return}
  const r=sel.getRangeAt(0).cloneRange(),n=sel.anchorNode,a=(n.nodeType===1?n:n.parentElement).closest('a');const cur=a&&ed.contains(a)?a.getAttribute('href'):'';
  const ans=prompt(L('Link address: a web address (https://…) or an e-mail. Leave empty to remove the link.','عنوان الرابط: عنوان موقع (https://…) أو بريد إلكتروني. اتركه فارغاً لإزالة الرابط.'),cur?cur.replace(/^mailto:/i,''):'https://');
  ed.focus();sel.removeAllRanges();sel.addRange(r);if(ans===null)return;
  const v=ans.trim();if(!v||v==='https://'){if(a&&ed.contains(a)){const rr=document.createRange();rr.selectNodeContents(a);sel.removeAllRanges();sel.addRange(rr);document.execCommand('unlink')}sync();return}
  const u=safeUrl(v);if(!u){toast(L('Use a web address starting with https:// or an e-mail address','استخدم عنوان موقع يبدأ بـ https:// أو بريداً إلكترونياً'));return}
  if(a&&ed.contains(a)&&r.collapsed)a.setAttribute('href',u);
  else if(r.collapsed)document.execCommand('insertHTML',false,`<a href="${esc(u)}">${esc(v)}</a>&#8203;`);
  else document.execCommand('createLink',false,u);
  sync()}

const TA_VALUE=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
function rtAttach(ta){if(ta.dataset.rt||ta.dataset.fmtBar||ta.readOnly||ta.disabled||ta.classList.contains('nofmt')||!ta.classList.contains('txt'))return;
  ta.dataset.rt='1';const lines1=fmtListBox(ta);
  const wrap=document.createElement('div');wrap.className='rt';
  const bar=document.createElement('div');bar.className='fmt-bar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label',L('Text formatting','تنسيق النص'));
  const b=(k,label,title)=>`<button type="button" tabindex="-1" data-fmt="${k}" title="${title}" aria-label="${title}">${label}</button>`;
  bar.innerHTML=b('b','<b>B</b>',L('Bold (Ctrl+B)','غامق (Ctrl+B)'))+b('i','<i>I</i>',L('Italic (Ctrl+I)','مائل (Ctrl+I)'))
    +(lines1?'':b('h','H1',L('Heading','عنوان'))+b('hs','H2',L('Subheading','عنوان فرعي'))+b('ul','•&#8202;≡',L('Bullet list','قائمة نقطية'))+b('ol','1.≡',L('Numbered list','قائمة مرقمة')))
    +b('a','🔗',L('Link (Ctrl+K)','رابط (Ctrl+K)'));
  const ed=document.createElement('div');ed.className='rt-ed';ed.contentEditable='true';ed.spellcheck=true;
  ed.setAttribute('role','textbox');ed.setAttribute('aria-multiline','true');
  const lab=ta.getAttribute('aria-label')||ta.placeholder||(ta.closest('.field')?.querySelector('label')?.textContent||'');if(lab)ed.setAttribute('aria-label',lab.trim());
  ed.dir=ta.getAttribute('dir')||'auto';if(ta.placeholder)ed.dataset.ph=ta.placeholder;
  const rows=+ta.getAttribute('rows')||3;ed.style.minHeight=(rows*1.55+0.9)+'em';
  if(ta.getAttribute('style'))ed.setAttribute('style',ta.getAttribute('style').replace(/(^|;)\s*(height|min-height|resize)\s*:[^;]*/gi,'')+';min-height:'+ed.style.minHeight);
  ed.innerHTML=fmtEdHtml(TA_VALUE.get.call(ta),lines1);const ph=()=>ed.classList.toggle('is-empty',!ed.textContent.trim()&&!ed.querySelector('li'));ph();
  let last=TA_VALUE.get.call(ta),atFocus=last,src=last,base=serEd(ed,lines1);
  const sync=()=>{let v=serEd(ed,lines1).replace(/\u200b/g,'');if(v===base)v=src;if(v!==last){last=v;TA_VALUE.set.call(ta,v);ta.dispatchEvent(new Event('input',{bubbles:true}))}};
  try{Object.defineProperty(ta,'value',{configurable:true,get(){return TA_VALUE.get.call(ta)},set(v){TA_VALUE.set.call(ta,v);const nv=TA_VALUE.get.call(ta);if(nv!==last){last=nv;ed.innerHTML=fmtEdHtml(nv,lines1);src=nv;base=serEd(ed,lines1);ph()}}})}catch(e){}
  ta.focus=()=>ed.focus();
  ed.addEventListener('input',()=>{sync();ph()});
  ed.addEventListener('focus',()=>{atFocus=last;wrap.classList.add('on')});
  ed.addEventListener('blur',()=>{wrap.classList.remove('on');sync();if(last!==atFocus){atFocus=last;ta.dispatchEvent(new Event('change',{bubbles:true}))}});
  ed.addEventListener('paste',e=>{e.preventDefault();const t=((e.clipboardData||window.clipboardData).getData('text/plain')||'').replace(/\r\n?/g,'\n');
    const sel=getSelection();if(!sel.rangeCount||!ed.contains(sel.anchorNode)){ed.focus()}const r=sel.getRangeAt(0);r.deleteContents();const fr=document.createDocumentFragment();let lastN=null;
    t.split('\n').forEach((ln,i)=>{if(i)fr.appendChild(document.createElement('br'));lastN=document.createTextNode(ln);fr.appendChild(lastN)});
    r.insertNode(fr);if(lastN){const r2=document.createRange();r2.setStartAfter(lastN);r2.collapse(true);sel.removeAllRanges();sel.addRange(r2)}sync();ph()});
  ed.addEventListener('drop',e=>{e.preventDefault()});
  ed.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&(e.ctrlKey||e.metaKey)){const u=safeUrl(a.getAttribute('href'));if(u)window.open(u,'_blank','noopener')}});
  ed.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey){if(/^u$/i.test(e.key))e.preventDefault();else if(/^k$/i.test(e.key)){e.preventDefault();rtLink(ed,sync)}}});
  bar.addEventListener('mousedown',e=>e.preventDefault());
  bar.addEventListener('click',e=>{const k=e.target.closest('[data-fmt]');if(!k)return;const f=k.dataset.fmt;ed.focus();try{document.execCommand('styleWithCSS',false,false)}catch(x){}
    if(f==='a'){rtLink(ed,sync);return}
    if(f==='h'||f==='hs'){const tag=f==='h'?'H3':'H4',n=getSelection().anchorNode,cur=n&&(n.nodeType===1?n:n.parentElement).closest('h1,h2,h3,h4,h5,h6');
      document.execCommand('formatBlock',false,cur&&ed.contains(cur)&&cur.tagName===tag?'<div>':'<'+tag.toLowerCase()+'>');sync();return}
    document.execCommand(f==='b'?'bold':f==='i'?'italic':f==='ul'?'insertUnorderedList':'insertOrderedList');sync()});
  wrap.append(bar,ed);ta.parentNode.insertBefore(wrap,ta);ta.classList.add('rt-src');ta.setAttribute('aria-hidden','true');ta.tabIndex=-1}

/* Read mode: text-only elements that keep line breaks (or are marked .ro / .fmt) are shown formatted;
   in mixed elements (a label next to text), **bold** inside plain text nodes is shown bold */
function fmtShow(el){if(el.dataset.fmtDone||el.childElementCount||el.closest('textarea,input,select,script,style,.nofmt,pre,.rt'))return;
  const t=el.textContent,box=el.classList.contains('ro')||el.classList.contains('fmt');if(!(hasFmt(t)||(box&&t.includes('\n'))))return;
  if(!(box||/pre/.test(getComputedStyle(el).whiteSpace)))return;
  el.dataset.fmtDone='1';el.innerHTML=fmtTxt(t);el.classList.add('fmt-on')}
function fmtInlineNodes(el){if(!el.childElementCount||el.closest('textarea,input,select,script,style,.nofmt,pre,.rt,[contenteditable]'))return;
  [...el.childNodes].forEach(n=>{if(n.nodeType===3&&hasInl(n.nodeValue)){const sp=document.createElement('span');sp.innerHTML=inlTxt(n.nodeValue);n.replaceWith(sp)}})}
function fmtScan(root){if(!root||root.nodeType!==1)return;
  (root.tagName==='TEXTAREA'?[root]:root.querySelectorAll('textarea')).forEach(rtAttach);
  [root,...root.querySelectorAll('*')].forEach(el=>{if(el.childElementCount===0&&el.firstChild)fmtShow(el);else if(el.childElementCount)fmtInlineNodes(el)})}
let _fmtQ=new Set(),_fmtT=0;
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)_fmtQ.add(n);else if(n.parentElement)_fmtQ.add(n.parentElement)}));
  if(!_fmtT)_fmtT=requestAnimationFrame(()=>{_fmtT=0;const q=[..._fmtQ];_fmtQ.clear();q.forEach(n=>n.isConnected&&!n.closest('.rt-ed')&&fmtScan(n))})}).observe(document.documentElement,{childList:true,subtree:true});
/* Is someone typing in a text field or editor? (used before automatic re-renders) */
function isTyping(scope){const a=document.activeElement;return !!(a&&(a.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(a.tagName))&&(!scope||a.closest(scope)))}
