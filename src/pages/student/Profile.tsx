import {useState} from 'react';
import {Link} from 'react-router-dom';
import {PasswordDialog} from './PasswordDialog';
import {ArrowUpRight,Award,BadgeCheck,BriefcaseBusiness,CalendarDays,CheckCircle2,ChevronRight,GraduationCap,Github,Globe2,KeyRound,Linkedin,Link2,LockKeyhole,Save,ShieldCheck,UserRound} from 'lucide-react';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Field,formData,Loader,toast,value} from '../../components/ui';
import {day,initials,type Account} from '../../types';
import './profile.css';

const networks=[
  {key:'github',label:'GitHub',icon:Github,placeholder:'https://github.com/username'},
  {key:'linkedin',label:'LinkedIn',icon:Linkedin,placeholder:'https://www.linkedin.com/in/username'},
  {key:'website',label:'Personal website',icon:Globe2,placeholder:'https://yourportfolio.com'},
] as const;
const academic=[
  ['college','College or university','College name',150],
  ['course','Degree or course','B.Tech',100],
  ['branch','Branch or specialization','Computer Science',100],
  ['courseYear','Current year','3rd year',40],
] as const;
type Student=Account&Record<typeof networks[number]['key']|typeof academic[number][0],string>&{
  completion:number;stats:Record<string,number>;ids:{_id:string;domainName:string;studentInternshipId:string}[];
};
export default function Profile(){
  const q=useData<Student>('/student/profile');
  if(!q.data)return q.error?<Fault error={q.error} retry={q.refetch}/>:<Loader text="Loading profile"/>;
  return <ProfileEditor key={q.data._id} student={q.data}/>;
}
function ProfileEditor({student:s}:{student:Student}){
  const save=useAction(['/student/profile','/student/dashboard/learning','account']);
  const [security,setSecurity]=useState(false);
  const [email,setEmail]=useState(s.email);
  const changing=email.trim().toLowerCase()!==s.email.toLowerCase();
  const links=networks.filter(n=>s[n.key]);
  const [errors,setErrors]=useState<Record<string,string>>({});
  return <div className="student-profile">
    <h1>My profile</h1>
    <header className="sp-cover">
      <div className="sp-avatar">{initials(s.fullName)}</div>
      <div className="sp-summary">
        <h2>{s.fullName}{s.emailVerified&&<BadgeCheck size={23} aria-label="Email verified"/>}</h2>
        <p>{[s.course,s.branch,s.courseYear].filter(Boolean).join(' · ')||'DInterns student'}</p>
        {s.college&&<p><GraduationCap size={17}/>{s.college}</p>}
        <div className="sp-links">{links.map(({key,label,icon:Icon})=><a key={key} href={s[key]} target="_blank" rel="noopener noreferrer"><Icon size={15}/>{label}<ArrowUpRight size={14}/></a>)}</div>
      </div>
      <div className="sp-meter"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="36"/><circle cx="42" cy="42" r="36" pathLength="100" strokeDasharray={s.completion+' 100'}/></svg>
        <strong>{s.completion}%</strong><span>Profile complete</span></div>
    </header>
    <div className="sp-layout">
      <form className="sp-stack" onSubmit={event=>{
        const element=event.currentTarget;
        const form=formData(event),details:Record<string,string>={},invalid:Record<string,string>={};
        for(const [key] of academic)details[key]=value(form,key).trim();
        for(const {key,label} of networks){
          const raw=value(form,key).trim();
          details[key]='';
          if(!raw)continue;
          try{
            const url=new URL(raw.includes('://')?raw:'https://'+raw);
            if((key!=='website'&&url.port)||url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.')||/\s/.test(raw))throw new Error();
            if(key==='github'&&(!/^(www\.)?github\.com$/.test(url.hostname)||!/^\/[a-z0-9-]{1,39}\/?$/i.test(url.pathname)))throw new Error();
            if(key==='linkedin'&&(!/^([a-z]{2}\.|www\.)?linkedin\.com$/.test(url.hostname)||!/^\/in\/[^/]+\/?$/.test(url.pathname)))throw new Error();
            details[key]=url.href;
          }catch{invalid[key]='Enter a valid '+label+' HTTPS link.';}
        }
        setErrors(invalid);
        if(Object.keys(invalid).length)return;
        save.mutate({path:'/student/profile',method:'PATCH',body:{fullName:value(form,'name'),email:email.trim(),details,
          ...(changing?{currentPassword:value(form,'currentPassword')}:{})}},
          {onSuccess:()=>{
            const pass=element.elements.namedItem('currentPassword') as HTMLInputElement|null;
            if(pass)pass.value='';
            toast('Profile saved.');
          }});
      }}>
        <section className="panel"><h2><UserRound/>Personal details</h2>
          <div className="sp-fields">
            <Field label="Full name"><input name="name" autoComplete="name" required minLength={2} maxLength={100} defaultValue={s.fullName}/></Field>
            <Field label="Mobile number"><input type="tel" readOnly value={s.mobileNumber}/><small>{s.mobileVerified?'Verified':'Unverified'} · Read only</small></Field>
            <div className="sp-wide"><Field label="Email address"><input name="email" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></Field>
              {!changing&&(s.emailVerified?<small className="sp-verified"><CheckCircle2 size={15}/>Verified email</small>:<small>Unverified · <Link to="/recover">Verify through password reset</Link></small>)}
            </div>
            {changing&&<div className="sp-wide"><Field label="Confirm your current password to change email"><input required type="password" name="currentPassword" autoComplete="current-password"/></Field></div>}
          </div>
        </section>
        <section className="panel"><h2><GraduationCap/>Education</h2>
          <div className="sp-fields">{academic.map(([key,label,placeholder,max])=><Field key={key} label={label}>
            <input name={key} defaultValue={s[key]} placeholder={placeholder} maxLength={max} list={key==='courseYear'?'study-years':undefined}/>
          </Field>)}</div>
          <datalist id="study-years">{['1st year','2nd year','3rd year','4th year','5th year','Final year','Graduated'].map(y=><option key={y} value={y}/>)}</datalist>
        </section>
        <section className="panel"><h2><Link2/>Professional links</h2>
          <p>These optional links stay on your account. You control what appears on your public portfolio separately.</p>
          {networks.map(({key,label,icon:Icon,placeholder})=><div key={key} className="sp-network">
            <span><Icon size={21}/></span><Field label={label} error={errors[key]}><input name={key} inputMode="url" maxLength={512} defaultValue={s[key]} placeholder={placeholder} autoCapitalize="none" spellCheck={false}/></Field>
          </div>)}
        </section>
        {save.error&&<Fault error={save.error}/>}
        <div className="sp-save"><small><LockKeyhole size={15}/>Issued certificates stay unchanged.</small><Button type="submit" busy={save.isPending}><Save size={17}/>Save profile</Button></div>
      </form>
      <aside className="sp-stack">
        <section className="panel"><h2><BriefcaseBusiness/>Internship history</h2>
          <div className="sp-numbers">{[['applied','Applied'],['completed','Completed'],['unlocked','Unlocked']].map(([key,label])=><div key={key}><strong>{s.stats[key]}</strong><small>{label}</small></div>)}</div>
          {s.ids.length?<div className="sp-history">{s.ids.map(r=><Link key={r._id} to={'/student/internships/'+r._id}><Award size={20}/><div>{r.domainName}<small>{r.studentInternshipId}</small></div><ChevronRight size={17}/></Link>)}</div>:<Link className="btn secondary" to="/internships">Explore internships</Link>}
        </section>
        <section className="panel"><h2><ShieldCheck/>Account security</h2>
          <p><CalendarDays size={17}/>Member since {day(s.createdAt)}</p>
          <Button variant="secondary" onClick={()=>setSecurity(true)}><KeyRound size={17}/>Change password</Button>
        </section>
      </aside>
    </div>
    {security&&<PasswordDialog email={s.email} close={()=>setSecurity(false)}/>}
  </div>;
}
