import {useEffect,useState,lazy,Suspense} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Award,BookOpen,BriefcaseBusiness,Check,ChevronRight,Clock3,GraduationCap,IdCard,LayoutGrid,LockKeyhole,Medal,Monitor,Rocket,Sparkles,Star,Trophy,Layers,Flag,CalendarDays} from 'lucide-react';
import {useAccount,useData} from '../../api/client';
import {day,initials,type Account,type Row,type Domain} from '../../types';
import {Empty,Fault,Loader,Modal,toast} from '../../components/ui';
import {type LabAward} from '../../components/LabCertificateDownload';
import {activity,ist,progress,remaining,tracker,type LearningData} from './learning-data';
import {Gallery,StudentCard} from './LearningDocuments';
import './learning.css';

const Classic=lazy(()=>import('./Student').then(m=>({default:m.ClassicOverview})));
const layoutKey='dinterns.student.layout';
export default function Learning(){
  const [classic,change]=useState(()=>{try{return localStorage.getItem(layoutKey)==='classic';}catch{return false;}});
  const account=useAccount();
  function toggle(){
    change(!classic);
    try{localStorage.setItem(layoutKey,classic?'learning':'classic');}catch{/* This tab only. */}
  }
  const button=<button className="btn secondary learn-switch" onClick={toggle}><LayoutGrid size={16}/>{classic?'Try new dashboard':'Classic view'}</button>;
  if(classic)return <><div className="learn-return">{button}</div><Suspense fallback={<Loader/>}><Classic/></Suspense></>;
  return <div className="learn">
    <header className="learn-title"><h1>My dashboard</h1>{button}</header>
    {account.data&&<Overview key={account.data._id} user={account.data}/>}
  </div>;
}
function Overview({user}:{user:Account}){
  const query=useData<LearningData>('/student/dashboard/learning',true,60000);
  const status=useData<{maintenance:boolean}>('/virtual-labs/status');
  const lab=useData<{awards:LabAward[];active?:{title:string;slug:string;level:string}}>('/student/virtual-labs/learning',status.data?.maintenance===false);
  if(!query.data)return query.error?<Fault error={query.error} retry={query.refetch}/>:<Loader text="Loading your dashboard"/>;
  return <Board user={user} data={query.data} awards={lab.data?.awards??[]} currentLab={status.data?.maintenance?undefined:lab.data?.active} labOffline={!!(status.error||lab.error||status.data?.maintenance)}/>;
}

