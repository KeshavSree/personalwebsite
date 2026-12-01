# Continuous portfolio branch

`codex/scrollable-portfolio` changes the browsing model at `/` to one document.
The reference for the interaction is https://www.karthikthyagarajan.com/.

- Intro, Work, Projects, Involvement, and About appear in normal document flow.
- The intro occupies a full viewport on desktop and mobile; Work starts below it.
- There is no category navigation or separately scrolling reading panel.
- The overview shows the first three entries in each catalog. A borderless
  Show more control opens the complete list when there are additional entries.
  Opening preserves the current rows' viewport position; subsequent visits
  restore the last reading position within that complete list.
  The original heading and first three rows translate into place with FLIP
  transforms; the remaining rows reveal from the third row's bottom using
  synchronized translation, clipping, and opacity, without animating layout height.
  Reduced motion skips these animations. Full-list hashes are shareable, and
  entry details opened from a full list return to that list with scroll restored.
  Back follows the same path and reveal with visual ease-out in its own direction,
  on the actual list elements. The playhead is rebased when changing direction to
  preserve the current position without a jump. Once playback reaches the collapsed
  start does the overview layout return at the saved scroll position. There are
  no cloned outgoing rows or separate exit fades. After a resize or detail visit,
  the same timeline is rebuilt against the current layout before reversing.
- The palace stays mounted beside the document and turns as the reader reaches
  each section. Mobile uses the existing faint, blurred background treatment.
- Camera framing retains 20–32px of top clearance around all crowns throughout
  expansion and turning, preserving the larger desktop scale without clipping.
- Crossing a boundary again immediately redirects the palace from its current
  pose, including reversing a turn or Home lift already in progress.
- Work, project, and involvement entries open optional detail views. Opening moves
  rightward into the detail; returning moves leftward and restores scroll and focus.
- Detail hashes remain shareable. Legacy category hashes scroll to their section.
- The GitHub preview shows six recent weeks with the existing fixed blue tiers;
  the full history is available from its profile link, without a second scroll area.
- All authored copy and existing media come from the current content catalog.
  Embedded websites/videos load only in the detail view.
- Analytics records sections reached by scrolling, detail opens, and external links.

Implementation lives in `ScrollablePortfolioContent.tsx` (server-authored overview
and detail content) and `ScrollablePortfolio.tsx` (scroll/history behavior).
`ObservatoryScene.tsx` and `ObservatoryIdentity.tsx` extract the existing palace
runtime, font, and typewriter so the original presentation can share them.

Validation uses the existing geometry/content scripts, additional continuous
overview assertions, TypeScript, ESLint, a production build, and browser checks of
desktop/mobile scrolling, opening/returning, shared links, and browser history.
