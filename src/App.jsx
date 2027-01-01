import React,{useEffect,useRef,useState} from 'react';
import * as Cesium from 'cesium';
import {Viewer} from 'resium';
import useChennaiTraffic from './useChennaiTraffic';
import useChennaiWeather from './useChennaiWeather';
import {createStreetViewSphere,destroyStreetViewSphere} from './StreetViewSphere';
import {attachLiveFlights,attachShips} from './liveFlights';
import {attachLivingTransport} from './chennaiLivingTransport';
import {attachCmaBuildingTiles} from './cma/CmaBuildingTiles';
import {startStreetAudio,stopStreetAudio,updateStreetAudio} from './useStreet360Audio';

const CHENNAI={lon:80.2707,lat:13.0827};
const PRESETS=[
 {name:'Marina Beach Coast',lon:80.2824,lat:13.0500,height:1800,pitch:-42},
 {name:'Kathipara Flyover',lon:80.2068,lat:13.0077,height:1200,pitch:-38},
 {name:'OMR Tech Corridor',lon:80.2270,lat:12.9010,height:2400,pitch:-45},
 {name:'Chennai Central',lon:80.2751,lat:13.0827,height:1100,pitch:-35},
 {name:'Full City Orbit',lon:80.2707,lat:13.0827,height:15000,pitch:-55}
];
const GOOGLE_KEY=import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const TOMTOM_KEY=import.meta.env.VITE_TOMTOM_API_KEY;
const OPENWEATHER_KEY=import.meta.env.VITE_OPENWEATHER_API_KEY;

