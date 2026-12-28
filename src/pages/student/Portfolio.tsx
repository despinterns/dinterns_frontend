import {useConfirmation} from '../../components/ui';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {ArrowDown,ArrowUp,Eye,Plus,Trash2} from 'lucide-react';
import {get,request,useData} from '../../api/client';
import {openCheckout,type CheckoutOrder} from '../../api/checkout';
import {PayuConfirmation,usePayuConfirmation} from '../../components/PayuConfirmation';
import {Button,Fault,Field,Loader,PageHeading,toast} from '../../components/ui';
import {day,rupees} from '../../types';
import NotFound from '../public/NotFound';
import {CredentialCards,CredentialPager,PortfolioDownload,PortfolioView,ShareActions,credentialLabels,credentialParams,portfolioLink,
  type Contact,type Credentials,type PortfolioViewData,type ProfileLink,type Project} from '../PortfolioView';

const base='/student/portfolio';
type Kind='avatar'|'banner'|'resume';
type Tier='free'|'internship'|'paid';
type Visible<T>=T&{visible:boolean};
type Limits={about:number;skills:number;projects:number;contacts:number;profiles:number};
const sectionLabels={credentials:'DInterns Credentials',about:'About Me',skills:'Skills',projects:'Projects',contacts:'Contact',profiles:'Profiles'};
type Content={
  name:string;headline:string;location:string;intro:string;about:string;skills:Visible<{label:string}>[];projects:Visible<Project>[];
  contacts:Visible<Contact>[];profiles:Visible<ProfileLink>[];sections:Record<keyof typeof sectionLabels,boolean>;
  credentials:{all:boolean;ids:string[];order:string[]};showResume:boolean;
};
type Profile={slug:string;revision:number;content:Content;published:boolean;assets:Record<Kind,boolean>;violations:string[];
  state:{tier:Tier;status:'active'|'inactive'|'expired';deadline?:string}};
type Dashboard={profile:Profile|null;limits:Record<Tier,Limits>;canClaim:boolean;mediaEligible:boolean;coordinatorBenefit:boolean;
  paid:{amountInPaise:number;years:number;salesEnabled:boolean;testMode:boolean};payment?:PortfolioPayment;fileLimits:Record<Kind,number>;credentialOverrideCap:number};
type PortfolioPayment={_id:string;status:string;amountInPaise:number;testMode?:boolean};
const paymentCheck=(payment:PortfolioPayment)=>({
  path:'/payments/portfolio/'+payment._id+'/reconcile',label:'No Restriction portfolio',
  amount:payment.amountInPaise,successText:'Your No Restriction portfolio plan is active for three years.',
  reviewText:'Your payment was received and needs a manual review. Contact DInterns support.',
});
const tiers={free:'Free',internship:'Internship',paid:'No Restriction'};
const fileLabels={avatar:'Avatar',banner:'Banner',resume:'Resume PDF'};
const contactLabels={email:'Email',phone:'Phone',whatsapp:'WhatsApp',custom:'Custom link'};
const emptyProject={title:'',description:'',stack:'',repo:'',demo:'',visible:false};
const dateTime=(date?:string)=>date?new Date(date).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})+' IST':'';

