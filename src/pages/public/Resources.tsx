import {LinkedInPost} from '../../components/LinkedInPost';
import {useState} from 'react';
import {GuestFollowUp} from '../../components/TicketTimeline';
import {Link,useLocation,useSearchParams} from 'react-router-dom';
import {BadgeCheck,FileText,Mail,MapPin,Send,X} from 'lucide-react';
import {internshipDocumentNames,openPdf,useAccount,useAction,useData} from '../../api/client';
import {Button,Empty,Fault,Field,formData,Loader,PageHeading,Pagination,Status,value} from '../../components/ui';
import {day,type Page,type Row,type SiteSettings} from '../../types';

import {supportCategories} from '../../components/Inbox';
import {policies,policyUpdated,type PolicyKey} from './policies';

export const rules=[
  'Download your official DInterns internship offer letter.',
  'Share your offer letter on LinkedIn or another website you can link to.',
  'Complete at least 3 tasks from the provided internship task document. Check your selected domain for its minimum.',
  'Publish completed tasks somewhere the DInterns team can access, such as GitHub or GitHub Pages.',
  'If you use GitHub repositories, name them dinterns_taskname. For example, dinterns_calculator, dinterns_chatbot or dinterns_portfolio.',
  'Submit a distinct project link for each task through the internship dashboard.',
  'You have one calendar month from application approval to send tasks for evaluation. If you miss the deadline, reapply within three days to keep your progress and get another month.',
  'Submit a link to your offer letter or the post where you shared it. LinkedIn short links are accepted.',
  'Submit genuine work you can explain.',
  'Plagiarised or fraudulent work may be rejected.',
  'Registration, task access, offer letters and task submission are free. Once your work is approved, unlock and download your certificate for ₹99 before any eligible promo discount.',
  'To download your letter of recommendation, submit a site review if needed and then review your internship program. Admins decide which reviews to publish.',
];
const charges=[
  ['Registration, internship tasks, offer letter and task submission','Free (₹0)'],
  ['Taking or retaking a skill examination','Free (₹0)'],
  ['Internship certificate unlock after task approval','₹99. Eligible promos may reduce this fee.'],
  ['Internship certificate with one Virtual Lab Senior unlock','₹129'],
  ['Virtual Lab Senior Developer unlock','₹49. Complete Senior Developer to receive the verifiable certificate.'],
  ['Skill examination certificate','₹29'],
  ['Name correction on an issued internship certificate','Free (₹0)'],
  ['Date correction on an issued internship certificate','₹19'],
] as const;
export function Policy({policy}:{policy:PolicyKey|'guidelines'|'about'}){
  const domain=useData<{mailDomain:string}>('/settings/public').data?.mailDomain??'dinterns.online';
  if(policy==='about')return <div className="container content-page prose-page"><PageHeading title="About DInterns">From Desperate to Determined.</PageHeading><section className="panel policy"><h2>Everyone Deserves an Opportunity.</h2><p>DInterns (Desperate Interns) is a Delhi-based virtual internship platform. Students can apply for free, complete practical projects and get feedback from the programme team.</p><p>Eligible students can unlock a verifiable completion certificate.</p><Link to="/internships" className="btn primary">Explore Internships</Link></section></div>;
  if(policy==='guidelines')return <div className="container content-page prose-page"><PageHeading title="Internship Guidelines"/><section className="panel policy"><ol>{rules.map(rule=><li key={rule}>{rule}</li>)}</ol><p>Keep private contact details and sensitive information out of published material. <Link to="/contact">Contact support</Link> if you need an alternative to LinkedIn.</p></section></div>;
  const page=policies[policy];
  const feesUpdated=policy==='terms'||policy==='refunds';
  return <div className="container content-page prose-page">
    <PageHeading title={page.title}>{page.intro}</PageHeading>
    <section className="panel policy">
      <p>Last updated <time dateTime={feesUpdated?'2026-12-03':'2026-11-27'}>{feesUpdated?'3 December 2026':policyUpdated}</time></p>
      {policy==='terms'&&<section className="policy-charges" id="charges">
        <h2>Fees and Charges</h2>
        <p>These are one-time charges in Indian rupees. The internship certificate unlock is available after task approval.</p>
        <table aria-label="DInterns fees and charges">
          <thead><tr><th scope="col">Service</th><th scope="col">Charge</th></tr></thead>
          <tbody>{charges.map(([service,charge])=><tr key={service}><td>{service}</td><td><strong>{charge}</strong></td></tr>)}</tbody>
        </table>
      </section>}
      {policy==='refunds'&&<p><Link to="/terms#charges">See all fees and charges</Link></p>}
      {page.sections.map(([title,copy])=><section key={title}><h2>{title}</h2><p>{copy.replaceAll('@dinterns.online','@'+domain)}</p></section>)}
      <section><h2>Contact DInterns</h2><p>Delhi, India</p><p><a href={'mailto:support@'+domain}>support@{domain}</a></p><Link to="/contact">Open the contact form</Link></section>
      <nav className="actions" aria-label="Related policies">
        {(Object.keys(policies) as PolicyKey[]).filter(key=>key!==policy).map(key=><Link key={key} to={'/'+key}>{policies[key].title}</Link>)}
        <Link to="/coordinator-policy">College Coordinator Policy</Link>
        <Link to="/contact#faq">FAQs</Link>
      </nav>
    </section>
  </div>;
}
const faqs=[
  ['What is free in a DInterns internship?','Registration, access to internship tasks, offer letters and project submission are free. After task approval, certificate unlock costs ₹99 before any eligible promo discount.'],
  ['How do I apply for an internship?','Choose an open domain under Available Internships, sign in and submit your application.'],
  ['How long does application approval take?','Review timing depends on application volume. Check your tracker for updates.'],
  ['How do I download my offer letter?','Open your approved internship and accept the guidelines. The offer letter will then be available from your tracker.'],
  ['Where can I download internship tasks?','Access your offer letter first. Then download the protected task PDF from your tracker.'],
  ['How many tasks are compulsory?','Complete at least 3 distinct tasks. Your domain may require more. The tracker displays its minimum.'],
  ['How do I submit my project links?','Paste a distinct HTTP or HTTPS link for each project in the submission form. You can use GitHub repositories, GitHub Pages, or another site the team can access.'],
  ['What happens if my submission is rejected?','Read the evaluator’s feedback. If the team requests changes, you can update your work and resubmit. Contact support about a final rejection.'],
  ['How do I unlock my certificate?','Submit your tasks for free. After approval, choose the ₹99 internship certificate or the ₹129 bundle with a one-time code for a free Virtual Lab Senior Developer unlock. Complete both reviews to download your letter of recommendation.'],
  ['Can I use a promo code for my internship certificate?','Yes. Apply an eligible code at checkout. A 100% discount unlocks your certificate for ₹0.'],
  ['What if my payment succeeds but my certificate is locked?','Use Check payment status in the tracker. If the payment remains unresolved, send a support request with the internship and gateway references.'],
  ['How do I verify my certificate?','Enter your certificate ID on the verification page or click the certificate ID in your PDF.'],
  ['How do I correct my certificate name?','Open Edit Certificate in your internship tracker to change the name once for free. Contact support if you need another correction.'],
  ['How do I recover my account?','Choose Forgot password on the login page and enter the email address on your account. Use the six-digit code sent to that address to set a new password. If you have lost access to that inbox, contact DInterns Support.'],
  ['How do I change the dates on my internship certificate?','Use Edit Certificate in your internship tracker. Choose either date and the other updates to keep the dates one calendar month apart. The date correction costs ?19 and takes effect after payment is verified.'],
  ['How do I get a Skill Certification certificate?','Take a timed skill exam and meet the passing percentage. You can then unlock the optional exam certificate for ?29.'],
];
export function Contact(){
  const hash=useLocation().hash;
  return hash.startsWith('#ticket=')?<GuestFollowUp key={hash} ticket={hash.slice(8)}/>:<ContactForm/>;
}
function ContactForm(){
  const settings=useData<SiteSettings&{mailDomain:string}>('/settings/public'),account=useAccount();
  const domain=settings.data?.mailDomain??'dinterns.online';
  const action=useAction<{ticketId:string;_id?:string}>(['/support/tickets']);
  const member=account.data?.role==='student'||account.data?.role==='coordinator'?account.data:null;
  const [screenshots,setScreenshots]=useState<File[]>([]);
  const [fileError,setFileError]=useState('');
  return <div className="container content-page contact-page">
    <PageHeading title="Contact Us">Have a question about DInterns? Send us a support request or reach us by email.</PageHeading>
    <div className="contact-grid">
      <aside className="contact-details" aria-label="DInterns contact details">
        <div className="panel contact-detail"><span className="icon-tile"><Mail size={21}/></span><div><h2>Email Us</h2><a href={'mailto:support@'+domain}>support@{domain}</a></div></div>
        <div className="panel contact-detail"><span className="icon-tile"><MapPin size={21}/></span><div><h2>Visit Us</h2><p>Delhi, India</p></div></div>
      </aside>
      <section className="panel contact-form">
        <h2>Send a support request</h2>
        {account.isPending?<Loader text="Checking your account…"/>:
        <form key={member?._id??'guest'} className="form-stack" onSubmit={event=>{
          const form=event.currentTarget,data=formData(event);
          const issue={subject:value(data,'subject'),category:value(data,'category'),description:value(data,'description')};
          const fields=member?issue:{...issue,fullName:value(data,'name'),email:value(data,'email'),phone:value(data,'phone').trim()||undefined};
          const upload=new FormData();
          for(const [key,text] of Object.entries(fields))if(text!==undefined)upload.append(key,text);
          for(const screenshot of screenshots)upload.append('screenshots',screenshot);
          action.mutate({path:member?'/support/tickets':'/contact',body:screenshots.length?upload:fields},
            {onSuccess:()=>{form.reset();setScreenshots([]);setFileError('');}});
        }}>
          <div className="form-grid">
            <Field label="Full name"><input name="name" autoComplete="name" defaultValue={member?.fullName} readOnly={Boolean(member)} required minLength={2} maxLength={100}/></Field>
            <Field label="Email address"><input type="email" name="email" autoComplete="email" defaultValue={member?.email} readOnly={Boolean(member)} required maxLength={254}/></Field>
            <Field label={member?'Phone number':'Phone number (optional)'}><input type="tel" name="phone" autoComplete="tel" defaultValue={member?.mobileNumber} readOnly={Boolean(member)} maxLength={25}/></Field>
            <Field label="Category"><select name="category" defaultValue="Other">{supportCategories.map(category=><option key={category}>{category}</option>)}</select></Field>
          </div>
          <Field label="Subject"><input name="subject" required minLength={4} maxLength={150}/></Field>
          <Field label="Your message"><textarea name="description" rows={5} placeholder="How can we help you?" required minLength={10} maxLength={5000}/></Field><small>Use **bold**, *italic* or paste a link.</small>
          <div className="form-stack">
            <Field label="Screenshots (optional)"><input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={action.isPending}
              aria-describedby="support-screenshot-limits" onChange={event=>{
                const input=event.currentTarget;
                const files=Array.from(input.files??[]);
                input.value='';
                setFileError('');
                if(screenshots.length+files.length>3){setFileError('Attach up to three screenshots.');return;}
                if(files.some(file=>!['image/png','image/jpeg','image/webp'].includes(file.type))){
                  setFileError('Choose PNG, JPEG or WebP screenshots.');return;
                }
                if(files.some(file=>file.size>5*1024*1024)){setFileError('Each screenshot must be 5 MB or smaller.');return;}
                setScreenshots(items=>[...items,...files]);
              }}/></Field>
            <small id="support-screenshot-limits">Up to 3 PNG, JPEG or WebP images, 5 MB each.</small>
            {fileError&&<Fault error={new Error(fileError)}/>}
            {screenshots.length>0&&<ul className="support-screenshots">{screenshots.map((file,index)=><li key={file.name+'-'+index}>
              <span>{file.name}</span><button type="button" className="icon-btn" disabled={action.isPending} aria-label={'Remove '+file.name}
                onClick={()=>{setScreenshots(items=>items.filter((_,i)=>i!==index));setFileError('');}}><X size={17}/></button>
            </li>)}</ul>}
          </div>
          <Button type="submit" busy={action.isPending}><Send size={17}/>Send Request</Button>
          {action.error&&<Fault error={action.error}/>}
          {action.data&&<Status>Request sent. Reference {action.data.ticketId}.{member&&action.data._id&&<> <Link to={'/student/support?record='+action.data._id}>View request</Link></>}</Status>}
        </form>}
      </section>
    </div>
    <section className="contact-faq" id="faq"><h2>Frequently Asked Questions</h2><div className="faq">{faqs.map(([q,a],index)=><details key={q} id={index===13?'account-recovery':undefined}><summary>{q}</summary><p>{index===2&&settings.data?.reviewTime?settings.data.reviewTime:a}</p></details>)}</div></section>
  </div>;
}

