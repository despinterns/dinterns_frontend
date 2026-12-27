import {celebrate,startMotion} from '../../components/motion';
import {lazy,Suspense,useEffect,useReducer,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useQueryClient} from '@tanstack/react-query';
import {ArrowLeft,BookOpenCheck,Braces,Check,ChevronRight,FolderOpen,LayoutDashboard,LogOut,Monitor,Play,Send,Terminal,X} from 'lucide-react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {apiBase,errorText,request,useAccount,useData} from '../../api/client';
import {openCheckout,type CheckoutOrder} from '../../api/checkout';
import {CertificateCheckout} from '../../components/CertificateCheckout';
import {LabCertificateDownload,labAwardsPath,type LabAward} from '../../components/LabCertificateDownload';
import {Button,Fault,Field,Loader,Modal,toast} from '../../components/ui';
import {LabMaintenanceNotice,labStatusPath,type LabCard,type Toolchain,type WorkspaceType} from '../public/VirtualLabs';
import LabOffice from './LabOffice';
import LabCompany,{type CompanyTab} from './LabCompany';
import LabToolchainEditor from './LabToolchainEditor';
import LabDesktopMenu,{defaultDesktopPreferences,readDesktopPreferences,writeDesktopPreferences,type DesktopPoint,type DesktopPreferences} from './LabDesktopMenu';
import LabWindow,{labWindows,type LabApp} from './LabWindow';
import {labDurationLabel} from '../../types';
import type {PythonPracticeCase} from './browserPython';
import './virtual-labs.css';

const path='/student/virtual-labs';
const LabCodeInput=lazy(()=>import('./LabCodeInput'));
const endpoint='/payments/virtual-lab';
const previewUrl=import.meta.env.MODE==='vercel'?'https://dinterns-backend.onrender.com/api/lab-preview':apiBase+'/lab-preview';
type WebFile='html'|'css'|'js'|'api';
type Files=Record<WebFile,string>&{program?:string};
type RunResult={exitCode:number;stdout:string;stderr:string;timedOut:boolean};
type CheckOutcome={label:string;passed:boolean;reproduce?:string;result?:string};
type LabChecks={checks:CheckOutcome[];manualReview:boolean;practice?:boolean};
type LevelSubmission={level:number;status:'pending'|'approved'|'revision';feedback?:string;checks:CheckOutcome[]};
type Payment={_id:string;status:string;amountInPaise:number;promoCode?:string};
type LabState={revision:number;fee:number;paymentsConfigured:boolean;awards:LabAward[];active:null|{
  _id:string;slug:string;title:string;workspace:WorkspaceType;manager:string;intro:string;level:number;accepted:boolean;finished:boolean;locked:boolean;
  draft:Files|null;draftSavedAt?:string;toolchain?:Toolchain;runnerEnabled?:boolean;
  task:null|{title:string;brief:string;handoff?:string;steps:string[];manualReview:boolean;sampleInput?:string;browserChecks?:PythonPracticeCase[]};levels:{name:string;minutes:number}[];
  submissions:LevelSubmission[];payment:Payment|null;
}};
type Active=NonNullable<LabState['active']>;
const apps=[{id:'folder',label:'Task Folder',icon:FolderOpen},{id:'desk',label:'Company Dashboard',icon:LayoutDashboard},{id:'editor',label:'Workspace',icon:Terminal},{id:'tutorial',label:'Tutorial',icon:BookOpenCheck}] as const;
const filenames=[['html','index.html'],['css','styles.css'],['js','script.js'],['api','routes.json']] as const;
const languageNames={html:'HTML',css:'CSS',js:'JavaScript',api:'JSON'};
const filesFor=(workspace:WorkspaceType)=>filenames.filter(([id])=>workspace==='frontend'?id!=='api':workspace==='backend'?id==='api':true);
const sameFiles=(a:Files,b:Files)=>a.program===b.program&&filenames.every(([id])=>a[id]===b[id]);
const resumeKey=(id:string)=>'dinterns.lab.resume.'+id;
function resumeFile(id:string,workspace:WorkspaceType){
  try{return filesFor(workspace).find(([file])=>file===localStorage.getItem(resumeKey(id)))?.[0];}
  catch{return undefined;}
}
function savedLabel(savedAt:string|undefined,now:number){
  if(!savedAt)return 'Saved to your lab';
  const minutes=Math.max(0,Math.floor((now-Date.parse(savedAt))/60000));
  if(minutes<1)return 'Saved just now';
  if(minutes<60)return `Saved ${minutes} min ago`;
  return 'Saved '+new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(savedAt));
}

