# Haldwani practice map

The signed-in app uses public road geometry and three fictional stops. Nothing in the trial indicates that an actual NGO is at a pin or needs supplies. The separate standalone prototype retains the illustrated Delhi scenario by default. Append `?haldwani` to its URL to preview this map.

## What to try

- Open a volunteer account in the shared test. Choose **Locate me** on a visible map and grant browser location access if you wish. The other volunteer can use **Try the map** after losing a claim. This isolated preview never updates the shared round.
- Before pickup the first leg goes to Udaan. With GPS off the route begins at the centre. After release the first leg goes to the next scheduled destination. Tap **Original** and **Proposed** to compare a pending change. Only the existing explicit approval changes the trip.
- For a short outdoor walk, expand the map and tap the crosshair below Fit route to follow. Keep the tab visible. Watch the blue dot and remaining estimated driving distance. These can move in opposite directions if you walk away from the stop. Zooming out, dragging the map or fitting the route leaves follow mode.
- **Stop GPS** clears the fix. Leaving the map, hiding the page or loading a new trip revision ends the watch. Start it again when ready. GPS coordinates stay in memory on the device. The map does not send the fix to KindWays, a tile provider or the other devices. Browser and device location services have their own privacy settings. Never use the demo for real delivery directions.

## Routing model

The map draws locally from an OpenStreetMap extract. The renderer and routing engine use the same streets. The local metre projection is centred on 29.2° N, 79.5° E. The extract spans 29.125–29.265° N and 79.445–79.570° E. The map stops at this boundary. There are no remote tile requests or Amazon Location charges for this feature.

Each map line stores road class, assumed speed in km/h, direction, display name and point indices. A zero speed means display only. The importer filters private access, selected service roads and construction and respects supported one-way tags. Reverse Dijkstra trees find the lowest estimated drive time on the retained graph for each configured destination. GPS fixes project onto a reachable edge within 120 m. A dotted connector represents the approximate gap to that edge. The first and last points can be approximate. The route may change when the closest street changes. Unmatched fixes show no GPS distance.

The model skips turn restrictions, live traffic, road closures, some barriers and conditional access. Times use road-class speeds limited by tagged numeric speed, plus 5 minutes for a pickup and 3 minutes between shelter stops. They describe the current sequence, with no closing-time guarantee or fleet optimization. The app never marks a handover or approves a new stop using GPS. This is a city-specific car-route demonstration. Activity times and practice deadlines remain separate.

Readings worse than ±80 m are flagged. Movement below 3–14 m depending on accuracy is filtered. A 35-second stale fix expires at the next check. Coarse readings, denial and out-of-area points leave the planned trip available. The browser needs HTTPS and permission. This is foreground tracking only.

## Data and reuse

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database in `haldwani.json` is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Use **Map info → Download map data** to obtain it. The snapshot timestamp is inside the file. The app does not cache standard OpenStreetMap tiles.

The input was a single JSON response from the public Overpass instance at maps.mail.ru/osm/tools/overpass/api/interpreter. Use the query below to refresh an extract, save it as JSON, then run `node checks/extract-map.mjs INPUT.json` from the design folder. Review the three public-road anchors in `roads.ts` and rerun tests when the graph changes.

```
[out:json][timeout:65];
(way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway|road|trunk_link|primary_link|secondary_link|tertiary_link|motorway_link)$"](29.125,79.445,29.265,79.57);
way["waterway"~"river|canal|stream"](29.125,79.445,29.265,79.57);
way["railway"="rail"](29.125,79.445,29.265,79.57);
way["leisure"="park"](29.125,79.445,29.265,79.57);
way["landuse"~"forest|recreation_ground|industrial|grass|meadow"](29.125,79.445,29.265,79.57);
node["place"~"suburb|neighbourhood|city|town|village|locality"](29.125,79.445,29.265,79.57);
);
out body geom;

```

## Verification

Run `npm run package:aws`, `node checks/map.mjs` and `node --experimental-strip-types checks/volunteer-map.mjs` with Node 24 and Playwright Chromium installed. The latter two use simulated GPS or synthetic local state, and block application network requests outside their fixtures. Run the phone walk separately. Verify labels and phone positioning only when safely stopped.
