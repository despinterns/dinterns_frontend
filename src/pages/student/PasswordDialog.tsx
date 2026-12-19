import {useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useQueryClient} from '@tanstack/react-query';
import {ArrowRight,Check,Eye,EyeOff,KeyRound,Mail,MailCheck,ShieldCheck} from 'lucide-react';
import {request} from '../../api/client';
import {Button,Fault,Field,formData,Modal,toast,value} from '../../components/ui';

type Step='current'|'send'|'verify'|'reset';
const path='/auth/change-password';
function Secret({name,label}:{name:string;label:string}){
  const [visible,setVisible]=useState(false);
  return <Field label={label}><div className="password-field">
    <input required name={name} type={visible?'text':'password'} autoComplete={name==='current'?'current-password':'new-password'}
      minLength={name==='current'?1:12} maxLength={name==='current'?100:72}/>
    <button type="button" className="icon-btn" aria-label={(visible?'Hide ':'Show ')+label.toLowerCase()} onClick={()=>setVisible(!visible)}>
      {visible?<EyeOff size={18}/>:<Eye size={18}/>}
    </button>
  </div></Field>;
}
export function PasswordDialog({email,close}:{email:string;close:()=>void}){
  const client=useQueryClient(),navigate=useNavigate();
  const [step,setStep]=useState<Step>('current'),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>();
  const [code,setCode]=useState(''),[token,setToken]=useState('');
  const [resendAt,setResendAt]=useState(0),[now,setNow]=useState(Date.now);
  const input=useRef<HTMLInputElement>(null);
  const wait=Math.max(0,Math.ceil((resendAt-now)/1000));
  useEffect(()=>{
    if(!resendAt)return;
    const id=setInterval(()=>{const time=Date.now();setNow(time);if(time>=resendAt)setResendAt(0);},1000);
    return ()=>clearInterval(id);
  },[resendAt]);
  useEffect(()=>{if(step==='verify'&&!busy)input.current?.focus();},[step,busy]);
  function move(next:Step){setError(null);setCode('');setToken('');setStep(next);}
  async function run(work:()=>Promise<void>){
    setBusy(true);setError(null);
    try{await work();}catch(e){setError(e);}finally{setBusy(false);}
  }
  function sendCode(){
    void run(async()=>{
      await request(path+'/otp','POST',{});
      const time=Date.now();setNow(time);setResendAt(time+60000);move('verify');
    });
  }
  const isOtp=step!=='current';
  const Icon=step==='reset'?ShieldCheck:step==='verify'?MailCheck:Mail;
  return <Modal title="Change password" close={()=>{if(!busy)close();}}>
    <div className="reset-methods" role="group" aria-label="Password change method">
      <button disabled={busy} aria-pressed={!isOtp} onClick={()=>move('current')}><KeyRound size={17}/>Current password</button>
      <button disabled={busy} aria-pressed={isOtp} onClick={()=>{if(!isOtp)move(resendAt?'verify':'send');}}><Mail size={17}/>Reset by OTP</button>
    </div>
    {isOtp&&<div className="reset-intro">
      <div className="reset-emblem"><Icon size={32}/></div>
      <h3>{step==='send'?'Reset with email':step==='verify'?'Check your inbox':'Email verified'}</h3>
      {step==='reset'?<p>Set your new password within 5 minutes.</p>:<>
        <p>{step==='send'?'We’ll send a six-digit code to your registered email.':'Enter the six-digit code sent to'}</p>
        <strong>{email}</strong>
      </>}
      <ol>{['Send','Verify','Reset'].map((name,i)=>{
        const active=['send','verify','reset'].indexOf(step);
        return <li key={name} data-active={i<=active} aria-current={i===active?'step':undefined}>
          <span>{i<active?<Check size={14}/>:i+1}</span>{name}
        </li>;
      })}</ol>
    </div>}
    {step==='send'?<>
      {!!error&&<Fault error={error}/>}
      <Button busy={busy} onClick={sendCode}>Send OTP <ArrowRight size={17}/></Button>
    </>:step==='verify'?<form className="form-stack reset-verify" onSubmit={event=>{
      event.preventDefault();
      if(code.length!==6||busy)return;
      void run(async()=>{
        const proof=await request<{token:string}>(path+'/verify','POST',{code});
        move('reset');setToken(proof.token);
      });
    }}>
      <div className="reset-code">
        <input ref={input} aria-label="Six-digit email OTP" inputMode="numeric" autoComplete="one-time-code" type="text"
          value={code} readOnly={busy} onChange={event=>setCode(event.target.value.replace(/\D/g,'').slice(0,6))}
          onPaste={event=>{event.preventDefault();setCode(event.clipboardData.getData('text').replace(/\D/g,'').slice(0,6));}}
          onFocus={event=>event.currentTarget.select()}/>
        {Array.from({length:6},(_,i)=><span key={i} aria-hidden="true" data-next={i===code.length} data-filled={!!code[i]}>{code[i]||'·'}</span>)}
      </div>
      <p>Valid for 10 minutes. Check Promotions or Spam if it’s missing.</p>
      {!!error&&<Fault error={error}/>}
      <Button type="submit" busy={busy} disabled={code.length!==6}>Verify OTP <ArrowRight size={17}/></Button>
      <button className="btn ghost" type="button" disabled={busy||wait>0} onClick={sendCode}>{wait?'Resend OTP in '+wait+'s':'Resend OTP'}</button>
    </form>:<form className="form-stack" key={step} onSubmit={event=>{
      const form=formData(event),password=value(form,'password');
      if(isOtp&&password!==value(form,'confirm')){setError(new Error('The two passwords don’t match.'));return;}
      void run(async()=>{
        if(isOtp)await request(path+'/reset','POST',{token,password});
        else await request(path,'POST',{currentPassword:value(form,'current'),password});
        await client.cancelQueries();client.clear();client.setQueryData(['account'],null);
        navigate('/login',{replace:true});toast('Password updated. Sign in with your new password.');
      });
    }}>
      {!isOtp&&<Secret name="current" label="Current password"/>}
      <Secret name="password" label="New password"/>
      {isOtp&&<Secret name="confirm" label="Confirm new password"/>}
      <p>Use 12 or more characters, including uppercase, lowercase, a number and a symbol. You’ll be signed out on all devices.</p>
      {!!error&&<Fault error={error}/>}
      <Button type="submit" busy={busy}>{isOtp?'Reset password':'Change password'}</Button>
      {isOtp&&<Button type="button" variant="ghost" disabled={busy} onClick={()=>move('send')}>Start over</Button>}
    </form>}
  </Modal>;
}