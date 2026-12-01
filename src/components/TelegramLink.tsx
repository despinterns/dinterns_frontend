import {Send} from 'lucide-react';
import {useAction} from '../api/client';
import {Fault} from './ui';

export const officialTelegramUrl='https://t.me/+0Qb-22iG2KIxOGE1';

export function TelegramLink({url,label,path,unlocked,refresh}:{url:string;label:string;path:string;unlocked:boolean;refresh:string}){
  const action=useAction([refresh]);
  return <>
    <div className="actions"><a className={'btn '+(unlocked?'secondary':'primary')} href={url} target="_blank" rel="noopener noreferrer"
      onClick={()=>{if(!unlocked&&!action.isPending)action.mutate({path,body:{}});}}>
      <Send size={18} aria-hidden="true"/>{label}
    </a></div>
    {action.error&&<Fault error={action.error}/>}
  </>;
}
