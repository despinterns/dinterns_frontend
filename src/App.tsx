import {MaintenanceGate} from './components/Maintenance';
import {lazy,Suspense,useEffect} from 'react';
import {BrowserRouter,Navigate,Route,Routes,useLocation} from 'react-router-dom';
import {PublicLayout,DashboardLayout} from './components/Layout';
import {OfflineNotice} from './components/OfflineNotice';
import NotFound from './pages/public/NotFound';
import {Fault,Loader,ToastRegion} from './components/ui';
import {useAccount} from './api/client';
import {pageTitle} from './seo';
import type {Section} from './pages/admin/Admin';
const Home=lazy(()=>import('./pages/public/Home'));
const Internships=lazy(()=>import('./pages/public/Internships'));
const InternshipProgramme=lazy(()=>import('./pages/public/InternshipProgramme'));
const ManageUpdates=lazy(()=>import('./pages/admin/ManageUpdates'));
const VerifyId=lazy(()=>import('./pages/public/VerifyId'));
const Verify=lazy(()=>import('./pages/public/Verify'));
const SkillCertification=lazy(()=>import('./pages/public/SkillCertification'));
const VirtualLabs=lazy(()=>import('./pages/public/VirtualLabs'));
const VirtualLab=lazy(()=>import('./pages/student/VirtualLab'));
const Portfolio=lazy(()=>import('./pages/student/Portfolio'));
const PublicPortfolio=lazy(()=>import('./pages/PortfolioView'));
const ManageVirtualLabs=lazy(()=>import('./pages/admin/VirtualLabs'));
const ExaminationAttempt=lazy(()=>import('./pages/public/SkillCertification').then(module=>({default:module.ExaminationAttempt})));
const Auth=lazy(()=>import('./pages/auth/Auth'));
const Track=lazy(()=>import('./pages/student/Track'));
const Overview=lazy(()=>import('./pages/student/Learning'));
const Joined=lazy(()=>import('./pages/student/Student').then(module=>({default:module.Joined})));
const Profile=lazy(()=>import('./pages/student/Profile'));
const Contact=lazy(()=>import('./pages/public/Resources').then(module=>({default:module.Contact})));
const Documents=lazy(()=>import('./pages/public/Resources').then(module=>({default:module.Documents})));
const Policy=lazy(()=>import('./pages/public/Resources').then(module=>({default:module.Policy})));
const SendNotifications=lazy(()=>import('./components/Inbox').then(module=>({default:module.SendNotifications})));
const StudentSupport=lazy(()=>import('./components/Inbox').then(module=>({default:module.StudentSupport})));
const AdminOverview=lazy(()=>import('./pages/admin/Admin').then(module=>({default:module.AdminOverview})));
const AdminList=lazy(()=>import('./pages/admin/Admin').then(module=>({default:module.AdminList})));
const AdminSettings=lazy(()=>import('./pages/admin/Admin').then(module=>({default:module.AdminSettings})));
const AdminPromos=lazy(()=>import('./pages/admin/Promos'));
const AdminPortfolios=lazy(()=>import('./pages/admin/Portfolios'));
const AdminExaminations=lazy(()=>import('./pages/admin/Examinations'));
const SupportMails=lazy(()=>import('./pages/admin/SupportMails'));
const Webmail=lazy(()=>import('./pages/admin/Webmail'));
const CustomMail=lazy(()=>import('./pages/admin/CustomMail'));
const SendMail=lazy(()=>import('./pages/admin/SendMail'));
const Broadcast=lazy(()=>import('./pages/admin/Broadcast'));
const EmailPreferences=lazy(()=>import('./pages/public/EmailPreferences'));
const CoordinatorApplication=lazy(()=>import('./pages/Coordinators').then(module=>({default:module.CoordinatorApplication})));
const CoordinatorPolicy=lazy(()=>import('./pages/Coordinators').then(module=>({default:module.CoordinatorPolicy})));
const CoordinatorDashboard=lazy(()=>import('./pages/Coordinators').then(module=>({default:module.CoordinatorDashboard})));
const AdminCoordinators=lazy(()=>import('./pages/Coordinators').then(module=>({default:module.AdminCoordinators})));
const PayoutManagement=lazy(()=>import('./pages/admin/Payouts').then(module=>({default:module.PayoutManagement})));
const PayoutHistory=lazy(()=>import('./pages/admin/Payouts').then(module=>({default:module.PayoutHistory})));
const PayoutSettings=lazy(()=>import('./pages/admin/Payouts').then(module=>({default:module.PayoutSettings})));
const PayoutSetup=lazy(()=>import('./pages/admin/Payouts').then(module=>({default:module.PayoutSetup})));
const Operations=()=>import('./pages/admin/Operations');
const StorageManagement=lazy(()=>import('./pages/admin/StorageManagement'));
const Health=lazy(()=>Operations().then(m=>({default:m.Health})));
const Maintenance=lazy(()=>Operations().then(m=>({default:m.Maintenance})));
const Security=lazy(()=>Operations().then(m=>({default:m.Security})));
const LinkedInCallback=lazy(()=>import('./components/LinkedInPost').then(m=>({default:m.LinkedInCallback})));
const Employees=lazy(()=>import('./pages/admin/Employees'));
const EmployeePayouts=lazy(()=>import('./pages/employee/EmployeePayouts'));
const sections:Section[]=['applications','submissions','users','domains','reviews','support','payments','certificates'];
const policies=['terms','privacy','cookies','refunds','guidelines','about'] as const;
function GuestAuth({mode}:{mode:'login'|'signup'}){
  const account=useAccount(true);
  if(account.isError)return <div className="container content-page"><Fault error={account.error} retry={account.refetch}/></div>;
  if(account.isPending||!account.isFetchedAfterMount)return <Loader text="Checking your session..."/>;
  if(account.data)return <Navigate to="/" replace/>;
  return <Auth mode={mode}/>;
}
function ContactRedirect(){
  const {search,hash}=useLocation();
  return <Navigate to={'/contact'+search+hash} replace/>;
}
function RouteEffects(){
  const {pathname,hash}=useLocation();
  useEffect(()=>{document.title=pageTitle(pathname);},[pathname]);
  useEffect(()=>{
    if(hash){const target=()=>document.getElementById(hash.slice(1))?.scrollIntoView();const timer=setTimeout(target,170);return()=>clearTimeout(timer);}
    window.scrollTo(0,0);
  },[pathname,hash]);
  return null;
}
export default function App(){
  return <BrowserRouter><RouteEffects/><OfflineNotice/><ToastRegion/><MaintenanceGate><Suspense fallback={<Loader text="Loading page…"/>}><Routes>
    <Route path="linkedin/callback" element={<LinkedInCallback/>}/>
    <Route path="p/:slug" element={<PublicPortfolio/>}/>
      <Route path="login" element={<GuestAuth key="login" mode="login"/>}/><Route path="signup" element={<GuestAuth key="signup" mode="signup"/>}/><Route path="recover" element={<Auth key="recover" mode="recover"/>}/>
    <Route path="*" element={<NotFound/>}/>
    <Route element={<PublicLayout/>}>
      <Route path="verify-id/:token" element={<VerifyId/>}/>
      <Route index element={<Home/>}/><Route path="internships" element={<Internships/>}/><Route path="verify-certificate" element={<Verify/>}/>
      <Route path="internships/:slug" element={<InternshipProgramme/>}/>
      <Route path="skill-certification" element={<SkillCertification/>}/><Route path="skill-certification/attempts/:attemptId" element={<ExaminationAttempt/>}/>
      <Route path="virtual-labs" element={<VirtualLabs/>}/>
      <Route path="college-coordinator" element={<CoordinatorApplication/>}/>
      <Route path="coordinator-policy" element={<CoordinatorPolicy/>}/>
      <Route path="documents" element={<Documents/>}/><Route path="contact" element={<Contact/>}/><Route path="help" element={<ContactRedirect/>}/>
      <Route path="email-preferences" element={<EmailPreferences/>}/>
      {policies.map(policy=><Route key={policy} path={policy} element={<Policy policy={policy}/>}/>)}


    </Route>
    <Route path="student" element={<DashboardLayout role="student"/>}>
      <Route index element={<Navigate to="overview" replace/>}/><Route path="overview" element={<Overview/>}/>
      <Route path="internships" element={<Joined/>}/><Route path="internships/:enrollmentId" element={<Track/>}/>
      <Route path="virtual-labs" element={<VirtualLab/>}/>
      <Route path="portfolio" element={<Portfolio/>}/>
      <Route path="messages" element={<Navigate to="/student/overview" replace/>}/><Route path="support" element={<StudentSupport/>}/><Route path="profile" element={<Profile/>}/>
    </Route>
    <Route path="coordinator" element={<DashboardLayout role="coordinator"/>}>
      <Route index element={<Navigate to="overview" replace/>}/><Route path="overview" element={<CoordinatorDashboard/>}/>
    </Route>
    <Route path="employee" element={<DashboardLayout role="employee"/>}>
      <Route path="custom-mail" element={<CustomMail/>}/>
      <Route index element={<Navigate to="overview" replace/>}/><Route path="overview" element={<EmployeePayouts/>}/>
    </Route>
    <Route path="admin" element={<DashboardLayout role="admin"/>}>
      <Route index element={<Navigate to="overview" replace/>}/><Route path="overview" element={<AdminOverview/>}/>
      <Route path="examinations" element={<AdminExaminations/>}/>
      <Route path="virtual-labs" element={<ManageVirtualLabs/>}/>
      <Route path="support-mails" element={<SupportMails/>}/>
      <Route path="send-mail" element={<SendMail/>}/>
      <Route path="webmail" element={<Webmail/>}/>
      <Route path="custom-mail" element={<CustomMail/>}/>
      <Route path="updates" element={<ManageUpdates/>}/>
      <Route path="broadcast" element={<Broadcast/>}/>
      <Route path="promos" element={<AdminPromos/>}/>
      <Route path="portfolios" element={<AdminPortfolios/>}/>
      <Route path="health" element={<Health/>}/>
      <Route path="storage" element={<StorageManagement/>}/>
      <Route path="maintenance" element={<Maintenance/>}/>
      <Route path="security" element={<Security/>}/>
      <Route path="employees" element={<Employees/>}/>
      <Route path="payout-management" element={<PayoutManagement/>}/>
      <Route path="payment-history" element={<PayoutHistory/>}/>
      <Route path="payout-settings" element={<PayoutSettings/>}/>
      <Route path="payout-setup" element={<PayoutSetup/>}/>
      {sections.map(section=><Route key={section} path={section} element={<AdminList key={section} section={section}/>}/>)}
      <Route path="messages" element={<Navigate to="/admin/notifications" replace/>}/><Route path="notifications" element={<SendNotifications/>}/><Route path="settings" element={<AdminSettings/>}/><Route path="coordinators" element={<AdminCoordinators/>}/>
    </Route>
  </Routes></Suspense></MaintenanceGate></BrowserRouter>;
}
