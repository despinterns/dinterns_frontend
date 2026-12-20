import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileAndRun} from '../public/lab-jvm/v1/compiler.js';

const assets=['compiler.wasm','compile-classlib-teavm.bin','runtime-classlib-teavm.bin']
  .map(name=>readFileSync(new URL('../public/lab-jvm/v1/'+name,import.meta.url)));

test('Java reads input and keeps the first registration', async()=>{
  const code='import java.util.*; public class Main { public static void main(String[] args){ Scanner in=new Scanner(System.in); Map<String,String> devices=new HashMap<>(); while(in.hasNext())devices.putIfAbsent(in.next(),in.next()); System.out.println(devices.get("L1")); }}';
  assert.equal((await compileAndRun(assets,'java',code,'L1 Book\nL1 Bad')).stdout,'Book\n');
});
test('Kotlin reads values, calls a function and executes a loop',async()=>{
  const code='fun enough(n: Int): Boolean { return n >= 20 }\nfun main() {\n var count=0\n repeat(3) {\n if(enough(readln().toInt())) { count++ }\n }\n println(count)\n}';
  assert.equal((await compileAndRun(assets,'kotlin',code,'20\n15\n30')).stdout,'2\n');
});
test('Invalid code reports diagnostics',async()=>{
  await assert.rejects(compileAndRun(assets,'java','public class Main { bad }',''),/Line 1/);
});
