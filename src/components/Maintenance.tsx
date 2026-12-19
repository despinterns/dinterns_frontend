import {type ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {useData} from '../api/client';
import {Button} from './ui';
import './maintenance.css';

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
    {['#48b6af','#597cff','#cc7250','#855cc8'].map((shirt,i)=><g key={shirt} transform={'translate('+(91+179*i)+' 0)'}>
      <path d="M0 182v26m-22 0h44" stroke="#8da6bc" strokeWidth="7"/>
      <rect x="-70" y="107" width="140" height="87" rx="7" fill="#07142f" stroke="#7693c3" strokeWidth="3"/>
      {[0,1,2,3,4,5].map(j=><path className="office-line" key={j} d={'M'+(-60+j%3*6)+' '+(121+j*11)+'h'+(78+j%4*10)} stroke={['#67dfff','#f6ab79','#7ce5c2'][j%3]} strokeWidth="4" style={{animationDelay:-(j+i)*.38+'s'}}/>)}
      <g className="office-dev" style={{animationDelay:-i*.61+'s'}}>
        <path d="M-48 272Q-50 194 -12 191h24Q50 194 48 272" fill={shirt}/>
        <path className="office-hand" d="M-32 220l-21 -13M32 220l21 -13" fill="none" stroke="#cc8969" strokeWidth="12" strokeLinecap="round" style={{animationDelay:-i*.12+'s'}}/>
        <rect x="-12" y="175" height="25" width="24" rx="8" fill="#c88969"/>
        <ellipse cy="161" rx="26" ry="30" fill="#d69978"/>
        <rect x="-27" y="129" width="54" height={i%2?65:51} rx="22" fill="#151b2d"/>
        {i%2===1?<circle cy="134" cx="9" r="15" fill="#151b2d"/>:<path d="M-28 166v-10a28 28 0 0 1 56 0v10" stroke="#a7ccff" strokeWidth="5" fill="none"/>}
      </g>
      <rect x="-39" y="226" width="78" height="90" rx="17" fill="#182947" stroke="#40577c" strokeWidth="3"/>
      <path d="M-20 244h40" stroke="#516b97" strokeWidth="5" strokeLinecap="round"/>
    </g>)}
  </svg>;
}
const sections:Record<string,string>={'skill-certification':'exams','virtual-labs':'labs','college-coordinator':'coordinators',coordinator:'coordinators',internships:'internships',documents:'internships',contact:'contact',support:'contact',help:'contact','verify-certificate':'verification',p:'portfolio',portfolio:'portfolio'};
export function MaintenanceGate({children}:{children:ReactNode}){
  const {pathname}=useLocation();
  const path=pathname.toLowerCase().replace(/^\/student\//,'/').split('/')[1];
  const status=useData<{maintenance?:string[]}>('/settings/public',true,30000);
  const off=status.data?.maintenance??[];
  if(['admin','login','recover','email-preferences','linkedin'].includes(path)||(!off.includes('site')&&!off.includes(sections[path])))return children;
  return <main className="office-page"><section className="office-panel">
    <Office/><div><small>DINTERNS · MAINTENANCE</small>
      <h1>We’re working on {off.includes('site')?'the site':'this section'}</h1>
      <p>Our team is making updates. This page will reopen automatically when it’s ready.</p>
      <div className="actions"><Button busy={status.isFetching} onClick={()=>status.refetch()}>Check again</Button>
        {!off.includes('site')&&<Link className="btn secondary" to="/">Go home</Link>}</div>
      <a href="mailto:support@dinterns.online">support@dinterns.online</a>
    </div>
  </section></main>;
}
