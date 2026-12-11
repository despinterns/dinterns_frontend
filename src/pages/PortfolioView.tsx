import {useState,type ReactNode} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ArrowUpRight,BadgeCheck,BriefcaseBusiness,Code2,Download,Link2,Monitor,Share2} from 'lucide-react';
import {apiBase,get,openPdf} from '../api/client';
import {Brand,Button,Fault,Loader,toast} from '../components/ui';
import {day,initials} from '../types';
import NotFound from './public/NotFound';
import './portfolio.css';

export type Project={title:string;description:string;stack:string;repo:string;demo:string};
export type Contact={type:'email'|'phone'|'whatsapp'|'custom';label:string;value:string};
export type ProfileLink={label:string;url:string};
export type CredentialType='internship'|'lab'|'exam';
export type Credential={id:string;name:string;type:CredentialType;issueDate:string};
export type Credentials={items:Credential[];more:boolean};
export type PortfolioViewData={
  name:string;headline:string;location:string;intro:string;avatar?:string;banner?:string;resume?:string;about?:string;
  skills?:string[];projects?:Project[];contacts?:Contact[];profiles?:ProfileLink[];credentials?:Credentials;
};
export const credentialLabels={internship:'Internship',lab:'Virtual Lab',exam:'Skill Exam'};
const credentialIcons={internship:BriefcaseBusiness,lab:Monitor,exam:Code2};
const credentialFilters={all:'All',internship:'Internships',lab:'Virtual Labs',exam:'Skill Exams'} as const;
export const credentialParams=(page:number,type?:CredentialType)=>'?page='+page+(type?'&type='+type:'');
export const portfolioLink=(slug:string)=>new URL('/p/'+slug,window.location.origin).href;
export async function sharePortfolio(slug:string,share=false){
  try{
    const url=portfolioLink(slug);
    if(share&&navigator.share)await navigator.share({title:'DInterns Student Portfolio',url});
    else{await navigator.clipboard.writeText(url);toast('Portfolio link copied.');}
  }catch(error){
    if(!(error instanceof Error&&error.name==='AbortError'))toast('Could not share the portfolio. Copy the URL from your browser.');
  }
}
export function ShareActions({slug}:{slug:string}){
  return <div className="button-row portfolio-share">
    <Button type="button" variant="secondary" onClick={()=>void sharePortfolio(slug)}><Link2 size={17}/>Copy link</Button>
    <Button type="button" onClick={()=>void sharePortfolio(slug,true)}><Share2 size={17}/>Share</Button>
  </div>;
}
export function CredentialPager({page,more,change}:{page:number;more:boolean;change:(page:number)=>void}){
  return (page>1||more)&&<nav aria-label="Credential pages" className="portfolio-pager">
    <Button type="button" variant="secondary" disabled={page<2} onClick={()=>change(page-1)}>Previous</Button>
    <span>Page {page}</span>
    <Button type="button" variant="secondary" disabled={!more} onClick={()=>change(page+1)}>Next</Button>
  </nav>;
}
function PublicCredentials({slug,initial}:{slug:string;initial:Credentials}){
  const [type,setType]=useState<keyof typeof credentialFilters>('all'),[page,setPage]=useState(1);
  const base=type==='all'&&page===1;
  const suffix=credentialParams(page,type==='all'?undefined:type);
  const data=useQuery({queryKey:['portfolio-public-credentials',slug,suffix],queryFn:({signal})=>get<Credentials>('/portfolios/'+slug+'/credentials'+suffix,signal),
    enabled:!base,staleTime:0,gcTime:0,refetchInterval:15000,retry:false});
  const found=base?initial:data.data;
  return <section className="portfolio-section">
    <h2>DInterns Credentials</h2>
    <div className="portfolio-filters" role="group" aria-label="Filter credentials">
      {Object.entries(credentialFilters).map(([key,label])=><button key={key} type="button" aria-pressed={key===type}
        onClick={()=>{setType(key as typeof type);setPage(1);}}>{label}</button>)}
    </div>
    {(!base&&data.error)?<Fault error={data.error}/>:found?<><CredentialCards items={found.items}/>
      {!found.items.length&&<p>No credentials in this category.</p>}
      <CredentialPager page={page} more={found.more} change={setPage}/>
    </>:<Loader text="Loading credentials"/>}
  </section>;
}
export function CredentialCards({items}:{items:Credential[]}){
  return <div className="portfolio-card-grid">{items.map(credential=>{
    const Icon=credentialIcons[credential.type];
    return <article className="portfolio-card portfolio-credential" key={credential.id}>
      <div><span className="portfolio-type-icon"><Icon aria-hidden size={24}/></span><div>
        <h3>{credential.name}</h3><p>{credentialLabels[credential.type]} · Issued by DInterns</p>
        <small>{day(credential.issueDate)}</small>
      </div></div>
      <footer><span><BadgeCheck size={17}/>Verified</span><Link to={'/verify-certificate?id='+encodeURIComponent(credential.id)}>Verify <ArrowUpRight size={15}/></Link></footer>
    </article>;
  })}</div>;
}
function contactHref(contact:Contact){
  if(contact.type==='email')return 'mailto:'+contact.value;
  if(contact.type==='phone')return 'tel:'+contact.value;
  if(contact.type==='whatsapp')return 'https://wa.me/'+contact.value.slice(1);
  return contact.value;
}
export function PortfolioView({data,slug,credentialSection}:{data:PortfolioViewData;slug?:string;credentialSection?:ReactNode}){
  const [downloadError,setDownloadError]=useState<unknown>(null),[busy,setBusy]=useState(false);
  async function download(){
    if(!data.resume)return;
    setBusy(true);setDownloadError(null);
    try{await openPdf(data.resume,'DInterns-Portfolio-Resume.pdf');}
    catch(error){setDownloadError(error);}
    finally{setBusy(false);}
  }
  return <div className="portfolio-view">
    <header className="portfolio-hero" style={data.banner?{backgroundImage:'linear-gradient(90deg,rgba(5,24,75,.92),rgba(9,57,148,.64)), url('+apiBase+data.banner+')'}:undefined}>
      <span className="portfolio-avatar">{data.avatar?<img src={apiBase+data.avatar} alt="" width="120" height="120"/>:initials(data.name.trim()||'DInterns')}</span>
      <div className="portfolio-hero-text">
        <h1>{data.name||'Your display name'}</h1>
        {data.headline&&<p className="portfolio-headline">{data.headline}</p>}
        {data.location&&<p>{data.location}</p>}
        {data.intro&&<p className="portfolio-intro">{data.intro}</p>}
        {(slug||data.resume)&&<div className="portfolio-hero-actions">{slug&&<ShareActions slug={slug}/>}
          {data.resume&&<Button type="button" variant="secondary" busy={busy} onClick={()=>void download()}><Download size={17}/>Resume PDF</Button>}
        </div>}
        {downloadError!=null&&<Fault error={downloadError}/>}
      </div>
    </header>
    <div className="portfolio-body">
      {credentialSection??(slug&&data.credentials&&<PublicCredentials slug={slug} initial={data.credentials}/>)}
      {data.about&&<section className="portfolio-section"><h2>About Me</h2><p className="portfolio-about">{data.about}</p></section>}
      {!!data.skills?.length&&<section className="portfolio-section"><h2>Skills</h2><ul className="portfolio-tags">{data.skills.map(skill=><li key={skill}>{skill}</li>)}</ul></section>}
      {!!data.projects?.length&&<section className="portfolio-section"><h2>Projects</h2><div className="portfolio-card-grid portfolio-project-grid">
        {data.projects.map((project,index)=><article className="portfolio-card" key={index}>
          <h3>{project.title}</h3>{project.description&&<p>{project.description}</p>}
          {project.stack&&<ul className="portfolio-tags">{[...new Set(project.stack.split(',').map(tag=>tag.trim()).filter(Boolean))].map(tag=><li key={tag}>{tag}</li>)}</ul>}
          <div className="portfolio-project-links">
            {project.repo&&safeLink(project.repo)&&<a href={project.repo} target="_blank" rel="noopener noreferrer">Repository <ArrowUpRight size={15}/></a>}
            {project.demo&&safeLink(project.demo)&&<a href={project.demo} target="_blank" rel="noopener noreferrer">Live demo <ArrowUpRight size={15}/></a>}
          </div>
        </article>)}
      </div></section>}
      {!!data.contacts?.length&&<section className="portfolio-section"><h2>Contact</h2><ul className="portfolio-links">{data.contacts.map((item,index)=>
        <li key={index}>{(item.type!=='custom'||safeLink(item.value))&&<a href={contactHref(item)} rel="noreferrer">{item.label} <ArrowUpRight size={15}/></a>}</li>)}</ul></section>}
      {!!data.profiles?.length&&<section className="portfolio-section"><h2>Profiles</h2><ul className="portfolio-links">{data.profiles.filter(item=>safeLink(item.url)).map((item,index)=>
        <li key={index}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.label} <ArrowUpRight size={15}/></a></li>)}</ul></section>}
    </div>
  </div>;
}
export function safeLink(value:string){
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password;}
  catch{return false;}
}
export default function PublicPortfolio(){
  const {slug=''}=useParams();
  const query=useQuery({queryKey:['portfolio-public',slug],queryFn:({signal})=>get<PortfolioViewData>('/portfolios/'+slug,signal),
    staleTime:0,gcTime:0,retry:false,refetchInterval:15000});
  const missing=(query.error as {response?:{status:number}}|null)?.response?.status===404;
  return <>
    <a href="#portfolio-main" className="skip">Skip to portfolio</a>
    <header className="portfolio-brand"><div className="container"><Brand/><span>Portfolio</span></div></header>
    <main id="portfolio-main" className="container portfolio-public">
      {query.isPending?<Loader text="Loading portfolio"/>:query.error?(missing?<NotFound/>:<Fault error={query.error} retry={query.refetch}/>):
        <PortfolioView data={query.data} slug={slug}/>}
    </main>
  </>;
}
