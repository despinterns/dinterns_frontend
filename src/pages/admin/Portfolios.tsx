import {useSearchParams,Link} from 'react-router-dom';
import {Search} from 'lucide-react';
import {useData} from '../../api/client';
import {Badge,Empty,Fault,Loader,PageHeading,Pagination,useDebounced} from '../../components/ui';
import {day,rupees,type Page} from '../../types';

const statusLabels={active:'Active',inactive:'Inactive',expired:'Expired',restricted:'Restricted'};
const tierLabels={free:'Free',internship:'Internship',paid:'No Restriction'};
type Status=keyof typeof statusLabels;
type PortfolioRecord={
  _id:string;slug:string;name?:string;owner?:{fullName?:string;email?:string};tier:keyof typeof tierLabels;status:Status;
  published:boolean;coordinator:boolean;createdAt:string;lastOwnerAt?:string;freeDeadline?:string;paidUntil?:string;internshipUntil?:string;
  payment?:{_id:string;amountInPaise:number;status:string;testMode:boolean};
};
type Results=Page<PortfolioRecord>&{counts:Record<Status|'total'|'published',number>};
const metrics=[['total','Activated'],['active','Active'],['published','Public'],['inactive','Inactive'],['expired','Expired'],['restricted','Restricted']] as const;

export default function AdminPortfolios(){
  const [params,setParams]=useSearchParams();
  const q=params.get('q')??'',status=params.get('status')??'',page=Number(params.get('page'))||1;
  const search=useDebounced(q.trim());
  const query=useData<Results>('/admin/portfolios?'+new URLSearchParams({q:search,status,page:String(page)}));
  const rows=query.data;
  function change(key:string,value:string){
    const next=new URLSearchParams(params);
    if(key!=='page')next.delete('page');
    if(value)next.set(key,value);else next.delete(key);
    setParams(next,{replace:true});
  }
  return <>
    <PageHeading title="Manage Portfolios">Review activated student portfolios, their plans, and linked PayU payments.</PageHeading>
    {rows&&<div className="stat-grid">
      {metrics.map(([key,label])=><article className="panel stat" key={key}><strong>{rows.counts[key]}</strong><span>{label}</span></article>)}
    </div>}
    <section className="panel admin-list">
      <div className="filter-bar">
        <label className="search-field"><Search size={19}/><input aria-label="Search portfolios" type="search" placeholder="Search name, email or portfolio link" value={q} maxLength={100}
          onChange={event=>change('q',event.target.value)}/></label>
        <select aria-label="Portfolio status" value={status} onChange={event=>change('status',event.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
        <Link className="btn secondary" to="/admin/payments?kind=portfolio">Portfolio Payments</Link>
      </div>
      {query.isPending&&<Loader text="Loading portfolios"/>}
      {query.error&&<Fault error={query.error} retry={query.refetch}/>}
      {rows&&!rows.items.length&&<Empty title="No portfolios found"/>}
      {!!rows?.items.length&&<>
        <div className="table-scroll" tabIndex={0} aria-label="Portfolio records"><table>
          <thead><tr><th scope="col">Student</th><th scope="col">Portfolio</th><th scope="col">Plan</th><th scope="col">Status</th>
            <th scope="col">Activated</th><th scope="col">Last visit</th><th scope="col">Plan deadline</th><th scope="col">Latest payment</th></tr></thead>
          <tbody>{rows.items.map(row=>{
            const path='/p/'+row.slug,payment=row.payment;
            const isPublic=row.published&&row.status==='active';
            const deadline=row.coordinator?undefined:row.tier==='paid'?row.paidUntil:row.tier==='internship'?row.internshipUntil:row.freeDeadline;
            return <tr key={row._id}>
              <td><strong>{row.owner?.fullName??row.name??'Student'}</strong><br/><small>{row.owner?.email}</small></td>
              <td>{isPublic?<a href={path} target="_blank" rel="noopener noreferrer">Open public portfolio</a>:<span>Private or offline</span>}
                <br/><small>{path}</small></td>
              <td>{tierLabels[row.tier]}{row.coordinator&&<><br/><small>Coordinator benefit</small></>}</td>
              <td><Badge>{statusLabels[row.status]}</Badge></td>
              <td>{day(row.createdAt)}</td><td>{row.lastOwnerAt?day(row.lastOwnerAt):'—'}</td>
              <td>{deadline?day(deadline):'—'}</td>
              <td>{payment?<Link to={'/admin/payments?kind=portfolio&record='+payment._id}>
                {rupees(payment.amountInPaise)} · {payment.status.replaceAll('_',' ')}{payment.testMode?' · Test':''}
              </Link>:'—'}</td>
            </tr>;
          })}</tbody>
        </table></div>
        <Pagination page={rows} change={value=>change('page',String(value))}/>
      </>}
    </section>
  </>;
}
