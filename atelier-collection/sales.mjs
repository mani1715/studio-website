export const contact={email:'ettelamaneesh@gmail.com',phone:'+918328284501',display:'8328284501'};
const configured=process.env.PUBLIC_SITE_URL || (process.env.VERCEL_ENV==='production' && process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:'');
export const origin=configured?new URL(configured).origin:'';
if(origin && !origin.startsWith('https://'))throw Error('PUBLIC_SITE_URL must use HTTPS');
export function meta(url,image){
 const index=url==='/'&&origin&&process.argv.includes('--public')&&(!process.env.VERCEL_ENV||process.env.VERCEL_ENV==='production');
 return '<meta name="robots" content="'+(index?'index,follow':'noindex,follow')+'"><meta name="twitter:card" content="summary_large_image">'+(origin&&url!=='/404.html'?'<link rel="canonical" href="'+origin+url+'"><meta property="og:url" content="'+origin+url+'"><meta property="og:image" content="'+origin+image+'">':'');
}
export const salesHead='<link rel="stylesheet" href="/sales.css"><script defer src="/sales.js"></script>';
export function salesFooter(d){
 const name=d?.name?.replaceAll('"','&quot;')||'', href='mailto:'+contact.email+'?subject='+encodeURIComponent('Website quote — '+(name||'Metechq for Studios'));
 return `<aside class="atelier-sales" aria-label="Website design enquiries" data-name="${name}" data-url="${d?.url||'/'}" data-origin="${origin}" data-email="${contact.email}">
 ${d?`<div class="purchase-bar"><a href="/#designs">← All designs</a><span>Design concept · ${name}</span><a class="purchase" data-quote href="${href}">Get this design ↗</a></div>`:''}
 <div class="sales-end"><div><small>METECHQ FOR STUDIOS / WEBSITE DESIGN</small><p>${d?'Make '+name+' your own.':'Tell me about your studio.'}</p></div><div><a class="purchase" data-quote href="${href}">Request a website quote ↗</a><a href="mailto:${contact.email}">${contact.email}</a><a href="tel:${contact.phone}">Call ${contact.display}</a></div></div></aside>
 <dialog class="quote-panel" aria-labelledby="quote-title"><button class="dismiss-quote" type="button">Close ×</button><small>METECHQ FOR STUDIOS / WEBSITE DESIGN</small><h2 id="quote-title">Request a website quote</h2><p>Review your message, then open your email app to add details and send it.</p><textarea aria-label="Your quote request" rows="6"></textarea><a class="purchase" id="email-quote" href="${href}">Open email app ↗</a><p>Or copy your message and email <a href="mailto:${contact.email}">${contact.email}</a>.</p></dialog>`;
}
export const how=`<section class="steps" aria-labelledby="how-title"><h2 id="how-title">How it works</h2><ol><li>Choose a design</li><li>Share your photos and branding</li><li>Review your website</li><li>Launch on your domain</li></ol></section>`;
export const included=`<section class="included"><div><p class="eyebrow">The starter website</p><h2>Your studio,<br><em>your signature.</em></h2></div><div><p>I’ll adapt your chosen design with your logo, colours and studio details, organise your approved photographs into a portfolio, fine-tune the mobile layout, set up your enquiry contact and connect your domain.</p><p>Editing dashboards, booking calendars and private galleries need suitable hosting. I’ll quote these separately and confirm domain and hosting costs before we start.</p><a class="button" data-quote href="mailto:${contact.email}">Request a quote ↗</a></div></section>`;
