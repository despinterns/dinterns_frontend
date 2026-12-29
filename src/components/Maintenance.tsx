import {type ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useData} from '../api/client';
import {Button} from './ui';
import './maintenance.css';

const team=[
  {light:'#84e5e2',shirt:'#2d999f',shadow:'#124259',skin:'#bb7252',hair:'#121526',shine:'#384161'},
  {light:'#adc9ff',shirt:'#4e75d9',shadow:'#202f71',skin:'#df9871',hair:'#291b29',shine:'#744342'},
  {light:'#ffbe87',shirt:'#ce6744',shadow:'#702e32',skin:'#995338',hair:'#120f1c',shine:'#483348'},
  {light:'#d2adff',shirt:'#805cc4',shadow:'#392461',skin:'#ce8663',hair:'#21192d',shine:'#584264'}
];

function Developer({index:i}:{index:number}){
  const {light,shirt,shadow,skin,hair,shine}=team[i];
  const headphones=i===0||i===3;
  return <g>
    <defs>
      <linearGradient id={'jacket'+i} x2="0" y2="1">
        <stop stopColor={light}/><stop offset=".26" stopColor={shirt}/><stop offset="1" stopColor={shadow}/>
      </linearGradient>
      <radialGradient id={'hair'+i} cx=".32" cy=".18" r=".8">
        <stop stopColor={shine}/><stop offset=".68" stopColor={hair}/><stop offset="1" stopColor="#0a0c1b"/>
      </radialGradient>
    </defs>
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
      <path d="M25 202h31l6 12H24Z" fill="#122037" stroke="#536183"/>
      {[0,1,2].map(row=><path key={row} d={'M31 '+(205+row*3)+'h25'} stroke="#7ca8d5" strokeWidth="1.6" strokeDasharray="3 1"/>)}
      <g className="office-hand" style={{animationDelay:-(i*.37+side*.23)+'s',animationDuration:(.86+i*.07+side*.04)+'s'}}>
        <path d="M48 226Q55 218 51 211L42 210 36 219Z" fill={skin}/>
        {[0,1,2,3].map(n=><path className="office-finger" key={n}
          d={'M'+(43+n*2.8)+' 212q0 -4 -3 '+(-6-n%2*2)}
          stroke={skin} strokeLinecap="round" strokeWidth="2.9" fill="none"
          style={{animationDelay:-(n*.19+i*.13+side*.15)+'s'}}/>)}
        <path d="M35 214l15 7 -7 9 -12 -7Z" fill={shadow}/>
      </g>
    </g>)}
    <g className="office-dev" style={{animationDelay:-i*1.84+'s'}}>
      <path d="M-49 263Q-52 225 -42 207Q-40 202 -29 199L-12 192H12L29 199Q41 202 43 208Q52 232 49 263Z" fill={'url(#jacket'+i+')'}/>
      <path d="M-41 205Q-29 215 -33 242L-45 251Q-33 227 -41 205M41 205Q29 215 33 242L45 251Q33 227 41 205" fill={shadow} opacity=".58"/>
      <path d="M-34 201L-17 196Q0 205 17 196L34 201" stroke={light} fill="none" opacity=".75"/>
      <path d="M-11 174L-13 194Q0 204 13 194L11 174" fill={skin}/>
      <path d="M-11 176H11L12 190Q-2 186 -12 192Z" fill="#421829" opacity=".48"/>
      {i===0||i===2?<g>
        <path d="M-25 194Q-23 186 -13 188Q0 194 13 188Q23 186 25 194L32 201Q24 218 0 225Q-24 218 -32 201Z" fill={shadow}/>
        <path d="M-27 194Q0 209 27 194L30 201Q18 216 0 221Q-18 216 -30 201Z" fill={shirt}/>
        <path d="M-24 194Q0 204 24 194M-26 202Q-19 210 -8 211" fill="none" stroke={light} strokeWidth="2" opacity=".65"/>
      </g>:<path d="M-17 190Q0 199 17 190L21 196Q0 207 -21 196Z" fill={shadow}/>}
      <g className="office-head" style={{animationDelay:-i*2.12+'s'}}>
        <path d="M-22 152Q-28 166 -21 172L-17 171Q0 195 17 171L21 172Q28 166 22 152Z" fill={skin}/>
        <g fill={'url(#hair'+i+')'}>
          {i===0&&<path d="M-22 159Q-27 148 -22 138L-26 140Q-19 127 -9 128L-13 125Q-3 121 8 126L18 125L15 129Q28 132 23 156L19 164Q17 181 9 182L-10 182Q-19 179 -20 163Z"/>}
          {i===1&&<>
            <path d="M-22 171Q-31 131 0 129Q32 130 22 171Q20 184 8 188L-8 188Q-20 184 -22 171"/>
            <path d="M-22 151Q-10 138 5 134M-18 167Q-14 149 4 137M18 166Q20 148 10 137M-10 181Q-14 164 -6 154" stroke={shine} fill="none" opacity=".62"/>
            <ellipse cx="5" cy="132" rx="13" ry="6" fill={light}/>
            <path d="M-8 133C-16 129 -12 115 -4 115Q6 108 15 116C24 121 21 135 12 135Q0 139 -8 133"/>
            <path d="M-9 126Q-6 114 7 117M0 133Q14 132 15 123" stroke={shine} strokeWidth="2" fill="none"/>
          </>}
          {i===2&&<>
            <path d="M-22 147Q-23 182 -11 182Q0 179 11 182Q23 182 22 147Z"/>
            {[-18,-10,0,10,18].map((x,n)=><g key={x}>
              <circle cx={x} cy={136+Math.abs(x)*.38} r={9+n%2}/>
              <circle cx={x*.83} cy={131+Math.abs(x)*.3-n%2*4} r="8"/>
              <circle cx={x*.9} cy={149+Math.abs(x)*.22} r="8"/>
            </g>)}
          </>}
          {i===3&&<>
            <path d="M-23 161C-29 119 25 117 24 155Q22 179 29 190Q39 210 21 218Q27 211 21 205Q13 218 -6 214Q-35 221 -28 193Q-22 179 -23 161"/>
            <path d="M-15 146Q-10 132 2 132M8 134Q20 143 15 167T22 204M-9 165Q-6 181 -17 197M3 154Q9 179 2 202" stroke={shine} fill="none" strokeWidth="2" opacity=".65"/>
          </>}
        </g>
        {headphones&&<g>
          <path d="M-26 163V151C-26 115 26 115 26 151V163" fill="none" stroke="#10182b" strokeWidth="6"/>
          <path d="M-27 157V151C-27 114 27 114 27 151V157" fill="none" stroke="#95b1d1" strokeWidth="2"/>
          {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
            <rect x="19" y="151" width="12" height="25" rx="6" fill="#080f22"/>
            <rect x="24" y="153" width="7" height="20" rx="3" fill="#354263"/>
            <path d="M29 157v11" stroke={light} strokeWidth="2" strokeLinecap="round"/>
          </g>)}
        </g>}
      </g>
    </g>
  </g>;
}