function Board({user,data,awards,labOffline,currentLab}:{currentLab?:{title:string;slug:string;level:string};user:Account;data:LearningData;awards:LabAward[];labOffline:boolean}){
  const [detail,setDetail]=useState('');
  const {rows,reviewed}=data;
  const certs=[...data.credentials,...awards.filter(a=>a.level!=='senior').map(a=>({type:'junior' as const,ref:a.attemptId,name:a.domain,issueDate:a.issuedAt,id:undefined}))].sort((a,b)=>Date.parse(b.issueDate)-Date.parse(a.issueDate));
  const active=rows.filter(r=>r.applicationStatus==='approved'&&!r.completedAt&&!r.expired&&r.certificateStatus!=='revoked');
  const completed=rows.filter(r=>r.completedAt);
  const passed=[...new Map(data.exams.filter(e=>e.passed).map(e=>[e.examId,e.examName])).values()];
  const labs=data.credentials.filter(c=>c.type==='lab');
  const resume=data.exams.find(e=>e.active&&Date.parse(e.deadline)>Date.now());
  const badges=[
    {name:'First Step',icon:Flag,goal:'Get your first internship approved',earned:rows.some(r=>r.approvedAt)},
    {name:'Project Builder',icon:Rocket,goal:'Get a project submission approved',earned:data.work.some(w=>w.status==='approved')},
    {name:'Certified Intern',icon:Award,goal:'Earn an internship certificate',earned:certs.some(c=>c.type==='internship')},
    {name:'Skill Master',icon:GraduationCap,goal:'Pass five different skill exams',earned:passed.length>=5},
    {name:'Lab Explorer',icon:Monitor,goal:'Complete a senior virtual lab',earned:labs.length>0},
    {name:'Multi Talented',icon:Layers,goal:'Complete internships in three domains',earned:new Set(completed.map(r=>r.domainId)).size>=3},
    {name:'Excellence Award',icon:Star,goal:'Earn an Excellent project rating',earned:data.work.some(w=>w.performance==='Excellent'&&w.status==='approved')},
    {name:'DInterns Elite',icon:Trophy,goal:'Earn ten verifiable certificates',earned:data.credentials.length>=10},
  ];
  const earned=badges.filter(b=>b.earned).map(b=>b.name);
  const earnedKey=earned.join('|');
  useEffect(()=>{
    try{
      const key='dinterns.badges.'+user._id,previous=localStorage.getItem(key);
      const fresh=earnedKey.split('|').filter(name=>name&&!previous?.split('|').includes(name));
      if(previous!==null&&fresh.length)toast('Badge unlocked · '+fresh.join(', '));
      localStorage.setItem(key,earnedKey);
    }catch{/* Storage may be disabled. */}
  },[earnedKey,user._id]);
  const stats=[
    {icon:BriefcaseBusiness,label:'Active internships',items:active.map(r=>r.domainName),url:'/student/internships'},
    {icon:Check,label:'Completed',items:completed.map(r=>r.domainName),url:'/student/internships'},
    {icon:Award,label:'Certificates',items:certs.map(c=>c.name),url:'#my-certificates'},
    {icon:GraduationCap,label:'Exams passed',items:passed,url:'/skill-certification'},
    {icon:Monitor,label:'Labs completed',items:labs.map(c=>c.name),url:'/virtual-labs'},
    {icon:Medal,label:'Badges earned',items:earned,url:'#achievements'},
  ];
  const actions:{name:string;label:string;to:string;priority:number}[]=rows.filter(r=>r.canReapply||(active.includes(r)&&r.internshipStatus!=='Submission Under Review')).map(r=>({
    name:r.domainName,label:progress(r,reviewed)[1],to:tracker(r),priority:r.expired?0:r.timed&&r.deadlineAt?Date.parse(r.deadlineAt):Infinity
  })).sort((a,b)=>a.priority-b.priority);
  for(const e of data.reviewExams)actions.push({name:e.examName,label:'Review to download',to:'/skill-certification#exam-'+e.examId,priority:Infinity});
  if(currentLab)actions.push({name:currentLab.title,label:'Resume lab',to:'/student/virtual-labs?lab='+encodeURIComponent(currentLab.slug),priority:Infinity});
  if(resume)actions.unshift({name:resume.examName,label:'Resume exam',to:'/skill-certification/attempts/'+resume._id,priority:0});
  const next=actions[0]?.to??(active.length?tracker(active[0]):'/internships');
  const events=activity(data,certs);
  const stat=stats.find(s=>s.label===detail),badge=badges.find(b=>b.name===detail);
  const profile=data.profileCompletion??[user.fullName,user.email,user.mobileNumber,user.emailVerified].filter(Boolean).length*25;
  const greeting=new Date().getHours();
  return <>
    <section className="learn-banner">
      <div><small><Sparkles size={16}/> {greeting<12?'Good morning':greeting<17?'Good afternoon':'Good evening'}</small>
        <h2>Welcome back, {user.fullName.trim().split(' ')[0]}!</h2>
        <p>{actions.length?actions[0].name+' · '+actions[0].label:active.length?'Your submissions are with the review team.':'Explore a new domain and start building your next project.'}</p>
        <Link className="btn" to={next}>{resume?'Resume exam':active.length||actions.length?'Continue learning':'Explore internships'}<ArrowRight size={17}/></Link>
      </div>
      <div className="learn-identity"><span>{initials(user.fullName)}</span><div><strong>{user.fullName}</strong><p>{data.college||'DInterns student'}</p></div>
        <Link to="/student/profile">Profile complete · {profile}% <ChevronRight size={15}/></Link>
        <button onClick={()=>setDetail('Student ID')}><IdCard size={18}/> Student ID</button>
      </div>
    </section>
    <div className="learn-stats">{stats.map(({icon:Icon,label,items})=><button key={label} className="panel" onClick={()=>setDetail(label)}>
      <span><Icon size={21}/></span><strong>{items.length}</strong><small>{label}</small><ArrowUpRight size={16}/>
    </button>)}</div>
    {!!actions.length&&<section className="panel learn-actions"><h2><Clock3 size={20}/>Action required <small>{actions.length}</small></h2>
      {actions.map(a=><Link key={a.to} to={a.to}><strong>{a.name}</strong><span>{a.label}<ChevronRight size={16}/></span></Link>)}</section>}
    <div className="learn-columns"><section className="panel"><header><h2>Active internships</h2><Link to="/student/internships">View all <ArrowRight size={16}/></Link></header>
      {active.map(r=><Intern key={r._id} row={r} reviewed={reviewed}/>)}
      {!active.length&&<Empty title={rows.some(r=>r.applicationStatus==='pending')?'Application under review':'No active internships'}><Link className="btn secondary" to="/internships">Explore internships</Link></Empty>}
    </section>
    <section id="achievements" className="panel"><header><h2>Achievements</h2><small>{earned.length} / 8 earned</small></header>
      <div className="learn-badges">{badges.map(({icon:Icon,name,earned,goal})=><button key={name} title={goal} data-earned={earned} onClick={()=>setDetail(name)}>
        <span><Icon size={24}/>{!earned&&<LockKeyhole size={14}/>}</span>{name}
      </button>)}</div>
    </section></div>
    <Calendar events={events}/>
    <Gallery certs={certs} offline={labOffline}/>
    <div className="learn-columns"><section className="panel"><header><h2>Recent activity</h2></header>
      {events.length?events.slice(0,10).map((event,i)=><div className="learn-event" key={i}><span/><div><strong>{event.text}</strong><p>{event.name}</p></div><small>{day(event.date)}</small></div>):<p>Start an internship or take an exam to see your activity here.</p>}
    </section><Recommendations rows={rows} /></div>
    {stat&&<Modal title={stat.label} close={()=>setDetail('')}><p>{stat.items.length} {stat.label.toLowerCase()}</p>
      {stat.items.map((name,i)=><strong key={i}>{name}</strong>)}
      {stat.url.startsWith('#')?<button className="btn primary" onClick={()=>{setDetail('');requestAnimationFrame(()=>document.getElementById(stat.url.slice(1))?.scrollIntoView());}}>View section</button>:<Link className="btn primary" to={stat.url}>View details</Link>}</Modal>}
    {badge&&<Modal title={badge.name} close={()=>setDetail('')}><badge.icon size={48} color="var(--blue)"/><strong>{badge.earned?'Badge earned':'Locked'}</strong><p>{badge.goal}</p></Modal>}
    {detail==='Student ID'&&<StudentCard data={data} user={user} close={()=>setDetail('')}/>}
  </>;
}

