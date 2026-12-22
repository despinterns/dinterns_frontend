import {useEffect} from 'react';
import {Link} from 'react-router-dom';

export default function NotFound(){
  useEffect(()=>{document.title='Page not found | DInterns';},[]);
  return <main className="wrong-floor">
    <div className="floor-scene">
      <div className="floor-sign">
        <Link to="/" className="floor-brand"><img src="/logo.png" alt=""/>DInterns</Link>
        <h1><span>40<b>4</b></span>Wrong Floor</h1>
        <p>We couldn’t find that page. Let’s get you back to the right floor.</p>
      </div>
    </div>
    <nav className="floor-nav" aria-label="Find another page">
      <Link to="/" className="office-button">Back to home</Link>
      <Link to="/internships" className="office-button outline">Explore internships</Link>
      <a href="/" className="floor-back" data-office-back="">← Go back</a>
    </nav>
  </main>;
}