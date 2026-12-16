# Creative Nest Official — refinement plan

Prepared 20 October 2026. Photographer: Bhanu. Website project quote: ₹15,000, with hosting, domain and ongoing maintenance handled separately.

## Direction

Refine the existing website into a polished photography-studio presentation with limited changes to its working system. Keep the current charcoal, warm ivory and muted champagne palette, editorial headings and clean navigation. Give the photographs more space and make it quicker to explore work and enquire.

The Everlasting Wedding Stories reference is currently replaced by a Wfolio unpaid-site notice. Its actual design and page inventory have not been verified. This plan is based on Creative Nest Official and the supplied brief; it is not a claim to reproduce that inaccessible site. If the reference becomes available, compare it against this plan before making further changes.

## Keep the existing foundation

- Node server, SQLite database, uploaded files and owner authentication.
- Photo upload, optimization, replacement, ordering, categories and publishing controls.
- Collection covers and ordering, homepage favourites, focal points, trash and restoration.
- Enquiry inbox, website settings, editable FAQs, backup and recovery commands.
- Existing client-demo export and deployment architecture.

No framework migration, new paid service or database replacement is needed for this refinement.

## Visitor experience

### 1. Homepage

Proposed order:

1. Compact Creative Nest Official header and clear enquiry action.
2. A strong wedding photograph, short headline and photography-by-Bhanu introduction. Keep two primary choices: explore the portfolio and enquire about a shoot.
3. Selected photographs, visible before the longer cinematic sequence.
4. Featured shoot collections that lead into individual stories.
5. The existing capture-to-memory sequence, shortened and visually refined.
6. Services: weddings, pre-weddings, portraits, events and products.
7. Bhanu introduction, using the studio workspace visual until an approved personal portrait is supplied.
8. Three-step booking explanation, editable FAQs and enquiry form.
9. Footer with studio navigation and supplied contact/social details.

Use deliberate image crops, consistent spacing and readable text over photographs. Avoid repeating sample images simply to fill the layout. Preserve the admin-selected hero and homepage favourites so future content can be changed without editing code.

### 2. Portfolio

Retain category filters and the full-screen viewer. Refine image spacing, mixed portrait/landscape proportions, loading treatment and captions. Keep previous/next, Escape, keyboard focus and mobile swipe behaviour working. Empty categories must have a useful message and a route back to all work.

### 3. Stories overview and collection pages

Add one dedicated Stories overview using the existing collection records. Reuse the collection cards rather than adding another content-management system. Refine collection pages with a strong cover, title, category, optional location, short introduction, ordered photo sequence and an enquiry action at the end. Hide missing optional details.

### 4. About and services

Keep these as clearly linked homepage sections to limit implementation scope. Bhanu's name and introduction remain editable. Services continue to use the existing category data. Do not invent experience counts, awards, client totals, prices or turnaround guarantees.

### 5. Contact

Retain the working enquiry form and private inbox. Make the required fields and submission status easy to understand. An enquiry must never be presented as a confirmed booking. Phone, WhatsApp, city, email and Instagram stay hidden until supplied, as requested. Photography pricing is available by enquiry; ₹15,000 belongs only in the website proposal.

## Motion and imagery

- Preserve the capture, lens, review, editing and delivery concept, with restrained whole-image movement and smoother transitions.
- Reduce the amount of scrolling needed to reach the next section. Keep Skip story and directly accessible portfolio/contact links.
- Use one consistent photograph in the LCD, monitor and delivery composition.
- Preserve readable, unpinned reduced-motion scenes and comfortable mobile layouts.
- Do not label photographic compositing as a fully rigged 3D model.
- Keep demo photographs visibly identified. The fictional photographer illustration is not a portrait of Bhanu.
- Use the current generated assets for the first layout pass. Add only assets that address a specific gap; use original, licensed or clearly labelled generated images.
- Keep films, testimonials and other unconfirmed services hidden until genuine content is available.

## Admin changes

Preserve the current controls and data. Make only the small usability changes needed for the revised public layout: clearer homepage-selection labels, links to inspect published stories, and helpful descriptions for image choices. The Stories overview reads the same collections already managed in the admin. Avoid adding duplicate settings or unnecessary schema changes.

## Execution order

1. **Preserve a baseline:** save the current source package and take a private database/uploads backup if stored data needs to change.
2. **Refine the homepage:** implement the new order, photo-led hero, typography, spacing and mobile composition.
3. **Complete the browsing flow:** refine portfolio/collection pages, add Stories overview, and connect navigation and enquiry actions.
4. **Polish motion and admin integration:** shorten the existing story, check image selections and verify published edits appear correctly.
5. **Verify:** run the existing integration suite and focused checks for any new behaviour; inspect desktop, tablet and mobile layouts.
6. **Package:** regenerate the read-only client demo, full source package, screenshots and updated handoff notes. Keep the ₹15,000 proposal separate from the public website.

The first implementation pass should produce a reviewable homepage, portfolio and collection view before extending visual polish across the remaining sections.

## Completion criteria

- Creative Nest Official and Bhanu are consistent throughout public pages, admin and demo.
- Photography and enquiry actions are easy to reach without completing the scroll story.
- No horizontal overflow, obscured form controls or broken assigned images at the checked desktop, tablet and mobile widths.
- Category filters, story navigation, photo viewing, menu, FAQs and enquiry feedback work.
- Reduced motion remains readable and navigation remains keyboard accessible.
- Upload → edit → publish → public view and trash → hide → restore still work with saved data intact.
- Collection photo order and cover choices match the admin.
- Live enquiries reach the private inbox; the standalone demo clearly states that its form does not send.
- No credentials, private enquiries or uploaded customer media enter the client-demo package.
- Verification results and remaining limits are documented; no unmeasured speed or frame-rate claim is made.

## Before public launch

Add the agreed studio contact details, Bhanu's approved copy and genuine portfolio images. Choose a domain and a host with persistent storage, then verify HTTPS, sign-in, upload persistence, enquiries and recovery on that host. Public hosting is a separate final step; this plan does not purchase or publish anything.

This is the planning deliverable. Website implementation has not been changed as part of this planning step.
