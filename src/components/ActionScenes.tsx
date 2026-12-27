import {useId} from 'react';
import {Award,Cloud,CodeXml,GraduationCap,Shield,UserRound} from 'lucide-react';
import './ActionScenes.css';

const navy='#112e61',blue='#2764e9',ice='#d7e9ff',gold='#ffbc40',green='#079574';
const digits=[0,1,2,3,4,5];
function Laptop(){
  return <span className="dm-art di-laptop" aria-hidden="true">
    <svg viewBox="0 0 320 200">
      <ellipse cx="160" cy="178" rx="129" ry="7" fill="#628cce" opacity=".22"/>
      <path d="M35 169h250q0 10-11 10H46q-11 0-11-10" fill="#48658e"/>
      <path d="M57 138h206l22 32H35Z" fill="#b3c8e4"/>
      {[0,1,2].map(i=><path key={i} d={'M'+(66-i*4)+' '+(144+i*5)+'H'+(254+i*4)} stroke={navy} strokeWidth="3.6" strokeDasharray="10 2"/>)}
      <path d="M136 159h48l3 8h-54Z" fill="#89a2c7"/>
    </svg>
    <span className="di-lid">
      <svg viewBox="0 0 206 125" className="di-display">
        <rect x="1" y="1" width="204" height="123" rx="9" fill="#081a37" stroke="#728db8" strokeWidth="2"/>
        <circle cx="103" cy="5" r="1.6" fill="#839ac4"/>
        <g className="di-boot">
          <rect x="8" y="9" width="190" height="106" rx="3" fill="#103990"/>
          <path d="M115 115 198 34v81Z" fill="#1856cc"/><path d="M160 115 198 74v41Z" fill="#3283fa"/>
          <image href="/logo.png" x="83" y="28" width="40" height="40"/>
          <text x="103" y="88" textAnchor="middle" fontSize="13" fontWeight="800" fill="white">DInterns Virtual Lab</text>
        </g>
      </svg>
      <svg viewBox="0 0 206 125" className="di-cover">
        <rect x="1" y="1" width="204" height="123" rx="9" fill="#8fa9d1" stroke="#49658f" strokeWidth="2"/>
        <image href="/logo.png" x="82" y="41" width="42" height="42"/>
      </svg>
    </span>
  </span>;
}

function Calendar(){
  return <span className="dm-art di-calendar" aria-hidden="true">
    <svg viewBox="0 0 320 200">
      <rect x="90" y="51" width="140" height="129" rx="12" fill="#7e9bcc"/>
      <rect x="90" y="47" width="140" height="128" rx="12" fill={blue}/>
      <rect x="92" y="79" width="136" height="94" rx="9" fill="white"/>
      <text x="160" y="68" textAnchor="middle" fontSize="12" letterSpacing="2" fontWeight="800" fill="white">DINTERNS</text>
      <text x="160" y="149" textAnchor="middle" fontSize="59" fontWeight="800" fill={blue}>01</text>
    </svg>
    <span className="di-page">
      <svg className="di-date" viewBox="0 0 136 94">
        <rect width="136" height="94" rx="8" fill="#f1f7ff"/>
        <text x="68" y="70" fontSize="59" textAnchor="middle" fontWeight="800" fill={navy}>30</text>
        <path d="M116 94v-20h20Z" fill="#94b9ef"/>
      </svg>
      <svg className="di-reverse" viewBox="0 0 136 94"><rect width="136" height="94" rx="7" fill="#b8d4ff"/><path d="M10 10h116" stroke="#8eafdf" strokeWidth="3"/></svg>
    </span>
    <svg viewBox="0 0 320 200"><path d="M112 39v16m96-16v16" stroke={navy} strokeWidth="9" strokeLinecap="round"/></svg>
  </span>;
}

function SendCode(){
  return <>
    <rect x="195" y="23" width="87" height="152" rx="16" fill={navy}/>
    <rect x="201" y="30" width="75" height="137" rx="11" fill={ice}/>
    <path d="M227 36h23m-23 125h23" stroke={navy} strokeLinecap="round" strokeWidth="4"/>
    <g className="di-message">
      <image href="/logo.png" x="222" y="51" width="32" height="32"/>
      <rect x="207" y="94" width="63" height="28" rx="7" fill={blue}/>
      {digits.map(i=><circle key={i} cx={216+i*9} cy="108" r="2.6" fill="white"/>)}
    </g>
    <path d="M35 98h36m-23 12h27" stroke="#77afff" strokeLinecap="round" strokeWidth="4" className="di-speed"/>
    <g className="di-send">
      <rect x="58" y="71" width="96" height="64" rx="8" fill={blue}/>
      <path d="M59 132l47-35 47 35" fill="#417fff"/>
      <path d="M59 75l47 35 47-35" fill="#8bbfff"/>
      <circle cx="106" cy="104" r="12" fill="white"/>
      <text x="106" y="108" fontSize="11" textAnchor="middle" fontWeight="900" fill={navy}>DI</text>
    </g>
  </>;
}

function CheckCode(){
  return <>
    <Shield x="122" y="13" width="76" height="76" fill={blue} color={navy} strokeWidth="1.3"/>
    <path className="di-trace" pathLength="1" d="M146 51l10 9 19-21" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round"/>
    {digits.map(i=><rect key={i} x={48+i*38} y="104" width="33" height="44" rx="7" stroke="#7ea8e3" strokeWidth="2" fill="white"/>)}
    <g className="di-digits">{digits.map(i=><circle key={i} cx={64.5+i*38} cy="126" r="5" fill={navy}/>)}</g>
    <rect className="di-inspect" x="45" y="101" width="39" height="50" rx="10" stroke={blue} strokeWidth="3" fill="#498aff24"/>
  </>;
}

