/* Photographic compositing, not a WebGL camera model. All transforms move complete images. */
(() => {
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const between = (p, a, b) => ease((p - a) / (b - a));
  const boundaries = [0, .15, .30, .38, .52, .66, .83];
  const chapters = [
    ['01', 'OBSERVE', 'Before the shutter,<br>there’s a <em>feeling.</em>', 'An eye for the moments that matter.'],
    ['02', 'PREPARE', 'Be present.<br>Let life <em>unfold.</em>', 'A little patience. A different perspective.'],
    ['03', 'CAPTURE', 'A fraction of a second.<br>A feeling <em>forever.</em>', 'Some moments only happen once.'],
    ['03', 'THROUGH THE LENS', 'Closer to<br>the <em>moment.</em>', 'Light, glass, and a way of seeing.'],
    ['04', 'REVIEW', 'There it is.<br>Something <em>real.</em>', 'The moment, held in a single frame.'],
    ['05', 'REFINE', 'Care in<br>every <em>detail.</em>', 'A subtle grade. The same honest feeling.'],
    ['06', 'DELIVER', 'Yours to keep.<br>Always to <em>remember.</em>', 'From our camera to your collection.']
  ];
  const safe = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const photo = (src, alt, cls = '') => {
    const custom = src === 'wedding.jpg' ? window.storyPhoto : null;
    return `<img class="${cls}" src="${custom ? custom.url : '/camera/'+src}" alt="${safe(custom ? custom.alt : alt)}" width="${custom?.width || 1536}" height="${custom?.height || 1024}" decoding="async">`;
  };
  const rear = () => `<div class="rear-composite">${photo('rear-camera.jpg','Generic mirrorless camera, rear view')}<div class="rear-display">${photo('wedding.jpg','The original wedding portrait on the rear LCD')}<span class="screen-glare"></span></div></div>`;
  const monitor = () => `<div class="monitor-composite">${photo('editing-studio.jpg','Photographic editing monitor in a softly lit studio')}<div class="monitor-display"><div class="editor-toolbar"><span>STUDIO / COLOUR</span><span>01 — ORIGINAL FRAME</span></div><div class="editing-photo">${photo('wedding.jpg','The exact same wedding portrait, final colour grade')}<div class="before-overlay">${photo('wedding.jpg','The exact same wedding portrait before colour grading')}</div><span class="grade-divider"></span></div><div class="editor-bottom"><span>BEFORE</span><span>AFTER</span></div><span class="screen-glare"></span></div></div>`;
  const delivery = () => `<div class="delivery-window"><div class="delivery-bar"><span class="delivery-wordmark">${safe(window.studioSettings?.name || 'Creative Nest Official')}</span><span>YOUR COLLECTION</span><span>01 / 03</span></div><div class="delivery-heading"><span>THE FINISHED COLLECTION</span><h3>${safe(window.storyPhoto?.title || 'A quiet kind of forever.')}</h3></div>${photo('wedding.jpg','The same finished wedding portrait in its delivery gallery','delivered-photo')}<div class="delivery-bottom"><span>A moment, beautifully kept.</span><span>${safe(window.studioSettings?.name || 'Creative Nest Official')} ↗</span></div></div>`;
  const visuals = () => [
    photo('photographer.jpg','Fictional photographer holding a camera','person-scene'),
    photo('photographer-shooting.jpg','The same fictional photographer looking through the viewfinder','person-scene'),
    photo('camera.jpg','A professional mirrorless camera in directional studio light','front-scene'),
    photo('lens.jpg','Realistic lens glass and optical reflections','lens-scene'), rear(), monitor(), delivery()
  ];

  window.cinematicMarkup = () => `<section class="story-track cinema-track" id="journey" aria-label="From capture to memory"><div class="cinema-stage"><div class="cinema-top"><span>THE ART OF REMEMBERING</span><a href="#selected">Skip story <span>↓</span></a></div><div class="scene-stack">${visuals().map((v,i)=>`<div class="cinema-layer layer-${i}" data-scene="${i}" aria-hidden="${i!==0}" style="opacity:${i===0?1:0}"><div class="scene-plane">${v}</div></div>`).join('')}</div><div class="cinema-shade"></div><div class="optical-bloom"></div><div class="chapter-copy">${chapters.map((c,i)=>`<div class="chapter" data-chapter="${i}" aria-hidden="${i!==0}" style="opacity:${i===0?1:0}"><div class="eyebrow">${c[0]} / ${c[1]}</div><h2>${c[2]}</h2><p>${c[3]}</p></div>`).join('')}</div><label class="cinema-grade" hidden><span>Compare the colour</span><span class="grade-labels">Before <input id="cinema-grade" type="range" min="0" max="100" value="50" aria-label="Before and after colour grade"> After</span></label><div class="cinema-bottom"><div class="chapter-nav" aria-label="Story chapters">${['Observe','Prepare','Capture','Review','Refine','Deliver'].map((name,i)=>`<button data-chapter-jump="${[0,.19,.32,.57,.73,.91][i]}"><span>0${i+1}</span>${name}<i></i></button>`).join('')}</div><span class="cinema-footnote">GENERATED DEMONSTRATION IMAGERY</span></div><output class="review-readout" hidden aria-label="Story progress"></output></div></section>`;

  window.mountCinematic = function () {
    const track = document.querySelector('.cinema-track');
    if (!track) return () => {};
    const params = new URLSearchParams(location.search);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || params.get('motion') === 'reduce') {
      track.classList.add('cinema-reduced');
      track.innerHTML = `<section class="content still-story"><div class="eyebrow">FROM CAPTURE TO KEEP</div><h2>A little care.<br>At <em>every step.</em></h2><a class="text-link" href="#selected">Skip to selected work ↗</a>${visuals().map((v,i)=> i===2?'':`<article><div><div class="eyebrow">${chapters[i][0]} / ${chapters[i][1]}</div><h3>${chapters[i][2]}</h3><p>${chapters[i][3]}</p></div><div class="still-visual layer-${i}">${v}</div></article>`).join('')}</section>`;
      return () => {};
    }
    const layers = [...track.querySelectorAll('.cinema-layer')];
    const planes = layers.map(el => el.querySelector('.scene-plane'));
    const text = [...track.querySelectorAll('.chapter')];
    const nav = [...track.querySelectorAll('[data-chapter-jump]')];
    const bloom = track.querySelector('.optical-bloom');
    const gradeLabel = track.querySelector('.cinema-grade');
    const gradeInput = track.querySelector('#cinema-grade');
    const before = track.querySelector('.before-overlay');
    const divider = track.querySelector('.grade-divider');
    const output = track.querySelector('.review-readout');
    const stage = track.querySelector('.cinema-stage');
    const events = new AbortController();
    let start = 0, distance = 1, target = 0, progress = 0, frame = 0, lastTime = 0;
    let disposed = false, customGrade = null, active = -1;
    const mobile = () => innerWidth <= 800;
    const setGrade = value => {
      before.style.clipPath = `inset(0 ${value}% 0 0)`;
      divider.style.left = `${100-value}%`;
    };
    gradeInput.addEventListener('input', () => { customGrade = +gradeInput.value; setGrade(customGrade); }, {signal:events.signal});
    function measure() {
      start = track.getBoundingClientRect().top + scrollY;
      distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
      updateTarget();
    }
    function updateTarget() {
      const next = clamp((scrollY - start) / distance);
      if(next === target && progress === target) return;
      target = next;
      if (!frame && !disposed) { lastTime = 0; frame = requestAnimationFrame(tick); }
    }
    function render(p) {
      // Neighbouring photographs overlap for the entire dissolve. No DOM or image swaps on scroll.
      const fades = boundaries.slice(1).map(b => between(p,b-.03,b));
      const weights = [1-fades[0], ...fades.slice(0,-1).map((f,i)=>f*(1-fades[i+1])), fades.at(-1)];
      let dominant = weights.indexOf(Math.max(...weights));
      layers.forEach((el,i) => {
        el.style.opacity = weights[i].toFixed(4);
        el.style.visibility = weights[i] < .001 ? 'hidden' : 'visible';
        // Fade one caption out before the next appears, avoiding doubled letterforms.
        text[i].style.opacity = Math.max(0,(weights[i]-.5)*2).toFixed(4);
        text[i].style.transform = `translate3d(0,${(1-weights[i])*10}px,0)`;
        text[i].style.visibility = weights[i] < .001 ? 'hidden' : 'visible';
      });
      if (dominant !== active) {
        active = dominant;
        layers.forEach((el,i)=>el.setAttribute('aria-hidden',String(i!==active)));
        text.forEach((el,i)=>el.setAttribute('aria-hidden',String(i!==active)));
        stage.dataset.active = String(active);
        nav.forEach((el,i)=>el.setAttribute('aria-current',String(i===(active>2?active-1:active))));
      }
      const observation = between(p,0,.16), preparation = between(p,.12,.32);
      planes[0].style.transform = `scale(${1+observation*.045}) translate3d(${-observation*.35}%,0,0)`;
      planes[1].style.transform = `scale(${1.015+preparation*.065})`;
      const push = between(p,.25,.405);
      planes[2].style.transform = `scale(${1+push*.38})`;
      const optical = between(p,.35,.545);
      planes[3].style.transform = `scale(${1+optical*(mobile()?.22:.43)})`;
      const review = between(p,.49,.68);
      planes[4].style.transform = `perspective(1800px) translate3d(${(1-review)*2}%,${(1-review)*9}px,0) rotateY(${(1-review)*-3}deg) scale(${.94+review*.07})`;
      const edit = between(p,.63,.85);
      planes[5].style.transform = `scale(${1+edit*.045})`;
      const deliver = between(p,.80,1);
      planes[6].style.transform = `perspective(2000px) translate3d(0,${(1-deliver)*22}px,0) rotateY(${(1-deliver)*-2}deg) scale(${.97+deliver*.03})`;
      const exposure = Math.max(0,1-Math.abs(p-.32)/.012);
      bloom.style.opacity = (exposure*.13).toFixed(4);
      gradeLabel.hidden = active!==5;
      gradeLabel.style.opacity = weights[5].toFixed(4);
      if(customGrade===null){const amount=between(p,.68,.80)*100;setGrade(amount);gradeInput.value=String(Math.round(amount));}
      const steps = [0,.15,.30,.52,.66,.83,1];
      nav.forEach((el,i)=>el.style.setProperty('--fill',`${clamp((p-steps[i])/(steps[i+1]-steps[i]))*100}%`));
      if(params.has('review')){output.hidden=false;output.value=`${(p*100).toFixed(1)}% · ${chapters[active][1]}`;}
    }
    function tick(time) {
      frame=0;
      if(disposed) return;
      const dt=lastTime?Math.min(64,time-lastTime):16.67;lastTime=time;
      progress += (target-progress)*(1-Math.exp(-dt/85));
      if(Math.abs(target-progress)<.00002) progress=target;
      render(progress);
      if(progress!==target) frame=requestAnimationFrame(tick);
    }
    nav.forEach(el=>el.addEventListener('click',()=>scrollTo({top:start+distance*+el.dataset.chapterJump,behavior:'smooth'}),{signal:events.signal}));
    track.querySelectorAll('img').forEach(img=>{if(img.decode)img.decode().catch(()=>{});});
    addEventListener('scroll',updateTarget,{passive:true});
    addEventListener('resize',measure,{passive:true});
    const observer = new ResizeObserver(measure);observer.observe(track);
    ['header','.hero','.process-intro'].forEach(selector=>{const element=document.querySelector(selector);if(element)observer.observe(element);});
    if(document.fonts)document.fonts.ready.then(()=>{if(!disposed)measure();});
    measure();progress=target;render(progress);
    return () => {disposed=true;events.abort();cancelAnimationFrame(frame);removeEventListener('scroll',updateTarget);removeEventListener('resize',measure);observer.disconnect();};
  };
})();