function Intern({row,reviewed}:{row:Row;reviewed:boolean}){
  const [percent,label]=progress(row,reviewed);
  const days=row.timed&&row.deadlineAt?remaining(row.deadlineAt):null;
  return <article className="learn-intern">
    <div><h3>{row.domainName}</h3>{days!==null&&<small data-urgency={days<=3?'urgent':days<=7?'soon':'normal'}>{days} {days===1?'day':'days'} left</small>}</div>
    <p>{row.internshipStatus}</p>
    <div><progress value={percent} max={100} aria-label={row.domainName}/><strong>{percent}%</strong></div>
    <Link to={tracker(row)}>{label}<ArrowRight size={16}/></Link>
  </article>;
}

function Calendar({events}:{events:ReturnType<typeof activity>}){
  const days=new Map<string,number>();
  for(const e of events)days.set(ist(e.date),(days.get(ist(e.date))??0)+1);
  const now=Date.now(),date=(i:number)=>ist(now-86400000*i);
  let streak=0,best=0,run=0,last=0;
  while(days.has(date(streak)))streak++;
  for(const key of [...days.keys()].sort()){
    const value=Date.parse(key);
    run=value-last===86400000?run+1:1;best=Math.max(run,best);last=value;
  }
  const month=[...days.keys()].filter(d=>d.slice(0,7)===date(0).slice(0,7)).length;
  return <section className="panel learn-calendar"><header><h2><CalendarDays size={19}/>Learning activity</h2><small>Last 12 weeks · IST</small></header>
    <div>{Array.from({length:84},(_,i)=>{const key=date(83-i),n=days.get(key)??0;return <span key={key} title={day(key)+' · '+n+' activities'} data-count={Math.min(3,n)}/>;})}</div>
    <p>{streak} day streak · {best} best streak · {month} active days this month</p>
  </section>;
}
function Recommendations({rows}:{rows:Row[]}){
  const domains=useData<Domain[]>('/internships');
  const visited=new Set(rows.map(r=>r.domainId));
  const categories=new Set(domains.data?.filter(d=>visited.has(d._id)).map(d=>d.category));
  const options=domains.data?.filter(d=>!visited.has(d._id)).sort((a,b)=>Number(categories.has(b.category))-Number(categories.has(a.category))).slice(0,3);
  return <section className="panel"><header><h2>Explore next</h2></header>
    {options?.map(d=><Link className="learn-suggestion" key={d._id} to={'/internships?apply='+d._id}><BookOpen size={20}/>{d.domainName}<ChevronRight size={16}/></Link>)}
    <Link className="learn-suggestion" to="/virtual-labs"><Monitor size={20}/>Explore virtual labs<ChevronRight size={16}/></Link>
    <Link className="learn-suggestion" to="/skill-certification"><GraduationCap size={20}/>Try a skill exam<ChevronRight size={16}/></Link>
  </section>;
}