import {MotionLayer} from './components/MotionLayer';
import {Component,lazy,Suspense,StrictMode,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import axios from 'axios';
import App from './App';
import {get} from './api/client';
import '@fontsource-variable/inter';
import './styles.css';
import './experience.css';
const client=new QueryClient({defaultOptions:{queries:{staleTime:20000,retry:(attempt,error)=>attempt<1&&(!axios.isAxiosError(error)||!error.response||error.response.status>=500),refetchOnWindowFocus:true}}});
// Start public catalogue requests while the homepage module loads.
const cataloguePaths:Record<string,string[]>={
  '/':['/settings/public','/internships','/examinations?page=1'],
  '/internships':['/settings/public','/internships'],
  '/skill-certification':['/settings/public','/examinations?page=1'],
};
if(cataloguePaths[location.pathname]){
  for(const path of cataloguePaths[location.pathname]){
    void client.prefetchQuery({queryKey:[path],queryFn:({signal})=>get(path,signal)});
  }
}
window.addEventListener('dinterns:session-expired',()=>{
  void client.cancelQueries();
  client.clear();
  client.setQueryData(['account'],null);
});
class Boundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    return this.state.failed?<main className="container content-page"><h1>Something went wrong</h1><p>Reload the page to reconnect to DInterns.</p><button className="btn primary" onClick={()=>window.location.reload()}>Reload Page</button></main>:this.props.children;
  }
}
const Preview=import.meta.env.DEV&&location.pathname==='/loader-preview'?lazy(()=>import('./components/MotionPreview')):null;
createRoot(document.getElementById('root')!).render(<StrictMode><Boundary><QueryClientProvider client={client}><MotionLayer/>{Preview?<Suspense fallback={null}><Preview/></Suspense>:<App/>}</QueryClientProvider></Boundary></StrictMode>);

if(import.meta.env.PROD&&'serviceWorker' in navigator){
  void navigator.serviceWorker.register('/offline-worker.js').catch(()=>{});
}