export default function Portfolio(){
  const query=useData<Dashboard>(base);
  const [initial,setInitial]=useState<Dashboard>();
  const [error,setError]=useState<unknown>(null),[busy,setBusy]=useState(false);
  if(!initial&&query.isPending)return <Loader text="Loading your portfolio"/>;
  if(!initial&&query.error){
    if((query.error as {response?:{status:number}}).response?.status===404)return <NotFound/>;
    return <Fault error={query.error} retry={query.refetch}/>;
  }
  const model=initial??query.data!;
  async function activate(){
    setBusy(true);setError(null);
    try{setInitial(await request<Dashboard>(base+'/activate'));}
    catch(error){setError(error);}
    finally{setBusy(false);}
  }
  return <div className="portfolio-dashboard">
    <PageHeading title="Student Portfolio">Showcase your projects, skills and verified DInterns credentials in one shareable profile.</PageHeading>
    {model.profile?<Editor key={model.profile.slug} initial={{...model,profile:model.profile}}/>:
      <section className="panel portfolio-edit-card"><h2>Activate your portfolio</h2>
        {model.coordinatorBenefit&&<p className="success">Your coordinator role includes No Restriction for up to one year. After six months without a referred signup, the role ends. When it ends, content above your own plan limits is permanently removed.</p>}
        <p>Your draft stays private until you publish it. You choose what anyone with the link can see.</p>
        {error!=null&&<Fault error={error}/>}
        <Button type="button" busy={busy} onClick={()=>void activate()}>Activate portfolio</Button>
      </section>}
  </div>;
}
function TextField({label,value,limit,onChange,multiline=false,required=false,https=false}:{
  label:string;value:string;limit:number;onChange:(value:string)=>void;multiline?:boolean;required?:boolean;https?:boolean;
}){
  return <Field label={label}>
    {multiline?<textarea value={value} maxLength={limit} onChange={e=>onChange(e.target.value)} rows={4}/>:
      <input type={https?'url':'text'} value={value} maxLength={limit} required={required} onChange={e=>onChange(e.target.value)}/>}
    <small className={value.length>limit?'field-error':'portfolio-hint'}>{value.length}/{limit}{value.length>limit?' · shorten to save':''}</small>
  </Field>;
}
function Toggle({children,checked,onChange,disabled=false}:{children:ReactNode;checked:boolean;onChange:(v:boolean)=>void;disabled?:boolean}){
  return <label className="portfolio-toggle"><span>{children}</span><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e=>onChange(e.target.checked)}/></label>;
}
function Add({label,limit,count,onClick,disabled=false}:{label:string;limit:number;count:number;onClick:()=>void;disabled?:boolean}){
  return <div className="portfolio-add"><Button type="button" variant="secondary" disabled={disabled||count>=limit} onClick={onClick}><Plus size={16}/>{label}</Button><small className={count>limit?'field-error':'portfolio-hint'}>{count}/{limit}</small></div>;
}
function Section({title,checked,toggle,children}:{title:string;checked?:boolean;toggle?:(v:boolean)=>void;children:ReactNode}){
  return <section className="panel portfolio-edit-card"><h2>{title}</h2>
    {toggle&&<Toggle checked={Boolean(checked)} onChange={toggle}>Show section on portfolio</Toggle>}{children}
  </section>;
}
function changeAt<T>(items:T[],index:number,value:T){return items.map((item,i)=>i===index?value:item);}
function RowControls<T>({items,index,change,label}:{items:T[];index:number;change:(items:T[])=>void;label:string}){
  function move(direction:number){
    const reordered=[...items];
    [reordered[index],reordered[index+direction]]=[reordered[index+direction],reordered[index]];
    change(reordered);
  }
  return <div className="portfolio-row-controls">
    <button type="button" className="icon-btn" aria-label={'Move '+label+' up'} disabled={index===0} onClick={()=>move(-1)}><ArrowUp size={17}/></button>
    <button type="button" className="icon-btn" aria-label={'Move '+label+' down'} disabled={index===items.length-1} onClick={()=>move(1)}><ArrowDown size={17}/></button>
    <button type="button" className="icon-btn" aria-label={'Remove '+label} onClick={()=>change(items.filter((_,i)=>i!==index))}><Trash2 size={17}/></button>
  </div>;
}
function useUnsavedWarning(dirty:boolean){
  useEffect(()=>{
    if(!dirty)return;
    const message='You have unsaved portfolio changes. Leave without saving?';
    const beforeUnload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    const follow=(event:MouseEvent)=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      const source=(event.target as HTMLElement).closest('a[href]');
      if(!(source instanceof HTMLAnchorElement)||source.target==='_blank'||source.hasAttribute('download')||
        source.origin!==location.origin||source.pathname===location.pathname)return;
      if(!window.confirm(message)){event.preventDefault();event.stopPropagation();}
    };
    const navigation=(window as Window&{navigation?:EventTarget}).navigation;
    const traverse=(event:Event)=>{
      const move=event as Event&{navigationType?:string;destination?:{url:string}};
      if(event.cancelable&&move.navigationType==='traverse'&&move.destination&&
        new URL(move.destination.url).pathname!==location.pathname&&!window.confirm(message))event.preventDefault();
    };
    window.addEventListener('beforeunload',beforeUnload);
    document.addEventListener('click',follow,true);
    navigation?.addEventListener('navigate',traverse);
    return ()=>{
      window.removeEventListener('beforeunload',beforeUnload);
      document.removeEventListener('click',follow,true);
      navigation?.removeEventListener('navigate',traverse);
    };
  },[dirty]);
}

