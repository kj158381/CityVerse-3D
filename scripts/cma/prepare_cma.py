#!/usr/bin/env python3
"""Clip Tamil Nadu OSM data to the official expanded CMA polygon and export metric tiles."""
from __future__ import annotations
import argparse, json, math, re
from pathlib import Path
import geopandas as gpd
import pandas as pd
from pyrosm import OSM
from shapely.geometry import box

UTM = "EPSG:32644"
WGS84 = "EPSG:4326"
LAYERS = ("buildings", "roads", "railways", "landuse", "natural", "pois")

def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pbf", required=True, type=Path, help="Tamil Nadu OSM PBF extract")
    parser.add_argument("--boundary", required=True, type=Path, help="Official expanded CMA boundary GeoJSON")
    parser.add_argument("--out", required=True, type=Path, help="Output folder, e.g. public/data/cma")
    parser.add_argument("--tile-size-m", type=int, default=2000)
    return parser.parse_args()

def read_boundary(path):
    if not path.exists():
        raise SystemExit(f"Missing CMA boundary: {path}. Obtain the official expanded 5,904 km2 boundary.")
    frame = gpd.read_file(path)
    if frame.empty or frame.geometry.isna().all():
        raise SystemExit("Boundary file contains no usable geometry.")
    if frame.crs is None:
        raise SystemExit("Boundary CRS is missing; define the correct source CRS before running.")
    frame = frame.to_crs(UTM)
    frame = frame[frame.geometry.notna() & ~frame.geometry.is_empty]
    geom = frame.geometry.union_all()
    area = geom.area / 1_000_000
    if not 4500 <= area <= 7000:
        raise SystemExit(f"Boundary area is {area:,.1f} km2; expected approximately 5,904 km2. Check that this is the expanded CMA, not the old 1,189 km2 boundary.")
    return gpd.GeoDataFrame(geometry=[geom], crs=UTM)

def extract_layer(osm, name):
    try:
        methods = {
            "buildings": lambda: osm.get_buildings(),
            "roads": lambda: osm.get_network(network_type="all"),
            "railways": lambda: osm.get_network(custom_filter={"railway": ["rail", "light_rail", "subway", "tram", "narrow_gauge"]}),
            "landuse": lambda: osm.get_landuse(),
            "natural": lambda: osm.get_natural(),
            "pois": lambda: osm.get_pois(),
        }
        data = methods[name]()
    except Exception as exc:
        print(f"[WARN] {name} extraction failed: {exc}")
        return gpd.GeoDataFrame(geometry=[], crs=WGS84)
    if data is None or data.empty:
        return gpd.GeoDataFrame(geometry=[], crs=WGS84)
    if data.crs is None:
        data = data.set_crs(WGS84)
    return data

def parse_height(value):
    if value is None or pd.isna(value):
        return None
    match = re.search(r"\d+(?:\.\d+)?", str(value).replace(",", "."))
    if not match:
        return None
    number = float(match.group())
    if number <= 0:
        return None
    if "ft" in str(value).lower() or "'" in str(value):
        number *= 0.3048
    return number

def enrich_building_heights(frame):
    if frame.empty:
        return frame
    hcol = next((c for c in ("height", "building_height") if c in frame.columns), None)
    lcol = next((c for c in ("building:levels", "building_levels", "levels") if c in frame.columns), None)
    heights = frame[hcol].map(parse_height) if hcol else pd.Series(None, index=frame.index, dtype="float64")
    levels = frame[lcol].map(parse_height) if lcol else pd.Series(None, index=frame.index, dtype="float64")
    frame["height_m"] = heights.fillna(levels * 3.0)
    frame["height_source"] = "OSM height tag"
    frame.loc[heights.isna() & levels.notna(), "height_source"] = "building levels x 3m estimate"
    missing = frame["height_m"].isna()
    frame.loc[missing, "height_m"] = 9.0
    frame.loc[missing, "height_source"] = "fallback 9m estimate - verify"
    return frame

