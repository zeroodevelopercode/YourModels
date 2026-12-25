import React,{useRef,useState,useEffect} from 'react';

export function extractHTML(text){
  const fence=text.match(/```(?:html|htm)\s*\n([\s\S]*?)```/i);
  if(fence)return fence[1];
  if(/<!doctype html|<html[\s>]/i.test(text))return text.slice(text.search(/<!doctype html|<html[\s>]/i)).trim();
  return '';
}

export default function Preview({html,onChange}){
  const frame=useRef(null), initial=useRef(html), change=useRef(onChange), api=useRef(null);
  const [guides,setGuides]=useState(true);
  useEffect(()=>{change.current=onChange;},[onChange]);
  useEffect(()=>{api.current?.toggle(guides);},[guides]);
  useEffect(()=>()=>api.current?.dispose(),[]);
  function setup(){
    api.current?.dispose();
    const iframe=frame.current, doc=iframe?.contentDocument, win=iframe?.contentWindow;
    if(!doc?.body)return;
    const style=doc.createElement('style');
    style.textContent='[data-ym-guide]{outline:1px dashed #64aaff88!important;outline-offset:-1px!important} [data-ym-selected]{outline:2px solid #62adff!important;outline-offset:-2px!important}';
    doc.head.appendChild(style);
    const overlay=doc.createElement('div');
    overlay.setAttribute('data-ym-overlay','');
    overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647';
    doc.documentElement.appendChild(overlay);
    let enabled=guides, selected=null, drag=null;
    const nodes=[...doc.querySelectorAll('main,section,article,aside,header,footer,nav,div,button,img')].filter(n=>!n.closest('[data-ym-overlay]')&&n.getBoundingClientRect().width>20&&n.getBoundingClientRect().height>15);
    const handles={};
    for(const edge of ['left','right','top','bottom']){
      const h=doc.createElement('div');
      h.style.cssText='position:absolute;pointer-events:auto;background:#62adff;border-radius:8px;touch-action:none;';
      h.addEventListener('pointerdown',e=>{
        if(!selected)return;
        e.preventDefault();e.stopPropagation();
        const r=selected.getBoundingClientRect();
        drag={edge,x:e.clientX,y:e.clientY,w:r.width,h:r.height,el:selected,id:e.pointerId};
        h.setPointerCapture(e.pointerId);
      });
      overlay.appendChild(h);handles[edge]=h;
    }
    function place(){
      const show=enabled&&selected;
      overlay.style.display=show?'block':'none';
      if(!show)return;
      const r=selected.getBoundingClientRect();
      for(const [edge,h] of Object.entries(handles)){
        const vertical=edge==='left'||edge==='right';
        h.style.cssText='position:absolute;pointer-events:auto;background:#62adff;border-radius:8px;touch-action:none;cursor:'+(vertical?'ew-resize':'ns-resize')+';'+(vertical?'width:10px;height:32px;top:'+(r.top+r.height/2-16)+'px;left:'+((edge==='left'?r.left:r.right)-5)+'px':'height:10px;width:32px;left:'+(r.left+r.width/2-16)+'px;top:'+((edge==='top'?r.top:r.bottom)-5)+'px');
      }
    }
    function toggle(v){
      enabled=v;
      nodes.forEach(n=>v?n.setAttribute('data-ym-guide',''):n.removeAttribute('data-ym-guide'));
      if(!v)selected?.removeAttribute('data-ym-selected');
      else selected?.setAttribute('data-ym-selected','');
      place();
    }
    function choose(e){
      if(!enabled||e.target.closest('[data-ym-overlay]'))return;
      const n=e.target.closest('main,section,article,aside,header,footer,nav,div,button,img');
      if(!n||n===doc.body)return;
      e.preventDefault();e.stopPropagation();
      selected?.removeAttribute('data-ym-selected');selected=n;n.setAttribute('data-ym-selected','');place();
    }
    function move(e){
      if(!drag||e.pointerId!==drag.id)return;
      const {edge,x,y,w,h,el}=drag;
      el.style.boxSizing='border-box';
      if(edge==='left'||edge==='right'){
        el.style.minWidth='0';el.style.maxWidth='none';el.style.flexShrink='0';
        el.style.width=Math.max(24,w+(e.clientX-x)*(edge==='left'?-1:1))+'px';
      }else{
        el.style.minHeight='0';el.style.maxHeight='none';
        el.style.height=Math.max(24,h+(e.clientY-y)*(edge==='top'?-1:1))+'px';
      }
      place();
    }
    function end(e){
      if(!drag||e.pointerId!==drag.id)return;
      drag=null;
      const clone=doc.documentElement.cloneNode(true);
      clone.querySelectorAll('[data-ym-overlay]').forEach(n=>n.remove());
      clone.querySelectorAll('[data-ym-guide],[data-ym-selected]').forEach(n=>{n.removeAttribute('data-ym-guide');n.removeAttribute('data-ym-selected');});
      clone.querySelectorAll('style').forEach(n=>{if(n.textContent===style.textContent)n.remove();});
      change.current('<!doctype html>\\n'+clone.outerHTML);
    }
    doc.addEventListener('click',choose,true);
    doc.addEventListener('pointermove',move);
    doc.addEventListener('pointerup',end);
    doc.addEventListener('pointercancel',end);
    doc.addEventListener('scroll',place,true);
    win.addEventListener('resize',place);
    api.current={toggle,dispose:()=>{doc.removeEventListener('click',choose,true);doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerup',end);doc.removeEventListener('pointercancel',end);doc.removeEventListener('scroll',place,true);win.removeEventListener('resize',place);overlay.remove();style.remove();nodes.forEach(n=>{n.removeAttribute('data-ym-guide');n.removeAttribute('data-ym-selected');});}};
    toggle(enabled);
  }
  return <div className="preview-canvas">
    {initial.current?<iframe ref={frame} title="HTML preview" sandbox="allow-same-origin" srcDoc={initial.current} onLoad={setup}/>:<div className="preview-empty">Belum ada HTML untuk ditampilkan.</div>}
    {initial.current&&<button className="guide-toggle" aria-label={guides?'Sembunyikan garis':'Tampilkan garis'} aria-pressed={guides} onClick={()=>setGuides(v=>!v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{!guides&&<path d="m3 3 18 18"/>}</svg></button>}
  </div>;
}