function PreviewCredentials({credentials}:{credentials:Content['credentials']}){
  const [page,setPage]=useState(1);
  const query=useQuery({queryKey:['private-portfolio-preview',credentials,page],queryFn:()=>request<Credentials>(base+'/credentials/preview'+credentialParams(page),'POST',credentials),
    retry:false,gcTime:0});
  if(query.error)return <Fault error={query.error} retry={query.refetch}/>;
  if(!query.data)return <Loader text="Loading selected credentials"/>;
  if(!query.data.items.length&&page===1)return null;
  return <section className="portfolio-section portfolio-certificates"><h2>DInterns Certificates</h2><CredentialCards items={query.data.items}/>
    <CredentialPager page={page} more={query.data.more} change={setPage}/></section>;
}
function ProjectImport({add,disabled}:{add:(project:Visible<Project>)=>void;disabled:boolean}){
  const [opened,setOpened]=useState(false);
  const projects=useData<(Visible<Project>&{key:string})[]>(base+'/approved-projects',opened);
  return <div className="portfolio-import">
    <Button type="button" variant="secondary" disabled={disabled} aria-expanded={opened} onClick={()=>setOpened(v=>!v)}>Import approved project</Button>
    {opened&&(projects.error?<Fault error={projects.error} retry={projects.refetch}/>:projects.isPending?<Loader text="Looking for approved projects"/>:
      projects.data?.length?<ul>{projects.data.map(({key,...project})=><li key={key}>
        <span>{project.title}<small>{project.repo||project.demo}</small></span>
        <Button type="button" variant="secondary" disabled={disabled} onClick={()=>add(project)}>Add to draft</Button>
      </li>)}</ul>:<p>No approved projects with a shareable HTTPS link are available. You can add a project manually.</p>)}
  </div>;
}
function CredentialEditor({value,change,cap}:{value:Content['credentials'];change:(value:Content['credentials'])=>void;cap:number}){
  const [page,setPage]=useState(1);
  const query=useData<Credentials>(base+'/credentials'+credentialParams(page));
  const visibility=useConfirmation();
  function toggle(id:string,visible:boolean){
    const inList=value.all?!visible:visible;
    change({...value,ids:inList?[...new Set([...value.ids,id])]:value.ids.filter(item=>item!==id),
      order:visible?value.order:value.order.filter(item=>item!==id)});
  }
  return <>
    {visibility.dialog}
    <Toggle checked={value.all} onChange={all=>{
      const accept=()=>change({all,ids:[],order:[]});
      if(value.ids.length||all)visibility.ask('Update credential visibility?',all?'Share all eligible credentials, including ones you earn in the future?':'Clear your existing credential visibility choices?',accept);
      else accept();
    }}>Share all eligible credentials, including future ones</Toggle>
    <small className="portfolio-hint">{value.ids.length}/{cap} individual {value.all?'hide overrides':'selections'}</small>
    {!!value.order.length&&<Button type="button" variant="ghost" onClick={()=>change({...value,order:[]})}>Restore newest-first order</Button>}
    {query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.isPending&&<Loader text="Loading credentials"/>}
    {query.data&&<div className="portfolio-credential-toggles">
      {!query.data.items.length&&<p>No eligible credentials to share yet.</p>}
      {query.data.items.map(item=>{
        const inList=value.ids.includes(item.id);
        const visible=value.all?!inList:inList;
        return <div className="portfolio-credential-choice" key={item.id}><Toggle checked={visible} disabled={!inList&&value.ids.length>=cap}
          onChange={visible=>toggle(item.id,visible)}>
          {item.name}<small>{credentialLabels[item.type]} · {day(item.issueDate)}</small>
        </Toggle>
        {visible&&<Button type="button" variant="ghost" disabled={value.order[0]===item.id||(!value.order.includes(item.id)&&value.order.length>=cap)}
          aria-label={'Show '+item.name+' first'} onClick={()=>change({...value,order:[item.id,...value.order.filter(id=>id!==item.id)]})}>
          {value.order[0]===item.id?'First':'Show first'}
        </Button>}</div>;
      })}
      <CredentialPager page={page} more={query.data.more} change={setPage}/>
    </div>}
  </>;
}

