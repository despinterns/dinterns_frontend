import {useId} from 'react';
import './application-transfer.css';

export const applicationDuration=2200;

export function ApplicationTransfer(){
  const id=useId().replace(/:/g,'');
  const paint=(name:string)=>'url(#'+id+name+')';
  return <svg className="transfer-art" viewBox="0 0 480 250" aria-hidden="true" style={{animationDuration:applicationDuration+'ms'}}>
    <defs>
      <linearGradient id={id+'folder'} x2="0" y2="1"><stop stopColor="#549bff"/><stop offset="1" stopColor="#1451df"/></linearGradient>
      <linearGradient id={id+'rack'} x2=".8" y2="1"><stop stopColor="#365a9c"/><stop offset="1" stopColor="#102958"/></linearGradient>
      <pattern id={id+'grid'} width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1.4" fill="#7099dd" opacity=".3"/></pattern>
    </defs>
    <rect x="9" y="10" width="462" height="222" rx="52" fill={paint('grid')}/>
    <ellipse cx="383" cy="214" rx="75" ry="10" fill="#3571ce" opacity=".16"/>
    <ellipse className="transfer-shadow" cx="108" cy="226" rx="87" ry="8" fill="#3571ce" opacity=".16"/>
    <path d="M108 183Q245 -80 382 132" className="transfer-route" stroke="#78a6f7" strokeWidth="3" strokeDasharray="4 9" strokeLinecap="round" fill="none"/>
    <g strokeLinejoin="round">
      <path d="M309 85l23-20h103l21 20v112q0 9-10 9H319q-10 0-10-9Z" fill={paint('rack')} stroke="#11295c" strokeWidth="2"/>
      <path d="M313 84l20-17h101l18 17Z" fill="#7698d2"/>
      {[0,1,2].map(i=><g key={i} transform={'translate(315 '+(91+37*i)+')'}>
        <rect width="135" height="32" rx="6" fill="#091c40"/>
        <rect x="2" y="2" width="131" height="27" rx="5" fill={paint('rack')}/>
        <rect x="11" y="10" width="25" height="10" rx="4" fill="#091938"/>
        <circle className="transfer-led" cx="18" cy="15" r="3.2" fill="#4bf6bc" style={{animationDelay:i*.24+'s'}}/>
        <circle cx="29" cy="15" r="2.5" fill="#6cbaff"/>
        {Array.from({length:9},(_,j)=><path key={j} d={'M'+(63+7*j)+' 10v10'} stroke="#081934" strokeWidth="3" strokeLinecap="round"/>)}
      </g>)}
      <text x="382" y="56" textAnchor="middle" fontWeight="850" fontSize="18" fill="var(--ink)">DInterns</text>
      <rect className="transfer-pulse" x="310" y="123" width="145" height="40" rx="9" stroke="#51deed" strokeWidth="3" fill="none"/>
    </g>
    <g className="transfer-flight">
      <g className="transfer-arc">
        <g className="transfer-folder">
          <path d="M31 211v-74q0-10 10-10h43l13 13h77q11 0 11 11v60q0 10-11 10H42q-11 0-11-10" fill="#163eac"/>
          <g className="transfer-paper">
            <rect x="48" y="20" width="120" height="151" rx="10" fill="#b1c6eb"/>
            <rect x="48" y="17" width="120" height="151" rx="10" fill="white" stroke="#a2bce6" strokeWidth="2"/>
            <text x="60" y="37" fontSize="12" fontWeight="850" fill="#184cb7">DInterns</text>
            <path d="M60 46h95" stroke="#dbe7fb" strokeWidth="2"/>
            <circle cx="74" cy="68" r="15" fill="#dbeafe"/>
            <circle cx="74" cy="64" r="5" fill="#427dee"/>
            <path d="M65 77q9-17 18 0" fill="#427dee"/>
            {[ [97,62,51],[97,74,38],[61,95,91],[61,110,75],[61,125,85] ].map(([x,y,len],i)=>
              <path key={y} d={'M'+x+' '+y+'h'+len} className={'transfer-field field-'+i} stroke={i===0?'#1b4290':'#90afde'} strokeWidth="5" strokeLinecap="round" pathLength="1"/>)}
          </g>
          <path d="M31 213l-10-54q-2-10 9-10h156q11 0 9 10l-10 54q-2 10-12 10H43q-10 0-12-10Z" fill={paint('folder')} stroke="#2563eb" strokeWidth="2"/>
          <path d="M33 154h150" stroke="#8ec9ff" strokeWidth="2" strokeLinecap="round"/>
          <path d="M108 201v-30m-12 12 12-12 12 12" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
          <g className="transfer-pencil">
            <path d="M0 0l6-17 50-50 11 11-50 50Z" fill="#ffc74d" stroke="#9d5b09" strokeWidth="1.4"/>
            <path d="M0 0l6-17 11 11Z" fill="#ffe1ac"/><path d="M0 0l3-8 5 5Z" fill="#142d62"/>
            <path d="M49-60l11 11" stroke="#f3f6ff" strokeWidth="6"/><path d="M10-16l36-36" stroke="#fff2b9" strokeWidth="3"/>
            <path d="M53-64l7-7q3-3 6 0l5 5q3 3 0 6l-7 7Z" fill="#ed7568"/>
          </g>
        </g>
      </g>
    </g>
  </svg>;
}