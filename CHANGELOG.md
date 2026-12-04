# Changelog

Every change to the app is listed here, newest first. Each entry says what changed for the user (features, UI) and for the code (functions, data).

## 0.7.0 — 2026-12-04

### Added
- Tool column on the right: ⚙️ Settings, then small add buttons that change with what you tapped (area → dream/skill/knowledge; dream → area/skill/knowledge; skill or knowledge → skill/knowledge; nothing → all four). Each opens a small box to type the name.
- Settings: Dark / Light theme, sync key, how-to, Restore example tree, Clear all.
- Light theme.

### Changed
- The panel only opens when you tap a node, You, or Settings; otherwise the map fills the screen. "← Home" is now "✕ Close".
- Slimmer side panel on landscape phones; the tree fits below the whole header.

### Removed
- The Home panel (add-goal box, Life areas list, Your dreams list). Use the add buttons, and the profile tree under You.

## 0.6.0 — 2026-12-02

### Added
- Life areas: areas sit around You and your skills grow from them. An area can hold sub-areas (drawn as torii gates).
- Areas view (default): the main map shows You and your areas; tap an area to go inside it, ← Back to come out. 🌳 Whole tree shows everything at once.
- Hold a node for half a second and drag it: onto another node (that one now needs it), onto a gate (it moves into that area, or also connects if it's already in one), or onto You (it leaves its area).
- Tap a node to see its links to other gates; ✂ on a line cuts it. Links to other gates are a 🔗 badge until you tap the node.
- A dream or skill can grow from more than one gate.
- Tapping a node zooms to fit its whole glowing path.
- Move: Branch / One node switch for dragging.
- Profile shows your tree level by level (area › dream › skill › sub-skill).
- New shapes: area circle, sub-area torii gate, dream star, skill hexagon, knowledge open book.

### Removed
- The + and − zoom buttons (pinch, scroll and Fit remain).
- Next steps on Home, and the dropdowns for linking and areas (dragging replaces them).

## 0.5.0 — 2026-12-02

### Changed
- The tree now grows from the inside out, like a game skill tree: the basics sit next to You, and each dream sits on the outer edge.
- New rule: you can start a node once everything it needs is mastered. Nodes that need nothing connect to You and are where you begin.

### Added
- Tap a node: it and every node on the way to it glow white, the rest fade, and the screen moves to it.
- Tap You: your profile (name, photo, about), progress, starting skills, what you can do now, and your dreams.
- Icon (emoji) or picture on any node.
- Links across branches: a node can also need nodes from other branches, even another dream. Loops are blocked.
- Long names wrap onto more lines.

### Sync
- `apps-script/Code.gs` now splits each save across cells so pictures fit, and saves your profile. Paste the new code and deploy a new version (see README). Older saves still load.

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
