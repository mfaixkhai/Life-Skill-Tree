# Changelog

Every change to the app is listed here, newest first. Each entry says what changed for the user (features, UI) and for the code (functions, data).

## 0.4.1 — 2026-12-02

### Changed
- Phone panel opens at a quarter of the screen (panel 1 : tree 4).
- Drag the panel's top bar to make it any height; the app remembers it. Drag it most of the way down to hide it.

## 0.4.0 — 2026-12-02

### Added
- Hide or show the panel with one tap (bottom bar on phones, top right on computers). Your choice is remembered.
- Pinch with two fingers to zoom in and out.
- Tapping a node now shows its details: status, type, progress, description, and everything it needs (tap one to open it). An Edit button opens the editing form.

### Changed
- "Notes / resources" is now called "Description".
- The tree fits its real outline, so it shows larger, and no longer starts hidden behind the phone panel.
- A new goal opens straight in edit mode so you can add what it needs.
- On phones the panel takes at most a fifth of the screen; swipe its top bar up to show it, down to hide it.
- iPhone no longer zooms in when you tap a text box.
- Only started nodes that are ready to master pulse; unstarted nodes no longer glow.

## 0.3.0 — 2026-12-02

### Added
- Add to home screen: the app opens full screen like an installed app, with its own icon and the name "Skill Tree".

### Fixed
- On GitHub Pages, phones could show the page at desktop width (missing viewport tag).

## 0.2.1 — 2026-12-02

### Changed
- The Google Sheet link is now built into the app. On a new device you only type your sync key, then Connect.
- Spaces around the sync key are ignored.

## 0.2.0 — 2026-12-02

### Added
- Sync across devices through your own Google Sheet (`apps-script/Code.gs`). Every save is a new row, so older versions stay in the Sheet.
- Prerequisite rules: a node can only be started after its parent is started, and only mastered after everything under it is mastered. The panel says why a status is locked.
- Next steps: nodes you can start or finish now glow on the map and are listed in the panel.

### Fixed
- On phones, the zoom buttons were hidden under the bottom panel.

## 0.1.0 — 2026-12-02

First version.

### Added
- Skill tree map: goals and dreams around "You", with skills and knowledge branching out under each.
- Mark each node Locked, Learning or Mastered; progress bar per goal; notes on every node.
- Rings grow as you add more; drag any node (its branch moves with it); Reset layout; Restore example tree.
- Branch dashboard (`branches.html`), PR template and automatic tests.
