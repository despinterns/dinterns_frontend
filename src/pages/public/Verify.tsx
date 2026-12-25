import './verification.css';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Copy,Search,ShieldCheck,TriangleAlert} from 'lucide-react';
import {useAction} from '../../api/client';
import {Button,Fault,Field} from '../../components/ui';
import {day,labDurationLabel} from '../../types';
type Result={status:'issued'|'revoked'|'invalid';type?:'examination'|'virtual-lab';candidateName?:string;domainName?:string;examName?:string;completedAt?:string;certificateId?:string;startDate?:string;endDate?:string;issueDate?:string;hours?:number;durationMinutes?:number;};
export default function Verify(){
  const [params]=useSearchParams(),[id,setId]=useState(params.get('id')??'');
  const [copy,setCopy]=useState(''),output=useRef<HTMLElement>(null);
  const action=useAction<Result>(),auto=useRef('');
  const valid=/^DI\/(?:[A-Z0-9]{2,8}\/\d{6}|EXAM\/[A-F0-9]{16}|LAB\/[A-F0-9]{20})$/;
  const verify=(value:string)=>action.mutate({path:'/certificates/verify',body:{id:value.toUpperCase().trim()}});
  const direct=params.get('id')?.trim().toUpperCase()??'';
  useEffect(()=>{
    if(direct===auto.current)return;
    auto.current=direct;setId(direct);setCopy('');action.reset();
    if(valid.test(direct))verify(direct);
  },[direct]);
  useEffect(()=>{if(action.data?.status==='issued')output.current?.focus();},[action.data]);
  function submit(e:FormEvent){e.preventDefault();setCopy("");verify(id);}
  const result=action.data,issued=result?.status==='issued';
  return <div className="verification-bg"><div className={'container verify-layout '+(issued?'results':'')}>
    <section className="panel verify-form">
      <span className="icon-tile"><ShieldCheck size={27}/></span><h1>Verify Certificate</h1><p>Enter a DInterns internship, examination or Virtual Lab certificate ID.</p>
      <form className="form-stack" onSubmit={submit}><Field label="Certificate ID"><input value={id} onChange={e=>{setId(e.target.value);action.reset();setCopy("");}} placeholder="Enter certificate ID" autoCapitalize="characters" autoComplete="off" maxLength={27} required/></Field>
        <Button type="submit" busy={action.isPending}>{action.isPending?'Checking records…':<><Search size={18}/>Verify Certificate</>}</Button>
        {action.error&&<Fault error={action.error}/>}
        {result?.status==='invalid'&&<div className="fault" role="status">No valid certificate was found. Please check the certificate ID and try again.</div>}
        {result?.status==='revoked'&&<div className="fault" role="status"><TriangleAlert size={19}/>This certificate has been revoked.</div>}
      </form>
    </section>
    {issued&&<section className="panel verify-result" ref={output} tabIndex={-1} aria-live="polite">
      <div className="cert-ok"><svg aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><path d="M14 24l7 7 14-15"/></svg>
        <div><h2>Certificate verified</h2><small>Matched with DInterns records</small></div>
      </div>
      <div className="cert-paper">
        <img src="/logo.png" width="34" height="34" alt="DInterns"/>
        <b>{result.type==='examination'?'Skill examination':result.type==='virtual-lab'?'Virtual lab':'Internship'} certificate</b>
        <small>Presented to</small>
        <strong>{result.candidateName}</strong>
        <span>{result.examName||result.domainName}</span>
        <small>{day(result.issueDate)} · {result.certificateId}</small>
        <em>Verification preview</em>
      </div>
      <details open><summary>Certificate details</summary><dl className="details">
      {[['Candidate Name',result.candidateName],...(result.type==='examination'?
        [['Examination',result.examName],['Completion Date',day(result.completedAt)]]:result.type==='virtual-lab'?
        [['Virtual Lab Domain',result.domainName],['Lab Duration',labDurationLabel(result.durationMinutes,result.hours)]]:
        [['Internship Domain',result.domainName],['Internship Starting Date',day(result.startDate)],['Internship Ending Date',day(result.endDate)]]),
        ['Certificate ID',result.certificateId],['Certificate Issue Date',day(result.issueDate)],['Verification Status','Valid']].map(([key,val])=><div key={key}><dt>{key}</dt><dd>{val}</dd></div>)}
    </dl></details>
      <Button variant="secondary" onClick={async()=>{
        const url=new URL('/verify-certificate',location.origin);
        url.searchParams.set('id',result.certificateId!);
        try{await navigator.clipboard.writeText(url.href);setCopy('Link copied');}catch{setCopy(url.href);}
      }}><Copy size={16}/>Copy verification link</Button>
      {copy&&<small role="status" style={{overflowWrap:'anywhere'}}>{copy}</small>}
    </section>}
  </div></div>;
}
