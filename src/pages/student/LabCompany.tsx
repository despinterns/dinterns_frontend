import {Award,BookOpenCheck,ClipboardList,Mail,Phone,Send,UserRound} from 'lucide-react';
import type {ReactNode} from 'react';
import {Button} from '../../components/ui';
import {initials,type Account} from '../../types';

export const companyTabs=['Assigned task','Submit task','Progress','Profile'] as const;
export type CompanyTab=typeof companyTabs[number];
const navigationIcons={
  'Assigned task':ClipboardList,'Submit task':Send,'Progress':Award,'Profile':UserRound,
};

export default function LabCompany({account,programme,level,manager,completed,total,status,tab,select,action,assignment,children}:{
  account?:Account|null;programme:string;level:string;manager:string;completed:number;total:number;status:string;
  tab:CompanyTab;select:(tab:CompanyTab)=>void;action:{label:string;go:()=>void};assignment?:string;children:ReactNode;
}){
  return <div className="lab-company">
    <header className="lab-company-head">
      <div className="lab-company-brand"><img src="/logo.png" alt=""/><div><h2>DInterns</h2><p>{programme} workspace</p></div></div>
      <div className="lab-company-user"><span className="lab-company-avatar">{account?.fullName?initials(account.fullName):<UserRound size={16}/>}</span>
        <div><strong>{account?.fullName??'Student'}</strong><span>{level}</span></div></div>
    </header>
    <section className="lab-company-action" aria-label="Next action">
      <div><p>Next action</p><h3>{assignment??'Internship progress'}</h3></div>
      <Button onClick={action.go}>{action.label}</Button>
    </section>
    <div className="lab-company-overview">
      <article><span>Current level</span><strong>{level}</strong></article>
      <article><span>Level progress</span><strong>{completed} of {total} completed</strong><progress value={completed} max={total} aria-label="Levels completed"/></article>
      <article><span>Task status</span><strong>{status}</strong></article>
    </div>
    <nav className="lab-dashboard-nav" aria-label="Company dashboard">{companyTabs.map(item=>{
      const Icon=navigationIcons[item];
      return <button key={item} type="button" className={tab===item?'active':''} aria-pressed={tab===item} onClick={()=>select(item)}><Icon size={16}/>{item}</button>;
    })}</nav>
    <div className="lab-company-panel">
      {tab==='Profile'?<Profile account={account} programme={programme} level={level} manager={manager}/>:children}
    </div>
  </div>;
}

function Profile({account,programme,level,manager}:{account?:Account|null;programme:string;level:string;manager:string}){
  return <div className="lab-profile">
    <header><span className="lab-company-avatar">{account?.fullName?initials(account.fullName):<UserRound size={23}/>}</span>
      <div><h3>{account?.fullName??'Student'}</h3><p>DInterns Virtual Lab</p></div><span className="lab-profile-level">{level}</span></header>
    <div className="lab-profile-grid">
      <section><h4><UserRound size={17}/> Account details</h4>
        <dl><div><dt><Mail size={15}/> Email address</dt><dd><span>{account?.email||'—'}</span>{account?.emailVerified&&<small>Verified</small>}</dd></div>
          <div><dt><Phone size={15}/> Mobile number</dt><dd><span>{account?.mobileNumber||'—'}</span>{account?.mobileVerified&&<small>Verified</small>}</dd></div></dl>
      </section>
      <section><h4><BookOpenCheck size={17}/> Lab assignment</h4>
        <dl><div><dt>Domain</dt><dd>{programme}</dd></div><div><dt>Project manager</dt><dd>{manager}</dd></div></dl>
      </section>
    </div>
  </div>;
}
