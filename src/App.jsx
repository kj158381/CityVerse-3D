import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as Cesium from 'cesium';

const CHENNAI={lon:80.2707,lat:13.0827};
const PRESETS=[
 {id:'global',label:'Global',lon:0,lat:18,height:22000000},
 {id:'chennai',label:'Chennai',lon:80.2707,lat:13.0827,height:22000},
 {id:'marina',label:'Marina + Bay',lon:80.2824,lat:13.0500,height:8500},
 {id:'port',label:'Chennai Port',lon:80.3000,lat:13.1050,height:7500},
 {id:'airport',label:'MAA Airport',lon:80.1693,lat:12.9941,height:8500},
 {id:'omr',label:'OMR Corridor',lon:80.2270,lat:12.9010,height:13500},
 {id:'nyc',label:'New York',lon:-74.006,lat:40.7128,height:95000},
 {id:'tokyo',label:'Tokyo',lon:139.6917,lat:35.6895,height:95000},
 {id:'london',label:'London',lon:-0.1276,lat:51.5072,height:95000}
];
const CHENNAI_ROADS=[
 [[80.2707,13.0827],[80.264,13.064],[80.252,13.047],[80.2337,13.0418],[80.217,13.025],[80.2005,13.0102]],
 [[80.2707,13.0827],[80.258,13.044],[80.248,13.015],[80.244,13.0068],[80.227,12.901]],
 [[80.2707,13.0827],[80.283,13.05],[80.267,13.0003],[80.251,12.878]],
 [[80.1693,12.9941],[80.2005,13.0102],[80.2337,13.0418],[80.2707,13.0827]]
];
const AIRPORTS=[{name:'Chennai MAA',lon:80.1693,lat:12.9941},{name:'Mumbai BOM',lon:72.8777,lat:19.0896},{name:'Delhi DEL',lon:77.1025,lat:28.5562},{name:'Singapore SIN',lon:103.9915,lat:1.3644},{name:'Dubai DXB',lon:55.3644,lat:25.2532},{name:'London LHR',lon:-0.4543,lat:51.47},{name:'Tokyo HND',lon:139.7798,lat:35.5494},{name:'New York JFK',lon:-73.7781,lat:40.6413}];
const SHIP_LANES=[
 [[80.30,13.105],[80.35,13.02],[80.42,12.92],[80.52,12.78]],
 [[80.30,13.105],[80.38,13.16],[80.48,13.24],[80.60,13.31]],
 [[80.30,13.105],[80.22,13.02],[80.12,12.91],[80.02,12.80]],
 [[103.8,1.25],[104.5,2.1],[105.2,3.0],[106.0,4.0]],
 [[55.0,25.2],[56.0,24.8],[57.2,24.4],[58.0,24.0]],
 [[-0.2,51.5],[0.5,51.0],[1.5,50.7],[2.5,50.3]]
];
const COLORS={plane:'#77d7ff',ship:'#f2bd72',train:'#6ee7c5',bus:'#ff9d73',car:'#e9f1f5'};
const makeId=(kind,n)=>kind+'-'+n;
function getSolarElevation(date,lat=13.0827,lon=80.2707){
 const rad=Math.PI/180;
 const start=Date.UTC(date.getUTCFullYear(),0,0);
 const day=Math.floor((Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-start)/86400000);
 const hour=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
 const gamma=2*Math.PI/365*(day-1+(hour-12)/24);
 const decl=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
 const eq=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
 const solarMinutes=hour*60+eq+4*lon;
 const ha=(solarMinutes/4-180)*rad,phi=lat*rad;
 return Math.asin(Math.sin(phi)*Math.sin(decl)+Math.cos(phi)*Math.cos(decl)*Math.cos(ha))/rad;
}
function addChennaiAnimatedWater(viewer){
 // A dedicated sea polygon keeps the Bay of Bengal animated even when Google 3D Tiles hides the Cesium globe.
 const coast=[[80.331,13.245],[80.323,13.19],[80.315,13.14],[80.306,13.105],[80.296,13.075],[80.287,13.045],[80.279,13.012],[80.273,12.975],[80.270,12.935],[80.273,12.89],[80.281,12.84],[80.291,12.785]];
 const offshore=[[80.355,12.775],[80.405,12.81],[80.444,12.87],[80.463,12.95],[80.466,13.04],[80.455,13.13],[80.431,13.205],[80.393,13.255]];
 const positions=[...coast,...offshore].map(([lon,lat])=>Cesium.Cartesian3.fromDegrees(lon,lat,2.2));
 const hierarchy=new Cesium.PolygonHierarchy(positions);
 const waterMaterial=Cesium.Material.fromType('Water',{
  baseWaterColor:new Cesium.Color(.005,.075,.15,.96),
  blendColor:new Cesium.Color(.015,.42,.48,.92),
  normalMap:Cesium.buildModuleUrl('Assets/Textures/waterNormals.jpg'),
  frequency:850,
  animationSpeed:.015,
  amplitude:10.0,
  specularIntensity:1.25
 });
 const waterPrimitive=new Cesium.Primitive({
  geometryInstances:new Cesium.GeometryInstance({geometry:new Cesium.PolygonGeometry({
   polygonHierarchy:hierarchy,
   perPositionHeight:true,
   vertexFormat:Cesium.MaterialAppearance.MaterialSupport.ALL.vertexFormat
  })}),
  appearance:new Cesium.MaterialAppearance({
   material:waterMaterial,
   materialSupport:Cesium.MaterialAppearance.MaterialSupport.ALL,
   faceForward:true,
   translucent:true,
   closed:false
  }),
  asynchronous:true,
  show:true
 });
 viewer.scene.primitives.add(waterPrimitive);
 const foamLines=[];
 const foamOffsets=[.00065,.00135,.00205];
 foamOffsets.forEach((offset,index)=>{
  const points=coast.slice(1,-1).map(([lon,lat])=>Cesium.Cartesian3.fromDegrees(lon+offset,lat,3.2+index*.15));
  const pulse=new Cesium.CallbackProperty(()=>{
   const t=Date.now()/1000;
   const alpha=.12+.22*(.5+.5*Math.sin(t*1.35-index*1.7));
   return Cesium.Color.fromCssColorString('#b9fff1').withAlpha(alpha);
  },false);
  foamLines.push(viewer.entities.add({polyline:{positions:points,width:index===0?2.6:1.4,material:new Cesium.PolylineGlowMaterialProperty({glowPower:.18,taperPower:.7,color:pulse})}}));
 });
 return {primitive:waterPrimitive,foam:foamLines};
}
function makePathPosition(route,height,start,span,phase=0){
 const property=new Cesium.SampledPositionProperty();
 const points=route.map(p=>({lon:p[0],lat:p[1]}));
 const total=points.length-1;
 for(let i=0;i<=total*12;i++){
  const t=i/(total*12),segment=Math.min(total-1,Math.floor(t*total)),f=t*total-segment,a=points[segment],b=points[segment+1];
  const lon=a.lon+(b.lon-a.lon)*f,lat=a.lat+(b.lat-a.lat)*f;
  const time=Cesium.JulianDate.addSeconds(start,t*span,new Cesium.JulianDate());
  property.addSample(time,Cesium.Cartesian3.fromDegrees(lon,lat,height));
 }
 property.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
 return property;
}
function movingEntity(viewer,{kind,name,route,height=0,speed=0,color,phase=0,icon='●',source='SIMULATED'}){
 const now=Cesium.JulianDate.clone(viewer.clock.currentTime);
 const span=3600,start=Cesium.JulianDate.addSeconds(now,-1800,new Cesium.JulianDate());
 const position=makePathPosition(route,height,start,span,phase);
 const entity=viewer.entities.add({
  id:makeId(kind,Math.random().toString(36).slice(2,9)),
  name,
  position,
  orientation:new Cesium.VelocityOrientationProperty(position),
  point:{pixelSize:kind==='car'?5:kind==='plane'?10:kind==='ship'?9:8,color:Cesium.Color.fromCssColorString(color),outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:2,disableDepthTestDistance:kind==='plane'?Infinity:5000},
  label:{text:icon+' '+name,font:'bold 10px sans-serif',fillColor:Cesium.Color.WHITE,outlineColor:Cesium.Color.BLACK,outlineWidth:3,style:Cesium.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new Cesium.Cartesian2(0,-18),scaleByDistance:new Cesium.NearFarScalar(1500,1,90000,.25),distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,kind==='car'?35000:500000)},
  path:kind==='plane'?{resolution:30,leadTime:0,trailTime:900,width:2,material:new Cesium.PolylineGlowMaterialProperty({glowPower:.18,color:Cesium.Color.fromCssColorString(color)})}:undefined,
  properties:{kind,name,speed,altitude:height,route:source==='LIVE'?'Live position snapshot':'Procedural route',source}
 });
 return entity;
}
function addVehicleVisual(viewer,entity,kind){
 const modelPath={plane:'/models/airplane.glb',ship:'/models/cargo_ship.glb',train:'/models/train.glb',bus:'/models/bus.glb',vehicle:'/models/car.glb'}[kind];
 const parts=[];
 const localPosition=(time,offset)=>{
  const base=entity.position?.getValue(time);if(!base)return Cesium.Cartesian3.ZERO;
  const q=entity.orientation?.getValue(time);if(!q)return base;
  const rotation=Cesium.Matrix3.fromQuaternion(q);
  const delta=Cesium.Matrix3.multiplyByVector(rotation,new Cesium.Cartesian3(offset[0],offset[1],offset[2]),new Cesium.Cartesian3());
  return Cesium.Cartesian3.add(base,delta,new Cesium.Cartesian3());
 };
 const add=(offset,graphics)=>{
  const part=viewer.entities.add({position:new Cesium.CallbackProperty(time=>localPosition(time,offset),false),orientation:entity.orientation,...graphics,properties:{kind,name:entity.name,source:'SIMULATED',speed:entity.properties.speed,altitude:entity.properties.altitude,route:entity.properties.route}});
  parts.push(part);
 };
 const metal=Cesium.Color.fromCssColorString(kind==='plane'?'#d9e7ef':kind==='ship'?'#b8c7d0':kind==='train'?'#d8e7eb':kind==='bus'?'#f1a36f':'#8eb5c7');
 const dark=Cesium.Color.fromCssColorString('#263d4c');
 const glass=Cesium.Color.fromCssColorString('#65b8d1').withAlpha(.88);
 const box=(dimensions,color)=>({box:{dimensions:new Cesium.Cartesian3(...dimensions),material:color,outline:true,outlineColor:dark,shadows:Cesium.ShadowMode.ENABLED}});
 const ellipsoid=(radii,color)=>({ellipsoid:{radii:new Cesium.Cartesian3(...radii),material:color,outline:true,outlineColor:dark,shadows:Cesium.ShadowMode.ENABLED}});
 if(kind==='plane'){
  add([0,0,0],ellipsoid([25,3.3,3.3],metal));add([0,0,0],box([8,57,1.4],metal));add([-20,0,0],box([7,20,1.1],metal));add([-21,0,4],box([7,1.3,8],metal));add([5,-10,-2],ellipsoid([7,2.1,2.1],dark));add([5,10,-2],ellipsoid([7,2.1,2.1],dark));
 }else if(kind==='ship'){
  add([0,0,0],ellipsoid([31,8,4],dark));add([2,0,4],box([35,7,3],metal));add([7,0,7],box([13,6,4],glass));add([-5,-2,8],box([8,5,4],Cesium.Color.fromCssColorString('#d36e54')));add([-5,3,8],box([8,5,4],Cesium.Color.fromCssColorString('#e3b86c')));add([7,-2,8],box([8,5,4],Cesium.Color.fromCssColorString('#6b9fc4')));add([7,3,8],box([8,5,4],Cesium.Color.fromCssColorString('#6fba9b')));
 }else if(kind==='train'){
  add([0,0,0],box([42,6.5,6.4],metal));add([8,0,3.3],box([10,6.55,1.4],glass));add([-9,0,3.3],box([10,6.55,1.4],glass));add([0,0,3.5],box([28,5.8,1.1],dark));
 }else if(kind==='bus'){
  add([0,0,0],box([13,4.5,4.8],Cesium.Color.fromCssColorString('#ed925e')));add([2,0,1.6],box([5,4.55,1.8],glass));add([-3,0,2.6],box([5,4.3,.5],metal));
 }else{
  add([0,0,0],box([5.3,2.5,1.8],Cesium.Color.fromCssColorString('#8ab6c9')));add([-.2,0,1.1],box([2.6,2.2,1.1],glass));add([2.4,0,-.2],box([.35,2.3,.5],Cesium.Color.fromCssColorString('#e7e9d8')));
 }
 // If a lightweight GLB is supplied later, it replaces the procedural multi-part fallback.
 fetch(modelPath,{method:'HEAD'}).then(response=>{
  const type=response.headers.get('content-type')||'';
  if(!response.ok||(!type.includes('gltf')&&!type.includes('octet-stream')))return;
  entity.model=new Cesium.ModelGraphics({uri:modelPath,scale:kind==='plane'?1:kind==='ship'?1:kind==='train'?1:1,minimumPixelSize:24,maximumScale:180,shadows:Cesium.ShadowMode.ENABLED});
  entity.point.show=false;parts.forEach(part=>part.show=false);
 }).catch(()=>{});
 return parts;
}
function Icon({name}){const d={globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-9 10h18M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',plane:'M2 16l20-6-20-6 4 6-4 6Zm4-6h12',ship:'M3 17h18l-3 4H7l-4-4Zm9-14v14m0-14 6 5H6l6-5Z',train:'M6 3h12v14H6zM8 21l2-4m6 4-2-4M6 11h12M9 7h.01M15 7h.01',car:'M5 16h14l-1-7H7l-2 7Zm2-7 2-4h6l2 4M7 18v2m10-2v2',layers:'M12 3 2 9l10 5 10-5-10-6Zm-10 11 10 5 10-5M2 18l10 5 10-5',clock:'M12 8v5l3 2M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',pin:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z'};return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d[name]||d.globe}/></svg>}
export default function App(){
 const mapRef=useRef(null),viewerRef=useRef(null),entitiesRef=useRef([]),roadsRef=useRef([]),visualPartsRef=useRef([]),followRef=useRef(null);
 const [status,setStatus]=useState('Starting Cesium world…'),[terrainStatus,setTerrainStatus]=useState('Terrain loading'),[feed,setFeed]=useState('Procedural transport simulation'),[selected,setSelected]=useState(null),[follow,setFollow]=useState(false);
 const [layers,setLayers]=useState({oceans:true,buildings:true,planes:true,ships:true,ground:true,roads:true});
 const [liveClock,setLiveClock]=useState(true),[timeValue,setTimeValue]=useState(12),[night,setNight]=useState(false),[height,setHeight]=useState(0),[counts,setCounts]=useState({planes:0,ships:0,ground:0}),[worldReady,setWorldReady]=useState(false);
 const [clockLabel,setClockLabel]=useState('--:--:--'),[utcLabel,setUtcLabel]=useState('--:--:--'),[cameraName,setCameraName]=useState('CHENNAI OVERVIEW'),[clockSpeed,setClockSpeed]=useState(1),[lightingPreset,setLightingPreset]=useState('LIVE REAL-TIME');
 const token=import.meta.env.VITE_CESIUM_ION_TOKEN;
 const visibleEntities=useMemo(()=>entitiesRef.current,[]);
 useEffect(()=>{
  if(!mapRef.current)return;
  let disposed=false,raf=0,clockTimer=0,liveTimer=0,overpassAbort=null,googleTileset=null,animatedWater=null;
  const viewer=new Cesium.Viewer(mapRef.current,{animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,shouldAnimate:true,requestRenderMode:false,maximumRenderTimeChange:Infinity,terrainProvider:undefined,baseLayer:false});
  viewerRef.current=viewer;
  viewer.scene.globe.enableLighting=true;
  viewer.scene.globe.showWaterEffect=true;
  try{animatedWater=addChennaiAnimatedWater(viewer);}catch(error){console.warn('Animated ocean layer disabled; keeping Cesium globe available',error);animatedWater=null;}
  viewer.scene.shadowMap.enabled=true;
  viewer.scene.globe.shadows=Cesium.ShadowMode.ENABLED;
  viewer.scene.globe.terrainShadows=Cesium.ShadowMode.ENABLED;
  viewer.scene.skyAtmosphere.show=true;
  viewer.scene.fog.enabled=true;
  viewer.scene.globe.depthTestAgainstTerrain=true;
  viewer.scene.screenSpaceCameraController.minimumZoomDistance=80;
  viewer.scene.screenSpaceCameraController.maximumZoomDistance=45000000;
  viewer.clock.clockRange=Cesium.ClockRange.LOOP_STOP;
  viewer.clock.multiplier=1;
  viewer.clock.shouldAnimate=true;
  const handler=new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction(m=>{const hit=viewer.scene.pick(m.position);const entity=hit?.id;if(entity?.properties?.kind){const p=entity.properties;setSelected({id:entity.id,name:p.name?.getValue(viewer.clock.currentTime)||entity.name,kind:p.kind?.getValue(viewer.clock.currentTime),speed:p.speed?.getValue(viewer.clock.currentTime),altitude:p.altitude?.getValue(viewer.clock.currentTime),route:p.route?.getValue(viewer.clock.currentTime),source:p.source?.getValue(viewer.clock.currentTime)});setFollow(false);viewer.trackedEntity=undefined;}},Cesium.ScreenSpaceEventType.LEFT_CLICK);
  const tick=()=>{if(disposed)return;const date=Cesium.JulianDate.toDate(viewer.clock.currentTime);setClockLabel(date.toLocaleTimeString('en-IN',{hour12:false,timeZone:'Asia/Kolkata'}));setUtcLabel(date.toISOString().slice(11,19));const elevation=getSolarElevation(date);const nightFactor=Cesium.Math.clamp((6-elevation)/18,0,1);viewer.scene.skyAtmosphere.hueShift=Cesium.Math.lerp(0,-.12,nightFactor);viewer.scene.skyAtmosphere.saturationShift=Cesium.Math.lerp(0,.18,nightFactor);viewer.scene.skyAtmosphere.brightnessShift=Cesium.Math.lerp(0,-.35,nightFactor);if(googleTileset?.customShader){try{googleTileset.customShader.setUniform('u_night',nightFactor);}catch{}}setHeight(Math.round(Cesium.Cartographic.fromCartesian(viewer.camera.positionWC).height));raf=requestAnimationFrame(tick)};
  tick();
  const preset=PRESETS[1];viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(preset.lon,preset.lat,preset.height),orientation:{heading:0,pitch:Cesium.Math.toRadians(-58),roll:0},duration:0});
  const addSimulation=()=>{
   const planes=[];
   for(let i=0;i<18;i++){
    const a=AIRPORTS[i%AIRPORTS.length],b=AIRPORTS[(i+1+(i%3))%AIRPORTS.length];
    const route=[[a.lon,a.lat],[a.lon+(b.lon-a.lon)*.33,a.lat+(b.lat-a.lat)*.33],[a.lon+(b.lon-a.lon)*.67,a.lat+(b.lat-a.lat)*.67],[b.lon,b.lat]];
    planes.push(movingEntity(viewer,{kind:'plane',name:'CV'+String(410+i),route,height:8500+(i%5)*900,speed:680+(i%4)*55,color:COLORS.plane,phase:i*173,icon:'✈'}));
   }
   const ships=[];
   for(let i=0;i<18;i++){const route=SHIP_LANES[i%SHIP_LANES.length];ships.push(movingEntity(viewer,{kind:'ship',name:['MV Coromandel','Bay Trader','Eastern Star','Ocean Meridian','Chennai Express'][i%5],route,height:0,speed:22+(i%7)*2,color:COLORS.ship,phase:i*197,icon:'◆'}));}
   const ground=[];
   for(let i=0;i<10;i++){const route=CHENNAI_ROADS[i%CHENNAI_ROADS.length];ground.push(movingEntity(viewer,{kind:'train',name:i%2?'Chennai Metro Blue Line':'Suburban EMU',route,height:i%2?35:8,speed:48+(i%3)*8,color:COLORS.train,phase:i*130,icon:'▰'}));}
   for(let i=0;i<24;i++){const route=CHENNAI_ROADS[i%CHENNAI_ROADS.length];ground.push(movingEntity(viewer,{kind:i%4===0?'bus':'vehicle',name:i%4===0?'MTC Bus '+(21+i):'Road vehicle '+(i+1),route,height:4,speed:i%4===0?28:35+(i%6)*4,color:i%4===0?COLORS.bus:COLORS.car,phase:i*71,icon:i%4===0?'▰':'•'}));}
   entitiesRef.current=[...planes,...ships,...ground];visualPartsRef.current=[...planes.map(e=>addVehicleVisual(viewer,e,'plane')),...ships.map(e=>addVehicleVisual(viewer,e,'ship')),...ground.map(e=>addVehicleVisual(viewer,e,e.properties.kind.getValue(viewer.clock.currentTime)))].flat();setCounts({planes:planes.length,ships:ships.length,ground:ground.length});
   const wakes=ships.map(ship=>viewer.entities.add({polyline:{positions:new Cesium.CallbackProperty(()=>{const p=ship.position?.getValue(viewer.clock.currentTime);if(!p)return [];const c=Cesium.Cartographic.fromCartesian(p);return [Cesium.Cartesian3.fromRadians(c.longitude-.012,c.latitude-.008,0),p]},false),width:2,material:new Cesium.PolylineGlowMaterialProperty({glowPower:.12,color:Cesium.Color.WHITE.withAlpha(.55)})}}));
   entitiesRef.current.push(...wakes);
  };
  const initialize=()=>{
   if(token)Cesium.Ion.defaultAccessToken=token;
   // Start the moving world immediately; remote terrain/building services must never block the map UI.
   addSimulation();
   setStatus('Chennai 3D world starting · loading satellite imagery and city tiles');
   setWorldReady(true);
   // Google Photorealistic 3D Tiles (ion asset 2275207) replaces the base globe when available.
   const loadFallback=()=>{
    viewer.scene.globe.show=true;
    const imagery=token?Cesium.IonImageryProvider.fromAssetId(2):Promise.resolve(new Cesium.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/',credit:'© OpenStreetMap contributors'}));
    Promise.resolve(imagery).then(provider=>{if(disposed)return;viewer.imageryLayers.removeAll();viewer.imageryLayers.addImageryProvider(provider);})
     .catch(()=>{if(!disposed){viewer.imageryLayers.removeAll();viewer.imageryLayers.addImageryProvider(new Cesium.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/',credit:'© OpenStreetMap contributors'}));}});
    if(token){
     Cesium.createWorldTerrainAsync({requestWaterMask:true,requestVertexNormals:true})
      .then(terrain=>{if(!disposed){viewer.terrainProvider=terrain;setTerrainStatus('Cesium World Terrain fallback active');}})
      .catch(()=>{if(!disposed)setTerrainStatus('Terrain unavailable · ellipsoid fallback');});
     Cesium.createOsmBuildingsAsync()
      .then(buildings=>{if(!disposed){buildings.show=layersRef.current.buildings;viewer.scene.primitives.add(buildings);buildingsRef.current=buildings;setStatus('OSM 3D buildings fallback loaded');}})
      .catch(()=>{if(!disposed)setStatus('3D buildings unavailable · imagery globe remains active');});
    }else setTerrainStatus('Add a Cesium ion token and enable Google Photorealistic 3D Tiles in My Assets for photorealistic cities');
   };
   if(token){
    Cesium.Cesium3DTileset.fromIonAssetId(2275207,{maximumScreenSpaceError:8,maximumNumberOfLoadedTiles:1200,dynamicScreenSpaceError:true})
     .then(tileset=>{
      if(disposed){tileset.destroy();return;}
      googleTileset=tileset;tileset.show=layersRef.current.buildings;try{tileset.customShader=new Cesium.CustomShader({lightingModel:Cesium.LightingModel.PBR,uniforms:{u_night:{type:Cesium.UniformType.FLOAT,value:0}},fragmentShaderText:'void fragment(inout czm_modelMaterial material) { material.emissive += vec3(0.055, 0.031, 0.012) * u_night; }'});}catch(error){console.warn('Night emissive shader unavailable',error);}viewer.scene.primitives.add(tileset);
      viewer.scene.globe.show=false;viewer.imageryLayers.removeAll();buildingsRef.current=tileset;
      setTerrainStatus('Google Photorealistic 3D Tiles · streaming');
      setStatus('Photorealistic 3D world online · zoom into Chennai for city detail');
     })
     .catch(error=>{if(!disposed){setStatus('Google 3D Tiles unavailable · loading OSM fallback');setTerrainStatus('Check ion asset 2275207 is in My Assets and token has assets:read');loadFallback();}});
   }else loadFallback();
   // Live aircraft is optional. Simulation remains visible if OpenSky is unavailable or rate-limited.
   fetch('https://opensky-network.org/api/states/all?lamin=-90&lomin=-180&lamax=90&lomax=180',{signal:AbortSignal.timeout(7000)})
    .then(response=>{if(!response.ok)throw new Error('OpenSky request failed');return response.json();})
    .then(data=>{if(disposed)return;const states=(data.states||[]).filter(x=>x[5]!=null&&x[6]!=null&&x[7]!=null).slice(0,30);const planes=entitiesRef.current.filter(e=>e.properties?.kind?.getValue(viewer.clock.currentTime)==='plane');for(let i=0;i<Math.min(states.length,planes.length);i++){const x=states[i],entity=planes[i];entity.position=new Cesium.ConstantPositionProperty(Cesium.Cartesian3.fromDegrees(x[5],x[6],Math.max(1000,x[7])));entity.name=(x[1]||'OpenSky aircraft').trim();entity.properties.source='LIVE';entity.properties.speed=Math.round((x[9]||0)*1.944);entity.properties.altitude=Math.round(x[7]);}if(states.length)setFeed('OpenSky snapshot + procedural fallback · '+states.length+' aircraft received');})
    .catch(()=>{if(!disposed)setFeed('OpenSky unavailable / rate-limited · procedural aircraft active');});
   // Load Chennai road and rail geometry independently; an Overpass timeout cannot stall the globe.
   const query='[out:json][timeout:18];(way["highway"](12.88,80.12,13.18,80.38);way["railway"](12.88,80.12,13.18,80.38););out geom;';
   overpassAbort=new AbortController();
   fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(query),signal:overpassAbort.signal})
    .then(res=>{if(!res.ok)throw new Error('OSM network request failed');return res.json();})
    .then(data=>{if(disposed)return;for(const way of (data.elements||[]).slice(0,250)){const coords=way.geometry?.flatMap(p=>[p.lon,p.lat])||[];if(coords.length<4)continue;const railway=!!way.tags?.railway;const entity=viewer.entities.add({polyline:{positions:Cesium.Cartesian3.fromDegreesArray(coords),width:railway?3:1.4,material:railway?Cesium.Color.fromCssColorString('#e2b96c').withAlpha(.8):Cesium.Color.fromCssColorString('#66a2b8').withAlpha(.45)}});roadsRef.current.push(entity);}setStatus('Chennai 3D world online · '+roadsRef.current.length+' OSM road / rail segments loaded');})
    .catch(()=>{if(!disposed)setStatus('3D world online · base map active; road overlay unavailable');});
  };
  initialize();
  liveTimer=window.setInterval(()=>{if(disposed)return;const altitude=Cesium.Cartographic.fromCartesian(viewer.camera.positionWC).height;entitiesRef.current.forEach(e=>{const kind=e.properties?.kind?.getValue(viewer.clock.currentTime);if(kind==='vehicle'||kind==='bus'||kind==='train')e.show=layersRef.current.ground&&altitude<35000;});},1500);
  clockTimer=window.setInterval(()=>{if(disposed)return;viewer.clock.shouldAnimate=clockRef.current;},500);
  return()=>{disposed=true;cancelAnimationFrame(raf);clearInterval(liveTimer);clearInterval(clockTimer);overpassAbort?.abort();handler.destroy();if(!viewer.isDestroyed())viewer.destroy();viewerRef.current=null;entitiesRef.current=[];roadsRef.current=[];visualPartsRef.current=[];};
 },[token]);
 const layersRef=useRef(layers),clockRef=useRef(liveClock),buildingsRef=useRef(null);
 useEffect(()=>{layersRef.current=layers;const v=viewerRef.current;if(!v)return;const altitude=Cesium.Cartographic.fromCartesian(v.camera.positionWC).height;entitiesRef.current.forEach(e=>{const k=e.properties?.kind?.getValue(v.clock.currentTime);if(k==='plane')e.show=layers.planes;else if(k==='ship')e.show=layers.ships;else if(k==='train'||k==='bus'||k==='vehicle')e.show=layers.ground&&altitude<35000;});roadsRef.current.forEach(e=>e.show=layers.roads);if(buildingsRef.current)buildingsRef.current.show=layers.buildings;v.scene.globe.showWaterEffect=layers.oceans;if(animatedWater){animatedWater.primitive.show=layers.oceans;animatedWater.foam.forEach(line=>line.show=layers.oceans);}},[layers]);
 useEffect(()=>{clockRef.current=liveClock;const v=viewerRef.current;if(v)v.clock.shouldAnimate=liveClock;},[liveClock]);
 useEffect(()=>{const v=viewerRef.current;if(!v)return;const now=new Date();const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate(),0,0)-330*60000+timeValue*3600000);v.clock.currentTime=Cesium.JulianDate.fromDate(d);v.clock.shouldAnimate=false;v.scene.globe.enableLighting=true;v.scene.requestRender();},[timeValue]);
 const flyTo=p=>{const v=viewerRef.current;if(!v)return;setCameraName(p.label.toUpperCase());v.trackedEntity=undefined;setFollow(false);v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height),orientation:{heading:0,pitch:Cesium.Math.toRadians(p.height>1000000?-75:-55),roll:0},duration:2.2});};
 const followVehicle=()=>{const v=viewerRef.current;const entity=entitiesRef.current.find(e=>e.id===selected?.id);if(v&&entity){v.trackedEntity=entity;setFollow(true);}};
 const toggle=k=>setLayers(x=>({...x,[k]:!x[k]}));
 const [clockSyncNote,setClockSyncNote]=useState('');
 const zoomBy=factor=>{const v=viewerRef.current;if(!v)return;v.camera.zoomIn(Math.max(80,Math.min(12000000,Cesium.Cartographic.fromCartesian(v.camera.positionWC).height*(1-factor))));};
 const zoomOut=()=>{const v=viewerRef.current;if(!v)return;v.camera.zoomOut(Math.max(100,Math.min(12000000,Cesium.Cartographic.fromCartesian(v.camera.positionWC).height*.45)));};
 const resetZoom=()=>{const v=viewerRef.current;if(!v)return;const p=PRESETS.find(x=>x.label.toUpperCase()===cameraName)||PRESETS[1];v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height),duration:1.1});};
 const layerRows=[['oceans','Oceans','Animated Bay of Bengal waves & shoreline foam'],['buildings','3D buildings','Global mapped building tiles'],['planes','Aircraft','OpenSky snapshot + simulation'],['ships','Ships','Procedural shipping lanes'],['ground','Ground transport','Metro, rail, buses and traffic'],['roads','Road & rail geometry','OpenStreetMap network']];
 return <main className="world-app">
  <header className="world-header"><div className="world-brand"><div className="world-logo"><Icon name="globe"/></div><div><b>WORLD<span>LIVE</span></b><small>CESIUM 3D · GLOBAL MOBILITY INTELLIGENCE</small></div></div><div className="world-status"><i/> {status}</div><div className="world-time"><Icon name="clock"/> {clockLabel} IST <button onClick={()=>setLiveClock(x=>!x)}>{liveClock?'LIVE CLOCK ON':'CLOCK PAUSED'}</button></div></header>
  <section className="world-map"><div ref={mapRef} className="world-canvas"/>
   <div className="world-presets"><div className="hud-label">CAMERA DESTINATIONS</div><div className="preset-scroll">{PRESETS.map(p=><button key={p.id} onClick={()=>flyTo(p)} className={cameraName===p.label.toUpperCase()?'active':''}><Icon name={p.id==='global'?'globe':'pin'}/>{p.label}</button>)}</div></div>
   <div className="world-layers"><div className="hud-label"><Icon name="layers"/> LIVE LAYERS</div>{layerRows.map(([k,n,d])=><button key={k} className="layer-row" onClick={()=>toggle(k)}><span><b>{n}</b><small>{d}</small></span><i className={layers[k]?'on':''}/></button>)}</div>
   <div className="world-telemetry"><div className="hud-label">WORLD TELEMETRY</div><div className="telemetry-grid"><div><Icon name="plane"/><b>{counts.planes}</b><small>AIRCRAFT</small></div><div><Icon name="ship"/><b>{counts.ships}</b><small>SHIPS</small></div><div><Icon name="train"/><b>{counts.ground}</b><small>GROUND</small></div></div><p>{feed}</p><p>{terrainStatus}</p><p>CAMERA ALTITUDE · {(height/1000).toFixed(1)} KM</p></div>
   <div className="world-clock-slider">
    <div className="clock-head"><span>DAY / NIGHT · {lightingPreset}</span><b>{clockLabel} IST</b></div>
    <div className="clock-readout"><strong>{clockLabel}</strong><span>UTC {utcLabel}</span></div>
    <input aria-label="Time of day" type="range" min="0" max="23.983" step=".0167" value={timeValue} onChange={e=>{setTimeValue(Number(e.target.value));setLiveClock(false);setLightingPreset('MANUAL TIME')}}/>
    <div className="time-marks"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span></div>
    <div className="clock-actions"><button onClick={()=>{const v=viewerRef.current;if(v){v.clock.currentTime=Cesium.JulianDate.fromDate(new Date());v.clock.multiplier=1;v.clock.shouldAnimate=true;}setClockSpeed(1);setLiveClock(true);setLightingPreset('LIVE REAL-TIME')}}>● LIVE REAL-TIME</button><button className={clockSpeed===1?'active':''} onClick={()=>{const v=viewerRef.current;if(v){v.clock.multiplier=1;v.clock.shouldAnimate=true;}setClockSpeed(1);setLiveClock(true)}}>1x</button><button className={clockSpeed===60?'active':''} onClick={()=>{const v=viewerRef.current;if(v){v.clock.multiplier=60;v.clock.shouldAnimate=true;}setClockSpeed(60);setLiveClock(true)}}>60x</button><button className={clockSpeed===600?'active':''} onClick={()=>{const v=viewerRef.current;if(v){v.clock.multiplier=600;v.clock.shouldAnimate=true;}setClockSpeed(600);setLiveClock(true)}}>600x</button></div>
    <div className="light-presets"><button onClick={()=>{setTimeValue(6.25);setLiveClock(false);setLightingPreset('GOLDEN SUNRISE')}}>Golden Sunrise</button><button onClick={()=>{setTimeValue(12);setLiveClock(false);setLightingPreset('HIGH NOON')}}>High Noon</button><button onClick={()=>{setTimeValue(18);setLiveClock(false);setLightingPreset('CHENNAI SUNSET')}}>Chennai Sunset</button><button onClick={()=>{setTimeValue(0);setLiveClock(false);setLightingPreset('MIDNIGHT CITY LIGHTS')}}>Midnight City Lights</button></div>
   </div>
   {selected&&<div className="entity-card"><button className="card-close" onClick={()=>{setSelected(null);setFollow(false);if(viewerRef.current)viewerRef.current.trackedEntity=undefined}}>×</button><div className="hud-label">ENTITY TELEMETRY · {selected.source||'SIMULATED'}</div><h3>{selected.name}</h3><span className="entity-kind">{selected.kind?.toUpperCase()}</span><div className="entity-data"><div><small>SPEED</small><b>{selected.speed||'—'} km/h</b></div><div><small>ALTITUDE</small><b>{selected.altitude||0} m</b></div><div><small>ROUTE</small><b>{selected.route||'—'}</b></div></div><button className="follow-button" onClick={followVehicle}>{follow?'FOLLOWING VEHICLE':'FOLLOW VEHICLE'}</button></div>}
   <div className="map-credit">CESIUM 3D GLOBE · TERRAIN / BUILDINGS / TRANSPORT · SIMULATED DATA IS LABELLED</div>
  </section>
 </main>
}
