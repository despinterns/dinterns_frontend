import BulkActions from './BulkActions';
import {useState,type ReactNode} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {ChartNoAxesColumnIncreasing,Eye,Plus,Search} from 'lucide-react';
import {openPdf,useAccount,useAction,useData} from '../../api/client';
import {CommissionSettingsPanel} from '../../components/CoordinatorCommission';
import {MailManagement} from '../../components/MailManagement';
import {MessageComposer,supportCategories,TicketView,ticketStatuses} from '../../components/Inbox';
import {Badge,Button,Empty,Fault,Field,formData,Loader,Modal,PageHeading,Pagination,Status,toast,useDebounced,value} from '../../components/ui';
import {day,rupees,type Domain,type Page,type Row} from '../../types';
import {labStatusPath} from '../public/VirtualLabs';

type Column=[string,(row:Row)=>ReactNode];
const badge=(key:string)=>(row:Row)=><Badge>{row[key]??'—'}</Badge>;
const dateColumn=(key:string)=>(row:Row)=>day(row[key]);
const paymentKinds={
  internship:'Internship certificate',
  skill:'Skill exam certificate',
  'date-edit':'Certificate date correction',
  'virtual-lab':'Virtual Lab Senior access',
  portfolio:'No Restriction portfolio',
} as const;
const paymentKind=(row:Row)=>row.kind==='internship'&&row.plan==='certificate-lab'?'Internship certificate + Virtual Lab':paymentKinds[row.kind as keyof typeof paymentKinds]??'Certificate payment';
const certificateKinds={internship:'Internship',skill:'Skill exam'} as const;
const certificateKind=(row:Row)=>certificateKinds[row.kind as keyof typeof certificateKinds];
const paymentDate=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
const paymentStatus=(row:Row)=>row.status==='needs_review'?<Badge kind="review">Paid · needs review</Badge>:badge('status')(row);
const sections={
  applications:{title:'Review Internship Applications',path:'/applications',description:'Review student profiles and decide which applications advance.',status:['pending','approved','rejected'],columns:[
    ['Student',r=>r.applicationDetails.fullName],['Domain',r=>r.domainName],['Progress',r=><Badge>{r.progressLabel??r.internshipStatus}</Badge>],['Status',badge('applicationStatus')],['Applied',dateColumn('applicationDate')],['Internship ID',r=>r.studentInternshipId],['Mobile',r=>r.applicationDetails.mobileNumber],['Email',r=>r.applicationDetails.email],['College',r=>r.applicationDetails.college],['Course',r=>r.applicationDetails.course],['Year',r=>r.applicationDetails.courseYear],
  ]},
  submissions:{title:'Task Submission Applications',path:'/submissions',description:'Evaluate submitted projects, record feedback and request revisions.',status:['pending','approved','revision','rejected'],columns:[
    ['Student',r=>r.enrollment?.applicationDetails.fullName],['Certificate name',r=>r.certificateName],['Internship ID',r=>r.enrollment?.studentInternshipId],['Domain',r=>r.enrollment?.domainName],['Tasks',r=>r.taskLinks.length],['Paid',r=>r.paymentReceipt?rupees(r.paymentReceipt.amountInPaise):'—'],['Discount',r=>r.paymentReceipt?rupees(r.paymentReceipt.discountInPaise):'—'],['Submitted',dateColumn('submittedAt')],['Status',badge('status')],
  ]},
  users:{title:'Users & Management',path:'/users',description:'View account and internship histories, suspend or restore student access.',status:['active','suspended'],columns:[
    ['Name',r=>r.fullName],['Email',r=>r.email],['Mobile',r=>r.mobileNumber],['Role',r=><Badge>{r.role}</Badge>],['Registered',dateColumn('createdAt')],['Applications',r=>r.stats.applied],['Completed',r=>r.stats.completed],['Status',badge('accountStatus')],
  ]},
  domains:{title:'Manage Internship Domains',path:'/domains',description:'Configure domains and upload versioned internship tasks.',status:['active','inactive','archived'],columns:[
    ['Domain',r=>r.domainName],['Applicants',r=>(r.applicantCount??0).toLocaleString('en-IN')],['Code',r=>r.domainCode],['Category',r=>r.category],['Duration',()=> '1 month'],['Tasks',r=>r.totalTasks],['Minimum',r=>r.minimumRequiredTasks],['Version',r=>r.version],['Status',badge('status')],
  ]},
  reviews:{title:'Reviews',path:'/reviews',description:'Moderate student reviews while keeping certificate access independent.',status:['pending','approved','hidden','removed'],columns:[
    ['Review type',r=>r.kind==='program'?'Program':'Site'],
    ['Student',r=>r.displayName],['Domain',r=>r.domainName],['Rating',r=>r.rating+' / 5'],['Review',r=><span className="table-excerpt">{r.text}</span>],['Submitted',dateColumn('createdAt')],['Consent',r=>r.consent?'Yes':'No'],['Moderation',badge('moderation')],
  ]},
  support:{title:'Help & Support Requests',path:'/support/tickets',description:'Reply to students and manage request status and priority.',status:ticketStatuses,columns:[
    ['Ticket',r=>r.ticketId],['Student',r=>r.studentName],['Subject',r=>r.subject],['Category',r=>r.category],['Priority',r=>r.priority],['Created',dateColumn('createdAt')],['Status',badge('status')],
  ]},
  payments:{title:'Payments',path:'/payments',description:'Review internship, skill exam, certificate date correction and Virtual Lab payments.',status:['successful','created','pending','paid','needs_review','failed','cancelled','refunded'],columns:[
    ['Student',r=>r.candidateName],['Purpose',paymentKind],['Programme',r=>r.programName],
    ['Certificate ID',r=>['virtual-lab','portfolio'].includes(r.kind)?'—':r.certificateId??'Not issued'],['Amount',r=>rupees(r.amountInPaise)],['Mode',r=>r.testMode?'Test':'Live'],
    ['Paid on (IST)',r=>r.verifiedAt?paymentDate.format(new Date(r.verifiedAt)):'—'],['Payment status',paymentStatus],
  ]},
  certificates:{title:'Certificates',path:'/certificates',description:'View the internship and skill exam certificates students have received.',status:['issued','revoked'],columns:[
    ['Name on certificate',r=>r.candidateName],['Type',certificateKind],['Internship or exam',r=>r.programName],
    ['Certificate ID',r=>r.certificateId],['Issued',dateColumn('issueDate')],['Payment',r=>r.paymentStatus],['Mode',r=>r.testMode?'Test':'Live'],['Status',badge('status')],
  ]},
} satisfies Record<string,{title:string;path:string;description:string;status:string[];columns:Column[]}>;
export type Section=keyof typeof sections;
const iso=(date?:string)=>date?.slice(0,10)||'';
function Details({entries}:{entries:[string,ReactNode][]}){
  return <dl className="details">{entries.map(([label,val])=><div key={label}><dt>{label}</dt><dd>{val??'—'}</dd></div>)}</dl>;
}
type OverviewCard={id:string;label:string;value:number;canView:boolean};
type OverviewRecord={id:string;title:string;subtitle?:string;status?:string;date?:string;href:string;amountInPaise?:number;rating?:number};
function OverviewDetails({card,mode,month,close}:{card:OverviewCard;mode:'live'|'test';month:string;close:()=>void}){
  const query=useData<OverviewRecord[]>('/admin/dashboard/'+card.id+'?'+new URLSearchParams({paymentMode:mode,month}));
  return <Modal side title={card.label} close={close}>
    {query.isPending&&<Loader text="Loading recent records…"/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data?.length===0&&<Empty title="No matching records"/>}
    {Boolean(query.data?.length)&&<><p>Showing the {query.data!.length} most recent records.</p>
      <ul className="overview-records">{query.data!.map(row=><li className="overview-record" key={row.id}>
        <div className="actions"><strong>{row.title}</strong>{row.amountInPaise!==undefined&&<strong>{rupees(row.amountInPaise)}</strong>}{row.rating!==undefined&&<strong>{row.rating} / 5</strong>}</div>
        {row.subtitle&&<p>{row.subtitle}</p>}
        <div className="actions">{row.status&&<Badge>{row.status}</Badge>}{row.date&&<time dateTime={row.date}>{day(row.date)}</time>}</div>
        <div><Link className="btn ghost" to={row.href}>View {row.href==='/admin/reviews'?'reviews':'details'}</Link></div>
      </li>)}</ul>
    </>}
  </Modal>;
}
export function AdminOverview(){
  const [testMode,setTestMode]=useState(false);
  const [month,setMonth]=useState('all');
  const [selected,setSelected]=useState<OverviewCard|null>(null);
  const paymentMode=testMode?'test':'live';
  const istMonth=new Date(Date.now()+330*60_000).toISOString().slice(0,7);
  const q=useData<{paymentMode:'live'|'test';month:string;stats:OverviewCard[];charts:Record<string,{_id:string;label?:string;value:number}[]>}>(
    '/admin/dashboard?'+new URLSearchParams({paymentMode,month}),true,30000);
  const dashboard=q.data?.paymentMode===paymentMode&&(q.data.month??'all')===month?q.data:undefined;
  return <><PageHeading title="Admin Overview">Monitor programme activity, payments and support requests.</PageHeading>
    <div className="actions inbox-actions">
      <Field label="Payment reporting mode"><select value={paymentMode} onChange={event=>setTestMode(event.target.value==='test')}>
        <option value="live">Live payments</option><option value="test">Test payments</option>
      </select></Field>
      <Field label="Reporting period"><select value={month==='all'?'all':'month'} onChange={event=>setMonth(event.target.value==='all'?'all':istMonth)}>
        <option value="all">All months</option><option value="month">Specific month</option>
      </select></Field>
      {month!=='all'&&<Field label="Reporting month (IST)"><input type="month" min="2000-01" max={istMonth}
        value={month} onChange={event=>{const value=event.target.value;if(value&&value>='2000-01'&&value<=istMonth)setMonth(value);}}/></Field>}
    </div>
    {month!=='all'&&<p className="muted">Pending and active counts reflect the current status of records from the selected month.</p>}
    {q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {q.data&&!dashboard&&<div className="info" role="status">Payment reporting is updating. Refresh in a moment.</div>}
    {dashboard&&<><div className="stat-grid">{dashboard.stats.map(card=>{
      const revenue=card.id==='revenue';
      const label=testMode&&revenue?'Test payment value':card.label;
      const content=<><span className="icon-tile"><ChartNoAxesColumnIncreasing size={19} aria-hidden="true"/></span><strong>{revenue?rupees(Math.round(card.value*100)):Number(card.value).toLocaleString('en-IN',{maximumFractionDigits:1})}</strong><span>{label}</span></>;
      return card.canView?<button type="button" className="panel stat stat-button" key={card.label} aria-haspopup="dialog" onClick={()=>setSelected({...card,label})}>{content}</button>
        :<article className="panel stat" key={card.label}>{content}</article>;
    })}</div>
      <div className="two-grid chart-grid">{Object.entries(dashboard.charts).map(([title,items])=><section className="panel chart" key={title}><h2>{testMode?title.replace('revenue (₹)','test payments (₹)'):title}</h2>{items.length?<div className="chart-series">{items.map(item=><div className="bar-row" key={item._id}><span>{item.label??item._id}</span><div className="bar-track"><div className="bar-fill" style={{width:(100*item.value/Math.max(1,...items.map(row=>row.value)))+'%'}}/></div><strong>{item.value.toLocaleString('en-IN')}</strong></div>)}</div>:<p>No records yet.</p>}</section>)}</div>
    </>}
    {selected&&<OverviewDetails card={selected} mode={paymentMode} month={month} close={()=>setSelected(null)}/>}
  </>;
}
export function AdminList({section}:{section:Section}){
  const bulkAdmin=useAccount().data?.role==='admin';
  const config=sections[section];
  const defaultStatus=section==='payments'?'successful':'';
  const defaultSort=section==='domains'?'':'newest';
  const [params,setParams]=useSearchParams(),[page,setPage]=useState(1),[search,setSearch]=useState(''),[status,setStatus]=useState(defaultStatus),[sort,setSort]=useState(defaultSort),[from,setFrom]=useState(''),[to,setTo]=useState(''),[domain,setDomain]=useState(''),[category,setCategory]=useState('');
  const [localKind,setKind]=useState(''),[paymentMode,setPaymentMode]=useState('');
  const [progress,setProgress]=useState('');
  const q=useDebounced(search),record=params.get('record'),creating=params.get('new')==='1';
  const requestedKind=params.get('kind')??'';
  const kind=section==='payments'?(Object.hasOwn(paymentKinds,requestedKind)?requestedKind:''):localKind;
  const args=new URLSearchParams({page:String(page),q,status});
  for(const [name,val] of Object.entries({sort,from,to,domain,category,kind,paymentMode,progress}))if(val)args.set(name,val);
  const list=useData<Page&{progressOptions?:{key:string;label:string;students:number}[]}>('/admin'+config.path+'?'+args);
  const activeDomains=useData<Domain[]>('/admin/domain-options',section==='applications'||section==='submissions');
  function update(setter:(value:string)=>void,val:string){setter(val);setPage(1);}
  function changePaymentKind(value:string){
    const next=new URLSearchParams(params);
    if(value)next.set('kind',value);else next.delete('kind');
    setParams(next,{replace:true});
    setPage(1);
  }
  const close=()=>{
    const next=new URLSearchParams(params);
    next.delete('record');next.delete('new');
    setParams(next);
  };
  function showRecord(id:string){
    const next=new URLSearchParams(params);
    next.set('record',id);
    setParams(next);
  }
  return <><PageHeading title={config.title}>{config.description}</PageHeading>
    {section==='domains'&&<div className="actions inbox-actions"><Button onClick={()=>setParams({new:'1'})}><Plus size={18}/>Create Domain</Button></div>}
    <div className="panel admin-list">
      <div className="filter-bar"><label className="search-field"><Search size={19}/><input type="search" aria-label="Search records" placeholder="Search records…" value={search} onChange={event=>update(setSearch,event.target.value)}/></label>
        <select aria-label="Status" value={status} onChange={event=>update(setStatus,event.target.value)}><option value="">All statuses</option>{config.status.map(item=><option key={item} value={item}>{item==='successful'?'Successful payments':item==='needs_review'?'Paid · needs review':item}</option>)}</select>
        {section==='applications'&&<select aria-label="Internship progress" value={progress} disabled={!list.data?.progressOptions} onChange={event=>update(setProgress,event.target.value)}>
          <option value="">All progress stages</option>
          {progress&&!list.data&&<option value={progress}>Loading progress…</option>}
          {list.data?.progressOptions?.map(item=><option key={item.key} value={item.key}>{item.label} ({item.students} {item.students===1?'student':'students'})</option>)}
        </select>}
        {section==='payments'&&<>
          <select aria-label="Payment purpose" value={kind} onChange={event=>changePaymentKind(event.target.value)}><option value="">All payment purposes</option>{Object.entries(paymentKinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <select aria-label="Payment mode" value={paymentMode} onChange={event=>update(setPaymentMode,event.target.value)}><option value="">Live and test</option><option value="live">Live only</option><option value="test">Test only</option></select>
        </>}
        {section==='certificates'&&<select aria-label="Certificate type" value={kind} onChange={event=>update(setKind,event.target.value)}>
          <option value="">All certificate types</option>
          {Object.entries(certificateKinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>}
        {section==='reviews'&&<select aria-label="Review type" value={kind} onChange={event=>update(setKind,event.target.value)}>
          <option value="">All review types</option><option value="site">Site reviews</option><option value="program">Program reviews</option>
        </select>}
        {(section==='applications'||section==='submissions')&&<select aria-label="Domain" value={domain} onChange={event=>update(setDomain,event.target.value)}><option value="">All domains</option>{activeDomains.data?.map(item=><option key={item._id} value={item._id}>{item.domainName}</option>)}</select>}
        {section==='support'&&<select aria-label="Category" value={category} onChange={event=>update(setCategory,event.target.value)}><option value="">All categories</option>{supportCategories.map(item=><option key={item}>{item}</option>)}</select>}
        {['applications','payments','certificates'].includes(section)&&<div className="date-filters"><label>From <input type="date" value={from} max={to||undefined} onChange={event=>update(setFrom,event.target.value)}/></label><label>To <input type="date" value={to} min={from||undefined} onChange={event=>update(setTo,event.target.value)}/></label></div>}
        <select aria-label="Sort" value={sort} onChange={event=>update(setSort,event.target.value)}>{section==='domains'&&<option value="">Most applicants</option>}<option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        <Button variant="ghost" onClick={()=>{setSearch('');setStatus(defaultStatus);setSort(defaultSort);setFrom('');setTo('');setDomain('');setCategory('');if(section==='payments')changePaymentKind('');else setKind('');setPaymentMode('');setProgress('');setPage(1);}}>Clear Filters</Button>
      </div>
      {section==='applications'&&list.data&&<div className="actions inbox-actions">
        {list.data.progressOptions?.filter(item=>['payment-pending','tasks-due'].includes(item.key)).map(item=><Button key={item.key} variant={progress===item.key?'primary':'secondary'}
          aria-pressed={progress===item.key} onClick={()=>update(setProgress,progress===item.key?'':item.key)}>{item.label} ({item.students} {item.students===1?'student':'students'})</Button>)}
        <span>{list.data.total.toLocaleString('en-IN')} matching {list.data.total===1?'application':'applications'}</span>
      </div>}
      {list.isPending&&<Loader/>}{list.error&&<Fault error={list.error} retry={list.refetch}/>}
      {list.data?.total===0&&<Empty title="No matching records"/>}
      {bulkAdmin&&list.data&&(section==='applications'||section==='reviews')&&<BulkActions section={section} rows={list.data.items}/>}
      {Boolean(list.data?.items.length)&&<div className="table-scroll" tabIndex={0} aria-label={config.title+' table'}><table><thead><tr>{config.columns.map(([label])=><th key={label}>{label}</th>)}<th>Actions</th></tr></thead><tbody>
        {list.data!.items.map(row=><tr key={row._id}>{config.columns.map(([label,render])=><td key={label}>{render(row)??'—'}</td>)}<td><Button variant="ghost" onClick={()=>showRecord(row._id)}>View Details</Button></td></tr>)}
      </tbody></table></div>}
      {list.data&&<Pagination page={list.data} change={setPage}/>}
    </div>
    {section==='domains'&&(record||creating)&&<DomainForm key={record??'new'} id={record??undefined} close={close}/>}
    {section==='support'&&record&&<TicketView key={record} id={record} admin close={close}/>}
    {section==='reviews'&&record&&<ReviewDetail row={list.data?.items.find(item=>item._id===record)} close={close}/>}
    {!['domains','support','reviews'].includes(section)&&record&&<RecordDetail key={record} section={section as 'applications'|'submissions'|'users'|'payments'|'certificates'} id={record} close={close}/>}
  </>;
}

function DomainForm({id,close}:{id?:string;close:()=>void}){
  const path='/admin/domains'+(id?'/'+id:'');
  const q=useData<Row>(path,Boolean(id)),action=useAction(['/admin/domains','/admin/dashboard','/internships']);
  const [preview,setPreview]=useState(''),[progress,setProgress]=useState<number|null>(null),[fileError,setFileError]=useState(''),[domainAction,setDomainAction]=useState<'archive'|'delete'|null>(null);
  const [taskPreviewBusy,setTaskPreviewBusy]=useState(false),[taskPreviewError,setTaskPreviewError]=useState<unknown>(null);
  const row=q.data;
  return <Modal title={id?(row?.domainName??'Internship Domain'):'Create Domain'} close={close}>
    {id&&q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {(!id||row)&&<form className="form-stack" onSubmit={event=>{
      const data=formData(event);
      action.reset();
      const task=data.get('tasks');
      const image=data.get('image');
      if(task instanceof File&&task.size>0&&(!/\.pdf$/i.test(task.name)||task.size>10*1024*1024)){
        setFileError('Choose a .pdf task document that is 10 MB or smaller.');
        return;
      }
      if(image instanceof File&&image.size>5*1024*1024){
        setFileError('Choose a domain image that is 5 MB or smaller.');
        return;
      }
      setFileError('');
      for(const name of ['image','tasks']){const file=data.get(name);if(file instanceof File&&!file.size)data.delete(name);}
      setProgress(0);action.mutate({path,method:id?'PATCH':'POST',body:data,progress:setProgress},{onSuccess:close,onSettled:()=>setProgress(null)});
    }}>
      <div className="form-grid">
        <Field label="Domain Name"><input name="domainName" required minLength={2} maxLength={100} defaultValue={row?.domainName}/></Field>
        <Field label="Domain Code"><input name="domainCode" required pattern="[A-Z0-9]{2,8}" title="2–8 uppercase letters or numbers" defaultValue={row?.domainCode}/></Field>
        <Field label="Category"><input name="category" required minLength={2} maxLength={80} defaultValue={row?.category}/></Field>
        <Field label="Internship Duration"><input value="1 month" readOnly/></Field>
        <Field label="Total Tasks"><input name="totalTasks" type="number" min={2} max={20} required defaultValue={row?.totalTasks??4}/></Field>
        <Field label="Minimum Required Tasks"><input name="minimumRequiredTasks" type="number" min={2} max={20} required defaultValue={row?.minimumRequiredTasks??2}/></Field>
      </div><Field label="Description"><textarea name="description" minLength={10} maxLength={2500} required defaultValue={row?.description}/></Field>
      <Field label={id?'Replace Domain Image':'Domain Image'}><input name="image" type="file" accept="image/png,image/jpeg,image/webp" required={!id} onChange={e=>{
        if(preview)URL.revokeObjectURL(preview);const file=e.target.files?.[0];setPreview(file?URL.createObjectURL(file):'');
      }}/></Field>
      {(preview||row?.imageUrl)&&<img className="upload-preview" src={preview||row?.imageUrl} alt="Domain image preview"/>}
      {id&&row&&<div className="actions">
        <Button type="button" variant="secondary" disabled={action.isPending} busy={taskPreviewBusy} onClick={async()=>{
          setTaskPreviewBusy(true);setTaskPreviewError(null);
          try{await openPdf(path+'/tasks','DInterns-Tasks.pdf',true);}
          catch(error){setTaskPreviewError(error);}
          finally{setTaskPreviewBusy(false);}
        }}><Eye size={16}/>View Task PDF</Button>
      </div>}
      {taskPreviewError!=null&&<Fault error={taskPreviewError}/>}
      <Field label={id?'Replace Task PDF':'Task PDF'}><input name="tasks" type="file" accept=".pdf,application/pdf" required={!id} onChange={event=>{
        const file=event.target.files?.[0];
        if(file&&(!/\.pdf$/i.test(file.name)||file.size>10*1024*1024)){
          event.currentTarget.value='';
          setFileError('Choose a .pdf task document that is 10 MB or smaller.');
        }else setFileError('');
      }}/><small>PDF only, up to 10 MB.</small></Field>
      <Field label="Status"><select name="status" defaultValue={row?.status??'inactive'}><option value="active">Active</option><option value="inactive">Inactive</option><option value="archived">Archived</option></select></Field>
      {fileError&&<div className="fault" role="alert">{fileError}</div>}
      {progress!=null&&<div><progress max={100} value={progress} aria-label="Upload progress"/><p>{progress===100?'Processing uploaded files…':progress+'% uploaded'}</p></div>}
      {action.error&&<Fault error={action.error}/>}<div className="actions"><Button type="submit" busy={action.isPending}>{id?'Save Domain':'Create Domain'}</Button>{id&&row?.status!=='archived'&&<Button type="button" variant="danger" onClick={()=>setDomainAction('archive')}>Archive Domain</Button>}{id&&row?.status==='archived'&&<Button type="button" variant="danger" onClick={()=>setDomainAction('delete')}>Delete Unused Domain</Button>}</div>
      {domainAction&&<div className="info">{domainAction==='archive'?'Archive this domain and close it to new applicants?':'Permanently delete this domain? This is only available for domains without enrollments.'} <Button type="button" variant="danger" busy={action.isPending} onClick={()=>action.mutate({path:path+(domainAction==='delete'?'?permanent=1':''),method:'DELETE'},{onSuccess:close})}>{domainAction==='delete'?'Confirm Delete':'Confirm Archive'}</Button><Button type="button" variant="ghost" onClick={()=>setDomainAction(null)}>Cancel</Button></div>}
      {Boolean(row?.versions?.length)&&<details><summary>Configuration history</summary><ul>{row?.versions.map((version:Row)=><li key={version._id}>Version {version.version} · {day(version.createdAt)} · {version.totalTasks} tasks · {version.durationMonths===1?'1 month':version.durationWeeks+' weeks'}</li>)}</ul></details>}
    </form>}
  </Modal>;
}
function ReviewDetail({row,close}:{row?:Row;close:()=>void}){
  const action=useAction(['/admin/reviews','/reviews/public']);
  return <Modal title="Review Details" close={close}>{!row?<Empty title="Review unavailable on this page"/>:<>
    <Details entries={[[ 'Student',row.displayName],['Domain',row.domainName],['Rating',row.rating+' / 5'],['Written review',row.text],['Experience',row.experience],['Suggestions',row.suggestions||'—'],['Publication consent',row.consent?'Yes':'No'],['Status',<Badge>{row.moderation}</Badge>]]}/>
    <div className="actions">{(['approved','hidden','removed'] as const).map((moderation,index)=><Button key={moderation} variant={index===0?'primary':index===1?'secondary':'danger'} disabled={action.isPending||row.moderation===moderation||(index===0&&!row.consent)} onClick={()=>action.mutate({path:'/admin/reviews/'+row._id+'/moderation',method:'PATCH',body:{moderation}})}>{['Approve for Publication','Hide Review','Remove Review'][index]}</Button>)}</div>
    {action.error&&<Fault error={action.error}/>}
    {row.enrollment&&<Link to={'/admin/applications?record='+row.enrollment._id}>View Related Internship</Link>}
  </>}</Modal>;
}
function PerformanceField(){
  return <Field label="Certificate performance"><select name="performance" required defaultValue="">
    <option value="" disabled>Select performance</option><option value="Good">Good</option><option value="Excellent">Excellent</option>
  </select></Field>;
}
type DetailSection='applications'|'submissions'|'users'|'payments'|'certificates';
function RecordDetail({section,id,close}:{section:DetailSection;id:string;close:()=>void}){
  const account=useAccount().data;
  const isAdmin=account?.role==='admin';
  const canNotify=isAdmin||account?.employeePages?.includes('notifications');
  const path='/admin'+sections[section].path+'/'+id;
  const q=useData<Row>(path),action=useAction(['/admin'+sections[section].path,'/admin/dashboard']);
  const deletion=useAction(['/admin','/reviews/public','/student']);
  const [confirmEmail,setConfirmEmail]=useState(''),[confirmInternshipId,setConfirmInternshipId]=useState('');
  const [mode,setMode]=useState(''),[decision,setDecision]=useState(''),[error,setError]=useState<unknown>(null),[pdfBusy,setPdfBusy]=useState(false);
  const [reissueEndDate,setReissueEndDate]=useState('');
  const row=q.data;
  const internshipId=section==='applications'?row?.studentInternshipId:row?.enrollment?.studentInternshipId;
  const deletingApplication=section==='applications';
  function doAction(sub:string,body?:unknown,method='POST'){action.mutate({path:path+sub,method,body},{onSuccess:()=>setMode('')});}
  function change(value:string){action.reset();setMode(value);}
  function confirmInternshipDeletion(){
    deletion.reset();
    setConfirmInternshipId('');
    change('delete-internship');
  }
  const title={applications:'Application Details',submissions:'Submission Details',users:'Account Details',payments:'Transaction Details',certificates:'Certificate Details'}[section];
  let content:ReactNode=null;
  if(row&&section==='applications'){
    const app=row.applicationDetails;
    content=<><Details entries={[[ 'Student',app.fullName],['Internship ID',row.studentInternshipId],['Email',app.email],['Mobile number',app.mobileNumber],['Gender',app.gender],['College',app.college],['Course',app.course],['Year',app.courseYear],['Domain',row.domainName],['Application status',<Badge>{row.applicationStatus}</Badge>],['Progress',row.progressLabel??row.internshipStatus],['Start date',day(row.startDate)],['End date',day(row.endDate)],['Rejection reason',row.decisionReason]]}/>
      <div className="actions">{row.applicationStatus==='pending'&&<><Button onClick={()=>change('approve')}>Approve</Button><Button variant="danger" onClick={()=>change('reject')}>Reject</Button>{canNotify&&<Button variant="secondary" onClick={()=>change('clarification')}>Request Clarification</Button>}</>}
      {['Rules Acceptance Pending','Internship In Progress','Revision Required'].includes(row.internshipStatus)&&<Button variant="secondary" onClick={()=>change('linkedin-alternative')}>Approve LinkedIn Alternative</Button>}
      {row.internshipStatus==='Review Pending'&&<Button variant="secondary" onClick={()=>change('review-assistance')}>Support-Assisted Certificate Access</Button>}
      {canNotify&&<Button variant="secondary" onClick={()=>change('message')}>Send Notification</Button>}
      {isAdmin&&row.applicationStatus==='rejected'&&internshipId&&<Button variant="danger" disabled={deletion.isPending} onClick={confirmInternshipDeletion}>Delete Application</Button>}</div>
      {mode==='approve'&&<div className="info">The internship runs for one month from the student’s application date.<Button busy={action.isPending} onClick={()=>doAction('/approve',{})}>Confirm Approval</Button></div>}
      {['reject','linkedin-alternative','review-assistance'].includes(mode)&&<form className="form-stack" onSubmit={event=>{const form=formData(event);doAction('/'+mode,mode==='linkedin-alternative'?{instructions:value(form,'reason')}:{reason:value(form,'reason'),...(mode==='reject'?{reapply:form.has('reapply')}:{})});}}>
      <Field label={mode==='linkedin-alternative'?'Alternative submission instructions':'Reason'}><textarea name="reason" required minLength={mode==='reject'?3:5} maxLength={mode==='reject'?2000:1000}/></Field>
      {mode==='reject'&&<label className="checkbox"><input type="checkbox" name="reapply"/>Allow the student to reapply</label>}<Button type="submit" busy={action.isPending}>Confirm</Button></form>}
    </>;
  }
  if(row&&section==='submissions'){
    const enrollment=row.enrollment;
    const receipt=row.paymentReceipt;
    content=<><Details entries={[[ 'Student',enrollment?.applicationDetails.fullName],['Certificate name',row.certificateName],['Internship ID',enrollment?.studentInternshipId],['Domain',enrollment?.domainName],['Start date',day(enrollment?.startDate)],['End date',day(enrollment?.endDate)],['Status',<Badge>{row.status}</Badge>],['Feedback',row.feedback],['Certificate performance',row.performance],['Offer letter link',row.linkedinPostLink?<a href={row.linkedinPostLink} target="_blank" rel="noopener noreferrer">Open Offer Letter Link</a>:row.linkedinAlternative]]}/>
    {receipt&&<Details entries={[
      ['Original fee',rupees(receipt.originalAmountInPaise)],['Amount paid',rupees(receipt.amountInPaise)],
      ['Promo code',receipt.promoCode||'None'],['Discount',rupees(receipt.discountInPaise)],
      ['Payment mode',receipt.testMode?'Test payment':undefined],
    ]}/>}
    <form className="form-stack" onSubmit={event=>{
      const form=formData(event);doAction('/review',{decision:value(form,'decision'),performance:value(form,'performance')||undefined,feedback:value(form,'feedback'),tasks:row.taskLinks.map((_:unknown,index:number)=>value(form,'task'+index))});
    }}>
    {row.taskLinks.map((url:string,index:number)=><div className="form-grid task-evaluation" key={url}><a href={url} target="_blank" rel="noopener noreferrer">Open Task {index+1} Project</a>
      {row.status==='pending'?<Field label={'Task '+(index+1)+' evaluation'}><select name={'task'+index} required defaultValue=""><option value="" disabled>Select evaluation</option>{['Accepted','Rejected','Needs Improvement'].map(option=><option key={option}>{option}</option>)}</select></Field>:<span>{row.evaluation?.tasks[index]}</span>}</div>)}
    {row.status==='pending'&&<><Field label="Overall feedback"><textarea name="feedback" minLength={3} maxLength={2000} required/></Field><Field label="Decision"><select name="decision" required value={decision} onChange={event=>setDecision(event.target.value)}><option value="" disabled>Select a decision</option><option value="approved">Approve Submission</option><option value="rejected">Reject Submission</option><option value="revision">Request Changes</option></select></Field>{decision==='approved'&&<PerformanceField/>}<Button type="submit" busy={action.isPending}>Save Evaluation</Button></>}
    </form>
    {row.status==='approved'&&!['Good','Excellent'].includes(row.performance)&&<form className="form-stack" onSubmit={event=>{
      const form=formData(event);doAction('/performance',{performance:value(form,'performance')},'PATCH');
    }}><PerformanceField/><Button type="submit" busy={action.isPending}>Save Performance</Button></form>}
    <div className="actions">{canNotify&&<Button variant="secondary" onClick={()=>change('message')}>Send Notification</Button>}
      {isAdmin&&internshipId&&<Button variant="danger" disabled={deletion.isPending} onClick={confirmInternshipDeletion}>Delete Internship and Submissions</Button>}
    </div>
    <details><summary>Submission history</summary><ul>{row.history?.map((item:Row)=><li key={item._id}>Version {item.submissionVersion} · {day(item.createdAt)} · {item.status}{item.feedback?' · '+item.feedback:''}</li>)}</ul></details></>;
  }
  if(row&&section==='users')content=<><Details entries={[[ 'Full name',row.fullName],['Email',row.email],['Mobile',row.mobileNumber],['Role',row.role],['Registered',day(row.createdAt)],['Status',<Badge>{row.accountStatus}</Badge>]]}/>
    {isAdmin&&row.role!=='admin'&&<div className="actions"><Button variant={row.accountStatus==='active'?'danger':'primary'} onClick={()=>change('account')}>{row.accountStatus==='active'?'Suspend Account':'Restore Account'}</Button><Button variant="secondary" onClick={()=>change('message')}>Send Notification</Button>
      <Button variant="danger" disabled={deletion.isPending} onClick={()=>{deletion.reset();setConfirmEmail('');change('delete-account');}}>Delete Account</Button></div>}
    {mode==='account'&&<div className="info">Confirm switching this account to {row.accountStatus==='active'?'suspended':'active'}.<Button variant="danger" busy={action.isPending} onClick={()=>doAction('/status',{accountStatus:row.accountStatus==='active'?'suspended':'active'},'PATCH')}>Confirm</Button></div>}
    {mode==='delete-account'&&<form className="form-stack" onSubmit={event=>{
      event.preventDefault();
      deletion.mutate({path,method:'DELETE',body:{confirmEmail}},{onSuccess:close});
    }}>
      <p>This permanently deletes the account and its DInterns records, including payments, certificates and submissions.</p>
      <Field label="Type the account email to confirm"><input required type="email" autoComplete="off" value={confirmEmail} onChange={event=>setConfirmEmail(event.target.value)}/></Field>
      {deletion.error&&<Fault error={deletion.error}/>}
      <div className="actions"><Button type="submit" variant="danger" busy={deletion.isPending} disabled={confirmEmail.trim().toLowerCase()!==row.email}>Permanently Delete Account</Button>
        <Button type="button" variant="secondary" disabled={deletion.isPending} onClick={()=>change('')}>Cancel</Button></div>
    </form>}
    <details><summary>Recent internship history</summary><ul>{row.applications.map((item:Row)=><li key={item._id}><Link to={'/admin/applications?record='+item._id}>{item.domainName} · {item.studentInternshipId}</Link></li>)}</ul></details>
    <details><summary>Recent certificate history</summary><ul>{row.issued.map((item:Row)=><li key={item._id}><Link to={'/admin/certificates?record='+item._id}>{item.certificateId} · {item.status}</Link></li>)}</ul></details>
    <details><summary>Recent payment history</summary><ul>{row.transactions.map((item:Row)=><li key={item._id}><Link to={'/admin/payments?record='+item._id}>{item.studentInternshipId} · {rupees(item.amountInPaise)} · {item.status}</Link></li>)}</ul></details></>;
  if(row&&section==='payments'){
    const reference:[string,ReactNode][]=row.kind==='portfolio'?[
      ['Portfolio',row.portfolioSlug?<Link to={'/admin/portfolios?q='+encodeURIComponent(row.portfolioSlug)}>Manage portfolio</Link>:undefined],
      ['Access until',row.accessUntil?day(row.accessUntil):undefined],
    ]:row.kind==='virtual-lab'?[['Lab attempt ID',row.labAttemptId]]:[
      ['Internship ID',row.studentInternshipId],['Certificate ID',row.certificateId??'Not issued'],
      ['Certificate status',row.certificateStatus],['Certificate issued on',row.certificateIssueDate?day(row.certificateIssueDate):undefined],
    ];
    content=<><Details entries={[
    ['Student',row.candidateName],['Email',row.payerEmail],['Purpose',paymentKind(row)],[row.kind==='portfolio'?'Plan':row.kind==='virtual-lab'?'Lab domain':'Internship or exam',row.programName],
    ...reference,
    ['Amount',rupees(row.amountInPaise)],['Payment mode',row.testMode?'Test':'Live'],['Status',paymentStatus(row)],
    ['Promo code',row.promoCode],['Original fee',row.originalAmountInPaise!=null?rupees(row.originalAmountInPaise):undefined],
    ...(row.labPromoCode?[['Issued Virtual Lab promo',row.labPromoCode] as [string,ReactNode]]:[]),
    ['Discount',row.promoCode&&row.originalAmountInPaise!=null?rupees(row.originalAmountInPaise-row.amountInPaise):undefined],
    ['Order ID',row.gatewayOrderId],['Payment ID',row.gatewayPaymentId],
    ['Paid on (IST)',row.verifiedAt?paymentDate.format(new Date(row.verifiedAt)):undefined],
    ['Refunded on (IST)',row.refundedAt?paymentDate.format(new Date(row.refundedAt)):undefined],
    ['Refunded amount',row.refundAmount!=null?rupees(row.refundAmount):undefined],
    ['Previous dates',row.previousStartDate&&row.previousEndDate?day(row.previousStartDate)+' – '+day(row.previousEndDate):undefined],
    ['Requested dates',row.startDate&&row.endDate?day(row.startDate)+' – '+day(row.endDate):undefined],
  ]}/>
    {isAdmin&&row.gatewayOrderId&&row.amountInPaise>0&&<Button busy={action.isPending} onClick={()=>doAction('/reconcile')}>Reconcile Payment</Button>}
    {action.isSuccess&&<Status>Payment checked against the gateway.</Status>}</>;
  }
  if(row&&section==='certificates'){
    const skill=row.kind==='skill';
    const programmeDetails:[string,ReactNode][]=skill?[
      ['Exam completed on',day(row.completedAt)],
    ]:[
      ['Internship ID',row.studentInternshipId],['Performance',row.performance||'Not rated'],
      ['Start date',day(row.startDate)],['End date',day(row.endDate)],
      ['Version',row.documentVersion],['Revocation reason',row.revocationReason],
    ];
    content=<><Details entries={[
      ['Name on certificate',row.candidateName],['Student account',row.owner?.fullName],['Email',row.owner?.email],
      ['Certificate type',certificateKind(row)],['Certificate ID',row.certificateId],[skill?'Exam':'Internship',row.programName],
      ['Status',<Badge>{row.status}</Badge>],['Issue date',day(row.issueDate)],['Mode',row.testMode?'Test':'Live'],
      ['Payment',row.paymentId?<Link to={'/admin/payments?record='+row.paymentId}>{row.paymentStatus??'View payment'}</Link>:undefined],
      ...programmeDetails,
    ]}/>
    <div className="actions">{row.status==='issued'&&<Button variant="secondary" busy={pdfBusy} onClick={async()=>{
      setPdfBusy(true);setError(null);
      try{await openPdf(path+'/pdf',skill?'DInterns-Examination-Certificate.pdf':'DInterns-Certificate.pdf',true);}
      catch(failure){setError(failure);}
      finally{setPdfBusy(false);}
    }}><Eye size={17}/>Preview Certificate</Button>}
    {isAdmin&&!skill&&<>{row.status==='issued'&&<Button variant="danger" onClick={()=>change('revoke')}>Revoke Certificate</Button>}<Button onClick={()=>{setReissueEndDate(iso(row.endDate));change('reissue');}}>Correct &amp; Reissue</Button></>}</div>
    {mode==='revoke'&&<form className="form-stack" onSubmit={event=>{const form=formData(event);doAction('/revoke',{reason:value(form,'reason')});}}><Field label="Revocation reason"><textarea name="reason" required minLength={3} maxLength={2000}/></Field><Button type="submit" variant="danger" busy={action.isPending}>Confirm Revocation</Button></form>}
    {mode==='reissue'&&<form className="form-stack" onSubmit={event=>{
      const form=formData(event);
      doAction('/reissue',{candidateName:value(form,'candidateName'),domainName:value(form,'domainName'),startDate:value(form,'startDate'),
        endDate:value(form,'endDate'),issueDate:value(form,'issueDate'),reason:value(form,'reason'),documentVersion:row.documentVersion});
    }}>
      <div className="form-grid">
        <Field label="Candidate name"><input name="candidateName" required minLength={2} maxLength={100} defaultValue={row.candidateName}/></Field>
        <Field label="Internship domain on certificate"><input name="domainName" required minLength={2} maxLength={100} defaultValue={row.domainName}/></Field>
        <Field label="Start date"><input name="startDate" type="date" required defaultValue={iso(row.startDate)}/></Field>
        <Field label="End date"><input name="endDate" type="date" required value={reissueEndDate} onChange={event=>setReissueEndDate(event.target.value)}/></Field>
        <Field label="Issue date"><input name="issueDate" type="date" required max={reissueEndDate||undefined}
          defaultValue={iso(row.issueDate)>iso(row.endDate)?iso(row.endDate):iso(row.issueDate)} aria-describedby="certificate-issue-date-limit"/></Field>
      </div>
      <p id="certificate-issue-date-limit">The issue date must be on or before the internship end date.</p>
      {row.oneMonth&&<p>Keep the start and end dates one calendar month apart.</p>}
      <Field label="Correction reason"><textarea name="reason" required minLength={3} maxLength={2000}/></Field>
      <Button type="submit" busy={action.isPending}>Reissue Certificate</Button>
    </form>}
    {!skill&&<details><summary>Certificate history</summary><ul>{row.history?.map((item:Row)=><li key={item._id}>Version {item.documentVersion} · {item.candidateName} · {item.domainName} · {day(item.startDate)} to {day(item.endDate)} · Issued {day(item.issueDate)} · {item.status}{item.correctionReason?' · '+item.correctionReason:''}</li>)}</ul></details>}</>;
  }
  if(row&&(mode==='message'||mode==='clarification'))return <MessageComposer userId={row.userId??row._id} enrollmentId={section==='applications'?row._id:row.enrollmentId} clarification={mode==='clarification'} close={()=>setMode('')}/>;
  return <Modal title={title} close={close}>{q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}<div className="form-stack">{content}
    {mode==='delete-internship'&&internshipId&&<form className="form-stack" onSubmit={event=>{
      event.preventDefault();
      deletion.mutate({path,method:'DELETE',body:{confirmInternshipId}},{onSuccess:()=>{
        toast(deletingApplication?'Rejected application deleted.':'Internship and submissions deleted.');
        close();
      }});
    }}>
      <p>{deletingApplication?<>This permanently deletes the rejected application and its related records for <strong>{internshipId}</strong>. The student account is kept.</>:
        <>This permanently deletes the internship application, all submission versions and decisions, and any offer letter or certificate issued for <strong>{internshipId}</strong>. The student account and real payment records are kept for support and reconciliation.</>}</p>
      <Field label="Type the internship ID to confirm"><input required autoComplete="off" value={confirmInternshipId} onChange={event=>setConfirmInternshipId(event.target.value)}/></Field>
      {deletion.error&&<Fault error={deletion.error}/>}
      <div className="actions"><Button type="submit" variant="danger" busy={deletion.isPending}
        disabled={confirmInternshipId.trim().toUpperCase()!==internshipId}>{deletingApplication?'Permanently Delete Application':'Permanently Delete Internship'}</Button>
        <Button type="button" variant="secondary" disabled={deletion.isPending} onClick={()=>change('')}>Cancel</Button></div>
    </form>}
    {action.error&&<Fault error={action.error}/>}{error!=null&&<Fault error={error}/>}</div></Modal>;
}
export function AdminSettings(){
  const role=useAccount().data?.role;
  const readOnly=role==='employee';
  const query=useData<Row>('/admin/settings'),action=useAction(['/admin/settings','/settings/public','/reviews/public','/coordinator']);
  const maintenance=useAction<{enabled:boolean}>(['/admin/settings',labStatusPath]);
  const maintenanceEnabled=query.data?.virtualLabsMaintenance===true;
  const client=useQueryClient();
  function toggleLabMaintenance(){
    maintenance.mutate({path:'/admin/settings/virtual-labs-maintenance',method:'PATCH',body:{enabled:!maintenanceEnabled}},{
      onSuccess:({enabled})=>{
        client.setQueryData<Row>(['/admin/settings'],current=>({...current,virtualLabsMaintenance:enabled}));
        client.setQueryData([labStatusPath],{maintenance:enabled});
        toast(enabled?'Virtual Labs maintenance is on.':'Virtual Labs are available again.');
      },
    });
  }
  return <><PageHeading title="Settings">Manage review visibility, coordinator payouts and document settings.</PageHeading>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&<section className="panel form-panel settings-panel"><form className="form-stack" onSubmit={event=>{const data=formData(event);action.mutate({path:'/admin/settings',method:'PATCH',body:{signatory:value(data,'signatory'),siteVersion:value(data,'siteVersion'),reviewTime:value(data,'reviewTime'),showPublicReviews:data.has('showPublicReviews'),showProgramReviews:data.has('showProgramReviews'),showReviewCount:data.has('showReviewCount')}});}}>
      <Field label="Authorized Signatory Designation"><input name="signatory" readOnly={readOnly} required minLength={3} maxLength={100} defaultValue={query.data.signatory??'Internship Programme Coordinator'}/></Field>
      <Field label="DInterns version in footer"><input name="siteVersion" readOnly={readOnly} maxLength={24} placeholder="v0.1.1" defaultValue={query.data.siteVersion??''} aria-describedby="version-help"/></Field>
      <small id="version-help">Leave blank to display the default version, v0.1.1.</small>
      <Field label="Application Review Timing (optional)"><input name="reviewTime" readOnly={readOnly} maxLength={150} defaultValue={query.data.reviewTime??''}/></Field>
      <label className="checkbox"><input type="checkbox" name="showPublicReviews" disabled={readOnly} defaultChecked={query.data.showPublicReviews!==false}/>Show public site reviews</label>
      <label className="checkbox"><input type="checkbox" name="showProgramReviews" disabled={readOnly} defaultChecked={query.data.showProgramReviews!==false}/>Show public program reviews</label>
      <label className="checkbox"><input type="checkbox" name="showReviewCount" disabled={readOnly} defaultChecked={query.data.showReviewCount!==false}/>Show review counts on the homepage</label>
      {action.error&&<Fault error={action.error}/>}{action.isSuccess&&<Status>Settings saved.</Status>}{!readOnly&&<Button type="submit" busy={action.isPending}>Save Settings</Button>}</form></section>}
    {query.data&&<section className="panel form-panel settings-panel">
      <div className="form-stack">
        <h2>Virtual Labs Maintenance</h2>
        <p>Pause lab access, submissions and new Senior Developer payments while students’ saved work is retained.</p>
        <div className="actions">
          <Badge kind={maintenanceEnabled?'pending':'active'}>{maintenanceEnabled?'Maintenance on':'Maintenance off'}</Badge>
          {role==='admin'&&<Button type="button" variant="secondary" busy={maintenance.isPending} onClick={toggleLabMaintenance}>
            {maintenanceEnabled?'Turn off maintenance':'Turn on maintenance'}
          </Button>}
        </div>
        {maintenance.error&&<Fault error={maintenance.error}/>}
      </div>
    </section>}
    {role==='admin'&&<MailManagement/>}
    <CommissionSettingsPanel readOnly={readOnly}/>
  </>;
}