function Editor({initial}:{initial:Dashboard&{profile:Profile}}){
  const publication=useConfirmation();
  const [model,setModel]=useState(initial),[draft,setDraft]=useState(initial.profile.content),[preview,setPreview]=useState(false);
  const [error,setError]=useState<unknown>(null),[busy,setBusy]=useState(false),[skill,setSkill]=useState('');
  const profile=model.profile,tier=profile.state.tier,limits=model.limits[tier],active=profile.state.status==='active';
  const dirty=JSON.stringify(draft)!==JSON.stringify(profile.content);
  const [params,setParams]=useSearchParams();
  const handledReturn=useRef('');
  const returnedId=params.get('paymentReturn')==='payu'?params.get('paymentId')??'':'';
  async function refreshPayment(){
    try{
      const latest=await get<Dashboard&{profile:Profile}>(base);
      setModel(latest);
      setDraft(current=>JSON.stringify(current)===JSON.stringify(profile.content)?latest.profile.content:current);
    }catch(error){setError(error);}
  }
  const confirmation=usePayuConfirmation(()=>void refreshPayment());
  useEffect(()=>{
    if(!/^[a-f0-9]{24}$/i.test(returnedId)||handledReturn.current===returnedId)return;
    handledReturn.current=returnedId;
    const next=new URLSearchParams(params);
    next.delete('paymentReturn');next.delete('paymentId');
    setParams(next,{replace:true});
    void confirmation.confirm(paymentCheck({_id:returnedId,amountInPaise:model.paid.amountInPaise,status:'pending'}));
  },[returnedId]);
  async function upgrade(){
    setBusy(true);setError(null);
    try{
      const payment=await request<PortfolioPayment&CheckoutOrder>('/payments/portfolio/order');
      await openCheckout(payment,'No Restriction portfolio',{
        verify:async()=>{},dismiss:()=>{},fail:()=>{},reconcilePayu:exit=>confirmation.confirm(paymentCheck(payment),exit),
      });
    }catch(error){setError(error);}
    finally{setBusy(false);}
  }
  useUnsavedWarning(dirty);
  const set=<K extends keyof Content>(key:K,value:Content[K])=>setDraft(old=>({...old,[key]:value}));
  const section=(key:keyof Content['sections'])=>({title:sectionLabels[key],checked:draft.sections[key],
    toggle:(value:boolean)=>set('sections',{...draft.sections,[key]:value})});
  async function update(path:string,method='POST',body?:unknown,message?:string){
    setBusy(true);setError(null);
    try{
      const result=await request<Dashboard&{profile:Profile}>(base+path,method,body??{revision:profile.revision});
      setModel(result);setDraft(result.profile.content);
      if(message)toast(message);
    }catch(error){setError(error);}
    finally{setBusy(false);}
  }
  function addSkill(){
    const value=skill.trim();
    if(!value||draft.skills.some(item=>item.label.toLowerCase()===value.toLowerCase()))return;
    set('skills',[...draft.skills,{label:value,visible:true}]);setSkill('');
  }
  const formId='portfolio-editor-form';
  const previewData:PortfolioViewData={
    name:draft.name,headline:draft.headline,location:draft.location,intro:draft.intro,
    avatar:model.mediaEligible&&profile.assets.avatar?base+'/assets/avatar?revision='+profile.revision:undefined,
    banner:model.mediaEligible&&profile.assets.banner?base+'/assets/banner?revision='+profile.revision:undefined,
    resume:draft.showResume&&profile.assets.resume?base+'/assets/resume':undefined,
    about:draft.sections.about?draft.about:undefined,skills:draft.sections.skills?draft.skills.filter(item=>item.visible).map(item=>item.label):undefined,
    projects:draft.sections.projects?draft.projects.filter(item=>item.visible):undefined,
    contacts:draft.sections.contacts?draft.contacts.filter(item=>item.visible&&item.value):undefined,
    profiles:draft.sections.profiles?draft.profiles.filter(item=>item.visible):undefined,
  };
  return <>
    {publication.dialog}
    <Section title={tiers[tier]+' portfolio'}>
      {model.coordinatorBenefit&&<p className="success">Your coordinator role includes No Restriction for up to one year. After six months without a referred signup, the role ends. When it ends, content above your own plan limits is permanently removed.</p>}
      {model.paid.salesEnabled&&!model.coordinatorBenefit&&!(tier==='paid'&&active)&&(tier!=='free'||active)&&
        <div className="portfolio-actions">
          <Button type="button" busy={busy} disabled={dirty} onClick={()=>void upgrade()}>
            {tier==='paid'?'Renew No Restriction':'Unlock No Restriction'} · {rupees(model.paid.amountInPaise)}
          </Button>
          <small>{model.paid.years} years. One-time payment. {model.paid.testMode&&'PayU test mode.'}</small>
        </div>}
      {model.paid.salesEnabled&&model.payment&&['created','pending','needs_review'].includes(model.payment.status)&&
        <Button type="button" variant="secondary" disabled={busy||dirty} onClick={()=>void confirmation.confirm(paymentCheck(model.payment!))}>
          Check portfolio payment status
        </Button>}
      <div className="portfolio-actions">
        <strong>{active?(profile.published?'Published · Link only':'Private draft'):profile.state.status==='inactive'?'Inactive':'Expired'}</strong>
        {profile.state.deadline&&<small>{tier==='free'?(active?'Inactivity deadline':'Restore deadline'):'Plan ends'} · {dateTime(profile.state.deadline)}</small>}
      </div>
      {tier==='free'&&<p>Opening this dashboard keeps your Free portfolio active. After 90 days away, you have 72 hours to reactivate it.</p>}
      {!active&&<p>{tier==='free'?(profile.state.status==='inactive'?'Reactivate before the deadline to keep your draft and sharing choices.':'The 72-hour restoration period has ended. Your portfolio is offline.'):'Your saved customizations stay private until you reapply or switch plans.'}</p>}
      {!active&&profile.state.status==='inactive'&&<RestoreCountdown deadline={profile.state.deadline}/>}
      {model.canClaim&&!(tier==='free'&&profile.state.status==='expired')&&
        <Button type="button" variant="secondary" disabled={busy||dirty} onClick={()=>void update('/claim-internship','POST',undefined,'Internship plan activated.')}>
          {tier!=='free'?'Reapply for Internship plan':'Claim one year of Internship'}
        </Button>}
      {!active&&tier!=='free'&&<div className="button-row">
        <Button type="button" variant="secondary" disabled={busy} onClick={()=>void update('/switch-to-free','POST',undefined,'Switched to Free. Review the limits before publishing.')}>Switch to Free</Button>
        {tier==='paid'&&<span>Renewal is unavailable.</span>}
        {tier==='internship'&&!model.canClaim&&<span>Reapplication is currently unavailable.</span>}
      </div>}
      {profile.state.status==='inactive'&&<Button type="button" busy={busy} onClick={()=>void update('/restore','POST',undefined,'Portfolio reactivated.')}>Reactivate</Button>}
      {!active&&<PortfolioDownload path={base+'/pdf'}/>}
      <details className="portfolio-plans"><summary>Compare portfolio plans</summary>
        <ul>{(Object.keys(tiers) as Tier[]).map(id=>{
          const l=model.limits[id];
          return <li key={id}><strong>{tiers[id]}</strong>{id==='paid'?(model.coordinatorBenefit?' · Included with your coordinator role':' · '+rupees(model.paid.amountInPaise)+' one-time for '+model.paid.years+' years'+(model.paid.salesEnabled?'':' · Checkout unavailable')):id==='internship'?' · One year with a verified completed internship':''}
            <small>{l.about} About Me characters · {l.skills} skills · {l.projects} projects · {l.contacts} contact methods · {l.profiles} profiles</small></li>;
        })}</ul>
      </details>
    </Section>
    <PayuConfirmation confirmation={confirmation}/>
    {error!=null&&<Fault error={error}/>}
    {!!profile.violations.length&&<div className="fault" role="status"><div>Trim your saved content to fit this plan before publishing.
      <ul>{profile.violations.map(item=><li key={item}>{item}</li>)}</ul></div></div>}
    {active&&<>
      <div className="portfolio-editor-bar">
        <Button type="button" variant="secondary" onClick={()=>setPreview(v=>!v)} aria-pressed={preview}><Eye size={17}/>{preview?'Edit portfolio':'Preview'}</Button>
        <Button type="submit" form={formId} disabled={!dirty||preview} busy={busy}>Save changes</Button>
        <Button type="button" variant={profile.published?'secondary':'primary'} disabled={busy||(!profile.published&&(dirty||!draft.name.trim()||!!profile.violations.length))}
          onClick={()=>{
            const apply=()=>void update('/visibility','POST',{revision:profile.revision,published:!profile.published},profile.published?'Portfolio unpublished.':'Portfolio published. Anyone with the link can open it.');
            if(dirty)publication.ask('Unpublish portfolio?', 'Your unsaved edits will be discarded.',apply);
            else apply();
          }}>{profile.published?'Unpublish':'Publish'}</Button>
        {profile.published&&<><ShareActions slug={profile.slug}/><a href={portfolioLink(profile.slug)} target="_blank" rel="noopener noreferrer">Open published portfolio</a></>}
        {!preview&&<PortfolioDownload path={base+'/pdf'}/>}
        <small role="status">{busy?'Saving…':dirty?'Unsaved changes':'All changes saved'}</small>
        {dirty&&<small>The PDF uses your last saved changes.</small>}
      </div>
      {preview?<PortfolioView data={previewData} pdfPath={base+'/pdf'} credentialSection={draft.sections.credentials?<PreviewCredentials credentials={draft.credentials}/>:null}/>:
        <form id={formId} className="portfolio-editor" onSubmit={event=>{event.preventDefault();if(!busy&&dirty)void update('','PATCH',{revision:profile.revision,content:draft},'Portfolio changes saved.');}}>
          <fieldset disabled={busy}>
          <Section title="Edit portfolio">
            <Field label="Visibility"><select value={profile.published?'link':'private'} disabled={busy||dirty||(!profile.published&&(!draft.name.trim()||!!profile.violations.length))}
              onChange={event=>void update('/visibility','POST',{revision:profile.revision,published:event.target.value==='link'},'Portfolio visibility updated.')}>
              <option value="private">Private draft</option><option value="link">Link only</option>
            </select></Field>
            {profile.published&&<p>Saved changes appear on your shared link.</p>}
          </Section>
          <Section {...section('credentials')}><CredentialEditor value={draft.credentials} change={value=>set('credentials',value)} cap={model.credentialOverrideCap}/></Section>
          <Section title="Profile details">
            <TextField label="Display name" value={draft.name} limit={90} required onChange={value=>set('name',value)}/>
            <TextField label="Headline or role" value={draft.headline} limit={90} onChange={value=>set('headline',value)}/>
            <TextField label="College or location" value={draft.location} limit={90} onChange={value=>set('location',value)}/>
            <TextField label="Short bio" value={draft.intro} limit={160} multiline onChange={value=>set('intro',value)}/>
            {!model.mediaEligible&&<p>Custom avatars and banners require a verified completed DInterns internship. <Link to="/internships">Explore internships</Link>.</p>}
            <p>Anyone with access can copy a visible resume or contact detail.</p>
            {(['avatar','banner','resume'] as const).map(kind=>{
              const limit=model.fileLimits[kind]/(1024*1024);
              return <div className="portfolio-upload" key={kind}>
                <Field label={fileLabels[kind]+' · '+limit+' MB maximum'}>
                  <input type="file" accept={kind==='resume'?'.pdf,application/pdf':'image/png,image/jpeg,image/webp'} disabled={dirty||(kind!=='resume'&&!model.mediaEligible)}
                    onChange={event=>{
                      const file=event.target.files?.[0];event.target.value='';
                      if(!file)return;
                      if(file.size>model.fileLimits[kind]){setError(new Error(fileLabels[kind]+' must be '+limit+' MB or smaller.'));return;}
                      const form=new FormData();form.append('file',file);
                      void update('/assets/'+kind+'?revision='+profile.revision,'POST',form,'File saved.');
                    }}/>
                </Field>
                {profile.assets[kind]&&<Button type="button" variant="secondary" disabled={dirty} onClick={()=>void update('/assets/'+kind+'?revision='+profile.revision,'DELETE',{},'File removed.')}>Remove {fileLabels[kind]}</Button>}
              </div>;
            })}
            {dirty&&<small>Save text changes before uploading or replacing a file.</small>}
            {profile.assets.resume&&<Toggle checked={draft.showResume} onChange={value=>set('showResume',value)}>Show resume download</Toggle>}
          </Section>
          <Section {...section('about')}><TextField label="About Me" value={draft.about} limit={limits.about} multiline onChange={value=>set('about',value)}/></Section>
          <Section {...section('skills')}>
            <Field label="New skill"><input value={skill} maxLength={36} onChange={event=>setSkill(event.target.value)} onKeyDown={event=>{
              if(event.key==='Enter'){event.preventDefault();if(draft.skills.length<limits.skills)addSkill();}
            }}/></Field>
            <Add label="Add skill" count={draft.skills.length} limit={limits.skills} onClick={addSkill} disabled={!skill.trim()||draft.skills.some(item=>item.label.toLowerCase()===skill.trim().toLowerCase())}/>
            <ul className="portfolio-skill-list">{draft.skills.map((item,index)=><li key={item.label}>
              <Toggle checked={item.visible} onChange={visible=>set('skills',changeAt(draft.skills,index,{...item,visible}))}>Show {item.label}</Toggle>
              <RowControls items={draft.skills} index={index} change={items=>set('skills',items)} label={item.label}/>
            </li>)}</ul>
          </Section>
          <Section {...section('projects')}>
            <Add label="Add project" count={draft.projects.length} limit={limits.projects} onClick={()=>set('projects',[...draft.projects,emptyProject])}/>
            <ProjectImport disabled={draft.projects.length>=limits.projects} add={project=>{
              if(draft.projects.some(item=>(project.repo&&item.repo===project.repo)||(project.demo&&item.demo===project.demo))){toast('That project is already in your draft.','warning');return;}
              set('projects',[...draft.projects,project]);toast('Project added to your private edits. Save to keep it.');
            }}/>
            {draft.projects.map((item,index)=>{
              const change=(value:Visible<Project>)=>set('projects',changeAt(draft.projects,index,value));
              return <div className="portfolio-edit-item" key={index}>
                <RowControls items={draft.projects} index={index} change={items=>set('projects',items)} label={'project '+(index+1)}/>
                <TextField label="Project title" value={item.title} limit={80} required onChange={title=>change({...item,title})}/>
                <TextField label="Description" value={item.description} limit={360} multiline onChange={description=>change({...item,description})}/>
                <TextField label="Tech stack, comma-separated" value={item.stack} limit={90} onChange={stack=>change({...item,stack})}/>
                <TextField label="Repository HTTPS link" value={item.repo} limit={512} https onChange={repo=>change({...item,repo})}/>
                <TextField label="Live demo HTTPS link" value={item.demo} limit={512} https onChange={demo=>change({...item,demo})}/>
                <Toggle checked={item.visible} onChange={visible=>change({...item,visible})}>Show project</Toggle>
              </div>;
            })}
          </Section>
          <Section {...section('contacts')}>
            <p>{tier==='free'?'Free includes one email address and one phone number.':'You can add email, phone, WhatsApp or a custom HTTPS contact link.'} Contact details start hidden.</p>
            <Add label="Add contact method" count={draft.contacts.length} limit={limits.contacts} onClick={()=>{
              const type=tier==='free'&&draft.contacts.some(item=>item.type==='email')?'phone':'email';
              set('contacts',[...draft.contacts,{type,label:contactLabels[type],value:'',visible:false}]);
            }}/>
            {draft.contacts.map((item,index)=>{
              const change=(value:Visible<Contact>)=>set('contacts',changeAt(draft.contacts,index,value));
              return <div className="portfolio-edit-item" key={index}>
                <RowControls items={draft.contacts} index={index} change={items=>set('contacts',items)} label={'contact '+(index+1)}/>
                <Field label="Contact type"><select value={item.type} onChange={e=>{
                  const type=e.target.value as Contact['type'];
                  change({type,label:contactLabels[type],value:'',visible:false});
                }}>{(Object.keys(contactLabels) as Contact['type'][]).filter(type=>tier!=='free'||type==='email'||type==='phone'||type===item.type)
                  .map(type=><option key={type} value={type} disabled={tier==='free'&&type!==item.type&&draft.contacts.some(contact=>contact.type===type)}>{contactLabels[type]}</option>)}</select></Field>
                <TextField label="Contact label" value={item.label} limit={36} required onChange={label=>change({...item,label})}/>
                <Field label={item.type==='custom'?'Contact HTTPS link':item.type==='email'?'Email address':'Number with country code'}>
                  <input required type={item.type==='custom'?'url':item.type==='email'?'email':'tel'} maxLength={item.type==='custom'?512:item.type==='email'?254:16}
                    value={item.value} placeholder={item.type==='phone'||item.type==='whatsapp'?'+919876543210':undefined} onChange={event=>change({...item,value:event.target.value})}/>
                </Field>
                <Toggle checked={item.visible} onChange={visible=>change({...item,visible})}>Show contact method</Toggle>
              </div>;
            })}
          </Section>
          <Section {...section('profiles')}>
            <p>{tier==='free'?'Free includes one GitHub profile and one LinkedIn profile.':'Add HTTPS links to your professional profiles.'}</p>
            <Add label="Add profile link" count={draft.profiles.length} limit={limits.profiles} onClick={()=>
              set('profiles',[...draft.profiles,{label:tier==='free'?(draft.profiles.length?'LinkedIn':'GitHub'):'',url:'',visible:false}])}/>
            {draft.profiles.map((item,index)=>{
              const change=(value:Visible<ProfileLink>)=>set('profiles',changeAt(draft.profiles,index,value));
              return <div className="portfolio-edit-item" key={index}>
                <RowControls items={draft.profiles} index={index} change={items=>set('profiles',items)} label={'profile '+(index+1)}/>
                <TextField label="Profile label" value={item.label} limit={36} required onChange={label=>change({...item,label})}/>
                <TextField label="Profile HTTPS link" value={item.url} limit={512} required https onChange={url=>change({...item,url})}/>
                <Toggle checked={item.visible} onChange={visible=>change({...item,visible})}>Show profile link</Toggle>
              </div>;
            })}
          </Section>
          <Button type="submit" disabled={!dirty} busy={busy}>Save changes</Button>
          </fieldset>
        </form>}
    </>}
  </>;
}

function RestoreCountdown({deadline}:{deadline?:string}){
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{
    const timer=window.setInterval(()=>setNow(Date.now()),30_000);
    return ()=>window.clearInterval(timer);
  },[]);
  const minutes=Math.max(0,Math.ceil((Date.parse(deadline??'')-now)/60000));
  if(!minutes)return <p>Restoration period ended.</p>;
  return <p>{Math.floor(minutes/60)} hours {minutes%60} minutes remaining</p>;
}
