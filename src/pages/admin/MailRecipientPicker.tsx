import {useState} from 'react';
import {ChevronDown,Plus,RotateCcw,Search,X} from 'lucide-react';
import {z} from 'zod';
import {useMutation} from '@tanstack/react-query';
import {get,useData} from '../../api/client';
import {Button,Fault,Field,Loader,useDebounced} from '../../components/ui';
import type {Page} from '../../types';

export const mailEndpoint='/admin/send-mail';
export type MailOptions={
  sender?:string;
  domains:{_id:string;domainName:string}[];progress:{value:string;label:string}[];
  mailConfigured:boolean;aiConfigured:boolean;
};
export type MailRecipient={email:string;fullName:string;role?:string;_id?:string};
export type NoticeRecipient={email:string;_id:string};
const roles:Record<string,string>={student:'Student',coordinator:'College Coordinator',employee:'Employee',admin:'Admin'};
const emptyFilters={role:'',q:'',domain:'',progress:'',from:'',to:''};
const validEmail=z.email().max(254);

type PickerProps={
  onClear?:()=>void;
  onLoading:(loading:boolean)=>void;selected:string[];options?:Pick<MailOptions,'domains'|'progress'>;disabled:boolean;remove:(email:string)=>void;
} & ({notification:true;add:(users:NoticeRecipient[])=>void}|{notification?:false;add:(emails:string[])=>void});

export default function MailRecipientPicker(props:PickerProps){
  const {selected,options,disabled:locked,remove,onLoading}=props;
  const endpoint=props.notification?'/admin/notification-recipients':mailEndpoint+'/recipients';
  const [open,setOpen]=useState(false),[filters,setFilters]=useState(emptyFilters),[page,setPage]=useState(1);
  const q=useDebounced(filters.q.trim(),250);
  const dateError=Boolean(filters.from&&filters.to&&filters.from>filters.to);
  const params=new URLSearchParams({page:String(page)});
  for(const [key,value] of Object.entries({...filters,q}))if(value)params.set(key,value);
  const results=useData<Page<MailRecipient>>(endpoint+'?'+params.toString(),open&&!dateError&&q===filters.q.trim());
  const update=(key:keyof typeof emptyFilters,value:string)=>{
    setFilters(current=>({...current,[key]:value}));
    setPage(1);
  };
  const bulk=useMutation({mutationFn:async()=>{
    const url=endpoint+'?'+params+'&all=1';
    if(props.notification)props.add(await get<NoticeRecipient[]>(url));
    else props.add((await get<string[]>(url)).filter(address=>validEmail.safeParse(address).success));
  },onMutate:()=>onLoading(true),onSettled:()=>onLoading(false)});
  const disabled=locked||bulk.isPending;
  const stale=q!==filters.q.trim();
  return <section className="form-stack" aria-label="Recipients">
    <div className="actions">
      <Button type="button" variant="secondary" aria-expanded={open} aria-controls="mail-recipient-options" disabled={disabled} onClick={()=>setOpen(value=>!value)}>
        <Search size={17}/> Search and add recipients <ChevronDown size={16}/>
      </Button>
      <span>{selected.length} selected</span>
      {props.onClear&&<Button type="button" variant="secondary" disabled={disabled||!selected.length}
        onClick={props.onClear}><RotateCcw size={15}/>Reset recipients</Button>}
    </div>
    {open&&<div className="mail-picker form-stack" id="mail-recipient-options" onKeyDown={event=>{
      if(event.key==='Escape')setOpen(false);
      if(event.key==='Enter'&&event.target instanceof HTMLInputElement)event.preventDefault();
    }}>
      <Field label="Search by name or email"><input type="search" maxLength={100} value={filters.q} autoComplete="off" disabled={disabled}
        onChange={event=>update('q',event.target.value)}/></Field>
      <div className="form-grid">
        <Field label="Role"><select value={filters.role} disabled={disabled} onChange={event=>update('role',event.target.value)}>
          <option value="">All roles</option>{Object.entries(roles).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></Field>
        <Field label="Internship domain"><select value={filters.domain} disabled={disabled} onChange={event=>update('domain',event.target.value)}>
          <option value="">All domains</option>{options?.domains.map(domain=><option key={domain._id} value={domain._id}>{domain.domainName}</option>)}
        </select></Field>
        <Field label="Internship progress"><select value={filters.progress} disabled={disabled} onChange={event=>update('progress',event.target.value)}>
          <option value="">All progress</option>{options?.progress.map(stage=><option key={stage.value} value={stage.value}>{stage.label}</option>)}
        </select></Field>
        <Field label="Signup date from"><input type="date" value={filters.from} disabled={disabled} onChange={event=>update('from',event.target.value)}/></Field>
        <Field label="Signup date to"><input type="date" value={filters.to} disabled={disabled} onChange={event=>update('to',event.target.value)}/></Field>
      </div>
      {Object.values(filters).some(Boolean)&&<div><Button type="button" variant="ghost" disabled={disabled} onClick={()=>{setFilters(emptyFilters);setPage(1);}}>Clear filters</Button></div>}
      {dateError?<p className="fault" role="alert">The signup start date must be before the end date.</p>:
        stale||results.isPending?<Loader text="Finding recipients..."/>:results.error?<Fault error={results.error} retry={results.refetch}/>:
        results.data?.items.length?<>
        <div className="actions"><Button type="button" variant="secondary" disabled={disabled} busy={bulk.isPending}
          onClick={()=>bulk.mutate()}>Select all ({results.data.total})</Button>
          <small>Includes matching users on every page.</small></div>
        {bulk.error&&<Fault error={bulk.error}/>}
        <ul className="mail-picker-results">{results.data.items.map(({email,fullName,role,_id})=>{
          const inSelection=selected.includes(email);
          return <li key={email}><div><strong>{fullName}</strong>{role&&<small>{roles[role]}</small>}<span>{email}</span></div>
            <Button type="button" variant="ghost" disabled={disabled||inSelection||(props.notification?!_id:!validEmail.safeParse(email).success)}
              aria-label={inSelection?email+' already added':'Add '+email} onClick={()=>{if(props.notification){if(_id)props.add([{email,_id}]);}else props.add([email]);}}>{inSelection?'Added':<><Plus size={16}/> Add</>}</Button>
          </li>;
        })}</ul>
        <div className="actions mail-picker-paging">
          <Button type="button" variant="ghost" disabled={disabled||page===1} onClick={()=>setPage(value=>value-1)}>Previous</Button>
          <span>{results.data.total} matching users</span>
          <Button type="button" variant="ghost" disabled={disabled||page*results.data.limit>=results.data.total} onClick={()=>setPage(value=>value+1)}>Next</Button>
        </div></>:<p>No matching users.</p>}
    </div>}
    <div className="mail-selected" aria-label="Selected email addresses">
      {selected.length===0&&<span>No recipients selected.</span>}
      {selected.map(email=><span className="mail-selected-chip" key={email}>{email}
        <button className="icon-btn" type="button" disabled={disabled} aria-label={'Remove '+email} onClick={()=>remove(email)}><X size={15}/></button>
      </span>)}
    </div>
  </section>;
}
