import {LinkedInPost} from './LinkedInPost';
import {useState} from 'react';
import {Download} from 'lucide-react';
import {openPdf} from '../api/client';
import {Button,Fault} from './ui';

export const labAwardsPath='/student/virtual-labs/awards';

export type LabAward={
  attemptId:string;domain:string;slug?:string;issuedAt:string;level?:'junior'|'senior';
  hours?:number;durationMinutes?:number;certificateId?:string;
};

export function LabCertificateDownload({award,label='Download Certificate',variant='primary'}:{
  award:LabAward;label?:string;variant?:'primary'|'secondary';
}){
  const [error,setError]=useState<unknown>(null),[busy,setBusy]=useState(false);
  const senior=award.level==='senior';
  async function download(){
    setError(null);
    setBusy(true);
    try{
      await openPdf(labAwardsPath+'/'+award.attemptId+(senior?'/senior':'')+'/pdf',
        senior?'DInterns-Virtual-Lab-Verified-Certificate.pdf':'DInterns-Virtual-Lab-Junior-Certificate.pdf');
    }catch(error){setError(error);}
    finally{setBusy(false);}
  }
  return <>
    <Button type="button" variant={variant} busy={busy} onClick={()=>void download()}><Download size={17}/> {label}</Button>
    <LinkedInPost kind={senior?"lab":"junior"} name={award.domain} id={award.certificateId}/>
    {error!=null&&<Fault error={error}/>}
  </>;
}
