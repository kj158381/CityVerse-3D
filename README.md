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

## Data integrity
Traffic routes and moving vehicle markers are visual simulations, not live traffic measurements. Building blocks are illustrative context, not surveyed building footprints. Weather values come from Open-Meteo and may be delayed. Google photorealistic coverage requires a valid restricted API key and varies by location.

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
