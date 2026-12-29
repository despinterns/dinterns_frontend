import {useState} from 'react';
import {AtSign,LockKeyhole,Plus,Trash2,UsersRound} from 'lucide-react';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Field,Loader,Modal,PageHeading,toast} from '../../components/ui';

type Account={_id:string;fullName:string;email:string;role:string};
type Box={local:string;accounts:string[];system?:boolean;inUse?:boolean};
type Directory={accounts:Account[];domain:string;revision:number;mailboxes:Box[]};
const path='/admin/webmail';

export default function Webmail(){
  const query=useData<Directory>(path);
  const action=useAction([path,'/custom-mail','/admin/settings/mail']);
  const [editor,setEditor]=useState<{box:Box;mode:'POST'|'PATCH'|'DELETE';revision:number}|null>(null);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('');
  const data=query.data;
  if(!data)return query.error?<Fault error={query.error} retry={query.refetch}/>:<Loader/>;
  const names=new Map(data.accounts.map(account=>[account._id,account.fullName]));
  function open(mode:'POST'|'PATCH'|'DELETE',box:Box={local:'',accounts:[]}){
    action.reset();setSearch('');setEditor({box,mode,revision:data!.revision});
  }
  const box=editor?.box;
  const deleting=editor?.mode==='DELETE',creating=editor?.mode==='POST';
  const searchTerm=filter.trim().toLowerCase();
  const visible=data.mailboxes.filter(item=>(item.local+'@'+data.domain).includes(searchTerm));
  const groups=[
    {title:'Custom addresses',Icon:AtSign,items:visible.filter(item=>!item.system).reverse(),note:'Newest first'},
    {title:'Reserved addresses',Icon:LockKeyhole,items:visible.filter(item=>item.system),note:'Cannot be deleted'},
  ];
  return <>
    <PageHeading title="Webmail Management">Manage outgoing addresses and who can send from them. Incoming mail is handled separately.</PageHeading>
    <section className="panel form-panel form-stack">
      <div className="actions">
        <strong>{data.mailboxes.length} addresses on {data.domain}</strong>
        <Button onClick={()=>open('POST')}><Plus size={17}/>New address</Button>
      </div>
      <input type="search" aria-label="Search addresses" placeholder="Search addresses" value={filter} onChange={e=>setFilter(e.target.value)}/>
    </section>
    {groups.map(({title,Icon,items,note})=><section key={title} aria-label={title} className="panel form-panel webmail-group">
      <div className="webmail-heading">
        <h2><Icon size={19} aria-hidden/>{title}<span>{items.length}</span></h2>
        <small>{note}</small>
      </div>
      {!items.length&&<p>{searchTerm?'No matching addresses.':'No addresses yet.'}</p>}
        {items.map(item=>{
          const linked=item.accounts.map(id=>names.get(id)).filter(Boolean);
          return <div className="webmail-row" key={item.local}>
            <div><strong><AtSign size={16}/>{item.local}@{data.domain}</strong>
            <small>{item.system?'System address':item.inUse?'Used in Mail Management':'Custom address'}</small></div>
            <span>{linked.length?linked.join(', '):'No assigned accounts'}</span>
            <div className="actions"><Button variant="secondary" onClick={()=>open('PATCH',item)}><UsersRound size={16}/>Access</Button>
            {!item.system&&<Button variant="danger" disabled={item.inUse} title={item.inUse?'Change the sender in Mail Management first':'Delete address'} onClick={()=>open('DELETE',item)}><Trash2 size={15}/>Delete</Button>}</div>
          </div>;
        })}
      {items.some(item=>!item.system&&item.inUse)&&<small>To delete an address used for automatic mail, switch its routing in Settings first.</small>}
    </section>)}
    {editor&&box&&<Modal title={creating?'Create company address':deleting?'Delete address?':'Manage sending access'} close={()=>setEditor(null)} locked={action.isPending}>
      <form className="form-stack" onSubmit={event=>{
        event.preventDefault();
        action.mutate({path,method:editor.mode,body:{local:box.local,revision:editor.revision,...(!deleting?{accounts:box.accounts}:{})}},
          {onSuccess:()=>{toast(deleting?'Address deleted.':creating?'Address created.':'Access updated.');setEditor(null);}});
      }}>
        {creating?<Field label="Company email"><div className="webmail-address">
          <input required maxLength={64} aria-label="Name before @" placeholder="abhishek" value={box.local} onChange={e=>setEditor({...editor,box:{...box,local:e.target.value.toLowerCase()}})}/>
          <span>@{data.domain}</span></div></Field>:<strong>{box.local}@{data.domain}</strong>}
        {deleting?<p>All assigned accounts will lose access to this address.</p>:<>
          <Field label={'Sending access ('+box.accounts.length+' selected)'}><input type="search" placeholder="Search staff by name or email" value={search} onChange={e=>setSearch(e.target.value)}/></Field>
          <div className="webmail-staff">
            {data.accounts.filter(a=>(a.fullName+' '+a.email).toLowerCase().includes(search.trim().toLowerCase())).map(a=>
              <label key={a._id} className="checkbox"><input type="checkbox" checked={box.accounts.includes(a._id)} onChange={e=>setEditor({...editor,box:{...box,accounts:e.target.checked?[...box.accounts,a._id]:box.accounts.filter(id=>id!==a._id)}})}/>
                <span>{a.fullName} ({a.role})<small>{a.email}</small></span>
              </label>)}
          </div>
          <small>Only selected accounts can use this address in Custom Mail. Leave all unchecked for automated use only.</small>
        </>}
        {action.error&&<Fault error={action.error} retry={()=>{setEditor(null);void query.refetch();}}/>}
        <div className="actions"><Button type="button" variant="secondary" disabled={action.isPending} onClick={()=>setEditor(null)}>Cancel</Button>
          <Button type="submit" busy={action.isPending} variant={deleting?'danger':'primary'}>{deleting?'Delete address':creating?'Create address':'Save access'}</Button></div>
      </form>
    </Modal>}
  </>;
}
