// Teaching subset only. The resulting Java goes through exactly the same WASM
// compiler as the Java lab. No student text is evaluated as JavaScript.
const types=new Map([['Int','int'],['Long','long'],['Double','double'],['Boolean','boolean'],['String','String'],['Unit','void']]);
function type(name){
  if(!types.has(name))throw Error('Unsupported Kotlin type: '+name);
  return types.get(name);
}
export function translate(source){
  const strings=[];
  if(/[\u0000-\u0008]/.test(source))throw Error('Invalid control character.');
  const code=source.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*/g,s=>{
    if(s.startsWith('//'))return '';
    const literal=s.replace(/\\\$|\$\{([a-zA-Z_]\w*)\}|\$([a-zA-Z_]\w*)/g,(match,a,b)=>match==='\\$'?'$':'" + '+(a||b)+' + "');
    return '\x01'+(strings.push(literal)-1)+'\x02';
  });
  let loop=0;
  const lines=code.replace(/\{/g,'{\n').replace(/}/g,'\n}\n').split('\n').map(raw=>{
    let s=raw.trim();
    if(!s)return '';
    if(/^fun\s+main\s*\(\s*\)\s*\{$/.test(s))return 'public static void main(String[] args) {';
    if(s.startsWith('fun ')){
      const f=s.match(/^fun\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*(\w+))?\s*\{$/);
      if(!f)throw Error('Use fun name(value: Int): Int { … } or fun main() { … }.');
      const args=f[2].trim()?f[2].split(',').map(item=>{
        const [name,t]=item.split(':').map(p=>p.trim());
        return type(t)+' '+name;
      }).join(', '):'';
      return 'static '+type(f[3]||'Unit')+' '+f[1]+'('+args+') {';
    }
    s=s.replace(/^(val|var)\s+(\w+)\s*(?::\s*(\w+))?\s*=/,(_,kind,name,t)=>(kind==='val'?'final ':'')+(t?type(t):'var')+' '+name+' =')
      .replace(/\breadln\(\)|\breadLine\(\)!!/g,'input.nextLine()')
      .replace(/(input\.nextLine\(\)|\b\w+)(\.trim\(\))?\.to(Int|Long|Double)\(\)/g,(_,expr,trim,t)=>(t==='Int'?'Integer':t)+'.parse'+t+'('+expr+(trim||'')+')')
      .replace(/\b(println|print)\s*\(/g,'System.out.$1(')
      .replace(/\b(maxOf|minOf)\(/g,(_,op)=>'Math.'+op.slice(0,3)+'(')
      .replace(/^repeat\s*\((.+)\)\s*\{$/,(_,n)=>{const k='index'+loop++;return 'for(int '+k+'=0;'+k+'<('+n+');'+k+'++) {';})
      .replace(/^for\s*\(\s*(\w+)\s+in\s+(.+?)\s*(\.\.|\buntil\b)\s*(.+)\)\s*\{$/,(_,k,start,op,end)=>'for(int '+k+'='+start+';'+k+(op==='..'?'<=':'<')+end+';'+k+'++) {')
      .replace(/(\b\w+|\x01\d+\x02)\s*(!=|==)\s*(\x01\d+\x02)/g,(_,l,op,r)=>(op==='!='?'!':'')+r+'.equals('+l+')');
    if(!/[{};]$/.test(s)&&s!=='else')s+=';';
    return s;
  });
  return ('public class Main { static Scanner input=new Scanner(System.in); '+lines.join('\n')+'\n}')
    .replace(/\x01(\d+)\x02/g,(_,i)=>strings[Number(i)]);
}
