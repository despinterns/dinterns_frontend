import {MyIdentityCard} from './IdentityCard';
import {PageTransition} from './PageTransition';
import './admin-shell.css';
import {ThemeButton,MobileBar} from './Appearance';
import {Fragment,Suspense,useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {Link,NavLink,Navigate,Outlet,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {UpdatePopup} from './Updates';
import {ArrowUpRight,ChevronDown,Menu,X,BadgeCheck,Globe,LogOut,LayoutDashboard,BriefcaseBusiness,ShieldCheck,Bell,LifeBuoy,UserRound,GraduationCap,ClipboardList,FolderKanban,UsersRound,Star,CreditCard,Award,Settings,Mail,TicketPercent,Instagram,Send,Monitor,Megaphone,Database} from 'lucide-react';
import {useQueryClient} from '@tanstack/react-query';
import {request,siteUrl,useAccount,useAction,useData} from '../api/client';
import {initials} from '../types';
import {Brand,Fault,Loader} from './ui';
import {Notifications} from './Notifications';
import {PageErrorBoundary} from './PageErrorBoundary';
import {officialTelegramUrl} from './TelegramLink';

const internshipLinks=[['Apply Internship','/internships'],['Verify Certificate','/verify-certificate'],['Internship Documents','/documents']];
const legalLinks=[['Terms & Conditions','/terms'],['Privacy Policy','/privacy'],['College Coordinator Policy','/coordinator-policy']];
function Drop({label,ariaLabel,children}:{label:ReactNode;ariaLabel?:string;children:ReactNode}){
  const [mode,setMode]=useState<'hover'|'click'|null>(null);
  const closeTimer=useRef<number>(undefined);
  const trigger=useRef<HTMLButtonElement>(null);
  const location=useLocation(),menuId=useId();
  const open=mode!==null;
  useEffect(()=>{
    setMode(null);
    return ()=>window.clearTimeout(closeTimer.current);
  },[location]);
  useEffect(()=>{
    if(!open)return;
    const closeOnEscape=(event:KeyboardEvent)=>{
      if(event.key!=='Escape')return;
      if(trigger.current?.parentElement?.contains(document.activeElement)){
        event.preventDefault();
        trigger.current.focus();
      }
      setMode(null);
    };
    document.addEventListener('keydown',closeOnEscape);
    return ()=>document.removeEventListener('keydown',closeOnEscape);
  },[open]);
  return <div className="nav-drop"
    onPointerEnter={event=>{
      if(event.pointerType!=='mouse')return;
      window.clearTimeout(closeTimer.current);
      setMode(current=>current??'hover');
    }}
    onPointerLeave={event=>{
      if(event.pointerType!=='mouse')return;
      const root=event.currentTarget;
      closeTimer.current=window.setTimeout(()=>{
        const focused=document.activeElement;
        if(focused!==trigger.current&&root.contains(focused))return;
        setMode(current=>current==='hover'?null:current);
      },180);
    }}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setMode(null);}}>
    <button ref={trigger} type="button" className="nav-trigger" aria-label={ariaLabel} aria-expanded={open} aria-controls={open?menuId:undefined} onClick={()=>setMode(current=>current==='click'?null:'click')}>{label}<ChevronDown size={15}/></button>
    {open&&<div id={menuId} className="dropdown">{children}</div>}
  </div>;
}
function PortfolioFeatureLink(){
  const settings=useData<{portfolioEnabled?:boolean}>('/settings/public',true,30000);
  return settings.data?.portfolioEnabled?<Link to="/#student-portfolio">Student Portfolio</Link>:null;
}
function NavItems(){return <><NavLink to="/" end>Home</NavLink><Drop label="Internships">{internshipLinks.map(([title,link])=><NavLink key={link} to={link}>{title}</NavLink>)}</Drop><NavLink to="/skill-certification">Skill Certification</NavLink><NavLink to="/virtual-labs">Virtual Labs</NavLink><NavLink to="/contact">Contact Us</NavLink><Drop label="More"><PortfolioFeatureLink/><NavLink to="/college-coordinator">Become a College Coordinator</NavLink>{legalLinks.map(([title,link])=><NavLink key={link} to={link}>{title}</NavLink>)}</Drop></>;}
const dashboardLabel={student:'Student Dashboard',coordinator:'Coordinator Dashboard',admin:'Admin Dashboard',employee:'Employee Dashboard'};
const accountRoleLabel={student:'Student',coordinator:'College Coordinator',admin:'Admin',employee:'Employee'};
function useLogout(){
  const client=useQueryClient(),navigate=useNavigate();
  const [error,setError]=useState<unknown>(null);
  const [busy,setBusy]=useState(false);
  return {error,busy,logout:async()=>{
    setBusy(true);setError(null);
    try{await request('/auth/logout');await client.cancelQueries();client.clear();client.setQueryData(['account'],null);navigate('/');}
    catch(failure){setError(failure);}finally{setBusy(false);}
  }};
}
export function PublicLayout(){
  const account=useAccount(),location=useLocation();
  const [expanded,setExpanded]=useState(false);
  const [docked,setDocked]=useState(()=>window.scrollY>8);
  const {error,busy,logout}=useLogout();
  useEffect(()=>{
    const syncNavbar=()=>setDocked(window.scrollY>8);
    window.addEventListener('scroll',syncNavbar,{passive:true});
    syncNavbar();
    return ()=>window.removeEventListener('scroll',syncNavbar);
  },[]);
  useEffect(()=>{setExpanded(false);},[location]);
  const user=account.data;
  const [params]=useSearchParams();
  const next=params.get('next'),ref=params.get('ref');
  const authParams=new URLSearchParams();
  if(next)authParams.set('next',next);
  if(ref)authParams.set('ref',ref);
  const authSuffix=['/login','/signup','/recover'].includes(location.pathname)&&authParams.size?'?'+authParams:'';
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <div className="nav-wrap" data-docked={docked}><header className="public-nav">
      <Brand/>
      <nav className="desktop-nav" aria-label="Main navigation"><NavItems/></nav>
      <div className="nav-actions">
        {user?<><Link className="btn primary nav-dashboard" to={'/'+user.role}>{dashboardLabel[user.role]}</Link><ThemeButton/><Drop ariaLabel="Profile" label={<span className="avatar" aria-hidden>{initials(user.fullName)}</span>}><Link to={'/'+user.role}>{dashboardLabel[user.role]}</Link><button disabled={busy} onClick={logout}>Logout</button></Drop></>
          :<><ThemeButton/><Link className="login-link" to={'/login'+authSuffix}>Login</Link><Link className="btn primary signup-link" to={'/signup'+authSuffix}>Sign Up</Link></>}
        <button className="icon-btn mobile-trigger" aria-label={expanded?'Close navigation':'Open navigation'} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?<X size={23}/>:<Menu size={23}/>}</button>
      </div>
      {expanded&&<nav aria-label="Mobile navigation" className="mobile-nav"><NavItems/>{user?<Link to={'/'+user.role}>Dashboard</Link>:<div className="actions"><Link className="btn secondary" to={'/login'+authSuffix}>Login</Link><Link className="btn primary" to={'/signup'+authSuffix}>Sign Up</Link></div>}</nav>}
    </header>{error!=null&&<Fault error={error}/>}</div>
    <main id="main"><PageErrorBoundary key={location.pathname}><PageTransition/><Outlet/></PageErrorBoundary></main>{location.pathname==='/'&&<UpdatePopup/>}<Footer/><MobileBar role={user?.role}/>{user&&<Notifications key={user._id}/>}
  </>;
}
const footerGroups=[
  ['Explore',[['Home','/'],['Available Internships','/internships'],['Apply Internship','/internships'],['Verify Certificate','/verify-certificate'],['Internship Documents','/documents']]],
  ['Company',[['About DInterns','/about'],['Contact Us','/contact'],...legalLinks]],
  ['Resources',[['Internship Guidelines','/guidelines'],['Frequently Asked Questions','/contact#faq'],['Student Dashboard','/student'],['Certificate Verification','/verify-certificate'],['Payment & Refund Policy','/refunds'],['Email Preferences','/email-preferences']]],
] as const;
function Footer(){
  const {data}=useData<{siteVersion?:string}>('/settings/public');
  return <footer className="footer">
  <div className="container footer-grid"><div><Brand light/><p>Empowering students through accessible virtual internships, practical projects and skill development.</p></div>
  {footerGroups.map(([group,links])=><div key={group}><h3>{group}</h3>{links.map(([title,to])=><Link key={title} to={to}>{title}</Link>)}{group==='Resources'&&<PortfolioFeatureLink/>}</div>)}
  <div><h3>Contact Us</h3><a href={siteUrl}><Globe size={16}/>{new URL(siteUrl).hostname}</a>
    <div className="footer-msme"><BadgeCheck size={23} aria-hidden="true"/><strong>MSME Registered</strong></div>
  </div></div>
  <div className="container footer-bottom"><span className="footer-credit">&copy; {new Date().getFullYear()} DInterns. All rights reserved.
      <small aria-label="DInterns version">Version v{data?.siteVersion||'0.1.1'}</small>
    </span>
    <div className="footer-social" aria-label="DInterns social channels">
      <a href={officialTelegramUrl} target="_blank" rel="noopener noreferrer" aria-label="DInterns Official Telegram Channel"><span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.9 3.2 2.7 10.4c-1.3.5-1.2 1.2-.2 1.5l4.6 1.5c.7.2 1.3.1 1.9-.3l8.1-5.2c.4-.2.6.1.3.4l-6.3 5.9c-.7.7-.6 1.2.1 1.7l6.1 4.4c.9.6 1.6.3 1.9-.9l3-14.9c.2-1.2-.3-1.7-1.3-1.3Z"/></svg></span>Telegram</a>
      <a href="https://www.instagram.com/dinterns_official?knvt=aTN5czNwYjVrdHVv" target="_blank" rel="noopener noreferrer" aria-label="DInterns on Instagram"><span aria-hidden="true"><Instagram size={18} strokeWidth={2.2}/></span>Instagram</a>
    </div>
    <div className="footer-legal"><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms &amp; Conditions</Link><Link to="/cookies">Cookies Policy</Link></div>
  </div>
</footer>;}
const studentNav=[['Overview','overview',LayoutDashboard],['Joined Internships','internships',BriefcaseBusiness],['Skill Certification','/skill-certification',Award],['Virtual Labs','virtual-labs',Monitor],['Verify Certificate','/verify-certificate',ShieldCheck],['Help & Support','support',LifeBuoy],['Profile','profile',UserRound]] as const;
function PortfolioNav(){
  const settings=useData<{portfolioEnabled?:boolean}>('/settings/public',true,30000);
  return settings.data?.portfolioEnabled?<NavLink to="/student/portfolio"><FolderKanban size={18}/>Portfolio</NavLink>:null;
}
type AdminNavItem=[label:string,path:string,icon:typeof LayoutDashboard,access?:'admin'|'manager'|'payout-setup'];
const adminNav:readonly AdminNavItem[]=[
  ['Overview','overview',LayoutDashboard],
  ['Internship Applications','applications',ClipboardList],
  ['Task Submissions','submissions',FolderKanban],
  ['Users & Management','users',UsersRound],
  ['Internship Domains','domains',BriefcaseBusiness],
  ['Manage Examinations','examinations',ClipboardList],
  ['Manage Labs','virtual-labs',Monitor,'admin'],
  ['Certificates','certificates',Award],
  ['Reviews','reviews',Star],
  ['Support Requests','support',LifeBuoy],
  ['Support Mails','support-mails',Mail],
  ['Send Mail','send-mail',Mail],
  ['Custom Mail','custom-mail',Mail,'admin'],
  ['Send Notifications','notifications',Bell],
  ['Broadcast','broadcast',Send,'admin'],
  ["What’s New & Promotions",'updates',Megaphone,'admin'],
  ['Payments','payments',CreditCard],
  ['Promo Codes','promos',TicketPercent],
  ['Manage Portfolios','portfolios',FolderKanban,'admin'],
  ['Webmail Management','webmail',Mail,'manager'],
  ['Payout Management','payout-management',CreditCard,'manager'],
  ['Payment History','payment-history',ClipboardList,'manager'],
  ['Sign in as Payout Manager','payout-setup',ShieldCheck,'payout-setup'],
  ['Employees','employees',UsersRound,'admin'],
  ['College Coordinators','coordinators',GraduationCap],
  ['System Health','health',LayoutDashboard,'admin'],
  ['Storage Management','storage',Database,'admin'],
  ['Maintenance','maintenance',Settings,'admin'],
  ['Account Security','security',ShieldCheck,'admin'],
  ['Payout Settings','payout-settings',Settings,'manager'],
  ['Settings','settings',Settings],
];
const adminGroups:Record<string,string>={overview:'Workspace',domains:'Programmes',reviews:'Communication',payments:'Management',health:'System'};
const coordinatorNav=[['Overview','overview',LayoutDashboard],['Student Dashboard','/student',GraduationCap],['Help & Support','/student/support',LifeBuoy]] as const;
const assignableAdminNav=adminNav.filter(([, , , access])=>!access);
export const employeeAdminPages=assignableAdminNav.map(([label,path])=>({label,path}));
export function DashboardLayout({role}:{role:'student'|'coordinator'|'admin'|'employee'}){
  const account=useAccount(),location=useLocation(),navigate=useNavigate();
  const [drawer,setDrawer]=useState(false);
  const {error,busy,logout}=useLogout();
  const user=account.data;
  const [cardOpen,setCardOpen]=useState(false);
  const employeeAdmin=role==='admin'&&user?.role==='employee';
  const canAccess=Boolean(user&&(user.role===role||employeeAdmin||(role==='student'&&user.role==='coordinator')));
  const opened=location.pathname.split('/')[2]??'';
  const payoutAccess=useData<{manager:boolean;signInAvailable:boolean}>('/admin/payout-access',role==='admin'&&user?.role==='admin',15000);
  // Fetch the requested dashboard module in parallel with the session check.
  useEffect(()=>{
    if(role==='admin'&&['','overview','applications','submissions','users','domains','reviews','support','payments','certificates','settings'].includes(opened))
      void import('../pages/admin/Admin').catch(()=>{});
    if(role==='student'&&(!opened||opened==='overview'))void import('../pages/student/Learning').catch(()=>{});
    if(role==='student'&&opened==='profile')void import('../pages/student/Profile').catch(()=>{});
    if(role==='student'&&opened==='internships'&&location.pathname.split('/').length<=3)
      void import('../pages/student/Student').catch(()=>{});
  },[role,location.pathname]);
  const activity=useData<{through:string;sections:Record<string,boolean>}>('/admin/activity',role==='admin'&&user?.role==='admin',30000);
  const cache=useQueryClient();
  // Apply the acknowledged checkpoint locally. A newer poll may already contain new activity.
  const seen=useAction();
  const lastOpened=useRef('');
  function markSeen(section:string){
    const data=activity.data;
    if(section==='virtual-labs'&&data?.sections[section])void cache.invalidateQueries({queryKey:['/admin/virtual-labs/reviews']});
    if(data?.sections[section])seen.mutate({path:'/admin/activity',method:'PATCH',body:{section,through:data.through}},{
      onSuccess:()=>cache.setQueryData<typeof data>(['/admin/activity'],current=>
        current?.through===data.through?{...current,sections:{...current.sections,[section]:false}}:current),
    });
  }
  useEffect(()=>{
    if(role!=='admin'||!activity.data||lastOpened.current===opened)return;
    lastOpened.current=opened;
    markSeen(opened);
  },[activity.data,opened,role]);
  useEffect(()=>{setDrawer(false);},[location]);
  useEffect(()=>{if(account.isSuccess&&!user)navigate('/login?next='+encodeURIComponent(location.pathname+location.search),{replace:true});},[account.isSuccess,user,location,navigate]);
  if(account.error)return <div className="container content-page"><Fault error={account.error} retry={account.refetch}/></div>;
  if(account.isPending||!user)return <Loader/>;
  if(!canAccess)return <div className="container content-page"><h1>Access restricted</h1><Link className="btn primary" to={'/'+user.role}>Go to your dashboard</Link></div>;
  const assigned=assignableAdminNav.filter(([,path])=>user.employeePages?.includes(path));
  if(employeeAdmin&&!opened)return <Navigate to={assigned.length?'/admin/'+assigned[0][1]:'/employee'} replace/>;
  if(employeeAdmin&&!assigned.some(([,path])=>path===opened))return <div className="container content-page"><h1>Access restricted</h1><Link className="btn primary" to="/employee">Employee Dashboard</Link></div>;
  const managerPage=['webmail','payout-management','payout-settings','payment-history'].includes(opened);
  const fullAdminNav=adminNav.filter(([, , , access])=>{
    if(access==='manager')return payoutAccess.data?.manager;
    if(access==='payout-setup')return !payoutAccess.data?.manager&&payoutAccess.data?.signInAvailable;
    return true;
  });
  const nav=role==='admin'?(employeeAdmin?[['Employee Dashboard','/employee',LayoutDashboard] as const,...assigned]:fullAdminNav):role==='employee'?[['Overview','overview',LayoutDashboard] as const,['Custom Mail','custom-mail',Mail] as const,...assigned.map(([label,path,Icon])=>[label,'/admin/'+path,Icon] as const)]:
    role==='coordinator'?coordinatorNav:user.role==='coordinator'?[...studentNav,['Coordinator Dashboard','/coordinator',GraduationCap] as const]:studentNav;
  return <div className={role==='admin'?'dashboard admin-shell':'dashboard'}>
    <a href="#dashboard-main" className="skip">Skip to dashboard content</a>
    {drawer&&<button type="button" className="drawer-scrim" aria-label="Close sidebar" onClick={()=>setDrawer(false)}/>}
    <aside id="dashboard-sidebar" className={'sidebar '+(drawer?'shown':'')}>
      <div className="sidebar-header">
        <Brand light/>
        {(role!=='admin'||employeeAdmin)&&<div className="sidebar-label">{employeeAdmin?'Administration':dashboardLabel[role]}</div>}
      </div>
      <nav aria-label={role+' navigation'}>
        {nav.map(([label,path,Icon])=><Fragment key={path}>
          {role==='admin'&&!employeeAdmin&&adminGroups[path]&&<div className="admin-group">{adminGroups[path]}</div>}
          <NavLink to={path.startsWith('/')?path:'/'+role+'/'+path}
          onClick={()=>{if(role==='admin'&&path===opened)markSeen(path);}}>
          <Icon size={18}/>{label}{role==='admin'&&activity.data?.sections[path]&&<span className="admin-nav-dot" role="img" aria-label="New records"/>}
        </NavLink></Fragment>)}
        {role==='student'&&<PortfolioNav/>}
        {role!=='admin'&&<NavLink to="/coordinator-policy"><ShieldCheck size={18}/>College Coordinator Policy</NavLink>}
      </nav>
      <div className="sidebar-account">
        <button type="button" className="sidebar-view-id" aria-label={'View ID card for '+user.fullName} title="View ID card" aria-haspopup="dialog" onClick={()=>{setDrawer(false);setCardOpen(true);}}/>
        <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
        <div className="sidebar-account-details">
          <strong>{user.fullName}</strong>
          <div className="sidebar-account-actions">
            <small>{accountRoleLabel[user.role]}</small>
            <button type="button" className="sidebar-logout" onClick={logout} disabled={busy}><LogOut size={14} aria-hidden="true"/>Logout</button>
          </div>
        </div>
      </div>
    </aside>
    {cardOpen&&<MyIdentityCard accountId={user._id} key={'card-'+user._id} close={()=>setCardOpen(false)}/>}
    <div className="dashboard-main"><header className="dash-top"><div><button className="icon-btn mobile-trigger" onClick={()=>setDrawer(!drawer)} aria-label="Toggle sidebar" aria-expanded={drawer} aria-controls="dashboard-sidebar"><Menu size={22}/></button>{role==='admin'?<span className="admin-crumb"><LayoutDashboard size={18}/>Administration <span>/</span> <strong>{adminNav.find(([,path])=>path===opened)?.[0]}</strong></span>:<Link to="/">DInterns home</Link>}</div><div>{role==='admin'&&<Link className="admin-home" to="/">DInterns home <ArrowUpRight size={16}/></Link>}<ThemeButton/></div></header>
    <main id="dashboard-main" className="dash-content">
      {error!=null&&<Fault error={error}/>}
      <PageErrorBoundary key={location.pathname}>
      {role==='admin'&&managerPage&&!payoutAccess.data?.manager?(payoutAccess.isPending?<Loader/>:<div className="panel form-panel">Only the payout manager can open this page.</div>):
        <Suspense fallback={<Loader text="Loading page…"/>}><PageTransition/><Outlet/></Suspense>}
      </PageErrorBoundary>
    </main></div><MobileBar role={role}/><Notifications key={user._id}/>
  </div>;
}
