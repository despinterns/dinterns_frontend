import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {request,errorText} from '../../api/client';
import {Button,Field,Modal} from '../../components/ui';
import type {Row} from '../../types';

export function canPublishReview(row:Row){
  return row.consent===true||(row.adminManaged===true&&row.consent===undefined);
}

export default function BulkActions({section,rows}:{section:string;rows:Row[]}){
  const cache=useQueryClient(),applications=section==='applications';
  const [snapshot,setSnapshot]=useState<Row[]>([]),[ids,setIds]=useState<string[]>([]);
  const [action,setAction]=useState(applications?'approve':'approved'),[reason,setReason]=useState('');
  const [busy,setBusy]=useState(false),[result,setResult]=useState<string[]>([]);
  const eligible=rows.filter(r=>!applications||r.applicationStatus==='pending');
  const selectable=snapshot.filter(row=>applications||action!=='approved'||canPublishReview(row));
  const close=()=>{if(!busy){setSnapshot([]);setIds([]);setResult([]);setReason('');}};
  return <div className="actions" style={{marginBlock:12}}>
    <Button variant="secondary" disabled={!eligible.length} onClick={()=>setSnapshot(eligible)}>Bulk actions ({eligible.length})</Button>
    {snapshot.length>0&&<Modal title={applications?'Pending applications':'Moderate reviews'} close={close}>
      {result.length&&!busy?<div className="form-stack">{result.map((text,i)=><p key={i}>{text}</p>)}<Button onClick={close}>Done</Button></div>:
      <form className="form-stack" onSubmit={async e=>{
        e.preventDefault();if(!ids.length||busy)return;
        setBusy(true);const failed:string[]=[];
        for(const row of snapshot.filter(r=>ids.includes(r._id))){
          try{
            if(applications)await request('/admin/applications/'+row._id+'/'+action,'POST',action==='approve'?{}:{reason,reapply:true});
            else await request('/admin/reviews/'+row._id+'/moderation','PATCH',{moderation:action});
          }catch(err){failed.push((row.applicationDetails?.fullName??row.displayName??row._id)+' — '+errorText(err));}
        }
        setResult([String(ids.length-failed.length)+' of '+ids.length+' updated.',...failed]);setBusy(false);
        void cache.invalidateQueries({predicate:q=>String(q.queryKey[0]).startsWith('/admin/')||String(q.queryKey[0]).startsWith('/reviews/')});
      }}>
        <p>Choose records from the current page. Keep this window open during processing.</p>
        {selectable.length<snapshot.length&&<p>Earlier private reviews need an individual anonymous publication check.</p>}
        <label className="checkbox"><input type="checkbox" disabled={busy||!selectable.length} checked={ids.length>0&&ids.length===selectable.length} onChange={e=>setIds(e.target.checked?selectable.map(r=>r._id):[])}/>Select all on this page</label>
        <div className="form-stack" style={{maxHeight:'32vh',overflow:'auto'}}>{snapshot.map(r=><label key={r._id} className="checkbox">
          <input type="checkbox" disabled={busy||!selectable.includes(r)} checked={ids.includes(r._id)} onChange={e=>setIds(e.target.checked?[...ids,r._id]:ids.filter(id=>id!==r._id))}/>
          {applications?r.applicationDetails.fullName+' · '+r.domainName:r.displayName+' · '+r.text}
        </label>)}</div>
        <Field label="Action"><select disabled={busy} value={action} onChange={e=>{setAction(e.target.value);if(e.target.value==='approved')setIds(ids.filter(id=>snapshot.some(r=>r._id===id&&canPublishReview(r))));}}>
          {applications?<><option value="approve">Approve applications</option><option value="reject">Reject and allow reapplication</option></>:<><option value="approved">Make public</option><option value="hidden">Make private</option></>}
        </select></Field>
        {action==='reject'&&<Field label="Reason sent to each applicant"><textarea required minLength={3} maxLength={2000} disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}/></Field>}
        <Button type="submit" disabled={!ids.length} busy={busy}>Confirm action for {ids.length} selected</Button>
      </form>}
    </Modal>}
  </div>;
}
