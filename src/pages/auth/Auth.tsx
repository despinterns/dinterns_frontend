import {ThemeButton} from '../../components/Appearance';
import {useEffect,useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {ArrowLeft,ArrowRight,Check,CheckCircle2,LockKeyhole,Mail,Phone,ShieldCheck,UserRound} from 'lucide-react';
import {get,request} from '../../api/client';
import {Button,EmailPromotionsNote,Fault,Field,toast} from '../../components/ui';
import {AuthAside,AuthInput,OtpInput,PasswordMeter,remembered,saveRemembered} from './AuthParts';
import './auth.css';
import type {Account} from '../../types';

const strong=z.string().min(12,'Use at least 12 characters').max(72).refine(value=>/[A-Z]/.test(value)&&/[a-z]/.test(value)&&/\d/.test(value)&&/[^a-zA-Z0-9]/.test(value)&&new TextEncoder().encode(value).length<=72,'Include uppercase, lowercase, a number and a symbol');
const login=z.object({identifier:z.string().trim().min(3).max(254),password:z.string().min(1).max(100),remember:z.boolean()});
const email=z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));
const mobile=z.string().trim().max(20).refine(value=>/^(?:0|(?:\+?91))?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g,'')),'Enter a valid Indian mobile number');
const signup=z.object({fullName:z.string().trim().min(2).max(100).regex(/^[\p{L}\p{M} .’'\-]+$/u,"Enter a valid full name"),email,mobileNumber:mobile,password:strong,confirmPassword:z.string(),accepted:z.boolean().refine(Boolean,'Accept both policies to register')}).refine(input=>input.password===input.confirmPassword,{path:['confirmPassword'],message:'Passwords must match'});
const recovery=z.object({email,code:z.string().trim().regex(/^\d{6}$/,'Enter the six-digit email code'),password:strong});
type Signup=z.infer<typeof signup>;
const hex=(buffer:ArrayBuffer)=>Array.from(new Uint8Array(buffer),byte=>byte.toString(16).padStart(2,'0')).join('');
async function signupProof(){
  const input=await get<{challenge:string;signature:string;prefix:string}>('/auth/challenge');
  const encoder=new TextEncoder();
  for(let offset=0;offset<10_000_000;offset+=96){
    const possible=await Promise.all(Array.from({length:96},async(_,index)=>{
      const proof=offset+index;
      const hash=await crypto.subtle.digest('SHA-256',encoder.encode(input.challenge+':'+proof));
      return hex(hash).startsWith(input.prefix)?proof:-1;
    }));
    const proof=possible.find(value=>value>=0);
    if(proof!==undefined)return {challenge:input.challenge,signature:input.signature,proof};
  }
  throw new Error('Signup verification timed out. Please try again.');
}

export default function AuthPage({mode}:{mode:'login'|'signup'|'recover'}){
  const [params]=useSearchParams(),navigate=useNavigate(),query=useQueryClient();
  const [hint,setHint]=useState(()=>mode==='login'?remembered():null);
  const [busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null),[success,setSuccess]=useState(false);
  const [registration,setRegistration]=useState<Signup|null>(null),[code,setCode]=useState('');
  const [step,setStep]=useState(1),[sentEmail,setSentEmail]=useState('');
  const [resendAt,setResendAt]=useState(0),[lockedUntil,setLockedUntil]=useState(0),[now,setNow]=useState(Date.now);
  const [factor,setFactor]=useState(false),[token,setToken]=useState('');
  const loginForm=useForm<z.infer<typeof login>>({resolver:zodResolver(login),defaultValues:{remember:!!hint,identifier:hint?.identifier??''}});
  const signupForm=useForm<Signup>({resolver:zodResolver(signup),defaultValues:{accepted:false}});
  const recoveryForm=useForm<z.infer<typeof recovery>>({resolver:zodResolver(recovery)});
  const identifier=loginForm.watch('identifier')??'';
  const wait=Math.max(0,Math.ceil((lockedUntil-now)/1000)),resendIn=Math.max(0,Math.ceil((resendAt-now)/1000));
  const disabled=busy||wait>0;
  useEffect(()=>{
    const end=Math.max(resendAt,lockedUntil);
    if(end<=Date.now())return;
    const timer=setInterval(()=>{setNow(Date.now());if(Date.now()>=end)clearInterval(timer);},1000);
    return ()=>clearInterval(timer);
  },[resendAt,lockedUntil]);
  const next=params.get('next')??'';
  const safeNext=/^\/(internships|student|coordinator|college-coordinator|admin|employee|documents|help|contact|skill-certification|email-preferences|virtual-labs)(?:[/?#]|$)/.test(next)&&!next.includes('\\')?next:'';
  const referral=params.get('ref');
  const continuation=new URLSearchParams();
  if(safeNext)continuation.set('next',safeNext);
  if(referral)continuation.set('ref',referral);
  const nextParam=continuation.size?'?'+continuation:'';

  async function signIn(account:Account){
    if(mode==='signup'){
      setSuccess(true);
      await new Promise(resolve=>setTimeout(resolve,1100));
    }
    await query.cancelQueries();query.clear();query.setQueryData(['account'],account);
    navigate(safeNext||'/'+account.role,{replace:true});
  }
  async function submit(work:()=>Promise<void>){
    if(disabled)return;
    setBusy(true);setError(null);
    try{await work();}catch(failure){
      const response=(failure as {response?:{status:number;data?:{error?:{retryAfterSeconds?:number}}}})?.response;
      const seconds=Number(response?.data?.error?.retryAfterSeconds);
      if(response?.status===429&&seconds>0){setNow(Date.now());setLockedUntil(Date.now()+seconds*1000);}
      else setError(failure);
    }finally{setBusy(false);}
  }
  function startTimer(){setCode('');setNow(Date.now());setResendAt(Date.now()+60000);}
  async function sendRegistration(input:Signup){
    const verification=await signupProof();
    await request('/auth/signup/otp','POST',{email:input.email,...verification});
    startTimer();setRegistration(input);setStep(3);
  }
  async function sendReset(){
    if(!await recoveryForm.trigger('email',{shouldFocus:true}))return;
    const address=email.parse(recoveryForm.getValues('email'));
    await request('/auth/password-reset/otp','POST',{email:address});
    recoveryForm.setValue('code','');setSentEmail(address);startTimer();
  }
  const otp=!!registration||!!sentEmail;
  const heading=success?'Email verified':otp?'Check your email':mode==='recover'?'Reset your password':
    mode==='signup'?(step===1?'Create your account':'Secure your account'):factor?'One more step':hint?'Welcome back, '+hint.name.split(' ')[0]+'!':'Welcome back';
  const sub=success?'Opening your dashboard…':otp?(sentEmail?'If your account exists, we sent a six-digit code to ':'Enter the six-digit code sent to '):
    mode==='recover'?'Enter your account email to receive a reset code.':mode==='signup'?(step===1?'Start with your contact details.':'Choose a password you don’t use elsewhere.'):
    factor?'Enter your authenticator code or one-time recovery key.':'Sign in to continue your learning journey.';
  const signupErrors=signupForm.formState.errors;
  const submitButton=(text:string)=><Button busy={busy} disabled={disabled} type="submit">{wait?'Try again in '+wait+'s':text}{!disabled&&<ArrowRight size={17}/>}</Button>;
  const controls=<div className="access-resend">
    <Button type="button" variant="ghost" disabled={disabled||!!resendIn} onClick={()=>void submit(registration?()=>sendRegistration(registration):sendReset)}>
      {resendIn?<><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3" pathLength="60" strokeDasharray={resendIn+' 60'}/></svg>Resend in {resendIn}s</>:'Resend code'}
    </Button>
    <Button type="button" variant="ghost" disabled={busy} onClick={()=>{setCode('');setError(null);setRegistration(null);setSentEmail('');setStep(1);}}>Edit email</Button>
  </div>;
  return <main className={'auth-bg access-page access-'+mode}>
    <div className="access-top"><Link to="/"><ArrowLeft size={17}/>Back to Home</Link><ThemeButton/></div>
    <div className="access-shell">
    <AuthAside/>
    <section className="auth-card access-card">
      {mode==='signup'&&!success&&<ol className="access-steps">{['Details','Password','Verify'].map((label,i)=>
        <li key={label} className={i<step?'reached':''} aria-current={step===i+1?'step':undefined}><span>{i+1<step?<Check size={16}/>:i+1}</span>{label}</li>)}</ol>}
      <div className="access-heading" key={heading}>
        {success?<div className="access-done"><CheckCircle2 size={56}/>{Array.from({length:14},(_,i)=><i key={i} style={{transform:'rotate('+i*26+'deg) translateY(-62px)'}}/>)}</div>:
          (otp||mode==='recover'||factor)&&<span className="icon-tile">{factor?<ShieldCheck/>:<Mail/>}</span>}
        <h1>{heading}</h1><p>{sub}{otp&&!success&&<b>{registration?.email||sentEmail}</b>}</p>
      </div>
      {mode==='login'&&<form className="form-stack" onSubmit={loginForm.handleSubmit(input=>submit(async()=>{
        const response=await request<Account|{factorRequired:true}>('/auth/login','POST',{...input,...(factor?{factor:token.trim()}:{})});
        if('factorRequired' in response){setFactor(true);return;}
        saveRemembered(input.remember?response.fullName:undefined,input.identifier);
        await signIn(response);
      }))}>
        {factor?<><Field label="Google Authenticator code"><input required autoFocus autoComplete="one-time-code" value={token} onChange={e=>setToken(e.target.value)} maxLength={32}/></Field>
          <small>Using your recovery key turns off two-factor authentication.</small>
          <Button type="button" variant="ghost" disabled={busy} onClick={()=>{setToken('');setFactor(false);setError(null);}}>Back to login</Button></>:<>
          {hint?<div className="access-account"><UserRound size={18}/><b>{hint.identifier.replace(/^(.{2}).*(.{3})$/,'$1••••$2')}</b>
            <button type="button" disabled={busy} onClick={()=>{saveRemembered();setHint(null);loginForm.reset({identifier:'',password:'',remember:false});setError(null);setLockedUntil(0);}}>Use another account</button></div>:
            <AuthInput title="Email or mobile number" icon={/^\s*\+?[\d ()-]+$/.test(identifier)?Phone:Mail} autoComplete="username" error={loginForm.formState.errors.identifier?.message} {...loginForm.register('identifier')}/>}
          <AuthInput title="Password" icon={LockKeyhole} type="password" autoComplete="current-password" error={loginForm.formState.errors.password?.message} {...loginForm.register('password')}/>
          <div className="auth-options"><label className="checkbox"><input type="checkbox" {...loginForm.register('remember')}/>Remember me</label><Link to={'/recover'+nextParam}>Forgot password?</Link></div>
        </>}
        {submitButton(factor?'Verify and sign in':hint?'Continue':'Login')}
        <p className="auth-switch">New to DInterns? <Link to={'/signup'+nextParam}>Sign Up</Link></p>
      </form>}
      {mode==='signup'&&!success&&(registration?<form className="form-stack" onSubmit={event=>{
        event.preventDefault();
        void submit(async()=>{const account=await request<Account>('/auth/signup','POST',{...registration,code,referral:referral||undefined});saveRemembered();await signIn(account);});
      }}>
        <OtpInput code={code} change={setCode}/><EmailPromotionsNote/>
        {submitButton('Verify Email & Create Account')}{controls}
      </form>:<form key={step} className="form-stack" noValidate onSubmit={step===1?async event=>{
        event.preventDefault();setError(null);
        if(await signupForm.trigger(['fullName','email','mobileNumber'],{shouldFocus:true}))setStep(2);
      }:signupForm.handleSubmit(input=>submit(()=>sendRegistration(input)))}>
        {step===1?<>{referral&&<small>You’re joining through a college coordinator’s invitation.</small>}
          <AuthInput title="Full name" icon={UserRound} autoComplete="name" {...signupForm.register('fullName')} error={signupErrors.fullName?.message}/>
          <AuthInput title="Email address" icon={Mail} type="email" autoComplete="email" {...signupForm.register('email')} error={signupErrors.email?.message}/>
          <AuthInput title="Mobile number" icon={Phone} type="tel" autoComplete="tel" {...signupForm.register('mobileNumber')} error={signupErrors.mobileNumber?.message}/>
          {submitButton('Continue')}
        </>:<>
          <AuthInput title="Password" icon={LockKeyhole} type="password" autoComplete="new-password" {...signupForm.register('password')} error={signupErrors.password?.message}/>
          <PasswordMeter value={signupForm.watch('password')}/>
          <AuthInput title="Confirm password" icon={LockKeyhole} type="password" autoComplete="new-password" {...signupForm.register('confirmPassword')} error={signupErrors.confirmPassword?.message}/>
          <label className="checkbox"><input type="checkbox" {...signupForm.register('accepted')}/><span>I agree to the <Link to="/terms" target="_blank" rel="noreferrer">Terms &amp; Conditions</Link> and <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link>.</span></label>
          {signupErrors.accepted&&<small className="field-error">{signupErrors.accepted.message}</small>}
          {submitButton('Send Verification Code')}
          <Button type="button" variant="ghost" disabled={busy} onClick={()=>{setStep(1);setError(null);}}><ArrowLeft size={16}/>Back to details</Button>
        </>}
        <p className="auth-switch">Already registered? <Link to={'/login'+nextParam}>Login</Link></p>
      </form>)}
      {mode==='recover'&&(sentEmail?<form className="form-stack" onSubmit={recoveryForm.handleSubmit(input=>submit(async()=>{
        await request('/auth/password-reset','POST',input);
        await query.cancelQueries();query.clear();query.setQueryData(['account'],null);
        saveRemembered();toast('Password updated. Sign in with your new password.');navigate('/login'+nextParam,{replace:true});
      }))}>
        <OtpInput code={code} change={v=>{setCode(v);recoveryForm.setValue('code',v);}}/><EmailPromotionsNote/>
        <AuthInput title="New password" icon={LockKeyhole} type="password" autoComplete="new-password" {...recoveryForm.register('password')} error={recoveryForm.formState.errors.password?.message}/>
        <PasswordMeter value={recoveryForm.watch('password')}/>
        {submitButton('Reset Password')}{controls}
      </form>:<form className="form-stack" onSubmit={event=>{event.preventDefault();void submit(sendReset);}}>
        <AuthInput title="Email address" icon={Mail} type="email" autoComplete="email" required {...recoveryForm.register('email')} error={recoveryForm.formState.errors.email?.message}/>
        {submitButton('Send Reset Code')}<p className="auth-switch"><Link to={'/login'+nextParam}>Return to login</Link></p>
      </form>)}
      {error!=null&&<Fault error={error}/>}
      {!success&&<div className="auth-foot"><ShieldCheck size={17}/>Secure sign-in · Never share your password or OTP.</div>}
    </section>
  </div></main>;
}
