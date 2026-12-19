import type {Row} from '../../types';

export type Credential={name:string;type:'internship'|'exam'|'lab'|'junior';issueDate:string;id?:string;ref:string};
export type LearningData={rows:Row[];credentials:Credential[];college?:string;profileCompletion?:number;studentCode:string;work:Row[];exams:Row[];reviewed:boolean;reviewExams:Row[]};
export const tracker=(row:Row)=>'/student/internships/'+row._id;
export const remaining=(date:string)=>Math.max(0,Math.ceil((Date.parse(date)-Date.now())/86400000));
export function progress(row:Row,reviewed:boolean){
  if(row.completedAt)return [100,'Completed'] as const;
  if(row.expired)return [0,row.canReapply?'Reapply':'Expired'] as const;
  if(row.certificateStatus==='revoked')return [72,'View certificate status'] as const;
  if(row.internshipStatus==='Certificate Available')return [96,'Download recommendation'] as const;
  if(row.internshipStatus==='Review Pending')return [90,reviewed?'Review programme':'Review DInterns'] as const;
  if(row.submissionStatus==='approved')return [80,row.certificatePaymentStatus==='paid'?'View certificate':'Unlock certificate'] as const;
  if(row.internshipStatus==='Submission Under Review')return [68,'Awaiting review'] as const;
  if(row.latestSubmissionId)return [58,'Revise submission'] as const;
  if(row.taskDocumentAccessedAt)return [48,'Submit projects'] as const;
  if(row.offerLetterAccessedAt)return [36,'Download tasks'] as const;
  if(row.rulesAcceptedAt)return [25,'Get offer letter'] as const;
  return [15,'Accept guidelines'] as const;
}
export const ist=(time:string|number)=>new Date(+new Date(time)+19800000).toISOString().slice(0,10);
export function activity(data:LearningData,certs:Credential[]){
  const events:{text:string;name:string;date:string}[]=[];
  const add=(text:string,name:string,date?:string)=>{if(date)events.push({text,name,date});};
  for(const row of data.rows){
    add('Applied',row.domainName,row.applicationDate);
    add('Application approved',row.domainName,row.approvedAt);
    add('Tasks opened',row.domainName,row.taskDocumentAccessedAt);
    add('Internship completed',row.domainName,row.completedAt);
  }
  const names=new Map(data.rows.map(r=>[r._id,r.domainName]));
  for(const work of data.work){
    const name=names.get(work.enrollmentId);
    if(name){
      add('Projects submitted',name,work.submittedAt);
      add(work.status==='approved'?'Projects approved':'Projects reviewed',name,work.reviewedAt);
    }
  }
  for(const exam of data.exams){
    add('Exam started',exam.examName,exam.startedAt);
    add(exam.passed?'Exam passed':'Exam submitted',exam.examName,exam.submittedAt);
  }
  for(const c of certs)add('Certificate earned',c.name,c.issueDate);
  return events.filter(event=>Date.parse(event.date)<=Date.now()).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
