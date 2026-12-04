import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {Link} from 'react-router-dom';
import {useAction,useData} from '../../api/client';
import {Badge,Button,Empty,Fault,Field,Loader,Modal,PageHeading,Pagination,toast} from '../../components/ui';
import {day,rupees,type Page} from '../../types';
import {toolchains,type Toolchain,type WorkspaceType} from '../public/VirtualLabs';
import {Editor} from '../student/VirtualLab';
import '../student/virtual-labs.css';

type Files={html:string;css:string;js:string;api:string;program?:string};
type Task={title:string;brief:string;handoff?:string;minutes:number;steps:string[];starter:Files;checks:unknown[];manualReview:boolean};
type Lab={slug:string;title:string;summary:string;workspace:WorkspaceType;toolchain?:Toolchain;manager:string;intro:string;published:boolean;tasks:Task[]};
type LabRow={_id:string;revision:number;definition:Lab;studentCount:number};
type LabProgress={_id:string;name?:string;email?:string;level:string;completed:number;status:string;task?:string;updatedAt?:string;
  payment?:{_id:string;status:string;amountInPaise:number;testMode:boolean}};
type Review={userId:string;attemptId:string;revision:number;name:string;email:string;domain:string;level:string;task:string;
  workspace:WorkspaceType;toolchain?:Toolchain;
  submission:{files:Files;notes:string;checks:{label:string;passed:boolean}[]}};
const path='/admin/virtual-labs';
const levels=['Intern','Junior Developer','Senior Developer'];
const starterNames={html:'index.html',css:'styles.css',js:'script.js',api:'routes.json'};
const newLab=():Lab=>({slug:'',title:'',summary:'',workspace:'frontend',manager:'',intro:'',published:false,tasks:levels.map(()=>({
  title:'',brief:'',minutes:120,steps:[],starter:{html:'',css:'',js:'',api:'[]'},checks:[],manualReview:true,
}))});

export default function ManageVirtualLabs(){
  const labs=useData<LabRow[]>(path),reviews=useData<Review[]>(path+'/reviews');
  const [editor,setEditor]=useState<LabRow|'new'|null>(null),[review,setReview]=useState<Review|null>(null);
  const [selectedLab,setSelectedLab]=useState<LabRow|null>(null);
  const visibility=useAction<Omit<LabRow,'studentCount'>>([path,'/virtual-labs']);
  const client=useQueryClient();
  function toggleVisibility(row:LabRow){
    visibility.mutate({path:path+'/'+row._id+'/visibility',method:'PATCH',body:{revision:row.revision,published:!row.definition.published}},{
      onSuccess:updated=>{
        client.setQueryData<LabRow[]>([path],rows=>rows?.map(item=>item._id===updated._id&&item.revision<updated.revision?{...item,...updated}:item));
        toast(updated.definition.published?'Lab is visible in the catalogue.':'Lab is hidden from the catalogue.');
      },
      onError:()=>void labs.refetch(),
    });
  }
  return <>
    <PageHeading title="Manage Labs">Publish domain labs and review student work.</PageHeading>
    <section className="panel lab-admin-panel">
      <div className="lab-admin-head"><h2>Lab catalogue</h2>
        <div className="actions"><Link className="btn secondary" to="/admin/payments?kind=virtual-lab">Lab Payments</Link>
          <Button onClick={()=>setEditor('new')}>New Domain Lab</Button></div></div>
      {labs.isPending&&<Loader/>}{labs.error&&<Fault error={labs.error} retry={labs.refetch}/>}
      {visibility.error&&<Fault error={visibility.error}/>}
      {labs.data?.length===0&&<Empty title="No labs created"/>}
      {labs.data?.map(row=><article key={row._id} className="lab-admin-row">
        <div><h3>{row.definition.title}</h3><p>{row.definition.workspace} · {row.definition.tasks.reduce((total,task)=>total+task.minutes,0)} minutes</p></div>
        <Badge kind={row.definition.published?'approved':undefined}>{row.definition.published?'Visible':'Hidden'}</Badge>
        <Button variant="secondary" aria-haspopup="dialog" aria-label={'View students for '+row.definition.title} onClick={()=>setSelectedLab(row)}>
          Students{typeof row.studentCount==='number'?' ('+row.studentCount.toLocaleString('en-IN')+')':''}</Button>
        <Button variant="secondary" disabled={visibility.isPending} busy={visibility.isPending&&visibility.variables?.path===path+'/'+row._id+'/visibility'}
          aria-label={(row.definition.published?'Hide ':'Show ')+row.definition.title} onClick={()=>toggleVisibility(row)}>{row.definition.published?'Hide Lab':'Show Lab'}</Button>
        <Button variant="secondary" disabled={visibility.isPending} onClick={()=>setEditor(row)}>Edit Lab</Button>
      </article>)}
    </section>
    <section className="panel lab-admin-panel">
      <div className="lab-admin-head"><h2>Submissions awaiting review</h2><Button variant="secondary" onClick={()=>void reviews.refetch()}>Refresh</Button></div>
      {reviews.isPending&&<Loader/>}{reviews.error&&<Fault error={reviews.error} retry={reviews.refetch}/>}
      {reviews.data?.length===0&&<Empty title="No pending reviews"/>}
      {reviews.data?.map(row=><article key={row.attemptId} className="lab-admin-row">
        <div><h3>{row.name}</h3><p>{row.domain} · {row.level} · {row.task}</p></div>
        <Button variant="secondary" onClick={()=>setReview(row)}>Review Submission</Button>
      </article>)}
    </section>
    {editor&&<LabForm existing={editor==='new'?null:editor} close={()=>setEditor(null)}/>}
    {review&&<ReviewForm row={review} close={()=>setReview(null)}/>}
    {selectedLab&&<LabStudents lab={selectedLab} close={()=>setSelectedLab(null)}/>}
  </>;
}

