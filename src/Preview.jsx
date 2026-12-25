import React,{useRef,useState,useEffect} from 'react';
import {CodeSheet} from './CodeSheet.jsx';

const paths={
 plus:'M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32V224H48c-17.7 0-32 14.3-32 32s14.3 32 32 32H192V432c0 17.7 14.3 32 32 32s32-14.3 32-32V288H400c17.7 0 32-14.3 32-32s-14.3-32-32-32H256V80z',
 close:'M135.5 114.6c-9.4-9.4-24.6-9.4-33.9 0s-9.4 24.6 0 33.9L209.1 256 101.6 363.5c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0L243 289.9 350.5 397.4c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9L276.9 256 384.4 148.5c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0L243 222.1 135.5 114.6z',
 code:'M152.5 112.5c11.2 10.6 11.7 28.3 1 39.5L55.3 256l98.2 104c10.6 11.2 10.2 28.9-1 39.5s-28.9 10.2-39.5-1L0 278c-10.2-11.1-10.2-32.9 0-44l113-120.5c10.6-11.2 28.3-11.7 39.5-1zM359.5 112.5c11.2-10.6 28.9-10.2 39.5 1l113 120.5c10.2 11.1 10.2 32.9 0 44L399 398.5c-10.6 11.2-28.3 11.7-39.5 1s-11.7-28.3-1-39.5l98.2-104-98.2-104c-10.6-11.2-10.2-28.9 1-39.5zM323 64c14.8 4.6 23.1 20.3 18.5 35.1l-96 320c-4.6 14.8-20.3 23.1-35.1 18.5s-23.1-20.3-18.5-35.1l96-320c4.6-14.8 20.3-23.1 35.1-18.5z',
 color:'M256 16C123.5 16 16 123.5 16 256s107.5 240 240 240c30.9 0 56-25.1 56-56 0-14.5-5.5-27.8-14.6-37.7-4.5-4.9-7.4-11.4-7.4-18.6 0-15.3 12.4-27.7 27.7-27.7H360c75.1 0 136-60.9 136-136C496 109.6 388.5 16 256 16zM112 280a32 32 0 1 1 0-64 32 32 0 1 1 0 64zm64-112a32 32 0 1 1 0-64 32 32 0 1 1 0 64zm112-16a32 32 0 1 1 0-64 32 32 0 1 1 0 64zm96 80a32 32 0 1 1 0-64 32 32 0 1 1 0 64z',
 font:'M240 32h32c12 0 22 8 26 19l140 384h24c15 0 28 13 28 28s-13 28-28 28H344c-15 0-28-13-28-28s13-28 28-28h34l-33-91H167l-33 91h34c15 0 28 13 28 28s-13 28-28 28H50c-15 0-28-13-28-28s13-28 28-28h24L214 51c4-11 14-19 26-19zm16 93-69 163h138z',
 grid:'M64 32C28.7 32 0 60.7 0 96v128h224V32H64zm192 0v192h256V96c0-35.3-28.7-64-64-64H256zM0 256v160c0 35.3 28.7 64 64 64h160V256H0zm256 0v224h192c35.3 0 64-28.7 64-64V256H256z',
 eye:'M256 64C142 64 50 132 2 232c-3 7-3 15 0 22 48 100 140 168 254 168s206-68 254-168c3-7 3-15 0-22C462 132 370 64 256 64zm0 288a112 112 0 1 1 0-224 112 112 0 1 1 0 224z'
};
function ToolIcon({name}){return <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d={paths[name]}/></svg>;}

export function extractHTML(text){
  const fence=text.match(/```(?:html|htm)\s*\n([\s\S]*?)```/i);
  if(fence)return fence[1];
  if(/<!doctype html|<html[\s>]/i.test(text))return text.slice(text.search(/<!doctype html|<html[\s>]/i)).trim();
  return '';
}

