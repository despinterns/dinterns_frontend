import {Award,BriefcaseBusiness,FolderKanban,MonitorPlay,UsersRound} from 'lucide-react';
import {useData} from '../api/client';
import './community-counts.css';

export const metrics=[
  ['students','Registered students',UsersRound],
  ['internships','Internships completed',BriefcaseBusiness],
  ['exams','Exam certificates',Award],
  ['labs','Virtual labs completed',MonitorPlay],
  ['portfolios','Portfolios built',FolderKanban],
] as const;
export type DisplayCounts={live:boolean}&Record<typeof metrics[number][0],number>;
const number=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});

export function CommunityCounts(){
  const {data}=useData<DisplayCounts>('/community-counts',true,60000);
  if(!data||typeof data.live!=='boolean')return null;
  return <section className="container home-counts" aria-label="DInterns community">
    <dl>{metrics.map(([key,label,Icon])=>
      <div key={key}><dt><Icon size={21}/>{label}</dt>
        <dd title={data[key].toLocaleString('en-IN')}>{number.format(data[key])}</dd></div>
    )}</dl>
  </section>;
}