function LabStudents({lab,close}:{lab:LabRow;close:()=>void}){
  const [page,setPage]=useState(1),[level,setLevel]=useState('');
  const query=new URLSearchParams({page:String(page)});
  if(level)query.set('level',level);
  const progress=useData<Page<LabProgress>>(path+'/'+lab._id+'/students?'+query);
  return <Modal side title={lab.definition.title+' students'} close={close}>
    <div className="form-stack">
      <p>Shows students with a saved workspace in this domain.</p>
      <Field label="Lab level"><select value={level} onChange={event=>{setLevel(event.target.value);setPage(1);}}>
        <option value="">All levels</option>{levels.map((name,index)=><option key={name} value={index}>{name}</option>)}
      </select></Field>
      {progress.isPending&&<Loader text="Loading student progress…"/>}
      {progress.error&&<Fault error={progress.error} retry={progress.refetch}/>}
      {progress.data&&<p>{progress.data.total.toLocaleString('en-IN')} matching {progress.data.total===1?'student':'students'}</p>}
      {progress.data?.total===0&&<Empty title="No matching students"/>}
      {Boolean(progress.data?.items.length)&&<ul className="overview-records">
        {progress.data!.items.map(student=><li key={student._id} className="overview-record">
          <div className="actions"><strong>{student.name??'Student account unavailable'}</strong><Badge>{student.status}</Badge></div>
          {student.email&&<p>{student.email}</p>}
          <p><strong>{student.level}</strong> · {student.completed} of 3 levels complete</p>
          {student.task&&<p>{student.task}</p>}
          <div className="actions">
            {student.updatedAt&&<span>Last activity <time dateTime={student.updatedAt}>{day(student.updatedAt)}</time></span>}
            {student.payment&&<Link className="btn ghost" to={'/admin/payments?kind=virtual-lab&record='+student.payment._id}>
              View payment · {rupees(student.payment.amountInPaise)} · {student.payment.testMode?'Test':'Live'} · {student.payment.status}
            </Link>}
          </div>
        </li>)}
      </ul>}
      {progress.data&&<Pagination page={progress.data} change={setPage}/>}
    </div>
  </Modal>;
}