def write_layer_tiles(name, frame, boundary, out, tile_size, records):
    if frame.empty:
        return 0
    if frame.crs is None:
        frame = frame.set_crs(WGS84)
    frame = frame.to_crs(UTM)
    frame = gpd.clip(frame, boundary)
    frame = frame[frame.geometry.notna() & ~frame.geometry.is_empty].copy()
    if frame.empty:
        return 0
    if name == "buildings":
        frame = enrich_building_heights(frame)
    if "id" in frame.columns:
        frame["osm_id"] = frame["id"].astype(str)
    else:
        frame["osm_id"] = frame.index.astype(str)

    minx, miny, maxx, maxy = boundary.total_bounds
    x0, y0 = math.floor(minx / tile_size) * tile_size, math.floor(miny / tile_size) * tile_size
    xend, yend = math.ceil(maxx / tile_size) * tile_size, math.ceil(maxy / tile_size) * tile_size
    target = out / name
    target.mkdir(parents=True, exist_ok=True)
    total = 0
    for x in range(x0, xend, tile_size):
        for y in range(y0, yend, tile_size):
            tile_id = f"x{x}_y{y}"
            tile_geom = box(x, y, x + tile_size, y + tile_size).intersection(boundary.geometry.iloc[0])
            if tile_geom.is_empty:
                continue
            candidates = frame[frame.intersects(tile_geom)]
            if candidates.empty:
                continue
            clipped = candidates.copy()
            clipped.geometry = clipped.geometry.intersection(tile_geom)
            clipped = clipped[clipped.geometry.notna() & ~clipped.geometry.is_empty]
            if clipped.empty:
                continue
            relpath = f"{name}/{tile_id}.geojson"
            clipped.to_crs(WGS84).to_file(out / relpath, driver="GeoJSON")
            bounds_wgs84 = gpd.GeoSeries([tile_geom], crs=UTM).to_crs(WGS84).total_bounds.tolist()
            records.setdefault(tile_id, {"tile_id": tile_id, "layers": {}, "bounds_utm": [x, y, x + tile_size, y + tile_size], "bounds_wgs84": bounds_wgs84})
            records[tile_id]["layers"][name] = {"file": relpath, "features": int(len(clipped))}
            total += len(clipped)
    return total

def main():
    args = parse_args()
    if not 500 <= args.tile_size_m <= 10000:
        raise SystemExit("tile-size-m must be between 500 and 10,000 metres.")
    if not args.pbf.exists():
        raise SystemExit(f"Missing OSM PBF: {args.pbf}")
    boundary = read_boundary(args.boundary)
    args.out.mkdir(parents=True, exist_ok=True)
    osm = OSM(str(args.pbf))
    records, totals = {}, {}
    for name in LAYERS:
        print(f"[INFO] Extracting {name}...")
        frame = extract_layer(osm, name)
        totals[name] = write_layer_tiles(name, frame, boundary, args.out, args.tile_size_m, records)
        print(f"[OK] {name}: {totals[name]:,} clipped features")
    area = float(boundary.geometry.iloc[0].area / 1_000_000)
    manifest = {
        "schema_version": 1,
        "project": "CityVerse 3D",
        "coverage": "Expanded Chennai Metropolitan Area",
        "boundary_area_km2": round(area, 2),
        "output_crs": WGS84,
        "tiling_crs": UTM,
        "tile_size_m": args.tile_size_m,
        "source": {
            "osm": "OpenStreetMap contributors",
            "osm_pbf": args.pbf.name,
            "boundary_file": args.boundary.name,
            "height_policy": "OSM height > building levels x 3m estimate > 9m fallback estimate"
        },
        "feature_totals": totals,
        "tile_count": len(records),
        "tiles": sorted(records.values(), key=lambda item: item["tile_id"])
    }
    manifest_path = args.out / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"[DONE] {len(records):,} occupied tiles; manifest: {manifest_path}")
    print("[NEXT] Audit geometry, duplicates and height_source distribution, then generate and validate 3D Tiles. Extraction does not itself create a 3D tileset.")

if __name__ == "__main__":
    main()
