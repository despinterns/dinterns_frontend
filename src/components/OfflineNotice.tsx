import {createElement,useEffect,useRef,useState} from 'react';

export function OfflineNotice(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [visible,setVisible]=useState(()=>!navigator.onLine);
  useEffect(()=>{
    const show=()=>setVisible(true);
    window.addEventListener('offline',show);
    if(!navigator.onLine)show();
    return ()=>window.removeEventListener('offline',show);
  },[]);
  useEffect(()=>{
    const popup=dialog.current;
    if(visible&&!popup?.open)popup?.showModal();
  },[visible]);

  return <dialog ref={dialog} className="connection-dialog" aria-label="Internet connection" onClose={()=>setVisible(false)}>
    {visible&&createElement('offline-page')}
  </dialog>;
}