function Password(){
  return <>
    <path className="di-shackle" d="M133 95V53a27 27 0 0 1 54 0v23" stroke="#7296c9" strokeWidth="12" strokeLinecap="round" fill="none"/>
    <rect x="110" y="66" width="100" height="62" rx="12" fill={blue}/>
    <circle cx="160" cy="92" r="9" fill="white"/>
    <path d="M160 96v13" stroke="white" strokeWidth="8" strokeLinecap="round"/>
    <rect x="76" y="141" width="168" height="36" rx="18" fill="white" stroke="#81ace8" strokeWidth="2"/>
    <g className="di-digits">{digits.map(i=><circle key={i} cx={105+i*22} cy="159" r="5" fill={navy}/>)}</g>
  </>;
}

function Projects({manager}:{manager:boolean}){
  const id=useId();
  return <>
    <defs><clipPath id={id}><rect x="0" width="320" height="155"/></clipPath></defs>
    <path d="M43 158V84q0-8 8-8h43l12 12h68q8 0 8 8v62Z" fill={navy}/>
    {!manager&&<Cloud x="187" y="13" width="110" height="103" fill={ice} color={blue} strokeWidth="1.4"/>}
    <g clipPath={'url(#'+id+')'}>
      <g className={manager?'di-file-in':'di-file-out'}>
        <rect x="76" y="27" width="78" height="98" rx="6" fill={manager?'#fff4c8':'white'} stroke="#84ace2" strokeWidth="2"/>
        <CodeXml x="95" y="34" width="40" height="40" color={blue}/>
        <path d="M89 82h51m-51 10h35" stroke="#779ed8" strokeWidth="4" strokeLinecap="round"/>
      </g>
    </g>
    <path d="M43 161 32 101h142l9 60Z" fill={blue}/>
    <path d="M51 117h27" stroke={ice} strokeWidth="5" strokeLinecap="round"/>
    {manager&&<><circle cx="244" cy="105" r="41" fill={ice}/><UserRound x="216" y="77" width="56" height="56" color={navy}/></>}
  </>;
}

function Completed(){
  return <>
    {Array.from({length:16},(_,i)=><rect key={i} className="di-spark" x={i%2?47+i*3:271-i*3} y="22" width="6" height="11" rx="2" fill={[blue,green,gold,'#ef6479'][i%4]} style={{animationDelay:-i*.19+'s'}}/>)}
    <g className="di-cap"><GraduationCap x="101" y="25" width="118" height="105" color={navy} fill={blue} strokeWidth="1.45"/></g>
    <g transform="translate(0 -7) rotate(-8 160 145)">
      <rect x="90" y="129" width="140" height="32" rx="14" fill="#ffefbc" stroke="#d29536" strokeWidth="2"/>
      <ellipse cx="222" cy="145" rx="8" ry="15" fill="#fff9e8" stroke="#d29536" strokeWidth="2"/>
      <path d="M151 130h18v31h-18Z" fill="#dc3550"/>
      <path d="M156 149l-13 30 12-4 6 8 4-30 9 29 5-10 10 1-19-29" fill="#f04b5d"/>
      <circle cx="162" cy="145" r="12" fill={gold} stroke="#b97711" strokeWidth="2"/>
    </g>
  </>;
}

function Recommendation(){
  return <>
    <rect x="94" y="17" width="132" height="166" rx="8" fill="white" stroke="#7ca3e1" strokeWidth="2"/>
    <path d="M102 18h116" stroke={blue} strokeWidth="6"/>
    <text x="160" y="43" textAnchor="middle" fontSize="13" fontWeight="900" fill={blue}>DInterns</text>
    <text x="160" y="62" textAnchor="middle" fontSize="9" fontWeight="800" fill={navy}>Letter of Recommendation</text>
    <path d="M108 78h104m-104 12h90m-90 12h101m-101 12h68" stroke="#a2bfe7" strokeWidth="4" strokeLinecap="round"/>
    <path className="di-sign" pathLength="1" d="M108 157q23-42 16-15t11 2q-8 22 13 3l-5 10 23-6" stroke={navy} strokeWidth="2.7" fill="none" strokeLinecap="round"/>
    <g className="di-pen"><path d="M0 0l4-14 34-34 10 10-34 34Z" fill={navy}/><path d="M0 0l4-14 10 10Z" fill={gold}/></g>
    <g className="di-seal"><Award x="175" y="124" width="45" height="49" color="#bd7512" fill={gold}/></g>
  </>;
}

const art={otp:SendCode,verifyOtp:CheckCode,password:Password,graduation:Completed,recommendation:Recommendation,
  submission:()=> <Projects manager={false}/>,handoff:()=> <Projects manager/>};
export function ActionScene({scene}:{scene:keyof typeof art|'boot'|'reapply'}){
  if(scene==='boot')return <Laptop/>;
  if(scene==='reapply')return <Calendar/>;
  const Drawing=art[scene];
  return <svg className="dm-art di-action" viewBox="0 0 320 200" aria-hidden="true">
    <ellipse cx="160" cy="99" rx="133" ry="83" fill="#578dff12"/>
    <Drawing/>
  </svg>;
}
