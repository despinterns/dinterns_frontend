import {internshipProgrammeDetails,internshipProgrammePath,internshipProgrammes} from './internship-programmes';

export const siteOrigin='https://dinterns.online';
export const siteName='DInterns';

type SeoPage={
  title:string;
  heading:string;
  description:string;
  points?:readonly [question:string,answer:string][];
};

export const seoPages:Record<string,SeoPage>={
  '/':{
    title:'DInterns | Virtual Internships for Students & Skill Exams',
    heading:'Virtual Internships and Skill Certification',
    description:'Apply for virtual internships at DInterns (Desperate Interns), build portfolio projects and take online skill exams. Internship applications are free.',
    points:[
      ['What is free in a DInterns internship?','Registration, access to tasks, offer letters and task submission are free. After approval, unlocking a certificate costs ₹99 before eligible promo discounts.'],
      ['How long is a DInterns internship?','DInterns virtual internships run for one calendar month and include practical projects.'],
      ['How can I get started?','Choose an internship domain and apply online, or take a timed exam in the Skill Certification section.'],
    ],
  },
  '/internships':{
    title:'Free Virtual Internships for Students | DInterns',
    heading:'Virtual Internships for Students',
    description:'Explore free internships in web development, data science, design and more. Compare one-month remote projects and apply online.',
    points:[
      ['How do I choose a virtual internship?','If you enjoy building interfaces, compare frontend development with UI/UX design. For work with datasets, try data science or machine learning. Open a programme to see a sample project and what to learn before you apply.'],
      ['Which internship domains can I explore?','DInterns offers project-based tracks in areas such as AI engineering, Python programming, and frontend, backend and full-stack development. Check the live catalogue for the tracks currently accepting applications.'],
      ['How do I apply?','Choose an internship domain, sign in and submit the application for free. After approval, accept the guidelines to download your offer letter and access your tasks.'],
      ['How long is the internship?','Each internship runs for one calendar month from approval. You can have up to two internships at a time, including applications under review.'],
      ['How are my projects evaluated?','Submit project links for free from your tracker. Once approved, you can unlock and download your certificate for ₹99 before eligible discounts. Complete the site and programme reviews to download your letter of recommendation.'],
    ],
  },
  '/skill-certification':{
    title:'Online Skill Exams & Verifiable Certificates | DInterns',
    heading:'Online Skill Certification Exams',
    description:'Take free, timed online skill exams at DInterns. Pass an exam to unlock an optional verifiable certificate for ₹29 before any eligible discount.',
    points:[
      ['How do I take an exam?','Sign in, choose a subject and check the exam duration and passing score before you start. Each exam has multiple-choice questions. Taking or retaking an exam is free.'],
      ['How do I get my certificate?','Meet the displayed passing score to unlock the optional skill certificate for ₹29 before any eligible promo discount. You can download it after checkout.'],
      ['How can someone verify my certificate?','Share your certificate ID with the person who needs to verify it. They can enter the ID on the DInterns certificate verification page.'],
    ],
  },
  '/verify-certificate':{
    title:'Verify an Internship or Skill Certificate | DInterns',
    heading:'Verify a DInterns Certificate',
    description:'Check a DInterns internship completion certificate or skill certification using its unique certificate ID on the official verification page.',
  },
  '/virtual-labs':{
    title:'Virtual Labs | DInterns',heading:'DInterns Virtual Labs',
    description:'Work through guided Frontend Development, Backend Development and Full Stack labs in a virtual laptop, from Intern to Senior Developer.',
  },
  '/documents':{
    title:'Internship Offer Letters and Documents | DInterns',
    heading:'Internship Documents',
    description:'Find DInterns internship offer letters and completion documents. Sign in to view and download the documents available for your internship.',
  },
  '/contact':{
    title:'Contact DInterns | Internship Support and FAQs',
    heading:'Contact DInterns',
    description:'Get help with free virtual internship applications, offer letters, project submissions, skill exams, payments and certificates. Contact DInterns support in Delhi, India.',
    points:[
      ['How do I contact DInterns?','Use the contact form or the support email listed on the Contact Us page for help with your account, internship or certificate.'],
      ['How do I download my offer letter?','Open your approved internship and accept the guidelines. The offer letter will then be available from your tracker.'],
      ['How do I verify my certificate?','Enter your certificate ID on the verification page or click the certificate ID in your PDF.'],
    ],
  },
  '/about':{
    title:'About DInterns (Desperate Interns) | Virtual Internships',
    heading:'About DInterns',
    description:'DInterns, short for Desperate Interns, helps students build practical skills through virtual internships, project submissions and online skill exams.',
  },
  '/college-coordinator':{
    title:'College Coordinator Programme | DInterns',
    heading:'DInterns College Coordinator Programme',
    description:'Represent DInterns at your college and help students discover virtual internships and skill certification exams. See who can apply, what coordinators do and how referrals work.',
    points:[
      ['What does a college coordinator do?','You share DInterns internship and skill exam opportunities with students at your college and help them find the right application page. Once approved, you get a personal invitation link and a dashboard to track referrals.'],
      ['Who can apply?','Students can apply using a DInterns student account. DInterns reviews each application and appoints up to two coordinators per college.'],
      ['How do I apply?','Sign in, enter your college, city, branch and academic year, and accept the College Coordinator Policy. You can check your application status on this page.'],
      ['How long is a coordinator term?','Up to one year from approval. The role ends after six months without a referred signup. Each new signup restarts the six-month window.'],
      ['How do referrals and payouts work?','When a student registers through your invitation link, the referral appears in your dashboard. Eligible certificate purchases can earn commission under the current policy. After approval, open the coordinator Telegram link in your dashboard and save a valid UPI ID to receive payouts.'],
    ],
  },
  '/coordinator-policy':{
    title:'College Coordinator Policy | DInterns',
    heading:'College Coordinator Policy',
    description:'Read the DInterns coordinator rules for college appointments, referral commission, monthly payout schedules and account removal.',
  },
  '/guidelines':{
    title:'Virtual Internship Guidelines | DInterns',
    heading:'DInterns Internship Guidelines',
    description:'Read the DInterns virtual internship guidelines, including application approval, project submissions, evaluation and certificate eligibility.',
  },
  '/terms':{
    title:'Terms and Conditions | DInterns',
    heading:'DInterns Terms and Conditions',
    description:'Read the terms for using DInterns, participating in virtual internships, taking skill exams and purchasing optional certificate services.',
  },
  '/privacy':{
    title:'Privacy Policy | DInterns',
    heading:'DInterns Privacy Policy',
    description:'Read how DInterns handles account, internship, examination, payment and support information, and how to contact us about your privacy.',
  },
  '/cookies':{
    title:'Cookie Policy | DInterns',
    heading:'DInterns Cookie Policy',
    description:'Learn how DInterns uses cookies for account sessions, website security and platform functionality.',
  },
  '/refunds':{
    title:'Refund Policy | DInterns',
    heading:'DInterns Refund Policy',
    description:'Read the DInterns refund policy for optional certificate purchases and find out how to request help with a payment.',
  },
  ...Object.fromEntries(internshipProgrammes.map(programme=>[internshipProgrammePath(programme),{
    title:programme.title,
    heading:programme.heading,
    description:programme.description,
    points:[
      ['Example project · '+programme.project,programme.projectDescription],
      ['Skills you can practise',programme.skills],
      ['Before you start',programme.preparation],
      ...internshipProgrammeDetails,
    ],
  }])),
};

const accountTitles:Record<string,string>={
  '/login':'Log In | DInterns',
  '/signup':'Sign Up | DInterns',
  '/recover':'Reset Password | DInterns',
};

export function seoPage(path:string){
  return seoPages[path];
}

export function pageTitle(path:string){
  const normalized=path.replace(/\/+$/,'')||'/';
  if(normalized.startsWith('/p/'))return 'Student Portfolio | DInterns';
  return seoPage(normalized)?.title??accountTitles[normalized]??siteName;
}