export default function VirtualLab(){
  const [params,setParams]=useSearchParams();
  const navigate=useNavigate();
  const [error,setError]=useState<unknown>(null),[starting,setStarting]=useState(false),[confirm,setConfirm]=useState<LabCard|null>(null);
  const status=useData<{maintenance:boolean}>(labStatusPath,true,10_000);
  const maintenance=status.data?.maintenance===true;
  const lab=useData<LabState>(path,status.data?.maintenance===false||params.get('paymentReturn')==='payu',query=>query.state.data?.active?.submissions.some(item=>item.status==='pending')?5000:false);
  const list=useData<LabCard[]>('/virtual-labs',status.data?.maintenance===false);
  const client=useQueryClient();
  const requestedLab=params.get('lab');
  const selected=list.data?.find(item=>item.slug===requestedLab);
  const active=lab.data?.active;
  const progress=useRef<Active|null>(null);
  useEffect(()=>{
    const last=progress.current;
    if(active&&last&&last._id===active._id){
      if(active.finished&&!last.finished)celebrate('trophy');
      else if(active.level>last.level&&!active.locked||last.locked&&!active.locked)celebrate('level');
    }
    progress.current=active??null;
  },[active]);
  const showWorkspace=Boolean(active&&(!requestedLab||requestedLab===active.slug));
  const completedAwards=lab.data?.awards.filter(award=>award.level==='senior'&&
    (requestedLab?award.slug===requestedLab:award.attemptId===active?._id))??[];
  const completedAward=completedAwards.filter(award=>award.certificateId).at(-1);
  const completed=Boolean(completedAwards.length||showWorkspace&&active?.finished);
  const otherAwards=lab.data?.awards.filter(award=>award!==completedAward&&(award.level!=='senior'||award.certificateId))??[];
  const unavailable=Boolean(list.data&&requestedLab&&!selected&&requestedLab!==active?.slug);
  const update=(data:LabState)=>{
    client.setQueryData([path],data);
    void client.invalidateQueries({queryKey:[path+'/catalogue']});
    if(data.active?.finished)void client.invalidateQueries({queryKey:[labAwardsPath]});
  };
  const [verifying,setVerifying]=useState(false);
  async function verifyBeforeSwitch(id:string){
    setVerifying(true);setError(null);
    try{
      const payment=await request<Payment>(endpoint+'/'+id+'/reconcile');
      await lab.refetch();
      toast(payment.status==='paid'?'Payment confirmed.':payment.status==='failed'?'Payment failed.':'Payment is still unconfirmed.',payment.status==='paid'?'success':payment.status==='failed'?'error':'warning');
    }catch(failure){setError(failure);}finally{setVerifying(false);}
  }
  async function start(card:LabCard){
    if(maintenance)return;
    setError(null);setStarting(true);
    try{
      const next=await request<LabState>(path+'/start','POST',{slug:card.slug,replaceAttemptId:active?._id});
      if(active&&next.active&&active._id!==next.active._id){
        try{localStorage.removeItem(resumeKey(active._id));}catch{/* Storage may be disabled. */}
      }
      update(next);
      setConfirm(null);setParams({}, {replace:true});
    }catch(failure){setError(failure);}finally{setStarting(false);}
  }
  return <div className="lab-page">
    <Link to="/virtual-labs" className="lab-back"><ArrowLeft size={17}/> All Virtual Labs</Link>
    {status.isPending&&<Loader/>}
    {status.error&&!status.data&&<Fault error={status.error} retry={status.refetch}/>}
    {maintenance&&!showWorkspace&&<LabMaintenanceNotice/>}
    {lab.data&&completed&&<section className="lab-join panel">
      <div><h2>{completedAward?.domain??completedAwards.at(-1)?.domain??active?.title}</h2><p>Lab completed</p></div>
      {completedAward?<LabCertificateDownload award={completedAward}/>:<p>Certificate unavailable</p>}
    </section>}
    {status.data&&lab.data&&active&&showWorkspace&&!completed&&<Laptop key={active._id} state={lab.data} active={active} maintenance={maintenance}
      update={update} reload={async()=>{await lab.refetch();void client.invalidateQueries({queryKey:[path+'/catalogue']});}} exit={()=>navigate('/virtual-labs')}/>}
    {status.data?.maintenance===false&&<>
    {lab.isPending&&<Loader/>}{lab.error&&<Fault error={lab.error} retry={lab.refetch}/>}
    {list.error&&!active&&<Fault error={list.error} retry={list.refetch}/>}
    {error!=null&&!confirm&&<Fault error={error}/>}
    {lab.data&&selected&&!completed&&selected.slug!==active?.slug&&<section className="lab-join panel">
      <div><h2>{selected.title}</h2><p>{selected.summary}</p></div>
      <Button busy={starting} onClick={()=>{setError(null);if(active)setConfirm(selected);else void start(selected);}}>{active?'Switch Lab':'Start Lab'}</Button>
    </section>}
    {lab.data&&active&&!active.finished&&!completed&&requestedLab&&requestedLab!==active.slug&&<Link className="btn secondary lab-back" to={path}>Resume {active.title}</Link>}
    {lab.data&&!completed&&(unavailable||!selected&&!active)&&<div className="panel lab-join"><div><h1>{unavailable?'Lab unavailable':'Your Virtual Lab'}</h1>
      <p>{unavailable?'This lab is currently unavailable. You can choose another domain from the catalogue.':'Choose a domain to meet your manager and open the first task.'}</p></div><Link className="btn primary" to="/virtual-labs">Browse Labs</Link></div>}
    {(!showWorkspace||completed)&&otherAwards.length>0&&<section className="panel lab-join"><Awards awards={otherAwards}/></section>}
    {confirm&&<Modal title={'Switch to '+confirm.title} close={()=>{if(!starting&&!verifying)setConfirm(null);}}>
      <div className="form-stack"><p>Switching deletes your current workspace, draft and task submissions. Certificates you already earned will stay in your account.</p>
        {active?.payment?.status==='paid'&&<p>Senior access belongs to your current workspace and will not transfer to the new lab.</p>}
        {active?.payment&&['created','pending'].includes(active.payment.status)&&<p className="info">
          Your {active.title} Senior checkout is unconfirmed. Switching will not cancel a payment or transfer access.
          If you already paid, check the payment status before switching.
        </p>}
        {error!=null&&<Fault error={error}/>}
        {active?.payment&&['created','pending'].includes(active.payment.status)&&<Button variant="secondary" disabled={starting} busy={verifying} onClick={()=>void verifyBeforeSwitch(active.payment!._id)}>Check Payment Status</Button>}
        <Button variant="danger" disabled={verifying} busy={starting} onClick={()=>void start(confirm)}>Delete Workspace and Switch</Button>
      </div>
    </Modal>}
    </>}
  </div>;
}

