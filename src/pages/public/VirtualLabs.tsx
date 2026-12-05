import {ArrowRight, BookOpenCheck, Braces, CodeXml, Monitor, Server} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {ReactNode} from 'react';
import {useAccount,useData} from '../../api/client';
import {LabCertificateDownload,labAwardsPath,type LabAward} from '../../components/LabCertificateDownload';
import {Empty,Fault,Loader} from '../../components/ui';
import '../student/virtual-labs.css';

export type WorkspaceType='frontend'|'backend'|'full-stack'|'toolchain';
export const toolchains={
  c:{file:'main.c',name:'C17 · GCC'},cpp:{file:'main.cpp',name:'C++17 · G++'},python:{file:'main.py',name:'Python 3'},
  java:{file:'Main.java',name:'Java · javac'},kotlin:{file:'Main.kt',name:'Kotlin/JVM'},terraform:{file:'main.tf',name:'Terraform HCL'},
  spice:{file:'circuit.cir',name:'SPICE · ngspice'},kicad:{file:'board.kicad_pcb',name:'KiCad DRC'},design:{file:'prototype.svg',name:'SVG wireframe'},
} as const;
export type Toolchain=keyof typeof toolchains;
export type LabCard={slug:string;title:string;summary:string;workspace:WorkspaceType;toolchain?:Toolchain;minutes:number};
const icons={frontend:CodeXml,backend:Server,'full-stack':Braces,toolchain:Braces};
export const labStatusPath='/virtual-labs/status';

export function LabMaintenanceNotice({children}:{children?:ReactNode}){
  return <div className="panel lab-join lab-maintenance-notice" role="status">
    <div><h2>Virtual Labs are under maintenance</h2><p>Your saved progress will be available when the labs reopen.</p></div>
    {children}
  </div>;
}

export default function VirtualLabs(){
  const status=useData<{maintenance:boolean}>(labStatusPath,true,30_000);
  const list=useData<LabCard[]>('/virtual-labs',status.data?.maintenance===false);
  const account=useAccount();
  const canEarnAwards=account.data?.role==='student'||account.data?.role==='coordinator';
  const awards=useData<LabAward[]>(labAwardsPath,canEarnAwards&&status.data?.maintenance===false);
  const completed=new Map<string,LabAward>();
  if(canEarnAwards){
    for(const award of awards.data??[]){
      if(award.level==='senior'&&award.slug&&(!completed.get(award.slug)?.certificateId||award.certificateId)){
        completed.set(award.slug,award);
      }
    }
  }
  const actionsReady=!account.isPending&&(!canEarnAwards||Boolean(awards.data));
  return <main className="lab-catalogue">
    <section className="lab-catalogue-intro"><div className="container">
      <div className="lab-eyebrow"><Monitor size={18}/> DInterns Virtual Lab</div>
      <h1>Start as an Intern.<br/>Grow into a Senior Developer.</h1>
      <p>Meet your manager, open your virtual laptop and work through a guided project in the domain you want to learn.</p>
    </div></section>
    <section className="container lab-catalogue-list" aria-labelledby="lab-catalogue-title">
      <h2 id="lab-catalogue-title">Choose your domain</h2>
      {status.isPending&&<Loader/>}{status.error&&!status.data&&<Fault error={status.error} retry={status.refetch}/>}
      {status.data?.maintenance===true&&<LabMaintenanceNotice/>}
      {status.data?.maintenance===false&&<>
        {list.isPending&&<Loader/>}{list.error&&<Fault error={list.error} retry={list.refetch}/>}
        {canEarnAwards&&awards.isPending&&<Loader text="Checking your lab certificates..."/>}
        {canEarnAwards&&awards.error&&!awards.data&&<Fault error={awards.error} retry={awards.refetch}/>}
        {list.data?.length===0&&<Empty title="No labs are available yet"/>}
        <div className="lab-cards">{list.data?.map(lab=>{
        const Icon=icons[lab.workspace],award=completed.get(lab.slug);
        return <article className="lab-card" key={lab.slug}>
          <Icon size={28} aria-hidden/><h3>{lab.title}</h3><p>{lab.summary}</p>
          <span className="lab-card-time"><BookOpenCheck size={17}/> About {Math.floor(lab.minutes/60)} hr {Boolean(lab.minutes%60)&&`${lab.minutes%60} min`} · 3 levels</span>
          {actionsReady&&(award?award.certificateId?<LabCertificateDownload award={award}/>:<span>Certificate unavailable</span>:
            <Link className="btn primary" to={'/student/virtual-labs?lab='+lab.slug}>Open Lab <ArrowRight size={17}/></Link>)}
        </article>;
      })}</div></>}
    </section>
  </main>;
}
