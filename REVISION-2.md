# Revision 2 — cinematic refinement

The old animation replaced the entire scene at hard scroll boundaries. The new sequence keeps seven photographic layers mounted and decoded, then blends their opacity and whole-image movement continuously using a frame-rate-independent, damped scroll value. Captions fade out before the next caption appears. No body parts are stretched or morphed.

## Visual changes

- New matching photograph of the fictional photographer at the viewfinder.
- Camera-to-lens push, restrained local shutter bloom, and continuous reverse transitions.
- Rear LCD photograph stays attached to the camera composite during its mild perspective move.
- New photoreal editing studio, with the exact wedding portrait aligned inside the physical monitor bezel.
- Automatic before/after grading reveal plus an interactive comparison slider.
- Refined digital gallery delivery composition, six navigable chapters and continuous progress indicators.
- Rebalanced hero crop, typography, navigation, editorial selected-work grid, service rows and featured stories.
- Mobile-specific scene sizing and captions. Reduced motion presents six unpinned, readable scenes.

## Stability work

- Replaced overflow scrolling on the sticky stage with clipping, fixing an observed bug where focusing a chapter button scrolled and cropped the inside of the stage.
- Animation frames stop once progress settles and when scrolling outside the story.
- Mount cleanup cancels frames, disconnects resize observers and removes chapter/slider handlers.
- Layout measurements refresh after viewport, introductory layout and font changes.
- Source images remain unchanged across LCD, editing and delivery; the grade changes colour only.

## What this is

Photorealistic photographic compositing with CSS perspective and scroll animation. It is **not** a fully modeled WebGL camera or rigged 3D person. Full articulated 3D motion needs a matched model and animation rig. All pictures remain generated demonstration content. New asset prompts are in `assets/realism-prompts.md`; generated assets were created with built-in Imagegen.

## Verification

- Syntax checks for application, cinematic animation and admin JavaScript passed.
- Eight desktop checkpoints captured at 0%, 15%, 30%, 38%, 52%, 66%, 83% and 100%, with all seven scene layers retained.
- Reverse checkpoint sequence passed. Portfolio filtering, viewer next/close, navigation remount, mobile menu and keyboard grade endpoints were checked. No browser console errors were reported.
- Browser captures are in `verification/revision-2/`.
- Mobile checked at 390 × 844, including camera display fit and no horizontal body overflow.
- The local preview was used for verification. No public deployment or external enquiry submission occurred.

No frame-rate score or claim of universal device perfection is made. The admin remains a local-memory prototype.
