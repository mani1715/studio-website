import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {sites} from './content.mjs';
const root=path.resolve('dist');let pages=0,links=0,images=0;
const errors=[];
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]);}
assert.equal(sites.length,10,'The collection must contain ten studios');
for(const file of walk(root).filter(x=>x.endsWith('.html'))){
 const html=fs.readFileSync(file,'utf8');pages++;
 if((html.match(/<h1\b/g)||[]).length!==1)errors.push(`${file}: expected one h1`);
 if(!html.includes('<title>')||!html.includes('name="description"'))errors.push(`${file}: missing metadata`);
 if(html.includes('undefined')||html.includes('[object Object]'))errors.push(`${file}: unresolved content`);
 for(const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)){
  const url=m[1];if(!url.startsWith('/'))continue;links++;
  let dest=path.join(root,url.split(/[?#]/)[0]);if(url.split(/[?#]/)[0].endsWith('/'))dest=path.join(dest,'index.html');
  if(!fs.existsSync(dest))errors.push(`${path.relative(root,file)}: missing ${url}`);
 }
 for(const m of html.matchAll(/<img\b[^>]*>/g)){
  if(!m[0].includes('src='))continue;images++;
  if(!/alt="[^"]+"/.test(m[0]))errors.push(`${file}: image without meaningful alt text`);
 }
}
for(const s of sites){assert.equal(s.projects.length,3);assert.equal(s.services.length,3);assert.equal(new Set(s.projects.map(p=>p.slug)).size,3);}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`PASS: ${sites.length} studios, ${pages} HTML documents, ${links} local references, ${images} described images. No broken local links or assets.`);
