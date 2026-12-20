import {useState} from 'react';
import {ArrowRight,Check,CodeXml,FileText,FlaskConical,Play,Terminal} from 'lucide-react';
import {Link} from 'react-router-dom';
import './lab-spotlight.css';

const demos=[
  {level:'Intern',title:'Build the product card',file:'Product.jsx',lines:['function Product({ title }) {','  return (','    <article>','      <h2>{title}</h2>','      <button>Add to cart</button>','    </article>','  )','}'],result:'Product card rendered'},
  {level:'Junior',title:'Connect the catalogue',file:'products.js',lines:['async function getProducts() {','  const res = await fetch("/api/items")','  if (!res.ok) {','    throw Error("Try again")','  }','  return res.json()','}'],result:'12 products loaded'},
  {level:'Senior',title:'Test the checkout flow',file:'cart.test.js',lines:['test("checkout", () => {','  const cart = new Cart()','  cart.add("Keyboard", 2)','  cart.remove("Keyboard", 1)','  expect(cart.count()).toBe(1)','})'],result:'Checkout test passed'},
];

export function LabSpotlight({home=false}:{home?:boolean}){
  const [index,setIndex]=useState(0);
  const demo=demos[index],Heading=home?'h2':'h1';
  return <section className={'lab-spotlight'+(home?' on-home':'')} aria-label="Virtual Labs">
    <div className="container ls-grid">
      <div className="ls-copy">
        <span className="ls-eyebrow"><FlaskConical size={16}/> DInterns Virtual Labs</span>
        <Heading>{home?<>Step inside your <em>virtual workspace.</em></>:<>Start as an Intern.<br/>Build like a <em>Senior Developer.</em></>}</Heading>
        <p>Meet your manager, pick up a project brief and build in a virtual laptop. Get feedback as you move through three levels.</p>
        <div className="ls-cta">{home?<Link className="btn primary" to="/virtual-labs">Explore Virtual Labs <ArrowRight size={18}/></Link>:
          <a className="btn primary" href="#lab-catalogue-title">Choose a lab <ArrowRight size={18}/></a>}
          <span><Check size={16}/> Start free in your browser</span>
        </div>
      </div>
      <div className="ls-preview">
        <div className="ls-switch" role="group" aria-label="Preview a project level">{demos.map((item,i)=>
          <button type="button" key={item.level} aria-pressed={index===i} onClick={()=>setIndex(i)}>{item.level}</button>)}</div>
        <div className="ls-screen">
          <div className="ls-chrome"><i/><i/><i/><span><CodeXml size={15}/> {demo.file}</span><Play size={14} fill="currentColor"/></div>
          <div className="ls-brief" aria-live="polite"><FileText size={17}/> {demo.title}</div>
          <div className="ls-code" key={index} aria-hidden="true">{demo.lines.map((line,i)=><div key={i} style={{animationDelay:i*120+'ms'}}><span>{i+1}</span>{line}</div>)}</div>
          <div className="ls-output"><Terminal size={16}/> {demo.result}<Check size={17}/></div>
        </div>
        <div className="ls-base"/>
        <small>Sample project · Select a level to preview the task</small>
      </div>
    </div>
  </section>;
}
