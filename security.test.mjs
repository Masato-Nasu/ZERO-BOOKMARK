import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const codec=await import('data:text/javascript;base64,'+Buffer.from(read('./codec.js')).toString('base64'));
const nodeCodec=await import('./codec.node.mjs');
for(const c of [codec,nodeCodec]){
 const url='https://example.com/path?q=1#x';
 assert.equal(c.extractUrlFromFilename(c.makeFilename('日本語',url)),url);
 for(const bad of ['javascript:alert(1)','file:///tmp/x','https://user:pass@example.com/']){
  assert.throws(()=>c.makeFilename('bad',bad));
  const encoded=Buffer.from(bad).toString('base64url');
  assert.throws(()=>c.extractUrlFromFilename('test__0B__'+encoded));
 }
 assert.throws(()=>c.extractUrlFromFilename('a'.repeat(260)+'__0B__'+Buffer.from(url).toString('base64url')));
}
const elements=new Map(),opened=[];
const el=id=>{if(!elements.has(id))elements.set(id,{hidden:false,disabled:false,addEventListener(n,fn){this[n]=fn},classList:{add(){},remove(){}}});return elements.get(id)};
const document={querySelector:el};
const chrome={tabs:{query:async()=>[{url:'https://example.com/',title:'Test'}],create:async x=>opened.push(x.url)}};
const sandbox={document,chrome,URL,makeFilename:codec.makeFilename,extractUrlFromFilename:codec.extractUrlFromFilename,normalizeUrl:codec.normalizeUrl};
vm.runInNewContext(read('./popup.js').replace(/^import [^\n]+\n/,''),sandbox);
const file={name:codec.makeFilename('bookmark','https://example.com/'),size:0};
sandbox.openZeroByte(file);
assert.equal(opened.length,0);
assert.equal(el('#confirm-open').hidden,false);
assert.match(el('#open-status').textContent,/https:\/\/example\.com\//);
await el('#confirm-open').click();
assert.deepEqual(opened,['https://example.com/']);
await el('#confirm-open').click();
assert.equal(opened.length,1);
sandbox.openZeroByte(file);sandbox.openZeroByte({name:file.name,size:1});
await el('#confirm-open').click();assert.equal(opened.length,1);
assert.deepEqual(JSON.parse(read('./manifest.json')).permissions,['activeTab']);
console.log('PASS — destination confirmation, credentials rejected, minimal permissions');
