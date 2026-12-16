(()=>{
 const sales=document.querySelector('.atelier-sales');
 if(!sales)return;
 const {email,name,url,origin}=sales.dataset;
 const panel=document.querySelector('.quote-panel'),message=panel.querySelector('textarea'),send=panel.querySelector('#email-quote');
 const address=path=>new URL(path,origin||location.origin).href;
 function compose(designs){
  const list=designs.map(d=>d.name+' — '+address(d.url)).join('\n');
  const topic=designs.length===1?designs[0].name+' website design':designs.length?'my shortlisted designs':'a custom photography website';
  message.value='Hi Metechq for Studios, I’m interested in '+(designs.length===1?'the ':'')+topic+'. Could you share what’s included and send me a quote?\n\n'+(list||address('/'));
  const refresh=()=>send.href='mailto:'+email+'?subject='+encodeURIComponent('Metechq for Studios website quote — '+topic)+'&body='+encodeURIComponent(message.value);
  message.oninput=refresh;refresh();panel.showModal();
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('[data-quote]');if(!link)return;
  event.preventDefault();compose(link.designs|| (name?[{name,url}]:[]));
 });
 panel.querySelector('button').onclick=()=>panel.close();
 if(name){
  document.body.classList.add('atelier-preview');
  const annotate=()=>{
   const form=document.querySelector('#enquiry, #inquiry-form');
   if(!form||form.querySelector('.sample-enquiry'))return;
   const note=document.createElement('div');note.className='sample-enquiry';
   note.innerHTML='<strong>Preview an enquiry</strong><p>Sample form only. Nothing is sent or booked. Use example details.</p><a data-quote href="mailto:'+email+'">Request a website quote from Metechq for Studios ↗</a>';
   form.prepend(note);
  };
  if(url.startsWith('/camera/'))new MutationObserver(annotate).observe(document.querySelector('main'),{childList:true,subtree:true});
  if(!document.body.hasAttribute('data-connected'))annotate();
 }
})();