function Laptop({state,active,maintenance,update,reload,exit}:{state:LabState;active:Active;maintenance:boolean;update:(value:LabState)=>void;reload:()=>Promise<void>;exit:()=>void}){
  const account=useAccount();
  const [windows,windowAction]=useReducer(labWindows,[]);
  const topWindow=windows.filter(item=>!item.minimized).at(-1)?.id;
  const [tab,setTab]=useState<CompanyTab>(active.locked?'Progress':'Assigned task');
  const [working,setWorking]=useState(false),[error,setError]=useState<unknown>(null),[notes,setNotes]=useState('');
  const [checking,setChecking]=useState(false),[checkReport,setCheckReport]=useState<(LabChecks&{files:Files;level:number})|null>(null);
  const [lastFile,setLastFile]=useState(()=>resumeFile(active._id,active.workspace));
  const [clock,setClock]=useState(Date.now),[seenFeedback,setSeenFeedback]=useState<string>();
  const [laptopOpen,setLaptopOpen]=useState(false),[opening,setOpening]=useState(false),[leaving,setLeaving]=useState(false);
  const [desktopMenu,setDesktopMenu]=useState<DesktopPoint|null>(null),[fullscreen,setFullscreen]=useState(false);
  const [preferences,setPreferences]=useState<DesktopPreferences>(defaultDesktopPreferences);
  const menuOrigin=useRef<HTMLElement|null>(null);
  const browserJob=useRef<AbortController|null>(null);
  const [files,setFiles]=useState<Files>(active.draft??{html:'',css:'',js:'',api:'[]'});
  const [saveLabel,setSaveLabel]=useState('Saved'),[dirty,setDirty]=useState(false);
  const [saveCycle,setSaveCycle]=useState(0);
  const revision=useRef(state.revision),save=useRef<Promise<boolean>|null>(null);
  const latest=useRef(files),saved=useRef(files);
  const stage=useRef<HTMLElement>(null),laptopHeading=useRef<HTMLElement>(null);
  const openingTimer=useRef<number|undefined>(undefined);
  const [params,setParams]=useSearchParams();
  const base=path+'/'+active._id;
  const current=active.submissions.find(item=>item.level===active.level);
  const latestFeedback=active.submissions.filter(item=>item.feedback).at(-1)?.feedback;
  const report=checkReport?.level===active.level&&sameFiles(checkReport.files,files)?checkReport:null;
  const failed=report?.checks.filter(check=>!check.passed).length??0;
  const pending=current?.status==='pending';
  const editable=active.accepted&&!active.locked&&!active.finished&&!pending;
  const browserChecks=active.task?.browserChecks;
  const ccLanguage=active.toolchain==='c'||active.toolchain==='cpp'?active.toolchain:null;
  const jvmLanguage=active.toolchain==='java'||active.toolchain==='kotlin'?active.toolchain:null;
  const browserPractice=(active.toolchain==='python'||!!ccLanguage||!!jvmLanguage)&&browserChecks!==undefined;
  const restricted=active.locked||!active.accepted;
  const paymentId=params.get('paymentId');
  const showProgress=params.get('view')==='progress';
  useEffect(()=>{
    if(showProgress&&!maintenance){
      setLaptopOpen(true);
      windowAction({type:'open',id:'desk'});
      setTab('Progress');
      setParams({}, {replace:true});
    }
  },[showProgress,maintenance,setParams]);
  const accountId=account.data?._id;

  useEffect(()=>{
    const appRoot=document.getElementById('root');
    const priorFocus=document.activeElement;
    if(appRoot)appRoot.inert=true;
    stage.current?.focus();
    return ()=>{
      browserJob.current?.abort();
      window.clearTimeout(openingTimer.current);
      if(appRoot)appRoot.inert=false;
      if(priorFocus instanceof HTMLElement&&priorFocus.isConnected)priorFocus.focus();
    };
  },[]);
  useEffect(()=>{if(laptopOpen)laptopHeading.current?.focus();else stage.current?.focus();},[laptopOpen]);
  useEffect(()=>{
    if(!maintenance)return;
    browserJob.current?.abort();
    setDesktopMenu(null);
    stage.current?.focus();
  },[maintenance]);
  useEffect(()=>{
    if(!laptopOpen)return;
    const timer=window.setInterval(()=>setClock(Date.now()),30_000);
    return ()=>window.clearInterval(timer);
  },[laptopOpen]);
  useEffect(()=>{if(accountId)setPreferences(readDesktopPreferences(accountId));},[accountId]);
  useEffect(()=>{
    const updateFullscreen=()=>setFullscreen(Boolean(stage.current&&document.fullscreenElement===stage.current));
    document.addEventListener('fullscreenchange',updateFullscreen);
    return ()=>document.removeEventListener('fullscreenchange',updateFullscreen);
  },[]);

  useEffect(()=>{if(!dirty)revision.current=Math.max(revision.current,state.revision);},[state.revision,dirty]);
  useEffect(()=>{
    if(!active.draft||dirty)return;
    setFiles(active.draft);latest.current=active.draft;saved.current=active.draft;
  },[active.draft,dirty]);
  useEffect(()=>{
    if(!dirty||!editable||working||checking)return;
    const timer=window.setTimeout(saveDraft,1000);
    return ()=>window.clearTimeout(timer);
  },[files,dirty,editable,working,checking,base,saveCycle]);
  useEffect(()=>{
    if(!dirty)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);

  async function reconcile(id:string){
    const payment=await request<Payment>(endpoint+'/'+id+'/reconcile');
    await reload();
    if(payment.status==='paid')toast('Senior Developer unlocked.');
    else toast(payment.status==='failed'?'Payment failed. You can retry.':'Payment is awaiting confirmation.',payment.status==='failed'?'error':'warning');
  }
  useEffect(()=>{
    if(params.get('paymentReturn')!=='payu'||!paymentId)return;
    setParams({}, {replace:true});
    setLaptopOpen(true);windowAction({type:'open',id:'desk'});setTab('Progress');setWorking(true);
    void reconcile(paymentId).catch(setError).finally(()=>setWorking(false));
  },[paymentId]);

  function change(file:keyof Files,value:string){
    const next={...latest.current,[file]:value};
    latest.current=next;setFiles(next);setDirty(true);setSaveLabel('Unsaved changes');
  }
  function saveDraft(){
    if(save.current)return save.current;
    if(latest.current===saved.current||!editable||working)return Promise.resolve(true);
    const snapshot=latest.current;
    setSaveLabel('Saving…');
    save.current=request<{revision:number;savedAt:string}>(base+'/draft','PATCH',{revision:revision.current,files:snapshot}).then(result=>{
      revision.current=result.revision;
      saved.current=snapshot;
      if(latest.current===snapshot){
        setSaveLabel('Saved');setDirty(false);setClock(Date.now());
        update({...state,revision:result.revision,active:{...active,draft:snapshot,draftSavedAt:result.savedAt}});
      }else setSaveCycle(cycle=>cycle+1);
      return true;
    }).catch(failure=>{setError(failure);setSaveLabel('Save failed');return false;}).finally(()=>{save.current=null;});
    return save.current;
  }
  function openLaptop(screen:HTMLElement){
    if(working||leaving||opening||openingTimer.current!==undefined)return;
    const office=screen.closest('.lab-office');
    if(!office||!stage.current)return;
    const screenBounds=screen.getBoundingClientRect(),officeBounds=office.getBoundingClientRect();
    stage.current.style.setProperty('--lab-zoom-x',100*(screenBounds.left+screenBounds.width/2-officeBounds.left)/officeBounds.width+'%');
    stage.current.style.setProperty('--lab-zoom-y',100*(screenBounds.top+screenBounds.height/2-officeBounds.top)/officeBounds.height+'%');
    setOpening(true);
    if(!document.fullscreenElement)void stage.current.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
    openingTimer.current=window.setTimeout(()=>{
      openingTimer.current=undefined;
      setLaptopOpen(true);setOpening(false);
    },2400);
  }
  function openApp(id:LabApp){
    windowAction({type:'open',id});
    if(id==='editor'&&!lastFile&&!active.toolchain)rememberFile(filesFor(active.workspace)[0][0]);
    if(id==='desk'&&restricted)setTab('Progress');
  }
  function rememberFile(file:WebFile){
    setLastFile(file);
    try{localStorage.setItem(resumeKey(active._id),file);}catch{/* The open file is still remembered during this session. */}
  }
  async function runChecks(){
    if(maintenance||checking||working||!editable)return;
    const stopAnimation=startMotion('code');
    setChecking(true);setError(null);
    try{
      await save.current;
      const snapshot=latest.current;
      const result=browserPractice?await withBrowserRunner(async run=>{
        const checks=[];
        for(const example of browserChecks){
          const outcome=await run(snapshot.program??'',example.stdin);
          const output=outcome.stdout.trim().replace(/\r\n/g,'\n');
          const passed=!outcome.timedOut&&outcome.exitCode===0&&output===example.expected;
          checks.push({label:example.label,passed,reproduce:example.stdin?'Run with input '+JSON.stringify(example.stdin.trim()):'Run without input.',
            result:passed?'Output matched.':(outcome.stderr||'Expected '+JSON.stringify(example.expected)+' but got '+JSON.stringify(output)).slice(0,450)});
        }
        return {checks,manualReview:true,practice:true};
      }):await request<LabChecks>(base+'/checks','POST',{revision:revision.current,files:snapshot});
      setCheckReport({...result,files:snapshot,level:active.level});
    }catch(failure){if(!(failure instanceof DOMException&&failure.name==='AbortError'))setError(failure);}finally{stopAnimation();setChecking(false);}
  }

  async function withBrowserRunner<T>(execute:(run:(source:string,stdin:string)=>Promise<RunResult>)=>Promise<T>){
    if(browserJob.current)throw new Error('A program is already running.');
    const job=new AbortController();
    browserJob.current=job;
    try{
      if(jvmLanguage){
        const {createJvmPractice}=await import('./browserJvm');
        return await execute(await createJvmPractice(jvmLanguage,job.signal));
      }
      if(ccLanguage){
        const {createBrowserCC}=await import('./browserCC');
        const compiler=createBrowserCC(ccLanguage,job.signal);
        try{return await execute(compiler.run);}finally{compiler.dispose();}
      }
      const {runBrowserPython}=await import('./browserPython');
      return await execute((source,stdin)=>runBrowserPython(previewUrl+'/python',source,stdin,job.signal));
    }finally{if(browserJob.current===job)browserJob.current=null;}
  }
  async function runProgram(source:string,stdin:string){
    if(browserPractice)return withBrowserRunner(run=>run(source,stdin));
    await save.current;
    return request<RunResult>(base+'/run','POST',{revision:revision.current,source,stdin});
  }
  function showDesktopMenu(point:DesktopPoint){
    const focused=document.activeElement;
    if(focused instanceof HTMLElement&&!focused.closest('.lab-context-menu'))menuOrigin.current=focused;
    setDesktopMenu(point);
  }
  function closeDesktopMenu(restoreFocus=true){
    setDesktopMenu(null);
    if(restoreFocus){
      const target=menuOrigin.current;
      if(target&&target!==document.body&&target.isConnected)target.focus({preventScroll:true});
      else laptopHeading.current?.focus({preventScroll:true});
    }
    menuOrigin.current=null;
  }
  function updatePreferences(value:DesktopPreferences){
    setPreferences(value);
    if(accountId)writeDesktopPreferences(accountId,value);
  }
  async function toggleFullscreen(){
    try{
      if(stage.current&&document.fullscreenElement===stage.current)await document.exitFullscreen();
      else await stage.current?.requestFullscreen({navigationUI:'hide'});
    }catch{toast('Full screen is unavailable in this browser.','warning');}
  }
  async function leave(destination:'office'|'site'){
    if(working||leaving||opening)return;
    browserJob.current?.abort();
    setLeaving(true);setError(null);
    try{
      await save.current;
      if(latest.current!==saved.current&&!await saveDraft())return;
      if(stage.current&&document.fullscreenElement===stage.current)await document.exitFullscreen().catch(()=>{});
      if(destination==='site')exit();
      else {
        windowAction({type:'reset'});setLaptopOpen(false);
      }
    }finally{setLeaving(false);}
  }
  async function act(action:'accept'|'submit'){
    if(maintenance)return;
    setWorking(true);setError(null);
    try{
      await save.current;
      const next=await request<LabState>(base+'/'+action,'POST',{revision:revision.current,...(action==='submit'?{files:latest.current,notes}:{})});
      revision.current=next.revision;update(next);setDirty(false);setSaveLabel('Saved');
      if(next.active?.draft){latest.current=next.active.draft;saved.current=next.active.draft;setFiles(next.active.draft);}
      if(action==='submit'){setNotes('');openApp('desk');setTab('Progress');}
    }catch(failure){setError(failure);}finally{setWorking(false);}
  }
  async function pay(promoCode?:string){
    if(maintenance)return;
    setWorking(true);setError(null);
    try{
      const order=await request<Payment&CheckoutOrder>(endpoint+'/order','POST',{labAttemptId:active._id,promoCode});
      if(order.status==='paid'){await reload();toast('Senior Developer unlocked.');return;}
      if(stage.current&&document.fullscreenElement===stage.current)await document.exitFullscreen().catch(()=>{});
      await openCheckout(order,'DInterns Virtual Lab Senior Developer',{
        verify:async payment=>{const verified=await request<Payment>(endpoint+'/verify','POST',{paymentId:order._id,...payment});await reload();toast(verified.status==='paid'?'Senior Developer unlocked.':verified.status==='failed'?'Payment failed. You can retry.':'Payment is awaiting confirmation.',verified.status==='paid'?'success':verified.status==='failed'?'error':'warning');},
        reconcilePayu:()=>reconcile(order._id),dismiss:()=>toast('Checkout closed.','warning'),fail:()=>toast('Payment failed. You can retry.','error'),
      });
    }catch(failure){setError(failure);}finally{setWorking(false);}
  }

  const brief=active.task&&<div className="lab-brief">
    <div className="lab-eyebrow">{active.levels[active.level].name} <ChevronRight size={16}/> Task brief</div>
    <h2>{active.task.title}</h2><p>{active.task.brief}</p>
    {active.task.handoff&&<aside className="lab-handoff"><strong>{active.manager} · Project handoff</strong><p>{active.task.handoff}</p></aside>}
    <h3>Project steps</h3><ol>{active.task.steps.map(step=><li key={step}>{step}</li>)}</ol>
    <Button onClick={()=>openApp('editor')}><Terminal size={17}/> Open Workspace</Button>
  </div>;
  const nextAction=active.finished?{label:'View completed project',go:()=>setTab('Progress')}:
    active.locked?{label:'View Senior unlock',go:()=>setTab('Progress')}:
    pending?{label:'View review status',go:()=>setTab('Progress')}:
    failed?{label:`Fix ${failed} ${failed===1?'check':'checks'}`,go:()=>openApp('editor')}:
    report?{label:report.manualReview?'Submit for review':'Submit task',go:()=>setTab('Submit task')}:
    latestFeedback&&seenFeedback!==latestFeedback?{label:'Read manager feedback',go:()=>{setSeenFeedback(latestFeedback);setTab('Progress');}}:
    {label:'Continue coding',go:()=>openApp('editor')};

  return createPortal(<section ref={stage} className={'lab-experience'+(laptopOpen||maintenance?' lab-experience-screen':'')} data-lab-font={laptopOpen?preferences.font:undefined}
    aria-label="DInterns Virtual Lab" role="dialog" aria-modal="true" tabIndex={-1}
    onContextMenuCapture={event=>{if(laptopOpen&&!maintenance){event.preventDefault();showDesktopMenu({x:event.clientX,y:event.clientY});}}}
    onPointerDownCapture={event=>{if(desktopMenu&&event.target instanceof Element&&!event.target.closest('.lab-context-menu'))closeDesktopMenu(false);}}
    onKeyDown={event=>{
      if(event.defaultPrevented)return;
      if(maintenance){
        if(event.key==='Escape'){event.preventDefault();void leave('site');}
        return;
      }
      if(laptopOpen&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)){
        event.preventDefault();
        const target=event.target instanceof Element?event.target.getBoundingClientRect():null;
        showDesktopMenu({x:target?target.left+12:16,y:target?target.top+12:16});
      }else if(event.key==='Escape'&&!laptopOpen){event.preventDefault();void leave('site');}
    }}>
    {maintenance?<div className="lab-maintenance-screen"><LabMaintenanceNotice>
      <Button variant="secondary" busy={leaving} disabled={working||opening} onClick={()=>void leave('site')}>Back to Virtual Labs</Button>
    </LabMaintenanceNotice>{error!=null&&<Fault error={error}/>}</div>:<>
    {!laptopOpen&&<header className="lab-experience-bar"><span><Monitor size={18}/> {active.title}</span><span>DInterns office</span>
      <button type="button" className="lab-exit" aria-label="Exit lab" title="Exit lab" disabled={working||leaving||opening} onClick={()=>void leave('site')}><X size={22}/></button>
    </header>}
    {!laptopOpen?<LabOffice manager={active.manager} intro={active.intro} handoff={active.level>0?active.task?.handoff:undefined} feedback={latestFeedback}
      level={active.levels[active.level].name} task={active.task} accepted={active.accepted} busy={working||leaving}
      accept={()=>void act('accept')} opening={opening} openLaptop={openLaptop} error={error!=null?<Fault error={error}/>:null}/>:<div className="lab-device" aria-label="DInterns Virtual Lab laptop">
      <div className="lab-desktop">
        <div className={'lab-wallpaper wallpaper-'+preferences.wallpaper}>
          <nav ref={laptopHeading} tabIndex={-1} className="lab-desktop-shortcuts" aria-label="Desktop shortcuts">
            {apps.map(({id,label,icon:Icon})=><button key={id} type="button" disabled={restricted&&(id==='folder'||id==='editor')} onClick={()=>openApp(id)}>
              <span className={'lab-shortcut-icon '+id}><Icon size={24}/></span><span>{label}</span>
            </button>)}
          </nav>
          <div className="lab-wallpaper-brand"><img src="/logo.png" alt=""/><h2>DInterns Virtual Lab</h2></div>
          {!topWindow&&error!=null&&<div className="lab-desktop-error"><Fault error={error}/></div>}
        </div>
        {apps.map(({id,label,icon:Icon})=>{
          const depth=windows.findIndex(item=>item.id===id);
          if(depth===-1)return null;
          return <LabWindow key={id} entry={windows[depth]} title={label} depth={depth} active={topWindow===id} icon={<Icon size={17}/>}
            status={id==='editor'?(leaving?'Saving workspace…':dirty?saveLabel:editable?savedLabel(active.draftSavedAt,clock):'Read only'):undefined}
            focus={()=>windowAction({type:'focus',id})} minimize={()=>windowAction({type:'minimize',id})}
            maximize={()=>windowAction({type:'maximize',id})} close={()=>windowAction({type:'close',id})}>
          {id===topWindow&&error!=null&&<Fault error={error} retry={reload}/>}
          {id==='tutorial'?<ol className="lab-tutorial">
            <li><strong>Task Folder</strong><span>Read the assignment and follow the project steps.</span></li>
            <li><strong>Workspace</strong><span>{active.toolchain?'Edit the project file and test it with the domain tool. Your work saves automatically.':'Build your project and test it with the preview or request console. Your work saves automatically.'}</span></li>
            <li><strong>Company Dashboard</strong><span>Submit your work, check manager feedback and download your certificate after Junior approval.</span></li>
          </ol>:restricted&&id!=='desk'?<p>Open Company Dashboard to check access to this level.</p>:id==='folder'?brief:id==='editor'?
            <div className="lab-workspace">
              <Editor key={active.workspace+'-'+active.level} workspace={active.workspace} toolchain={active.toolchain}
                runnerEnabled={browserPractice||active.runnerEnabled} practice={browserPractice}
                sampleInput={active.task?.sampleInput} runProgram={editable?runProgram:undefined} files={files} editable={editable&&!working&&!leaving} change={change} saveDraft={saveDraft} guidance={active.task?.steps}
                initialFile={lastFile} onFile={rememberFile} runChecks={editable&&(!browserPractice||Boolean(browserChecks.length))?()=>void runChecks():undefined} checking={checking} checkReport={report}
                previewContext={point=>{if(point)showDesktopMenu(point);else if(desktopMenu)closeDesktopMenu(false);}}/>
            </div>:<LabCompany account={account.data} programme={active.title} manager={active.manager} level={active.levels[active.level].name}
              completed={active.submissions.filter(item=>item.status==='approved').length} total={active.levels.length}
              status={active.finished?'Completed':active.locked?'Senior locked':pending?'Awaiting review':current?.status==='revision'?'Changes requested':'In progress'} tab={tab} select={setTab}
              action={nextAction} assignment={active.task?.title}>
            {tab==='Assigned task'&&(active.locked?<p>Unlock Senior Developer from Progress to see the next assignment.</p>:brief)}
            {tab==='Submit task'&&<div className="form-stack"><h3>Submit your work to {active.manager}</h3>
              {editable?<><Field label="Notes for your manager"><textarea value={notes} maxLength={1500} onChange={event=>setNotes(event.target.value)}/></Field>
                {(!browserPractice||Boolean(browserChecks.length))&&<Button variant="secondary" busy={checking} disabled={Boolean(active.toolchain&&!active.runnerEnabled&&!browserPractice)}
                  onClick={()=>void runChecks()}>{browserPractice?'Practice Checks':'Run Checks'}</Button>}
                {report&&<CheckResults report={report}/>}
                {browserPractice?<p>Your manager reviews the submitted source code.</p>:
                  active.toolchain&&!active.runnerEnabled&&<p>The isolated runner is unavailable. Submit your file for manual review.</p>}
                <Button busy={working} disabled={checking} onClick={()=>void act('submit')}><Send size={16}/> Submit Current Workspace</Button></>:<p>{pending?'Your work is awaiting review.':active.finished?'You’ve completed this lab.':'Unlock this level to submit a task.'}</p>}
            </div>}
            {tab==='Progress'&&<div className="lab-progress">
              <ol>{active.levels.map((level,index)=>{
                const submission=active.submissions.find(item=>item.level===index);
                return <li key={level.name}><div><strong>{level.name}</strong><span>{submission?.status==='approved'?'Completed':submission?.status==='pending'?'Awaiting review':submission?.status==='revision'?'Changes requested':index===2&&active.locked?'Locked':index===active.level?'In progress':'Upcoming'}</span></div>
                  {submission&&<div><ul>{submission.checks.map(check=><li key={check.label}>{check.passed?<Check size={14}/>:<X size={14}/>} {check.label}</li>)}</ul>{submission.feedback&&<p>{submission.feedback}</p>}</div>}
                </li>;
              })}</ol>
              {active.locked&&!active.finished&&<><p>Complete Senior Developer to earn your verifiable Virtual Lab certificate.</p>
                <CertificateCheckout key={active._id} product="virtual-lab" referenceId={active._id} amount={active.payment?.amountInPaise??state.fee} canPay={state.paymentsConfigured}
                  busy={working} disabled={active.payment?.status==='refunded'} canApplyPromo={!active.payment?.promoCode&&active.payment?.status!=='refunded'} onUnlock={code=>void pay(code)}/></>}
              {active.payment?.status==='refunded'&&<p>This payment was refunded. Contact support to reopen your checkout.</p>}
              {active.payment&&['created','pending','failed'].includes(active.payment.status)&&<Button variant="secondary" busy={working} onClick={()=>{
                setWorking(true);setError(null);void reconcile(active.payment!._id).catch(setError).finally(()=>setWorking(false));
              }}>Check Payment Status</Button>}
              <Awards awards={state.awards}/>
            </div>}
          </LabCompany>}
          </LabWindow>;
        })}
      </div>
      <nav className="lab-apps" aria-label="Laptop taskbar">
        <button type="button" className="lab-taskbar-brand" aria-label="Show desktop" aria-pressed={!topWindow} onClick={()=>windowAction({type:'desktop'})}><img src="/logo.png" alt=""/><span>DInterns</span></button>
        {apps.map(({id,label,icon:Icon})=><button key={id} type="button" className={topWindow===id?'active':''} data-open={windows.some(item=>item.id===id)}
          aria-pressed={topWindow===id} disabled={restricted&&(id==='folder'||id==='editor')}
          onClick={()=>topWindow===id?windowAction({type:'minimize',id}):openApp(id)}><Icon size={20}/><span>{label}</span></button>)}
        <button type="button" className="lab-taskbar-logout" aria-label="Log out of laptop" disabled={working||leaving} onClick={()=>{closeDesktopMenu(false);void leave('office');}}><LogOut size={20}/><span>Logout</span></button>
      </nav>
    </div>}
    {laptopOpen&&desktopMenu&&<LabDesktopMenu point={desktopMenu} preferences={preferences} update={updatePreferences} close={closeDesktopMenu}
      showDesktop={()=>{windowAction({type:'desktop'});laptopHeading.current?.focus({preventScroll:true});}} exit={()=>void leave('site')}
      fullscreen={fullscreen} canFullscreen={Boolean(document.fullscreenEnabled)} toggleFullscreen={()=>void toggleFullscreen()} busy={working||leaving}/>}
    </>}
  </section>,document.body);
}

