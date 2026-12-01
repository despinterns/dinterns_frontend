import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {useAction,useData} from '../../api/client';
import {Badge,Button,Empty,Fault,Field,formData,Loader,PageHeading,toast,value} from '../../components/ui';
import {rupees} from '../../types';

const path='/employee/payout';
const nowMonth=()=>new Date(Date.now()+330*60_000).toISOString().slice(0,7);
type EmployeeReport={upiId?:string;status:string;rows:{id:string;label:string;amount:number;redirected:number;paid?:{reference:string;amount:number}}[]};
export default function EmployeePayouts(){
  const [month,setMonth]=useState(nowMonth);
  const query=useData<EmployeeReport>(path+'?month='+month);
  const upi=useAction([path]),password=useAction(),cache=useQueryClient(),navigate=useNavigate();
  const row=query.data;
  return <>
    <PageHeading title="My Payouts">Track your monthly allocations and recorded transfers.</PageHeading>
    <div className="panel form-panel form-stack"><Field label="Reporting month"><input type="month" value={month} max={nowMonth()}
      onChange={event=>{if(event.target.value)setMonth(event.target.value);}}/></Field></div>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {row&&<>
      {row.rows.length?<div className="panel table-scroll"><table><thead><tr><th>Allocation</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>
        <tbody>{row.rows.map(item=><tr key={item.id}><td>{item.label}</td><td>{rupees(item.amount)}</td>
          <td><Badge>{item.paid?'Paid':item.redirected?'Redirected':row.status==='open'?'Estimated':'Outstanding'}</Badge></td>
          <td>{item.paid?.reference??'—'}</td></tr>)}</tbody></table></div>:<Empty title="No allocation for this month"/>}
      <form className="panel form-panel form-stack" key={row.upiId??'new'} onSubmit={event=>{
        const form=formData(event);
        upi.mutate({path:path+'/upi',method:'PATCH',body:{upiId:value(form,'upiId')}},{onSuccess:()=>toast('UPI ID saved.')});
      }}>
        <h2>UPI payout account</h2>
        <p>Save your UPI ID before allocations are locked for the month.</p>
        <Field label="UPI ID"><input name="upiId" defaultValue={row.upiId} required placeholder="name@bank" maxLength={100}/></Field>
        {upi.error&&<Fault error={upi.error}/>}<Button type="submit" busy={upi.isPending}>Save UPI ID</Button>
      </form>
    </>}
    <form className="panel form-panel form-stack" onSubmit={event=>{
      const form=formData(event);
      password.mutate({path:'/auth/change-password',body:{currentPassword:value(form,'currentPassword'),password:value(form,'password')}},
        {onSuccess:()=>{cache.clear();navigate('/login?next=%2Femployee',{replace:true});toast('Password changed. Sign in again.');}});
    }}>
      <h2>Change password</h2>
      <Field label="Current password"><input required name="currentPassword" type="password" autoComplete="current-password"/></Field>
      <Field label="New password"><input required name="password" type="password" minLength={12} maxLength={72} autoComplete="new-password"/></Field>
      {password.error&&<Fault error={password.error}/>}<Button type="submit" busy={password.isPending}>Change Password</Button>
    </form>
  </>;
}
