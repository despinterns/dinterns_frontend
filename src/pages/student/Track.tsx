import {Reissue} from './Reissue';
import {LinkedInPost} from '../../components/LinkedInPost';
import {celebrate} from '../../components/motion';
import {useRef,useEffect,useState,type ReactNode} from 'react';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import {flushSync} from 'react-dom';
import {useQueryClient} from '@tanstack/react-query';
import {BadgeCheck,Check,Clock3,Download,Eye,LockKeyhole,Copy} from 'lucide-react';
import {internshipDocumentNames,openPdf,request,siteUrl,useAction,useData} from '../../api/client';
import {Badge,Button,Fault,Field,formData,Loader,Modal,PageHeading,Status,toast,value} from '../../components/ui';
import {day,durationLabel,rupees,type Row,type SiteSettings} from '../../types';
import {rules} from '../public/Resources';
import {openCheckout,type CheckoutOrder} from '../../api/checkout';
import {PayuConfirmation,usePayuConfirmation} from '../../components/PayuConfirmation';
import {CertificateCheckout} from '../../components/CertificateCheckout';
import {ReviewDialog} from '../../components/ReviewDialog';
import {officialTelegramUrl,TelegramLink} from '../../components/TelegramLink';

function Step({title,state,children}:{title:string;state:'done'|'current'|'locked';children?:ReactNode}){
  return <li className={'timeline-step '+state}><span className="step-symbol">{state==='done'?<Check size={17}/>:state==='current'?<Clock3 size={17}/>:<LockKeyhole size={15}/>}</span><div><h3>{title}</h3>{children}</div></li>;
}
const dayMs=86_400_000;
const submissionStages=['Rules Acceptance Pending','Internship In Progress','Revision Required','Submission Rejected'];
const dateTime=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
const certificateDate=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function countdown(milliseconds:number){
  const seconds=Math.max(0,Math.ceil(milliseconds/1000));
  const hours=Math.floor(seconds/3600);
  return Math.floor(hours/24)+'d '+String(hours%24).padStart(2,'0')+'h '+String(Math.floor(seconds/60)%60).padStart(2,'0')+'m '+String(seconds%60).padStart(2,'0')+'s';
}
function shiftCalendarMonth(value:string,offset:1|-1){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
  const date=new Date(value+'T00:00:00Z');
  const dayOfMonth=date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+offset+1,0);
  date.setUTCDate(Math.min(dayOfMonth,date.getUTCDate()));
  const year=date.getUTCFullYear();
  return year>=1&&year<=9999?date.toISOString().slice(0,10):'';
}
function CertificateDateFields({from,to,readOnly}:{from:string;to:string;readOnly:boolean}){
  const [dates,setDates]=useState(()=>({from,to:readOnly||shiftCalendarMonth(to,-1)===from?to:shiftCalendarMonth(from,1)}));
  function readable(value:string){return value?certificateDate.format(new Date(value+'T00:00:00Z')):'';}
  return <div className="form-grid">
    <Field label="From date"><input type="date" name="startDate" required readOnly={readOnly} value={dates.from}
      onChange={event=>{const from=event.currentTarget.value;setDates({from,to:shiftCalendarMonth(from,1)});}}/>
      {dates.from&&<small>{readable(dates.from)}</small>}</Field>
    <Field label="To date"><input type="date" name="endDate" required readOnly={readOnly} value={dates.to}
      onChange={event=>{const to=event.currentTarget.value;setDates({from:shiftCalendarMonth(to,-1),to});}}/>
      {dates.to&&<small>{readable(dates.to)}</small>}</Field>
  </div>;
}
export default function Track(){
  const {enrollmentId}=useParams();
  const [params]=useSearchParams();
  const returnedDateEdit=params.get('paymentReturn')==='payu'&&params.get('paymentFlow')==='date-edit';
  const base='/student/enrollments/'+enrollmentId;
  const query=useData<Row>(base,true,query=>query.state.data?.internshipStatus==='Submission Under Review'?5000:20000),settings=useData<SiteSettings>('/settings/public');
  const cache=useQueryClient();
  const action=useAction<{updated?:boolean}>([base,'/student/dashboard','/student/enrollments?','/notifications']);
  const [modal,setModal]=useState<'rules'|'submit'|'review'|'certificateEdit'|null>(null),[taskName,setTaskName]=useState(''),[submissionError,setSubmissionError]=useState('');
  const [busy,setBusy]=useState(''),[error,setError]=useState<unknown>(null),[status,setStatus]=useState('');
  const row=query.data;
  const progress=useRef<{id:string;completed:boolean}|null>(null);
  useEffect(()=>{
    if(!row)return;
    if(progress.current&&progress.current.id===row._id&&!progress.current.completed&&row.completedAt)celebrate('graduation');
    progress.current={id:row._id,completed:Boolean(row.completedAt)};
  },[row]);
  const [chosenPlan,setChosenPlan]=useState<'certificate'|'certificate-lab'>('certificate');
  const selectedPlan=row?.payment?row.payment.plan??'certificate':chosenPlan;
  const [now,setNow]=useState(Date.now);
  const serverTime=row?.serverTime;
  const hasClock=Boolean(row?.deadlineAt&&(submissionStages.includes(row.internshipStatus)||row.internshipStatus==='Expired'));
  useEffect(()=>{
    if(!hasClock||!serverTime)return;
    const server=Date.parse(serverTime),started=performance.now();
    const tick=()=>setNow(server+performance.now()-started);
    tick();
    const timer=window.setInterval(tick,1000);
    return ()=>window.clearInterval(timer);
  },[hasClock,serverTime]);
  const datePayment=useData<Row|null>('/payments/date-edit/'+enrollmentId,(modal==='certificateEdit'||returnedDateEdit)&&row?.certificate?.status==='issued',
    query=>['paid','refunded','failed','needs_review'].includes(query.state.data?.status??'')?false:5000);
  const pendingDateEdit=datePayment.data&&!['paid','refunded'].includes(datePayment.data.status)?datePayment.data:null;
  const [certificateEditError,setCertificateEditError]=useState<unknown>(null);
  const [dateEditing,setDateEditing]=useState(false);
  function refresh(){
    void cache.invalidateQueries({predicate:({queryKey})=>String(queryKey[0]).startsWith('/student')||queryKey[0]==='/payments/date-edit/'+enrollmentId});
  }
  const payuConfirmation=usePayuConfirmation(refresh);
  function saved(){
    toast(modal==='rules'?'Guidelines accepted.':modal==='submit'?'Projects submitted for review.':'Review submitted.');
    setModal(null);refresh();
  }
  function show(kind:'rules'|'submit'|'review'){action.reset();setSubmissionError('');setModal(kind);setTaskName(row?.submissionDraft?.certificateName||row?.history?.[0]?.certificateName||row?.applicationDetails.fullName||'');}
  async function perform(name:string,operation:()=>Promise<void>){
    setBusy(name);setError(null);setStatus('');
    try{await operation();}catch(failure){setError(failure);}finally{setBusy('');refresh();}
  }
  function document(type:keyof typeof internshipDocumentNames,preview=false){
    return perform(type+(preview?'preview':''),()=>openPdf(base+'/'+type,internshipDocumentNames[type],preview));
  }
  function pay(promoCode?:string){
    if(!row)return;
    void perform('payment',async()=>{
      const order=await request<CheckoutOrder&{_id:string;status:string}>('/payments/create-order','POST',{enrollmentId:row._id,promoCode,plan:selectedPlan});
      if(order.status==='paid'){
        setStatus('Payment confirmed. Your certificate is ready to download.');
        return;
      }
      if(order.status==='pending'&&row.payment?.status==='pending')setStatus('Checking existing payment order.');
      await checkout(order,false);
    });
  }
  async function checkout(order:CheckoutOrder&{_id:string},dateEdit:boolean){
    const path=dateEdit?'/payments/date-edit':'/payments';
    const description=dateEdit?'Certificate date correction':'Internship certificate';
    const successText=dateEdit?'Your certificate dates were updated. Your new certificate is ready to download.':'Your certificate is ready to download.';
    function paymentResult(result:Row){
      if(dateEdit)dateEditStatus(result);
      else if(result.status==='paid')setStatus('Payment verified. '+successText);
      else if(result.status==='failed')setStatus('Payment failed. You can retry in checkout.');
      else setStatus('Payment is pending verification.');
    }
    await openCheckout(order,description,{
      verify:async payment=>paymentResult(await request<Row>(path+'/verify','POST',{paymentId:order._id,...payment})),
      reconcilePayu:exit=>payuConfirmation.confirm({
        path:path+'/'+order._id+'/reconcile',amount:order.amountInPaise,
        label:description,successText,
      },exit),
      dismiss:()=>setStatus('Checkout closed. Check the payment status if you completed payment in the gateway.'),
      fail:()=>setStatus('Payment failed. You can retry in checkout or check the existing order.'),
    });
  }
  function dateEditStatus(result:Row){
    if(result.status==='paid')setStatus('Dates updated. Your new certificate is ready to download.');
    else if(result.status==='needs_review')setStatus('Payment received. Contact support to resolve the certificate update.');
    else setStatus('Date edit payment status: '+result.status+'.');
  }
  async function payForDateEdit(startDate:string,endDate:string){
    setCertificateEditError(null);setDateEditing(true);
    try{
      const order=await request<CheckoutOrder&{_id:string;status:string}>('/payments/date-edit/order','POST',{enrollmentId,startDate,endDate});
      flushSync(()=>setModal(null));
      if(['paid','needs_review'].includes(order.status))dateEditStatus(order);
      else await perform('datePayment',()=>checkout(order,true));
    }catch(failure){setCertificateEditError(failure);}
    finally{setDateEditing(false);refresh();}
  }
  if(query.isPending)return <Loader/>;
  if(query.error)return <div className="form-stack"><Fault error={query.error} retry={query.refetch}/><Link to="/student/internships">Back to Joined Internships</Link></div>;
  if(!row)return null;
  const approved=Boolean(row.approvedAt),offered=Boolean(row.offerLetterAccessedAt),tasks=Boolean(row.taskDocumentAccessedAt);
  const submission:Row|undefined=row.history?.[0];
  const paid=row.certificatePaymentStatus==='paid',cert=row.certificate?.status==='issued';
  const returnedPayment=returnedDateEdit?datePayment.data:row.payment;
  const returnedStatus=returnedPayment?._id===params.get('paymentId')?returnedPayment?.status:undefined;
  const deadline=Date.parse(row.deadlineAt);
  const expired=row.internshipStatus==='Expired'||(hasClock&&deadline<=now);
  const reapplyUntil=row.reapplyUntil?Date.parse(row.reapplyUntil):deadline+3*dayMs;
  const canSubmit=!expired&&['Internship In Progress','Revision Required'].includes(row.internshipStatus);
  const refunded=row.certificatePaymentStatus==='refunded';
  const canPay=row.internshipStatus==='Certificate Unlock Pending'&&!refunded;
  const draft=row.submissionDraft;
  const lorAvailable=cert&&Boolean(row.reviewSubmitted||row.reviewAssistance);
  const paymentStatusButton=row.payment?._id&&!paid&&!refunded&&<Button variant="secondary" disabled={Boolean(busy)} busy={busy==='check'} onClick={()=>perform('check',async()=>{
    const result=await request<Row>('/payments/'+row.payment._id+'/reconcile');
    setStatus(result.status==='paid'?'Payment verified. Check your internship tracker for the next step.':'Payment status: '+result.status+'.');
  })}>Check Payment Status</Button>;
  const checkoutControls=<>
    {settings.isPending&&<Loader text="Checking payment availability…"/>}{settings.error&&<Fault error={settings.error} retry={settings.refetch}/>}
    {settings.data&&<>
      {!row.payment&&settings.data.internshipBundleFee&&<fieldset className="certificate-plans" disabled={Boolean(busy)}>
        <legend>Choose your certificate plan</legend>
        <label className="checkbox"><input type="radio" name="certificatePlan" checked={selectedPlan==='certificate'} onChange={()=>setChosenPlan('certificate')}/>
          <span><strong>{rupees(settings.data.fee)} · Internship certificate</strong><br/><small>Eligible promo codes apply.</small></span></label>
        <label className="checkbox"><input type="radio" name="certificatePlan" checked={selectedPlan==='certificate-lab'} onChange={()=>setChosenPlan('certificate-lab')}/>
          <span><strong>{rupees(settings.data.internshipBundleFee)} · Internship certificate + one Virtual Lab</strong><br/>
            <small>Includes a personal code for one free Senior Developer unlock in any Virtual Lab.</small></span></label>
      </fieldset>}
      {row.payment&&<p>{selectedPlan==='certificate-lab'?'Selected plan: Internship certificate + one Virtual Lab':'Selected plan: Internship certificate'}</p>}
      <CertificateCheckout key={row._id+':'+selectedPlan} product="internship" referenceId={row._id}
        amount={row.payment?.amountInPaise??(selectedPlan==='certificate-lab'?settings.data.internshipBundleFee??12900:settings.data.fee)}
        canPay={settings.data.paymentsConfigured} canApplyPromo={selectedPlan==='certificate'&&Boolean(settings.data.promoCodesEnabled)}
        disabled={Boolean(busy)||action.isPending} busy={busy==='payment'} onUnlock={pay}/>
    </>}
    {paymentStatusButton}
  </>;
  const idLink=new URL('/verify-certificate',siteUrl);idLink.searchParams.set('id',row.studentInternshipId);
  return <div className="track-page">
    <Link to="/student/internships">Joined Internships</Link>
    <PageHeading title={row.domainName}>{row.studentInternshipId} · {durationLabel(row)}</PageHeading>
    {hasClock&&<section className="panel internship-deadline" aria-label="Internship deadline">
      <h2><Clock3 size={19}/>{expired?'Internship expired':'Time left to submit tasks'}</h2>
      {expired?(now<reapplyUntil?<>
        <strong className="deadline-countdown" role="timer">{countdown(reapplyUntil-now)}</strong>
        <p>Reapply by {dateTime.format(reapplyUntil)} IST to keep your progress and get another month. After that, your internship and saved work are removed.</p>
        <div className="actions">
          <Button busy={busy==='reapply'} disabled={Boolean(busy)} onClick={()=>perform('reapply',async()=>{
            await request(base+'/reapply','POST',{});setModal(null);setStatus('Internship resumed. You have another month to submit.');
          })}>Reapply</Button>
          {paymentStatusButton}
        </div>
      </>:<p>The three-day reapplication window has closed.</p>):<>
        <strong className="deadline-countdown" role="timer">{countdown(deadline-now)}</strong>
        <p>Deadline {dateTime.format(deadline)} IST. Submit your projects before the deadline. Once your tasks are in admin review, you can wait for the decision.</p>
        <p>If you miss the deadline, you have three days to reapply and keep your progress.</p>
      </>}
    </section>}
    <div className="track-summary panel"><Badge>{expired?'Expired':row.internshipStatus}</Badge>{approved&&<span>Joining date {day(row.startDate)}</span>}{approved&&row.endDate&&<span>Internship document end date {day(row.endDate)}</span>}</div>
    {error!=null&&<Fault error={error}/>}
    {status&&<Status>{status}</Status>}
    {!status&&params.get('paymentReturn')==='payu'&&(
      returnedStatus==='paid'?<Status>{returnedDateEdit?'Payment verified. Your updated certificate is ready.':cert?'Payment verified. Your certificate is ready to download.':'Payment verified. See your internship status below.'}</Status>:
      returnedStatus==='failed'?<div className="fault" role="status">Payment failed. You can retry in checkout.</div>:
      <div className="info" role="status">{returnedStatus==='needs_review'?'Payment verified. Contact support to complete the certificate update.':'Check the latest payment or certificate status below.'}</div>
    )}
    <PayuConfirmation confirmation={payuConfirmation}/>
    <section className="panel timeline-panel"><h2>Internship progress</h2><ol className="timeline">
      <Step title="Application Submitted" state="done"><p>{day(row.applicationDate)} · {row.studentInternshipId}</p></Step>
      <Step title={row.applicationStatus==='rejected'?'Application Rejected':'Application Review'} state={row.applicationStatus==='pending'?'current':'done'}>{row.applicationStatus==='pending'?<p>Your application is being reviewed by the DInterns team.</p>:row.applicationStatus==='rejected'?<><p>{row.decisionReason}</p>{!row.active&&<Link className="btn secondary" to={'/internships?apply='+row.domainId}>Reapply</Link>}</>:<p>Application review completed.</p>}</Step>
      <Step title="Application Approved" state={approved?'done':'locked'}>{approved&&<p>Approved on {day(row.approvedAt)}.</p>}</Step>
      <Step title="Accept Internship Rules" state={row.rulesAcceptedAt?'done':approved&&!expired?'current':'locked'}>{approved&&(row.rulesAcceptedAt?<p>Accepted {day(row.rulesAcceptedAt)} · Version {row.rulesVersion}</p>:!expired&&<Button onClick={()=>show('rules')}>Accept Internship Rules</Button>)}</Step>
      <Step title="Download Offer Letter" state={offered?'done':row.rulesAcceptedAt&&!expired?'current':'locked'}>{row.rulesAcceptedAt&&!expired&&<>
        {!row.offerLetterUnlocked&&<p>Click Join Telegram to unlock your offer letter.</p>}
        <TelegramLink url={officialTelegramUrl} label="Join Telegram" path="/student/telegram-click" unlocked={Boolean(row.offerLetterUnlocked)} refresh="/student/enrollments"/>
        {row.offerLetterUnlocked&&<div className="actions"><Button variant="secondary" disabled={Boolean(busy)} busy={busy==='offer-letter'} onClick={()=>document('offer-letter')}><Download size={17}/>Download Offer Letter</Button><Button variant="ghost" disabled={Boolean(busy)} busy={busy==='offer-letterpreview'} onClick={()=>document('offer-letter',true)}><Eye size={17}/>View PDF</Button><LinkedInPost kind="offer" name={row.domainName}/>{offered&&<Reissue name={row.domainName} title="Offer letter" download={base+'/offer-letter'} path={base+'/offer-letter/reissue'}/>}</div>}
      </>}</Step>
      <Step title="Download Internship Tasks" state={tasks?'done':offered&&!expired?'current':'locked'}>{offered&&!expired&&<><p>{row.totalTasks} available · {row.minimumRequiredTasks} required · Document version {row.taskVersion}</p><Button variant="secondary" disabled={Boolean(busy)} busy={busy==='tasks'} onClick={()=>document('tasks')}><Download size={17}/>Download Internship Tasks</Button></>}</Step>
      <Step title="Submit Completed Tasks" state={submission&&!canSubmit?'done':tasks&&canSubmit?'current':'locked'}>
        {tasks&&canSubmit&&<>
          <p>{draft?'Your saved links are ready to submit for free.':'Submit your project links for free and wait for the admin review.'}</p>
          <Button disabled={Boolean(busy)} onClick={()=>show('submit')}>{draft?'Review Saved Tasks':submission?'Resubmit Tasks':'Submit Tasks'}</Button>
        </>}
        {!expired&&!canPay&&paymentStatusButton}
      </Step>
      <Step title="Task Submission Review" state={submission?(submission.status==='pending'?'current':'done'):'locked'}>
        {submission&&<><Badge>{submission.status}</Badge><p>{submission.status==='pending'?'Your internship projects are being evaluated by the DInterns team.':submission.feedback}</p>
          <details><summary>Submission history</summary><ul>{row.history.map((item:Row)=><li key={item._id}>Version {item.submissionVersion} · {day(item.submittedAt)} · {item.status}{item.feedback?' · '+item.feedback:''}</li>)}</ul></details></>}
      </Step>
      <Step title="Certificate Unlock" state={paid?'done':canPay?'current':'locked'}>
        {canPay&&<><p>Your tasks were approved. Choose a plan to unlock and download your certificate.</p>{checkoutControls}</>}
        {paid&&typeof row.payment?.amountInPaise==='number'&&<p>Verified payment {rupees(row.payment.amountInPaise)}</p>}
        {paid&&row.labPromo&&<div className="info">
          <strong>Virtual Lab promo · {row.labPromo.used?'Redeemed':Date.parse(row.labPromo.expiresAt)<=Date.now()?'Expired':row.labPromo.code}</strong>
          {!row.labPromo.used&&Date.parse(row.labPromo.expiresAt)>Date.now()&&<><p>Use this code on your account for one free Senior Developer unlock. Expires {day(row.labPromo.expiresAt)}.</p>
            <div className="actions"><Button variant="ghost" onClick={()=>perform('copy',async()=>{await navigator.clipboard.writeText(row.labPromo.code);setStatus('Virtual Lab promo copied.');})}>Copy Promo Code</Button>
              <Link className="btn secondary" to="/virtual-labs">Browse Virtual Labs</Link></div></>}
        </div>}
        {paid&&row.payment?.labPromoCode&&!row.labPromo&&<p>Your Virtual Lab promo has expired.</p>}
        {refunded&&<p>Your certificate payment was refunded. Contact support for help.</p>}
      </Step>
      <Step title="Completion Certificate" state={cert?'done':row.certificate?.status==='revoked'?'current':'locked'}>
        {cert&&<div className="actions"><Button disabled={Boolean(busy)} busy={busy==='certificate'} onClick={()=>document('certificate')}><Download size={17}/>Download Certificate</Button><Button variant="secondary" disabled={Boolean(busy)} busy={busy==='certificatepreview'} onClick={()=>document('certificate',true)}><Eye size={17}/>View Certificate</Button><Reissue name={row.certificate.domainName||row.domainName} title="Internship certificate" download={base+'/certificate'} path={base+'/certificate/reissue'}/><LinkedInPost kind="internship" name={row.certificate.domainName||row.domainName} id={row.certificate.certificateId||row.studentInternshipId}/>
          <Button variant="secondary" disabled={Boolean(busy)} onClick={()=>{action.reset();setCertificateEditError(null);setModal('certificateEdit');}}>Edit Certificate</Button>
          <Button variant="ghost" onClick={()=>perform('copy',async()=>{await navigator.clipboard.writeText(row.studentInternshipId);setStatus('Verification ID copied.');})}><Copy size={16}/>Copy Verification ID</Button>
          <Button variant="ghost" onClick={()=>perform('copy',async()=>{await navigator.clipboard.writeText(idLink.toString());setStatus('Verification link copied.');})}>Copy Verification Link</Button></div>}
        {row.certificate?.status==='revoked'&&<p>Your certificate has been revoked. Contact support for assistance.</p>}
      </Step>
      <Step title="Site Review" state={row.siteReviewSubmitted||row.reviewSubmitted||row.reviewAssistance?'done':row.internshipStatus==='Review Pending'&&paid?'current':'locked'}>
        {row.siteReviewSubmitted?<p>Your DInterns site review is saved.</p>:row.internshipStatus==='Review Pending'&&paid&&
          <Button onClick={()=>show('review')}>Write Site Review</Button>}
      </Step>
      <Step title="Program Review" state={row.reviewSubmitted||row.reviewAssistance?'done':row.internshipStatus==='Review Pending'&&paid&&row.siteReviewSubmitted?'current':'locked'}>
        {row.internshipStatus==='Review Pending'&&paid&&<div className="actions">
          {row.siteReviewSubmitted&&<Button onClick={()=>show('review')}>Review {row.domainName}</Button>}
          <Link className="btn secondary" to={'/student/support?new=1&enrollment='+row._id}>Get Review Assistance</Link>
        </div>}
        {row.reviewSubmitted&&<p>Internship review saved.</p>}{row.reviewAssistance&&<p>Support-assisted document access approved.</p>}
      </Step>
      <Step title="Letter of Recommendation" state={row.completedAt?'done':lorAvailable?'current':'locked'}>
        {lorAvailable&&<div className="actions">
          <Button variant="secondary" disabled={Boolean(busy)} busy={busy==='recommendation-letter'} onClick={()=>document('recommendation-letter')}><Download size={17}/>Download Letter of Recommendation</Button>
          <Button variant="ghost" disabled={Boolean(busy)} busy={busy==='recommendation-letterpreview'} onClick={()=>document('recommendation-letter',true)}><Eye size={17}/>View Letter</Button>
          <Reissue name={row.domainName} title="Letter of recommendation" download={base+'/recommendation-letter'} path={base+'/recommendation-letter/reissue'}/>
        </div>}
      </Step>
      <Step title="Internship Completed" state={row.completedAt?'done':'locked'}>{row.completedAt&&<p>Congratulations! You have successfully completed your DInterns internship.</p>}</Step>
    </ol></section>
    {modal==='rules'&&!expired&&<Modal title="DInterns Internship Guidelines" close={()=>setModal(null)}><ol className="rules">{rules.map(rule=><li key={rule}>{rule}</li>)}</ol><p>Keep private contact details and sensitive information out of your posts. <Link to={'/student/support?new=1&enrollment='+row._id}>Ask support for an alternative</Link>.</p>
      {settings.isPending&&<Loader text="Loading guidelines version…"/>}{settings.error&&<Fault error={settings.error} retry={settings.refetch}/>}
      <form className="form-stack" onSubmit={event=>{formData(event);action.mutate({path:base+'/accept-rules',body:{accepted:true,version:settings.data?.rulesVersion}},{onSuccess:saved});}}><label className="checkbox"><input type="checkbox" required/>I have read, understood and agree to all the internship guidelines.</label>{action.error&&<Fault error={action.error}/>}<Button type="submit" disabled={!settings.data} busy={action.isPending}>Submit &amp; Accept</Button></form></Modal>}
    {modal==='submit'&&canSubmit&&<Modal title="Submit Your Internship Projects" close={()=>setModal(null)}><form className="form-stack" onSubmit={event=>{
      const form=formData(event),linkedin=value(form,'linkedin').trim();
      const taskLinks=Array.from({length:row.totalTasks},(_,index)=>value(form,'task'+index).trim()).filter(Boolean);
      if(taskLinks.length<row.minimumRequiredTasks){
        setSubmissionError('Enter at least '+row.minimumRequiredTasks+' distinct project links.');
        return;
      }
      function validWebLink(value:string){
        try{
          const url=new URL(value);
          return /^https?:\/\//i.test(value)&&url.hostname&&!url.username&&!url.password;
        }catch{return false;}
      }
      const invalidTask=taskLinks.findIndex(link=>!validWebLink(link));
      if(invalidTask>=0){
        setSubmissionError('Task link '+(invalidTask+1)+' must be a valid HTTP or HTTPS link.');
        return;
      }
      if(linkedin&&!validWebLink(linkedin)){
        setSubmissionError('The offer-letter link must be a valid HTTP or HTTPS link.');
        return;
      }
      setSubmissionError('');
      action.mutate({path:base+'/submissions',body:{certificateName:taskName,taskLinks,linkedinPostLink:linkedin||undefined,confirmed:true}},{
        onSuccess:saved,
      });
    }}><div className="form-grid"><Field label="Student Internship ID"><input readOnly value={row.studentInternshipId}/></Field><Field label="Internship Domain"><input readOnly value={row.domainName}/></Field></div>
      <Field label="Name on Certificate"><input required minLength={2} maxLength={100} value={taskName} onChange={event=>setTaskName(event.target.value)}/></Field>
      <div className="info"><BadgeCheck size={19}/>Certificate name preview: <strong>{taskName}</strong></div><p>Submit at least {row.minimumRequiredTasks} distinct project links. GitHub Pages, repositories, and other web links are accepted.</p>
      {Array.from({length:row.totalTasks},(_,index)=><Field key={index} label={'Task '+(index+1)+' Project Link'}><input name={'task'+index} type="url" placeholder="https://example.com/my-project" maxLength={2048} defaultValue={(draft??submission)?.taskLinks[index]}/></Field>)}
      {row.linkedinAlternative&&<div className="info">Approved alternative: {row.linkedinAlternative}</div>}
      <Field label="Offer Letter Link"><input name="linkedin" type="url" placeholder="https://lnkd.in/… or another web link" maxLength={2048} required={!row.linkedinAlternative} defaultValue={(draft??submission)?.linkedinPostLink}/></Field>
      <label className="checkbox"><input type="checkbox" required/>I confirm that the submitted projects are my own work and the information provided is correct.</label>
      {submissionError&&<div className="fault" role="alert">{submissionError}</div>}{action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Submit for Review</Button></form></Modal>}
    {modal==='certificateEdit'&&cert&&<Modal title="Edit Certificate" close={()=>setModal(null)}>
      {row.nameEditUsed?<p>You’ve used your free name change. <Link to={'/student/support?new=1&enrollment='+row._id}>Contact support</Link> for another correction.</p>:<form className="form-stack" onSubmit={event=>{
        const form=formData(event);
        action.mutate({path:base+'/certificate/name',method:'PATCH',body:{candidateName:value(form,'candidateName')}},{onSuccess:result=>{
          setModal(null);refresh();toast(result.updated?'Name updated. Your new certificate is ready to download.':'This name is already on your certificate.',result.updated?'success':'info');
        }});
      }}>
        <p>You can change the name on this certificate once for free.</p>
        <Field label="Certificate name"><input name="candidateName" defaultValue={row.certificate.candidateName} required minLength={2} maxLength={100}/></Field>
        {action.error&&<Fault error={action.error}/>}
        <Button type="submit" busy={action.isPending} disabled={dateEditing}>Save name for free</Button>
      </form>}
      <form className="form-stack" key={pendingDateEdit?._id??row.certificate.documentVersion} onSubmit={event=>{
        const form=formData(event);
        void payForDateEdit(pendingDateEdit?.startDate?.slice(0,10)||value(form,'startDate'),pendingDateEdit?.endDate?.slice(0,10)||value(form,'endDate'));
      }}>
        <p>Choose either date and the other will adjust automatically to keep the range one calendar month.</p>
        <CertificateDateFields from={(pendingDateEdit?.startDate??row.certificate.startDate)?.slice(0,10)??''}
          to={(pendingDateEdit?.endDate??row.certificate.endDate)?.slice(0,10)??''} readOnly={Boolean(pendingDateEdit)}/>
        {datePayment.error&&<Fault error={datePayment.error} retry={datePayment.refetch}/>}
        {certificateEditError!=null&&<Fault error={certificateEditError}/>}
        {pendingDateEdit?.status==='needs_review'?<Link to="/student/support">Contact support about your date correction</Link>:<div className="actions">
          <Button type="submit" busy={dateEditing} disabled={action.isPending||datePayment.isPending||Boolean(datePayment.error)||!settings.data?.paymentsConfigured}>{pendingDateEdit?'Resume ₹19 payment':'Pay ₹19 to update dates'}</Button>
          {pendingDateEdit?.orderId&&<Button type="button" variant="secondary" disabled={dateEditing} onClick={async()=>{
            setDateEditing(true);setCertificateEditError(null);
            try{
              const result=await request<Row>('/payments/date-edit/'+pendingDateEdit._id+'/reconcile');
              if(['paid','needs_review'].includes(result.status)){setModal(null);dateEditStatus(result);}
              else toast('Payment status: '+result.status,'info');
            }catch(failure){setCertificateEditError(failure);}
            finally{setDateEditing(false);refresh();}
          }}>Check payment status</Button>}
        </div>}
        {settings.data&&!settings.data.paymentsConfigured&&<p className="info">Certificate checkout is unavailable. Try again later.</p>}
      </form>
    </Modal>}
    {modal==='review'&&row.internshipStatus==='Review Pending'&&<ReviewDialog
      program={row.siteReviewSubmitted?row.domainName:undefined} path={row.siteReviewSubmitted?base+'/review':'/student/site-review'}
      close={()=>setModal(null)} onSaved={saved}/>}
  </div>;
}