function Awards({awards}:{awards:LabState['awards']}){
  const available=awards.filter(award=>award.level!=='senior'||award.certificateId);
  if(!available.length)return null;
  return <div className="lab-awards"><h3>Lab certificates</h3>{available.map(award=>{
    const senior=award.level==='senior';
    const label=senior?'Verified completion certificate':'Junior completion certificate';
    return <div key={award.attemptId+'-'+(award.level??'junior')} className="form-stack">
      <div><strong>{award.domain}</strong><p>{label} · {labDurationLabel(award.durationMinutes,award.hours)}{!senior&&' · Non-verifiable'}</p></div>
      <div className="actions">
        <LabCertificateDownload award={award} variant="secondary" label={senior?'Download Verified Certificate':'Download Junior Certificate'}/>
        {award.certificateId&&<Link to={'/verify-certificate?id='+encodeURIComponent(award.certificateId)} className="btn ghost">Verify Certificate</Link>}
      </div>
    </div>;
  })}</div>;
}

type EditorProps={
  workspace:WorkspaceType;files:Files;editable:boolean;change?:(file:keyof Files,value:string)=>void;saveDraft?:()=>void;guidance?:string[];
  toolchain?:Toolchain;sampleInput?:string;runnerEnabled?:boolean;practice?:boolean;runProgram?:(source:string,stdin:string)=>Promise<RunResult>;
  previewContext?:(point:DesktopPoint|null)=>void;initialFile?:WebFile;onFile?:(file:WebFile)=>void;runChecks?:()=>void;checking?:boolean;checkReport?:LabChecks|null;
};

