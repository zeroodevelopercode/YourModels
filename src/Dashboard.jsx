import React, { useRef, useState, useEffect } from 'react';
import './dashboard.css';

function Icon({name}) {
  if (name === 'more') return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name === 'code' ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/></> : <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-11 3 5 3-5 3z"/></>}</svg>;
}

export default function Dashboard() {
  const [mode,setMode] = useState('open');
  const [position,setPosition] = useState(null);
  const [active,setActive] = useState('code');
  const nav = useRef(null), gesture = useRef(null), lastTap = useRef(0), timer = useRef(null), frame = useRef(null), pos = useRef(null);
  useEffect(() => () => { clearTimeout(timer.current); cancelAnimationFrame(frame.current); }, []);
  const home = () => ({x:window.innerWidth/2-28,y:window.innerHeight-Math.max(24,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-safe'))||24)-28});
  function collapse() {
    const r=nav.current.getBoundingClientRect();
    const p={x:r.left+r.width/2-28,y:r.top+r.height/2-28};
    pos.current=p; setPosition(p); setMode('bubble'); lastTap.current=0;
  }
  function expand() {
    if(mode!=='bubble') return;
    const start=pos.current || home(), end=home(), t=performance.now();
    setMode('return');
    function tick(now) {
      const f=Math.min(1,(now-t)/430), k=1-Math.pow(1-f,3);
      const p={x:start.x+(end.x-start.x)*k,y:start.y+(end.y-start.y)*k};
      pos.current=p; setPosition(p);
      if(f<1) frame.current=requestAnimationFrame(tick);
      else {setMode('opening'); timer.current=setTimeout(()=>{setMode('open');setPosition(null);},360);}
    }
    frame.current=requestAnimationFrame(tick);
  }
  function tap(name) {
    if(mode==='bubble') {expand();return;}
    if(mode!=='open') return;
    const now=performance.now();
    if(lastTap.current && now-lastTap.current<320) {collapse();return;}
    lastTap.current=now; setActive(name);
  }
  function down(e) {
    if(mode!=='bubble' || e.button!==0) return;
    const p=pos.current||home();
    gesture.current={x:e.clientX,y:e.clientY,start:p,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const g=gesture.current; if(!g) return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.moved && Math.hypot(dx,dy)<6) return;
    g.moved=true;
    const p={x:Math.max(0,Math.min(window.innerWidth-56,g.start.x+dx*0.92)),y:Math.max(0,Math.min(window.innerHeight-56,g.start.y+dy*0.92))};
    pos.current=p; setPosition(p);
  }
  function up(e) {
    const g=gesture.current; if(!g) return;
    gesture.current=null;
    if(!g.moved && e.type!=='pointercancel') expand();
  }
  const bubble=mode==='bubble'||mode==='return';
  return <main className="dashboard">
    <nav ref={nav} aria-label="Dashboard navigation" className={'dock '+(bubble?'dock-bubble':mode==='opening'?'dock-opening':'dock-open')} style={bubble&&position?{left:position.x,top:position.y,bottom:'auto',transform:'none'}:undefined}>
      {bubble ? <button className="dock-icon dock-more" aria-label="Expand navigation" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={e=>{if(e.detail===0) expand();}} onContextMenu={e=>e.preventDefault()}><Icon name="more"/></button> :
      ['code','preview'].map(name=><button key={name} className={'dock-icon'+(active===name?' selected':'')} aria-label={name==='code'?'Code':'Preview'} aria-pressed={active===name} onClick={()=>tap(name)}><Icon name={name}/></button>)}
    </nav>
  </main>;
}
