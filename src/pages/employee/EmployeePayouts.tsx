import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,History,Wallet,ShieldCheck,KeyRound,IdCard} from 'lucide-react';
import {useAccount,useAction,useData} from '../../api/client';
import {Badge,Button,Fault,Field,formData,Loader,Modal,toast,value} from '../../components/ui';
import {employeeAdminPages} from '../../components/Layout';
import {day,rupees} from '../../types';
import {PasswordDialog} from '../student/PasswordDialog';
import '../student/profile.css';
import {Tasks} from './Tasks';

const path='/employee/payout';
const nowMonth=()=>new Date(Date.now()+330*60_000).toISOString().slice(0,7);
type EmployeeReport={payOn:string;upiId?:string;status:string;rows:{id:string;label:string;amount:number;redirected:number;paid?:{reference:string;amount:number}}[]};

export default function EmployeePayouts(){
  const [month,setMonth]=useState(nowMonth);
  const [dialog,setDialog]=useState<'password'|'id'>();
  const query=useData<EmployeeReport>(path+'?month='+month,true,60000);
  const upi=useAction([path]),user=useAccount().data;
  const row=query.data;
  if(!user)return <Loader/>;
  const pages=employeeAdminPages.filter(page=>user.employeePages?.includes(page.path));
  const paid=row?.rows.reduce((sum,item)=>sum+(item.paid?.amount??0),0)??0;
  const total=row?.rows.reduce((sum,item)=>sum+item.amount,0)??0;
  const id='DI-EMP-'+user._id.slice(-10).toUpperCase();
  return <div className="staff-home">
    <header className="staff-banner staff-line">
      <div><small>EMPLOYEE DASHBOARD</small><h1>Welcome, {user.fullName.split(' ')[0]}</h1>
        <span>{id} · {pages.length} assigned pages</span></div>
      <Button variant="secondary" onClick={()=>setDialog('id')}><IdCard size={18}/> Employee ID</Button>
    </header>
    <div className="staff-grid">
      <div className="staff-stack staff-main">
        <section className="panel"><Tasks/></section>
        <section className="panel staff-stack">
          <div className="staff-line"><h2><Wallet size={21}/> My payouts</h2>
            <input aria-label="Reporting month" type="month" value={month} max={nowMonth()}
              onChange={e=>{if(e.target.value&&e.target.value<=nowMonth())setMonth(e.target.value);}}/></div>
          {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
          {row&&<>
            {row.payOn&&row.status!=='archived'&&(!row.rows.length||row.rows.some(item=>!item.paid&&!item.redirected))&&<p>Scheduled payout day &middot; <strong>{day(row.payOn)}</strong> (IST)</p>}
            <div className="staff-totals">
              <div>{row.status==='open'?'Estimated share':'Allocation'}<strong>{rupees(total)}</strong></div>
              <div>Paid<strong>{rupees(paid)}</strong></div>
              <div>{row.status==='open'?'Estimated balance':'Outstanding'}<strong>{rupees(total-paid)}</strong></div>
            </div>
            {row.rows.length?row.rows.map(item=><div key={item.id} className="staff-line">
              <div><strong>{item.label}</strong><p>{item.paid?.reference|| (item.redirected?'Redirected '+rupees(item.redirected):'')}</p></div>
              <span>{rupees(item.amount)} <Badge>{item.paid?'Paid':item.redirected?'Redirected':row.status==='open'?'Estimated':'Outstanding'}</Badge></span>
            </div>):<p>No allocation for this month.</p>}
          </>}
        </section>
        <PayoutHistory/>
      </div>
      <aside className="staff-stack">
        <section className="panel staff-stack">
          <h2><ShieldCheck size={21}/> My access</h2>
          {pages.length?pages.map(page=><Link className="staff-line staff-link" to={'/admin/'+page.path} key={page.path}>{page.label}<ArrowUpRight size={17}/></Link>):<p>Your admin has not assigned any pages yet.</p>}
        </section>
        <section className="panel staff-stack">
          <h2>My profile</h2><div><strong>{user.fullName}</strong><p>{user.email}</p><p>{user.mobileNumber}</p></div>
          <Button variant="secondary" onClick={()=>setDialog('password')}><KeyRound size={16}/> Change password</Button>
        </section>
        {row&&<form className="panel form-stack" key={row.upiId??'new'} onSubmit={event=>{
          const form=formData(event);
          upi.mutate({path:path+'/upi',method:'PATCH',body:{upiId:value(form,'upiId')}},{onSuccess:()=>toast('UPI ID saved.')});
        }}>
          <h2>Payout account</h2>
          <p>Save your UPI ID before monthly allocations are locked.</p>
          <Field label="UPI ID"><input name="upiId" defaultValue={row.upiId} required placeholder="name@bank" maxLength={100}/></Field>
          {upi.error&&<Fault error={upi.error}/>}<Button type="submit" busy={upi.isPending}>Save UPI ID</Button>
        </form>}
      </aside>
    </div>
    {dialog==='password'&&<PasswordDialog email={user.email} close={()=>setDialog(undefined)}/>}
    {dialog==='id'&&<Modal title="Employee ID" close={()=>setDialog(undefined)}>
      <div className="staff-banner staff-stack"><small>DINTERNS · EMPLOYEE</small><h2>{user.fullName}</h2>
        <span>{id}</span><span>{user.email}</span>
        <span>Joined {new Date(user.createdAt).toLocaleDateString('en-IN',{dateStyle:'long'})}</span>
      </div>
    </Modal>}
  </div>;
}

type Receipt={month:string;recordedAt:string;reference:string;amount:number};
const paidDate=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'});
const payMonth=new Intl.DateTimeFormat('en-IN',{month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
function PayoutHistory(){
  const history=useData<Receipt[]>(path+'/history',true,60000);
  return <section className="panel staff-history">
    <div className="staff-line"><h2><History size={21}/> Payout history</h2><small>Latest 7 payments</small></div>
    {history.isPending&&<Loader/>}
    {history.error&&<Fault error={history.error} retry={history.refetch}/>}
    {history.data&&(history.data.length?<ul>{history.data.map(item=>
      <li key={item.reference}>
        <div><strong>{payMonth.format(new Date(item.month+'-01'))}</strong>
          <small>Paid {paidDate.format(new Date(item.recordedAt))}</small></div>
        <div><strong>{rupees(item.amount)}</strong><small>Ref. {item.reference}</small></div>
      </li>)}</ul>:<div className="staff-history-empty">
        <Wallet size={30}/><strong>No payouts recorded yet</strong>
        <p>Your payments will appear here once recorded.</p>
      </div>)}
  </section>;
}