export function Editor(props:EditorProps){
  if(!props.toolchain)return <WebEditor {...props}/>;
  return <>
    <LabToolchainEditor toolchain={props.toolchain} value={props.files.program??''} editable={props.editable}
      change={value=>props.change?.('program',value)} save={props.saveDraft} run={props.runProgram} check={props.runChecks}
      checking={props.checking} sampleInput={props.sampleInput} runnerEnabled={props.runnerEnabled} practice={props.practice} guidance={props.guidance}/>
    {props.checkReport&&<CheckResults report={props.checkReport}/>}
  </>;
}

function WebEditor({workspace,files,editable,change,saveDraft,guidance,previewContext,initialFile,onFile,runChecks,checking,checkReport}:EditorProps){
  const projectFiles=filesFor(workspace);
  const [file,setFile]=useState<WebFile>(projectFiles.find(([id])=>id===initialFile)?.[0]??projectFiles[0][0]);
  const [run,setRun]=useState<{key:number;files:Files}|null>(null),[previewWidth,setPreviewWidth]=useState(false);
  const [method,setMethod]=useState('GET'),[route,setRoute]=useState('/api/health'),[output,setOutput]=useState('');
  const [body,setBody]=useState(''),[testing,setTesting]=useState(false);
  const [logs,setLogs]=useState<{level:string;message:string}[]>([]);
  const iframe=useRef<HTMLIFrameElement>(null);
  const outputPane=useRef<HTMLDivElement>(null);
  const storage=useRef<[string,string][]>([]);
  const [view,setView]=useState<'preview'|'console'>(workspace==='backend'?'console':'preview');
  const [showOutput,setShowOutput]=useState(!guidance);
  useEffect(()=>{
    if(!guidance||!showOutput)return;
    outputPane.current?.scrollIntoView({block:'nearest'});
  },[guidance,showOutput,view]);
  useEffect(()=>{
    if(!guidance||!showOutput||view!=='preview'||!run||sameFiles(files,run.files))return;
    const timer=window.setTimeout(()=>{
      setLogs([]);
      setRun({key:run.key+1,files});
    },550);
    return ()=>window.clearTimeout(timer);
  },[files,guidance,run,showOutput,view]);
  useEffect(()=>{
    function receive(event:MessageEvent){
      const frame=iframe.current;
      if(!frame||event.source!==frame.contentWindow||event.origin!=='null')return;
      if(event.data?.type==='dinterns-lab-console'){
        const {level,message}=event.data;
        if(['log','warn','error'].includes(level)&&typeof message==='string'&&message.length<=900)setLogs(entries=>entries.length<80?[...entries,{level,message}]:entries);
        return;
      }
      if(event.data?.type==='dinterns-lab-context-close'){previewContext?.(null);return;}
      if(event.data?.type==='dinterns-lab-context'){
        const {x,y}=event.data,{left,top}=frame.getBoundingClientRect();
        const scale=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
        if(previewContext&&Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=frame.clientWidth&&y>=0&&y<=frame.clientHeight){
          previewContext({x:left+x*scale,y:top+y*scale});
        }
        return;
      }
      if(event.data?.type!=='dinterns-lab-storage')return;
      const entries:unknown=event.data.entries;
      if(Array.isArray(entries)&&entries.length<=60&&entries.every(entry=>Array.isArray(entry)&&entry.length===2&&entry.every(item=>typeof item==='string'&&item.length<=6000))){
        storage.current=entries;
      }
    }
    window.addEventListener('message',receive);
    return ()=>window.removeEventListener('message',receive);
  },[previewContext]);
  async function testRequest(){
    setTesting(true);setOutput('');
    try{
      const result=await request<{status:number;body:unknown}>('/lab-tools/request','POST',{routes:files.api,request:{method,path:route,body:method!=='GET'&&body.trim()?JSON.parse(body):undefined}});
      setOutput(`${result.status}\n${JSON.stringify(result.body,null,2)}`);
    }catch(error){setOutput(errorText(error));}finally{setTesting(false);}
  }
  function runPreview(){
    setLogs([]);setView('preview');setShowOutput(true);setRun(prev=>({key:(prev?.key??0)+1,files:{...files}}));
  }
  function selectFile(id:WebFile){setFile(id);onFile?.(id);}
  return <div className={'lab-editor'+(guidance?' lab-editor-immersive':'')+(guidance&&showOutput?' lab-editor-with-output':'')}>
    {guidance&&<nav className="lab-file-explorer" aria-label="File explorer"><h3>Explorer</h3>{projectFiles.map(([id,name])=><button key={id} type="button"
      className={file===id?'active':''} aria-pressed={file===id} onClick={()=>selectFile(id)}><Braces size={15}/> {name}</button>)}</nav>}
    <div className="lab-code-pane"><div className="lab-editor-toolbar"><nav aria-label="Project files">{projectFiles.map(([id,name])=>
      <button type="button" key={id} className={file===id?'active':''} aria-pressed={file===id} onClick={()=>selectFile(id)}>{name}</button>)}</nav>
      {guidance&&<div className="lab-editor-controls">
        {workspace!=='backend'&&<button type="button" className="lab-run" onClick={runPreview}><Play size={15}/> Run Preview</button>}
        {workspace!=='frontend'&&<button type="button" className="lab-run" onClick={()=>{setView('console');setShowOutput(true);}}><Terminal size={15}/> API Console</button>}
        {runChecks&&<Button busy={checking} variant="secondary" onClick={runChecks}>Run Checks</Button>}
      </div>}
    </div>
      <Suspense fallback={<Loader text="Opening editor…"/>}>
        {projectFiles.map(([id,name])=><LabCodeInput key={id} file={id} name={name} value={files[id]} visible={file===id}
          editable={editable} change={value=>change?.(id,value)} onBlur={saveDraft}/>)}
      </Suspense>
      <footer className="lab-editor-status"><span>{editable?'Ctrl+Space for suggestions':'Read only'}</span><span>{languageNames[file]}</span></footer>
    </div>
    {showOutput&&<div className="lab-output" ref={outputPane}><div className="lab-output-nav">
      {workspace!=='backend'&&<button type="button" className={view==='preview'?'active':''} onClick={()=>setView('preview')}>Browser</button>}
      {workspace!=='frontend'&&<button type="button" className={view==='console'?'active':''} onClick={()=>setView('console')}>API Console</button>}
      {guidance&&<button className="lab-close-output" type="button" aria-label="Close output" onClick={()=>setShowOutput(false)}><X size={18}/></button>}
    </div>
      {view==='preview'?<><div className="lab-preview-actions">{!guidance&&<Button variant="secondary" onClick={runPreview}><Play size={16}/> Run Preview</Button>}
        <Button variant="ghost" onClick={()=>setPreviewWidth(value=>!value)}>{previewWidth?'Wide view':'Phone view'}</Button>
        {run&&<Button variant="ghost" onClick={()=>setRun(null)}>Stop Preview</Button>}</div>
        {run?<div className={'lab-preview-frame'+(previewWidth?' narrow':'')}><iframe key={run.key} ref={iframe} title="Project browser preview" src={previewUrl} sandbox="allow-scripts" referrerPolicy="no-referrer"
          onLoad={()=>iframe.current?.contentWindow?.postMessage({type:'dinterns-lab-preview',files:run.files,storage:storage.current,desktopContext:Boolean(guidance),captureConsole:Boolean(guidance)},'*')}/></div>:<div className="lab-preview-empty"><CodeIcon/><p>Run the preview to see your project here.</p></div>}
        {guidance&&run&&<details className="lab-preview-logs" open><summary>JavaScript Console · {logs.length}</summary>
          {logs.length?<ol>{logs.map(({level,message},index)=><li key={index} data-console-level={level}><strong>{level}</strong> {message}</li>)}</ol>:<p>No console messages.</p>}
        </details>}</>:<div className="lab-console form-stack">
        <Field label="HTTP method"><select value={method} onChange={event=>setMethod(event.target.value)}>{['GET','POST','PUT','PATCH','DELETE'].map(option=><option key={option}>{option}</option>)}</select></Field>
        <Field label="Local path"><input value={route} onChange={event=>setRoute(event.target.value)} placeholder="/api/products"/></Field>
        {method!=='GET'&&<Field label="Request body (JSON)"><textarea value={body} onChange={event=>setBody(event.target.value)} maxLength={9000} placeholder={'{"quantity": 1}'}/></Field>}
        <Button variant="secondary" busy={testing} onClick={()=>void testRequest()}><Play size={16}/> Send Request</Button>
        {output&&<pre aria-live="polite">{output}</pre>}
      </div>}
    </div>}
    {guidance&&checkReport&&<div className="lab-workspace-checks"><CheckResults report={checkReport}/></div>}
    {guidance&&<LabHints key={guidance.join('\n')} steps={guidance} file={file}/>}
  </div>;
}

