import {useSyncExternalStore} from 'react';
import {NavLink} from 'react-router-dom';
import {Moon,Sun,House,BriefcaseBusiness,GraduationCap,Monitor,LayoutDashboard,LogIn} from 'lucide-react';

const key='dinterns.theme';
const system=matchMedia('(prefers-color-scheme: dark)');
let preference:string|null=null;
function sync(){
  try{preference=localStorage.getItem(key);}catch{/* Storage may be disabled. */}
  apply();
}
function apply(){
  document.documentElement.dataset.theme=preference==='dark'||(preference!=='light'&&system.matches)?'dark':'light';
  window.dispatchEvent(new Event('dinterns:theme'));
}
sync();
system.addEventListener('change',apply);
window.addEventListener('storage',event=>{if(!event.key||event.key===key)sync();});
function subscribe(update:()=>void){
  window.addEventListener('dinterns:theme',update);
  return ()=>window.removeEventListener('dinterns:theme',update);
}
export function ThemeButton(){
  const dark=useSyncExternalStore(subscribe,()=>document.documentElement.dataset.theme==='dark');
  const Icon=dark?Sun:Moon;
  const title=dark?'Switch to light mode':'Switch to dark mode';
  return <button className="icon-btn theme-toggle" title={title} aria-label={title} onClick={()=>{
    preference=dark?'light':'dark';
    try{localStorage.setItem(key,preference);}catch{/* Keep this session's choice. */}
    apply();
  }}><Icon size={21}/></button>;
}

export function MobileBar({role}:{role?:string}){
  return <nav className="mobile-bar" aria-label="Quick navigation">
    <NavLink to="/" end><House/>Home</NavLink>
    <NavLink to="/internships"><BriefcaseBusiness/>Internships</NavLink>
    <NavLink to="/skill-certification"><GraduationCap/>Exams</NavLink>
    <NavLink to="/virtual-labs"><Monitor/>Labs</NavLink>
    {role?<NavLink to={'/'+role}><LayoutDashboard/>Dashboard</NavLink>:<NavLink to="/login"><LogIn/>Login</NavLink>}
  </nav>;
}
