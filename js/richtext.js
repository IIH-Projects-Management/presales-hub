/* ---- Text formatting in input boxes (v4.10.0) ----
   Typed text stays plain, with three light marks: **bold**, lines starting with "- " (bullets)
   and lines starting with "1. " (numbers). A small bar above every text box adds them, Ctrl/Cmd+B makes bold.
   Saved text is shown formatted wherever it is displayed; exports use plainTxt() so no marks show. */
const FMT_RX=/\*\*[^*\n]+?\*\*|^\s*(?:[-•*]|\d{1,3}[.)])\s+\S/m;
const hasFmt=s=>FMT_RX.test(String(s||''));
const inlTxt=t=>esc(t).replace(/\*\*([^*\n]+?)\*\*/g,'<b>$1</b>');
function fmtTxt(s){const lines=String(s??'').split(/\r?\n/);let out='',list=null;const close=()=>{if(list){out+=`</${list}>`;list=null}};
  for(const ln of lines){let m;
    if((m=ln.match(/^\s*[-•*]\s+(.*)$/))){if(list!=='ul'){close();out+='<ul class="fmt-l">';list='ul'}out+=`<li>${inlTxt(m[1])}</li>`}
    else if((m=ln.match(/^\s*(\d{1,3})[.)]\s+(.*)$/))){if(list!=='ol'){close();out+=`<ol class="fmt-l" start="${+m[1]}">`;list='ol'}out+=`<li>${inlTxt(m[2])}</li>`}
    else{close();out+=ln.trim()?`<div>${inlTxt(ln)}</div>`:'<div class="fmt-gap"></div>'}}
  close();return out}
function plainTxt(s){return String(s??'').replace(/\*\*([^*\n]+?)\*\*/g,'$1').replace(/^(\s*)[-*]\s+/gm,'$1• ')}
function stripBullet(s){return String(s??'').replace(/^\s*(?:[-•*]|\d{1,3}[.)])\s+/,'')}

/* Toolbar: one per text box. A box whose input splits into one item per line (lists) gets Bold only. */
function fmtListBox(ta){return /split\(/.test(ta.getAttribute('oninput')||'')||!!ta.closest('.pe-row')}
function fmtBar(ta){if(ta.dataset.fmtBar||ta.readOnly||ta.disabled||ta.classList.contains('nofmt')||!ta.classList.contains('txt'))return;
  ta.dataset.fmtBar='1';const bar=document.createElement('div');bar.className='fmt-bar';bar.setAttribute('role','toolbar');
  const b=(k,label,title)=>`<button type="button" tabindex="-1" data-fmt="${k}" title="${title}" aria-label="${title}">${label}</button>`;
  bar.innerHTML=b('b','<b>B</b>',L('Bold (Ctrl+B)','غامق (Ctrl+B)'))+(fmtListBox(ta)?'':b('ul','•&#8202;≡',L('Bullet list','قائمة نقطية'))+b('ol','1.≡',L('Numbered list','قائمة مرقمة')));
  bar.addEventListener('mousedown',e=>e.preventDefault());
  bar.addEventListener('click',e=>{const k=e.target.closest('[data-fmt]');if(k)fmtApply(ta,k.dataset.fmt)});
  ta.parentNode.insertBefore(bar,ta)}
function fmtApply(ta,k){const v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;let nv,ns,ne;
  if(k==='b'){const sel=v.slice(s,e);
    if(sel.startsWith('**')&&sel.endsWith('**')&&sel.length>4){nv=v.slice(0,s)+sel.slice(2,-2)+v.slice(e);ns=s;ne=e-4}
    else if(v.slice(s-2,s)==='**'&&v.slice(e,e+2)==='**'){nv=v.slice(0,s-2)+sel+v.slice(e+2);ns=s-2;ne=e-2}
    else{const t=sel||L('bold text','نص غامق');nv=v.slice(0,s)+'**'+t+'**'+v.slice(e);ns=s+2;ne=ns+t.length}}
  else{const ls=v.lastIndexOf('\n',s-1)+1,le0=v.indexOf('\n',Math.max(e-(e>s&&v[e-1]==='\n'?1:0),s)),le=le0<0?v.length:le0;
    const lines=v.slice(ls,le).split('\n'),rx=k==='ul'?/^\s*[-•*]\s+/:/^\s*\d{1,3}[.)]\s+/;
    const on=lines.filter(x=>x.trim()).every(x=>rx.test(x));let n=0;
    const out=lines.map(x=>{if(!x.trim())return x;const bare=stripBullet(x);return on?bare:(k==='ul'?'- ':`${++n}. `)+bare}).join('\n');
    nv=v.slice(0,ls)+out+v.slice(le);ns=ls;ne=ls+out.length}
  ta.value=nv;ta.focus();ta.setSelectionRange(ns,ne);ta.dispatchEvent(new Event('input',{bubbles:true}))}
document.addEventListener('keydown',e=>{const ta=e.target;if(ta&&ta.tagName==='TEXTAREA'&&ta.dataset.fmtBar&&(e.ctrlKey||e.metaKey)&&!e.altKey&&(e.key==='b'||e.key==='B')){e.preventDefault();fmtApply(ta,'b')}
  /* Enter inside a list continues it; Enter on an empty item ends the list */
  if(ta&&ta.tagName==='TEXTAREA'&&ta.dataset.fmtBar&&e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&ta.selectionStart===ta.selectionEnd&&!fmtListBox(ta)){
    const v=ta.value,p=ta.selectionStart,ls=v.lastIndexOf('\n',p-1)+1,line=v.slice(ls,p),m=line.match(/^(\s*)(?:([-•*])|(\d{1,3})([.)]))\s+(.*)$/);if(!m)return;e.preventDefault();
    if(!m[5].trim()){ta.value=v.slice(0,ls)+v.slice(p);ta.setSelectionRange(ls,ls)}
    else{const nx='\n'+m[1]+(m[2]?m[2]+' ':(+m[3]+1)+m[4]+' ');ta.value=v.slice(0,p)+nx+v.slice(p);ta.setSelectionRange(p+nx.length,p+nx.length)}
    ta.dispatchEvent(new Event('input',{bubbles:true}))}});

/* Display: text-only elements that keep line breaks (or are marked .ro / .fmt) are shown formatted */
function fmtShow(el){if(el.dataset.fmtDone||el.childElementCount||el.closest('textarea,input,select,script,style,.nofmt,pre'))return;
  const t=el.textContent,box=el.classList.contains('ro')||el.classList.contains('fmt');if(!(hasFmt(t)||(box&&t.includes('\n'))))return;
  if(!(box||/pre/.test(getComputedStyle(el).whiteSpace)))return;
  el.dataset.fmtDone='1';el.innerHTML=fmtTxt(t);el.classList.add('fmt-on')}
function fmtScan(root){if(!root||root.nodeType!==1)return;
  (root.tagName==='TEXTAREA'?[root]:root.querySelectorAll('textarea')).forEach(fmtBar);
  [root,...root.querySelectorAll('*')].forEach(el=>{if(el.childElementCount===0&&el.firstChild)fmtShow(el)})}
let _fmtQ=new Set(),_fmtT=0;
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)_fmtQ.add(n);else if(n.parentElement)_fmtQ.add(n.parentElement)}));
  if(!_fmtT)_fmtT=requestAnimationFrame(()=>{_fmtT=0;const q=[..._fmtQ];_fmtQ.clear();q.forEach(n=>n.isConnected&&fmtScan(n))})}).observe(document.documentElement,{childList:true,subtree:true});
