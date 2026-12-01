import {useState} from 'react';
import {useAction,useData} from '../../api/client';
import {employeeAdminPages} from '../../components/Layout';
import {Badge,Button,Empty,Fault,Field,formData,Loader,Modal,PageHeading,toast,value} from '../../components/ui';

type Employee={_id:string;fullName:string;email:string;mobileNumber:string;accountStatus:string;employeePages?:string[]};
const path='/admin/employees';
const readOnlyPages=new Set(['overview','users','payments','certificates','coordinators','settings']);

export default function Employees(){
  const list=useData<Employee[]>(path);
  const [selected,setSelected]=useState<Employee|'new'|null>(null);
  return <>
    <PageHeading title="Employees">Create employee accounts and assign access to individual admin pages.</PageHeading>
    <Button onClick={()=>setSelected('new')}>Add Employee</Button>
    {list.isPending&&<Loader/>}{list.error&&<Fault error={list.error} retry={list.refetch}/>}
    {list.data&&(list.data.length?<div className="panel table-scroll"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Mobile number</th><th>Status</th><th>Admin pages</th><th>Action</th></tr></thead>
      <tbody>{list.data.map(row=><tr key={row._id}><td>{row.fullName}</td><td>{row.email}</td><td>{row.mobileNumber}</td>
        <td><Badge>{row.accountStatus}</Badge></td><td>{row.employeePages?.length??0}</td>
        <td><Button variant="secondary" onClick={()=>setSelected(row)}>Edit Access</Button></td></tr>)}</tbody>
    </table></div>:<Empty title="No employee accounts yet"/>)}
    {selected&&<EmployeeForm key={selected==='new'?'new':selected._id} employee={selected==='new'?undefined:selected} close={()=>setSelected(null)}/>}
  </>;
}

function EmployeeForm({employee,close}:{employee?:Employee;close:()=>void}){
  const action=useAction([path,'/admin/users']);
  return <Modal title={employee?'Edit Employee Access':'Add Employee'} close={close}>
    <form className="form-stack" onSubmit={event=>{
      const form=formData(event),pages=form.getAll('permission');
      const account={fullName:value(form,'fullName'),email:value(form,'email'),mobileNumber:value(form,'mobileNumber'),password:value(form,'password')};
      action.mutate({path:employee?path+'/'+employee._id:path,method:employee?'PATCH':'POST',body:employee?{pages}:{...account,pages}},
        {onSuccess:()=>{toast(employee?'Employee access updated.':'Employee created.');close();}});
    }}>
      {employee?<p>{employee.fullName} · {employee.email}</p>:<>
        <div className="form-grid">
          <Field label="Full name"><input name="fullName" required maxLength={100}/></Field>
          <Field label="Email"><input type="email" name="email" required maxLength={254}/></Field>
          <Field label="Mobile number"><input type="tel" name="mobileNumber" required maxLength={18}/></Field>
          <Field label="Initial password"><input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required/></Field>
        </div>
        <p>Use at least 12 characters with uppercase, lowercase, a number and a symbol. The employee can change it from their dashboard.</p>
      </>}
      <h3>Assigned admin pages</h3>
      <div className="form-grid">{employeeAdminPages.map(({label,path})=><label className="checkbox" key={path}>
        <input type="checkbox" name="permission" value={path} defaultChecked={employee?.employeePages?.includes(path)}/>
        {label}{readOnlyPages.has(path)?' (view only)':''}
      </label>)}</div>
      {action.error&&<Fault error={action.error}/>}
      <Button type="submit" busy={action.isPending}>{employee?'Save Access':'Create Employee'}</Button>
    </form>
  </Modal>;
}