function Office(){
  return <svg viewBox="0 0 720 305" role="img" aria-label="Four developers working in the DInterns office at dusk">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#455acd"/><stop offset="1" stopColor="#ffa797"/></linearGradient>
      <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#0f2246"/><stop offset="1" stopColor="#314d88"/></linearGradient>
    </defs>
    <rect width="720" height="305" fill="url(#wall)"/>
    {[20,514].map(x=><g transform={'translate('+x+' 16)'} key={x}>
      <rect width="186" height="164" rx="8" fill="url(#sky)"/>{x===514&&<circle cx="135" cy="38" r="15" fill="#ffefc7"/>}
      {[78,95,59,80,66,102].map((y,i)=><g key={i} transform={'translate('+i*31+' '+y+')'}>
        <rect width="31" height={164-y} fill={i%2?'#293863':'#222c55'}/>
        {[6,18,30,42,54].map(v=><path key={v} d={'M6 '+v+'h5m7 0h6'} stroke={v===30?'#ffe49b':'#7188bf'} strokeWidth="4"/>)}
      </g>)}<path d="M93 0v164M0 68h186" stroke="#172746" strokeWidth="5"/>
    </g>)}
    <image href="/logo.png" x="261" y="35" width="44" height="44"/>
    <text x="314" y="68" fontSize="34" fontWeight="800" fill="white">DInterns</text>
    <rect y="210" width="720" height="18" fill="#b37552"/><rect y="228" width="720" height="77" fill="#101e39"/>
    {team.map(({shirt},i)=><g key={shirt} transform={'translate('+(91+179*i)+' 0)'}>
      <path d="M0 182v26m-22 0h44" stroke="#8da6bc" strokeWidth="7"/>
      <rect x="-70" y="107" width="140" height="87" rx="7" fill="#07142f" stroke="#7693c3" strokeWidth="3"/>
      {[0,1,2,3,4,5].map(j=><path className="office-line" key={j} d={'M'+(-60+j%3*6)+' '+(121+j*11)+'h'+(78+j%4*10)} stroke={['#67dfff','#f6ab79','#7ce5c2'][j%3]} strokeWidth="4" style={{animationDelay:-(j+i)*.38+'s'}}/>)}
      <Developer index={i}/>
      <rect x="-39" y="226" width="78" height="90" rx="17" fill="#182947" stroke="#40577c" strokeWidth="3"/>
      <path d="M-20 244h40" stroke="#516b97" strokeWidth="5" strokeLinecap="round"/>
    </g>)}
  </svg>;
}
const sections:Record<string,string>={'skill-certification':'exams','virtual-labs':'labs','college-coordinator':'coordinators',coordinator:'coordinators',internships:'internships',documents:'internships',contact:'contact',support:'contact',help:'contact','verify-certificate':'verification',p:'portfolio',portfolio:'portfolio'};
export function MaintenanceGate({children}:{children:ReactNode}){
  const {pathname}=useLocation();
  const path=pathname.toLowerCase().replace(/^\/student\//,'/').split('/')[1];
  const status=useData<{maintenance?:string[];mailDomain?:string}>('/settings/public',true,30000);
  const off=status.data?.maintenance??[];
  if(['admin','login','recover','email-preferences','linkedin'].includes(path)||(!off.includes('site')&&!off.includes(sections[path])))return children;
  return <main className="office-page"><section className="office-panel">
    <Office/><div><small>DINTERNS · MAINTENANCE</small>
      <h1>We’re working on {off.includes('site')?'the site':'this section'}</h1>
      <p>Our team is making updates. This page will reopen automatically when it’s ready.</p>
      <div className="actions"><Button busy={status.isFetching} onClick={()=>status.refetch()}>Check again</Button>
        {!off.includes('site')&&<Link className="btn secondary" to="/">Go home</Link>}</div>
      <a href={'mailto:support@'+(status.data?.mailDomain??'dinterns.online')}>support@{status.data?.mailDomain??'dinterns.online'}</a>
    </div>
  </section></main>;
}