function CheckResults({report}:{report:LabChecks}){
  const passed=report.checks.filter(item=>item.passed).length;
  return <section className="lab-check-results" aria-label="Project checks">
    <h3 role="status">{passed} of {report.checks.length} checks passed</h3>
    <p>{report.practice?'Practice results run in your browser. Your manager reviews the submitted source.':
      report.manualReview?'Your manager reviews the complete project after submission.':'The same checks run again when you submit.'}</p>
    <ul>{report.checks.map((item,index)=><li key={index}>
      <strong>{item.passed?<Check size={15}/>:<X size={15}/>} {item.label} <span>{item.passed?'Passed':'Needs changes'}</span></strong>
      {item.result&&<p>{item.result}</p>}{!item.passed&&item.reproduce&&<p><b>How to reproduce</b> · {item.reproduce}</p>}
    </li>)}</ul>
  </section>;
}

const hintExamples:Record<WebFile,string>={
  html:'<main>\n  <section aria-labelledby="section-title">\n    <h2 id="section-title">Your section</h2>\n  </section>\n</main>',
  css:'.layout { display: grid; gap: 1rem; }\n\n@media (max-width: 600px) {\n  .layout { grid-template-columns: 1fr; }\n}',
  js:'const action = document.querySelector("[data-action]");\naction?.addEventListener("click", () => {\n  // Add behaviour for your current task here.\n});',
  api:'[\n  {"method":"GET","path":"/api/example",\n   "status":200,"body":{"status":"ok"}}\n]',
};

