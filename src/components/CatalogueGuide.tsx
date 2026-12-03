import {seoPage} from '../seo';

export function CatalogueGuide({path,title,expanded=false}:{path:'/internships'|'/skill-certification';title:string;expanded?:boolean}){
  const points=seoPage(path).points;
  return <section className="catalogue-guide" aria-labelledby="catalogue-guide-title">
    <h2 id="catalogue-guide-title">{title}</h2>
    {expanded?<div className="catalogue-guide-answers">
      {points?.map(([question,answer])=><div key={question}><h3>{question}</h3><p>{answer}</p></div>)}
    </div>:<div className="faq">
      {points?.map(([question,answer])=><details key={question}>
        <summary>{question}</summary>
        <p>{answer}</p>
      </details>)}
    </div>}
  </section>;
}
