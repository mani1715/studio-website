const frames=[
  ['01 · OBSERVE','0%','story-0.jpg'],
  ['02 · PREPARE','15%','story-15.jpg'],
  ['03 · THROUGH THE LENS','38%','story-38.jpg'],
  ['04 · REVIEW','52%','story-52.jpg'],
  ['05 · REFINE','66%','story-66.jpg'],
  ['06 · DELIVER','83%','story-83.jpg']
];
document.querySelector('#frames').innerHTML=frames.map(([label,position,file])=>`<article><div class="eyebrow">${label} · ${position}</div><img style="display:block;width:100%;height:auto;margin-top:20px" src="verification/revision-2/${file}" alt="Verified browser capture of ${label.toLowerCase()} at ${position}" loading="lazy"></article>`).join('');