function LabForm({existing,close}:{existing:LabRow|null;close:()=>void}){
  const [lab,setLab]=useState(existing?.definition??newLab);
  const [steps,setSteps]=useState(()=>lab.tasks.map(task=>task.steps.join('\n')));
  const [checks,setChecks]=useState(()=>lab.tasks.map(task=>JSON.stringify(task.checks,null,2)));
  const [level,setLevel]=useState(0),[error,setError]=useState('');
  const action=useAction([path,'/virtual-labs']);
  const task=lab.tasks[level];
  const update=(fields:Partial<Lab>)=>setLab(current=>({...current,...fields}));
  const updateTask=(fields:Partial<Task>)=>setLab(current=>({...current,tasks:current.tasks.map((item,index)=>index===level?{...item,...fields}:item)}));
  return <Modal title={existing?'Edit '+existing.definition.title:'New Domain Lab'} side close={close}>
    <form className="form-stack" onSubmit={event=>{
      event.preventDefault();setError('');
      try{
        const definition={...lab,tasks:lab.tasks.map((item,index)=>({...item,handoff:item.handoff?.trim()||undefined,steps:steps[index].split('\n').map(step=>step.trim()).filter(Boolean),checks:JSON.parse(checks[index])}))};
        action.mutate({path:existing?path+'/'+existing._id:path,method:existing?'PATCH':'POST',body:existing?{definition,revision:existing.revision}:definition},{onSuccess:()=>{toast(lab.published?'Lab published.':'Lab draft saved.');close();}});
      }catch{setError('Enter a valid JSON array for the checks at each level.');}
    }}>
      <div className="form-grid">
        <Field label="Domain name"><input required maxLength={100} value={lab.title} onChange={event=>update({title:event.target.value})}/></Field>
        <Field label="Domain URL"><input required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" readOnly={Boolean(existing)} value={lab.slug} onChange={event=>update({slug:event.target.value})}/></Field>
        <Field label="Workspace"><select value={lab.workspace} onChange={event=>{
          const workspace=event.target.value as WorkspaceType;
          update({workspace,toolchain:workspace==='toolchain'?lab.toolchain??'python':undefined});
        }}><option value="frontend">Browser editor</option><option value="backend">API simulator</option><option value="full-stack">Browser and API simulator</option><option value="toolchain">Domain toolchain</option></select></Field>
        {lab.workspace==='toolchain'&&<Field label="Toolchain"><select value={lab.toolchain??'python'} onChange={event=>update({toolchain:event.target.value as Toolchain})}>
          {Object.entries(toolchains).map(([id,{name}])=><option key={id} value={id}>{name}</option>)}
        </select></Field>}
        <Field label="Manager name"><input required maxLength={70} value={lab.manager} onChange={event=>update({manager:event.target.value})}/></Field>
      </div>
      <Field label="Catalogue summary"><textarea required maxLength={260} value={lab.summary} onChange={event=>update({summary:event.target.value})}/></Field>
      <Field label="Manager’s introduction"><textarea required maxLength={800} value={lab.intro} onChange={event=>update({intro:event.target.value})}/></Field>
      <nav className="lab-dashboard-nav" aria-label="Edit level">{levels.map((name,index)=><button key={name} className={index===level?'active':''} type="button" onClick={()=>setLevel(index)}>{name}</button>)}</nav>
      <Field label="Task title"><input required maxLength={110} value={task.title} onChange={event=>updateTask({title:event.target.value})}/></Field>
      <Field label="Estimated minutes"><input required type="number" min={20} max={600} value={task.minutes} onChange={event=>updateTask({minutes:Number(event.target.value)})}/></Field>
      <Field label="Task brief"><textarea required maxLength={3000} value={task.brief} onChange={event=>updateTask({brief:event.target.value})}/></Field>
      <Field label="Manager handoff (optional)"><textarea maxLength={800} value={task.handoff??''} onChange={event=>updateTask({handoff:event.target.value})}/></Field>
      <Field label="Project steps, one per line"><textarea required value={steps[level]} onChange={event=>setSteps(items=>items.map((item,index)=>index===level?event.target.value:item))}/></Field>
      <details><summary>Starter files</summary><div className="form-stack">{lab.toolchain?
        <Field label={toolchains[lab.toolchain].file}><textarea className="lab-admin-code" maxLength={10000} spellCheck={false} value={task.starter.program??''}
          onChange={event=>updateTask({starter:{...task.starter,program:event.target.value}})}/></Field>:
        (Object.keys(starterNames) as (keyof typeof starterNames)[]).filter(file=>lab.workspace==='frontend'?file!=='api':lab.workspace==='backend'?file==='api':true).map(file=>
        <Field key={file} label={starterNames[file]}><textarea className="lab-admin-code" maxLength={10000} spellCheck={false} value={task.starter[file]} onChange={event=>updateTask({starter:{...task.starter,[file]:event.target.value}})}/></Field>)}</div></details>
      <details><summary>Preview starter workspace</summary><Editor key={lab.workspace+'-'+level} workspace={lab.workspace} toolchain={lab.toolchain} files={task.starter} editable={false}/></details>
      <Field label="Automated checks (JSON array)"><textarea className="lab-admin-code" required spellCheck={false} value={checks[level]} onChange={event=>setChecks(items=>items.map((item,index)=>index===level?event.target.value:item))}/></Field>
      <details><summary>Check examples</summary><pre className="lab-admin-code">{JSON.stringify(lab.toolchain?[
        {kind:'program',label:'Two samples',stdin:'2\n',expected:'2'},
      ]:[
        {kind:'source',label:'Responsive CSS',file:'css',contains:'@media'},
        {kind:'api',label:'Inventory count',method:'GET',path:'/api/products',status:200,field:'count',expected:2},
      ],null,2)}</pre></details>
      <label className="checkbox"><input type="checkbox" checked={task.manualReview} onChange={event=>updateTask({manualReview:event.target.checked})}/> Send successful submissions to an admin for review</label>
      <label className="checkbox"><input type="checkbox" checked={lab.published} onChange={event=>update({published:event.target.checked})}/> Publish in the Virtual Labs catalogue</label>
      {error&&<div className="fault" role="alert">{error}</div>}{action.error&&<Fault error={action.error}/>}
      <Button type="submit" busy={action.isPending}>Save Lab</Button>
    </form>
  </Modal>;
}

