import {Clock3,MessageSquareText} from 'lucide-react';
import {Badge} from '../../components/ui';
import {day,type Row} from '../../types';

const labels:Record<string,string>={pending:'In review',revision:'Revision required',approved:'Approved',rejected:'Rejected'};

function ReviewBox({item}:{item:Row}){
  const pending=item.status==='pending';
  const Icon=pending?Clock3:MessageSquareText;
  return <article className="submission-note">
    <div className="submission-note-heading">
      <strong><Icon size={20} aria-hidden/>{pending?'Review in progress':'Admin feedback'}</strong>
      <Badge kind={item.status}>{labels[item.status]||item.status}</Badge>
    </div>
    <p>{pending?'The DInterns team is reviewing your projects.':item.feedback?.trim()||'No additional comments.'}</p>
    <footer>
      {item.submissionVersion&&<span>Version {item.submissionVersion}</span>}
      {item.reviewedAt?<span>Reviewed on {day(item.reviewedAt)}</span>:item.submittedAt&&<span>Submitted on {day(item.submittedAt)}</span>}
    </footer>
  </article>;
}

export function SubmissionReviews({history}:{history:Row[]}){
  const [latest,...earlier]=history;
  return <>
    <ReviewBox item={latest}/>
    {earlier.length>0&&<details className="submission-history">
      <summary>Submission history ({earlier.length} earlier)</summary>
      {earlier.map(item=><ReviewBox key={item._id} item={item}/>)}
    </details>}
  </>;
}