export function Documents(){
  const account=useAccount(),[page,setPage]=useState(1),[error,setError]=useState<unknown>(null),[busy,setBusy]=useState('');
  const [params]=useSearchParams(),offerOnly=params.get('type')==='offer';
  const query=useData<Page>('/student/enrollments?page='+page,Boolean(account.data&&account.data.role!=='admin'));
  async function download(id:string,type:keyof typeof internshipDocumentNames){
    setBusy(id+type);setError(null);
    try{await openPdf('/student/enrollments/'+id+'/'+type,internshipDocumentNames[type]);void query.refetch();}
    catch(failure){setError(failure);}finally{setBusy('');}
  }
  return <div className="container content-page"><PageHeading title={offerOnly?'Download Offer Letter':'Internship Documents'}>Access issued documents from your DInterns internships.</PageHeading>
    {account.isPending&&<Loader/>}{account.error&&<Fault error={account.error} retry={account.refetch}/>}
    {account.data===null&&<Empty title="Sign in to access your documents"><Link className="btn primary" to={'/login?next='+encodeURIComponent('/documents'+(offerOnly?'?type=offer':''))}>Login</Link></Empty>}
    {account.data?.role==='admin'&&<Empty title="Student documents are linked to student accounts"><Link to="/admin/certificates">Open Certificate Management</Link></Empty>}
    {Boolean(account.data&&account.data.role!=='admin')&&query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {error!=null&&<Fault error={error}/>}
    {query.data?.total===0&&<Empty title="You have no internship documents yet"><Link className="btn primary" to="/internships">Explore Internships</Link></Empty>}
    <div className="card-grid">{query.data?.items.map((row:Row)=><article className="panel document-card" key={row._id}><span className="icon-tile">{offerOnly?<FileText size={24}/>:<BadgeCheck size={24}/>}</span><h2>{row.domainName}</h2><p>{row.studentInternshipId} · {day(row.applicationDate)}</p><div className="actions">{row.rulesAcceptedAt&&row.offerLetterUnlocked&&<Button variant="secondary" disabled={Boolean(busy)} busy={busy===row._id+'offer-letter'} onClick={()=>download(row._id,'offer-letter')}>Offer Letter</Button>}{row.rulesAcceptedAt&&row.offerLetterUnlocked&&<LinkedInPost kind="offer" name={row.domainName} label="Share offer on LinkedIn"/>}{!offerOnly&&row.certificateStatus==='issued'&&<Button disabled={Boolean(busy)} busy={busy===row._id+'certificate'} onClick={()=>download(row._id,'certificate')}>Certificate</Button>}{!offerOnly&&row.certificateStatus==='issued'&&<LinkedInPost kind="internship" name={row.domainName} id={row.studentInternshipId} label="Share certificate on LinkedIn"/>}{!offerOnly&&row.certificateStatus==='issued'&&(row.reviewSubmitted||row.reviewAssistance)&&<Button variant="secondary" disabled={Boolean(busy)} busy={busy===row._id+'recommendation-letter'} onClick={()=>download(row._id,'recommendation-letter')}>Letter of Recommendation</Button>}<Link to={'/student/internships/'+row._id} className="btn ghost">{row.rulesAcceptedAt&&!row.offerLetterUnlocked?'Unlock Offer Letter':'Track Internship'}</Link></div></article>)}</div>
    {query.data&&<Pagination page={query.data} change={setPage}/>}
  </div>;
}