function ReviewForm({row,close}:{row:Review;close:()=>void}){
  const [decision,setDecision]=useState('approved'),[feedback,setFeedback]=useState('');
  const action=useAction([path+'/reviews']);
  return <Modal title="Review Lab Submission" side close={close}>
    <form className="form-stack" onSubmit={event=>{
      event.preventDefault();
      action.mutate({path:path+'/reviews/'+row.attemptId,body:{userId:row.userId,revision:row.revision,decision,feedback}},
        {onSuccess:()=>{toast('Lab review saved.');close();}});
    }}>
      <p><strong>{row.name}</strong> · {row.email}</p><p>{row.domain} · {row.level}</p><h3>{row.task}</h3>
      {row.submission.notes&&<p>{row.submission.notes}</p>}
      <ul>{row.submission.checks.map(check=><li key={check.label}>{check.label} · {check.passed?'Passed':'Needs changes'}</li>)}</ul>
      {row.toolchain&&row.submission.checks.length===0&&<p>Manual review required. The isolated compiler was unavailable when this project was submitted.</p>}
      <Editor workspace={row.workspace} toolchain={row.toolchain} files={row.submission.files} editable={false}/>
      <Field label="Decision"><select value={decision} onChange={event=>setDecision(event.target.value)}><option value="approved">Approve</option><option value="revision">Request changes</option></select></Field>
      <Field label="Manager feedback"><textarea required minLength={3} maxLength={1500} value={feedback} onChange={event=>setFeedback(event.target.value)}/></Field>
      {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Save Review</Button>
    </form>
  </Modal>;
}