function makeRainImage(){
 const canvas=document.createElement('canvas');canvas.width=16;canvas.height=32;
 const ctx=canvas.getContext('2d');ctx.strokeStyle='rgba(180,220,255,.78)';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(12,1);ctx.lineTo(4,31);ctx.stroke();return canvas.toDataURL();
}
function addOcean(viewer){
 const rectangle=Cesium.Rectangle.fromDegrees(80.285,12.75,80.55,13.22);
 const material=Cesium.Material.fromType('Water',{
  normalMap:'/cesium/Assets/Textures/waterNormalsSmall.jpg',
  frequency:650,
  animationSpeed:.018,
  amplitude:8,
  specularIntensity:.85,
  fadeFactor:1
 });
 material.uniforms.normalMap='/cesium/Assets/Textures/waterNormalsSmall.jpg';
 const primitive=new Cesium.GroundPrimitive({
  geometryInstances:new Cesium.GeometryInstance({geometry:new Cesium.RectangleGeometry({rectangle,vertexFormat:Cesium.EllipsoidSurfaceAppearance.VERTEX_FORMAT})}),
  appearance:new Cesium.EllipsoidSurfaceAppearance({material,aboveGround:true,closed:false}),
  asynchronous:false
 });
 viewer.scene.primitives.add(primitive);
 return {primitive,material};
}
function addClouds(viewer,weather){
 const collection=new Cesium.CloudCollection();
 viewer.scene.primitives.add(collection);
 const update=(w)=>{
  collection.removeAll();
  const count=Math.round(5+w.cloudCover/7);
  for(let i=0;i<count;i++){
   const lon=80.05+(i*.047)%0.48,lat=12.78+(i*.063)%0.45;
   const altitude=1500+(i%5)*260;
   collection.add({
    position:Cesium.Cartesian3.fromDegrees(lon,lat,altitude),
    scale:new Cesium.Cartesian2(20+(i%4)*2,12+(i%3)*1.5),
    maximumSize:new Cesium.Cartesian3(25+(i%3)*5,12,10),
    slice:.35+(i%4)*.08,
    brightness:w.cloudBrightness,
    color:Cesium.Color.WHITE.withAlpha(w.cloudOpacity)
   });
  }
 };
 update(weather);
 const heading=Cesium.Math.toRadians(weather.windHeading||210),speed=(weather.windSpeed||14)/3.6;
 const drift=()=>{
  const now=performance.now(),dt=Math.min(.1,(now-start)/1000);start=now;
  for(let i=0;i<collection.length;i++){
   const cloud=collection.get(i),position=cloud.position;
   const delta=Cesium.Cartesian3.fromElements(Math.sin(heading)*speed*dt,Math.cos(heading)*speed*dt,0);
   cloud.position=Cesium.Cartesian3.add(position,delta,new Cesium.Cartesian3());
  }
 };
 let start=performance.now();viewer.scene.postUpdate.addEventListener(drift);
 return {collection,update,drift};
}
function addRain(viewer,weather){
 const rain=new Cesium.ParticleSystem({
  image:makeRainImage(),
  emitter:new Cesium.CircleEmitter(220),
  emissionRate:weather.rain>0?weather.rain*30:0,
  particleLife:1.8,
  speed:80,
  startScale:.2,
  endScale:.45,
  minimumImageSize:new Cesium.Cartesian2(2,14),
  maximumImageSize:new Cesium.Cartesian2(4,24),
  lifetime:5,
  modelMatrix:Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(CHENNAI.lon,CHENNAI.lat,1800))
 });
 viewer.scene.primitives.add(rain);
 return rain;
}
function addCoverage(viewer,roads,key){
 const layer=key?new Cesium.UrlTemplateImageryProvider({
  url:'https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?key='+key+'&style=streetview',
  tilingScheme:new Cesium.WebMercatorTilingScheme(),
  maximumLevel:20,
  credit:'© Google'
 }):null;
 const provider=layer?viewer.imageryLayers.addImageryProvider(layer):null;
 const proxies=[];
 if(!provider)roads.forEach(route=>{
  proxies.push(viewer.entities.add({polyline:{positions:route.map(p=>Cesium.Cartesian3.fromDegrees(p[0],p[1],2)),width:4,material:Cesium.Color.fromCssColorString('#45aaff').withAlpha(.72),clampToGround:true}}));
 });
 return {provider,proxies};
}
function spawnTraffic(viewer,roads,samples){
 const entities=[];
 const cache=new Map();
 const current=Cesium.JulianDate.now();
 const start=Cesium.JulianDate.addSeconds(current,-1800,new Cesium.JulianDate());
 const span=3600;
 for(let i=0;i<60;i++){
   const original=roads[i%roads.length];
   if(!original||original.length<2)continue;
   const valid=original.every(p=>Array.isArray(p)&&Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1])));
   if(!valid)continue;
   if(!cache.has(original))cache.set(original,original.map(p=>Cesium.Cartesian3.fromDegrees(Number(p[0]),Number(p[1]),3)));
   const raw=cache.get(original);
  const position=new Cesium.SampledPositionProperty();
  position.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
  const phase=i*.071;
  for(let j=0;j<=original.length*12;j++){
   const t=j/(original.length*12),segment=Math.min(original.length-2,Math.floor(t*(original.length-1))),f=t*(original.length-1)-segment;
   const a=original[segment],b=original[segment+1],lon=Number(a[0])+(Number(b[0])-Number(a[0]))*f,lat=Number(a[1])+(Number(b[1])-Number(a[1]))*f;
   const time=Cesium.JulianDate.addSeconds(start,t*span,new Cesium.JulianDate());
   const cartesian=Cesium.Cartesian3.fromDegrees(lon,lat,3);
   const rawIndex=Math.round(t*(raw.length-1));
   position.addSample(time,raw[rawIndex]||cartesian);
  }
  const sample=samples[i%samples.length];
  const ratio=sample?.currentSpeed&&sample?.freeFlowSpeed?sample.currentSpeed/sample.freeFlowSpeed:1;
  const color=ratio<.45?Cesium.Color.RED:ratio<.75?Cesium.Color.ORANGE:Cesium.Color.LIMEGREEN;
  const kind=i%11===0?'bus':i%5===0?'auto':'car';
  const dimensions=kind==='bus'?new Cesium.Cartesian3(10,3,3):kind==='auto'?new Cesium.Cartesian3(3,2,2):new Cesium.Cartesian3(4.2,1.8,2);
  const entity=viewer.entities.add({
   position,
   orientation:new Cesium.VelocityOrientationProperty(position),
   point:{pixelSize:kind==='bus'?12:8,color,outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:2,disableDepthTestDistance:5000},
   box:{dimensions,material:kind==='bus'?Cesium.Color.fromCssColorString('#f28b42'):kind==='auto'?Cesium.Color.fromCssColorString('#f4cc45'):color,outline:true,outlineColor:Cesium.Color.fromCssColorString('#12202b'),shadows:Cesium.ShadowMode.ENABLED}
  });
  entities.push(entity);
  const trail=viewer.entities.add({polyline:{positions:new Cesium.CallbackProperty(time=>{
   const p=position.getValue(time);if(!p)return [];
   const q=entity.orientation?.getValue(time);if(!q)return [p,p];
   const matrix=Cesium.Matrix3.fromQuaternion(q),offset=Cesium.Matrix3.multiplyByVector(matrix,new Cesium.Cartesian3(0,-12,0),new Cesium.Cartesian3());
   return [p,Cesium.Cartesian3.add(p,offset,new Cesium.Cartesian3())];
  },false),width:3,material:color.withAlpha(.55),clampToGround:false}});
  entities.push(trail);
  (async()=>{
   const clamped=[];
   for(const p of original){
    const c=Cesium.Cartesian3.fromDegrees(Number(p[0]),Number(p[1]),3);
    try{
     const h=await Promise.race([viewer.scene.clampToHeightMostDetailed(c),new Promise(resolve=>setTimeout(()=>resolve(undefined),120))]);
     clamped.push(h||c);
    }catch{clamped.push(c);}
   }
   for(let j=0;j<=original.length*12;j++){
    const t=j/(original.length*12),time=Cesium.JulianDate.addSeconds(start,t*span,new Cesium.JulianDate()),index=Math.round(t*(clamped.length-1));
    position.addSample(time,clamped[index]||Cesium.Cartesian3.fromDegrees(Number(original[0][0]),Number(original[0][1]),3));
   }
  })();
 }
 return entities;
}

