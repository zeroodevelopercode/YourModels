import React, { useRef, useState, useEffect } from 'react';
import './dashboard.css';

function Icon({name}) {
  if (name === 'more') return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name === 'code' ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/></> : <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-11 3 5 3-5 3z"/></>}</svg>;
}

export default function Dashboard() {
  const [active,setActive]=useState('code');
  const [menu,setMenu]=useState(false);
  const [prompt,setPrompt]=useState('');
  const [messages,setMessages]=useState([]);
  const [sending,setSending]=useState(false);
  const [mode,setMode]=useState('bubble');
  const [position,setPosition]=useState(null);
  const nav=useRef(null), gesture=useRef(null), lastTap=useRef(0), frame=useRef(null), pos=useRef(null);
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  const home=(section=active)=>({x:window.innerWidth/2-28,y:section==='code'?Math.max(24,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-safe'))||24):window.innerHeight-Math.max(24,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-safe'))||24)-56});
  function select(section) {
    cancelAnimationFrame(frame.current);
    setMenu(false); setActive(section); setMode('bubble'); setPosition(null); pos.current=null; lastTap.current=0;
  }
  function toggleMenu() { setMenu(v=>!v); }
  function down(e) {
    if(mode!=='bubble'||e.button!==0)return;
    const r=nav.current.getBoundingClientRect(), p={x:r.left,y:r.top};
    gesture.current={x:e.clientX,y:e.clientY,start:p,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const g=gesture.current;if(!g)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.moved&&Math.hypot(dx,dy)<6)return;
    g.moved=true;setMenu(false);
    const p={x:Math.max(0,Math.min(window.innerWidth-56,g.start.x+dx*.92)),y:Math.max(0,Math.min(window.innerHeight-56,g.start.y+dy*.92))};
    pos.current=p;setPosition(p);
  }
  function up(e) {
    const g=gesture.current;if(!g)return;gesture.current=null;
    if(!g.moved&&e.type!=='pointercancel') {
      const start=pos.current;
      if(!start){toggleMenu();return;}
      const end=home(),t=performance.now();setMenu(false);setMode('return');
      function tick(now){const f=Math.min(1,(now-t)/420),k=1-Math.pow(1-f,3);
        setPosition({x:start.x+(end.x-start.x)*k,y:start.y+(end.y-start.y)*k});
        if(f<1)frame.current=requestAnimationFrame(tick);
        else {pos.current=null;setPosition(null);setMode('bubble');setMenu(true);}
      } frame.current=requestAnimationFrame(tick);
    }
  }
  function send(e){e.preventDefault();const v=prompt.trim();if(!v)return;setMessages(m=>[...m,v]);setPrompt('');}
  return <main className={'dashboard section-'+active}>
    <section className="workspace" key={active} aria-label={active==='code'?'Code workspace':'Preview workspace'}>
      {active==='code'&&messages.length>0&&<div className="prompt-history">{messages.map((m,i)=><p key={i}>{m}</p>)}</div>}
    </section>
    <form className={'prompt-bar '+(active==='code'?'prompt-visible':'prompt-hidden')} onSubmit={send} inert={active!=='code'}>
      <input aria-label="Prompt" placeholder="Ask anything..." value={prompt} onChange={e=>setPrompt(e.target.value)}/>
      <button type="submit" aria-label="Send prompt" disabled={!prompt.trim()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
    </form>
    {menu&&<div className={'dock-menu '+(active==='code'?'menu-header':'menu-bottom')} style={position?{left:position.x+28,top:active==='code'?Math.min(position.y+64,window.innerHeight-64):Math.max(8,position.y-64),bottom:'auto'}:undefined}>
      {['code','preview'].map(name=><button key={name} className={'dock-icon'+(active===name?' selected':'')} aria-label={name==='code'?'Code':'Preview'} aria-pressed={active===name} onClick={()=>select(name)}><Icon name={name}/></button>)}
    </div>}
    <nav ref={nav} aria-label="Dashboard navigation" className={'dock dock-bubble '+(active==='code'?'dock-header':'dock-bottom')} style={position?{left:position.x,top:position.y,bottom:'auto',transform:'none'}:undefined}>
      <button className="dock-icon dock-more" aria-label="Navigation menu" aria-expanded={menu} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={e=>{if(e.detail===0)toggleMenu();}} onContextMenu={e=>e.preventDefault()}><Icon name="more"/></button>
    </nav>
  </main>;
}
