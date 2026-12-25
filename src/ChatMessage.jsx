import React, {useEffect, useRef} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatMessage({message}) {
  return <article className={'chat-message message-'+message.role}>
    {message.role==='assistant' ? <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
      a: ({children,href})=><a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    }}>{message.content}</ReactMarkdown> : <div className="chat-user-text">{message.content}</div>}
  </article>;
}

export function Thinking(){
  const canvas=useRef(null);
  useEffect(()=>{
    const el=canvas.current, ctx=el.getContext('2d');
    if(!ctx)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const size=48, dpr=Math.min(window.devicePixelRatio||1,2);
    el.width=size*dpr;el.height=size*dpr;ctx.scale(dpr,dpr);
    const points=Array.from({length:110},(_,i)=>{
      const y=1-2*(i+.5)/110, r=Math.sqrt(1-y*y), a=i*2.399963;
      return [Math.cos(a)*r,y,Math.sin(a)*r];
    });
    let frame=0;
    function draw(t){
      const a=t*.0007, b=.5+Math.sin(t*.0004)*.25;
      ctx.clearRect(0,0,size,size);
      const projected=points.map(([x,y,z])=>{
        const xx=x*Math.cos(a)-z*Math.sin(a), zz=x*Math.sin(a)+z*Math.cos(a);
        const yy=y*Math.cos(b)-zz*Math.sin(b), depth=y*Math.sin(b)+zz*Math.cos(b);
        const scale=15.5*2.8/(2.8-depth);
        return {x:24+xx*scale,y:24+yy*scale,z:depth};
      }).sort((a,b)=>a.z-b.z);
      for(const p of projected){
        ctx.beginPath();ctx.fillStyle='rgba(210,218,232,'+(.22+(p.z+1)*.36)+')';
        ctx.arc(p.x,p.y,0.65+(p.z+1)*.32,0,Math.PI*2);ctx.fill();
      }
      if(!reduced)frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return <div className="chat-thinking" role="status"><canvas ref={canvas} width="48" height="48" aria-hidden="true"/><span>AI sedang berpikir</span></div>;
}
