# CityVerse 3D — Chennai Metropolitan Area data pipeline

This pipeline replaces the Marina–Triplicane-only pilot with the **expanded Chennai Metropolitan Area (CMA), approximately 5,904 km²**. CMDA policy documentation describes the expanded planning area as 5,904 km², compared with the earlier 1,189 km² area, across Chennai and contiguous areas of Tiruvallur, Kancheepuram, Chengalpattu and Ranipet. See the [CMDA policy note](https://www.cmdachennai.gov.in/pdfs/TNBudgetAnnouncement2023/CMDAPolicyNoteEnglish.pdf).

## Boundary is mandatory

The pipeline requires the **official expanded CMA boundary polygon** as `data/source/cma_boundary.geojson`. It refuses to infer the metropolitan boundary from a rectangular bounding box or silently use the old 1,189 km² boundary. A government GIS layer labelled “Chennai Metro City Boundary” may represent an older boundary and must not be assumed to be the expanded CMA.

## Inputs

1. `data/source/india-latest.osm.pbf` — current India extract from [Geofabrik](https://download.geofabrik.de/asia/india/tamil-nadu.html).
2. `data/source/cma_boundary.geojson` — authoritative expanded CMA boundary, with a defined CRS.

Do not commit the PBF, boundary source or generated tiles to Git unless their size and repository policy permit it. Generated data is written to `public/data/cma/`.

## Windows PowerShell

Run from the repository root:

```powershell
py -3 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r scripts/cma/requirements.txt
New-Item -ItemType Directory -Force data/source | Out-Null
```

Download the Tamil Nadu PBF into `data/source/` and save the official expanded boundary as `data/source/cma_boundary.geojson`. Then run:

```powershell
python scripts/cma/prepare_cma.py --pbf data/source/india-latest.osm.pbf --boundary data/source/cma_boundary.geojson --out public/data/cma --tile-size-m 2000
```

## Output

- `buildings/` — building footprints with `height_m` and transparent `height_source`.
- `roads/` — road network geometries.
- `railways/` — mapped rail, metro, light-rail and tram alignments.
- `landuse/` — mapped land-use polygons.
- `natural/` — mapped natural and water features.
- `pois/` — mapped points of interest.
- `manifest.json` — boundary area, occupied tile count, feature counts, CRS and tile paths.

The tiling grid uses UTM zone 44N (EPSG:32644); exported geometries use WGS84 (EPSG:4326). Default tile size is 2 km. Every output feature is clipped to the supplied CMA polygon, not just a rectangular extent.

## Building heights and coverage

Height precedence:
1. Explicit OSM height tag.
2. Building levels multiplied by 3 m (estimate).
3. 9 m fallback estimate, marked `fallback 9m estimate - verify`.

Fallback height is not a measured height. Use each feature's `height_source` to quantify measured versus estimated values. OSM is volunteer-mapped and does not guarantee every building, road, entrance, roof or indoor space is present.

## 3D publishing workflow

The React app now includes `src/cma/CmaBuildingTiles.js`. When `public/data/cma/manifest.json` exists, it selects nearby building tiles as the Cesium camera moves, loads the corresponding GeoJSON, and extrudes building footprints using `height_m`. This keeps the browser from requesting the entire metropolitan area at once. Roads, railways, land use, natural features and POIs are exported for subsequent scene layers.

1. Run extraction and inspect `manifest.json`.
2. Audit boundary area, tile count, feature totals, invalid geometries, duplicate OSM IDs and height-source distribution.
3. Generate local building meshes / a 3D Tiles tileset from footprints and heights, preserving OSM provenance in tile metadata.
4. Validate dense urban, suburban and peri-urban tiles in Cesium before publishing the full tileset.
5. Publish to Cesium ion or a static object store, then register the tileset URL / ion asset ID in CityVerse.
6. Load tiles progressively by camera range and visible tile bounds; do not load all 5,904 km² of detailed geometry in one browser request.

**This repository change installs the data preparation pipeline and the in-site setup panel. It does not claim the official boundary file, OSM extract, generated tiles or full CMA 3D reconstruction have already been downloaded or deployed.**
