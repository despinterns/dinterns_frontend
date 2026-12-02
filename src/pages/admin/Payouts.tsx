import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import axios from 'axios';
import {api,openPdf,request,useAction,useData} from '../../api/client';
import {Badge,Button,Empty,Fault,Field,formData,Loader,Modal,PageHeading,toast,value} from '../../components/ui';
import {rupees} from '../../types';

type Allocation={id:string;label:string;kind:'founder'|'employee'|'maintenance'|'reserve';percentBps:number;userId?:string;upiId?:string};
type Settings={taxBps:number;gstBps:number;revision:number;allocations:Allocation[]};
type Person={_id:string;fullName:string;email:string;employeeUpiId?:string};
type SettingsData={settings:Settings;admins:Person[];employees:Person[]};
type Row=Allocation&{recipient?:string;amount:number;redirected:number;effectiveBps:number};
type Transfer={allocationId:string;reference:string;amount:number;recordedAt:string};
type Expense={id:string;date:string;category:string;note:string;amount:number;revision:number};
type Settlement={received:number;carryForward:number;pendingGross:number;priorShortfall:number;fundingShortfall:number;
  entries:{_id:string;settlementId:string;settledOn:string;salesMonth:string;utr:string;amount:number}[]};
type Report={month:string;revenue:{kind:string;count:number;gross:number;refunds:number;total:number;tax:number;gst:number}[];
  gross:number;refunds:number;tax:number;gst:number;net:number;coordinatorAllocation:number;distributable:number;reserve:number;rows:Row[];transfers:Transfer[];
  taxBps:number;gstBps:number;refundShortfall:number;coordinatorEarned:number;coordinatorReversed:number;coordinatorPaid:number;coordinatorShortfall:number;
  expenses?:Expense[];expenseTotal?:number;settlement?:Settlement};
type Schedule={activeMonth:string;currentMonth:string;payOn:string};
type MonthData=Schedule&{status:'open'|'locked'|'archiving'|'archived';report:Report;archivedReserve:number;canPay:boolean;canClose:boolean;archiveConfigured:boolean;
  settlementConfigured?:boolean;settlementSynced?:boolean;settlementSyncDate?:string;unmatchedSettlements?:number};
type Prepared={amount:number;upiId:string;recipient:string;qr:string};
const accessPath='/admin/payout-access';
const base='/admin/company-payouts';
const roles={founder:'Co-founder',employee:'Employee',maintenance:'Site maintenance',reserve:'Reserve',coordinator:'Coordinators'};
const percent=(bps:number)=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(bps/100)+'%';
const dateLabel=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const displayDate=(value:string)=>dateLabel.format(new Date(value+'T00:00:00Z'));

