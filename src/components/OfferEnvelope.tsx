import {useId} from 'react';
import './offer-envelope.css';

export function OfferEnvelope(){
  const id=useId();
  return <svg className="offer-envelope" viewBox="0 0 320 248" aria-hidden="true">
    <defs>
      <linearGradient id={id+'paper'} x2="0" y2="1"><stop stopColor="white"/><stop offset="1" stopColor="#e5efff"/></linearGradient>
      <linearGradient id={id+'front'} x2=".3" y2="1"><stop stopColor="#649fff"/><stop offset="1" stopColor="#1954df"/></linearGradient>
      <linearGradient id={id+'flap'} x2="0" y2="1"><stop stopColor="#81bcff"/><stop offset="1" stopColor="#3476f9"/></linearGradient>
      <clipPath id={id+'inside'}><rect width="320" height="214"/></clipPath>
    </defs>
    <circle cx="160" cy="126" r="107" fill="#558eff" opacity=".09"/>
    <circle cx="160" cy="126" r="92" fill="none" stroke="#8bb6ff" strokeDasharray="2 6" opacity=".45"/>
    <path d="M38 93h14m-7-7v14m219-30h10m-5-5v10M40 192h8m-4-4v8" stroke="#79adff" strokeWidth="3" strokeLinecap="round"/>
    <ellipse cx="160" cy="229" rx="98" ry="7" fill="#285ace" opacity=".15"/>
    <rect x="64" y="106" width="192" height="114" rx="11" fill="#173fa5"/>
    <path className="offer-back" d="M65 112l87-62q8-6 16 0l87 62" fill="#2458cc"/>
    <g clipPath={'url(#'+id+'inside)'}>
      <g className="offer-sheet" fontFamily="Arial, sans-serif">
        <rect x="82" y="12" width="156" height="173" rx="7" fill={'url(#'+id+'paper)'} stroke="#aac9ff" strokeWidth="1.5"/>
        <path d="M96 27h28" stroke="#2563eb" strokeWidth="3" strokeLinecap="round"/>
        <text x="224" y="31" textAnchor="end" fontSize="11" fontWeight="800" fill="#2159c9">DInterns</text>
        <text x="95" y="56" fontSize="19" fontWeight="800" fill="#102c68">Offer Letter</text>
        <text x="96" y="74" fontSize="10" fontWeight="600" fill="#34598b">Welcome to DInterns!</text>
        <path d="M97 85h122m-122 9h105m-105 9h115" stroke="#a0bce5" strokeWidth="3" strokeLinecap="round"/>
        <path d="M96 123q21-26 16-11t8 3q1 6 8 2l13-3" fill="none" stroke="#2463df" strokeWidth="2" strokeLinecap="round"/>
      </g>
    </g>
    <path d="M64 110l96 58 96-58v98q0 12-12 12H76q-12 0-12-12Z" fill="#3979ef"/>
    <path d="M67 216l84-63q9-7 18 0l84 63q-3 4-9 4H76q-6 0-9-4Z" fill={'url(#'+id+'front)'} stroke="#659cff"/>
    <g className="offer-flap">
      <path d="M64 113q1-7 11-7h170q10 0 11 7l-87 62q-9 7-18 0Z" fill="#164fc4"/>
      <path d="M64 111q1-7 11-7h170q10 0 11 7l-87 60q-9 7-18 0Z" fill={'url(#'+id+'flap)'}/>
      <circle cx="160" cy="166" r="16" fill="#fff" stroke="#bad7ff" strokeWidth="2"/>
      <text x="160" y="171" textAnchor="middle" fill="#154bbd" fontSize="15" fontWeight="900">DI</text>
    </g>
  </svg>;
}
