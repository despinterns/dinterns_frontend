import {Link} from 'react-router-dom';
import {useAccount,useAction,useData} from '../../api/client';
import {Button,Fault,Loader,PageHeading,Status} from '../../components/ui';

const endpoint='/email-preferences';
type Preferences={configured:boolean;subscribed:boolean;emailVerified:boolean};

export default function EmailPreferences(){
  const account=useAccount();
  const preferences=useData<Preferences>(endpoint,Boolean(account.data));
  const update=useAction<Preferences>([endpoint]);
  const data=update.data??preferences.data;

  return <div className="container content-page">
    <PageHeading title="Email Preferences">Choose whether to receive DInterns announcements, programme news and offers.</PageHeading>
    {account.isPending&&<Loader/>}
    {account.error&&<Fault error={account.error} retry={account.refetch}/>}
    {account.data===null&&<Link className="btn primary" to="/login?next=%2Femail-preferences">Sign in to manage your subscription</Link>}
    {account.data&&<section className="panel form-panel form-stack">
      <p>{account.data.email}</p>
      {preferences.isPending&&<Loader/>}
      {preferences.error&&<Fault error={preferences.error} retry={preferences.refetch}/>}
      {data&&(data.configured?<div className="form-stack">
        <p>You are {data.subscribed?'subscribed':'not subscribed'} to broadcast emails.</p>
        {data.emailVerified||data.subscribed?<div><Button busy={update.isPending}
          onClick={()=>update.mutate({path:endpoint,method:'PATCH',body:{subscribe:!data.subscribed}})}>
          {data.subscribed?'Unsubscribe':'Subscribe to updates'}
        </Button></div>:<p>Verify your account email before subscribing.</p>}
      </div>:<p className="info">Email subscriptions are currently unavailable.</p>)}
      {update.error&&<Fault error={update.error}/>}
      {update.data&&<Status>Email preferences saved.</Status>}
    </section>}
  </div>;
}
