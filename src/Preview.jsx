import React,{useRef,useState,useEffect} from 'react';

export function extractHTML(text){
  const fence=text.match(/```(?:html|htm)\s*\n([\s\S]*?)```/i);
  if(fence)return fence[1];
  if(/<!doctype html|<html[\s>]/i.test(text))return text.slice(text.search(/<!doctype html|<html[\s>]/i)).trim();
  return '';
}

export default function Preview({html,onChange}){
  const frame=useRef(null), cleanup=useRef(null), guidesRef=useRef(true);
  const [guides,setGuides]=useState(true), [loaded,setLoaded]=useState(0);
  useEffect(()=>{guidesRef.current=guides;},[guides]);
  useEffect(()=>{
    const iframe=frame.current, doc=iframe?.contentDocument;
    if(!doc?.body)return;
    const nodes=[...doc.querySelectorAll('main,section,article,aside,header,footer,nav,div,button,img')].filter(el=>el.getBoundingClientRect().width>20&&el.getBoundingClientRect().height>15);
    const style=doc.createElement('style');
    style.textContent='[data-ym-guide]{outline:1px dashed #64aaff99!important;outline-offset:-1px!important;cursor:crosshair!important} [data-ym-selected]{outline:2px solid #62adff!important;outline-offset:-2px!important}';
    doc.head.appendChild(style);
    const overlay=doc.createElement('div');
    overlay.setAttribute('data-ym-overlay','');
    overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647';
    doc.body.appendChild(overlay);
    let selected=null, drag=null;
    const handles=[];
    const mark=()=>{nodes.forEach(n=>{if(guides)n.setAttribute('data-ym-guide','');else n.removeAttribute('data-ym-guide');});};
    function place(){
      overlay.replaceChildren();handles.length=0;
      if(!guides||!selected)return;
      const r=selected.getBoundingClientRect();
      for(const edge of ['left','right','top','bottom']){
        const h=doc.createElement('div');h.setAttribute('data-ym-overlay','');
        const vertical=edge==='left'||edge==='right';
        h.style.cssText='position:absolute;pointer-events:auto;background:#62adff;touch-action:none;cursor:'+(vertical?'ew-resize':'ns-resize')+';'+(vertical?'width:6px;height:28px;top:'+(r.top+r.height/2-14)+'px;left:'+((edge==='left'?r.left:r.right)-3)+'px':'height:6px;width:28px;left:'+(r.left+r.width/2-14)+'px;top:'+((edge==='top'?r.top:r.bottom)-3)+'px');
        h.addEventListener('pointerdown',e=>{
          e.preventDefault();e.stopPropagation();
          const rect=selected.getBoundingClientRect();
          drag={edge,x:e.clientX,y:e.clientY,w:rect.width,h:rect.height,el:selected};
          h.setPointerCapture(e.pointerId);
        });
        overlay.appendChild(h);handles.push(h);
      }
    }
    function choose(e){
      if(!guides||e.target.closest('[data-ym-overlay]'))return;
      const n=e.target.closest('main,section,article,aside,header,footer,nav,div,button,img');
      if(!n||n===doc.body)return;
      e.preventDefault();e.stopPropagation();
      selected?.removeAttribute('data-ym-selected');selected=n;n.setAttribute('data-ym-selected','');place();
    }
    function move(e){
      if(!drag)return;
      const {edge,x,y,w,h,el}=drag;
      el.style.boxSizing='border-box';
      if(edge==='left'||edge==='right')el.style.width=Math.max(24,w+(e.clientX-x)*(edge==='left'?-1:1))+'px';
      else el.style.height=Math.max(24,h+(e.clientY-y)*(edge==='top'?-1:1))+'px';
      place();
    }
    function end(){
      if(!drag)return;drag=null;
      const clone=doc.documentElement.cloneNode(true);
      clone.querySelectorAll('[data-ym-overlay]').forEach(n=>n.remove());
      clone.querySelectorAll('[data-ym-guide],[data-ym-selected]').forEach(n=>{n.removeAttribute('data-ym-guide');n.removeAttribute('data-ym-selected');});
      // Remove the editor stylesheet, leaving only the user's HTML.
      clone.querySelectorAll('style').forEach(n=>{if(n.textContent===style.textContent)n.remove();});
      onChange('<!doctype html>\n'+clone.outerHTML);
    }
    doc.addEventListener('click',choose,true);
    doc.addEventListener('pointermove',move);
    doc.addEventListener('pointerup',end);
    doc.addEventListener('pointercancel',end);
    doc.addEventListener('scroll',place,true);
    iframe.contentWindow.addEventListener('resize',place);
    mark();place();
    return ()=>{doc.removeEventListener('click',choose,true);doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerup',end);doc.removeEventListener('pointercancel',end);doc.removeEventListener('scroll',place,true);iframe.contentWindow?.removeEventListener('resize',place);overlay.remove();style.remove();};
  },[loaded,guides,onChange]);
  return <div className="preview-canvas">
    {html?<iframe ref={frame} title="HTML preview" sandbox="allow-same-origin" srcDoc={html} onLoad={()=>setLoaded(n=>n+1)}/>:<div className="preview-empty">Belum ada HTML untuk ditampilkan.</div>}
    {html&&<button className="guide-toggle" onClick={()=>setGuides(v=>!v)}>{guides?'Hide guides':'Show guides'}</button>}
  </div>;
}
