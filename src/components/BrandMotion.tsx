import {useId} from 'react';
import {QrCode,UserRound} from 'lucide-react';

export function OpeningBrand(){
  const id=useId();
  return <svg className="dm-art dm-opening" viewBox="0 0 320 186" aria-hidden="true">
    <defs>
      <radialGradient id={id}><stop stopColor="#599aff" stopOpacity=".22"/><stop offset="1" stopColor="#589aff" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="160" cy="87" rx="158" ry="86" fill={'url(#'+id+')'}/>
    <g className="dm-emblem">
      <circle cx="160" cy="93" r="45" fill="white"/>
      <image href="/logo.png" x="115" y="48" width="90" height="90"/>
      <g className="dm-trace" fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M109 93a51 51 0 0 1 102 0" stroke="#377dff" pathLength="1"/>
        <path d="M211 93a51 51 0 0 1-102 0" stroke="#4acbff" pathLength="1"/>
      </g>
    </g>
    <g className="dm-wordmark" fill="currentColor">
      <text x="111" y="99" fontSize="42" fontWeight="850" letterSpacing="-2">DInterns</text>
      <text x="114" y="120" fontSize="10" fontWeight="750" letterSpacing="2.35">DESPERATE INTERNS</text>
    </g>
  </svg>;
}

export function CardPrinter(){
  const id=useId();
  return <svg className="dm-art dm-printer" viewBox="0 0 320 224" aria-hidden="true">
    <defs>
      <linearGradient id={id+'body'} x2="0" y2="1"><stop stopColor="#355383"/><stop offset="1" stopColor="#10264b"/></linearGradient>
      <linearGradient id={id+'card'}><stop stopColor="#113382"/><stop offset="1" stopColor="#267bff"/></linearGradient>
      <clipPath id={id+'slot'}><rect x="78" y="91" width="164" height="130"/></clipPath>
    </defs>
    <ellipse cx="160" cy="207" rx="88" ry="6" fill="#568fff33"/>
    <path d="M46 60 68 24q4-7 12-7h160q8 0 12 7l22 36Z" fill="#99b4e2"/>
    <path d="M80 38l6-10h148l6 10Z" fill="#37557b"/>
    <rect x="43" y="46" width="234" height="80" rx="16" fill={'url(#'+id+'body)'} stroke="#6383b8"/>
    <text x="65" y="73" fill="white" fontSize="15" fontWeight="800">DInterns</text>
    <circle className="dm-led" cx="229" cy="67" r="4" fill="#4af9cd"/>
    <circle cx="245" cy="67" r="4" fill="#7294be"/>
    <rect x="67" y="84" width="186" height="18" rx="8" fill="#06152d" stroke="#587399"/>
    <g clipPath={'url(#'+id+'slot)'}>
      <g className="dm-eject">
        <rect x="84" y="105" width="152" height="92" rx="9" fill="#f6faff" stroke="#96b6e2" strokeWidth="2"/>
        <path d="M84 130v-16q0-9 9-9h134q9 0 9 9v16Z" fill={'url(#'+id+'card)'}/>
        <text x="96" y="122" fontSize="12" fontWeight="800" fill="white">DInterns</text>
        <text x="222" y="122" textAnchor="end" fontSize="10" fontWeight="700" fill="white">ID CARD</text>
        <rect x="95" y="141" width="38" height="44" rx="6" fill="#dbeaff"/>
        <UserRound x="99" y="148" width="30" height="30" color="#2563eb"/>
        <path d="M144 149h36m-36 11h28m-28 12h32" stroke="#648bc5" strokeWidth="4" strokeLinecap="round"/>
        <QrCode x="190" y="146" width="34" height="34" color="#163875"/>
      </g>
    </g>
    <path d="M82 90h156" stroke="#070f22" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}
