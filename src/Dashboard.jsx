import React, { useRef, useState, useEffect } from 'react';
import './dashboard.css';

function Icon({name}) {
  if (name === 'more') return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name === 'code' ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/></> : <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-11 3 5 3-5 3z"/></>}</svg>;
}
export default function Dashboard() {
  const [collapsed,setCollapsed] = useState(false);
  const [position,setPosition] = useState(null);
  const [active,setActive] = useState('code');
  const timer = useRef(null), gesture = useRef(null), nav = useRef(null), suppress = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  function down(e, name) {
    if (e.button !== 0) return;
    suppress.current = false;
    const r = nav.current.getBoundingClientRect();
    gesture.current = {x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!collapsed) timer.current = setTimeout(() => {
      suppress.current = true;
      setPosition({x:r.left+r.width/2-28,y:r.top+r.height/2-28});
      setCollapsed(true);
    },2000);
  }
  function move(e) {
    const g=gesture.current;
    if (!g) return;
    const dx=e.clientX-g.x, dy=e.clientY-g.y;
    if (Math.hypot(dx,dy)>8) {g.moved=true; clearTimeout(timer.current); suppress.current=true;}
    if (collapsed && g.moved) {
      setPosition({x:Math.max(0,Math.min(window.innerWidth-56,g.left+dx)),y:Math.max(0,Math.min(window.innerHeight-56,g.top+dy))});
    }
  }
  function up() {clearTimeout(timer.current); gesture.current=null;}
  function click(name) {
    if (suppress.current) {suppress.current=false;return;}
    if (collapsed) {setCollapsed(false);setPosition(null);} else setActive(name);
  }
  const handlers = name => ({onPointerDown:e=>down(e,name),onPointerMove:move,onPointerUp:up,onPointerCancel:up,onClick:()=>click(name),onContextMenu:e=>e.preventDefault()});
  return <main className="dashboard">
    <nav ref={nav} aria-label="Dashboard navigation" className={'dock'+(collapsed?' dock-collapsed':'')} style={collapsed && position?{left:position.x,top:position.y,bottom:'auto',transform:'none'}:undefined}>
      {collapsed ? <button key="more" className="dock-icon" aria-label="Expand navigation" {...handlers('more')}><Icon name="more"/></button> :
      ['code','preview'].map(name=><button key={name} className={'dock-icon'+(active===name?' selected':'')} aria-label={name==='code'?'Code':'Preview'} aria-pressed={active===name} {...handlers(name)}><Icon name={name}/></button>)}
    </nav>
  </main>;
}
