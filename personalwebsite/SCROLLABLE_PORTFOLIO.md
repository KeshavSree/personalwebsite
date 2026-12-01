# Continuous portfolio branch

`codex/scrollable-portfolio` changes the browsing model at `/` to one document.
The reference for the interaction is https://www.karthikthyagarajan.com/.

- Intro, Work, Projects, Involvement, and About appear in normal document flow.
- The intro occupies a full viewport on desktop and mobile; Work starts below it.
- There is no category navigation or separately scrolling reading panel.
- The overview shows the first three entries in each catalog. A borderless
  Show more control expands remaining entries inline when there are additional
  entries. The first three rows stay in place while the extra rows expand and
  fade in, smoothly pushing subsequent sections down. Show less collapses them.
  Toggling does not change the URL, create a history entry, or scroll the page.
  Sections expand independently and retain their state through detail visits.
  Reduced motion skips these animations. Legacy full-list hashes expand the
  relevant section inline while keeping the entire overview available.
- The palace stays mounted beside the document and turns as the reader reaches
  each section. Mobile uses the existing faint, blurred background treatment.
- Camera framing uses a slightly smaller, lower placement sized for the fully
  expanded palace. Scale and vertical position stay fixed through every pose,
  keeping the foundation stationary and the crowns inside the viewport.
- Crossing a boundary again immediately redirects the palace from its current
  pose, including reversing a turn or Home lift already in progress.
- Work, project, and involvement entries open optional detail views. Opening moves
  rightward into the detail; returning moves leftward and restores scroll and focus.
- Detail hashes remain shareable. Legacy category hashes scroll to their section.
- The GitHub contribution preview remains commented out; the profile link stays.
- All authored copy and existing media come from the current content catalog.
  Embedded websites/videos load only in the detail view.
- Analytics records sections reached by scrolling, detail opens, and external links.

Implementation lives in `ScrollablePortfolioContent.tsx` (server-authored overview
and detail content), `ScrollablePreviewSection.tsx` (inline expansion), and
`ScrollablePortfolio.tsx` (scroll/history behavior).
`ObservatoryScene.tsx` and `ObservatoryIdentity.tsx` extract the existing palace
runtime, font, and typewriter so the original presentation can share them.

Validation uses the existing geometry/content scripts, additional continuous
overview assertions, TypeScript, ESLint, a production build, and browser checks of
desktop/mobile scrolling, opening/returning, shared links, and browser history.
