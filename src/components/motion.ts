export const titles={
  brand:'Opening DInterns',login:'Checking your ID',signup:'Creating your profile',otp:'Sending your code',verifyOtp:'Checking your code',password:'Updating password',logout:'Signing out',
  application:'Submitting application',letter:'Preparing your offer letter...',submission:'Sending your projects',review:'Reviewing details',graduation:'Internship complete',reapply:'Renewing internship',
  certificate:'Preparing certificate',download:'Downloading certificate',verify:'Checking certificate',reissue:'Reissuing document',
  pay:'Opening checkout',receipt:'Checking payment',paid:'Payment verified',coupon:'Checking promo code',
  boot:'Starting your lab',code:'Running code',cloud:'Saving workspace',handoff:'Submitting to your manager',level:'Level unlocked',trophy:'Lab complete',
  mail:'Sending email',bulk:'Sending emails',bell:'Sending notification',approve:'Recording approval',reject:'Recording rejection',remove:'Deleting record',settings:'Saving settings',payout:'Recording payout',export:'Preparing report',health:'Checking services',image:'Uploading image',
  portfolio:'Building portfolio',pdf:'Preparing portfolio PDF',support:'Sending support request',card:'Preparing ID card',exam:'Starting exam',result:'Checking answers',error:'Request failed',recommendation:'Preparing your recommendation letter'
};
export type Scene=keyof typeof titles;
type Signal={id:number;scene:Scene;end?:boolean;delivered?:boolean;closed?:()=>void};
let seq=0;
const listeners=new Set<(event:Signal)=>void>();
export function subscribe(listener:(event:Signal)=>void){
  listeners.add(listener);
  return ()=>{listeners.delete(listener);};
}
export function startMotion(scene:Scene){
  const id=++seq;
  listeners.forEach(fn=>fn({scene,id}));
  return (closed?:()=>void,delivered=false)=>listeners.forEach(fn=>fn({scene,id,end:true,closed,delivered}));
}
export function celebrate(scene:Scene){
  const stop=startMotion(scene);
  window.setTimeout(stop,1550);
}

// Only foreground requests opt in. Background polling and autosave stay inline.
export function requestScene(url:string,method:string,body:unknown):Scene|undefined{
  const p=url.split('?')[0];
  if(method==='delete')return 'remove';
  if(method==='get'){
    if(/\/operations\/health$/.test(p))return 'health';
    if(p.endsWith('/recommendation-letter'))return 'recommendation';
    if(/\/(export|excel)$/.test(p))return 'export';
    if(p.includes('portfolio')&&p.endsWith('/pdf'))return 'pdf';
    if(/\/(certificate|pdf)$/.test(p)||p.includes('/awards/'))return 'download';
    return;
  }
  if(p.endsWith('/otp'))return 'otp';
  if(p==='/auth/login')return 'login';
  if(p==='/auth/signup')return 'signup';
  if(p==='/auth/logout')return 'logout';
  if(p.includes('password'))return p.endsWith('/verify')?'verifyOtp':'password';
  if(p==='/certificates/verify')return 'verify';
  if(p.startsWith('/payments/')){
    if(p.endsWith('/quote'))return 'coupon';
    if(p.endsWith('order'))return 'pay';
    if(/\/(verify|reconcile)$/.test(p))return 'receipt';
  }
  if(p.endsWith('/reconcile'))return 'receipt';
  // The internship form owns its immediate, blocking transfer dialog.
  if(p.endsWith('/coordinator-application'))return 'application';
  if(p.endsWith('/reapply'))return 'reapply';
  if(p.endsWith('/submissions'))return 'submission';
  if(p.includes('/examinations/')&&p.endsWith('/start'))return 'exam';
  if(p.endsWith('/submit')&&p.includes('virtual-labs'))return 'handoff';
  if(p.endsWith('/submit')&&p.includes('/examinations/'))return 'result';
  if(p.endsWith('/reissue'))return p.startsWith('/admin/')?'certificate':undefined;
  if(p.endsWith('/certificate/name'))return 'certificate';
  if(p.endsWith('/approve'))return 'approve';
  if(p.endsWith('/reject'))return 'reject';
  if(p.startsWith('/admin/')&&p.endsWith('/review')){
    const decision=(body as {decision?:string})?.decision||'';
    return decision.startsWith('approv')?'approve':decision.startsWith('reject')?'reject':'review';
  }
  if(p==='/admin/send-mail'||p.endsWith('/reply'))return 'mail';
  if(p==='/admin/send-mail/batch'||p==='/admin/broadcast')return 'bulk';
  if(['/admin/announcements','/admin/messages','/admin/notification-recipients/send'].includes(p))return 'bell';
  if(p.endsWith('/tickets')||p==='/contact')return 'support';
  if(p.includes('/company-payouts/')&&p.includes('/pay/'))return 'payout';
  if(/\/(payout|payouts|transfer|transfers)$/.test(p))return 'payout';
  if(p.endsWith('/archive'))return 'export';
  if(body instanceof FormData&&Array.from(body.values()).some(v=>v instanceof File&&v.type.startsWith('image/')))return 'image';
  if(p.startsWith('/student/portfolio'))return 'portfolio';
  if(p.includes('/settings')||p==='/student/profile'||p.startsWith('/admin/updates'))return 'settings';
}
