import {useEffect,useLayoutEffect,useRef} from 'react';
import {acceptCompletion,autocompletion,snippetCompletion,type CompletionContext} from '@codemirror/autocomplete';
import {css} from '@codemirror/lang-css';
import {html} from '@codemirror/lang-html';
import {javascript} from '@codemirror/lang-javascript';
import {json} from '@codemirror/lang-json';
import {Annotation,Compartment,EditorState,Prec,Transaction} from '@codemirror/state';
import {oneDark} from '@codemirror/theme-one-dark';
import {EditorView,keymap} from '@codemirror/view';
import {basicSetup} from 'codemirror';

type WebFile='html'|'css'|'js'|'api';
type LabFile=WebFile|'program';
const languages={html,css,js:javascript,api:json};
const snippet=(label:string,template:string,detail:string)=>snippetCompletion(template,{label,type:'snippet',detail,boost:9});
const snippets={
  html:[
    ...['article','button','section','main','form','header','ul'].map(tag=>snippet('<'+tag,'<'+tag+'>${content}</'+tag+'>','Element and closing tag')),
    snippet('html-page','<!doctype html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="UTF-8">\n\t\t<title>${Page title}</title>\n\t</head>\n\t<body>\n\t\t${content}\n\t</body>\n</html>','HTML page scaffold'),
  ],
  css:[
    snippet('grid-layout','display: grid;\ngap: ${1rem};\ngrid-template-columns: ${1fr 1fr};','CSS Grid layout'),
    snippet('media-query','@media (max-width: ${600px}) {\n\t${rules}\n}','Responsive breakpoint'),
  ],
  js:[
    snippet('fetchJson',"fetch('${/api/example}')\n\t.then(response => response.json())\n\t.then(${data} => {\n\t\t${code}\n\t});",'Fetch a simulator route'),
    snippet('eventListener',"${element}.addEventListener('${click}', event => {\n\t${code}\n});",'DOM event listener'),
  ],
  api:[
    snippet('route','{\n\t"method": "${GET}",\n\t"path": "${/api/example}",\n\t"status": ${200},\n\t"body": { ${} }\n}','Simulator route'),
    snippet('condition','"when": { "field": "${quantity}", "operator": "${equals}", "value": ${1} }','Conditional response'),
    ...['method','path','status','body','when','field','operator','value'].map(name=>({label:'"'+name+'"',type:'property',apply:'"'+name+'": '})),
  ],
};
const consoleSnippets={
  'Main.java':[snippet('sout','System.out.println(${value});','Print a line'),snippet('scanner','Scanner in = new Scanner(System.in);','Read input'),snippet('for','for (int i = 0; i < ${n}; i++) {\n\t${code}\n}','Loop')],
  'Main.kt':[snippet('println','println(${value})','Print a line'),snippet('readln','readln().toInt()','Read an integer'),snippet('repeat','repeat(${n}) {\n\t${code}\n}','Repeat a block')],
};
const externalSync=Annotation.define<boolean>();
const extensionTheme=EditorView.theme({
  '&':{fontSize:'.84rem',height:'100%',backgroundColor:'#18202e'},
  '.cm-content':{fontFamily:'Cascadia Mono, Consolas, monospace',padding:'10px 0',lineHeight:'1.62'},
  '.cm-scroller':{minHeight:'inherit'},
  '.cm-gutters':{backgroundColor:'#172131',borderRight:'1px solid #2d405a'},
  '.cm-tooltip-autocomplete':{border:'1px solid #466182',boxShadow:'0 9px 26px #0b102088'},
},{dark:true});

function suggested(file:WebFile,context:CompletionContext){
  const word=context.matchBefore(file==='html'?/<[\w-]*|[\w-]+/:file==='api'?/"?[\w-]+/ : /[\w-]+/);
  if(!word&&!context.explicit)return null;
  return {from:word?.from??context.pos,options:snippets[file]};
}

export default function LabCodeInput({file,name,value,editable,change,onBlur,visible=true}:{
  file:LabFile;name:string;value:string;editable:boolean;visible?:boolean;change?:(value:string)=>void;onBlur?:()=>void;
}){
  const host=useRef<HTMLDivElement>(null),view=useRef<EditorView|null>(null);
  const editMode=useRef(new Compartment());
  const current=useRef({change,onBlur,value,editable});
  current.current={change,onBlur,value,editable};

  useLayoutEffect(()=>{
    if(!host.current)return;
    const webFile=file==='program'?null:file;
    const support=webFile?languages[webFile]():null;
    const language=webFile&&support?[support,support.language.data.of({autocomplete:(context:CompletionContext)=>suggested(webFile,context)})]:[];
    const options=name==='Main.kt'||name==='Main.java'?consoleSnippets[name]:null;
    const consoleHints=options?EditorState.languageData.of(()=>[{autocomplete:(context:CompletionContext)=>{
      const word=context.matchBefore(/\w+/);
      return word||context.explicit?{from:word?.from??context.pos,options}:null;
    }}]):[];
    const editor=new EditorView({parent:host.current,state:EditorState.create({doc:current.current.value,extensions:[
      basicSetup,language,consoleHints,oneDark,extensionTheme,autocompletion({interactionDelay:0}),
      editMode.current.of([EditorState.readOnly.of(!current.current.editable),EditorView.editable.of(current.current.editable)]),
      EditorView.contentAttributes.of({'aria-label':'Edit '+name,'aria-keyshortcuts':'Control+Space Control+S'}),
      Prec.highest(keymap.of([
        {key:'Tab',run:acceptCompletion},
        {key:'Mod-s',run:()=>{current.current.onBlur?.();return true;}},
      ])),
      EditorState.transactionFilter.of(transaction=>transaction.newDoc.length<=10_000?transaction:[]),
      EditorView.updateListener.of(update=>{
        if(update.docChanged&&!update.transactions.some(transaction=>transaction.annotation(externalSync)))current.current.change?.(update.state.doc.toString());
      }),
      EditorView.domEventHandlers({blur:()=>{current.current.onBlur?.();}}),
    ]})});
    view.current=editor;
    return ()=>{editor.destroy();view.current=null;};
  },[file,name]);

  useEffect(()=>{
    const editor=view.current;
    if(editor&&editor.state.doc.toString()!==value){
      editor.dispatch({changes:{from:0,to:editor.state.doc.length,insert:value},annotations:[externalSync.of(true),Transaction.addToHistory.of(false)]});
    }
  },[value]);
  useEffect(()=>{view.current?.dispatch({effects:editMode.current.reconfigure([EditorState.readOnly.of(!editable),EditorView.editable.of(editable)])});},[editable]);
  useEffect(()=>{if(visible)view.current?.requestMeasure();},[visible]);

  return <div ref={host} className="lab-code-input" hidden={!visible}/>;
}
