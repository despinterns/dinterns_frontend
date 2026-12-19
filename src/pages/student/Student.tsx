import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Award,BriefcaseBusiness,ClipboardList,Clock,GraduationCap} from 'lucide-react';

import {useAccount,useData} from '../../api/client';
import {Badge,Empty,Fault,Loader,PageHeading,Pagination} from '../../components/ui';
import {day,durationLabel,type Page,type Row} from '../../types';
const stats=[
  ['applied','Total Internships Applied',ClipboardList],['pending','Applications Under Review',Clock],['active','Active Internships',BriefcaseBusiness],
  ['completed','Completed Internships',GraduationCap],['unlocked','Certificates Unlocked',Award],
] as const;
function Enrollments({rows}:{rows:Row[]}){
  return <div className="card-grid">{rows.map(row=>{
    const progress=row.completedAt?100:row.certificateStatus==='issued'?92:row.certificatePaymentStatus==='paid'?82:row.submissionStatus==='approved'?72:row.latestSubmissionId?58:row.taskDocumentAccessedAt?46:row.offerLetterAccessedAt?36:row.rulesAcceptedAt?25:row.approvedAt?18:8;
    return <article className="domain-card" key={row._id}>{row.imageUrl?<img className="domain-image student-img" src={row.imageUrl} alt="" loading="lazy"/>:<div className="domain-image domain-art student-img"><BriefcaseBusiness size={28}/></div>}
      <div className="domain-body"><Badge>{row.internshipStatus}</Badge><h2>{row.domainName}</h2><p>{row.studentInternshipId} · {durationLabel(row)}</p><p>{row.startDate?'Joining date '+day(row.startDate):'Applied '+day(row.applicationDate)}{row.endDate&&' · End date '+day(row.endDate)}</p>
      <progress max={100} value={progress} aria-label="Internship progress"/><Link className="btn secondary" to={'/student/internships/'+row._id}>Track Internship</Link></div></article>;
  })}</div>;
}
export function ClassicOverview(){
  const account=useAccount(),q=useData<{stats:Record<string,number>;recent:Row[]}>('/student/dashboard',true,25000);
  return <><PageHeading title={'Welcome, '+(account.data?.fullName.split(' ')[0]||'student')}>Track your applications, projects and certificates from your dashboard.</PageHeading>
    {q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {q.data&&<><div className="stat-grid">{stats.map(([key,label,Icon])=><article className="panel stat" key={key}><span className="icon-tile"><Icon size={19}/></span><strong>{q.data!.stats[key]??0}</strong><span>{label}</span></article>)}</div><div className="section-title section-row"><h2>Recent internship activity</h2><Link className="btn secondary" to="/student/internships">Joined Internships</Link></div>
    {q.data.recent.length?<Enrollments rows={q.data.recent}/>:<Empty title="Start your first internship"><Link className="btn primary" to="/internships">Explore Internships</Link></Empty>}</>}
  </>;
}
export function Joined(){
  const [page,setPage]=useState(1),q=useData<Page>('/student/enrollments?page='+page);
  return <><PageHeading title="Joined Internships">View and track every internship you’ve applied for.</PageHeading>{q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {q.data&&<>{q.data.total?<Enrollments rows={q.data.items}/>:<Empty title="No applications yet"><Link className="btn primary" to="/internships">Explore Internships</Link></Empty>}<Pagination page={q.data} change={setPage}/></>}</>;
}
