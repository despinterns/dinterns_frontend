import {useState} from 'react';
import {ArrowLeft,ArrowRight,BriefcaseBusiness,FileCheck2,CodeXml,Send,MessagesSquare,Award} from 'lucide-react';
import {Link} from 'react-router-dom';

const steps=[
  {icon:BriefcaseBusiness,label:'Apply',title:'Choose your internship',body:'Explore the domains and apply for free. You can work on up to two internships at a time.',link:'/internships',cta:'Explore internships'},
  {icon:FileCheck2,label:'Get your offer',title:'Start your first month',body:'We’ll email you when your application is approved. Open your dashboard and join the Telegram channel to access your offer letter.',link:'/student/internships',cta:'Check application'},
  {icon:CodeXml,label:'Build',title:'Turn the brief into a project',body:'Download your task sheet, check the required number of projects and build them before the deadline shown in your tracker.'},
  {icon:Send,label:'Submit',title:'Send your work for review',body:'Add your project links and submit your tasks for free. Track feedback in your dashboard and make any requested changes.'},
  {icon:Award,label:'Certificate',title:'Unlock your certificate',body:'Once your work is approved, you can unlock and download your verified certificate for ₹99 or choose the ₹129 plan with one Virtual Lab.'},
  {icon:MessagesSquare,label:'Feedback',title:'Get your recommendation letter',body:'After unlocking your certificate, share your site and programme reviews. Download your letter of recommendation from your internship tracker.'}
];
export function Journey(){
  const [index,setIndex]=useState(0);
  const step=steps[index],Icon=step.icon;
  return <section className="section container journey" aria-labelledby="journey-title">
    <div className="section-title"><h2 id="journey-title">Your internship journey</h2><p>Choose a step to see what happens next.</p></div>
    <ol>{steps.map(({label,icon:Symbol},i)=><li key={label} className={i<=index?'reached':''}>
      <button type="button" aria-pressed={index===i} onClick={()=>setIndex(i)}><span><Symbol size={21}/></span>{label}</button>
    </li>)}</ol>
    <div className="journey-detail">
      <div className="journey-art" aria-hidden><Icon size={50}/></div>
      <div aria-live="polite"><small>STEP {index+1} OF {steps.length}</small><h3>{step.title}</h3><p>{step.body}</p>
        <Link to={step.link??'/student/internships'}>{step.cta??'Open internship tracker'} <ArrowRight size={16}/></Link></div>
      <div className="actions"><button className="btn secondary" aria-label="Previous step" disabled={!index} onClick={()=>setIndex(index-1)}><ArrowLeft size={18}/></button>
      <button className="btn primary" aria-label="Next step" disabled={index===steps.length-1} onClick={()=>setIndex(index+1)}><ArrowRight size={18}/></button></div>
    </div>
  </section>;
}
