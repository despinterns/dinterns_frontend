import {useState,useSyncExternalStore} from 'react';
import {MonitorDown} from 'lucide-react';
import {Modal,toast} from './ui';

type InstallPrompt=Event&{
  prompt():Promise<void>;
  userChoice:Promise<{outcome:'accepted'|'dismissed'}>;
};

let installPrompt:InstallPrompt|null=null;
let installed=false;
const installListeners=new Set<()=>void>();
const displayMode=window.matchMedia('(display-mode: standalone)');
const standalone=()=>displayMode.matches||(navigator as Navigator&{standalone?:boolean}).standalone===true;
const refreshInstall=()=>installListeners.forEach(listener=>listener());
function subscribe(listener:()=>void){
  installListeners.add(listener);
  return ()=>{installListeners.delete(listener);};
}
function installState(){
  if(standalone())return 'standalone';
  if(installed)return 'installed';
  return installPrompt?'ready':'manual';
}

window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt=event as InstallPrompt;
  refreshInstall();
});
window.addEventListener('appinstalled',()=>{
  installed=true;
  installPrompt=null;
  refreshInstall();
});

const zoomOptions=[75,80,90,100,110,125];
const zoomKey='dinterns.app.zoom';
function readZoom(){
  try{
    const value=Number(localStorage.getItem(zoomKey));
    return zoomOptions.includes(value)?value:90;
  }catch{return 90;}
}
function applyZoom(value:number){
  document.documentElement.style.setProperty('--site-scale',String(value/100));
}
function syncDisplayMode(){
  if(standalone())applyZoom(readZoom());
  else document.documentElement.style.removeProperty('--site-scale');
  refreshInstall();
}
syncDisplayMode();
displayMode.addEventListener?.('change',syncDisplayMode);

export function InstallApp(){
  const state=useSyncExternalStore(subscribe,installState);
  const [showHelp,setShowHelp]=useState(false);
  const [prompting,setPrompting]=useState(false);
  const [zoom,setZoom]=useState(readZoom);

  async function install(){
    const prompt=installPrompt;
    if(!prompt){setShowHelp(true);return;}
    installPrompt=null;
    refreshInstall();
    setPrompting(true);
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted'){
        installed=true;
        refreshInstall();
        toast('DInterns app installed.');
      }
    }catch{setShowHelp(true);}
    finally{setPrompting(false);}
  }

  if(state==='standalone')return <select className="app-zoom" aria-label="App zoom" value={zoom} onChange={event=>{
    const value=Number(event.target.value);
    setZoom(value);
    applyZoom(value);
    try{localStorage.setItem(zoomKey,String(value));}catch{/* Keep the selected zoom for this session. */}
  }}>{zoomOptions.map(value=><option value={value} key={value}>{value}%</option>)}</select>;
  if(state==='installed')return null;
  return <>
    <button className="btn secondary install-app-button" type="button" disabled={prompting}
      aria-label="Install DInterns app" title="Install DInterns app" onClick={()=>void install()}>
      <MonitorDown size={19} aria-hidden/><span>Install App</span>
    </button>
    {showHelp&&<Modal title="Install DInterns" close={()=>setShowHelp(false)}>
      <div className="form-stack">
        <p>Open DInterns in its own window from your desktop or app launcher.</p>
        <ul className="app-install-steps">
          <li><strong>Chrome or Edge on desktop.</strong> Select the install icon in the address bar. If it is hidden, look for the install option in the browser menu.</li>
          <li><strong>Safari on Mac.</strong> Choose File, then Add to Dock.</li>
          <li><strong>On a phone.</strong> Open the browser menu or Share menu and look for Add to Home Screen.</li>
        </ul>
      </div>
    </Modal>}
  </>;
}