export function PayoutSetup(){
  const access=useData<{manager:boolean;signInAvailable:boolean}>(accessPath);
  const action=useAction([accessPath]);
  const cache=useQueryClient();
  const navigate=useNavigate();
  return <><PageHeading title="Sign in as Payout Manager"/>
    {access.isPending&&<Loader/>}{access.error&&<Fault error={access.error} retry={access.refetch}/>}
    {access.data?.manager&&<Link className="btn primary" to="/admin/payout-management">Open Payout Management</Link>}
    {access.data&&!access.data.manager&&(access.data.signInAvailable?<form className="panel form-panel form-stack" onSubmit={event=>{
      const form=formData(event);
      action.mutate({path:accessPath+'/sign-in',body:{password:value(form,'password')}},{onSuccess:()=>{
        cache.setQueryData([accessPath],{manager:true,signInAvailable:false});
        navigate('/admin/payout-management');
      }});
    }}><p>The first admin to sign in here becomes the payout manager.</p>
      <Field label="Current admin password"><input name="password" type="password" required maxLength={100} autoComplete="current-password"/></Field>
      {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Sign in as Payout Manager</Button></form>:
      <p>A payout manager is already assigned. The current manager can transfer access to another admin.</p>)}
  </>;
}

export function PayoutSettings(){
  const query=useData<SettingsData>(base+'/settings');
  return <><PageHeading title="Payout Settings">Set deductions, allocation percentages and payout manager access.</PageHeading>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&<SettingsForm key={query.data.settings.revision} data={query.data}/>}
  </>;
}
function SettingsForm({data}:{data:SettingsData}){
  const [draft,setDraft]=useState(data.settings),[nextManager,setNextManager]=useState('');
  const action=useAction([base]),transfer=useAction([base,accessPath]);
  const navigate=useNavigate();
  const update=(id:string,patch:Partial<Allocation>)=>setDraft(value=>({...value,allocations:value.allocations.map(row=>row.id===id?{...row,...patch}:row)}));
  return <>
    <form className="panel form-panel form-stack" onSubmit={event=>{
      event.preventDefault();
      action.mutate({path:base+'/settings',method:'PATCH',body:draft},{onSuccess:()=>toast('Payout settings saved.')});
    }}>
      <div className="form-grid">
        <Field label="Tax (%)"><input type="number" min="0" max="100" step="0.01" required value={draft.taxBps/100}
          onChange={event=>setDraft({...draft,taxBps:Math.round(Number(event.target.value)*100)})}/></Field>
        <Field label="GST (%)"><input type="number" min="0" max="100" step="0.01" required value={draft.gstBps/100}
          onChange={event=>setDraft({...draft,gstBps:Math.round(Number(event.target.value)*100)})}/></Field>
      </div>
      <p>These rates apply to estimates based on payment records. PayU settlement reports use the net amount credited by PayU.</p>
      <h2>Allocation rules</h2>
      <p>Coordinator commission comes from the coordinator ledger. Other shares use the remaining net amount. Reserve balances the allocation to 100%. Maintenance and reserve split shares that have no UPI ID.</p>
      <div className="table-scroll"><table><thead><tr><th>No.</th><th>Role or label</th><th>Type</th><th>Share (%)</th><th>Employee or UPI ID</th><th>Action</th></tr></thead><tbody>
        {draft.allocations.map((row,index)=><tr key={row.id}><td>{index+1}</td>
          <td><input aria-label={'Allocation label '+(index+1)} required minLength={2} maxLength={80} value={row.label} onChange={e=>update(row.id,{label:e.target.value})}/></td>
          <td>{row.kind==='maintenance'||row.kind==='reserve'?roles[row.kind]:<select aria-label={'Recipient type '+(index+1)} value={row.kind} onChange={e=>update(row.id,{kind:e.target.value as Allocation['kind'],userId:undefined,upiId:undefined})}>
            <option value="founder">Co-founder</option><option value="employee">Employee</option>
          </select>}</td>
          <td><input aria-label={'Share percentage '+(index+1)} type="number" required min="0" max="100" step="0.01" value={row.percentBps/100}
            onChange={e=>update(row.id,{percentBps:Math.round(Number(e.target.value)*100)})}/></td>
          <td>{row.kind==='employee'?<select aria-label={'Employee '+(index+1)} value={row.userId??''} onChange={e=>update(row.id,{userId:e.target.value||undefined})}>
            <option value="">Vacant</option>{data.employees.map(person=><option key={person._id} value={person._id}>{person.fullName}{person.employeeUpiId?'':' (UPI missing)'}</option>)}
          </select>:row.kind==='founder'?<input aria-label={'UPI ID '+(index+1)} placeholder="name@bank" value={row.upiId??''} maxLength={100}
            onChange={e=>update(row.id,{upiId:e.target.value||undefined})}/>:null}</td>
          <td>{(row.kind==='employee'||row.kind==='founder')&&<Button type="button" variant="danger" onClick={()=>setDraft({...draft,allocations:draft.allocations.filter(item=>item.id!==row.id)})}>Remove</Button>}</td>
        </tr>)}
      </tbody></table></div>
      <p>Configured shares {percent(draft.allocations.reduce((sum,row)=>sum+row.percentBps,0))}. Effective shares are shown in Payout Management.</p>
      {action.error&&<Fault error={action.error}/>}
      <div className="actions"><Button type="button" variant="secondary" disabled={draft.allocations.length>=60} onClick={()=>setDraft({...draft,allocations:[
        ...draft.allocations,{id:crypto.randomUUID(),kind:'employee',label:'',percentBps:0},
      ]})}>Add Allocation</Button><Button type="submit" busy={action.isPending}>Save Payout Settings</Button></div>
    </form>
    <form className="panel form-panel form-stack" onSubmit={event=>{
      event.preventDefault();
      if(!window.confirm('Transfer payout access to this administrator? You will lose access to payout management and settings.'))return;
      transfer.mutate({path:base+'/transfer-manager',body:{adminId:nextManager}},{onSuccess:()=>navigate('/admin')});
    }}>
      <h2>Transfer payout manager access</h2>
      <Field label="New payout manager"><select value={nextManager} required onChange={event=>setNextManager(event.target.value)}>
        <option value="">Select an admin</option>{data.admins.map(person=><option key={person._id} value={person._id}>{person.fullName} · {person.email}</option>)}
      </select></Field>
      {transfer.error&&<Fault error={transfer.error}/>}
      <Button variant="danger" type="submit" disabled={!nextManager} busy={transfer.isPending}>Transfer Access</Button>
    </form>
  </>;
}

