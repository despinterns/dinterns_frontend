import {useId,useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,ArrowDownRight,Award,CalendarDays,ChevronRight,ClipboardList,Clock3,CreditCard,FolderCheck,GraduationCap,Headset,UsersRound} from 'lucide-react';
import {useData} from '../../api/client';
import {Badge,Empty,Fault,Loader,Modal} from '../../components/ui';
import {day,rupees} from '../../types';
import './overview.css';

type Point={_id:string;label?:string;value:number};
type Mode='live'|'test';
type Report={paymentMode:Mode;month:string;stats:OverviewCard[];charts:Record<string,Point[]>;trends?:{users:Point[];applications:Point[];active:Point[]}};
type Interval='Daily'|'Weekly'|'Monthly';
const format=(n:number)=>n.toLocaleString('en-IN',{maximumFractionDigits:1});
const money=(n:number)=>rupees(Math.round(n*100));
const dateKey=(date:Date)=>date.toISOString().slice(0,10);
const label=(key:string)=>new Date(key+'T00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const monthLabel=(key:string)=>new Date(key+'-01T00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
function calendar(month:string,today:string,interval:Interval){
  const all=month==='all',end=new Date(today+'T00:00Z');
  if(interval==='Monthly'&&all)return Array.from({length:12},(_,i)=>dateKey(new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()-11+i,1))).slice(0,7));
  const start=all?end.getTime()-(interval==='Weekly'?83:29)*86400000:Date.parse(month+'-01T00:00Z');
  const last=all?end.getTime():Math.min(end.getTime(),Date.UTC(new Date(start).getUTCFullYear(),new Date(start).getUTCMonth()+1,0));
  return Array.from({length:Math.floor((last-start)/86400000)+1},(_,i)=>dateKey(new Date(start+i*86400000)));
}
function values(rows:Point[]=[],keys:string[]){
  const map=new Map(rows.map(row=>[row._id,row.value]));
  return keys.map(k=>map.get(k)??0);
}
const sum=(data:number[])=>data.reduce((a,b)=>a+b,0);
function curve(data:number[],max=Math.max(1,...data)){
  const y=(n:number)=>98-96*n/max;
  if(data.length===1)return 'M0 '+y(data[0])+' H100';
  const dx=100/(data.length-1);
  return data.map((n,i)=>i?'C'+[(i-.65)*dx,y(data[i-1]),(i-.35)*dx,y(n),i*dx,y(n)].join(' '):'M0 '+y(n)).join(' ');
}
function Trend({data,all}:{data:number[];all:boolean}){
  const n=all?1:Math.min(7,Math.floor(data.length/2));
  const previous=sum(data.slice(-2*n,-n)),now=sum(data.slice(-n));
  const difference=previous?(now-previous)/previous*100:null;
  const hint=all?'This month vs last month':'Latest '+n+' days vs preceding '+n+' days';
  return <div className="ov-trend">
    <span title={n?hint:'No previous day in this period'} className={difference!==null&&difference<0?'negative':''}>
    {difference===null||!n?<small>{!n?'First day':now?'New activity':'No change'}</small>:<>{difference<0?<ArrowDownRight size={17}/>:<ArrowUpRight size={17}/>}{difference>0?'+':''}{format(difference)}%</>}
    </span>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={curve(data)} fill="none" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="2.2"/></svg>
  </div>;
}
function Activity({report,today}:{report:Report;today:string}){
  const all=report.month==='all';
  const [interval,setInterval]=useState<Interval>(all?'Monthly':'Daily');
  const [hover,setHover]=useState<number|null>(null);
  const id=useId().replace(/:/g,'');
  const keys=calendar(report.month,today,interval);
  const monthly=interval==='Monthly';
  const users=values(monthly?report.trends?.users:report.charts['Daily registrations'],keys);
  const apps=values(monthly?report.charts['Monthly applications']:report.trends?.applications??report.charts['Daily applications'],keys);
  const size=interval==='Weekly'?7:1;
  const points=keys.flatMap((k,i)=>i%size?[]:[{label:monthly?monthLabel(k):label(k),a:sum(users.slice(i,i+size)),b:sum(apps.slice(i,i+size))}]);
  const max=4*Math.ceil(Math.max(1,...points.flatMap(p=>[p.a,p.b]))/4);
  const current=hover===null?null:points[hover];
  const tickCount=Math.min(4,points.length);
  const ticks=new Set(Array.from({length:tickCount},(_,i)=>Math.round(i*(points.length-1)/Math.max(1,tickCount-1))));
  return <section className="ov-box ov-activity">
    <header><h2>Student activity</h2><div className="ov-key"><span>Registrations</span><span>Applications</span></div>
      <select aria-label="Activity interval" value={interval} onChange={e=>{setHover(null);setInterval(e.target.value as Interval);}}>
        <option>Daily</option><option>Weekly</option>{all&&<option>Monthly</option>}
      </select>
    </header>
    <div className="ov-plot">
      {[0,1,2,3,4].map(i=><div className="ov-gridline" key={i} style={{top:(2+i*24)+'%'}}><span>{format(max-i*max/4)}</span></div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#3182ff" stopOpacity=".24"/><stop offset="1" stopColor="#3182ff" stopOpacity=".02"/></linearGradient></defs>
        <path d={curve(points.map(p=>p.a),max)+' L100 100 H0 Z'} fill={'url(#'+id+')'}/>
        {(['a','b'] as const).map(key=><path key={key} d={curve(points.map(p=>p[key]),max)} stroke={key==='a'?'var(--blue)':'#09b49b'} strokeWidth="2.6" vectorEffect="non-scaling-stroke" fill="none"/>)}
      </svg>
      {points.map((p,i)=>{
        const x=points.length===1?50:i*100/(points.length-1);
        return <button key={i} type="button" className="ov-point" style={{left:x+'%',width:100/Math.max(1,points.length-1)+'%'}}
          aria-label={p.label+', '+p.a+' registrations, '+p.b+' applications'} onFocus={()=>setHover(i)} onBlur={()=>setHover(null)} onPointerEnter={()=>setHover(i)} onPointerLeave={()=>setHover(null)} onClick={()=>setHover(i)}>
          {ticks.has(i)&&<span>{p.label}</span>}
        </button>;
      })}
      {current&&<div className="ov-tip" style={(hover??0)>points.length/2?{left:0}:{right:0}}>{interval==='Weekly'?'Week of ':''}{current.label}<br/>Registrations · {current.a}<br/>Applications · {current.b}</div>}
    </div>
  </section>;
}
function Ranking({title,rows}:{title:string;rows:Point[]}){
  const [more,toggle]=useState(false);
  return <section className="ov-box ov-rank"><header><h2>{title}</h2>{rows.length>4&&<button onClick={()=>toggle(!more)} aria-expanded={more}>{more?'Show less':'View all →'}</button>}</header>
    {!rows.length&&<p>No activity in this period.</p>}
    {rows.slice(0,more?rows.length:4).map(r=><div key={r._id}><span>{r.label??r._id}</span><div><i style={{width:100*r.value/Math.max(1,...rows.map(v=>v.value))+'%'}}/></div><strong>{format(r.value)}</strong></div>)}
  </section>;
}
function Recent({card,params,open}:{card:OverviewCard;params:string;open:()=>void}){
  const query=useData<OverviewRecord[]>('/admin/dashboard/'+card.id+'?'+params,true,60000);
  return <section className="ov-box ov-recent"><header><h2>{card.id==='users'?'Recent registrations':'Recent payments'}</h2><button onClick={open}>Latest 10 →</button></header>
    {query.isPending&&<Loader/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data?.length===0&&<p>No records in this period.</p>}
    {query.data?.slice(0,5).map(r=><Link key={r.id} to={r.href}><span><b>{r.title}</b><small>{r.subtitle}</small></span><span>{r.amountInPaise!==undefined&&<b>{rupees(r.amountInPaise)}</b>}<small>{r.date&&day(r.date)}</small></span></Link>)}
  </section>;
}

type OverviewCard={id:string;label:string;value:number;canView:boolean};
type OverviewRecord={id:string;title:string;subtitle?:string;status?:string;date?:string;href:string;amountInPaise?:number;rating?:number};
function OverviewDetails({card,mode,month,close}:{card:OverviewCard;mode:'live'|'test';month:string;close:()=>void}){
  const query=useData<OverviewRecord[]>('/admin/dashboard/'+card.id+'?'+new URLSearchParams({paymentMode:mode,month}));
  return <Modal side title={card.label} close={close}>
    {query.isPending&&<Loader text="Loading recent records…"/>}{query.error&&<Fault error={query.error} retry={query.refetch}/>}
    {query.data?.length===0&&<Empty title="No matching records"/>}
    {Boolean(query.data?.length)&&<><p>Showing the {query.data!.length} most recent records.</p>
      <ul className="overview-records">{query.data!.map(row=><li className="overview-record" key={row.id}>
        <div className="actions"><strong>{row.title}</strong>{row.amountInPaise!==undefined&&<strong>{rupees(row.amountInPaise)}</strong>}{row.rating!==undefined&&<strong>{row.rating} / 5</strong>}</div>
        {row.subtitle&&<p>{row.subtitle}</p>}
        <div className="actions">{row.status&&<Badge>{row.status}</Badge>}{row.date&&<time dateTime={row.date}>{day(row.date)}</time>}</div>
        <div><Link className="btn ghost" to={row.href}>View {row.href==='/admin/reviews'?'reviews':'details'}</Link></div>
      </li>)}</ul>
    </>}
  </Modal>;
}
const highlight=['revenue','users','active-interns','certificates-issued'];
const queue=['pending-applications','pending-submissions','support'];
const icons=[CreditCard,UsersRound,GraduationCap,Award];
const queueIcons=[ClipboardList,FolderCheck,Headset];

export function AdminOverview(){
  const [mode,setMode]=useState<Mode>('live');
  const today=dateKey(new Date(Date.now()+330*60000));
  const current=today.slice(0,7);
  const [month,setMonth]=useState(current);
  const [selected,setSelected]=useState<OverviewCard|null>(null);
  const all=month==='all';
  const params=new URLSearchParams({paymentMode:mode,month}).toString();
  const q=useData<Report>('/admin/dashboard?'+params,true,30000);
  const report=q.data?.paymentMode===mode&&q.data.month===month?q.data:undefined;
  return <div className="overview">
    <div className="ov-heading">
      <div><h1>Admin Overview</h1><p>Track student activity, revenue and pending work.</p></div>
      <div className="ov-filters">
        <label><i className={mode}/><select aria-label="Payment reporting mode" value={mode} onChange={e=>setMode(e.target.value as Mode)}><option value="live">Live payments</option><option value="test">Test payments</option></select></label>
        <label><CalendarDays size={17}/><select aria-label="Reporting period" value={all?'all':'month'} onChange={e=>setMonth(e.target.value==='all'?'all':current)}><option value="all">All months</option><option value="month">Specific month</option></select></label>
        {!all&&<input aria-label="Reporting month (IST)" type="month" min="2000-01" max={current} value={month} onChange={e=>{if(e.target.value&&e.target.validity.valid)setMonth(e.target.value);}}/>}
      </div>
    </div>
    {q.isPending&&<Loader/>}{q.error&&<Fault error={q.error} retry={q.refetch}/>}
    {report&&<ReportBody report={report} key={params} today={today} params={params} select={setSelected}/>}
    {selected&&<OverviewDetails card={selected} mode={mode} month={month} close={()=>setSelected(null)}/>}
  </div>;
}

function ReportBody({report,today,params,select}:{report:Report;today:string;params:string;select:(c:OverviewCard)=>void}){
  const {stats,charts,trends,month}=report;
  const all=month==='all',test=report.paymentMode==='test';
  const cards=new Map(stats.map(c=>[c.id,c]));
  const keys=calendar(month,today,all?'Monthly':'Daily');
  const revenue=Object.entries(charts).find(([title])=>title.includes('revenue'))?.[1]??[];
  const series=[revenue,trends?.users??charts['Daily registrations'],trends?.active,charts['Certificates issued']];
  const decisions=['approved','pending','rejected'].map((key,i)=>({card:cards.get(key+'-applications'),key,color:['#1662ef','#ffb62c','#ff7268'][i]}));
  const total=cards.get('applications')?.value??0;
  let angle=0;
  const stops=decisions.map(({card,color})=>{
    const start=angle;
    angle+=360*(card?.value??0)/Math.max(1,total);
    return color+' '+start+'deg '+angle+'deg';
  });
  function tile(card:OverviewCard,cls:string,children:ReactNode){
    return card.canView?<button type="button" key={card.id} className={cls} aria-haspopup="dialog" onClick={()=>select(card)}>{children}</button>:<div key={card.id} className={cls}>{children}</div>;
  }
  const [showAll,toggle]=useState(false);
  const issued=charts['Certificates issued']??[];
  const periods=Array.from(new Set([...keys,...revenue.map(r=>r._id),...issued.map(r=>r._id)])).sort();
  const incomeByPeriod=new Map(revenue.map(r=>[r._id,r.value]));
  const issuedByPeriod=new Map(issued.map(r=>[r._id,r.value]));
  const aggregate=stats.filter(c=>!highlight.includes(c.id)&&!queue.includes(c.id)&&!c.id.endsWith('-applications'));
  return <>
    <div className="ov-highlights">{highlight.map((id,i)=>{
      const card=cards.get(id),Icon=icons[i];
      if(!card)return null;
      const label=test&&id==='revenue'?'Test payment value':card.label;
      return tile({...card,label},'ov-box ov-metric ov-tone-'+i,<>
        <span className="ov-metric-name"><i><Icon size={21}/></i>{label}{card.canView&&<ArrowUpRight size={18}/>}</span>
        <strong>{i===0?money(card.value):format(card.value)}</strong>
        <Trend data={values(series[i],keys)} all={all}/>
      </>);
    })}</div>
    <div className="ov-pair">
      <Activity report={report} today={today}/>
      <section className="ov-box ov-queue"><header><Clock3 size={23}/><h2>Needs attention</h2></header>
        {queue.map((id,i)=>{
          const card=cards.get(id),Icon=queueIcons[i];
          return card&&tile(card,'ov-action ov-tone-'+(i+1),<><i><Icon size={20}/></i>{['Pending applications','Task submissions','Open support requests'][i]}<strong>{format(card.value)}</strong>{card.canView&&<ChevronRight size={17}/>}</>);
        })}
      </section>
    </div>
    <div className="ov-pair reverse">
      <section className="ov-box"><header><h2>Application status</h2></header>
        <div className="ov-status">
          <div className="ov-ring" style={{background:'conic-gradient('+stops.join(',')+',var(--line) '+angle+'deg 360deg)'}}><div><strong>{format(total)}</strong>Total</div></div>
          <div>{decisions.map(({card,color,key})=>card&&tile(card,'ov-decision',<><i style={{background:color}}/>{key}<strong>{format(card.value)}</strong></>))}</div>
        </div>
      </section>
      <Ranking title="Popular domains" rows={charts['Domain popularity']??[]}/>
    </div>
    <p className="ov-footnote">{all?'Card trends compare this month so far with last month.':'Card trends compare up to seven recent days with the preceding equal period.'} Active interns are grouped by approval date and current status. All dates use IST.</p>
    <section className="ov-box"><header><h2>Programme metrics</h2></header>
      <div className="ov-metrics">{aggregate.map(c=>tile(c,'ov-extra',<><strong>{format(c.value)}{c.id==='rating'?' / 5':''}</strong>{c.label}{c.canView&&<ArrowUpRight size={15}/>}</>))}</div>
    </section>
    <div className="ov-pair equal">
      <section className="ov-box"><header><h2>{test?'Test payments':'Revenue'} and certificates</h2>{periods.length>6&&<button onClick={()=>toggle(!showAll)}>{showAll?'Show less':'View all →'}</button>}</header>
        <div className="ov-income"><div><span>Period</span><span>{test?'Test value':'Revenue'}</span><span>Issued</span></div>
          {periods.slice(showAll?0:-6).reverse().map(k=><div key={k}><span>{all?monthLabel(k):label(k)}</span><strong>{money(incomeByPeriod.get(k)??0)}</strong><span>{format(issuedByPeriod.get(k)??0)}</span></div>)}
        </div>
      </section>
      <Ranking title="Popular skill exams" rows={charts['Exam popularity']??[]}/>
    </div>
    <div className="ov-pair equal">{['successful-payments','users'].map(id=>{
      const card=cards.get(id);
      return card?.canView&&<Recent key={id} card={card} params={params} open={()=>select(card)}/>;
    })}</div>
  </>;
}
