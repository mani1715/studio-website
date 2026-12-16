import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Readable,Writable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {handler} from './server.mjs';
import {init} from './desk.mjs';
import {sites} from './content.mjs';
init();
const before=fs.existsSync('studio-data/desk.json')?fs.readFileSync('studio-data/desk.json'):null;
let auth='',proof='',created='';
async function call(path,data,cookie='',expect=200){
 const req=Readable.from(data===undefined?[]:[Buffer.isBuffer(data)?data:Buffer.from(JSON.stringify(data))]);req.url=path;req.headers={host:'127.0.0.1:4183','x-atelier':'1',cookie};req.method=data===undefined?'GET':'POST';
 let result=[],code,session;
 const res=new Writable({write(chunk,_,done){result.push(chunk);done()}});res.setHeader=(k,v)=>session=v.split(';')[0];res.writeHead=n=>code=n;
 await handler(req,res);await finished(res);assert.equal(code,expect,path+' '+code);if(session?.startsWith('atelier='))auth=session;else if(session)proof=session;
 return path.includes('/photo/')&&code===200?Buffer.concat(result):JSON.parse(Buffer.concat(result))
}
try{
 delete process.env.RESEND_API_KEY;
 await call('/api/studios',undefined,'',401);
 await call('/desk/login',{key:fs.readFileSync('studio-data/owner-key.txt','utf8')});
 assert.equal((await call('/api/studios',undefined,auth)).studios.length,10);
 for(const {id} of sites){
 const p='/desk/'+id+'/';await call(p+'dashboard',undefined,'',401);
 const r=await call(p+'request',{name:'Test',email:'qa@example.invalid',date:'2099-02-17',service:'Portraits',message:'Test only',consent:true});
 await call(p+'status',{id:r.reference,state:'Confirmed'},auth);
 assert((await call(p+'info')).closed.includes('2099-02-17'));
 await call(p+'request',{name:'QA',email:'qa@example.invalid',date:'2099-02-17',service:'Portraits',message:'Test only',consent:true},'',400);
 const html=fs.readFileSync('dist/'+id+'/work/index.html','utf8');assert.equal(html.match(/data-category=/g).length,3);assert(html.includes('data-room="tour"'));
 }
 const p='/desk/maison/',password='temporary gallery password';
 const {id}=await call(p+'gallery',{name:'Smoke check',password},auth);
 const image=fs.readFileSync('dist/camera/lens.jpg');await call(p+'upload/'+id,image,auth);
 const g=await call(p+'unlock',{id,password});created=g.photos[0];
 await call(p+'photo/'+created,undefined,'',403);await call('/desk/form/photo/'+created,undefined,proof,403);
 assert((await call(p+'photo/'+created,undefined,proof)).equals(image));assert.equal((await call(p+'star',{file:created},proof)).stars.length,1);
 await call(p+'revoke',{id},auth);await call(p+'photo/'+created,undefined,proof,403);
 console.log('PASS — admin access, ten inboxes, booking conflicts, portfolio categories, private download, gallery isolation, favourites and revocation.');
}finally{if(before)fs.writeFileSync('studio-data/desk.json',before);else if(fs.existsSync('studio-data/desk.json'))fs.unlinkSync('studio-data/desk.json');if(created)fs.unlinkSync('studio-data/'+created)}
