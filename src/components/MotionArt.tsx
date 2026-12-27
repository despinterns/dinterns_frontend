import {ActionScene} from './ActionScenes';
import {CardPrinter,OpeningBrand} from './BrandMotion';
import {OfferEnvelope} from './OfferEnvelope';
import {Award,Bell,Check,Cloud,FileText,Image,IndianRupee,Mail,Plane,QrCode,Settings,ShieldCheck,Trophy,UserRound,X} from 'lucide-react';
import type {Scene} from './motion';
import {ApplicationTransfer} from './ApplicationTransfer';
import './motion.css';

const ink='#163875',blue='#2866ef',ice='#dbeafe',gold='#ffbd43',mint='#0caf8a',white='#fff';
function Paper({color=white,scene}:{color?:string;scene?:Scene}){
  const lines=scene==='verify'?[]:scene==='result'?[61,80,99,118]:
    ['certificate','approve','reject'].includes(scene??'')?[62,76]:
    scene==='receipt'?[64,80,96]:[68,84,100,116,132];
  return <g>
    <rect x="99" y="25" width="122" height="136" rx="10" fill={ink}/>
    <rect x="99" y="21" width="122" height="136" rx="10" fill={color} stroke={ink} strokeWidth="2"/>
    <path d="M115 42h32" stroke={blue} strokeWidth="6" strokeLinecap="round"/>
    {lines.map((y,i)=><path key={y} d={'M116 '+y+'h'+(scene==='result'?47:i%2?60:84)} stroke="#91b6e5" strokeWidth="4" strokeLinecap="round" className="dm-write" style={{animationDelay:i*.16+'s'}}/>)}
  </g>;
}
function Coin({x=0,y=0}:{x?:number;y?:number}){
  return <g transform={'translate('+x+' '+y+')'}><circle r="20" fill={gold} stroke="#db8213" strokeWidth="3"/><IndianRupee x="-11" y="-11" width="22" height="22" color="#854510"/></g>;
}
function Envelope(){
  return <g><rect x="95" y="73" width="130" height="79" rx="10" fill={blue}/><path d="M96 76l64 50 64-50" fill="#1646b5"/>
    <g className="dm-insert"><rect x="109" y="40" width="102" height="80" rx="5" fill={white} stroke="#9ec7ff" strokeWidth="2"/>
    <path d="M124 57h44M124 69h68M124 81h55" stroke={blue} strokeWidth="4" strokeLinecap="round"/></g>
    <path d="M95 76l65 44 65-44v67q0 9-9 9H104q-9 0-9-9Z" fill="#5095ff"/><path d="M98 150l62-43 62 43" fill={blue}/></g>;
}
function Screen({scene}:{scene:Scene}){
  return <g>
    <g>
      <rect x="64" y="28" width="192" height="121" rx="10" fill={ink}/>
      <rect x="71" y="35" width="178" height="108" rx="5" fill={scene==='code'?'#091c42':white}/>
      {scene==='code'?<g fontSize="12" fontFamily="monospace" fill="#78d9ff">
        {['> run project','  const app = {','    ready: true','  }','  ▍'].map((line,i)=><text key={line} className="dm-line" style={{animationDelay:i*.29+'s'}} x="88" y={58+17*i} fill={i===2?'#ffcc72':undefined}>{line}</text>)}</g>
        :scene==='health'?<g><path d="M80 90h160" stroke={ice} strokeWidth="2"/><path className="dm-beat" d="M80 90h35l10-17 12 26 15-45 15 62 12-26h61" stroke={mint} fill="none" strokeWidth="4"/></g>
        :<g><rect x="81" y="45" width="158" height="42" rx="5" fill={blue}/><UserRound x="93" y="53" color="white"/><path d="M129 61h65m-65 11h40" stroke={ice} strokeWidth="4"/>
        {[0,1,2].map(i=><rect key={i} className="dm-line" style={{animationDelay:i*.25+'s'}} x={81+54*i} y="97" width="49" height="34" rx="4" fill={ice}/>)}</g>}
    </g>
    <path d="M64 148h192l23 10q-1 7-11 7H52q-10 0-11-7Z" fill="#799bd2"/><path d="M43 157h234l-21-9H64Z" fill="#bdd7ff"/>
    {scene==='pdf'&&<g className="dm-drop"><rect x="222" y="72" width="64" height="80" rx="6" fill={white} stroke={ink} strokeWidth="2"/><FileText x="241" y="84" color={blue}/><text x="254" y="135" textAnchor="middle" fontWeight="800" fill="#e04852">PDF</text></g>}
  </g>;
}
function Illustration({scene:s}:{scene:Scene}){
  if(['code','health','portfolio','pdf'].includes(s))return <Screen scene={s}/>;
  if(['login','signup'].includes(s))return <g>
    <g className="dm-float">
      <rect x="82" y="47" width="156" height="98" rx="10" fill={white} stroke={ink} strokeWidth="2"/>
      <path d="M83 70V57q0-9 10-9h134q10 0 10 10v12Z" fill={blue}/>
      <text x="96" y="63" fill={white} fontWeight="800" fontSize="11">DInterns</text>
      <circle cx="119" cy="105" r="23" fill={ice}/><UserRound x="105" y="91" width="28" height="28" color={blue}/>
      <path d="M156 95h62m-62 13h43m-43 13h54" stroke="#81a8df" strokeWidth="5" className="dm-write"/>
    </g>
    {s==='login'&&<path className="dm-scan" d="M74 55h172" stroke={mint} strokeWidth="4"/>}
  </g>;
  if(['mail','bulk'].includes(s))return <g>
    {s==='bulk'&&[0,1].map(i=><Mail key={i} x={i?239:49} y={86} width="29" height="29" className="dm-line" style={{animationDelay:i*.4+'s'}} color={blue}/>)}
    <g className={s==='mail'?'dm-air':''}><Envelope/></g>
    {s==='mail'&&<g transform="translate(173 70)"><g className="dm-plane"><Plane width="54" height="54" fill={blue} color={ink}/></g></g>}
  </g>;
  if(s==='logout')return <g><rect x="110" y="26" width="100" height="136" rx="5" fill={ink}/><g className="dm-door"><rect x="115" y="31" width="90" height="131" fill={blue}/><circle cx="186" cy="104" r="6" fill={gold}/></g><path d="M82 162h156" stroke={ink} strokeWidth="4"/></g>;

  if(['paid','trophy','level','error'].includes(s)){
    const Icon=s==='trophy'?Trophy:s==='level'?Award:s==='paid'?Check:X;
    return <g>
      {s!=='error'&&Array.from({length:15},(_,i)=><rect key={i} className="dm-confetti" style={{animationDelay:-(i*.37)+'s'}} x={44+i*16} y="27" width="6" height="12" rx="2" fill={[blue,mint,gold,'#fa7275'][i%4]}/>)}
      <g className={s==='error'?'dm-shake':'dm-bounce'}>
        <circle cx="160" cy="90" r="54" fill={s==='error'?'#dd4058':s==='paid'?mint:ink}/>
        <Icon x="122" y="52" width="76" height="76" color={s==='paid'||s==='error'?white:gold} strokeWidth="1.7"/>
      </g>
      {s==='paid'&&<g className="dm-rise"><Coin x={71} y={141}/><Coin x={240} y={128}/></g>}
      {s==='level'&&<path d="M104 159h112" stroke={mint} strokeWidth="9" strokeLinecap="round" className="dm-write"/>}
    </g>;
  }
  if(s==='exam')return <g><circle cx="160" cy="94" r="60" fill={ink}/><circle cx="160" cy="94" r="65" stroke={blue} strokeWidth="5" fill="none" className="dm-count-ring"/>
    {[3,2,1].map((n,i)=><text x="160" y="117" fill={white} fontWeight="800" fontSize="64" textAnchor="middle" className="dm-count" style={{animationDelay:i*1.2+'s'}} key={n}>{n}</text>)}</g>;
  if(s==='settings')return <g><g transform="translate(66 40)"><g className="dm-spin"><Settings width="110" height="110" color={ink} fill="#95c4ff"/></g></g><g transform="translate(181 42)"><g className="dm-spin" style={{animationDirection:'reverse',animationDuration:'2.1s'}}><Settings width="78" height="78" color={blue} fill={ice}/></g></g></g>;
  if(s==='bell')return <g><g transform="translate(46 43)"><g className="dm-ring"><Bell width="94" height="94" color={ink} fill={gold}/></g></g>{[0,1].map(i=><g key={i} className="dm-line" style={{animationDelay:i*.37+'s'}}><rect x="164" y={48+46*i} width="97" height="36" rx="9" fill={white} stroke={blue}/><circle cx="182" cy={66+46*i} r="7" fill={blue}/><path d={'M198 '+(61+i*46)+'h46m-46 10h31'} stroke="#81a8df" strokeWidth="4"/></g>)}</g>;
  if(s==='pay'||s==='payout')return <g>
    <path d="M60 88l90-30v67H60Z" fill={ink}/><rect x="55" y="85" width="110" height="65" rx="11" fill={blue}/>
    <rect x="126" y="104" width="46" height="26" rx="7" fill={ink}/><circle cx="140" cy="117" r="4" fill={gold}/>
    {s==='pay'?<QrCode x="201" y="108" width="50" height="50" color={ink}/>:<UserRound x="201" y="107" width="50" height="50" color={ink} fill={ice}/>}
    <g className="dm-transfer"><Coin x={107} y={70}/></g></g>;
  if(s==='coupon')return <g className="dm-float"><path d="M68 55h184v27a13 13 0 0 0 0 26v27H68v-27a13 13 0 0 0 0-26Z" fill={gold} stroke={ink} strokeWidth="3"/>
    <path d="M195 56v78" stroke={ink} strokeDasharray="4 5" strokeWidth="2"/><text x="130" y="105" textAnchor="middle" fontSize={38} fontWeight="900" fill={ink}>{'%'}</text>
    <path d="M209 80h28m-28 10h28m-28 10h28m-28 10h28" stroke={ink} strokeWidth="3" className="dm-write"/><path d="M195 54v82" className="dm-write" stroke={white} strokeWidth="4"/></g>;
  if(s==='cloud'||s==='image')return <g><Cloud x="69" y="2" width="182" height="152" color={blue} fill={ice} strokeWidth="1.15"/>
    <g className="dm-rise">{s==='image'?<Image x="132" y="96" width="56" height="56" color={ink} fill={white}/>:<FileText x="132" y="96" width="56" height="56" color={ink} fill={white}/>}</g></g>;
  if(s==='remove')return <g><g className="dm-feed"><Paper/></g>{[0,1,2,3,4,5,6].map(i=><rect className="dm-strip" key={i} x={101+i*17} y="119" width="14" height={40-i%3*6} fill={white} stroke="#96b9ec"/>)}
    <rect x="77" y="84" width="166" height="47" rx="8" fill={ink}/><path d="M98 101h124" stroke="#7797c4" strokeWidth="6"/><circle cx="218" cy="119" r="4" fill="#ff7284"/></g>;
  return <g>
    <g className={s==='download'?'dm-download':''}><Paper scene={s} color={s==='certificate'?'#fff5cb':white}/></g>
    {s==='certificate'&&<path className="dm-write" d="M111 128q31-41 17-11t17-4q-12 24 3 5t6 4l21-6" stroke={ink} strokeWidth="2" fill="none"/>}
    {s==='download'&&<path d="M85 139v27h150v-27" fill="none" stroke={blue} strokeWidth="9" strokeLinejoin="round"/>}
    {s==='verify'&&<><rect x="126" y="55" width="68" height="68" fill={white}/><QrCode x="131" y="60" width="58" height="58" color={ink}/><ShieldCheck x="193" y="107" width="49" height="49" fill={mint} color={white}/></>}
    {['receipt','verify'].includes(s)&&<path className="dm-scan" d="M86 46h149" stroke={mint} strokeWidth="4" strokeLinecap="round"/>}
    {s==='receipt'&&<Coin x={212} y={132}/>}
    {s==='review'&&<g className="dm-search"><circle cx="166" cy="83" r="32" fill="#8edbff88" stroke={ink} strokeWidth="6"/><path d="M189 106l32 32" stroke={blue} strokeWidth="12" strokeLinecap="round"/></g>}
    {s==='result'&&[0,1,2,3].map(i=><Check key={i} x="178" y={49+19*i} color={mint} className="dm-line" style={{animationDelay:i*.3+'s'}}/>)}
    {s==='export'&&<g><path d="M139 52v88m32-88v88" stroke={mint} strokeWidth="3" className="dm-write"/><rect x="176" y="106" width="68" height="37" rx="7" fill="#098464"/><text x="210" y="131" textAnchor="middle" fontSize="16" fontWeight="800" fill={white}>XLSX</text></g>}
    {['approve','reject','certificate'].includes(s)&&<g className="dm-stamp">
      {s==='certificate'?<Award x="177" y="98" width="56" height="56" color="#b27009" fill={gold}/>:<g transform="rotate(-7 160 114)">
        <rect x="109" y="96" width="102" height="36" rx="5" fill={white} stroke={s==='reject'?'#dc3655':mint} strokeWidth="4"/>
        <text x="160" y="119" textAnchor="middle" fontWeight="900" fontSize="15" fill={s==='reject'?'#dc3655':mint}>{s==='reject'?'REJECT':'APPROVE'}</text></g>}
    </g>}
  </g>;
}
export function MotionArt({scene}:{scene:Scene}){
  switch(scene){
    case 'boot':case 'reapply':case 'otp':case 'verifyOtp':case 'password':
    case 'graduation':case 'recommendation':case 'submission':case 'handoff':
      return <ActionScene scene={scene}/>;
  }
  if(scene==='brand')return <OpeningBrand/>;
  if(scene==='card')return <CardPrinter/>;
  if(scene==='letter')return <OfferEnvelope/>;
  if(scene==='application')return <ApplicationTransfer/>;
  return <svg aria-hidden="true" viewBox="0 0 320 192" className="dm-art">
    <ellipse cx="160" cy="94" rx="122" ry="76" fill="#568fff13"/>

    <ellipse cx="160" cy="174" rx="84" ry="5" fill="#568fff28"/>
    <Illustration scene={scene}/>
  </svg>;
}
