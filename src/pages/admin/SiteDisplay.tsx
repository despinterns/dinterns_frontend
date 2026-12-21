import {useState} from 'react';
import {metrics,type DisplayCounts} from '../../components/CommunityCounts';
import {useAction} from '../../api/client';
import {Button,Fault,Field,toast} from '../../components/ui';

export function SiteDisplay({initial,readOnly}:{initial:DisplayCounts;readOnly:boolean}){
  const [live,setLive]=useState(initial.live);
  const save=useAction(['/admin/settings','/community-counts']);
  return <section className="panel form-panel settings-panel">
    <form className="form-stack" onSubmit={event=>{
      event.preventDefault();
      const fields=new FormData(event.currentTarget);
      const body={live,...Object.fromEntries(metrics.map(([name])=>[name,Number(fields.get(name))]))};
      save.mutate({path:'/admin/settings/site-display',method:'PATCH',body},{onSuccess:()=>toast('Site display settings saved.')});
    }}>
      <h2>Site Show Data</h2>
      <label className="checkbox"><input type="checkbox" disabled={readOnly||save.isPending} checked={live} onChange={e=>setLive(e.target.checked)}/>Show live data</label>
      <p>{live?'Counts come from the database and refresh every minute. Your manual values are saved for later.':'Enter accurate homepage totals as whole numbers, such as 22000 for 22K.'}</p>
      <div className="form-grid">{metrics.map(([name,label])=>
        <Field key={name} label={label}><input name={name} type="number" min={0} max={999999999} step={1} required defaultValue={initial[name]} readOnly={readOnly||live||save.isPending}/>
        </Field>)}</div>
      <small>Live lab totals count issued Senior lab certificates. Exam and lab totals exclude test certificates.</small>
      {save.error&&<Fault error={save.error}/>}{!readOnly&&<Button type="submit" busy={save.isPending}>Save display settings</Button>}
    </form>
  </section>;
}
