import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {BadgeCheck,Download,FilePenLine,RefreshCw} from 'lucide-react';
import {openPdf,request} from '../../api/client';
import {Button,Fault,Modal} from '../../components/ui';
import {day} from '../../types';
import './reissue.css';

const signature='M74 108 C106 88 113 52 99 62 C83 73 77 125 94 109 C140 73 84 60 76 80 C69 99 113 82 107 103 Q103 116 119 96 Q112 114 129 99 Q140 88 133 104 C143 113 161 67 151 72 Q143 77 141 106 Q146 114 159 96 Q157 109 169 100 Q179 88 174 107 Q189 87 186 103 Q199 96 207 102 C218 111 149 111 90 126 Q163 111 227 114';
export function Signing(){
  return <svg viewBox="0 0 320 192" className="sign-sheet" aria-hidden="true">
    <g transform="rotate(-4 150 96)">
      <rect x="48" y="23" width="226" height="158" rx="9" fill="#d69924"/>
      <rect x="46" y="18" width="226" height="158" rx="9" fill="#ffed9e"/>
      {[52,72,92,112,132,152].map(y=><path key={y} d={'M46 '+y+' h226'} stroke="#b4aa6d" opacity=".55"/>)}
      <path d="M67 18V176" stroke="#e79471"/>
      <text x="76" y="41" fill="#735318" fontSize="11" fontWeight="800" letterSpacing="2">DINTERNS</text>
      <path d={signature} fill="none" stroke="#15419b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1 1">
        <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;.86;1" dur="2s" repeatCount="indefinite"/>
      </path>
      <g className="sign-pen">
        <animateMotion path={signature} dur="2s" calcMode="linear" keyPoints="0;1;1" keyTimes="0;.86;1" repeatCount="indefinite"/>
        <g transform="rotate(34)">
          <path d="M0 0L-6 -17H6Z" fill="#df9e30"/><path d="M0 0L-2 -6H2Z" fill="#10275a"/>
          <rect x="-6" y="-85" width="12" height="69" rx="3" fill="#152e66"/>
          <path d="M-3 -80V-22" stroke="#4d75be" strokeWidth="3"/>
          <path d="M-6 -20H6M-6 -61H6M5 -79H9V-57" stroke="#f9c454" strokeWidth="3" fill="none"/>
        </g>
      </g>
    </g>
  </svg>;
}

type Props={path:string;download:string;title:string;name:string};
export function Reissue({path,download,title,name}:Props){
  const cache=useQueryClient();
  const [stage,setStage]=useState<'closed'|'confirm'|'signing'|'done'>('closed');
  const [error,setError]=useState<unknown>(),[issued,setIssued]=useState(''),[busy,setBusy]=useState(false);
  function close(){if(stage!=='signing')setStage('closed');}
  async function confirm(){
    setStage('signing');setError(null);
    try{
      const [result]=await Promise.all([request<{issueDate:string}>(path,'POST',{}),
        new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:2000))]);
      setIssued(result.issueDate);
      setStage('done');
      void cache.invalidateQueries({predicate:({queryKey})=>/^\/(student|certificates|portfolios)(\/|$)/.test(String(queryKey[0]))});
    }catch(e){setStage('confirm');setError(e);}
  }
  async function save(){
    setBusy(true);setError(null);
    try{await openPdf(download,'DInterns-'+title.replaceAll(' ','-')+'.pdf',false);}
    catch(e){setError(e);}finally{setBusy(false);}
  }
  const signing=stage==='signing',done=stage==='done';
  return <>
    <button type="button" className="reissue-link" aria-haspopup="dialog" aria-label={'Reissue '+name+' '+title} onClick={()=>{setError(null);setStage('confirm');}}>
      <RefreshCw size={14}/> Reissue
    </button>
    {stage!=='closed'&&<Modal locked={signing} title={signing?'Reissuing your document…':done?'Document reissued':'Reissue this document?'} close={close}>
      <div className="reissue-body" key={stage} role="status" aria-live="polite">
        {signing?<Signing/>:done?<BadgeCheck size={58} color="#10a579"/>:<FilePenLine size={46} color="var(--blue)"/>}
        <strong>{name} · {title}</strong>
        {signing?<p>Updating the issue date and preparing your document…</p>:done?
          <><p>Your document has been reissued successfully.</p><strong>Issued on {day(issued)}</strong></>:
          <p>The issue date will change to today’s date (IST). Your original programme dates and ID will stay the same.</p>}
        {!!error&&<Fault error={error}/>}
        {!signing&&<div className="actions">
          <Button variant="secondary" onClick={close}>{done?'Done':'Cancel'}</Button>
          {done?<Button onClick={save} busy={busy}><Download size={16}/>Download PDF</Button>:
            <Button onClick={confirm}>Confirm reissue</Button>}
        </div>}
      </div>
    </Modal>}
  </>;
}
