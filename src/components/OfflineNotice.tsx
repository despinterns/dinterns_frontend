import {useEffect,useRef,useState} from 'react';
import {WifiOff} from 'lucide-react';
import {Button} from './ui';

export function OfflineNotice(){
  const dialog=useRef<HTMLDialogElement>(null);
  const [offline,setOffline]=useState(()=>!navigator.onLine);
  const [retry,setRetry]=useState(false);

  useEffect(()=>{
    const update=()=>{setOffline(!navigator.onLine);setRetry(false);};
    window.addEventListener('online',update);
    window.addEventListener('offline',update);
    update();
    return ()=>{
      window.removeEventListener('online',update);
      window.removeEventListener('offline',update);
    };
  },[]);

  useEffect(()=>{
    const popup=dialog.current;
    if(offline&&!popup?.open)popup?.showModal();
    if(!offline&&popup?.open)popup.close();
  },[offline]);

  return <dialog ref={dialog} className="connection-dialog" aria-labelledby="connection-title" aria-describedby="connection-description">
    <div className="connection-content">
      <span className="connection-icon"><WifiOff size={26} aria-hidden/></span>
      <h2 id="connection-title">No internet connection</h2>
      <p id="connection-description">Your current page is still here. Check your Wi-Fi or mobile data to reconnect.</p>
      {retry&&<p className="connection-feedback" role="status">Still offline.</p>}
      <div className="connection-actions">
        <Button type="button" onClick={()=>{
          if(navigator.onLine)setOffline(false);
          else setRetry(true);
        }}>Try again</Button>
        <Button type="button" variant="secondary" onClick={()=>{setRetry(false);dialog.current?.close();}}>Continue offline</Button>
      </div>
    </div>
  </dialog>;
}