async function downloadReport(path:string,month:string,close=false){
  try{
    const result=await api.request<Blob>({url:path,method:close?'POST':'GET',data:close?{confirmMonth:month}:undefined,responseType:'blob'});
    const url=URL.createObjectURL(result.data);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download='DInterns-Payout-'+month+(close?'.pdf':'.xlsx');anchor.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(error){
    if(axios.isAxiosError(error)&&error.response?.data instanceof Blob){
      const payload=JSON.parse(await error.response.data.text()) as {error?:{message?:string}};
      if(payload.error?.message)throw new Error(payload.error.message);
    }
    throw error;
  }
}

type HistoryItem={month:string;closedAt:string;pdfAvailable:boolean;pdfDeletePending:boolean;gross:number;distributable:number;reserve:number};
export function PayoutHistory(){
  const path=base+'/history';
  const query=useData<{archiveConfigured:boolean;items:HistoryItem[]}>(path);
  const action=useAction([path,base+'/months/']);
  const deletion=useAction([path]);
  const [busy,setBusy]=useState(''),[error,setError]=useState<unknown>(null);
  const [deleteMonth,setDeleteMonth]=useState(''),[confirmation,setConfirmation]=useState('');
  async function document(month:string,preview:boolean){
    setBusy(month);setError(null);
    try{await openPdf(path+'/'+month+'/pdf','DInterns-Payout-'+month+'.pdf',preview);}
    catch(failure){setError(failure);}finally{setBusy('');}
  }
  return <>
    <PageHeading title="Payment History">View and download PDF reports for closed payout months.</PageHeading>
    <Link className="btn secondary" to="/admin/payout-management">Payout Management</Link>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {error!=null&&<Fault error={error}/>}{action.error&&<Fault error={action.error}/>}
    {query.data&&(query.data.items.length?<div className="panel table-scroll"><table>
      <thead><tr><th>Month</th><th>Archived (IST)</th><th>Gross receipts</th><th>Distributed pool</th><th>Reserve</th><th>PDF report</th></tr></thead>
      <tbody>{query.data.items.map(item=><tr key={item.month}><td>{item.month}</td>
        <td>{new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'}).format(new Date(item.closedAt))}</td>
        <td>{rupees(item.gross)}</td><td>{rupees(item.distributable)}</td><td>{rupees(item.reserve)}</td>
        <td><div className="actions">{item.pdfAvailable?<>
          {!item.pdfDeletePending&&<>
            <Button variant="secondary" disabled={Boolean(busy)} onClick={()=>void document(item.month,true)}>View PDF</Button>
            <Button variant="secondary" disabled={Boolean(busy)} onClick={()=>void document(item.month,false)}>Download PDF</Button>
          </>}
          <Button variant="danger" disabled={Boolean(busy)||!query.data.archiveConfigured} onClick={()=>{
            deletion.reset();setConfirmation('');setDeleteMonth(item.month);
          }}>{item.pdfDeletePending?'Retry PDF Deletion':'Delete PDF'}</Button>
        </>:<Button variant="secondary" busy={action.isPending} disabled={!query.data.archiveConfigured}
          onClick={()=>action.mutate({path:path+'/'+item.month+'/pdf'},{onSuccess:()=>toast('Payout PDF archived.')})}>Archive PDF</Button>}</div></td>
      </tr>)}</tbody>
    </table></div>:<Empty title="No payout reports in Payment History"/>)}
    {deleteMonth&&<Modal title="Delete payout PDF" close={()=>{if(!deletion.isPending)setDeleteMonth('');}}>
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();
        if(confirmation!==deleteMonth)return;
        deletion.mutate({path:path+'/'+deleteMonth+'/pdf',method:'DELETE',body:{confirmMonth:confirmation}},
          {onSuccess:()=>{setDeleteMonth('');toast('Payout PDF deleted.');},onError:()=>{void query.refetch();}});
      }}>
        <p>Permanently remove the <strong>{deleteMonth}</strong> PDF from Cloudinary and Payment History. The monthly payout figures and recorded transfers stay available.</p>
        <Field label="Type the reporting month to confirm"><input required placeholder={deleteMonth} value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></Field>
        {deletion.error&&<Fault error={deletion.error}/>}
        <div className="actions">
          <Button type="submit" variant="danger" busy={deletion.isPending} disabled={confirmation!==deleteMonth}>Permanently Delete PDF</Button>
          <Button type="button" variant="secondary" disabled={deletion.isPending} onClick={()=>setDeleteMonth('')}>Cancel</Button>
        </div>
      </form>
    </Modal>}
  </>;
}