export default function App(){
 const viewerRef=useRef(null),googleRef=useRef(null),osmRef=useRef(null),oceanRef=useRef(null),cloudRef=useRef(null),rainRef=useRef(null),coverageRef=useRef(null),streetRef=useRef(null),trafficEntitiesRef=useRef([]);
 const [mode,setMode]=useState('google'),[streetMode,setStreetMode]=useState(false),[streetActive,setStreetActive]=useState(false),[time,setTime]=useState(12),[status,setStatus]=useState('Starting Chennai 3D digital twin…'),[trafficOn,setTrafficOn]=useState(true),[cloudOn,setCloudOn]=useState(true),[oceanOn,setOceanOn]=useState(true),[ultra,setUltra]=useState(false),[guided,setGuided]=useState(false);
 const [viewerReady,setViewerReady]=useState(null),[cmaStatus,setCmaStatus]=useState('CMA local data not loaded'),[cinematic,setCinematic]=useState(false);
 const {roads,trafficSamples,trafficStatus}=useChennaiTraffic(TOMTOM_KEY,import.meta.env.VITE_MAPPLS_WORLD_KEY);
 const weather=useChennaiWeather(OPENWEATHER_KEY);
 const getViewer=()=>{
  const ref=viewerRef.current;
  if(ref?.cesiumElement?.scene)return ref.cesiumElement;
  if(ref?.viewer?.scene)return ref.viewer;
  if(ref?.scene)return ref;
  return null;
 };
 const handleViewerUpdate=()=>{const v=getViewer();if(v)setViewerReady(v)};
 useEffect(()=>{
  const timer=window.setInterval(()=>{
   const v=getViewer();if(v){setViewerReady(v);window.clearInterval(timer);}
  },50);
  return()=>window.clearInterval(timer);
 },[]);

 useEffect(()=>{
  const v=viewerReady;if(!v)return;
  v.scene.globe.enableLighting=true;
  v.scene.skyAtmosphere.show=true;
  v.scene.skyBox.show=true;
  v.scene.backgroundColor=Cesium.Color.fromCssColorString('#08182c');
  v.scene.shadowMap.enabled=true;
  v.scene.globe.shadows=Cesium.ShadowMode.ENABLED;
  v.scene.globe.terrainShadows=Cesium.ShadowMode.ENABLED;
  v.scene.screenSpaceCameraController.enableCollisionDetection=true;
  v.scene.screenSpaceCameraController.minimumZoomDistance=8;
  v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(80.2824,13.0500,1800),orientation:{heading:Cesium.Math.toRadians(15),pitch:Cesium.Math.toRadians(-42),roll:0},duration:0});
  oceanRef.current=addOcean(v);
  cloudRef.current=addClouds(v,weather);
  rainRef.current=addRain(v,weather);
  let detachFlights=()=>{},detachShips=()=>{},detachLiving=()=>{},detachCma=()=>{};
  detachCma=attachCmaBuildingTiles(v,message=>setCmaStatus(message));
  attachLiveFlights(v,message=>setStatus(message)).then(fn=>detachFlights=fn);
  detachShips=attachShips(v);
  detachLiving=attachLivingTransport(v);
  (async()=>{
   try{
    let tiles;
    if(GOOGLE_KEY){Cesium.GoogleMaps.defaultApiKey=GOOGLE_KEY;tiles=await Cesium.createGooglePhotorealistic3DTileset({apiOptions:{key:GOOGLE_KEY}});}
    else tiles=await Cesium.Cesium3DTileset.fromIonAssetId(2275207,{maximumScreenSpaceError:8,enableCollision:true});
    tiles.maximumScreenSpaceError=8;tiles.dynamicScreenSpaceError=true;tiles.maximumMemoryUsage=512;
    googleRef.current=v.scene.primitives.add(tiles);
    v.scene.globe.show=false;
    setStatus('Google Photorealistic 3D Tiles connected');
   }catch(error){
    setStatus('Google tiles unavailable · OSM fallback');
    setMode('osm');
   }
  })();
  return()=>{detachFlights();detachShips();detachLiving();detachCma();if(cloudRef.current)cloudRef.current.collection.removeAll();if(rainRef.current)v.scene.primitives.remove(rainRef.current);if(oceanRef.current)v.scene.primitives.remove(oceanRef.current.primitive);};
 },[viewerReady]);
 useEffect(()=>{
  const v=getViewer();if(!v)return;
  v.resolutionScale=ultra?Math.min(2,window.devicePixelRatio>=2?1.25:2):1;
  if(googleRef.current)googleRef.current.maximumScreenSpaceError=ultra?2.5:4;
 },[ultra,viewerReady]);

 useEffect(()=>{if(cloudRef.current)cloudRef.current.update(weather);if(rainRef.current)rainRef.current.emissionRate=weather.rain>0?weather.rain*30:0;if(oceanRef.current)oceanRef.current.material.uniforms.animationSpeed=(weather.windSpeed/100)*(weather.windHeading>90&&weather.windHeading<270?-1:1);},[weather]);
 useEffect(()=>{
  const v=getViewer();if(!v)return;
  const d=new Date();d.setHours(time,0,0,0);v.clock.currentTime=Cesium.JulianDate.fromDate(d);v.clock.shouldAnimate=false;
 },[time]);
 useEffect(()=>{
  const v=getViewer();if(!v||!roads.length)return;
  trafficEntitiesRef.current.forEach(e=>v.entities.remove(e));
  trafficEntitiesRef.current=spawnTraffic(v,roads,trafficSamples);
  trafficEntitiesRef.current.forEach(e=>e.show=trafficOn);
  return()=>trafficEntitiesRef.current.forEach(e=>v.entities.remove(e));
 },[roads,trafficSamples]);
 useEffect(()=>{const v=getViewer();if(!v)return;trafficEntitiesRef.current.forEach(e=>e.show=trafficOn);if(cloudRef.current)cloudRef.current.collection.show=cloudOn;if(rainRef.current)rainRef.current.show=cloudOn&&weather.rain>0;if(oceanRef.current)oceanRef.current.primitive.show=oceanOn;},[trafficOn,cloudOn,oceanOn,weather.rain]);
 useEffect(()=>{
  const v=getViewer();if(!v)return;
  if(mode==='osm'){
   if(googleRef.current)v.scene.primitives.remove(googleRef.current);
   v.scene.globe.show=true;
   (async()=>{try{if(!osmRef.current){osmRef.current=await Cesium.createOsmBuildingsAsync();v.scene.primitives.add(osmRef.current);}v.terrainProvider=await Cesium.Terrain.fromWorldTerrain({requestWaterMask:true,requestVertexNormals:true});setStatus('OSM buildings + world terrain connected');}catch(e){setStatus('OSM fallback unavailable');}})();
  }else{
   if(osmRef.current){v.scene.primitives.remove(osmRef.current);osmRef.current=null;}
   v.scene.globe.show=false;
   if(googleRef.current)v.scene.primitives.add(googleRef.current);
  }
 },[mode]);
 useEffect(()=>{
  const v=getViewer();if(!v)return;
  if(streetMode){
   coverageRef.current=addCoverage(v,roads,GOOGLE_KEY);
   const handler=new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
   handler.setInputAction(async m=>{
    const cartesian=v.scene.pickPosition(m.position);if(!cartesian)return;
    const cartographic=Cesium.Cartographic.fromCartesian(cartesian),lat=Cesium.Math.toDegrees(cartographic.latitude),lng=Cesium.Math.toDegrees(cartographic.longitude);
    const result=await createStreetViewSphere(v,lat,lng,GOOGLE_KEY);
    if(!result) return;
    streetRef.current=result;
    setStreetActive(true);
    v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lng,lat,2.5),orientation:{heading:0,pitch:0,roll:0},duration:1.8});
   },Cesium.ScreenSpaceEventType.LEFT_CLICK);
   return()=>{handler.destroy();if(coverageRef.current?.provider)v.imageryLayers.remove(coverageRef.current.provider,true);coverageRef.current?.proxies.forEach(e=>v.entities.remove(e));};
  }
 },[streetMode,roads]);
 useEffect(()=>{
  const v=getViewer();if(!v||!streetActive)return;
  startStreetAudio();
  const keydown=e=>{
   const key=e.key.toLowerCase();
   if(key==='w')v.camera.moveForward(2.5);
   if(key==='s')v.camera.moveBackward(2.5);
   if(key==='a')v.camera.moveLeft(2.5);
   if(key==='d')v.camera.moveRight(2.5);
  };
  const post=()=>updateStreetAudio(v.camera.heading);
  window.addEventListener('keydown',keydown);v.scene.postRender.addEventListener(post);
  return()=>{window.removeEventListener('keydown',keydown);v.scene.postRender.removeEventListener(post);stopStreetAudio();};
 },[streetActive]);
 const cinematicTour=async()=>{
  const v=getViewer();if(!v||cinematic)return;
  setCinematic(true);
  const shots=[
   {lon:80.2707,lat:13.0827,height:42000,pitch:-72,heading:0,duration:5},
   {lon:80.2824,lat:13.0500,height:9500,pitch:-48,heading:25,duration:5},
   {lon:80.2270,lat:12.9010,height:11500,pitch:-52,heading:18,duration:5},
   {lon:80.1270,lat:12.9240,height:12000,pitch:-50,heading:35,duration:5},
   {lon:80.1650,lat:13.1150,height:15000,pitch:-55,heading:315,duration:5},
   {lon:80.2707,lat:13.0827,height:42000,pitch:-72,heading:0,duration:5}
  ];
  try{for(const shot of shots){if(v.isDestroyed())break;await new Promise(resolve=>v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(shot.lon,shot.lat,shot.height),orientation:{heading:Cesium.Math.toRadians(shot.heading),pitch:Cesium.Math.toRadians(shot.pitch),roll:0},duration:shot.duration,complete:resolve,cancel:resolve}));}}
  finally{setCinematic(false);}
 };
 const guidedTour=async()=>{
  const v=getViewer();if(!v)return;
  setGuided(true);
  const route=[
   [80.2824,13.0500,'Marina Beach'],
   [80.2350,13.0400,'T. Nagar'],
   [80.2270,12.9010,'OMR Tech Corridor'],
   [80.1270,12.9240,'Tambaram']
  ];
  for(const [lng,lat,name] of route){
   if(streetRef.current)destroyStreetViewSphere(v,streetRef.current);
   streetRef.current=await createStreetViewSphere(v,lat,lng,GOOGLE_KEY);
   setStreetActive(true);
   v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(lng,lat,2.5),orientation:{heading:0,pitch:0,roll:0},duration:2});
   await new Promise(resolve=>setTimeout(resolve,4500));
  }
  setGuided(false);
 };
 const exitStreet=()=>{const v=getViewer();if(streetRef.current)destroyStreetViewSphere(v,streetRef.current);streetRef.current=null;setStreetActive(false);v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(CHENNAI.lon,CHENNAI.lat,1800),orientation:{heading:0,pitch:Cesium.Math.toRadians(-42),roll:0},duration:1.8});};
 const flyPreset=p=>getViewer()?.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height),orientation:{heading:Cesium.Math.toRadians(15),pitch:Cesium.Math.toRadians(p.pitch),roll:0},duration:2});
 const avgSpeed=trafficSamples.length?Math.round(trafficSamples.reduce((a,s)=>a+(s.currentSpeed||0),0)/trafficSamples.length):0;
 const layerRows=[
  ['google','Photorealistic 3D',mode==='google'],
  ['traffic','Live Traffic',trafficOn],
  ['clouds','Volumetric Clouds',cloudOn],
  ['ocean','Ocean Waves',oceanOn],
  ['street','Street View Mode',streetMode]
 ];
 const toggleLayer=k=>{if(k==='google')setMode(x=>x==='google'?'osm':'google');if(k==='street')setStreetMode(x=>!x);if(k==='traffic')setTrafficOn(x=>!x);if(k==='clouds')setCloudOn(x=>!x);if(k==='ocean')setOceanOn(x=>!x);};
 return <main className="app">
  <Viewer ref={viewerRef} onUpdate={handleViewerUpdate} full terrainProvider={undefined} baseLayer={false} animation={false} timeline={false} geocoder={false} homeButton={false} sceneModePicker={false} baseLayerPicker={false} navigationHelpButton={false} fullscreenButton={false} infoBox={false} selectionIndicator={false} shouldAnimate={true} requestRenderMode={false}/>
  <header className="hud-top"><div><b>CITYVERSE CHENNAI</b><small>LIVE 3D DIGITAL TWIN</small></div><span>{status}</span></header>
  <button className="quality-toggle" onClick={()=>setUltra(x=>!x)}>{ultra?'⚡ BALANCED':'✨ HIGH DETAIL'}</button>
  <button className="guided-tour" style={{top:68,left:'50%',right:'auto',bottom:'auto',transform:'translateX(-50%)'}} onClick={cinematicTour} disabled={cinematic}>{cinematic?'CINEMATIC TOUR RUNNING':'▶ CINEMATIC CMA TOUR'}</button>
  <aside className="hud-left">
   <h3>CAMERA</h3>{PRESETS.map(p=><button key={p.name} onClick={()=>flyPreset(p)}>{p.name}</button>)}
   <h3>LAYERS</h3>{layerRows.map(([k,n,on])=><button className={on?'on':''} key={k} onClick={()=>toggleLayer(k)}>{n}<i/></button>)}
  </aside>
  <aside className="hud-right">
   <h3>LIVE TELEMETRY</h3>
   <div><span>TEMP</span><b>{weather.temperature}°C</b></div>
   <div><span>WIND</span><b>{weather.windSpeed} km/h</b></div>
   <div><span>CLOUDS</span><b>{weather.cloudCover}%</b></div>
   <div><span>TRAFFIC</span><b>{avgSpeed} km/h</b></div>
   <small>{trafficStatus}</small>
   <small className="building-diagnostic">{cmaStatus}</small>
  </aside>
  <div className="time-hud"><span>DAY / NIGHT</span><input type="range" min="0" max="23.99" step=".01" value={time} onChange={e=>setTime(Number(e.target.value))}/><b>{String(Math.floor(time)).padStart(2,'0')}:{String(Math.floor((time%1)*60)).padStart(2,'0')}</b></div>
  {streetActive&&<button className="exit-street" onClick={exitStreet}>EXIT STREET VIEW</button>}
  {streetActive&&!guided&&<button className="guided-tour" onClick={guidedTour}>🚗 360° GUIDED CITY DRIVE</button>}
  {streetMode&&!streetActive&&<div className="street-help">STREET VIEW MODE · CLICK A BLUE COVERAGE ROAD</div>}
  <div className="credit">© OpenStreetMap contributors · © Google · Cesium</div>
 </main>;
}
