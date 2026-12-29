import {useState} from 'react';
import {Database,HardDrive,RefreshCw,Clock3,Pencil,ShieldCheck} from 'lucide-react';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Loader,Modal,PageHeading,toast} from '../../components/ui';
import './storage-management.css';

type Rule={key:string;name:string;scope:string;collections:string[];days:number;optional:boolean;min:number;max:number};
type Row={name:string;count:number|null;data:number|null;allocated:number|null;indexes:number|null;note?:string};
type Stats={status:'online'|'unavailable'|'unconfigured';rows:Row[];checkedAt?:string};
const base='/admin/operations/storage';
const bytes=(n:number|null)=>{
  if(n==null)return 'Unavailable';
  const i=n>0?Math.min(4,Math.floor(Math.log(n)/Math.log(1024))):0;
  return (n/1024**i).toLocaleString('en-IN',{maximumFractionDigits:2})+' '+['B','KB','MB','GB','TB'][i];
};
const disk=(r:Row)=>(r.allocated??0)+(r.indexes??0);
const period=(n:number)=>n?n+(n===1?' day':' days'):'Off';
const label=(s:string)=>s.split('_').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function Editor({rule,close}:{rule:Rule;close:()=>void}){
  const [value,set]=useState(String(rule.days||rule.min)),[enabled,toggle]=useState(!!rule.days);
  const [confirm,review]=useState(false);
  const save=useAction([base+'/rules','/admin/settings','/admin/support-mails']);
  const days=enabled?Number(value):0;
  return <Modal title={rule.name} close={close} locked={save.isPending}>
    <form className="form-stack" onSubmit={event=>{
      event.preventDefault();
      if(!confirm){review(true);return;}
      save.mutate({path:base+'/rules',method:'PATCH',body:{key:rule.key,previous:rule.days,days}},
        {onSuccess:()=>{toast('Cleanup schedule saved.');close();}});
    }}>
      <p>{rule.scope}</p>
      {confirm?<><strong>{period(rule.days)} &rarr; {period(days)}</strong>
        <p>{days?'This applies to existing records. The next cleanup can permanently remove eligible data.':'Automatic deletion will stop for this rule. Deleted records cannot be restored.'}</p></>:
        <>
          {rule.optional&&<label className="checkbox"><input type="checkbox" checked={enabled} onChange={e=>toggle(e.target.checked)}/>Enable automatic cleanup</label>}
          {enabled&&<label>Keep for how many days? ({rule.min} to {rule.max})
            <input type="number" required min={rule.min} max={rule.max} step={1} value={value} onChange={e=>set(e.target.value)}/></label>}
        </>}
      {save.error&&<Fault error={save.error}/>}
      <div className="actions">
        <Button type="submit" disabled={days===rule.days} busy={save.isPending}>{confirm?'Confirm schedule':'Review change'}</Button>
        <Button type="button" variant="secondary" disabled={save.isPending} onClick={()=>confirm?review(false):close()}>{confirm?'Back':'Cancel'}</Button>
      </div>
    </form>
  </Modal>;
}
export default function StorageManagement(){
  const main=useData<Stats>(base+'/main'),labs=useData<Stats>(base+'/labs'),policy=useData<Rule[]>(base+'/rules');
  const [tab,select]=useState(0),[search,find]=useState(''),[editing,edit]=useState<Rule>();
  const [order,sort]=useState('disk');
  const dbs=[main,labs],active=dbs[tab],rules=policy.data??[];
  const rows=active?.data?.rows??[];
  const largest=Math.max(1,...rows.map(disk));
  const weight=(r:Row)=>order==='records'?r.count??0:order==='data'?r.data??0:disk(r);
  const term=search.trim().toLowerCase().replaceAll(' ','_');
  const filtered=rows.filter(r=>r.name.includes(term)).sort((a,b)=>weight(b)-weight(a)||a.name.localeCompare(b.name));
  const busy=[main,labs,policy].some(q=>q.isFetching);
  return <div className="storage-page">
    <div className="storage-top">
      <PageHeading title="Storage Management">Database usage and automatic cleanup schedules</PageHeading>
      <Button variant="secondary" disabled={busy} onClick={()=>{void main.refetch();void labs.refetch();void policy.refetch();}}><RefreshCw size={16}/>Refresh</Button>
    </div>
    <div className="storage-dbs">
      {dbs.map(({data,error},i)=>{
        const list=data?.rows??[],ok=data?.status==='online'&&!error;
        const partial=list.some(r=>r.allocated==null||r.indexes==null);
        return <button key={i} className="panel storage-summary" aria-pressed={tab===i} onClick={()=>{select(i);find('');}}>
          <span><Database size={19}/>{i?'Virtual Labs':'Main database'}</span>
          {ok?<><strong>{partial?'Partial data':bytes(list.reduce((n,r)=>n+disk(r),0))}</strong>
            <small>{list.length} collections &middot; {partial?'Some statistics unavailable':'Allocated storage including indexes'}</small></>:
            <strong>{error?'Unavailable':!data?'Measuring...':data.status==='unconfigured'?'Not configured':'Unavailable'}</strong>}
        </button>;
      })}
    </div>
    <div className="storage-tabs" aria-label="Storage views">
      {['Main database','Virtual Labs','Cleanup rules'].map((name,i)=><Button key={name} aria-pressed={tab===i} variant={tab===i?'primary':'secondary'} onClick={()=>{select(i);find('');}}>{name}</Button>)}
    </div>
    {policy.error&&<Fault error={policy.error} retry={policy.refetch}/>}
    {policy.isPending&&<Loader/>}
    {tab===2?<section className="panel storage-block">
      <h2><Clock3 size={21}/>Automatic cleanup</h2>
      <p>Runs at startup and hourly in batches. Shorter periods also apply to old data. Only the listed records or fields are affected.</p>
      {rules.map(rule=><div key={rule.key} className="storage-rule">
        <div><strong>{rule.name}</strong><p>{rule.scope}</p></div>
        <Button variant="secondary" onClick={()=>edit(rule)} aria-label={'Edit '+rule.name}>{period(rule.days)}<Pencil size={14}/></Button>
      </div>)}
    </section>:<section className="panel storage-block">
      <h2><HardDrive size={21}/>Collection usage</h2>
      {active.isPending?<Loader/>:active.error?<Fault error={active.error} retry={active.refetch}/>:active.data?.status!=='online'?
        <p>{active.data?.status==='unconfigured'?'Configure MONGODB_URI2 to measure lab storage.':'Check the database connection and statistics permissions, then refresh.'}</p>:
        <>
          <p>Data is the document size before compression. Allocated space includes reusable space and may stay the same after cleanup. Indexes are shown separately.</p>
          <div className="storage-controls">
            <input type="search" aria-label="Search collections" placeholder="Search collections" value={search} onChange={e=>find(e.target.value)}/>
            <select aria-label="Sort collections" value={order} onChange={e=>sort(e.target.value)}>
              <option value="disk">Largest on disk</option><option value="data">Largest data size</option><option value="records">Most records</option>
            </select>
          </div>
          <div className="storage-scroll"><table>
            <thead><tr>{['Collection','Records','Data','Allocated','Indexes','Total on disk','Auto-delete'].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{filtered.map(row=>{
              const actions=rules.filter(r=>r.collections.includes(row.name)&&(tab===1)===(r.key==='backup'));
              return <tr key={row.name}>
                <td><strong>{label(row.name)}</strong><small>{row.name}</small></td>
                <td>{row.count?.toLocaleString('en-IN')??'Unavailable'}</td><td>{bytes(row.data)}</td>
                <td>{bytes(row.allocated)}</td><td>{bytes(row.indexes)}</td>
                <td>{row.allocated==null||row.indexes==null?'Unavailable':<><strong>{bytes(disk(row))}</strong><div className="storage-meter"><div style={{width:100*disk(row)/largest+'%'}}/></div></>}</td>
                <td>{actions.length?actions.map(rule=><button key={rule.key} className="storage-edit" onClick={()=>edit(rule)}>
                  <Pencil size={13}/>{rule.name} &middot; {period(rule.days)}</button>):row.note??(policy.data?'No scheduled cleanup':'Schedule unavailable')}</td>
              </tr>;
            })}</tbody>
          </table></div>
          {!filtered.length&&<p>No matching collections.</p>}
          <small>Measured {new Date(active.data.checkedAt!).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST. Bars compare each collection with the largest one.</small>
        </>}
    </section>}
    <p><ShieldCheck size={16}/> Payments, certificates and active accounts cannot be deleted from this dashboard.</p>
    {editing&&<Editor rule={editing} close={()=>edit(undefined)}/>}
  </div>;
}
