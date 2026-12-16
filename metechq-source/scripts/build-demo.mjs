// Exports a presentation-only site from fresh demonstration content, never the owner's database.
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,mkdir,cp,mkdtemp,rm} from 'node:fs/promises';
import {openStore} from '../server/store.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const target=path.join(root,'client-demo');
const temporary=await mkdtemp(path.join(os.tmpdir(),'metechq-demo-'));
let store;
try{
  store=openStore(temporary);
  const content=store.content();
  for(const photo of content.photos){const media=store.get('SELECT file,thumbnail FROM media WHERE id=?',photo.id);photo.url=media.file;photo.thumb=media.thumbnail;}
  await mkdir(target,{recursive:true});
  for(const file of ['style.css','refinement.css','studio.css','editorial.css','app.js','cinematic.js','favicon.svg'])await cp(path.join(root,file),path.join(target,file));
  await cp(path.join(root,'assets'),path.join(target,'assets'),{recursive:true});
  await cp(path.join(root,'demo','workspace.html'),path.join(target,'workspace.html'));
  await cp(path.join(root,'demo','workspace.js'),path.join(target,'workspace.js'));
  await cp(path.join(root,'demo','workspace.css'),path.join(target,'workspace.css'));
  const html=(await readFile(path.join(root,'index.html'),'utf8'))
    .replace('<main id="main">','<div class="client-preview-note"><span>CLIENT PREVIEW · DEMONSTRATION IMAGERY</span><a href="workspace.html">Explore the admin workspace ↗</a></div><main id="main">')
    .replace('href="admin.html">Studio admin ↗','href="workspace.html">Admin workspace tour ↗')
    .replace('<script src="cinematic.js','<script src="demo-data.js"></script><script src="cinematic.js');
  await writeFile(path.join(target,'index.html'),html);
  await writeFile(path.join(target,'demo-data.js'),'window.CLIENT_DEMO = '+JSON.stringify(content).replaceAll('<','\\u003c')+';\n');
  await writeFile(path.join(target,'studio.css'),(await readFile(path.join(target,'studio.css'),'utf8'))+'\n.client-preview-note{display:flex;justify-content:space-between;gap:12px;padding:12px 4.5%;background:#23231f;color:#d4c5aa;font-size:9px;letter-spacing:1px}.client-preview-note a{text-decoration:underline;text-underline-offset:4px}@media(max-width:800px){.client-preview-note{font-size:8px;flex-wrap:wrap;padding:12px 20px}}\n');
  await writeFile(path.join(target,'READ ME FIRST.txt'),'METECHQ — CLIENT DEMO\n\nExtract this entire folder, then open index.html in Chrome, Edge, Safari or Firefox. No Node.js or server installation is needed. Keep the assets folder with the HTML files. The optional web fonts need internet; local fallback fonts work offline.\n\nExplore the homepage, story chapters, Stories overview, individual collections, portfolio filters, photo viewer, introduction, booking process, FAQs and the read-only admin workspace tour.\n\nThis presentation contains generated demo photographs. Enquiries do not send messages or save personal details in this version. Admin upload/edit/publish features are functional in the separate complete server package, not this read-only tour.\n\nStudio contact details will be supplied before launch. No hosting or domain has been configured.\n');
  console.log('Client demo exported: '+target+'\nOpen index.html directly; no private database, credentials or enquiries are exported.');
}finally{
  store?.db.close();
  const resolved=path.resolve(temporary),parent=path.resolve(os.tmpdir())+path.sep;
  if(!resolved.startsWith(parent)||!path.basename(resolved).startsWith('metechq-demo-'))throw new Error('Unexpected temporary directory');
  await rm(resolved,{recursive:true,force:true});
}