const hintMistakes:Record<WebFile,string>={
  html:'Give every ID a unique value. For form controls, check that each label references the exact ID it describes.',
  css:'Test at the phone width as well as the desktop width. A fixed width on child elements can make the layout overflow even when the parent grid changes.',
  js:'Check that your selector matches the rendered HTML and that the element exists before attaching its event listener. Use the JavaScript Console to find exceptions.',
  api:'Match the HTTP method and path exactly. Put specific validation rules before overlapping conditional rules and test the fallback response in the API Console.',
};

function LabHints({steps,file}:{steps:string[];file:WebFile}){
  const [step,setStep]=useState(0);
  const [reveal,setReveal]=useState<{step:number;file:WebFile;depth:number}>();
  const depth=reveal?.step===step&&reveal.file===file?reveal.depth:0;
  function move(offset:number){setStep(step+offset);setReveal(undefined);}
  return <section className="lab-hints" aria-label="DInterns AI coding hints">
    <header><span><Terminal size={16}/> DInterns AI</span><div><span>Hint {step+1} of {steps.length}</span>
      <button type="button" aria-label="Previous hint" disabled={!step} onClick={()=>move(-1)}><ArrowLeft size={15}/></button>
      <button type="button" aria-label="Next hint" disabled={step>=steps.length-1} onClick={()=>move(1)}><ChevronRight size={15}/></button>
    </div></header>
    <div className="lab-hints-body">
      <p aria-live="polite">{steps[step]}</p>
      {depth>=1&&<><strong>{filenames.find(([id])=>id===file)?.[1]} example</strong><pre><code>{hintExamples[file]}</code></pre></>}
      {depth>=2&&<p><strong>Common mistake</strong> {hintMistakes[file]}</p>}
      {depth<2&&<button className="lab-hint-reveal" type="button" onClick={()=>setReveal({step,file,depth:depth+1})}>{depth?'Show common mistake':'Show sample snippet'}</button>}
    </div>
  </section>;
}

function CodeIcon(){return <Braces size={28} aria-hidden/>;}
