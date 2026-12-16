import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';

// Exercise the shipped shortlist renderer and the real download callback.
const data=JSON.parse(fs.readFileSync('dist/designs.json','utf8'));
const cameras=['metechq','astra','creative-nest'];
const expected=cameras.map(id=>'/camera/'+id+'/');
assert.equal(data.length,13);
const element=tag=>({tag,children:[],dataset:{},classList:{add(){},remove(){}},
 addEventListener(event,fn){this[event]=fn},append(...children){this.children.push(...children)},
 replaceChildren(){this.children=[]},showModal(){this.open=true},click(){},focus(){},setAttribute(k,v){this[k]=v}});
const nodes=Object.fromEntries(['#shortlist-dialog','#shortlist-items','#quote-shortlist','#download-shortlist','#show-shortlist','.dialog-close','#shortlist-count','.atelier-sales'].map(s=>[s,element('div')]));
nodes['#shortlist-dialog'].querySelector=s=>nodes[s];
let download;
const context={document:{body:element('body'),querySelector:s=>nodes[s],querySelectorAll:()=>[],createElement:element},
 localStorage:{getItem:()=>JSON.stringify(cameras),setItem(){}},window:element('window'),location:{origin:'https://example.test'},
 Blob,URL:{createObjectURL(blob){download=blob;return 'blob:test'},revokeObjectURL(){}},setTimeout(){},
 fetch:async()=>({ok:true,json:async()=>data})};
vm.runInNewContext(fs.readFileSync('dist/app.js','utf8'),context);
await nodes['#show-shortlist'].click({currentTarget:nodes['#show-shortlist']});
function links(node){return node.tag==='a'?[node.href]:node.children.flatMap(links)}
assert.deepEqual(links(nodes['#shortlist-items']),expected.flatMap(url=>[url,url,url]));
assert.deepEqual(nodes['#quote-shortlist'].designs.map(d=>d.url),expected);
nodes['#download-shortlist'].click();
const exported=await download.text();
for(const url of expected)assert(exported.includes(context.location.origin+url));
for(const d of data){
 const page=fs.readFileSync('dist'+d.url+'index.html','utf8');
 assert(page.includes('data-url="'+d.url+'"')&&page.includes('Get this design')&&page.includes('noindex'));
 assert(!page.includes('href="/admin/'));
}
console.log('PASS: 13 preview CTAs and camera shortlist thumbnails, titles, buttons, quote selection and exported URLs.');
