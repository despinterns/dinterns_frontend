import {useEffect,useState} from 'react';
import {Eye,Plus,Megaphone,Info} from 'lucide-react';
import {useAction,useData} from '../../api/client';
import {Button,Fault,Loader,Modal,PageHeading} from '../../components/ui';
import {AnnouncementCard,timeIST,type Announcement} from '../../components/Updates';

const path='/admin/updates';
const display=(value:string)=>value?new Date(Date.parse(value)+19800000).toISOString().slice(0,16):'';
const blank=():Announcement=>({_id:'',revision:0,title:'',kind:'update',body:'',imageUrl:'',alt:'',published:false,
  startsAt:new Date(Math.floor(Date.now()/60000)*60000).toISOString(),expiresAt:new Date(Date.now()+7*86400000).toISOString(),
  frequency:'once',link:'',linkLabel:''});
function payload(item:Announcement,image?:File){
  const data=new FormData();
  const {_id,imageUrl,revision,...fields}=item;
  for(const [name,value] of Object.entries(fields))data.set(name,String(value));
  if(_id)data.set('revision',String(revision));
  if(image)data.set('image',image);
  else if(!imageUrl)data.set('removeImage','true');
  return data;
}
export default function ManageUpdates(){
  const list=useData<Announcement[]>(path,true,60000),action=useAction([path,'/updates']);
  const [draft,set]=useState<Announcement>(),[image,file]=useState<File>(),[preview,show]=useState<Announcement>(),[remove,confirm]=useState<Announcement>();
  useEffect(()=>{if(image&&draft?.imageUrl){const url=draft.imageUrl;return ()=>URL.revokeObjectURL(url);}},[image,draft?.imageUrl]);
  function close(){set(undefined);file(undefined);show(undefined);confirm(undefined);action.reset();}
  function save(item:Announcement,upload?:File){
    action.mutate({path:item._id?path+'/'+item._id:path,method:item._id?'PATCH':'POST',body:payload(item,upload)},{onSuccess:close});
  }
  const fault=action.error&&<Fault error={action.error}/>;
  return <div className="news-admin">
    <div className="news-top">
      <PageHeading title="What’s New & Promotions">Manage homepage popups and schedule when they appear.</PageHeading>
      <Button onClick={()=>{close();set(blank());}}><Plus size={17}/>New announcement</Button>
    </div>
    <div className="news-note"><Info size={18}/><span>All times are in IST. Announcements, drafts and images are removed after expiry according to the schedule in Storage Management.</span></div>
    {!draft&&!remove&&fault}
    {list.isPending?<Loader/>:list.error?<Fault error={list.error}/>:!list.data?.length?<div className="panel news-empty">
      <span><Megaphone size={30}/></span>
      <h2>No announcements yet</h2>
      <p>Create your first popup to share an update or a special offer on the homepage.</p>
    </div>:list.data.map(item=>{
      const expired=Date.parse(item.expiresAt)<=Date.now();
      const hidden=item.frequency==='manual';
      const status=expired?'Expired':!item.published||hidden?'Draft':Date.parse(item.startsAt)>Date.now()?'Scheduled':'Live';
      return <article key={item._id} className="panel news-row">
        <div className="news-meta"><div><span data-status={status}>{status}</span><small>{item.kind==='promotion'?'Promotion':'Product update'} · {hidden?'Popup off':item.frequency==='session'?'Once per session':'Once per browser'}</small></div>
          <h3>{item.title}</h3><p>{timeIST(item.startsAt)} – {timeIST(item.expiresAt)}</p></div>
        <div className="news-actions">
          <Button variant="secondary" onClick={()=>show(item)}><Eye size={16}/>Preview</Button>
          <Button variant="secondary" onClick={()=>{close();set(hidden?{...item,frequency:"once",published:false}:item);}}>Edit</Button>
          {!expired&&!hidden&&<Button disabled={action.isPending} onClick={()=>save({...item,published:!item.published})}>{item.published?'Hide':'Publish'}</Button>}
          <Button variant="danger" onClick={()=>{close();confirm(item);}}>Delete</Button>
        </div>
      </article>;
    })}
    {preview&&<Modal title="Preview" close={close}><AnnouncementCard item={preview} preview/></Modal>}
    {remove&&<Modal title="Delete announcement?" locked={action.isPending} close={close}>
      <p>Delete “{remove.title}” and its uploaded image?</p>{fault}
      <Button variant="danger" busy={action.isPending} onClick={()=>action.mutate({path:path+'/'+remove._id+'?revision='+remove.revision,method:'DELETE'},{onSuccess:close})}>Delete permanently</Button>
    </Modal>}
    {draft&&<Modal title={draft._id?'Edit announcement':'New announcement'} close={close} locked={action.isPending}>
      <form className="form-stack news-editor" onSubmit={e=>{e.preventDefault();save(draft,image);}}>
        <label>Type<select value={draft.kind} onChange={e=>set({...draft,kind:e.target.value as Announcement['kind']})}>
          <option value="update">What’s New</option><option value="promotion">Promotion</option></select></label>
        <label>Title<input required maxLength={100} value={draft.title} onChange={e=>set({...draft,title:e.target.value})}/></label>
        <label>Message<textarea required={!draft.imageUrl} rows={4} maxLength={2000} value={draft.body} onChange={e=>set({...draft,body:e.target.value})}/></label>
        <label>Image · PNG, JPEG or WebP up to 5 MB<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const f=e.target.files?.[0];if(!f)return;
          if(f.size>5242880){e.target.value='';e.target.setCustomValidity('Choose an image up to 5 MB.');e.target.reportValidity();return;}
          e.target.setCustomValidity('');file(f);set({...draft,imageUrl:URL.createObjectURL(f)});e.target.value='';
        }} onClick={e=>e.currentTarget.setCustomValidity('')}/></label>
        {draft.imageUrl&&<><label>Image description<input required maxLength={160} value={draft.alt} onChange={e=>set({...draft,alt:e.target.value})}/></label>
          <Button variant="secondary" type="button" onClick={()=>{file(undefined);set({...draft,imageUrl:'',alt:''});}}>Remove image</Button></>}
        <div className="news-fields">
          <label>Button label<input maxLength={48} required={!!draft.link} value={draft.linkLabel} onChange={e=>set({...draft,linkLabel:e.target.value})}/></label>
          <label>Link<input maxLength={500} placeholder="/internships or https://…" required={!!draft.linkLabel} value={draft.link} onChange={e=>set({...draft,link:e.target.value})}/></label>
          {(['startsAt','expiresAt'] as const).map(k=><label key={k}>{k==='startsAt'?'Starts':'Expires'} (IST)<input required type="datetime-local" value={display(draft[k])} onChange={e=>set({...draft,[k]:e.target.value?new Date(e.target.value+'+05:30').toISOString():''})}/></label>)}
        </div>
        <label>Homepage popup<select value={draft.frequency} onChange={e=>set({...draft,frequency:e.target.value as Announcement['frequency']})}>
          <option value="once">Once per browser</option><option value="session">Once per tab session</option></select></label>
        <small>Saving a new version resets popup dismissals.</small>
        <AnnouncementCard item={draft} preview/>
        <label className="news-publish"><input type="checkbox" checked={draft.published} onChange={e=>set({...draft,published:e.target.checked})}/>Publish during the selected dates</label>
        {fault}<Button busy={action.isPending}>{draft.published?'Save and publish':'Save draft'}</Button>
      </form>
    </Modal>}
  </div>;
}
