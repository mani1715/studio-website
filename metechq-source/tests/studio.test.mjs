import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { createApp } from '../server/index.mjs';
import { DatabaseSync, backup } from 'node:sqlite';

test('complete studio lifecycle and access controls', async t => {
  const directory=await mkdtemp(path.join(os.tmpdir(),'astra-test-'));
  let app,base,cookie='',csrf='',photoId,collectionId;
  const credentials={email:'owner@example.test',password:' test-only-long-password '};
  async function start(){app=await createApp({dataDir:directory,setupToken:'test-only-setup-code'});await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));base=app.origin();}
  async function stop(){if(app?.server.listening)await new Promise(resolve=>app.server.close(resolve));}
  async function request(url,{method='GET',data,raw,authenticated=true,origin=base,extra={}}={}){
    const headers={Origin:origin,...(authenticated?{Cookie:cookie,'X-CSRF-Token':csrf}:{}),...extra};
    if(data!==undefined)headers['Content-Type']='application/json';
    const response=await fetch(base+url,{method,headers,body:raw??(data===undefined?undefined:JSON.stringify(data))});
    const result=await response.json();return {status:response.status,data:result,response};
  }
  const write=(url,data,method='PUT')=>request(url,{method,data});
  await start();
  t.after(async()=>{await stop();const target=path.resolve(directory),parent=path.resolve(os.tmpdir())+path.sep;assert.ok(target.startsWith(parent)&&path.basename(target).startsWith('astra-test-'));await rm(target,{recursive:true,force:true});});
  await t.test('private APIs reject visitors; setup is protected and one-time',async()=>{
    assert.equal((await request('/api/admin/content',{authenticated:false})).status,401);
    assert.equal((await request('/api/setup',{method:'POST',authenticated:false,data:{...credentials,token:'wrong'}})).status,403);
    const response=await request('/api/setup',{method:'POST',authenticated:false,data:{...credentials,token:'test-only-setup-code'}});
    assert.equal(response.status,201);cookie=response.response.headers.get('set-cookie').split(';')[0];csrf=response.data.csrf;
    assert.match(response.response.headers.get('set-cookie'),/HttpOnly/);assert.match(response.response.headers.get('set-cookie'),/SameSite=Strict/);
    assert.equal((await request('/api/setup',{method:'POST',data:{...credentials,token:'test-only-setup-code'}})).status,409);
    assert.ok(!app.store.get('SELECT password FROM users').password.includes(credentials.password));
  });
  await t.test('origin, CSRF and file allowlist protect the server',async()=>{
    assert.equal((await request('/api/admin/categories',{method:'POST',data:{name:'Hidden'},origin:'https://foreign.test'})).status,403);
    assert.equal((await request('/api/admin/categories',{method:'POST',data:{name:'Hidden'},extra:{'X-CSRF-Token':'wrong'}})).status,403);
    for(const file of ['/server/index.mjs','/data/studio.sqlite','/.env','/package.json','/uploads/file.webp'])assert.equal((await fetch(base+file)).status,404);
    const publicData=await request('/api/content',{authenticated:false});assert.equal(publicData.data.photos.length,5);assert.ok(publicData.data.photos.every(p=>!p.file&&!p.thumbnail));
    assert.equal(publicData.data.settings.name,'Metechq');assert.equal(publicData.data.settings.owner,'Metechq');
  });
  await t.test('invalid images and oversized uploads are rejected',async()=>{
    assert.equal((await request('/api/admin/media',{method:'POST',raw:Buffer.from('<svg/>'),extra:{'Content-Type':'image/svg+xml'}})).status,415);
    assert.equal((await request('/api/admin/media',{method:'POST',raw:Buffer.from('not an image'),extra:{'Content-Type':'image/jpeg'}})).status,422);
    const oversized=Buffer.alloc(20*1024*1024+1);
    assert.equal((await request('/api/admin/media',{method:'POST',raw:oversized,extra:{'Content-Type':'image/jpeg'}})).status,413);
  });
  await t.test('uploads become private, decoded and metadata-free optimized drafts',async()=>{
    const input=await sharp({create:{width:1000,height:700,channels:3,background:'#bda580'}}).jpeg().withMetadata({exif:{IFD0:{Artist:'private author'}}}).toBuffer();
    const response=await request('/api/admin/media',{method:'POST',raw:input,extra:{'Content-Type':'image/jpeg'}});
    assert.equal(response.status,201);photoId=response.data.id;assert.equal(response.data.status,'draft');
    assert.equal((await fetch(base+response.data.url)).status,404);
    const imageResponse=await fetch(base+response.data.url,{headers:{Cookie:cookie}});assert.equal(imageResponse.status,200);
    const metadata=await sharp(Buffer.from(await imageResponse.arrayBuffer())).metadata();assert.equal(metadata.format,'webp');assert.equal(metadata.exif,undefined);
    assert.ok(!(await request('/api/content',{authenticated:false})).data.photos.some(p=>p.id===photoId));
  });
  let photo;
  await t.test('publish validation, edits, featured state and ordering reach public content',async()=>{
    photo={title:'A new story',alt:'Warm gold studio test photograph',categoryId:'category-0',status:'published',featured:true,focalX:25,focalY:70};
    assert.equal((await write(`/api/admin/media/${photoId}`,{...photo,alt:''})).status,400);
    assert.equal((await write(`/api/admin/media/${photoId}`,photo)).status,200);
    const published=(await request('/api/content',{authenticated:false})).data.photos.find(p=>p.id===photoId);
    assert.equal(published.title,photo.title);assert.equal(published.featured,true);assert.equal(published.focalX,25);
    assert.equal((await fetch(base+published.url)).status,200);
    await write(`/api/admin/media/${photoId}/move`,{direction:-1},'POST');
    assert.equal((await request('/api/content')).data.photos.at(-2).id,photoId);
  });
  await t.test('collections keep selected order and hide draft photographs',async()=>{
    const c={title:'A collection',description:'A saved description',categoryId:'category-0',coverId:photoId,photoIds:[photoId,'sample-0'],status:'published',location:'Test location'};
    const response=await write('/api/admin/collections',c,'POST');assert.equal(response.status,201);collectionId=response.data.id;
    let collection=(await request('/api/content')).data.collections.find(c=>c.id===collectionId);assert.deepEqual(collection.photoIds,[photoId,'sample-0']);
    await write(`/api/admin/media/${photoId}`,{...photo,status:'draft'});
    collection=(await request('/api/content')).data.collections.find(c=>c.id===collectionId);assert.deepEqual(collection.photoIds,['sample-0']);assert.equal(collection.coverId,'sample-0');
    assert.equal((await fetch(base+`/media/${photoId}`)).status,404);
    await write(`/api/admin/media/${photoId}`,photo);
  });
  await t.test('replacement keeps photo and collection identity and removes superseded copies',async()=>{
    const prior=app.store.get('SELECT file FROM media WHERE id=?',photoId).file;
    const raw=await sharp({create:{width:600,height:900,channels:3,background:'#116655'}}).png().toBuffer();
    const response=await request(`/api/admin/media/${photoId}/file`,{method:'POST',raw,extra:{'Content-Type':'image/png'}});
    assert.equal(response.status,200);assert.equal(response.data.id,photoId);assert.equal(response.data.height,900);
    assert.ok(!(await readdir(path.join(directory,'uploads'))).includes(path.basename(prior)));
    assert.ok((await request('/api/content')).data.collections.find(c=>c.id===collectionId).photoIds.includes(photoId));
  });
  await t.test('studio settings, categories, and stored enquiries work',async()=>{
    const s=(await request('/api/content')).data.settings;
    assert.equal((await write('/api/admin/settings',{...s,name:'Updated Studio',storyPhotoId:photoId})).status,200);
    assert.equal((await request('/api/content')).data.settings.name,'Updated Studio');
    assert.equal((await write('/api/admin/categories/category-0',undefined,'DELETE')).status,409);
    const c=await write('/api/admin/categories',{name:'Architecture'},'POST');assert.equal(c.status,201);
    assert.equal((await write(`/api/admin/categories/${c.data.id}`,{name:'Interiors'})).status,200);
    assert.equal((await write(`/api/admin/categories/${c.data.id}`,undefined,'DELETE')).status,200);
    const enquiry={name:'Test visitor',contact:'visitor@example.test',type:'Weddings',date:'2027-02-21',location:'Test venue',message:'Please send availability.',consent:true,website:''};
    assert.equal((await request('/api/enquiries',{method:'POST',authenticated:false,data:{...enquiry,consent:false}})).status,400);
    assert.equal((await request('/api/enquiries',{method:'POST',authenticated:false,data:enquiry})).status,201);
    const inbox=await request('/api/admin/enquiries');assert.equal(inbox.data.total,1);assert.equal(inbox.data.items[0].contact,enquiry.contact);
    assert.equal((await write('/api/admin/enquiries/'+inbox.data.items[0].id,{status:'read'})).status,200);
    assert.equal((await request('/api/admin/enquiries?status=new')).data.total,0);
  });
  await t.test('FAQ and WhatsApp settings validate and round-trip to public content',async()=>{
    const s=(await request('/api/content')).data.settings;
    const faqs=[{question:'How can we book?',answer:'Send an enquiry to discuss your shoot.'}];
    assert.equal((await write('/api/admin/settings',{...s,whatsapp:'javascript:alert(1)',faqs})).status,400);
    assert.equal((await write('/api/admin/settings',{...s,faqs:[{question:'A question',answer:''}]})).status,400);
    assert.equal((await write('/api/admin/settings',{...s,faqs:Array(7).fill(faqs[0])})).status,400);
    assert.equal((await write('/api/admin/settings',{...s,whatsapp:'+91 98765 43210',faqs})).status,200);
    const saved=(await request('/api/content')).data.settings;assert.equal(saved.whatsapp,'919876543210');assert.deepEqual(saved.faqs,faqs);
    assert.equal((await write('/api/admin/settings',{...s,whatsapp:'',faqs:[]})).status,200);
    assert.deepEqual((await request('/api/content')).data.settings.faqs,[]);
  });
  await t.test('all data and login sessions survive a full server restart',async()=>{
    await stop();await start();
    assert.equal((await request('/api/session')).data.authenticated,true);
    const result=await request('/api/content');assert.equal(result.data.settings.name,'Updated Studio');assert.ok(result.data.photos.some(p=>p.id===photoId));assert.ok(result.data.collections.some(c=>c.id===collectionId));
    assert.equal((await request('/api/admin/enquiries')).data.total,1);
  });
  await t.test('bulk changes are atomic; trash is reversible and purge removes stored files',async()=>{
    assert.equal((await write('/api/admin/media/bulk',{ids:[photoId,'missing-id'],status:'draft'},'POST')).status,404);
    assert.equal((await request('/api/content')).data.photos.find(p=>p.id===photoId).status,'published');
    assert.equal((await write(`/api/admin/media/${photoId}`,undefined,'DELETE')).status,200);
    assert.equal((await fetch(base+`/media/${photoId}`)).status,404);
    assert.ok(!(await request('/api/content')).data.photos.some(p=>p.id===photoId));
    await write(`/api/admin/media/${photoId}/restore`,undefined,'POST');assert.equal(app.store.get('SELECT status FROM media WHERE id=?',photoId).status,'draft');
    assert.equal((await write(`/api/admin/media/${photoId}?permanent=true`,undefined,'DELETE')).status,409);
    await write(`/api/admin/media/${photoId}`,undefined,'DELETE');await write(`/api/admin/media/${photoId}?permanent=true`,undefined,'DELETE');
    assert.equal(app.store.get('SELECT id FROM media WHERE id=?',photoId),undefined);assert.equal((await readdir(path.join(directory,'uploads'))).length,0);
    assert.ok(!(await request('/api/content')).data.collections.find(c=>c.id===collectionId).photoIds.includes(photoId));
  });
  await t.test('password changes revoke old sessions; logout and login persist',async()=>{
    const oldCookie=cookie;
    const response=await write('/api/admin/account',{email:credentials.email,currentPassword:credentials.password,password:' changed-test-only-password '});
    assert.equal(response.status,200);cookie=response.response.headers.get('set-cookie').split(';')[0];csrf=response.data.csrf;
    assert.equal((await request('/api/admin/content',{extra:{Cookie:oldCookie}})).status,401);
    await write('/api/logout',undefined,'POST');assert.equal((await request('/api/admin/content')).status,401);
    assert.equal((await request('/api/login',{method:'POST',authenticated:false,data:credentials})).status,401);
    assert.equal((await request('/api/login',{method:'POST',authenticated:false,data:{...credentials,password:'changed-test-only-password'}})).status,401);
    assert.equal((await request('/api/login',{method:'POST',authenticated:false,data:{...credentials,password:' changed-test-only-password '}})).status,200);
  });
  await t.test('SQLite backup produces a readable consistent snapshot',async()=>{
    const snapshot=path.join(directory,'snapshot.sqlite');await backup(app.store.db,snapshot);
    const restored=new DatabaseSync(snapshot,{readOnly:true});assert.equal(restored.prepare('SELECT COUNT(*) n FROM enquiries').get().n,1);assert.equal(JSON.parse(restored.prepare('SELECT value FROM settings').get().value).name,'Updated Studio');restored.close();
  });
});
