import {fileURLToPath} from 'node:url';
import {init,owner,desk} from './desk.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {sites} from './content.mjs';
import {readStore,saveStore,rawStudio,validate,profileFields} from './cms.mjs';
const port=Number(process.env.STUDIO_PORT||4183);
const root=path.resolve('dist'),run=promisify(execFile);let busy=false;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function body(req,max=2e6){let chunks=[],n=0;for await(const c of req){n+=c.length;if(n>max)throw Error('File too large');chunks.push(c);}return Buffer.concat(chunks);}
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
export const handler=async(req,res)=>{try{if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)){json(res,403,{error:'Local access only'});return;}const url=new URL(req.url,'http://127.0.0.1:4173');
 if(url.pathname.startsWith('/desk/')||url.pathname.startsWith('/api/')){
  if(req.headers.origin&&req.headers.origin!==('http://'+req.headers.host)&&req.headers.origin!==process.env.PUBLIC_ORIGIN)return json(res,403,{error:'Origin rejected'});
  if(url.pathname.startsWith('/desk/'))return await desk(req,res,url,body,json);
  if(!owner(req))return json(res,401,{error:'Sign in with your studio owner key.'});
  
  if(req.method!=='GET'&&req.headers['x-studio-admin']!=='local'){json(res,403,{error:'Open the local studio manager'});return;}
  if(url.pathname==='/api/studios'&&req.method==='GET')return json(res,200,{studios:sites.map(({id,name})=>({id,name})),profileFields});
  const id=url.pathname.split('/')[3];if(!sites.some(s=>s.id===id))return json(res,404,{error:'Unknown studio'});
  if(req.method==='GET'&&url.pathname===`/api/studio/${id}`){const draft=readStore('drafts')[id];return json(res,200,{studio:draft||rawStudio(id),hasDraft:!!draft});}
  if(req.method==='POST'&&url.pathname.endsWith('/upload')){const bytes=await body(req,8*1024*1024);let ext;if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)ext='jpg';else if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))ext='png';else if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')ext='webp';else throw Error('Upload a JPEG, PNG or WebP photograph');fs.mkdirSync(path.join(root,'uploads'),{recursive:true});const name=randomUUID()+'.'+ext;fs.writeFileSync(path.join(root,'uploads',name),bytes);return json(res,200,{url:'/uploads/'+name});}
  if(req.method==='POST'&&url.pathname.endsWith('/draft')){const studio=validate(JSON.parse((await body(req)).toString()),id);const drafts=readStore('drafts');drafts[id]=studio;saveStore('drafts',drafts);return json(res,200,{saved:true});}
  if(req.method==='POST'&&url.pathname.endsWith('/apply')){if(busy)return json(res,409,{error:'Another update is in progress'});busy=true;const old=readStore('published');try{const draft=readStore('drafts')[id];if(!draft)throw Error('Save a draft first');saveStore('previous',old);saveStore('published',{...old,[id]:validate(draft,id)});await run(process.execPath,['build.mjs'],{cwd:process.cwd()});return json(res,200,{applied:true});}catch(e){saveStore('published',old);await run(process.execPath,['build.mjs'],{cwd:process.cwd()});throw e;}finally{busy=false;}}
  return json(res,404,{error:'Unknown action'});
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}let p=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);return res.end();}if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');if(!fs.existsSync(p)){res.writeHead(404);return res.end('Page not found');}res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();if(process.env.ATELIER_STUDIO_MODE==='1'&&p.endsWith('.html'))return res.end(fs.readFileSync(p,'utf8').replace(' data-site=', ' data-connected data-site='));
 fs.createReadStream(p).pipe(res);
 }catch(e){json(res,400,{error:e.message});}};
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){init();http.createServer(handler).listen(port,'127.0.0.1',()=>console.log(`Studio manager: http://127.0.0.1:${port}/admin/`));
}