export function PayoutManagement(){
  const [selectedMonth,setSelectedMonth]=useState(''),[closing,setClosing]=useState(false),[confirm,setConfirm]=useState('');
  const [selected,setSelected]=useState<Row|null>(null),[prepared,setPrepared]=useState<Prepared|null>(null);
  const [busy,setBusy]=useState(''),[error,setError]=useState<unknown>(null);
  const [expenseDraft,setExpenseDraft]=useState<Expense|'new'|null>(null);
  const cache=useQueryClient();
  const schedule=useData<Schedule>(base+'/schedule',true,30000);
  const month=selectedMonth||schedule.data?.activeMonth||'';
  const path=base+'/months/'+month,query=useData<MonthData>(path,Boolean(month),30000);
  const data=query.data,report=data?.report;
  const transfer=useAction([path,'/employee/payout']);
  const expenseAction=useAction([base+'/months/','/employee/payout']);
  const editingExpense=expenseDraft==='new'?null:expenseDraft;
  const settlement=report?.settlement;
  async function perform(key:string,work:()=>Promise<void>){
    setError(null);setBusy(key);
    try{await work();}catch(failure){setError(failure);}finally{setBusy('');}
  }
  const transfers=new Map(report?.transfers.map(item=>[item.allocationId,item]));
  return <>
    <PageHeading title="Payout Management">Review monthly revenue, deductions and allocations in Indian Standard Time.</PageHeading>
    <div className="panel form-panel form-stack">
      <div className="actions"><Field label="Reporting month"><input type="month" value={month} max={schedule.data?.currentMonth}
        disabled={!schedule.data} onChange={event=>{if(event.target.value){setSelectedMonth(event.target.value);setError(null);}}}/></Field>
        <Button variant="secondary" disabled={!data||Boolean(busy)} busy={busy==='export'} onClick={()=>perform('export',()=>downloadReport(path+'/export',month))}>Download Excel</Button>
        {data?.settlementConfigured&&data.status==='open'&&month===data.activeMonth&&
          <Button variant="secondary" disabled={Boolean(busy)} busy={busy==='sync'} onClick={()=>perform('sync',async()=>{
            await request(path+'/sync-settlements');await query.refetch();
            void cache.invalidateQueries({queryKey:['/employee/payout']});
            toast('PayU settlements synced.');
          })}>Sync from PayU</Button>}
        {data&&month===data.activeMonth&&month<data.currentMonth&&data.status!=='archived'&&<Button variant="danger" disabled={!data.canClose||!data.archiveConfigured||Boolean(busy)}
          onClick={()=>{setConfirm('');setClosing(true);}}>Archive &amp; Reset Month</Button>}
        <Link className="btn secondary" to="/admin/payout-settings">Payout Settings</Link>
        <Link className="btn secondary" to="/admin/payment-history">Payment History</Link>
      </div>
      {schedule.data&&<p>Active payout month <strong>{schedule.data.activeMonth}</strong>{schedule.data.activeMonth!==schedule.data.currentMonth&&
        <> · {schedule.data.currentMonth} receipts are tracked separately</>}</p>}
      {data&&<p>Payouts for this report open on <strong>{displayDate(data.payOn)}</strong> (IST).
        {month!==data.activeMonth&&data.status!=='archived'&&' Only the active month can be paid and archived.'}</p>}
      {data?.canPay&&!data.canClose&&<p>Record outstanding UPI transfers to enable the monthly archive.</p>}
      {data?.settlementConfigured&&data.status==='open'&&month===data.activeMonth&&!data.settlementSynced&&
        <p className="info">Sync today’s PayU settlements before preparing payouts or archiving.</p>}
      {data?.settlementConfigured===false&&data.status==='open'&&<p>Live PayU credentials are required for bank settlement sync.{!settlement&&' This report uses payment records and configured deductions.'}</p>}
      {data&&!data.archiveConfigured&&<p>Configure Cloudinary on the backend to archive payout PDFs.</p>}
    </div>
    {(schedule.isPending||(month&&query.isPending))&&<Loader/>}
    {schedule.error&&<Fault error={schedule.error} retry={schedule.refetch}/>}
    {query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {error!=null&&!closing&&!selected&&<Fault error={error}/>}
    {data&&report&&<>
      <div className="stat-grid">
        <article className="panel stat"><strong>{rupees(report.gross)}</strong><span>Gross receipts</span></article>
        <article className="panel stat"><strong>{rupees(settlement?settlement.received:report.net)}</strong><span>{settlement?'Bank settlements for this sales month':'Net after deductions'}</span></article>
        <article className="panel stat"><strong>{rupees(report.distributable)}</strong><span>Available for distribution</span></article>
        <article className="panel stat"><strong>{rupees(report.reserve)}</strong><span>Selected month reserve</span></article>
        <article className="panel stat"><strong>{rupees(data.archivedReserve)}</strong><span>Total archived reserve</span></article>
      </div>
      <section className="panel form-panel form-stack"><h2>Revenue breakdown</h2><Badge>{data.status}</Badge>
        <div className="table-scroll"><table><thead><tr><th>Source</th><th>Payments</th><th>Gross</th><th>Refunded</th><th>Net receipts</th><th>Tax</th><th>GST</th></tr></thead><tbody>
          {report.revenue.map(row=><tr key={row.kind}><td>{row.kind}</td><td>{row.count}</td><td>{rupees(row.gross)}</td><td>{rupees(row.refunds)}</td><td>{rupees(row.total)}</td><td>{rupees(row.tax)}</td><td>{rupees(row.gst)}</td></tr>)}
        </tbody></table></div>
        {!settlement&&<p>Tax ({percent(report.taxBps)}) {rupees(report.tax)} · GST ({percent(report.gstBps)}) {rupees(report.gst)}</p>}
        {report.refundShortfall>0&&<p className="info">Refunds exceeded this month’s collections by {rupees(report.refundShortfall)} after deductions.</p>}
      </section>
      {settlement&&<section className="panel form-panel form-stack"><h2>PayU bank settlements</h2>
        {data.settlementSyncDate&&<p>Last synced {displayDate(data.settlementSyncDate)} (IST).</p>}
        <p>Gross payments awaiting settlement {rupees(settlement.pendingGross)}. Carry-forward {rupees(settlement.carryForward)}.</p>
        {settlement.priorShortfall>0&&<p>Previous payout funding shortfall {rupees(settlement.priorShortfall)}.</p>}
        {settlement.fundingShortfall>0&&<p className="info">Funding shortfall {rupees(settlement.fundingShortfall)}.</p>}
        {Boolean(data.unmatchedSettlements)&&<p className="info">{data.unmatchedSettlements} PayU batches are awaiting reconciliation before they can be allocated.</p>}
        {settlement.entries.length>0?<div className="table-scroll"><table>
          <thead><tr><th>Settlement date</th><th>Bank UTR</th><th>Sales month</th><th>Net allocation</th></tr></thead>
          <tbody>{settlement.entries.map(entry=><tr key={entry._id}><td>{displayDate(entry.settledOn)}</td><td>{entry.utr}</td><td>{entry.salesMonth}</td><td>{rupees(entry.amount)}</td></tr>)}</tbody>
        </table></div>:<p>No matched bank settlements for this payout.</p>}
      </section>}
      <section className="panel form-panel form-stack"><h2>Company expenses</h2>
        <p>Net expenses {rupees(report.expenseTotal??0)}</p>
        {data.status==='open'&&<Button variant="secondary" onClick={()=>{expenseAction.reset();setExpenseDraft('new');}}>Add Expense</Button>}
        {report.expenses?.length?<div className="table-scroll"><table>
          <thead><tr><th>Date</th><th>Category</th><th>Note</th><th>Amount</th>{data.status==='open'&&<th>Action</th>}</tr></thead>
          <tbody>{report.expenses.map(expense=><tr key={expense.id}>
            <td>{displayDate(expense.date)}</td><td>{expense.category}</td><td>{expense.note}</td><td>{rupees(expense.amount)}</td>
            {data.status==='open'&&<td><Button variant="ghost" onClick={()=>{expenseAction.reset();setExpenseDraft(expense);}}>Edit</Button></td>}
          </tr>)}</tbody>
        </table></div>:<p>No expenses recorded for this month.</p>}
      </section>
      <section className="panel form-panel form-stack"><h2>Monthly distribution</h2>
        <p>Pay opens an exact-amount UPI QR code and locks that month’s allocations. Record the transfer reference after payment.</p>
        <p>Coordinator commission reserved {rupees(report.coordinatorAllocation)} · Earned {rupees(report.coordinatorEarned)} · Reversals {rupees(report.coordinatorReversed)} · Paid {rupees(report.coordinatorPaid)}. Coordinator transfers are recorded in College Coordinators.</p>
        {report.coordinatorShortfall>0&&<p className="info">Coordinator commission beyond this month’s net receipts {rupees(report.coordinatorShortfall)}.</p>}
        <div className="table-scroll"><table><thead><tr><th>No.</th><th>Role</th><th>Configured</th><th>Effective</th><th>Monthly amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {report.rows.map((row,index)=>{
            const paid=transfers.get(row.id);
            return <tr key={row.id}><td>{index+1}</td><td>{row.label}{row.recipient&&<small> · {row.recipient}</small>}</td>
              <td>{percent(row.percentBps)}</td><td>{percent(row.effectiveBps)}</td><td>{rupees(row.amount)}</td>
              <td>{paid?'Paid · '+paid.reference:row.redirected?'Redirected '+rupees(row.redirected):row.upiId&&row.amount?'Outstanding':'—'}</td>
              <td>{row.upiId&&<Button disabled={!data.canPay||Boolean(busy)||Boolean(paid)||row.amount<=0} onClick={()=>{
                setSelected(row);setPrepared(null);transfer.reset();
                void perform('prepare',async()=>{
                  setPrepared(await request<Prepared>(path+'/pay/'+row.id+'/prepare'));
                  void cache.invalidateQueries({queryKey:[path]});
                });
              }}>Pay</Button>}</td></tr>;
          })}
        </tbody><tfoot><tr><th colSpan={3}>Distribution total</th><th>{percent(report.rows.reduce((sum,row)=>sum+row.effectiveBps,0))}</th><th>{rupees(report.distributable)}</th><td colSpan={2}/></tr></tfoot></table></div>
      </section>
    </>}
    {expenseDraft&&<Modal title={editingExpense?'Edit Expense':'Add Expense'} close={()=>{if(!expenseAction.isPending)setExpenseDraft(null);}}>
      <form className="form-stack" onSubmit={event=>{
        const form=formData(event);
        const body={date:value(form,'date'),category:value(form,'category'),note:value(form,'note'),
          amount:Math.round(Number(value(form,'amount'))*100)*(value(form,'direction')==='credit'?-1:1),
          ...(editingExpense?{revision:editingExpense.revision}:{})};
        expenseAction.mutate({path:path+'/expenses'+(editingExpense?'/'+editingExpense.id:''),method:editingExpense?'PATCH':'POST',body},
          {onSuccess:()=>{setExpenseDraft(null);toast('Expense saved.');}});
      }}>
        <Field label="Expense date"><input type="date" name="date" min={month+'-01'} defaultValue={editingExpense?.date??month+'-01'} required/></Field>
        <Field label="Entry type"><select name="direction" defaultValue={editingExpense&&editingExpense.amount<0?'credit':'expense'}>
          <option value="expense">Company expense</option><option value="credit">Expense credit or correction</option>
        </select></Field>
        <Field label="Category"><input name="category" required minLength={2} maxLength={80} defaultValue={editingExpense?.category}/></Field>
        <Field label="Amount (₹)"><input type="number" name="amount" min="0.01" step="0.01" max="1000000000" required defaultValue={editingExpense?Math.abs(editingExpense.amount)/100:undefined}/></Field>
        <Field label="Note"><textarea name="note" maxLength={280} defaultValue={editingExpense?.note}/></Field>
        {expenseAction.error&&<Fault error={expenseAction.error}/>}
        <Button type="submit" busy={expenseAction.isPending}>Save Expense</Button>
      </form>
    </Modal>}
    {selected&&<Modal title="Record a UPI payout" close={()=>{if(!busy&&!transfer.isPending){setSelected(null);setError(null);}}}>
      {busy==='prepare'&&<Loader/>}{error!=null&&<Fault error={error}/>}
      {prepared&&<form className="form-stack" onSubmit={event=>{
        const form=formData(event);
        transfer.mutate({path:path+'/pay/'+selected.id,body:{amount:prepared.amount,reference:value(form,'reference')}},
          {onSuccess:()=>{setSelected(null);toast('Payout recorded.');}});
      }}>
        <p>Transfer <strong>{rupees(prepared.amount)}</strong> to {prepared.recipient} at <strong>{prepared.upiId}</strong>. Record the reference after the UPI transfer succeeds.</p>
        <img src={prepared.qr} width={230} height={230} alt="UPI payment QR code"/>
        <Field label="Transfer reference"><input name="reference" required minLength={3} maxLength={100}/></Field>
        {transfer.error&&<Fault error={transfer.error}/>}
        <Button type="submit" busy={transfer.isPending}>Record Transfer</Button>
      </form>}
    </Modal>}
    {closing&&<Modal title="Archive and reset month" close={()=>{if(!busy){setClosing(false);setError(null);}}}>
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();if(confirm!==month)return;
        void perform('close',async()=>{
          await downloadReport(path+'/close',month,true);
          await schedule.refetch();
          setClosing(false);setSelectedMonth('');
          void cache.invalidateQueries({predicate:({queryKey})=>String(queryKey[0]).startsWith(base+'/months/')});
          void cache.invalidateQueries({queryKey:[base+'/history']});
          toast('Payout PDF archived in Payment History.');
        });
      }}>
        <p>The report for <strong>{month}</strong> will upload to private Cloudinary storage and download as a PDF. After the upload succeeds, the dashboard switches to the next month. The report stays available in Payment History.</p>
        <Field label="Type the reporting month to confirm"><input required placeholder={month} value={confirm} onChange={event=>setConfirm(event.target.value)}/></Field>
        {error!=null&&<Fault error={error}/>}
        <Button type="submit" variant="danger" busy={busy==='close'} disabled={confirm!==month}>Archive &amp; Reset</Button>
      </form>
    </Modal>}
  </>;
}
