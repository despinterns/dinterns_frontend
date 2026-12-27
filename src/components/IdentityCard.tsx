import {startMotion} from "./motion";
import {useEffect,useRef,useState} from 'react';
import {Camera,Copy,Download} from 'lucide-react';
import {useQuery} from '@tanstack/react-query';
import {get,useData} from '../api/client';
import {day,initials,type Account} from '../types';
import {Button,Fault,Loader,Modal,toast} from './ui';
import './identity.css';

const palettes={
  Cobalt:['#0b1e53','#174bd6','#65ceff'],
  Lagoon:['#072d43','#006d77','#68efcc'],
  Iris:['#221550','#6235cd','#dfaaff']
};
type CardData={kind:'Student'|'Employee'|'Admin';user:Pick<Account,'fullName'|'createdAt'>&{email?:string};code:string;college?:string};
type Props=CardData&{close:()=>void};
async function loadImage(src:string){
  const image=new Image();
  image.src=src;
  await image.decode();
  return image;
}

function paint(canvas:HTMLCanvasElement,props:CardData,theme:keyof typeof palettes,logo:HTMLImageElement,qr:HTMLImageElement,photo?:HTMLImageElement){
  const c=canvas.getContext('2d')!;
  const {kind,user,code,college}=props;
  const [navy,accent,light]=palettes[theme];
  const detail=kind!=='Student'?(user.email??''):college||'DInterns Learning Community';
  const gradient=c.createLinearGradient(0,0,1500,500);
  gradient.addColorStop(0,navy);gradient.addColorStop(1,accent);
  function rect(x:number,y:number,w:number,h:number,r:number,color:string|CanvasGradient){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function text(value:string,x:number,y:number,size:number,color:string,width:number,weight=700){
    c.fillStyle=color;
    do{c.font=weight+' '+size--+'px "Inter",Arial,sans-serif';}
    while(size>22&&c.measureText(value).width>width);
    c.fillText(value,x,y,width);
  }
  rect(0,0,1500,900,0,'#f5f8ff');
  rect(0,0,1500,280,0,gradient);
  c.save();c.beginPath();c.rect(0,0,1500,280);c.clip();
  for(let i=0;i<20;i++){
    c.beginPath();c.moveTo(430+i*24,310);c.bezierCurveTo(840+i*16,185,685+i*23,35,1120+i*25,-40);
    c.lineWidth=2;c.strokeStyle=light+'55';c.stroke();
  }
  c.restore();
  rect(65,58,117,117,59,'white');c.drawImage(logo,65,58,117,117);
  text('DInterns',210,122,68,'white',380,800);
  text('D E S P E R A T E   I N T E R N S',213,163,21,light,400);
  rect(1090,77,342,82,41,'#ffffff');
  c.textAlign='center';text(kind.toUpperCase()+' ID',1261,130,33,navy,292);c.textAlign='left';
  rect(62,214,1376,532,38,'white');
  rect(110,274,300,358,28,gradient);
  if(photo){
    const scale=Math.max(300/photo.width,358/photo.height);
    c.save();c.clip();c.drawImage(photo,260-photo.width*scale/2,453-photo.height*scale/2,photo.width*scale,photo.height*scale);c.restore();
  }else{
    c.textAlign='center';text(initials(user.fullName),260,493,114,'white',250);c.textAlign='left';
  }
  rect(110,661,300,7,4,light);
  text(user.fullName,465,358,63,navy,902,800);
  text(detail,465,421,36,'#485c78',900,500);
  rect(465,464,900,2,0,'#e1e8f3');
  text(kind.toUpperCase()+' NUMBER',465,533,25,accent,600);
  text(code,465,590,44,navy,585);
  text('JOINED',465,673,25,accent,160);
  text(day(user.createdAt),605,674,32,navy,420);
  c.imageSmoothingEnabled=false;c.drawImage(qr,1112,480,240,240);c.imageSmoothingEnabled=true;
  text('dinterns.online',75,835,35,navy,450);
  c.textAlign='right';text('Scan QR to verify this ID',1425,835,30,'#485c78',800,500);c.textAlign='left';
  rect(0,878,1500,22,0,gradient);
}

async function saveCard(canvas:HTMLCanvasElement,name:string,stop=startMotion("card")){
  const link=document.createElement('a');
  link.download=name+'.png';
  try{link.href=canvas.toDataURL();}
  catch(error){stop();throw error;}
  await new Promise<void>(resolve=>{
    const fallback=window.setTimeout(resolve,4200);
    stop(()=>{clearTimeout(fallback);resolve();});
  });
  link.click();
}

export function AdminIdDownload({id}:{id:string}){
  const [busy,setBusy]=useState(false);
  async function download(){
    setBusy(true);
    const stop=startMotion("card");
    try{
      const card=await get<CardData&{qr:string}>('/admin/users/'+id+'/card');
      const [logo,qr]=await Promise.all([loadImage('/logo.png'),loadImage(card.qr),document.fonts.ready]);
      const canvas=document.createElement('canvas');
      canvas.width=1500;canvas.height=900;
      paint(canvas,card,card.kind==='Student'?'Cobalt':'Lagoon',logo,qr);
      await saveCard(canvas,'DInterns-'+card.kind+'-'+card.code,stop);
    }catch{stop();toast('Could not download the ID card. Refresh the account and try again.','error');}
    finally{setBusy(false);}
  }
  return <Button type="button" variant="secondary" busy={busy} onClick={download}>
    {!busy&&<Download size={16}/>}Download ID card
  </Button>;
}

export function MyIdentityCard({close,accountId}:{accountId:string;close:()=>void}){
  const card=useQuery({queryKey:['/account/card',accountId],gcTime:0,
    queryFn:({signal})=>get<CardData&{qr:string}>('/account/card',signal)});
  if(!card.data)return <Modal title="My ID card" close={close}>
    {card.error?<Fault error={card.error} retry={card.refetch}/>:<Loader text="Loading your ID…"/>}
  </Modal>;
  return <CardView {...card.data} close={close} card={card}/>;
}

export function IdentityCard(props:Props){
  const card=useData<{qr:string}>(props.kind==='Student'?'/student/dashboard/card':'/employee/card');
  return <CardView {...props} card={card}/>;
}

function CardView(props:Props&{card:{data:{qr:string}|undefined;error:Error|null}}){
  const {kind,user,code,college,close,card}=props;
  const canvas=useRef<HTMLCanvasElement>(null),file=useRef<HTMLInputElement>(null);
  const [theme,setTheme]=useState<keyof typeof palettes>(kind==='Student'?'Cobalt':'Lagoon');
  const [photo,setPhoto]=useState<File>();
  const [ready,setReady]=useState(false),[error,setError]=useState<unknown>();
  useEffect(()=>{
    if(!card.data)return;
    const url=photo?URL.createObjectURL(photo):undefined;
    let cancelled=false;
    setReady(false);setError(undefined);
    Promise.all([loadImage('/logo.png'),loadImage(card.data.qr),url?loadImage(url):undefined,document.fonts.ready])
      .then(([logo,qr,portrait])=>{
        if(cancelled||!canvas.current)return;
        paint(canvas.current,{kind,user,code,college},theme,logo,qr,portrait);
        setReady(true);
      }).catch(()=>{if(!cancelled)setError(new Error('Could not render your ID. Check your image or reopen the card.'));});
    return ()=>{cancelled=true;if(url)URL.revokeObjectURL(url);};
  },[card.data,photo,theme,user,kind,code,college]);
  const [printing,setPrinting]=useState(false);
  async function download(){
    if(!ready||printing||!canvas.current)return;
    setPrinting(true);
    try{await saveCard(canvas.current,'DInterns-'+kind+'-ID');}
    catch{toast('Could not download the ID card. Please try again.','error');}
    finally{setPrinting(false);}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(code);toast(kind+' ID copied.');}
    catch{toast('Select and copy your ID number below the card.','info');}
  }
  return <Modal title={kind+' ID'} close={close}>
    <div className="identity-tools">
      <canvas ref={canvas} width={1500} height={900} hidden={!ready} role="img" aria-label={[kind+' ID',user.fullName,kind==='Student'?college:user.email,code,'Joined '+day(user.createdAt)].join(', ')}/>
      {!ready&&!error&&!card.error&&<Loader text="Preparing your ID…"/>}
      {!!(error||card.error)&&<Fault error={error||card.error}/>}
      <div className="identity-row">
        <div role="group" aria-label="Card colour">{(Object.keys(palettes) as (keyof typeof palettes)[]).map(key=>
          <button key={key} className="identity-tone" aria-label={key} aria-pressed={theme===key} style={{background:palettes[key][1]}} onClick={()=>setTheme(key)}/>)}</div>
        <input ref={file} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
          const image=e.target.files?.[0];e.target.value='';
          if(!image)return;
          if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>5242880){
            toast('Choose a JPG, PNG or WebP up to 5 MB.','warning');return;
          }
          setPhoto(image);
        }}/>
        <div><Button variant="secondary" onClick={()=>file.current?.click()}><Camera size={17}/>{photo?'Change photo':'Add photo'}</Button>
          {photo&&<Button variant="ghost" onClick={()=>setPhoto(undefined)}>Remove</Button>}</div>
      </div>
      <small>Scan the QR to verify your name, ID and joining date on DInterns. Your photo stays on this device.</small>
      <div className="identity-row"><div><code>{code}</code><button className="icon-btn" aria-label="Copy ID number" onClick={copy}><Copy size={17}/></button></div>
        <Button busy={printing} disabled={!ready||printing} onClick={download}><Download size={17}/>Download ID card</Button></div>
    </div>
  </Modal>;
}
