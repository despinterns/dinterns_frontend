import {useEffect,useId,useState} from 'react';
import './support-post.css';

export function SupportPost({ready,finish}:{ready:boolean;finish?:()=>void}){
  const id=useId();
  const [sending,send]=useState(false);
  const [written,setWritten]=useState(false);
  useEffect(()=>{
    if(ready&&written)send(true);
  },[ready,written]);
  const paint=(name:string)=>'url(#'+id+name+')';
  return <svg viewBox="0 0 480 252" className={'support-post'+(sending?' delivering':'')} aria-hidden="true">
    <defs>
      <linearGradient id={id+'red'}><stop stopColor="#bc1c38"/><stop offset=".36" stopColor="#fb5360"/><stop offset="1" stopColor="#d22240"/></linearGradient>
      <linearGradient id={id+'blue'} x2=".25" y2="1"><stop stopColor="#6fa8ff"/><stop offset="1" stopColor="#184eda"/></linearGradient>
      <linearGradient id={id+'lid'} x2="0" y2="1"><stop stopColor="#91c5ff"/><stop offset="1" stopColor="#4185fc"/></linearGradient>
      <pattern id={id+'dots'} width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.4" fill="#719cff" opacity=".26"/></pattern>
      <clipPath id={id+'pocket'}><rect x="30" width="160" height="210"/></clipPath>
    </defs>
    <rect x="8" y="16" width="464" height="212" rx="32" fill={paint('dots')}/>
    <ellipse cx="383" cy="228" rx="66" ry="6" fill="#658fe6" opacity=".22"/>
    <path d="M374 154h18v65h-18z" fill="#203e73"/>
    <path d="M378 154h5v65h-5z" fill="#5478ac"/>
    <path d="M355 227q0-12 12-12h32q12 0 12 12Z" fill="#264779"/>
    <rect x="332" y="52" width="102" height="113" rx="13" fill={paint('red')}/>
    <path d="M330 58q6-33 53-33t53 33Z" fill={paint('red')}/>
    <rect x="325" y="52" width="116" height="10" rx="5" fill="#a81e37"/>
    <rect x="329" y="153" width="108" height="12" rx="5" fill="#ac1c39"/>
    <rect x="344" y="76" width="78" height="16" rx="6" fill="#660e24" stroke="#ff8585" strokeWidth="2"/>
    <rect x="348" y="80" width="70" height="9" rx="4" fill="#221635"/>
    <text x="383" y="116" fontSize="15" fontWeight="900" fill="white" textAnchor="middle">DInterns</text>
    <text x="383" y="135" fontSize="10" letterSpacing="1.4" fontWeight="700" fill="white" textAnchor="middle">SUPPORT</text>
    <g className="post-flight"><g className="post-lift"><g className="post-mail">
      <rect x="30" y="126" width="160" height="92" rx="9" fill="#1846bc"/>
      <path className="post-back" d="M31 130l72-52q7-5 14 0l72 52" fill="#285dd6"/>
      <g clipPath={paint('pocket')}>
        <g className="post-paper">
          <rect x="46" y="36" width="128" height="152" rx="6" fill="white" stroke="#a4c5fb" strokeWidth="2"/>
          <text x="60" y="59" fontSize="13" fontWeight="800" fill="#143678">Support request</text>
          {[94,76,88,55].map((width,i)=><path key={i} className={'post-line post-line-'+i} pathLength="1" d={'M60 '+(74+i*15)+'h'+width} stroke="#5883ce" strokeWidth="4" strokeLinecap="round"/>)}
        </g>
      </g>
      <path d="M30 128l80 52 80-52v80q0 10-10 10H40q-10 0-10-10Z" fill="#3573f0"/>
      <path d="M32 215l71-53q7-5 14 0l71 53q-2 3-8 3H40q-6 0-8-3Z" fill={paint('blue')} stroke="#699fff"/>
      <g className="post-flap">
        <path d="M30 132q0-7 9-7h142q9 0 9 7l-73 52q-7 5-14 0Z" fill={paint('lid')}/>
        <circle cx="110" cy="176" r="11" fill="white"/>
        <path d="M104 176l4 4 8-9" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round"/>
      </g>
    </g></g></g>
    <g className="post-pen" onAnimationIteration={()=>setWritten(true)}>
      <g transform="rotate(-47)">
        <rect x="12" y="-8" width="74" height="16" rx="4" fill="#ffb326" stroke="#be7316"/>
        <path d="M14-7L0 0l14 7Z" fill="#edc69e"/><path d="M6-3L0 0l6 3" fill="#182c54"/>
        <path d="M16-4h54" stroke="#ffe898" strokeWidth="4"/>
        <rect x="72" y="-8" width="14" height="16" rx="3" fill="#fc7969"/>
        <rect x="68" y="-8" width="5" height="16" fill="#839abf"/>
      </g>
    </g>
    <g className="post-received" onAnimationEnd={()=>{if(finish)finish();else{setWritten(false);send(false);}}}>
      <circle cx="383" cy="84" r="17" fill="#079467" stroke="white" strokeWidth="3"/>
      <path d="M375 84l6 6 11-13" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
  </svg>;
}
