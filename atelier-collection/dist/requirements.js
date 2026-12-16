(()=>{
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.body.classList.contains('motion-off');
 document.querySelectorAll('.selector-form').forEach(form=>{
  const choices=JSON.parse(form.querySelector('.selector-data').textContent);
  form.addEventListener('submit',e=>{e.preventDefault();const choice=choices[Number(new FormData(form).get('shoot'))];if(!choice)return;const result=form.querySelector('.selector-result');result.querySelector('h3').textContent=choice.title;result.querySelector('p:not(.kicker)').textContent=choice.description;result.querySelector('a').href=choice.url;result.hidden=false;result.scrollIntoView({block:'nearest',behavior:reduced()?'instant':'smooth'});});
 });
 const form=document.querySelector('#shoot-planner');if(!form)return;
 const service=new URLSearchParams(location.search).get('service');if(service&&[...form.elements.service.options].some(o=>o.value===service))form.elements.service.value=service;
 let note='';const result=form.querySelector('.planner-result');
 form.addEventListener('submit',e=>{e.preventDefault();const d=new FormData(form);note=`${form.dataset.studio.toUpperCase()} — SHOOT PLANNING NOTE\nA personal planning preview. Nothing has been sent or booked.\n\n`+[['service','Starting point'],['goals','What the images should do'],['mood','Atmosphere'],['details','Outfits, products or props'],['location','Location ideas'],['references','Public reference links']].map(([key,label])=>`${label}\n${String(d.get(key)||'Still to be explored').trim()}`).join('\n\n');result.querySelector('pre').textContent=note;result.hidden=false;result.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});});
 form.querySelector('[data-download-plan]').addEventListener('click',()=>{const blob=new Blob([note],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${form.dataset.studio.toLowerCase()}-shoot-plan.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 form.querySelector('[data-edit-plan]').addEventListener('click',()=>{result.hidden=true;form.elements.goals.focus();});
})();
