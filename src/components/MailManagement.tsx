import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {useAction,useData} from '../api/client';
import {Button,Fault,Field,Loader,toast} from './ui';

const path='/admin/settings/mail';
type MailSettings={
  revision:number;
  routes:Record<string,string>;
  categories:{id:string;label:string}[];
  providers:{id:string;name:string;available:boolean}[];
};

export function MailManagement(){
  const query=useData<MailSettings>(path);
  return <section className="panel form-panel settings-panel">
    <h2>Mail Management</h2>
    {query.isPending&&<Loader/>}
    {query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&<MailRoutes key={query.data.revision} data={query.data} reload={query.refetch}/>}
  </section>;
}

function MailRoutes({data,reload}:{data:MailSettings;reload:()=>unknown}){
  const cache=useQueryClient();
  const [routes,setRoutes]=useState(data.routes);
  const [allProvider,setAllProvider]=useState('');
  const action=useAction<Pick<MailSettings,'routes'|'revision'>>();
  const enabled=data.providers.filter(provider=>provider.available);
  const choices=enabled.map(provider=><option key={provider.id} value={provider.id}>{provider.name}</option>);
  const valid=data.categories.every(({id})=>enabled.some(provider=>provider.id===routes[id]));
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    if(!valid)return;
    action.mutate({path,method:'PATCH',body:{routes,revision:data.revision}},{
      onSuccess:result=>{
        cache.setQueryData([path],{...data,...result});
        toast('Mail routing saved.');
      },
    });
  }}>
    <p>Choose the provider for each type of outgoing email. Provider credentials are configured on the server.</p>
    {enabled.length===0&&<p className="info">Configure an email provider to save routing settings.</p>}
    <div className="actions">
      <Field label="Provider for all email categories"><select value={allProvider} onChange={event=>setAllProvider(event.target.value)}>
        <option value="">Select a provider</option>{choices}
      </select></Field>
      <Button type="button" variant="secondary" disabled={!allProvider||action.isPending} onClick={()=>{
        setRoutes(Object.fromEntries(data.categories.map(category=>[category.id,allProvider])));
      }}>Apply to all categories</Button>
    </div>
    <div className="form-grid">
      {data.categories.map(category=>{
        const selected=routes[category.id];
        const available=enabled.some(provider=>provider.id===selected);
        const name=data.providers.find(provider=>provider.id===selected)?.name??selected;
        return <Field key={category.id} label={category.label}><select value={selected} disabled={action.isPending} onChange={event=>{
          setRoutes({...routes,[category.id]:event.target.value});
        }}>
          {!available&&<option value={selected} disabled>{name} (unavailable)</option>}{choices}
        </select></Field>;
      })}
    </div>
    {action.error&&<Fault error={action.error} retry={reload}/>}
    <Button type="submit" busy={action.isPending} disabled={!valid}>Save Mail Routing</Button>
  </form>;
}
