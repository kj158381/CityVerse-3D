# CityVerse 3D — Chennai pilot

Interactive 3D city exploration prototype built with React, CesiumJS and Three.js.

## Current experience
- Chennai-centred 3D globe and map navigation.
- OpenStreetMap basemap with attribution.
- Chennai landmark and district pins.
- Current weather observations from Open-Meteo, refreshed every 10 minutes.
- Cesium globe lighting follows the current clock.
- Clearly labelled illustrative building massing and simulated moving traffic.
- Optional Google Photorealistic 3D Tiles integration via a restricted build-time API key.
- A wired Chennai detail scene with animated Bay of Bengal water, moving road traffic, detailed façades and animated cloud passes.

## Data integrity
Traffic routes and moving vehicle markers are visual simulations, not live traffic measurements. Building blocks are illustrative context, not surveyed building footprints. Weather values come from Open-Meteo and may be delayed. Google photorealistic coverage requires a valid restricted API key and varies by location. The Chennai detail scene is a 1.9 km procedural showcase, not surveyed whole-city geometry. Full expanded CMA 3D coverage is not complete until the official boundary and generated tiled dataset are supplied.

## Development
`npm install`
`npm run dev`
`npm run build`

## Optional photorealistic 3D
Set `VITE_GOOGLE_MAPS_API_KEY` in hosting build environment after enabling Google Maps Platform Map Tiles API, billing and appropriate website/API restrictions. Never commit the key. Keep required Google attribution visible.

## Attribution
- © OpenStreetMap contributors — https://www.openstreetmap.org/copyright
- Weather: Open-Meteo — https://open-meteo.com/
- Google Photorealistic 3D Tiles, when enabled, subject to Google's terms and attribution requirements.

## Immersive Chennai engine (preferred)
CityVerse supports the Mappls World immersive 3D web SDK. When the Render build variable
`VITE_MAPPLS_WORLD_KEY` is configured with an origin-restricted Mappls World publishable
key (`mpk_...`), the app uses `@mapplsworld/immersive` for the 3D city scene and
`@mapplsworld/sdk` for picked-building metadata. The SDK provides a continuous 3D scene,
terrain, satellite imagery, buildings, trees, water, sky, lighting, weather, camera modes
and building picking, subject to each data layer's coverage/status.

### Enable Mappls World
1. Create/sign in to a Mappls World developer account at https://developers.mappls.world/console.
2. If project/key creation is not yet enabled for the account, use **Ask for Invite** in the developer console.
3. Create a project and a **publishable** key (`mpk_...`). Restrict its allowed website origin to
   `https://cityverse-3d-chennai.onrender.com`.
4. In Render, add `VITE_MAPPLS_WORLD_KEY` with that publishable key and redeploy.
5. Keep the Mappls attribution/logo visible in the viewer. The immersive SDK renders its own mark.

The current Cesium + OpenStreetMap implementation remains as the open-data fallback when
`VITE_MAPPLS_WORLD_KEY` is not configured. Its building layer is derived from mapped
footprints and is not photogrammetric facade imagery.
