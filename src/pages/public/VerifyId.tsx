import {BadgeCheck,ShieldX} from 'lucide-react';
import {useParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {get} from '../../api/client';
import {day,initials} from '../../types';
import {Loader,Fault} from '../../components/ui';
import './verify-id.css';

const labels={admin:'Verified Admin',employee:'Verified Employee',intern:'Verified Intern',student:'Verified Student'};
type Result={status:'unavailable'}|{status:keyof typeof labels;code:string;joined:string;fullName:string};

export default function VerifyId(){
  const {token}=useParams();
  const query=useQuery({queryKey:['verify-id',token],gcTime:0,staleTime:0,retry:false,
    queryFn:({signal})=>get<Result>('/verify-id/'+encodeURIComponent(token??''),signal)});
  const id=query.data;
  return <section className="id-check container">
    {query.isPending?<Loader text="Checking DInterns records…"/>:query.error?
      <Fault error={query.error} retry={query.refetch}/>:!id||id.status==='unavailable'?
      <article className="panel"><ShieldX size={48} color="#dc5059"/><h1>ID not verified</h1>
        <p>We could not confirm this ID. Ask the holder for their latest DInterns card.</p></article>:
      <article className="panel">
        <div className="id-check-brand"><img src="/logo.png" width="48" height="48" alt=""/>DInterns</div>
        <header><span>{initials(id.fullName)}</span><h1>{id.fullName}</h1>
          <strong><BadgeCheck size={22}/>{labels[id.status]}</strong>
        </header>
        <dl>
          <div><dt>{id.status==='admin'?'Admin':id.status==='employee'?'Employee':'Student'} ID</dt><dd>{id.code}</dd></div>
          <div><dt>Joined DInterns</dt><dd>{day(id.joined)}</dd></div>
        </dl>
        <p>{id.status==='admin'?'DInterns confirms this administrator account is active.':id.status==='intern'?'DInterns confirms an approved internship for this member.':id.status==='student'?'This ID confirms student membership only.':'DInterns confirms this employee account is active.'}</p>
        <small>Match the name and ID number above with the card presented to you.</small>
      </article>}
  </section>;
}
