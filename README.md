# ARAM All Random All Champions Tracker

Small static website for tracking champions where you reached S- or higher in ARAM.

## Features

- Fetches champion list from Riot Data Dragon.
- Auto-detects newest Data Dragon patch via `versions.json`.
- Displays champion square images in a clickable checklist.
- Saves progress in browser `localStorage` (no login required).
- Tracks challenge milestones:
  - Iron: 1
  - Bronze: 5
  - Silver: 15
  - Gold: 30
  - Platinum: 50
  - Diamond: 100
  - Master: 150
- Continues full roster completion tracking beyond Master.

## Run Locally

Because this app uses fetch requests, run it through a local web server.

Option 1: VS Code Live Server.

Option 2: Python simple server from this folder:

```powershell
python -m http.server 8080
```

Then open http://localhost:8080.

## Website

https://arac.bengeljo.com

## Files

- `index.html` - Layout and app containers.
- `styles.css` - Visual design and responsive layout.
- `app.js` - Data Dragon API calls, checklist logic, localStorage, progress computation.

## Notes

- Data source used for champion data and images:
  - `https://ddragon.leagueoflegends.com/api/versions.json`
  - `https://ddragon.leagueoflegends.com/cdn/{version}/data/en_US/champion.json`
  - `https://ddragon.leagueoflegends.com/cdn/{version}/img/champion/{Champion}.png`
- Riot match APIs are not used in this version.
