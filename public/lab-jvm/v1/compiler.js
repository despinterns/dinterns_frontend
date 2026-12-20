import {load} from './compiler.wasm-runtime.js';
import {translate} from './kotlin.js';

// TeaVM's class library omits java.util.Scanner. Keep console input local.
function consoleSource(input) {
  const literal=JSON.stringify(input).replace(/[\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16));
  return `class Scanner {
  private String data = ${literal};
  private int pos;
  Scanner(Object stream) {}
  Scanner(String text) { data=text; }
  private int start() { int i=pos; while(i<data.length() && Character.isWhitespace(data.charAt(i))) i++; return i; }
  boolean hasNext(){ return start()<data.length(); }
  boolean hasNextLine(){ return pos<data.length(); }
  String next(){
    int i=start(); pos=i;
    if(!hasNext()) throw new IllegalStateException("No more input");
    while(pos<data.length() && !Character.isWhitespace(data.charAt(pos))) pos++;
    return data.substring(i,pos);
  }
  String nextLine(){
    if(!hasNextLine()) throw new IllegalStateException("No more lines");
    int i=pos;
    while(pos<data.length() && data.charAt(pos)!='\\n') pos++;
    String result=data.substring(i,pos);
    if(pos<data.length()) pos++;
    return result;
  }
  int nextInt(){return Integer.parseInt(next());}
  long nextLong(){return Long.parseLong(next());}
  double nextDouble(){return Double.parseDouble(next());}
  void close(){}
}`;
}

export async function compileAndRun([binary,sdk,runtime],language,source,input) {
  if(language==='java'&&/\bTreeSet\s*(?:<[^;{}]*>)?\s*\(/.test(source)){
    throw Error('This browser compiler has limited TreeSet support. Use HashSet, then sort a copy with Collections.sort before printing.');
  }
  const compiler=(await load(binary,{noAutoImports:true})).exports.createCompiler();
  compiler.setSdk(new Int8Array(sdk));
  compiler.setTeaVMClasslib(new Int8Array(runtime));
  const errors=[];
  compiler.onDiagnostic(d=>{
    if(errors.length<8 && d.severity!=='warning') errors.push((d.lineNumber>0?'Line '+d.lineNumber+': ':'')+d.message);
  });
  const java=language==='kotlin'?translate(source):source.replace(/import\s+java\.util\.Scanner\s*;/g,'').replace(/\bjava\.util\.Scanner\b/g,'Scanner');
  compiler.addSourceFile('Scanner.java',consoleSource(input.replace(/\r\n?/g,'\n')));
  compiler.addSourceFile('Main.java',java);
  if(!compiler.compile()||!await compiler.generateWebAssembly({outputName:'lab',mainClass:'Main',asyncEnabled:false})){
    throw Error(errors.join('\n')||'Check the Main entry point and supported library methods.');
  }
  let stdout='',stderr='';
  function append(code,err){
    if(stdout.length+stderr.length>=12000)throw Error('Output exceeded 12,000 characters.');
    if(err)stderr+=String.fromCharCode(code);
    else stdout+=String.fromCharCode(code);
  }
  const app=await load(compiler.getWebAssemblyOutputFile('lab.wasm'),{
    noAutoImports:true,installImports(i){
      i.teavmConsole.putcharStdout=x=>append(x,false);
      i.teavmConsole.putcharStderr=x=>append(x,true);
    }
  });
  await app.exports.main([]);
  return {stdout,stderr,exitCode:0,timedOut:false};
}
