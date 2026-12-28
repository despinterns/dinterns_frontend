import {useState} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,CalendarCheck,CircleDollarSign,Copy,Mail,MessageCircle,Send,Share2,UsersRound} from 'lucide-react';
import {useAccount,useAction,useData} from '../api/client';
import {Badge,Button,Empty,Fault,Field,formData,Loader,Modal,PageHeading,Pagination,Status,toast,useDebounced,value} from '../components/ui';
import {day,initials,rupees,type Page,type Row} from '../types';
import {CommissionTable,PublicCommissionTable,type CommissionSettings} from '../components/CoordinatorCommission';
import {TelegramLink} from '../components/TelegramLink';
import {seoPages} from '../seo';

export function CoordinatorPolicy(){
  return <div className="container content-page prose-page">
    <PageHeading title="College Coordinator Policy">Eligibility, referrals, commission and payouts for the DInterns College Coordinator Programme.</PageHeading>
    <section className="panel policy">
      <section><h2>Appointment</h2><p>DInterns appoints up to two coordinators per college. Applicants must provide accurate details about their college, branch, year and contact information. Approval and continued appointment are at DInterns’ discretion.</p></section>
      <section><h2>Term and referral activity</h2><p>Your term lasts up to one calendar year from approval. It ends automatically if six consecutive calendar months pass without a new student signing up through your invitation link. The six months start at approval and restart with each referred signup. No purchase is required. Referrals never extend the one-year limit.</p><p>We email your verified address when the term ends. You can submit a fresh application for review.</p></section>
      <section><h2>Removal and reapplication</h2><p>If an admin removes you, your invitation link and new commissions stop immediately. You have 72 hours to reapply from your coordinator dashboard. Reapplying returns you to student status while an admin reviews your application. Approval starts a new term.</p><p>When your term ends, including for inactivity, or when the reapplication window closes without a request, your role reverts to student. We delete your coordinator profile and referral links. Your student account, payment records and details needed to settle outstanding earnings are retained.</p><p>Coordinator benefits end with the role. Your portfolio returns to your own valid plan or Free. We permanently trim About and remove extra skills, projects, contacts and profiles beyond that plan in display order. If trimmed, the portfolio is unpublished for your review.</p></section>
      <section><h2>Referral eligibility</h2><p>Share your own DInterns invitation link with students who want to register. A referral is attributed when a student registers through that link. Do not use spam, misleading claims, fake accounts or another coordinator’s link. Treat student contact details as private.</p></section>
      <section><h2>Referral commission</h2><p>Verified purchases of eligible certificates and Virtual Lab Senior access by referred students can earn commission. The rate starts at 10% when a product is configured, and applies to the eligible amount after the configured tax deduction. DInterns may increase or decrease rates for future purchases. Discounts can reduce the commission. Free, failed or cancelled purchases earn no commission. A full refund reverses the corresponding credit.</p></section>
      <section><h2>Commission rates and payout day</h2><PublicCommissionTable/></section>
      <section><h2>Payouts</h2><p>Open the coordinator Telegram channel from your dashboard and save a valid UPI ID to receive payment. DInterns records transfers after payment. A full payout reduces the outstanding balance to zero. The dashboard retains earnings and payout history.</p></section>
      <section><h2>Policy updates and removal</h2><p>DInterns may update this policy at any time and may remove a coordinator at any time, including for misuse or inaccurate information. Removal disables the referral link and future commission. Any outstanding eligible balance remains available for settlement after adjustments.</p></section>
      <Link to="/college-coordinator">College Coordinator Programme</Link>
    </section>
  </div>;
}

