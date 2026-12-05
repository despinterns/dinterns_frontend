import {useEffect} from 'react';
import {ArrowLeft,House} from 'lucide-react';
import {Link,useLocation} from 'react-router-dom';

export default function NotFound(){
  const {pathname}=useLocation();
  useEffect(()=>{
    document.title='Page not found | DInterns';
  },[pathname]);
  return <section className="site-status-page">
    <div className="site-status-card">
      <p className="site-status-code">404</p>
      <h1>Page not found</h1>
      <p>The page may have moved, or the link may be incorrect.</p>
      <nav className="connection-actions" aria-label="Find another page">
        <Link className="btn primary" to="/"><House size={17} aria-hidden/>Back to home</Link>
        <Link className="btn secondary" to="/internships"><ArrowLeft size={17} aria-hidden/>Explore internships</Link>
      </nav>
    </div>
  </section>;
}
