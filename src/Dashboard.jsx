import Preview, { extractHTML } from './Preview.jsx';
import ChatMessage, { Thinking } from './ChatMessage.jsx';
import React, { useRef, useState, useEffect } from 'react';
import './dashboard.css';
import { supabase } from './supabase.js';

function Icon({name}) {
  if (name === 'more') return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name === 'code' ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/></> : <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-11 3 5 3-5 3z"/></>}</svg>;
}

export default function Dashboard() {
  const [active,setActive]=useState('code');
  const [expanded,setExpanded]=useState(false);
  const [position,setPosition]=useState(null);
  const [html,setHtml]=useState('');
  const [prompt,setPrompt]=useState('');
  const [messages,setMessages]=useState([]);
  const [sending,setSending]=useState(false);
  const [error,setError]=useState('');
  const [modelIndex,setModelIndex]=useState(0);
  const [storageKey,setStorageKey]=useState(null);
  const history=useRef(null), stick=useRef(true);
  const sendingRef=useRef(false);
  useEffect(()=>{
    let live=true;
    supabase.auth.getSession().then(({data})=>{
      if(!live || !data.session)return;
      const key='yourmodels-chat:'+data.session.user.id;
      try {
        const saved=JSON.parse(localStorage.getItem(key)||'{}');
        if(Array.isArray(saved.messages))setMessages(saved.messages.filter(m=>m && ['user','assistant'].includes(m.role) && typeof m.content==='string'));
        if(Number.isInteger(saved.modelIndex))setModelIndex(saved.modelIndex);
        if(typeof saved.html==='string')setHtml(saved.html);
      } catch {}
      setStorageKey(key);
    });
    return ()=>{live=false;};
  },[]);
  useEffect(()=>{
    if(!storageKey)return;
    try {localStorage.setItem(storageKey,JSON.stringify({messages,modelIndex,html}));} catch {}
  },[storageKey,messages,modelIndex,html]);
  useEffect(()=>{
    const el=history.current;
    if(el && stick.current)el.scrollTo({top:el.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  },[messages,sending,active]);
  useEffect(()=>{
    const vv=window.visualViewport;
    if(!vv)return;
    const update=()=>{
      const inset=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
      document.documentElement.style.setProperty('--keyboard-inset',inset+'px');
      if(stick.current && history.current)history.current.scrollTop=history.current.scrollHeight;
    };
    vv.addEventListener('resize',update);vv.addEventListener('scroll',update);update();
    return ()=>{vv.removeEventListener('resize',update);vv.removeEventListener('scroll',update);document.documentElement.style.removeProperty('--keyboard-inset');};
  },[]);
  useEffect(()=>{if(!error)return;const t=setTimeout(()=>setError(''),5000);return ()=>clearTimeout(t);},[error]);
  const nav=useRef(null), gesture=useRef(null), frame=useRef(null), pos=useRef(null), busy=useRef(false);
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  const home=section=>({x:window.innerWidth/2,y:section==='code'?Math.max(24,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-safe'))||24)+28:window.innerHeight-Math.max(24,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock-safe'))||24)-28});
  function travel(section,openAfter) {
    cancelAnimationFrame(frame.current);
    const r=nav.current.getBoundingClientRect(), start={x:r.left+r.width/2,y:r.top+r.height/2}, end=home(section);
    busy.current=true;
    const t=performance.now(), duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:420;
    function tick(now){
      const f=duration?Math.min(1,(now-t)/duration):1, k=1-Math.pow(1-f,3);
      const p={x:start.x+(end.x-start.x)*k,y:start.y+(end.y-start.y)*k};
      pos.current=p;setPosition(p);
      if(f<1)frame.current=requestAnimationFrame(tick);
      else {pos.current=null;setPosition(null);busy.current=false;if(openAfter)setExpanded(true);}
    }
    frame.current=requestAnimationFrame(tick);
  }
  function openDock(){if(busy.current)return;travel(active,true);}
  function select(section){
    if(section===active){setExpanded(false);return;}
    const r=nav.current.getBoundingClientRect(),p={x:r.left+r.width/2,y:r.top+r.height/2};
    pos.current=p;setPosition(p);setExpanded(false);setActive(section);
    // Keep the same bubble mounted while it travels to the other dock position.
    travel(section,false);
  }
  function down(e){
    if(expanded||busy.current||e.button!==0)return;
    const r=nav.current.getBoundingClientRect();
    gesture.current={x:e.clientX,y:e.clientY,start:{x:r.left+r.width/2,y:r.top+r.height/2},moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e){
    const g=gesture.current;if(!g)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.moved&&Math.hypot(dx,dy)<6)return;
    g.moved=true;
    const p={x:Math.max(28,Math.min(window.innerWidth-28,g.start.x+dx*.92)),y:Math.max(28,Math.min(window.innerHeight-28,g.start.y+dy*.92))};
    pos.current=p;setPosition(p);
  }
  function up(e){const g=gesture.current;if(!g)return;gesture.current=null;if(!g.moved&&e.type!=='pointercancel')openDock();}
  async function send(e){
    e.preventDefault();const v=prompt.trim();if(!v||sendingRef.current)return;
    stick.current=true;sendingRef.current=true;setSending(true);setError('');
    const next=[...messages,{role:'user',content:v}];setMessages(next);setPrompt('');
    try {
      const {data}=await supabase.auth.getSession();
      if(!data.session)throw new Error('Sesi habis. Login kembali.');
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({messages:next.slice(-60),start:modelIndex})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'AI tidak tersedia.');
      setMessages([...next,{role:'assistant',content:result.answer}]);setModelIndex(result.index);
      const generated=extractHTML(result.answer);if(generated){setHtml(generated);}
    } catch(err){setError(err.message||'Koneksi gagal. Coba lagi.');setMessages(messages);setPrompt(v);}
    finally{sendingRef.current=false;setSending(false);}
  }
  return <main className={'dashboard section-'+active}>
    <section className="workspace" aria-label={active==='code'?'Code workspace':'Preview workspace'}>
      <div className="preview-host" hidden={active!=='preview'}><Preview html={html} onChange={setHtml}/></div>
      {active==='code'&&<div ref={history} className="prompt-history" aria-live="polite" onScroll={e=>{const el=e.currentTarget;stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<80;}}>{messages.map((m,i)=><ChatMessage key={i} message={m} onHTML={setHtml}/>)}{sending&&<Thinking/>}</div>}
    </section>
    {error&&<div className="ym-toast" role="alert" onClick={()=>setError("")}>{error}</div>}
    <form autoComplete="off" className={'prompt-bar '+(active==='code'?'prompt-visible':'prompt-hidden')} onSubmit={send} inert={active!=='code'}>
      <input type="text" name="chat-prompt" autoComplete="off" autoCapitalize="sentences" spellCheck={true} aria-label="Prompt" placeholder="Ask anything..." value={prompt} onChange={e=>setPrompt(e.target.value)}/>
      <button type="submit" aria-label="Send prompt" disabled={!prompt.trim()||sending}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
    </form>
    <nav ref={nav} aria-label="Dashboard navigation" className={'dock '+(expanded?'dock-expanded':'dock-collapsed')+' '+(active==='code'?'dock-header':'dock-bottom')} style={position?{left:position.x,top:position.y,bottom:'auto',transform:'translate(-50%,-50%)'}:undefined}>
      <button className="dock-icon dock-more" aria-label="Open navigation" aria-expanded={expanded} tabIndex={expanded?-1:0} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={e=>{if(e.detail===0)openDock();}} onContextMenu={e=>e.preventDefault()}><Icon name="more"/></button>
      {['code','preview'].map(name=><button key={name} className={'dock-icon dock-section'+(active===name?' selected':'')} aria-label={name==='code'?'Code':'Preview'} aria-pressed={active===name} tabIndex={expanded?0:-1} onClick={()=>select(name)}><Icon name={name}/></button>)}
    </nav>
  </main>;
}