export function CoordinatorApplication(){
  const account=useAccount(),user=account.data;
  const query=useData<Row|null>('/coordinator-application',user?.role==='student'||user?.role==='coordinator',30000);
  const action=useAction(['/coordinator','account']);
  const [editing,setEditing]=useState(false);
  const row=query.data;
  const legacyPending=row?.status==='pending'&&row.monthlySignups==null;
  const programme=seoPages['/college-coordinator'];
  return <div className="container content-page prose-page"><PageHeading title={programme.heading}>{programme.description}</PageHeading>
    <section className="panel policy" aria-label="About the College Coordinator Programme">
      {programme.points?.map(([heading,answer])=><section key={heading}><h2>{heading}</h2><p>{answer}</p></section>)}
      <Link to="/coordinator-policy">Read the College Coordinator Policy</Link>
    </section>
    {account.isPending&&<Loader/>}
    {(user===null||account.isError)&&<Empty title="Sign in to apply"><div className="actions"><Link className="btn primary" to="/login?next=%2Fcollege-coordinator">Sign in</Link><Link className="btn secondary" to="/signup?next=%2Fcollege-coordinator">Create an account</Link></div></Empty>}
    {user?.role==='coordinator'&&row?.status!=='removed'&&<Link className="btn primary" to="/coordinator">Open Coordinator Dashboard</Link>}
    {user?.role==='admin'&&<Link className="btn primary" to="/admin/coordinators">Manage Coordinator Applications</Link>}
    {user&&(user.role==='student'||row?.status==='removed')&&<>
      {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
      {row&&!editing&&<section className="panel form-panel"><div className="actions"><h2>Your application</h2><Badge>{row.status}</Badge></div>
        <p>{row.college} · {row.branch} · {row.year}</p>
        {row.reapplyUntil&&<p>Reapply before {new Date(row.reapplyUntil).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST.</p>}
        {row.feedback&&<p>{row.feedback}</p>}
        <Button variant="secondary" onClick={()=>{action.reset();setEditing(true);}}>{row.status==='removed'?'Reapply':row.status==='rejected'?'Apply again':'Edit application'}</Button>
      </section>}
      {(row===null||editing)&&<section className="panel form-panel coordinator-application"><h2>Coordinator application</h2><form className="form-stack" onSubmit={event=>{
        const form=formData(event);
        const body={
          ...Object.fromEntries(['college','city','branch','year','motivation'].map(key=>[key,value(form,key)])),
          ...(!legacyPending&&{
            linkedinProfile:value(form,'linkedinProfile'),promotionPlan:value(form,'promotionPlan'),
            monthlySignups:Number(value(form,'monthlySignups')),weeklyHours:Number(value(form,'weeklyHours')),
            outreachSample:value(form,'outreachSample'),leadershipExperience:value(form,'leadershipExperience'),
          }),
          policyAccepted:form.has('policyAccepted'),
        };
        action.mutate({path:'/coordinator-application',body},{onSuccess:()=>{setEditing(false);toast('Coordinator application submitted.');}});
      }}>
        <fieldset><legend>Account and college details</legend>
        <div className="form-grid">
          <Field label="Full name"><input value={user.fullName} readOnly/></Field>
          <Field label="Email address"><input type="email" value={user.email} readOnly/></Field>
          <Field label="Mobile number"><input value={user.mobileNumber} readOnly/></Field>
          <Field label="College name"><input name="college" defaultValue={row?.college} required minLength={3} maxLength={150}/></Field>
          <Field label="College city"><input name="city" defaultValue={row?.city} required minLength={2} maxLength={100}/></Field>
          <Field label="Course or branch"><input name="branch" defaultValue={row?.branch} required minLength={2} maxLength={100}/></Field>
          <Field label="Academic year"><input name="year" defaultValue={row?.year} required maxLength={40} placeholder="e.g. 2nd year"/></Field>
        </div>
        {!legacyPending&&<Field label="LinkedIn profile URL"><input type="url" name="linkedinProfile" required maxLength={300} defaultValue={row?.linkedinProfile}
          placeholder="https://www.linkedin.com/in/your-name" onInput={event=>event.currentTarget.setCustomValidity('')}
          onBlur={event=>{
            const input=event.currentTarget;
            input.setCustomValidity(!input.value||/^https:\/\/(?:www\.|[a-z]{2}\.)?linkedin\.com\/in\/[a-z0-9_%-]+\/?(?:[?#].*)?$/i.test(input.value.trim())?'':'Enter your LinkedIn profile link, including https:// and /in/.');
          }}/></Field>}
        </fieldset>
        {legacyPending?<Field label="Why would you like to represent your college? (Optional)"><textarea name="motivation" defaultValue={row.motivation} maxLength={1000}/></Field>:<>
          <fieldset><legend>Motivation and experience</legend>
            <Field label="Why do you want to become a DInterns College Coordinator?">
              <textarea name="motivation" required minLength={20} maxLength={1000} rows={3} defaultValue={row?.motivation} placeholder="What would you like to help students at your college achieve?"/>
            </Field>
            <Field label="Have you led a club, event or student initiative? (Optional)">
              <textarea name="leadershipExperience" maxLength={800} rows={3} defaultValue={row?.leadershipExperience} placeholder="Describe your role, what you did and the outcome."/>
            </Field>
          </fieldset>
          <fieldset><legend>Your first month on campus</legend>
            <Field label="How would you promote DInterns at your college?">
              <textarea name="promotionPlan" required minLength={30} maxLength={1200} rows={4} defaultValue={row?.promotionPlan} placeholder="Who would you reach, which channels would you use and what would you do first?"/>
            </Field>
            <div className="form-grid">
              <Field label="Expected student signups per month"><input name="monthlySignups" type="number" inputMode="numeric" required min={0} step={1} defaultValue={row?.monthlySignups} placeholder="e.g. 25"/></Field>
              <Field label="Hours available per week"><input name="weeklyHours" type="number" inputMode="numeric" required min={1} max={168} step={1} defaultValue={row?.weeklyHours} placeholder="e.g. 5"/></Field>
            </div>
            <p>Your signup estimate helps us understand your plan. It is not a quota.</p>
            <Field label="What message would you send to classmates about DInterns?">
              <textarea name="outreachSample" required minLength={20} maxLength={600} rows={4} defaultValue={row?.outreachSample} placeholder="Write a short invitation in your own words. Explain the opportunity and how to get started."/>
            </Field>
          </fieldset>
        </>}
        <div className="checkbox">
          <input type="checkbox" name="policyAccepted" id="coordinator-policy-acceptance" aria-labelledby="coordinator-policy-acceptance-text" required/>
          <span id="coordinator-policy-acceptance-text"><label htmlFor="coordinator-policy-acceptance">I have read and accept the</label>{' '}
            <a href="/coordinator-policy" target="_blank" rel="noreferrer">College Coordinator Policy</a>. The role lasts up to one year and ends after six months without a referred signup. Portfolio content beyond your remaining plan limits is then removed.</span>
        </div>
        {action.error&&<Fault error={action.error}/>}
        <div className="actions"><Button type="submit" busy={action.isPending}>Submit application</Button>{editing&&<Button type="button" variant="secondary" onClick={()=>setEditing(false)}>Cancel</Button>}</div>
      </form></section>}
    </>}
  </div>;
}
type Statement={month:string;earnedPaise:number;reversedPaise:number;paidPaise:number;payablePaise:number;qualified:number};
type Payout={_id:string;month:string;amountPaise:number;reference:string;createdAt:string;upiId?:string;emailStatus?:string};
type Referral={
  student?:{fullName:string;email:string};createdAt:string;
  internships:{domainName:string;stage:string}[];exam?:{examName:string;submitted:boolean};labs:{domainName:string}[];
};
const termDate=(date?:string)=>date?new Date(date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}):'?';
function ReferralList(){
  const [page,setPage]=useState(1);
  const query=useData<Page<Referral>>('/coordinator/referrals?page='+page,true,60000);
  const data=query.data;
  return <section className="panel form-panel referral-list">
    <div><h2>Referred students</h2><p>Signups through your invitation link, newest first.</p></div>
    {query.isPending?<Loader/>:query.error?<Fault error={query.error} retry={query.refetch}/>:data&&<>
      {!data.total?<Empty title="No referred students yet">Share your invitation link below to get started.</Empty>:
      <div className="referral-grid">
        <div className="referral-row referral-labels"><span>Student</span><span>Joined</span><span>Progress</span></div>
        {data.items.map(row=><article className="referral-row" key={row.student?.email??row.createdAt}>
          <div className="referral-person"><span className="avatar" aria-hidden="true">{initials(row.student?.fullName||'Student')}</span>
            <div><strong>{row.student?.fullName||'Account unavailable'}</strong><small>{row.student?.email}</small></div></div>
          <time dateTime={row.createdAt}><span>Joined </span>{termDate(row.createdAt)}</time>
          <div className="referral-steps">
            {row.internships.map((entry,i)=><div key={i}>{entry.domainName} <span>{entry.stage}</span></div>)}
            {row.exam&&<div>{row.exam.examName} <span>{row.exam.submitted?'Exam submitted':'Exam started'}</span></div>}
            {row.labs.map((lab,i)=><div key={i}>{lab.domainName} <span>Lab completed</span></div>)}
            {!row.internships.length&&!row.exam&&!row.labs.length&&<div><span>Signed up</span></div>}
          </div>
        </article>)}
      </div>}
      <Pagination page={data} change={setPage}/>
    </>}
  </section>;
}
type Dashboard={termStartsAt?:string;inactivityEndsAt?:string;termEndsAt?:string;reapplyUntil?:string;feedback?:string;college:string;inviteCode:string;upiId?:string;balancePaise:number;signups:number;rewards:number;financials:Statement;history:Payout[];commission:CommissionSettings;testMode:boolean;currentMonth:string;telegramUrl:string;payoutUnlocked:boolean};
function ShareInvitation({link,close}:{link:string;close:()=>void}){
  const [message,setMessage]=useState("Hi! Looking for a project to add to your portfolio? DInterns offers virtual internships, hands-on labs and skill exams. It's free to apply for an internship.\n\nSign up using my invitation link. I may earn a commission on eligible purchases.");
  const [feedback,setFeedback]=useState('');
  const manualCopy='Select and copy the invitation below.';
  const text=message.trim();
  const invitation=[text,link].filter(Boolean).join('\n\n');
  const subject='Join me on DInterns';
  async function copy(){
    try{
      await navigator.clipboard.writeText(invitation);
      setFeedback('Message and invitation link copied.');
    }catch{
      setFeedback(manualCopy);
    }
  }
  async function share(){
    setFeedback('');
    try{await navigator.share({title:subject,text:invitation});}
    catch(error){
      if(!(error instanceof Error&&error.name==='AbortError'))setFeedback('Sharing is unavailable. Copy the invitation instead.');
    }
  }
  return <Modal title="Share your invitation" close={close}>
    <div className="form-stack">
      <Field label="Your message"><textarea rows={6} maxLength={700} value={message}
        onChange={event=>{setMessage(event.target.value);setFeedback('');}}/></Field>
      <Field label="Invitation link included with your message">
        <input readOnly value={link} onFocus={event=>event.target.select()}/>
      </Field>
      <div className="actions">
        <a className="btn secondary" href={'https://wa.me/?text='+encodeURIComponent(invitation)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>WhatsApp</a>
        <a className="btn secondary" href={'https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><Send size={17}/>Telegram</a>
        <a className="btn secondary" href={'mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(invitation)}><Mail size={17}/>Email</a>
      </div>
      <div className="actions">
        <Button type="button" onClick={copy}><Copy size={17}/>Copy invitation</Button>
        {typeof navigator.share==='function'&&<Button type="button" variant="secondary" onClick={share}><Share2 size={17}/>More apps</Button>}
      </div>
      <span role="status">{feedback}</span>
      {feedback===manualCopy&&<Field label="Full invitation"><textarea readOnly rows={7} value={invitation} onFocus={event=>event.target.select()}/></Field>}
    </div>
  </Modal>;
}

export function CoordinatorDashboard(){
  const [sharing,setSharing]=useState(false);
  const [month,setMonth]=useState(''),[copyError,setCopyError]=useState<unknown>(null);
  const query=useData<Dashboard>('/coordinator'+(month?'?month='+month:''),true,30000);
  const data=query.data;
  const upiAction=useAction(['/coordinator']);
  const link=data?new URL('/signup?ref='+data.inviteCode,window.location.origin).toString():'';
  const totals=data?.financials;
  return <><PageHeading title="Coordinator Dashboard">{data?.college??'Track referrals and monthly payouts.'}</PageHeading>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {data?.reapplyUntil&&<section className="panel"><h2>Coordinator access paused</h2><p>{data.feedback}</p>
      <p>Reapply before {new Date(data.reapplyUntil).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST to request a new term.</p>
      <Link to="/college-coordinator" className="btn primary">Reapply</Link></section>}
    {data&&totals&&<div className="coordinator-content">
      <section className="coordinator-term" aria-label="Coordinator term">
        <div><CalendarDays/><div>Term started<strong>{termDate(data.termStartsAt)}</strong></div></div>
        <div><CalendarCheck/><div>Maximum term ends<strong>{termDate(data.termEndsAt)}</strong></div></div>
        <div><UsersRound/><div>Total referrals<strong>{data.signups}</strong></div></div>
      </section>
      {data.inactivityEndsAt&&data.termEndsAt&&data.inactivityEndsAt<data.termEndsAt&&<p className="info">
        Refer a new student before <strong>{new Date(data.inactivityEndsAt).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})} IST</strong> to keep your role. Each signup restarts the six-month window, up to the term end.
      </p>}
      {data.testMode&&<p className="info">Test Mode. Simulated certificate payments and payouts do not transfer money.</p>}
      <div className="stat-grid">
        <article className="panel stat"><span className="icon-tile"><UsersRound size={19}/></span><strong>{data.signups}</strong><span>Referred signups</span></article>
        <article className="panel stat"><span className="icon-tile"><CircleDollarSign size={19}/></span><strong>{data.rewards}</strong><span>Qualifying purchases</span></article>
        <article className="panel stat"><span className="icon-tile"><CircleDollarSign size={19}/></span><strong>{rupees(data.balancePaise)}</strong><span>Outstanding commission balance</span></article>
      </div>
      <ReferralList/>
      <section className="panel form-panel">
        <h2>Payout account</h2><p>Available balance <strong>{rupees(data.balancePaise)}</strong></p>
        {!data.payoutUnlocked&&<p className="info">Click Join Coordinator Telegram to unlock UPI setup and payouts.</p>}
        <TelegramLink url={data.telegramUrl} label="Join Coordinator Telegram" path="/coordinator/telegram-click" unlocked={data.payoutUnlocked} refresh="/coordinator"/>
        {data.payoutUnlocked&&<>
        {!data.upiId&&<p className="info">Add your UPI ID to receive payouts.</p>}
        <form key={data.upiId||'new'} className="form-stack" onSubmit={event=>{
          const form=formData(event);
          upiAction.mutate({path:'/coordinator/upi',method:'PATCH',body:{upiId:value(form,'upiId')}},{onSuccess:()=>toast('UPI ID saved.')});
        }}>
          <Field label="UPI ID (required)"><input name="upiId" defaultValue={data.upiId} placeholder="name@bank" required maxLength={100}/></Field>
          {upiAction.error&&<Fault error={upiAction.error}/>}
          <Button type="submit" busy={upiAction.isPending}>Save UPI ID</Button>
        </form>
        </>}
      </section>
      <div className="two-grid">
        <section className="panel form-panel"><h2>Invitation link</h2><p>Share this link with new students. Eligible purchases earn commission at the rates listed below.</p>
          <Field label="Your invitation link"><input readOnly value={link} onFocus={event=>event.target.select()}/></Field>
          <div className="actions"><Button onClick={async()=>{try{setCopyError(null);await navigator.clipboard.writeText(link);toast('Invitation link copied.');}catch(error){setCopyError(error);}}}><Copy size={17}/>Copy link</Button>
            <Button type="button" variant="secondary" onClick={()=>setSharing(true)}><Share2 size={17}/>Share link</Button>
          </div>
          {sharing&&<ShareInvitation link={link} close={()=>setSharing(false)}/>}
          {copyError!=null&&<Fault error={copyError}/>}
        </section>
        <section className="panel form-panel"><h2>Monthly statement</h2><Field label="Statement month"><input type="month" value={month||data.currentMonth} max={data.currentMonth} onChange={event=>setMonth(event.target.value)}/></Field>
          <dl className="details"><div><dt>Rewards earned this month</dt><dd>{rupees(totals.earnedPaise)}</dd></div>
            <div><dt>Refund adjustments this month</dt><dd>{rupees(totals.reversedPaise)}</dd></div>
            <div><dt>Payout recorded for this month</dt><dd>{rupees(totals.paidPaise)}</dd></div>
            <div><dt>Outstanding through this month</dt><dd>{rupees(totals.payablePaise)}</dd></div>
          </dl><p>Admins can pay your available balance on the monthly payout day after you unlock payouts and save a UPI ID. Refunds can reduce the balance.</p>
        </section>
      </div>
      <section className="coordinator-history"><h2>Payout history</h2>
      {data.history.length?<div className="panel table-scroll"><table><thead><tr><th>Month</th><th>Amount</th><th>Transfer reference</th><th>Recorded</th></tr></thead><tbody>
        {data.history.map(row=><tr key={row._id}><td>{row.month}</td><td>{rupees(row.amountPaise)}</td><td>{row.reference}</td><td>{day(row.createdAt)}</td></tr>)}
      </tbody></table></div>:<Empty title="No payouts recorded yet"/>}
      </section>
      {data.commission&&<section className="panel form-panel form-stack"><h2>Referral commission rates</h2>
        <CommissionTable settings={data.commission}/><Link to="/coordinator-policy">College Coordinator Policy</Link>
      </section>}
    </div>}
  </>;
}
type CoordinatorPage=Page&{canPay:boolean;payOn:string;month:string;currentMonth:string;testMode:boolean};
export function AdminCoordinators(){
  const isAdmin=useAccount().data?.role==='admin';
  const [status,setStatus]=useState(''),[search,setSearch]=useState(''),[page,setPage]=useState(1);
  const [selection,setSelection]=useState<{row:Row;mode:'review'|'payout'}|null>(null);
  const [referralPage,setReferralPage]=useState(1),[removing,setRemoving]=useState(false);
  const q=useDebounced(search);
  const params=new URLSearchParams({q,page:String(page),...(status?{status}:{})});
  const query=useData<CoordinatorPage>('/admin/coordinators?'+params,true,30000);
  const data=query.data,action=useAction(['/admin/coordinators','/coordinator']);
  function select(row:Row,mode:'review'|'payout'){action.reset();setReferralPage(1);setRemoving(false);setSelection({row,mode});}
  const row=selection?.row;
  const payoutQr=useData<{qr:string;upiId:string;amountPaise:number;testMode:boolean}>(
    '/admin/coordinators/'+row?._id+'/payout-qr',selection?.mode==='payout',5000,
  );
  const qr=payoutQr.data;
  const qrMatches=qr&&qr.upiId===row?.upiId&&qr.amountPaise===row?.financials?.payablePaise;
  const canHaveBalance=['approved','removed','settlement'].includes(row?.status);
  const reports=useData<Payout[]>('/admin/coordinators/'+row?._id+'/payouts',selection?.mode==='review'&&canHaveBalance);
  const referred=useData<Page>('/admin/coordinators/'+row?._id+'/referrals?page='+referralPage,selection?.mode==='review'&&canHaveBalance);
  return <><PageHeading title="College Coordinators">Review applications, view referral earnings and pay coordinator balances and view payout reports.</PageHeading>
    {isAdmin&&data&&<p className="info">{data.canPay?'Payouts are open today':'Next payout day'} &middot; <strong>{day(data.payOn)}</strong> (IST)</p>}
    <div className="filter-bar">
      <label className="search-field"><input type="search" aria-label="Search coordinator applications" placeholder="Search name, college or email" value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></label>
      <select aria-label="Application status" value={status} onChange={event=>{setStatus(event.target.value);setPage(1);}}>
        <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="removed">Reapply window</option><option value="settlement">Outstanding settlements</option>
      </select>
    </div>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {data?.testMode&&<p className="info">Test Mode. Record simulated payouts here to test the workflow.</p>}
    {data&&(data.items.length?<><div className="panel table-scroll"><table><thead><tr><th>Applicant</th><th>College</th><th>Status</th><th>Signups</th><th>Outstanding</th><th>Actions</th></tr></thead><tbody>
      {data.items.map(item=><tr key={item._id}><td>{item.fullName}</td><td>{item.college}</td><td><Badge>{item.status}</Badge>{item.status==='approved'&&item.termEndsAt&&<div><small>{item.inactivityEndsAt&&item.inactivityEndsAt<item.termEndsAt?'Referral due '+day(item.inactivityEndsAt):'Ends '+day(item.termEndsAt)}</small></div>}{item.reapplyUntil&&<div><small>Reapply by {day(item.reapplyUntil)}</small></div>}</td><td>{item.signups??'—'}</td><td>{item.financials?rupees(item.financials.payablePaise):'—'}</td><td><div className="actions">
        <Button variant="secondary" onClick={()=>select(item,'review')}>{isAdmin&&item.status==='pending'?'Review':'Details'}</Button>
        {isAdmin&&['approved','removed','settlement'].includes(item.status)&&<Button disabled={!data.canPay||!item.upiId||!item.financials?.payablePaise||(item.status==='approved'&&!item.telegramClickedAt)} onClick={()=>select(item,'payout')}>Pay</Button>}
        {item.status==='approved'&&(!item.telegramClickedAt?<small>Telegram link required</small>:!item.upiId&&<small>UPI ID required</small>)}
      </div></td></tr>)}
    </tbody></table></div><Pagination page={data} change={setPage}/></>:<Empty title="No coordinator applications found"/>)}
    {selection&&row&&<Modal title={selection.mode==='review'?'Coordinator application':'Pay coordinator'} close={()=>setSelection(null)}>
      {selection.mode==='review'?<>
        <p><Link to="/coordinator-policy">College Coordinator Policy</Link> · {row.policyAcceptedAt?'Accepted '+day(row.policyAcceptedAt):'No acceptance recorded'}</p>
        <dl className="details">{[['Name',row.fullName],['Email',row.email],['Phone',row.mobileNumber],['College',row.college],['City',row.city],['Branch',row.branch],['Year',row.year],['Motivation',row.motivation||'—'],['Status',row.status],['Feedback',row.feedback||'—']].map(([label,val])=><div key={label}><dt>{label}</dt><dd>{val}</dd></div>)}</dl>
        {row.monthlySignups!=null&&<section className="coordinator-assessment">
          <h3>Campus outreach plan</h3>
          <dl className="details">
            <div><dt>LinkedIn</dt><dd><a href={row.linkedinProfile} target="_blank" rel="noopener noreferrer">View LinkedIn profile</a></dd></div>
            <div><dt>Expected signups</dt><dd>{row.monthlySignups} per month</dd></div>
            <div><dt>Availability</dt><dd>{row.weeklyHours} hours per week</dd></div>
          </dl>
          {row.leadershipExperience&&<div><strong>Leadership experience</strong><p>{row.leadershipExperience}</p></div>}
          <div><strong>Promotion plan</strong><p>{row.promotionPlan}</p></div>
          <div><strong>Sample invitation</strong><p>{row.outreachSample}</p></div>
        </section>}
        {isAdmin&&row.status==='pending'&&<form className="form-stack" onSubmit={event=>{
          const form=formData(event);action.mutate({path:'/admin/coordinators/'+row._id+'/review',body:{decision:value(form,'decision'),feedback:value(form,'feedback')}},{
            onSuccess:()=>{toast('Coordinator decision saved.');setSelection(null);}
          });
        }}><Field label="Decision"><select name="decision" required><option value="">Select decision</option><option value="approved">Approve</option><option value="rejected">Reject</option></select></Field>
          <Field label="Feedback (required for rejection)"><textarea name="feedback" maxLength={1000}/></Field>
          {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Save decision</Button>
        </form>}
        {canHaveBalance&&<>
          <h3>Referred students · {referred.data?.total??row.signups??0} total</h3>
          {referred.isPending&&<Loader/>}{referred.error&&<Fault error={referred.error} retry={referred.refetch}/>}
          {referred.data?.total===0&&<p>No students referred yet.</p>}
          {Boolean(referred.data?.items.length)&&<div className="table-scroll"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Joined</th></tr></thead>
            <tbody>{referred.data?.items.map(item=><tr key={item._id}><td>{item.student?.fullName}</td><td>{item.student?.email}</td><td>{day(item.createdAt)}</td></tr>)}</tbody>
          </table></div>}
          {referred.data&&<Pagination page={referred.data} change={setReferralPage}/>}
          <h3>Payout report</h3>
          {reports.isPending&&<Loader/>}{reports.error&&<Fault error={reports.error}/>}
          {reports.data?.length===0&&<p>No payouts recorded.</p>}
          {reports.data&&reports.data.length>0&&<div className="table-scroll"><table>
            <thead><tr><th>Date</th><th>Amount</th><th>UPI ID</th><th>Reference</th><th>Email</th></tr></thead>
            <tbody>{reports.data.map(report=><tr key={report._id}><td>{day(report.createdAt)}</td><td>{rupees(report.amountPaise)}</td><td>{report.upiId||'—'}</td><td>{report.reference}</td><td>{report.emailStatus||'—'}</td></tr>)}</tbody>
          </table></div>}
        </>}
        {isAdmin&&row.status==='approved'&&(!removing?<Button variant="danger" onClick={()=>setRemoving(true)}>Remove Coordinator</Button>:
          <form className="form-stack" onSubmit={event=>{
            const fields=formData(event);action.mutate({path:'/admin/coordinators/'+row._id+'/remove',body:{reason:value(fields,'reason')}},
              {onSuccess:()=>{toast('Access paused. The coordinator has 72 hours to reapply.');setSelection(null);}});
          }}>
            <p>Referrals stop immediately. The coordinator has 72 hours to reapply before their profile is cleared.</p>
            <Field label="Removal reason"><textarea name="reason" required minLength={3} maxLength={1000}/></Field>
            {action.error&&<Fault error={action.error}/>}
            <div className="actions"><Button type="submit" variant="danger" busy={action.isPending}>Confirm removal</Button>
              <Button type="button" variant="secondary" onClick={()=>setRemoving(false)}>Cancel</Button></div>
          </form>)}
      </>:!data?.canPay?<p>Payouts are closed. Next payout day is {day(data?.payOn)} (IST).</p>:<form className="form-stack" onSubmit={event=>{
        const form=formData(event);
        action.mutate({path:'/admin/coordinators/'+row._id+'/payout',body:{upiId:row.upiId,amountPaise:row.financials.payablePaise,reference:value(form,'reference')}},{
          onSuccess:()=>{toast('Payout recorded.');setSelection(null);}
        });
      }}><Status>{row.fullName} · {rupees(row.financials.payablePaise)}</Status>
        <Field label="Transfer to UPI ID"><input readOnly value={row.upiId} onFocus={event=>event.target.select()}/></Field>
        {payoutQr.isPending&&<Loader text="Generating UPI QR…"/>}
        {payoutQr.error&&<Fault error={payoutQr.error} retry={payoutQr.refetch}/>}
        {qr&&!qrMatches&&<p className="info">The UPI ID or balance changed. Close and reopen Pay for updated details.</p>}
        {qrMatches&&!payoutQr.error&&<figure>
          <img src={qr.qr} width={192} height={192} alt={qr.testMode?'QR code containing the coordinator’s UPI ID':'UPI QR code for the coordinator payout'}/>
          <figcaption>{qr.testMode?'Test Mode QR contains the UPI ID as plain text.':'Scan with your UPI app and check the recipient and amount before paying.'}</figcaption>
        </figure>}
        <p>{data?.testMode?'Use a simulated reference for this test payout.':'Record this only after transferring the payout to the coordinator.'}</p>
        <Field label={data?.testMode?'Test transfer reference':'Transfer reference'}><input name="reference" required minLength={3} maxLength={100}/></Field>
        {action.error&&<Fault error={action.error}/>}<Button type="submit" busy={action.isPending}>Confirm payout record</Button></form>}
    </Modal>}
  </>;
}
