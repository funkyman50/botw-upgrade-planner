# BotW Armor Upgrade Planner

A local, zero-dependency armor upgrade planner, material shopping list, and interactive Hyrule farming map for *The Legend of Zelda: Breath of the Wild*.

Set which armor pieces you have and what star level you want them at; the planner aggregates every required material, purchase cost, and Great Fairy unlock fee, sorts the shopping list in the same order as the in-game inventory, and plots the best farming zones, overlapping hotspots, shops, and dragon flight routes on an offline Hyrule map.

![Plan tab — set Have/Want levels per armor piece and track Great Fairy unlocks](docs/screenshot-plan.png)

![Shopping list tab — aggregated materials in in-game sort order with progress tracking](docs/screenshot-shopping-list.png)

![Map tab — clustered farming hotspots, overlapping zones, shops, dragon routes, and location layers](docs/screenshot-map.png)

## Quick Start

Requires Python 3 (standard library only — no packages or build step).

```bash
python3 serve.py
```

Then open [http://localhost:8417](http://localhost:8417). On macOS, you can also double-click `Launch Planner.command` to start the server and open your browser.

Your selections, gathered checkboxes, and map pins auto-save to `save.json` in the repository root (gitignored).

## Current State & Features

- **Plan tab:** Covers all **24 upgradable armor sets (71 pieces)**, including base-game and amiibo sets, with `— / Own / ★1 / ★2 / ★3 / ★4` selectors for both **Have** and **Want**, plus a **Great Fairies unlocked (0–4)** selector that automatically adds remaining unlock rupee costs (`100 / 500 / 1,000 / 10,000`) when your targets require higher tiers.
- **Shopping list tab:** Sums armor purchase costs, upgrade materials across every `have → want` step, and needed Great Fairy rupees. Groups items by category and sorts within each category using BotW's in-game inventory order (`SORT_KEY`). Supports checking items off, jumping from any underlined material straight to its map hotspots, or plotting **All items on map** at once.
- **Map tab:** Full offline Leaflet 1.9.4 map of Hyrule (zoom levels 0–6, 2,524 local tiles) with three collapsible sidebar tabs:
  - **Items:** Toggle between **Hotspots** (ranked high-yield farming circles with expected yields per sweep) and **All points** (every respawnable world placement). Includes a **Shopping list only** filter, automatic **Overlapping hotspots** detection when multiple checked items share a farming zone, shop markers (`◈`) with prices/rain/wandering notes, and dragon flight routes (solid primary + dashed alternate route).
  - **Locations:** Search and toggle **1,009 named locations** across 9 layers (Dragons, Great Fairies, People, Places, Shops, Shrines, Stables, Towers, Towns).
  - **Pins:** Drop custom persistent note pins anywhere on the map.

### Known Scope / Limitations
- **Local persistence only:** Saving uses `PUT /save.json` against `serve.py`. Opening `index.html` directly over `file://` or hosting it on a static server works read-only and displays a banner warning that changes won't be saved.
- **Dynamic spawns:** Critters and fish have no fixed world-placement hotspots because the game spawns them dynamically (shops that sell them are still mapped). `Star Fragment` likewise has no fixed locations.

## Guide for Coding Agents

This repository is intentionally small, flat, and dependency-free so an agent (or human) can inspect, modify, or automate it in minutes.

### Architecture & File Layout

| Path | Role | Edit directly? |
| --- | --- | --- |
| `index.html` | Entire single-page app (~525 lines of vanilla HTML, CSS, and JS): Plan view, Shopping list aggregation (`totals()`, `grouped()`), and Leaflet map (`initMap()`, `overlaps()`, `drawItems()`). | Yes |
| `serve.py` | 37-line Python `ThreadingHTTPServer` on `127.0.0.1:8417` serving static files and handling `PUT /save.json`. | Yes |
| `Launch Planner.command` | macOS zsh launcher that starts `serve.py` if port `8417` isn't already responding and opens the browser. | Yes |
| `data.js` | Hand-maintained JS globals: `FAIRY_COSTS`, `CAT_ORDER`, `CATEGORY`, `SORT_KEY`, and `SETS` (all armor purchase and ★1–★4 upgrade recipes). | Yes |
| `hotspots.js` | Generated JS global `HOTSPOTS` (77 materials): ranked farming `spots`, raw `points`, `shops`, and dragon `route`/`alt_routes`. | **No** — regenerate with `tools/build_hotspots.py` |
| `places.js` | Generated JS global `PLACES` (1,009 shrines, towers, towns, stables, Great Fairies, shops, NPCs, landmarks). | **No** — regenerate with `tools/build_hotspots.py` |
| `tools/build_hotspots.py` | Stdlib-only Python pipeline that fetches BotW placement/rail/shop data from `radar.zeldamods.org` + `zeldamods/radar` and drop tables from `leoetlino/botw`, computes expected yields and hotspot clusters, and writes `hotspots.js` and `places.js`. | Yes |
| `map/tiles/{z}/{x}/{y}.jpg` | Pre-fetched Hyrule map tiles from `objmap.zeldamods.org` (zoom 0–6). | Static assets |
| `vendor/` | Vendored Leaflet 1.9.4 (`leaflet.js`, `leaflet.css`, `LICENSE-leaflet.txt`). | Vendored |
| `save.json` | User's local playthrough state (gitignored; created on first edit). | Runtime user data |

### Key Data Contracts

- **Armor levels (`save.json`):** Each piece in `state[pieceName]` stores `{have, want}` as integers `0..5`: `0 = —` (not owned), `1 = Own`, `2..5 = ★1..★4`. Full `save.json` shape:
  ```json
  {
    "state": { "Hylian Hood": { "have": 2, "want": 4 } },
    "got": ["Bokoblin Fang"],
    "fairies": 2,
    "map": {
      "tab": "items",
      "open": true,
      "mode": "hot",
      "listOnly": false,
      "checked": ["Amber"],
      "pins": [{ "id": 1700000000000, "x": 1853, "z": 987, "note": "Example" }],
      "locs": ["town|Kakariko Village|1853|987"],
      "showPins": true
    }
  }
  ```
- **Map coordinates:** All coordinates in `hotspots.js`, `places.js`, and `save.json` are BotW world units (`x` east in `-6000..6000`, `z` south in `-5000..5000`). `index.html` projects them to Leaflet `L.CRS.Simple` via:
  ```js
  const ll = (x, z) => [-(z + 5000) / 64, (x + 6000) / 64];
  ```
  At zoom 6, 1 tile pixel equals 1 world unit.
- **Inventory sort order:** `SORT_KEY` in `data.js` comes from `ActorInfo.product.json` and is maintained in `data.js` directly — `tools/build_hotspots.py` does **not** touch `data.js`. If you add a new material to `SETS`, also add its `CATEGORY` and `SORT_KEY` entries in `data.js`.

### Working With the Repo as an Agent

- **No build step:** Edit `index.html` or `data.js` and refresh the browser. Keep the runtime dependency-free unless the user asks to introduce a bundler or framework.
- **Regenerating map/farming data:** Run `python3 tools/build_hotspots.py` (add `-v` to print per-material actor drop breakdowns). HTTP responses are cached in gitignored `tools/.cache/`; delete `tools/.cache/` to force a clean refetch from upstream.
- **Reading or updating a user's plan programmatically:** You can read `save.json` directly or send `GET`/`PUT` requests to `http://127.0.0.1:8417/save.json` while `serve.py` is running.
- **Testing & screenshots without clobbering user data:** Do not overwrite a user's local `save.json` when running automated browser checks or capturing UI screenshots. Either start a temporary test server on another port that serves a fixture for `/save.json` in memory, or back up and restore `save.json`.
- **Static hosting / extensions:** If asked to deploy the app to GitHub Pages or another static host, add a `localStorage` fallback in `loadSave()` and `persist()` in `index.html` when `PUT /save.json` fails.

## License

- Project code is licensed under the [MIT License](LICENSE).
- Vendored Leaflet 1.9.4 is licensed under the BSD 2-Clause License ([vendor/LICENSE-leaflet.txt](vendor/LICENSE-leaflet.txt)).
