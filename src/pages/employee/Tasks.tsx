import {useState} from 'react';
import {useAction,useData} from '../../api/client';
import {Badge,Button,Fault,Field,formData,Loader,toast,value} from '../../components/ui';
import './employee.css';

type Task={_id:string;title:string;brief:string;due:string;priority:string;status:string;submission?:string;feedback?:string};
const today=()=>new Date(Date.now()+330*60_000).toISOString().slice(0,10);

export function Tasks({employeeId}:{employeeId?:string}){
  const path=employeeId?'/admin/employees/'+employeeId+'/tasks':'/employee/tasks';
  const query=useData<Task[]>(path,true,60000);
  const create=useAction([path]);
  const [filter,setFilter]=useState('Open');
  const tasks=query.data??[],done=tasks.filter(t=>t.status==='Completed').length;
  const visible=tasks.filter(t=>filter==='All'||(filter==='Completed'?t.status==='Completed':t.status!=='Completed'));
  return <div className="staff-stack">
    {employeeId&&<details><summary>Assign a new task</summary>
      <form className="form-stack" onSubmit={e=>{
        const node=e.currentTarget,form=formData(e);
        create.mutate({path,body:Object.fromEntries(form)},{onSuccess:()=>{node.reset();setFilter('Open');toast('Task assigned.');}});
      }}>
        <Field label="Task title"><input name="title" maxLength={120} required/></Field>
        <Field label="Instructions"><textarea name="brief" required maxLength={2000}/></Field>
        <div className="form-grid">
          <Field label="Due date (IST)"><input type="date" name="due" required min={today()}/></Field>
          <Field label="Priority"><select name="priority"><option>Normal</option><option>High</option></select></Field>
        </div>
        {create.error&&<Fault error={create.error}/>}<Button type="submit" busy={create.isPending}>Assign task</Button>
      </form>
    </details>}
    <div className="staff-line"><h2>{employeeId?'Tasks':'My tasks'}</h2>
      <select aria-label="Filter tasks" value={filter} onChange={e=>setFilter(e.target.value)}><option>Open</option><option>Completed</option><option>All</option></select>
    </div>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&<>
      <div className="staff-line"><span>{done} of {tasks.length} completed</span><span>{tasks.filter(t=>t.status==='Submitted').length} in review</span></div>
      <progress aria-label="Tasks completed" value={done} max={tasks.length||1}/>
      {!visible.length&&<p>{tasks.length?'No tasks in this view.':'No tasks assigned yet.'}</p>}
      {visible.map(t=><TaskItem key={t._id+t.status} task={t} path={path} admin={!!employeeId}/>)}
    </>}
  </div>;
}

function TaskItem({task:t,path,admin}:{task:Task;path:string;admin:boolean}){
  const action=useAction([path]);
  const update=(status:string,extra={})=>action.mutate({path:path+'/'+t._id,method:'PATCH',body:{status,...extra}},{onSuccess:()=>toast('Task updated.')});
  const review=admin&&t.status==='Submitted',submit=!admin&&t.status==='In progress';
  return <article className="staff-task staff-stack">
    <div className="staff-line"><h3>{t.title}</h3><Badge>{t.status}</Badge></div>
    <small>{t.priority} priority · Due {new Date(t.due).toLocaleDateString('en-IN',{dateStyle:'medium'})}
      {t.due<today()&&!['Completed','Submitted'].includes(t.status)&&' · Overdue'}</small>
    <p>{t.brief}</p>
    {t.submission&&<p><strong>Last submission</strong><br/>{t.submission}</p>}
    {t.feedback&&<p><strong>Last feedback</strong><br/>{t.feedback}</p>}
    {!admin&&['Assigned','Changes requested'].includes(t.status)&&<Button busy={action.isPending} onClick={()=>update('In progress')}>{t.status==='Assigned'?'Start task':'Resume task'}</Button>}
    {review&&<Button busy={action.isPending} onClick={()=>update('Completed')}>Approve work</Button>}
    {(review||submit)&&<form className="form-stack" onSubmit={e=>{
      const text=value(formData(e),'note');
      if(review)update('Changes requested',{feedback:text});
      else update('Submitted',{submission:text});
    }}>
      <Field label={review?'Feedback for changes':'Work summary or project link'}><textarea name="note" required maxLength={2000}/></Field>
      <Button type="submit" variant="secondary" busy={action.isPending}>{review?'Request changes':'Submit for review'}</Button>
    </form>}
    {action.error&&<Fault error={action.error}/>}
  </article>;
}
