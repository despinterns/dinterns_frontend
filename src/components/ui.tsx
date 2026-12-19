import {useEffect,useRef,useState,type ReactNode,type ButtonHTMLAttributes,type FormEvent} from 'react';
import {AlertCircle,CheckCircle2,FolderOpen,LoaderCircle,X} from 'lucide-react';
import {Link} from 'react-router-dom';
import {errorText} from '../api/client';
import {type Page} from '../types';

export function Brand({light=false}:{light?:boolean}){
  return <Link to="/" className={'brand'+(light?' light':'')} aria-label="DInterns home"><img src="/logo.png" alt="" width="42" height="42"/><span><strong>DInterns</strong><small>DESPERATE INTERNS</small></span></Link>;
}
export function Button({variant='primary',busy,children,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'secondary'|'ghost'|'danger';busy?:boolean}){
  return <button {...props} className={'btn '+variant+' '+className} disabled={props.disabled||busy}>{busy&&<LoaderCircle size={17} className="spin" aria-hidden/>}{children}</button>;
}
export function Loader({text='Connecting to DInterns…'}:{text?:string}){return <div role="status" className="loading" aria-label={text}><div aria-hidden="true"><i/><i/><i/></div><small>{text}</small></div>;}
export function Skeleton({count=3}:{count?:number}){return <div className="card-grid" role="status" aria-label="Loading">{Array.from({length:count},(_,i)=><div className="skeleton" key={i}/>)}</div>;}
export function Fault({error,retry}:{error:unknown;retry?:()=>unknown}){
  return <div className="fault" role="alert"><AlertCircle size={19}/><span>{errorText(error)}</span>{retry&&<Button variant="ghost" type="button" onClick={()=>retry()}>Retry</Button>}</div>;
}
export function Empty({title,children}:{title:string;children?:ReactNode}){
  return <div className="empty"><span className="icon-tile"><FolderOpen size={21}/></span><strong>{title}</strong>{children&&<div>{children}</div>}</div>;
}
export function PageHeading({title,children}:{title:string;children?:ReactNode}){
  return <header className="page-heading"><h1>{title}</h1>{children&&<p>{children}</p>}</header>;
}
export function Badge({children,kind}:{children:ReactNode;kind?:string}){
  const key=kind||String(children);
  const color=/approved|issued|active|paid|completed|available|verified|resolved/i.test(key)&&!/inactive|unpaid/i.test(key)?'green':/rejected|revoked|failed|suspended|closed|refunded/i.test(key)?'red':/pending|review|revision|progress/i.test(key)?'amber':'blue';
  return <span className={'badge '+color}>{children}</span>;
}
export function Field({label,children,error}:{label:string;children:ReactNode;error?:string}){
  return <label className="field"><span>{label}</span>{children}{error&&<small className="field-error">{error}</small>}</label>;
}
export function Modal({title,children,close,side=false}:{title:string;children:ReactNode;close:()=>void;side?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const node=dialog.current;node?.showModal();return ()=>node?.close();},[]);
  return <dialog ref={dialog} className={side?'side-panel':undefined} aria-label={title} onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <div className="dialog-body">
      <header><h2>{title}</h2><button className="icon-btn" type="button" onClick={close} aria-label="Close"><X size={21}/></button></header>{children}
    </div>
  </dialog>;
}
export function Pagination({page,change}:{page:Page<unknown>;change:(value:number)=>void}){
  const pages=Math.max(1,Math.ceil(page.total/page.limit));
  if(pages===1)return null;
  return <nav className="pagination" aria-label="Pagination"><Button variant="secondary" disabled={page.page===1} onClick={()=>change(page.page-1)}>Previous</Button><span>Page {page.page} of {pages}</span><Button variant="secondary" disabled={page.page>=pages} onClick={()=>change(page.page+1)}>Next</Button></nav>;
}
export function useDebounced(value:string,delay=240){
  const [debounced,setDebounced]=useState(value);
  useEffect(()=>{const handle=setTimeout(()=>setDebounced(value),delay);return ()=>clearTimeout(handle);},[value,delay]);
  return debounced;
}
export function formData(event:FormEvent<HTMLFormElement>){event.preventDefault();return new FormData(event.currentTarget);}
export const value=(data:FormData,key:string)=>String(data.get(key)??'');
export function toast(message:string){window.dispatchEvent(new CustomEvent('dinterns:toast',{detail:message}));}
export function ToastRegion(){
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let timer:number|undefined;
    function display(event:Event){
      setMessage((event as CustomEvent<string>).detail);
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>setMessage(''),4200);
    }
    window.addEventListener('dinterns:toast',display);
    return ()=>{window.removeEventListener('dinterns:toast',display);window.clearTimeout(timer);};
  },[]);
  return <div className="toast-region" aria-live="polite">{message&&<Status>{message}<button type="button" aria-label="Dismiss message" onClick={()=>setMessage('')}><X size={17}/></button></Status>}</div>;
}
export function Status({children}:{children:ReactNode}){return <div className="success" role="status"><CheckCircle2 size={19}/>{children}</div>;}
export function EmailPromotionsNote(){return <small>The email may appear in your Promotions tab.</small>;}

export function useConfirmation(){
  const [request,setRequest]=useState<{title:string;message:string;accept:()=>void}>();
  function ask(title:string,message:string,accept:()=>void){setRequest({title,message,accept});}
  const cancel=()=>setRequest(undefined);
  const dialog=request&&<Modal title={request.title} close={cancel}>
    <p>{request.message}</p>
    <div className="actions">
      <Button type="button" variant="secondary" onClick={cancel}>Cancel</Button>
      <Button type="button" onClick={()=>{cancel();request.accept();}}>Confirm</Button>
    </div>
  </Modal>;
  return {ask,dialog};
}
