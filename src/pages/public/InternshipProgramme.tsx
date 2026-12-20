import {Link,useParams} from 'react-router-dom';
import {useData} from '../../api/client';
import {Fault,PageHeading} from '../../components/ui';
import {internshipProgrammePath,internshipProgrammes,relatedProgrammes} from '../../internship-programmes';
import {seoPage} from '../../seo';
import type {Domain} from '../../types';

export default function InternshipProgramme(){
  const {slug}=useParams();
  const programme=internshipProgrammes.find(item=>item.slug===slug);
  const catalogue=useData<Domain[]>('/internships',Boolean(programme));
  if(!programme)return <div className="container content-page">
    <PageHeading title="Internship programme not found"/>
    <Link className="btn secondary" to="/internships">Browse all internships</Link>
  </div>;

  const page=seoPage(internshipProgrammePath(programme));
  const domain=catalogue.data?.find(item=>item.domainCode.toUpperCase()===programme.code);
  return <div className="container content-page">
    <nav aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/internships">Internships</Link> / <span aria-current="page">{programme.name}</span></nav>
    <PageHeading title={page.heading}>{page.description}</PageHeading>
    <div className="actions">
      {domain&&<Link className="btn primary" to={'/internships?apply='+encodeURIComponent(domain._id)}>Apply Now</Link>}
      <Link className="btn secondary" to="/internships">Browse all internships</Link>
    </div>
    {catalogue.isPending&&<p role="status">Checking application availability…</p>}
    {catalogue.error&&<Fault error={catalogue.error} retry={catalogue.refetch}/>}
    {catalogue.isSuccess&&!domain&&<p role="status">Applications for this programme are currently unavailable.</p>}
    <section className="catalogue-guide" aria-labelledby="programme-details">
      <h2 id="programme-details">Programme details</h2>
      <div className="catalogue-guide-answers">
        {page.points?.map(([heading,content])=><div key={heading}><h3>{heading}</h3><p>{content}</p></div>)}
      </div>
    </section>
    <nav className="catalogue-guide" aria-labelledby="related-programmes">
      <h2 id="related-programmes">Explore related internships</h2>
      <div className="actions">
        {relatedProgrammes(programme).map(item=><Link className="btn secondary" key={item.slug} to={internshipProgrammePath(item)}>{item.heading}</Link>)}
      </div>
    </nav>
  </div>;
}
