import {Component,type ReactNode} from 'react';

function moduleLoadFailed(error:unknown){
  return error instanceof Error&&/failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload css/i.test(error.message);
}

async function reloadUpdatedPage(signal:AbortSignal){
  const entrySelector='script[type="module"][src]';
  const entry=document.querySelector(entrySelector)?.getAttribute('src');
  const retryKey='dinterns:stale-entry';
  if(!entry||sessionStorage.getItem(retryKey)===entry)return;

  const response=await fetch(window.location.href,{cache:'no-store',signal});
  if(!response.ok)return;
  const html=new DOMParser().parseFromString(await response.text(),'text/html');
  const currentEntry=html.querySelector(entrySelector)?.getAttribute('src');
  if(!signal.aborted&&currentEntry&&currentEntry!==entry){
    sessionStorage.setItem(retryKey,entry);
    window.location.reload();
  }
}

export class PageErrorBoundary extends Component<{children:ReactNode},{failure:'load'|'render'|null}>{
  state:{failure:'load'|'render'|null}={failure:null};
  private recovery?:AbortController;

  static getDerivedStateFromError(error:unknown){
    return {failure:moduleLoadFailed(error)?'load':'render'};
  }

  componentDidCatch(error:unknown){
    if(!moduleLoadFailed(error))return;
    this.recovery?.abort();
    this.recovery=new AbortController();
    void reloadUpdatedPage(this.recovery.signal).catch(()=>{});
  }

  componentWillUnmount(){
    this.recovery?.abort();
  }

  render(){
    if(!this.state.failure)return this.props.children;
    return <section className="container content-page" role="alert">
      <h1>This page couldn’t load</h1>
      <p>{this.state.failure==='load'?'The page files couldn’t be downloaded. Reload this page or open another section.':'An error occurred while displaying this section. Reload this page or open another section.'}</p>
      <button className="btn primary" onClick={()=>window.location.reload()}>Reload page</button>
    </section>;
  }
}
