import {useEffect,useId,useState,type InputHTMLAttributes} from 'react';
import {Award,Eye,EyeOff,Star,type LucideIcon} from 'lucide-react';
import {useData} from '../../api/client';
import {initials,type ReviewPage} from '../../types';

type Hint={name:string;identifier:string;expires:number};
const key='dinterns:remembered-login';
export function remembered():Hint|null{
  try{
    const hint=JSON.parse(localStorage.getItem(key)??'null');
    if(typeof hint?.name==='string'&&typeof hint.identifier==='string'&&hint.expires>Date.now())return hint;
    localStorage.removeItem(key);
  }catch{/* Private browsing may disable storage. */}
  return null;
}
export function saveRemembered(name?:string,identifier?:string){
  try{
    if(name&&identifier)localStorage.setItem(key,JSON.stringify({name,identifier,expires:Date.now()+30*86400000}));
    else localStorage.removeItem(key);
  }catch{/* Login works without local storage. */}
}

export function AuthAside(){
  const reviews=useData<ReviewPage>('/reviews/public?limit=5&kind=site',true,60000);
  const items=reviews.data?.visible&&!reviews.isError?reviews.data.items:[];
  const [index,setIndex]=useState(0),[paused,setPaused]=useState(false);
  useEffect(()=>{
    if(paused||items.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=setInterval(()=>setIndex(i=>(i+1)%items.length),7500);
    return ()=>clearInterval(timer);
  },[items.length,paused]);
  const review=items[index%items.length];
  return <aside className="auth-story">
    <b className="auth-brand"><img src="/logo.png" alt="" width="38" height="38"/>DInterns</b>
    <h2>Build your skills.<br/><span>Show your work.</span></h2>
    <div className="auth-art" aria-hidden="true">
      <div className="auth-laptop"><div><i/><i/><i/></div><b>&lt; / &gt;</b><em/><em/><em/><em/></div>
      <div className="auth-diploma"><Award size={30}/><i/><i/><i/></div>
      <div className="auth-badge"><img src="/logo.png" alt=""/><i/><i/></div>
    </div>
    {review&&<div className="auth-opinion" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}>
      <div key={review._id}><div className="auth-review-head"><span>{initials(review.displayName)}</span><b>{review.displayName}</b>
        <small aria-label={review.rating+' out of 5'}>{Array.from({length:review.rating},(_,i)=><Star key={i} size={13} fill="currentColor"/>)}</small></div>
        <blockquote>{review.text}</blockquote></div>
      {items.length>1&&<div className="review-dots">{items.map((item,i)=><button key={item._id} aria-label={'Show review '+(i+1)} aria-pressed={review===item} onClick={()=>setIndex(i)}/>)}</div>}
    </div>}
  </aside>;
}

export function AuthInput({title,icon:Icon,error,type,...props}:InputHTMLAttributes<HTMLInputElement>&{title:string;icon:LucideIcon;error?:string;ref?:React.Ref<HTMLInputElement>}){
  const [show,setShow]=useState(false),[caps,setCaps]=useState(false),id=useId();
  const password=type==='password';
  function detect(e:React.KeyboardEvent){if(password)setCaps(e.getModifierState('CapsLock'));}
  return <div><div className="access-input">
    <Icon size={18}/><input {...props} id={id} aria-invalid={!!error} aria-describedby={error?id+'-error':undefined}
      placeholder=" " type={show?'text':type} onKeyDown={detect} onKeyUp={detect} onBlur={e=>{setCaps(false);props.onBlur?.(e);}}/>
    <label htmlFor={id}>{title}</label>
    {password&&<button type="button" className="icon-btn" aria-label={(show?'Hide ':'Show ')+title.toLowerCase()} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>}
  </div>{caps&&<small role="status">Caps Lock is on</small>}{error&&<small id={id+'-error'} className="field-error">{error}</small>}</div>;
}

export function PasswordMeter({value=''}:{value?:string}){
  const rules=[value.length>=12,/[A-Z]/.test(value),/[a-z]/.test(value),/\d/.test(value),/[^a-zA-Z0-9]/.test(value)];
  const score=rules.filter(Boolean).length;
  return <div className="access-meter"><div>{rules.map((_,i)=><i key={i} style={{background:i<score?(score===5?'#10ad80':score>2?'#e59a27':'#e56565'):undefined}}/>)}</div>
    <small>{value&&<b>{score===5?'Strong · ':score>2?'Fair · ':'Weak · '}</b>}12+ characters, uppercase, lowercase, number and symbol.</small></div>;
}

export function OtpInput({code,change}:{code:string;change:(code:string)=>void}){
  const [focused,setFocused]=useState(false);
  return <div className="access-code">
    <input aria-label="Six-digit email code" type="text" autoFocus autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required
      onClick={e=>e.currentTarget.setSelectionRange(code.length,code.length)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} value={code} onChange={e=>change(e.target.value.replace(/\D/g,'').slice(0,6))}
      onPaste={e=>{e.preventDefault();change(e.clipboardData.getData('text').replace(/\D/g,'').slice(0,6));}}/>
    {Array.from({length:6},(_,i)=><span key={i} aria-hidden className={focused&&i===Math.min(code.length,5)?'current':''}>{code[i]}</span>)}
  </div>;
}
