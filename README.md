# Life-Skill-Tree
upcoming project,where we can plan our skill growth route ,or goal route

- App: https://mfaixkhai.github.io/Life-Skill-Tree/
- Branch timeline: https://mfaixkhai.github.io/Life-Skill-Tree/branches.html

## Sync across devices (optional, about 5 minutes)

Without this, your tree is saved only in the browser you use.

1. Create a Google Sheet, for example "Life Skill Tree".
2. **Extensions → Apps Script**. Delete the sample code, paste `apps-script/Code.gs`, and save.
3. **Project Settings → Script properties → Add**: `TREE_KEY` = a password only you know.
4. **Deploy → New deployment → Web app**. *Execute as*: **Me**, *Who has access*: **Anyone**. Deploy, approve access, copy the web app URL.
5. Put the web app URL in `SCRIPT_URL` near the top of the script in `index.html` and commit. (Already done for this repo's Sheet.)
6. Open the app from the GitHub Pages link. Under **Sync across devices**, type your key, then **Connect**. Do the same on each device.

When a device connects, it loads the tree from the Sheet. After that, every change is saved to the Sheet; the newest save wins. Every save is a new row, so you can recover an older version from the Sheet.

Sync does not work inside the Claude artifact preview, because that preview cannot reach Google.

## Add to home screen (full screen app)

- **iPhone**: open the app link in **Safari** → Share → **Add to Home Screen** → turn on **Open as Web App** if shown → Add. Open it from the new icon.
- **Android (Chrome)**: ⋮ → **Install app** or **Add to Home screen**.
- Still shows the address bar? Delete the icon and add it again; the phone saves the settings when the icon is added.
- On iPhone the home-screen app has its own storage, separate from Safari: connect sync once inside it with your key.

## Updating the Google Sheet script

When `apps-script/Code.gs` changes (it did in 0.5.0, so pictures fit):

1. Open your Sheet → **Extensions → Apps Script**.
2. Select all the old code, delete it, paste the new `Code.gs`, and **Save**.
3. **Deploy → Manage deployments** → pencil icon (Edit) → **Version: New version** → **Deploy**.

The web app URL stays the same, so the app keeps working. Your key (`TREE_KEY`) stays as it is.

## Using the map

- **Add**: tap a node (or nothing), then use the + buttons on the right: area, dream, skill, knowledge. Type the name and press Add.
- **Settings** (⚙️, top right): theme, sync key, reset.

- **Areas**: the main map shows You and your life areas. Tap an area to go inside; **← Back** to come out. **🌳 Whole tree** shows everything.
- **Connect**: hold a node for half a second, then drag it
  - onto another node: that node now needs it;
  - onto a gate (area): it moves into that area, or also connects to it if it's already in another one;
  - onto You: it leaves its area.
- **Cut**: tap a node, then tap ✂ on one of its lines.
- **🔗2** on a node: it has 2 connections to other gates or areas. Tap the node to see them.
