import {useState} from 'react';
import {useAction,useData} from '../api/client';
import {rupees} from '../types';
import {Button,Fault,Field,Loader,Status} from './ui';

const products={
  internship:{label:'Internship Certificate',originalPaise:9900},
  skill:{label:'Skill Exam Certificate',originalPaise:2900},
  'virtual-lab':{label:'Virtual Lab Senior Access',originalPaise:4900},
} as const;
type Product=keyof typeof products;
type Rule={product:Product;label:string;originalPaise:number;taxPercent:number;commissionPercent:number};
export type CommissionSettings={payoutDay:number;rows:(Rule&{receivingPaise:number;commissionPaise:number})[]};
const settingsPath='/admin/coordinator-commission',publicPath='/coordinator-policy';

export function CommissionTable({settings}:{settings:CommissionSettings}){
  return <div className="form-stack">
    <div className="table-scroll"><table>
      <thead><tr><th>Product</th><th>Original price</th><th>Tax deduction</th><th>Receiving amount</th><th>Commission</th><th>Coordinator receives</th></tr></thead>
      <tbody>{settings.rows.map(row=><tr key={row.product}>
        <td>{row.label}</td><td>{rupees(row.originalPaise)}</td><td>{row.taxPercent}%</td>
        <td>{rupees(row.receivingPaise)}</td><td>{row.commissionPercent}%</td><td><strong>{rupees(row.commissionPaise)}</strong></td>
      </tr>)}</tbody>
    </table></div>
    {settings.rows.length===0&&<p>No commission rates are configured.</p>}
    <p>Amounts shown assume full-price purchases. Promo discounts reduce eligible earnings. Monthly payout day is {settings.payoutDay}, or the last day in shorter months.</p>
  </div>;
}

export function PublicCommissionTable(){
  const query=useData<CommissionSettings>(publicPath);
  if(query.isPending)return <Loader/>;
  if(query.error)return <Fault error={query.error} retry={query.refetch}/>;
  return query.data?<CommissionTable settings={query.data}/>:null;
}

export function CommissionSettingsPanel({readOnly=false}:{readOnly?:boolean}){
  const query=useData<CommissionSettings>(settingsPath);
  return <section className="panel form-panel form-stack">
    <h2>Monthly payouts and coordinator commission</h2>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data&&(readOnly?<CommissionTable settings={query.data}/>:<CommissionEditor settings={query.data}/>)}
  </section>;
}

function CommissionEditor({settings}:{settings:CommissionSettings}){
  const [rows,setRows]=useState<Rule[]>(settings.rows),[payoutDay,setPayoutDay]=useState(settings.payoutDay);
  const action=useAction([settingsPath,publicPath,'/coordinator','/admin/coordinators','/admin/company-payouts','/employee/payout']);
  const unused=(Object.keys(products) as Product[]).filter(product=>!rows.some(row=>row.product===product));
  const [newType,setNewType]=useState<Product|''>('');
  const update=(product:Product,patch:Partial<Rule>)=>setRows(items=>items.map(row=>row.product===product?{...row,...patch}:row));
  return <form className="form-stack" onSubmit={event=>{
    event.preventDefault();
    action.mutate({path:settingsPath,method:'PATCH',body:{payoutDay,rows:rows.map(({product,label,originalPaise,taxPercent,commissionPercent})=>
      ({product,label,originalPaise,taxPercent,commissionPercent}))}});
  }}>
    <Field label="Monthly payout day"><input type="number" min={1} max={31} step={1} required value={payoutDay}
      onChange={event=>setPayoutDay(Number(event.target.value))}/></Field>
    <p>Employees, co-founders and college coordinators can be paid only on this day each month (IST). Shorter months use their last day. Saving changes updates the schedule immediately.</p>
    {rows.map(row=>{
      const receiving=row.originalPaise-Math.round(row.originalPaise*row.taxPercent/100);
      return <fieldset className="panel form-panel form-stack" key={row.product} disabled={action.isPending}>
        <legend>{products[row.product].label}</legend>
        <div className="form-grid">
          <Field label="Display name"><input required minLength={2} maxLength={100} value={row.label}
            onChange={event=>update(row.product,{label:event.target.value})}/></Field>
          <Field label="Original price (₹)"><input type="number" required min="0.01" max="1000000" step="0.01" value={row.originalPaise/100||''}
            onChange={event=>update(row.product,{originalPaise:Math.round(Number(event.target.value)*100)})}/></Field>
          <Field label="Tax deduction (%)"><input type="number" required min={0} max={100} step="0.01" value={row.taxPercent}
            onChange={event=>update(row.product,{taxPercent:Number(event.target.value)})}/></Field>
          <Field label="Coordinator commission (%)"><input type="number" required min={0} max={100} step="0.01" value={row.commissionPercent}
            onChange={event=>update(row.product,{commissionPercent:Number(event.target.value)})}/></Field>
        </div>
        <p>Receiving amount <strong>{rupees(receiving)}</strong> · Coordinator receives <strong>{rupees(Math.round(receiving*row.commissionPercent/100))}</strong></p>
        <div className="actions"><Button type="button" variant="ghost" onClick={()=>setRows(items=>items.filter(item=>item.product!==row.product))}>Remove rate</Button></div>
      </fieldset>;
    })}
    {unused.length>0&&<div className="actions">
      <select aria-label="Product to add" value={newType} onChange={event=>setNewType(event.target.value as Product|'')}>
        <option value="">Select a product</option>{unused.map(product=><option key={product} value={product}>{products[product].label}</option>)}
      </select>
      <Button type="button" variant="secondary" disabled={!newType||action.isPending} onClick={()=>{
        if(!newType||!unused.includes(newType))return;
        setRows(items=>[...items,{product:newType,...products[newType],taxPercent:0,commissionPercent:10}]);
        setNewType('');
      }}>Add product</Button>
    </div>}
    {action.error&&<Fault error={action.error}/>}
    {action.isSuccess&&<Status>Monthly payout day and commission settings saved.</Status>}
    <div className="actions"><Button type="submit" busy={action.isPending}>Save payout settings</Button></div>
  </form>;
}
