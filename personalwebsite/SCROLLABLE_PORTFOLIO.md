# Continuous portfolio branch

`codex/scrollable-portfolio` changes the browsing model at `/` to one document.
The reference for the interaction is https://www.karthikthyagarajan.com/.

- Intro, Work, Projects, Involvement, and About appear in normal document flow.
- There is no category navigation or separately scrolling reading panel.
- The palace stays mounted beside the document and turns as the reader reaches
  each section. Mobile uses the existing faint, blurred background treatment.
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
