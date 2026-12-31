import * as Cesium from 'cesium';

const toRad = value => value * Math.PI / 180;
function distanceKm(lon1, lat1, lon2, lat2) {
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function attachCmaBuildingTiles(viewer, onStatus = () => {}) {
  let disposed = false;
  let timer = null;
  let busy = false;
  const loaded = new Map();
  const loading = new Set();
  let manifest = null;

  const removeTile = id => {
    const source = loaded.get(id);
    if (source) {
      viewer.dataSources.remove(source, true);
      loaded.delete(id);
    }
  };

  const loadTile = async tile => {
    const id = tile.tile_id;
    const relative = tile.layers?.buildings?.file;
    if (!relative || loaded.has(id) || loading.has(id)) return;
    loading.add(id);
    try {
      const url = '/data/cma/' + relative.split('/').map(encodeURIComponent).join('/');
      const source = await Cesium.GeoJsonDataSource.load(url, {
        clampToGround: false,
        stroke: Cesium.Color.fromCssColorString('#b9d5df'),
        strokeWidth: 0.7,
        fill: Cesium.Color.fromCssColorString('#8199a6').withAlpha(0.86)
      });
      if (disposed || viewer.isDestroyed()) return;
      source.entities.values.forEach(entity => {
        if (!entity.polygon) return;
        const raw = entity.properties?.height_m?.getValue(Cesium.JulianDate.now());
        const height = Number(raw);
        entity.polygon.height = 0;
        entity.polygon.extrudedHeight = Number.isFinite(height) && height > 0 ? height : 9;
        entity.polygon.material = Cesium.Color.fromCssColorString('#829aa8').withAlpha(0.88);
        entity.polygon.outline = true;
        entity.polygon.outlineColor = Cesium.Color.fromCssColorString('#c5d9df').withAlpha(0.55);
        entity.polygon.closeTop = true;
        entity.polygon.closeBottom = true;
      });
      await viewer.dataSources.add(source);
      if (disposed || viewer.isDestroyed()) {
        viewer.dataSources.remove(source, true);
        return;
      }
      loaded.set(id, source);
      onStatus('CMA local 3D buildings · ' + loaded.size + ' geographic tiles loaded');
    } catch (error) {
      onStatus('CMA building tile failed · ' + (error?.message || 'check published tile files'));
    } finally {
      loading.delete(id);
    }
  };

  const refresh = async () => {
    if (disposed || busy || !manifest || viewer.isDestroyed()) return;
    busy = true;
    try {
      const camera = Cesium.Cartographic.fromCartesian(viewer.camera.positionWC);
      if (!camera || !Number.isFinite(camera.longitude) || !Number.isFinite(camera.latitude)) return;
      const lon = Cesium.Math.toDegrees(camera.longitude);
      const lat = Cesium.Math.toDegrees(camera.latitude);
      const altitudeKm = Math.max(0.1, camera.height / 1000);
      if (altitudeKm > 500) {
        onStatus('CMA dataset ready · zoom toward Chennai to stream local 3D tiles');
        return;
      }
      const radiusKm = Math.min(120, Math.max(3, altitudeKm * 1.25));
      const candidates = manifest.tiles.map(tile => {
        const bounds = tile.bounds_wgs84;
        if (!Array.isArray(bounds) || bounds.length !== 4) return null;
        const centerLon = (bounds[0] + bounds[2]) / 2;
        const centerLat = (bounds[1] + bounds[3]) / 2;
        const halfDiagonal = distanceKm(bounds[0], bounds[1], bounds[2], bounds[3]) / 2;
        return { tile, distance: distanceKm(lon, lat, centerLon, centerLat), reach: radiusKm + halfDiagonal };
      }).filter(item => item && item.distance <= item.reach)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 16);
      const wanted = new Set(candidates.map(item => item.tile.tile_id));
      for (const id of loaded.keys()) if (!wanted.has(id)) removeTile(id);
      await Promise.all(candidates.map(item => loadTile(item.tile)));
      onStatus('CMA local 3D buildings · ' + loaded.size + ' tiles visible · ' + manifest.tile_count + ' occupied tiles in dataset');
    } finally {
      busy = false;
    }
  };

  const start = async () => {
    try {
      const response = await fetch('/data/cma/manifest.json', { cache: 'no-store' });
      if (response.status === 404) {
        onStatus('CMA local data not published yet · run the CMA extraction pipeline');
        return;
      }
      if (!response.ok) throw new Error('manifest HTTP ' + response.status);
      manifest = await response.json();
      if (!Array.isArray(manifest.tiles)) throw new Error('manifest has no tile index');
      onStatus('CMA data manifest ready · ' + manifest.tile_count + ' occupied geographic tiles');
      viewer.camera.changed.addEventListener(schedule);
      await refresh();
    } catch (error) {
      onStatus('CMA data unavailable · ' + (error?.message || 'manifest could not be loaded'));
    }
  };

  function schedule() {
    if (disposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(refresh, 350);
  }

  start();
  return () => {
    disposed = true;
    if (timer) clearTimeout(timer);
    if (!viewer.isDestroyed()) viewer.camera.changed.removeEventListener(schedule);
    for (const source of loaded.values()) if (!viewer.isDestroyed()) viewer.dataSources.remove(source, true);
    loaded.clear();
  };
}
