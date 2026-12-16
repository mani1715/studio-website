import fs from 'node:fs';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {readStore,saveStore,dataDir,rawStudio} from './cms.mjs';
const token=()=>randomBytes(32).toString('hex'),sessions=new Map(),attempts=new Map();
const keyFile=new URL('owner-key.txt',dataDir);
export function init(){fs.mkdirSync(dataDir,{recursive:true});if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,token(),{flag:'wx',mode:0o600});}
function cookie(req,name){return (req.headers.cookie||'').split('; ').find(x=>x.startsWith(name+'='))?.slice(name.length+1)}
function session(req,name){const s=sessions.get(cookie(req,name));return s?.until>Date.now()?s.scope:null}
function issue(res,name,scope){const t=token();sessions.set(t,{scope,until:Date.now()+28800000});res.setHeader('Set-Cookie',name+'='+t+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800'+(process.env.PUBLIC_ORIGIN?.startsWith('https:')?'; Secure':''))}
export const owner=req=>session(req,'atelier')==='owner';
const str=(x,n=300)=>typeof x==='string'?x.trim().slice(0,n):'';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
const dateOK=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d>=today()&&new Date(d).toISOString().slice(0,10)===d;
function limit(key,max){const now=Date.now(),a=(attempts.get(key)||[]).filter(t=>now-t<60000);if(a.length>=max)throw Error('Please wait a minute and try again.');a.push(now);attempts.set(key,a)}
async function mail(to,subject,text){if(!process.env.RESEND_API_KEY||!process.env.MAIL_FROM||!to)return 'Not configured';try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to:[to],subject,text}),signal:AbortSignal.timeout(8000)});return r.ok?'Accepted':'Failed'}catch{return 'Failed'}}
export async function desk(req,res,url,body,json){
 const [, ,id,action,file]=url.pathname.split('/'),reply=(data,status=200)=>json(res,status,data);
 const post=req.method==='POST',ip=req.socket?.remoteAddress||'local';
 if(post&&req.headers['x-atelier']!=='1')return reply({error:'Invalid request'},403);
 if(!post&&req.method!=='GET')return reply({},405);
 if(id==='login'&&post){limit(ip+'login',8);const b=JSON.parse(await body(req,4096));const a=Buffer.from(str(b.key)),k=fs.readFileSync(keyFile);if(a.length!==k.length||!timingSafeEqual(a,k))return reply({error:'Incorrect owner key'},403);issue(res,'atelier','owner');return reply({ok:true})}
 if(id==='logout'&&post){sessions.delete(cookie(req,'atelier'));return reply({ok:true})}
 if(!/^[a-z]+$/.test(id)||!rawStudio(id))return reply({},404);
 const admin=owner(req),privateAction=['dashboard','status','settings','gallery','upload','project','remove','revoke'].includes(action);
 if(privateAction&&!admin)return reply({error:'Sign in to the studio manager'},401);
 const b=post&&action!=='upload'?JSON.parse(await body(req,32000)):{};
 const bytes=post&&action==='upload'?await body(req,8388608):null;
 const db=readStore('desk'),s=db[id]??={requests:[],galleries:[],projects:[],closed:[],views:0,checkout:''},save=()=>saveStore('desk',db);
 const blocked=()=>[...new Set([...s.closed,...s.requests.filter(r=>r.state==='Confirmed'&&r.date).map(r=>r.date)])];
 if(action==='info'&&!post)return reply({closed:blocked(),today:today(),projects:s.projects,checkout:s.checkout});
 if(action==='visit'&&post){s.views++;save();return reply({ok:true})}
 if(action==='dashboard'&&!post)return reply({...s,galleries:s.galleries.map(({hash,salt,...g})=>g),emailReady:!!(process.env.RESEND_API_KEY&&process.env.MAIL_FROM)});
 const gid=session(req,'proof'+id),g=s.galleries.find(x=>x.id===gid);
 if(action==='photo'&&!post){if(!g?.photos.includes(file))return reply({},403);res.writeHead(200,{'Content-Type':'image/'+(file.endsWith('jpg')?'jpeg':file.split('.').pop()),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});return fs.createReadStream(new URL(file,dataDir)).pipe(res)}
 if(action==='proof'&&!post)return g?reply(gView(g)):reply({},401);
 if(!post)return reply({},405);
 if(action==='request'){
 limit(ip+'request',20);const r={id:randomUUID(),created:new Date().toISOString(),state:'New'};
 for(const k of ['name','email','service','date','location','budget','message','phone'])r[k]=str(b[k],k==='message'?4000:200);
 if(!r.name||!r.service||!/^\S+@\S+\.\S+$/.test(r.email)||!r.message||b.consent!==true)throw Error('Complete the required fields and consent to contact.');
 if(r.date&&(!dateOK(r.date)||blocked().includes(r.date)))throw Error('Choose an available date.');
 s.requests.unshift(r);save();const result=await mail(rawStudio(id).profile?.email,'New studio request',Object.values(r).join('\n'));return reply({reference:r.id,notification:result})}
 if(action==='status'){const r=s.requests.find(x=>x.id===b.id);if(!r||!['New','Contacted','Confirmed','Declined','Completed','Cancelled'].includes(b.state))throw Error('Invalid request');
 if(b.state==='Confirmed'&&r.state!=='Confirmed'&&r.date&&(!dateOK(r.date)||blocked().includes(r.date)))throw Error('This date is unavailable.');
 const notify=b.state==='Confirmed'&&r.state!==b.state;r.state=b.state;save();return reply({email:notify?await mail(r.email,rawStudio(id).name+' — confirmation','Confirmed: '+r.service+' '+r.date+'\nReference '+r.id):null})}
 if(action==='settings'){const link=str(b.checkout,1000);if(link&&(!link.startsWith('https://')||!new URL(link).hostname))throw Error('Enter a secure hosted payment link');s.checkout=link;s.closed=b.closed.filter(dateOK);save();return reply({ok:true})}
 if(action==='gallery'){limit(ip+'create',12);const salt=token();if(!str(b.name)||str(b.password).length<12)throw Error('Use a gallery name and a passphrase of at least 12 characters');const entry={name:str(b.name),id:randomUUID(),salt,hash:scryptSync(str(b.password),salt,32).toString('hex'),photos:[],stars:[]};s.galleries.push(entry);save();return reply({id:entry.id})}
 if(action==='revoke'){s.galleries=s.galleries.filter(x=>x.id!==b.id);save();return reply({ok:true})}
 if(action==='upload'){let ext=bytes.subarray(0,3).toString('hex')==='ffd8ff'?'jpg':bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':'';if(!ext)throw Error('Choose JPEG, PNG or WebP');const name=randomUUID()+'.'+ext;
 const target=s.galleries.find(x=>x.id===file);if(!target)throw Error('Gallery unavailable');fs.writeFileSync(new URL(name,dataDir),bytes);target.photos.push(name);save();return reply({ok:true})}
 if(action==='unlock'){limit(ip+'proof',8);const t=s.galleries.find(x=>x.id===b.id);if(!t||!timingSafeEqual(scryptSync(str(b.password),t.salt,32),Buffer.from(t.hash,'hex')))return reply({error:'Check your gallery code and passphrase'},403);issue(res,'proof'+id,t.id);return reply(gView(t))}
 if(action==='lock'){sessions.delete(cookie(req,'proof'+id));return reply({ok:true})}
 if(action==='star'&&g?.photos.includes(b.file)){g.stars=g.stars.includes(b.file)?g.stars.filter(x=>x!==b.file):[...g.stars,b.file];save();return reply(gView(g))}
 if(action==='project'){const images=b.images.filter(x=>/^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(x)&&fs.existsSync('dist'+x));if(!images.length||!str(b.title)||!str(b.category))throw Error('Add a project title, category and photographs');s.projects.unshift({id:randomUUID(),title:str(b.title),category:str(b.category),story:str(b.story,4000),images});save();return reply({ok:true})}
 if(action==='remove'){s.projects=s.projects.filter(x=>x.id!==b.id);save();return reply({ok:true})}
 return reply({error:'Unavailable'},404)
}
function gView({name,photos,stars}){return {name,photos,stars}}
