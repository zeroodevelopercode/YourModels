import React,{useState,useRef} from 'react';
export function CodeSheet({code,onChange,onClose,full=false}) {
 const [height,setHeight]=useState(88),[value,setValue]=useState(code);
 const drag=useRef(null);
 return <div className="ym-shade" onClick={onClose}><section className={'ym-sheet '+(full?'ym-full':'')} style={full?{}:{height:height+'dvh'}} onClick={e=>e.stopPropagation()}>
 {!full&&<div className="ym-grip" onPointerDown={e=>{drag.current={y:e.clientY,h:height};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current)setHeight(Math.max(25,Math.min(96,drag.current.h+(drag.current.y-e.clientY)/window.innerHeight*100)))}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}><span/></div>}
 <header className="ym-sheet-head"><button onClick={onClose} aria-label="Back">←</button><strong>{full?'Code editor':'HTML code'}</strong><button onClick={()=>navigator.clipboard?.writeText(value)} aria-label="Copy">Copy</button></header>
 <textarea className="ym-code-area" spellCheck={false} value={value} onChange={e=>{setValue(e.target.value);onChange?.(e.target.value)}}/>
 </section></div>;
}
