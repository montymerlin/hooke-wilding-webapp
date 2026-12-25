# Hooke from above

The 3D map at [map.hooke.farm](https://map.hooke.farm/): Hooke Farm and the valleys around it, painted from open data. It is a preview, version 1.

It is a plain static site with no build step. This folder is its own Vercel project, so it has its own address and can move to its own repository later. To run it, serve this folder: `python3 -m http.server`.

| File | What it holds |
| --- | --- |
| `content.js` | Every word and place on the map. Start here to edit. |
| `app.js` | The map, the ways of seeing (Ground, Water, Trees, Wild, People), the aerial views and the falling drop of rain |
| `standing.js` | Trees and roofs drawn in 3D |
| `img/`, `data/` | Pictures and shapes made from the open data. Browsers keep them for a year, so raise the `?v=` number in `app.js` when one changes. |

A way of seeing can be linked to directly, such as `https://map.hooke.farm/#water`.

## Licences

The code is covered by the [licence of this repository](../LICENSE). The data is not: each part keeps its own licence.

- `data/roads.json`, `data/river_lines.json`, `data/ponds.json`, `data/standing.json` and `img/roofs.png` hold data © OpenStreetMap contributors, under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/). You may reuse them on the same terms.
- `data/parcels.json` and `data/farm.json` come from HM Land Registry INSPIRE Index Polygons, under [its conditions](https://use-land-property-data.service.gov.uk/datasets/inspire/#conditions).
- The laser survey, the 2014 photograph and the river level are Environment Agency data, under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- Full credits are in "About this map" in `index.html`. Keep them, and the OpenStreetMap credit on the map itself, wherever this is shown.

Don't add owners' names, nest or roost sites, or underground services.
