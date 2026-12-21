import {useLayoutEffect} from 'react';
import {useLocation} from 'react-router-dom';

// Mount beside the outlet so lazy routes animate when their content is ready.
export function PageTransition(){
  const {pathname}=useLocation();
  useLayoutEffect(()=>{
    const main=document.querySelector('main#main,main#dashboard-main,main#portfolio-main');
    if(!main || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animation=main.animate?.([
      {opacity:.45,transform:'translateY(10px)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:250,easing:'cubic-bezier(.2,.8,.2,1)'});
    return ()=>animation?.cancel();
  },[pathname]);
  return null;
}