export default function Preview({html,onChange}){
  const frame=useRef(null), initial=useRef(html), change=useRef(onChange), api=useRef(null), last=useRef(html);
  const [guides,setGuides]=useState(true),[menu,setMenu]=useState(false),[editor,setEditor]=useState(false),[color,setColor]=useState('#ffffff'),[picker,setPicker]=useState(false),[mode,setMode]=useState(false),[target,setTarget]=useState(null),[notice,setNotice]=useState(false);
  const modeRef=useRef(false), targetRef=useRef(null); const [revision,setRevision]=useState(0);
  function finishColor(ok){if(ok&&targetRef.current){targetRef.current.style.backgroundColor=color;api.current?.save();}setTarget(null);targetRef.current=null;setMode(false);modeRef.current=false;}
  useEffect(()=>{change.current=onChange;},[onChange]);
  useEffect(()=>{
    if(html!==last.current){last.current=html;initial.current=html;setRevision(v=>v+1);}
  },[html]);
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
    const nodes=[...doc.querySelectorAll('main,section,article,aside,header,footer,nav,div,button,img,p,h1,h2,h3,h4,span,a,input,label,li')].filter(n=>!n.closest('[data-ym-overlay]')&&n.getBoundingClientRect().width>20&&n.getBoundingClientRect().height>15);
    const handles={};
    for(const edge of ['left','right','top','bottom']){
      const h=doc.createElement('div');
      h.style.cssText='position:absolute;pointer-events:auto;background:#62adff;border-radius:8px;touch-action:none;';
      h.addEventListener('pointerdown',e=>{
        if(!selected)return;
        e.preventDefault();e.stopPropagation();
        const r=selected.getBoundingClientRect();
        drag={edge,x:e.clientX,y:e.clientY,w:r.width,h:r.height,el:selected,id:e.pointerId,dx:Number(selected.dataset.ymDx||0),dy:Number(selected.dataset.ymDy||0),sx:Number(selected.dataset.ymSx||1),sy:Number(selected.dataset.ymSy||1)};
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
      if((!enabled&&!modeRef.current)||e.target.closest('[data-ym-overlay]'))return;
      if(modeRef.current){e.preventDefault();e.stopPropagation();const n=e.target===doc.documentElement?doc.body:e.target;targetRef.current=n;setTarget(n.tagName.toLowerCase()==='body'?'background':n.tagName.toLowerCase());return;}
      const n=e.target.closest('main,section,article,aside,header,footer,nav,div,button,img');
      if(!n||n===doc.body)return;
      e.preventDefault();e.stopPropagation();
      selected?.removeAttribute('data-ym-selected');selected=n;n.setAttribute('data-ym-selected','');place();
    }
    function startMove(e){
      if(!enabled||!selected||!selected.contains(e.target)||e.target.closest('[data-ym-overlay]')||e.button!==0)return;
      const r=selected.getBoundingClientRect();
      drag={edge:'move',x:e.clientX,y:e.clientY,w:r.width,h:r.height,el:selected,id:e.pointerId,dx:Number(selected.dataset.ymDx||0),dy:Number(selected.dataset.ymDy||0),sx:Number(selected.dataset.ymSx||1),sy:Number(selected.dataset.ymSy||1)};
      selected.setPointerCapture(e.pointerId);
    }
    function move(e){
      if(!drag||e.pointerId!==drag.id)return;
      const {edge,x,y,w,h,el}=drag;
      // Resize visually without reflowing neighboring grid or flex items.
      const dx=e.clientX-x, dy=e.clientY-y;
      const sx=drag.sx||1, sy=drag.sy||1;
      let nw=w, nh=h, tx=drag.dx, ty=drag.dy;
      if(edge==='move'){
        el.style.translate=(drag.dx+dx)+'px '+(drag.dy+dy)+'px';
        el.dataset.ymDx=drag.dx+dx;el.dataset.ymDy=drag.dy+dy;place();return;
      }
      if(edge==='left'||edge==='right'){
        nw=Math.max(24,w+dx*(edge==='left'?-1:1));
        if(edge==='left')tx+=w-nw;
      }else{
        nh=Math.max(24,h+dy*(edge==='top'?-1:1));
        if(edge==='top')ty+=h-nh;
      }
      el.style.transformOrigin='top left';
      el.style.translate=tx+'px '+ty+'px';
      el.style.scale=(sx*nw/w)+' '+(sy*nh/h);
      Object.assign(el.dataset,{ymDx:tx,ymDy:ty,ymSx:sx*nw/w,ymSy:sy*nh/h});
      place();
    }
    function end(e){
      if(!drag||e.pointerId!==drag.id)return;
      drag=null; save();
    }
    function save(){
      const clone=doc.documentElement.cloneNode(true);
      clone.querySelectorAll('[data-ym-overlay]').forEach(n=>n.remove());
      clone.querySelectorAll('[data-ym-guide],[data-ym-selected]').forEach(n=>{n.removeAttribute('data-ym-guide');n.removeAttribute('data-ym-selected');});
      clone.querySelectorAll('style').forEach(n=>{if(n.textContent===style.textContent)n.remove();});
      const next='<!doctype html>\\n'+clone.outerHTML;last.current=next;change.current(next);
    }
    doc.addEventListener('pointerdown',startMove,true);
    doc.addEventListener('click',choose,true);
    doc.addEventListener('pointermove',move);
    doc.addEventListener('pointerup',end);
    doc.addEventListener('pointercancel',end);
    doc.addEventListener('scroll',place,true);
    win.addEventListener('resize',place);
    api.current={toggle,save,dispose:()=>{doc.removeEventListener('pointerdown',startMove,true);doc.removeEventListener('click',choose,true);doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerup',end);doc.removeEventListener('pointercancel',end);doc.removeEventListener('scroll',place,true);win.removeEventListener('resize',place);overlay.remove();style.remove();nodes.forEach(n=>{n.removeAttribute('data-ym-guide');n.removeAttribute('data-ym-selected');});}};
    toggle(enabled);
  }
  return <div className="preview-canvas">
    {initial.current?<iframe key={revision} ref={frame} title="HTML preview" sandbox="allow-same-origin" srcDoc={initial.current} onLoad={setup}/>:<div className="preview-empty">Belum ada HTML untuk ditampilkan.</div>}
    {initial.current&&<div className="ym-tools">
      <button className="guide-toggle" aria-label="Editor tools" onClick={()=>setMenu(v=>!v)}><ToolIcon name={menu?'close':'plus'}/></button>
      {<div className={"ym-tool-list "+(menu?"is-open":"")} inert={!menu}>
        <button onClick={()=>{setEditor(true);setMenu(false)}} aria-label="Code" title="Code"><ToolIcon name="code"/></button>
        <button onClick={()=>{setPicker(true);setMenu(false)}} aria-label="Warna" title="Warna"><ToolIcon name="color"/></button>
        <button onClick={()=>{setNotice(true);setMenu(false)}} aria-label="Font" title="Font"><ToolIcon name="font"/></button>
        <button onClick={()=>{setNotice(true);setMenu(false)}} aria-label="Card / Grid" title="Card / Grid"><ToolIcon name="grid"/></button>
        <button onClick={()=>{setGuides(v=>!v);setMenu(false)}} aria-label={guides?"Hide garis":"Show garis"} title={guides?"Hide garis":"Show garis"}><ToolIcon name="eye"/></button>
      </div>}
    </div>}
    {editor&&<CodeSheet full code={html} onClose={()=>{initial.current=html;setEditor(false);setRevision(v=>v+1);}} onChange={onChange}/>}
    {picker&&<div className="ym-modal"><section><h3>Pilih warna</h3><input type="color" value={color} onChange={e=>setColor(e.target.value)}/><button onClick={()=>{setPicker(false);setMode(true);modeRef.current=true}}>Pilih</button><button onClick={()=>setPicker(false)}>Batal</button></section></div>}
    {mode&&!target&&<div className="ym-color-hint">Pilih elemen untuk diwarnai <button onClick={()=>finishColor(false)}>Batal</button></div>}
    {target&&<div className="ym-modal"><section><h3>Ubah warna {target}?</h3><button onClick={()=>finishColor(true)}>Konfirmasi</button><button onClick={()=>{setTarget(null);targetRef.current=null}}>Batal</button></section></div>}
    {notice&&<div className="ym-modal"><section><p>Fitur ini belum tersedia.</p><button onClick={()=>setNotice(false)}>Tutup</button></section></div>}
  </div>;
}
