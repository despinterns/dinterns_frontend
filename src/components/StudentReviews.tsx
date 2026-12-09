import type {CSSProperties} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Check,Star} from 'lucide-react';
import {get} from '../api/client';
import {day,initials,type PublicReview,type ReviewPage} from '../types';
import {Empty,Fault} from './ui';

async function loadReviews(kind:'site'|'program',signal:AbortSignal){
  const path='/reviews/public?limit=50&kind='+kind;
  const first=await get<ReviewPage>(path,signal);
  const items=new Map(first.items.map(review=>[review._id,review]));
  const pages=Math.min(1000,Math.ceil(first.total/first.limit));
  for(let page=2;page<=pages;page++){
    const next=await get<ReviewPage>(path+'&page='+page,signal);
    if(!next.visible)return next;
    for(const review of next.items)items.set(review._id,review);
  }
  return {...first,items:[...items.values()]};
}

function ReviewCard({review,program,duplicate=false}:{review:PublicReview;program:boolean;duplicate?:boolean}){
  return <article className="panel review-card" aria-hidden={duplicate||undefined}>
    <div className="review-author"><span className="avatar" aria-hidden="true">{initials(review.displayName)}</span><div><strong>{review.displayName}</strong><small>{review.domainName}</small></div></div>
    <div className="stars" role="img" aria-label={review.rating+' out of 5 stars'}>{Array.from({length:5},(_,index)=><Star aria-hidden="true" key={index} size={17} fill={review.rating>index?'currentColor':'none'}/>)}</div>
    <p>{review.text}</p>
    <div className="review-footer"><time dateTime={review.createdAt}>{day(review.createdAt)}</time>{review.verified&&<span><Check size={16}/>{program?'Verified Intern':'Verified Student'}</span>}</div>
  </article>;
}

function ReviewCarousel({items,program}:{items:PublicReview[];program:boolean}){
  const loops=items.length>1;
  // Keep each copy wider than the viewport, even with just two reviews.
  const copies=loops?Math.ceil(4/items.length):1;
  const cards=Array.from({length:copies},()=>items).flat();

  return <div className="review-viewport" tabIndex={loops?0:undefined} role="region" aria-label={program?'Program review cards':'Site review cards'}>
    <div className="review-track" data-direction={loops?(program?'left':'right'):undefined}
      style={loops?{'--review-cards':cards.length} as CSSProperties:undefined}>
      <div className="review-group">
        {cards.map((review,index)=><ReviewCard key={index<items.length?review._id:'repeat-'+index} review={review} program={program} duplicate={index>=items.length}/>)}
      </div>
      {loops&&<div className="review-group" aria-hidden="true">
        {cards.map((review,index)=><ReviewCard key={index} review={review} program={program}/>)}
      </div>}
    </div>
  </div>;
}

export function StudentReviews({kind='site'}:{kind?:'site'|'program'}){
  const key='student-reviews-'+kind,program=kind==='program';
  const reviews=useQuery({queryKey:['/reviews/public',kind],queryFn:({signal})=>loadReviews(kind,signal),refetchInterval:15000});
  const data=reviews.data;
  if(!data?.visible)return null;

  return <section className="section container" aria-labelledby={key}>
    <div className="section-title section-row">
      <div><h2 id={key}>{program?'Program Reviews':'Site Reviews'}</h2><p>{program?'Hear about students’ experiences in each internship domain.':'See what students say about using DInterns.'}</p></div>
      {data.total>0&&<div className="rating-summary"><Star aria-hidden="true" fill="currentColor" size={20}/><strong>{data.average.toFixed(1)}</strong>{data.showReviewCount!==false&&<span>· {data.total} {data.total===1?'review':'reviews'}</span>}</div>}
    </div>
    {reviews.error&&<Fault error={reviews.error} retry={reviews.refetch}/>}
    {data.items.length>0?<ReviewCarousel items={data.items} program={program}/>:<Empty title="No published reviews yet"/>}
  </section>;
}
