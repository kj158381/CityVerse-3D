import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as Cesium from 'cesium';
import StageOnePanel from './StageOnePanel';
import ProceduralCity from './ProceduralCity';
import {attachCmaBuildingTiles} from './cma/CmaBuildingTiles';

const CHENNAI={lon:80.2707,lat:13.0827};
const PRESETS=[
 {id:'global',label:'Global',lon:0,lat:18,height:22000000},
 {id:'chennai',label:'Chennai',lon:80.2707,lat:13.0827,height:2400},
 {id:'street',label:'Low-altitude 3D',lon:80.2707,lat:13.0827,height:180},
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
function makePathPosition(route,height,start,span,phase=0){
 const property=new Cesium.SampledPositionProperty();
 const points=(Array.isArray(route)?route:[]).filter(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90);
 if(points.length<2)throw new Error('Traffic route requires at least two valid longitude/latitude points');
 const total=points.length-1;
 for(let i=0;i<=total*12;i++){
  const t=i/(total*12),segment=Math.min(total-1,Math.floor(t*total)),f=t*total-segment,a=points[segment],b=points[segment+1];
  const lon=a[0]+(b[0]-a[0])*f,lat=a[1]+(b[1]-a[1])*f;
  if(!Number.isFinite(lon)||!Number.isFinite(lat))continue;
  const time=Cesium.JulianDate.addSeconds(start,t*span,new Cesium.JulianDate());
  property.addSample(time,Cesium.Cartesian3.fromDegrees(lon,lat,Number.isFinite(height)?height:0));
 }
 property.forwardExtrapolationType=Cesium.ExtrapolationType.HOLD;
 property.forwardExtrapolationDuration=0;
 property.backwardExtrapolationType=Cesium.ExtrapolationType.HOLD;
 property.backwardExtrapolationDuration=0;
 property.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
 return property;
}
function makeCloudTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=128;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,256,128);
 const centers=[[80,72,45],[126,57,56],[172,70,48],[213,80,38],[42,86,34]];
 centers.forEach(([x,y,r],index)=>{
  const gradient=ctx.createRadialGradient(x,y,2,x,y,r);
  gradient.addColorStop(0,'rgba(255,255,255,.82)');
  gradient.addColorStop(.48,'rgba(226,239,245,.58)');
  gradient.addColorStop(1,'rgba(180,205,215,0)');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 });
 return canvas;
}
function addCloudPasses(viewer){
 const texture=makeCloudTexture(),clouds=[];
 for(let i=0;i<12;i++){
  const baseLon=80.08+(i*0.029)%0.34,baseLat=12.78+(i*0.037)%0.43;
  const phase=i*.71,speed=.000035+(i%4)*.000006;
  const position=new Cesium.CallbackProperty(time=>{
   const date=Cesium.JulianDate.toDate(time),elapsed=(date.getTime()/1000)%100000;
   const lon=80.04+((baseLon-80.04+elapsed*speed)%0.43+0.43)%0.43;
   const lat=baseLat+Math.sin(elapsed*.012+phase)*.024;
   const altitude=1500+Math.sin(elapsed*.008+phase)*260;
   return Cesium.Cartesian3.fromDegrees(lon,lat,altitude);
  },false);
  const entity=viewer.entities.add({
   position,
   billboard:{
    image:texture,
    scale:.8+(i%4)*.16,
    scaleByDistance:new Cesium.NearFarScalar(120,1.7,180000,.12),
    distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,300000),
    color:Cesium.Color.fromCssColorString('#eaf7fb').withAlpha(.48),
    disableDepthTestDistance:120000
   }
  });
  clouds.push(entity);
 }
 return clouds;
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
  const base=entity.position?.getValue(time);if(!base||!Number.isFinite(base.x)||!Number.isFinite(base.y)||!Number.isFinite(base.z))return undefined;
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
 const mapRef=useRef(null),viewerRef=useRef(null),entitiesRef=useRef([]),roadsRef=useRef([]),visualPartsRef=useRef([]),trafficEntitiesRef=useRef([]),cloudEntitiesRef=useRef([]),googleTilesetRef=useRef(null),followRef=useRef(null);
 const [status,setStatus]=useState('Starting Cesium world…'),[terrainStatus,setTerrainStatus]=useState('Terrain loading'),[buildingStatus,setBuildingStatus]=useState('Waiting for Cesium ion building tiles'),[cmaStatus,setCmaStatus]=useState('CMA local 3D tiles not published yet'),[trafficStatus,setTrafficStatus]=useState('Checking Mappls traffic feed…'),[feed,setFeed]=useState('Procedural transport simulation'),[selected,setSelected]=useState(null),[follow,setFollow]=useState(false);
 const [layers,setLayers]=useState({oceans:true,clouds:true,buildings:true,planes:true,ships:true,ground:true,traffic:true,roads:true});
 const [liveClock,setLiveClock]=useState(true),[timeValue,setTimeValue]=useState(12),[night,setNight]=useState(false),[height,setHeight]=useState(0),[counts,setCounts]=useState({planes:0,ships:0,ground:0}),[worldReady,setWorldReady]=useState(false);
 const [clockLabel,setClockLabel]=useState('--:--:--'),[utcLabel,setUtcLabel]=useState('--:--:--'),[cameraName,setCameraName]=useState('CHENNAI OVERVIEW'),[clockSpeed,setClockSpeed]=useState(1),[lightingPreset,setLightingPreset]=useState('LIVE REAL-TIME');
 const [detailView,setDetailView]=useState(false);
 const token=import.meta.env.VITE_CESIUM_ION_TOKEN;
 const mapplsKey=import.meta.env.VITE_MAPPLS_WORLD_KEY;
 const googleKey=import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
 const visibleEntities=useMemo(()=>entitiesRef.current,[]);
 useEffect(()=>{
  if(!mapRef.current||detailView)return;
  const ionToken=token||Cesium.Ion.defaultAccessToken;
  let disposed=false,raf=0,clockTimer=0,liveTimer=0,trafficTimer=0,googleTileset=null,detachCmaBuildings=()=>{};
  const viewer=new Cesium.Viewer(mapRef.current,{animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,shouldAnimate:true,requestRenderMode:false,maximumRenderTimeChange:Infinity,terrainProvider:undefined,baseLayer:false});
  viewerRef.current=viewer;
  viewer.scene.globe.enableLighting=true;
  viewer.scene.globe.showWaterEffect=true;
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
  const tick=()=>{if(disposed)return;const date=Cesium.JulianDate.toDate(viewer.clock.currentTime);setClockLabel(date.toLocaleTimeString('en-IN',{hour12:false,timeZone:'Asia/Kolkata'}));setUtcLabel(date.toISOString().slice(11,19));const elevation=getSolarElevation(date);const nightFactor=Cesium.Math.clamp((6-elevation)/18,0,1);viewer.scene.skyAtmosphere.hueShift=Cesium.Math.lerp(0,-.12,nightFactor);viewer.scene.skyAtmosphere.saturationShift=Cesium.Math.lerp(0,.18,nightFactor);viewer.scene.skyAtmosphere.brightnessShift=Cesium.Math.lerp(0,-.35,nightFactor);if(googleTileset?.customShader){try{googleTileset.customShader.setUniform('u_night',nightFactor);}catch{}}const cameraPosition=viewer.camera.positionWC;if(cameraPosition){const cameraCartographic=Cesium.Cartographic.fromCartesian(cameraPosition);if(cameraCartographic&&Number.isFinite(cameraCartographic.height))setHeight(Math.round(cameraCartographic.height));}raf=requestAnimationFrame(tick)};
  tick();
  const preset=PRESETS[1];viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(preset.lon,preset.lat,preset.height),orientation:{heading:0,pitch:Cesium.Math.toRadians(-58),roll:0},duration:0});
  const addSimulation=()=>{
   // Explicitly simulated traffic follows the Chennai arterial corridors already defined above.
   // Each entity is animated on the Cesium globe; no external traffic feed is implied.
   const trafficRoutes=CHENNAI_ROADS.filter(route=>Array.isArray(route)&&route.length>=2);
   let carCount=0,busCount=0,autoCount=0;
   for(let i=0;i<30;i++){
    const route=trafficRoutes[i%trafficRoutes.length];
    const kind=i%9===0?'bus':i%4===0?'vehicle':'vehicle';
    const speed=kind==='bus'?24:kind==='vehicle'?32+((i*7)%34):28;
    const entity=movingEntity(viewer,{kind,name:kind==='bus'?'Chennai MTC bus '+(busCount+1):'Chennai road vehicle '+(carCount+1),route,height:4,speed,color:kind==='bus'?COLORS.bus:COLORS.car,phase:i*.071,icon:kind==='bus'?'▰':'●',source:'SIMULATED'});
    entitiesRef.current.push(entity);
    visualPartsRef.current.push(...addVehicleVisual(viewer,entity,kind));
    if(kind==='bus')busCount++;else carCount++;
   }
   // Auto-rickshaws are distinct from cars and buses.
   for(let i=0;i<5;i++){
    const route=trafficRoutes[(i+1)%trafficRoutes.length];
    const entity=movingEntity(viewer,{kind:'vehicle',name:'Simulated Chennai auto-rickshaw '+(i+1),route,height:3,speed:22+i*3,color:'#e5c94f',phase:.19+i*.23,icon:'🛺',source:'SIMULATED'});
    entitiesRef.current.push(entity);
    visualPartsRef.current.push(...addVehicleVisual(viewer,entity,'vehicle'));
    autoCount++;
   }
   // Aircraft circle Chennai and follow approach/departure corridors. These are visual simulations.
   const flightRoutes=[
    [[80.1693,12.9941],[80.205,13.025],[80.2707,13.0827],[80.34,13.16]],
    [[80.34,13.16],[80.29,13.10],[80.22,13.04],[80.1693,12.9941]],
    [[80.1693,12.9941],[80.12,13.04],[80.08,13.11],[80.02,13.18]],
    [[80.02,13.18],[80.09,13.11],[80.14,13.04],[80.1693,12.9941]]
   ];
   for(let i=0;i<6;i++){
    const route=flightRoutes[i%flightRoutes.length];
    const entity=movingEntity(viewer,{kind:'plane',name:'Simulated aircraft MAA-'+String(i+1).padStart(2,'0'),route,height:7200+(i%3)*900,speed:650,color:COLORS.plane,phase:i*.137,icon:'✈',source:'SIMULATED'});
    entitiesRef.current.push(entity);
    visualPartsRef.current.push(...addVehicleVisual(viewer,entity,'plane'));
   }
   // Cargo vessels move on offshore lanes outside Chennai Port, not over land.
   const vesselRoutes=[
    [[80.30,13.105],[80.34,13.06],[80.39,13.00],[80.45,12.93]],
    [[80.45,12.93],[80.39,13.00],[80.34,13.06],[80.30,13.105]],
    [[80.30,13.105],[80.36,13.17],[80.43,13.23],[80.51,13.29]],
    [[80.51,13.29],[80.43,13.23],[80.36,13.17],[80.30,13.105]]
   ];
   for(let i=0;i<8;i++){
    const entity=movingEntity(viewer,{kind:'ship',name:'Simulated Chennai Port vessel '+(i+1),route:vesselRoutes[i%vesselRoutes.length],height:0,speed:18,color:COLORS.ship,phase:i*.113,icon:'🚢',source:'SIMULATED'});
    entitiesRef.current.push(entity);
    visualPartsRef.current.push(...addVehicleVisual(viewer,entity,'ship'));
   }
   // Pedestrians move along short Marina Beach / city-centre paths. Kept subtle at city scale.
   const footRoutes=[
    [[80.2760,13.0500],[80.2768,13.0512],[80.2776,13.0524]],
    [[80.2776,13.0524],[80.2768,13.0512],[80.2760,13.0500]],
    [[80.2700,13.0600],[80.2708,13.0610],[80.2716,13.0620]],
    [[80.2716,13.0620],[80.2708,13.0610],[80.2700,13.0600]],
    [[80.2820,13.0640],[80.2828,13.0650],[80.2836,13.0660]]
   ];
   for(let i=0;i<18;i++){
    const route=footRoutes[i%footRoutes.length];
    const entity=movingEntity(viewer,{kind:'pedestrian',name:'Simulated pedestrian '+(i+1),route,height:1,speed:4,color:'#b7f2d6',phase:i*.071,icon:'🚶',source:'SIMULATED'});
    entity.point.pixelSize=7;
    entity.label.text='🚶';
    entity.label.distanceDisplayCondition=new Cesium.DistanceDisplayCondition(0,4500);
    entity.label.scaleByDistance=new Cesium.NearFarScalar(100,1,4500,.15);
    entity.point.disableDepthTestDistance=2500;
    entitiesRef.current.push(entity);
   }
   const planeCount=6,shipCount=8,peopleCount=18;
   setCounts({planes:planeCount,ships:shipCount,ground:carCount+busCount+autoCount+peopleCount});
   setFeed('SIMULATED WORLD MOTION · cars, buses, autos, pedestrians, aircraft & ships · not live tracking');
  };
  const initialize=()=>{
   Cesium.Ion.defaultAccessToken=token||Cesium.Ion.defaultAccessToken;
   // Start the moving world immediately; remote terrain/building services must never block the map UI.
   addSimulation();
   cloudEntitiesRef.current=addCloudPasses(viewer);
   setStatus('Chennai 3D world starting · loading satellite imagery and city tiles');
   setWorldReady(true);
   // Stable open-data base layer. Keep the globe visible while optional 3D layers load.
   const loadFallback=()=>{
    viewer.scene.globe.show=true;
    viewer.imageryLayers.removeAll();
    const provider=new Cesium.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/',credit:'© OpenStreetMap contributors'});
    viewer.imageryLayers.addImageryProvider(provider);
    setTerrainStatus('OpenStreetMap imagery · loading global terrain and mapped buildings');
    setStatus('World globe ready · loading open 3D geographic layers');
   };
   loadFallback();
   detachCmaBuildings=attachCmaBuildingTiles(viewer,message=>{if(!disposed)setCmaStatus(message);});

   // Prefer direct Google Photorealistic 3D Tiles when a restricted key is configured.
   // Otherwise use Cesium's public Google Photorealistic 3D Tiles ion asset (2275207),
   // which is accessible through the Cesium public demo token and includes Google attribution.
   (async()=>{
    try{
     let googleTiles;
     if(googleKey){
      Cesium.GoogleMaps.defaultApiKey=googleKey;
      googleTiles=await Cesium.createGooglePhotorealistic3DTileset({apiOptions:{key:googleKey}});
     }else{
      googleTiles=await Cesium.Cesium3DTileset.fromIonAssetId(2275207,{
       maximumScreenSpaceError:8,
       show:true,
       enableCollision:true
      });
     }
     if(disposed||viewer.isDestroyed()){googleTiles.destroy?.();return;}
     googleTiles.maximumScreenSpaceError=8;
     googleTiles.dynamicScreenSpaceError=true;
     googleTiles.maximumMemoryUsage=512;
     googleTiles.show=true;
     googleTileset=viewer.scene.primitives.add(googleTiles);
     googleTilesetRef.current=googleTileset;
     viewer.scene.globe.show=false;
     if(buildingsRef.current)buildingsRef.current.show=false;
     setStatus('Google Photorealistic 3D Tiles connected · realistic Chennai city');
     setBuildingStatus('Google Photorealistic 3D Tiles connected · realistic buildings, roads and terrain');
     setTerrainStatus('Google Photorealistic 3D Tiles · © Google');
    }catch(error){
     if(!disposed){
      const message=error?.message||String(error)||'unknown error';
      setBuildingStatus('Google photorealistic tiles unavailable · '+message+' · OSM buildings remain');
      setTerrainStatus('OSM imagery / terrain active · Google photorealistic tiles unavailable');
     }
    }
   })();

   // Cesium ion's global OSM Buildings is a real, georeferenced building dataset.
   // Load it independently so a terrain or tiles failure cannot blank the globe.
   if(ionToken){
    (async()=>{
     try{
      setBuildingStatus(token?'Connecting to Cesium ion · requesting global OSM building tiles…':'Connecting with Cesium public demo token · requesting global OSM building tiles…');
      const buildings=await Cesium.createOsmBuildingsAsync();
      if(disposed||viewer.isDestroyed()){buildings.destroy?.();return;}
      buildings.maximumScreenSpaceError=3;
      buildings.dynamicScreenSpaceError=true;
      buildings.maximumMemoryUsage=512;
      buildings.show=true;
      buildingsRef.current=viewer.scene.primitives.add(buildings);
      buildingsRef.current.show=layersRef.current.buildings&&!googleTileset;
      buildingsRef.current.tileLoad.addEventListener(()=>{
       if(disposed||viewer.isDestroyed())return;
       const rendered=buildingsRef.current?.statistics?.numberOfTilesWithContentReady;
       setBuildingStatus(Number.isFinite(rendered)?'OSM building tiles streaming · '+rendered+' content tiles ready':'OSM building tiles streaming');
      });
      buildingsRef.current.tileFailed.addEventListener(error=>{
       if(!disposed)setBuildingStatus('Building tile request failed: '+(error?.message||'check ion asset access / network'));
      });
      setStatus('Global Earth + OSM 3D building tiles connected');
      setBuildingStatus(googleTileset?'OSM 3D buildings fallback ready · Google photorealistic tiles active':'OSM 3D buildings connected · zoom into Chennai to load local tiles');
      setTerrainStatus('Cesium OSM Buildings · mapped footprints and available heights · © OpenStreetMap contributors');
     }catch(error){
      if(!disposed){const message=error?.message||String(error)||'unknown error';setStatus('World globe active · 3D buildings unavailable');setBuildingStatus('3D buildings failed: '+message);setTerrainStatus('OSM buildings could not load · verify Cesium ion token, asset permission and browser network access');}
     }
    })();
    (async()=>{
     try{
      const terrain=await Cesium.createWorldTerrainAsync({requestWaterMask:true,requestVertexNormals:true});
      if(disposed||viewer.isDestroyed())return;
      viewer.terrainProvider=terrain;
      viewer.scene.globe.showWaterEffect=true;
      setTerrainStatus('Cesium World Terrain + OpenStreetMap 3D buildings · © OpenStreetMap contributors');
     }catch(error){
      if(!disposed){setTerrainStatus('OSM buildings / imagery active · terrain unavailable: '+(error?.message||'check ion token'));}
     }
    })();
   }else{
    setStatus('World globe ready · Cesium ion token missing');setBuildingStatus('No VITE_CESIUM_ION_TOKEN configured · global 3D buildings cannot load');
    setTerrainStatus('OpenStreetMap imagery only · Cesium ion token not configured');
   }
   // Transport overlays remain disabled until the geographic base is verified stable.

  };
  initialize();

  // Mappls traffic-flow samples are API data, never generated locally.
  // The response status controls the label: live, stale, estimated, or unavailable.
  const refreshTraffic=async()=>{
   if(!mapplsKey){setTrafficStatus('Mappls World key missing · traffic feed not connected');return;}
   if(mapplsKey.startsWith('msk_')){setTrafficStatus('Mappls secret key detected · move it to a server environment before enabling traffic');return;}
   try{
    const url='https://api.mappls.world/v1/live/traffic/flow?bbox=80.10,12.75,80.42,13.22&limit=500';
    const response=await fetch(url,{headers:{'X-Mappls-Key':mapplsKey},mode:'cors'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();
    if(disposed||viewer.isDestroyed())return;
    trafficEntitiesRef.current.forEach(entity=>viewer.entities.remove(entity));
    trafficEntitiesRef.current=[];
    const items=Array.isArray(data.items)?data.items:[];
    items.forEach((item,index)=>{
     const lat=item?.location?.lat,lng=item?.location?.lng;
     if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return;
     const level=String(item.level||'').toLowerCase();
     const speed=Number.isFinite(item.speedKmh)?item.speedKmh:null;
     const color=level==='stopped'||(speed!==null&&speed<8)?'#ff5964':level==='heavy'||(speed!==null&&speed<22)?'#ffad55':level==='slow'?'#f6d365':'#69d8a6';
     const entity=viewer.entities.add({
      id:'mappls-traffic-'+index,
      name:'Mappls road traffic sample '+(index+1),
      position:Cesium.Cartesian3.fromDegrees(lng,lat,12),
      point:{pixelSize:10,color:Cesium.Color.fromCssColorString(color),outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:2,disableDepthTestDistance:10000},
      properties:{kind:'traffic_sample',name:'Mappls road traffic sample '+(index+1),source:'MAPPLS '+String(data.status||'unknown').toUpperCase(),speed:speed??0,altitude:0,route:level||'road speed sample'}
     });
     entity.show=layersRef.current.traffic;
     trafficEntitiesRef.current.push(entity);
    });
    const state=String(data.status||'unknown').toLowerCase();
    const updated=data.updatedAt?new Date(data.updatedAt).toLocaleString('en-IN'):'timestamp not supplied';
    if(state==='live')setTrafficStatus('LIVE measured Mappls road speeds · '+items.length+' samples · updated '+updated);
    else if(state==='stale')setTrafficStatus('STALE measured Mappls road speeds · '+items.length+' samples · last update '+updated);
    else if(state==='estimated')setTrafficStatus('ESTIMATED typical-traffic model · '+items.length+' samples · not live');
    else setTrafficStatus('Mappls traffic '+state+(data.reason?' · '+data.reason:'')+' · '+items.length+' samples');
   }catch(error){
    if(!disposed)setTrafficStatus('Mappls traffic unavailable · '+(error?.message||'request failed')+' · no traffic markers shown');
   }
  };
  refreshTraffic();
  trafficTimer=window.setInterval(refreshTraffic,60000);

  liveTimer=window.setInterval(()=>{if(disposed)return;const cameraPosition=viewer.camera.positionWC;const cameraCartographic=cameraPosition?Cesium.Cartographic.fromCartesian(cameraPosition):undefined;const altitude=cameraCartographic?.height??22000;entitiesRef.current.forEach(e=>{const kind=e.properties?.kind?.getValue(viewer.clock.currentTime);if(kind==='vehicle'||kind==='bus'||kind==='train'||kind==='pedestrian')e.show=layersRef.current.ground&&altitude<35000;});},1500);
  clockTimer=window.setInterval(()=>{if(disposed)return;viewer.clock.shouldAnimate=clockRef.current;},500);
  return()=>{disposed=true;cancelAnimationFrame(raf);clearInterval(liveTimer);clearInterval(clockTimer);clearInterval(trafficTimer);detachCmaBuildings();handler.destroy();if(!viewer.isDestroyed())viewer.destroy();viewerRef.current=null;entitiesRef.current=[];roadsRef.current=[];visualPartsRef.current=[];trafficEntitiesRef.current=[];cloudEntitiesRef.current=[];googleTilesetRef.current=null;};
 },[token,mapplsKey,detailView]);
 const layersRef=useRef(layers),clockRef=useRef(liveClock),buildingsRef=useRef(null);
 useEffect(()=>{layersRef.current=layers;const v=viewerRef.current;if(!v)return;const altitude=Cesium.Cartographic.fromCartesian(v.camera.positionWC).height;entitiesRef.current.forEach(e=>{const k=e.properties?.kind?.getValue(v.clock.currentTime);if(k==='plane')e.show=layers.planes;else if(k==='ship')e.show=layers.ships;else if(k==='train'||k==='bus'||k==='vehicle'||k==='pedestrian')e.show=layers.ground&&altitude<35000;});roadsRef.current.forEach(e=>e.show=layers.roads);trafficEntitiesRef.current.forEach(e=>e.show=layers.traffic);cloudEntitiesRef.current.forEach(e=>e.show=layers.clouds);const google=googleTilesetRef.current;if(google){google.show=layers.buildings;if(layers.buildings){v.scene.globe.show=false;if(buildingsRef.current)buildingsRef.current.show=false;}else{v.scene.globe.show=true;if(buildingsRef.current)buildingsRef.current.show=true;}}else if(buildingsRef.current)buildingsRef.current.show=layers.buildings;visualPartsRef.current.forEach(part=>{part.show=layers.ground&&altitude<35000;});v.scene.globe.showWaterEffect=layers.oceans;},[layers]);
 useEffect(()=>{clockRef.current=liveClock;const v=viewerRef.current;if(v)v.clock.shouldAnimate=liveClock;},[liveClock]);
 useEffect(()=>{const v=viewerRef.current;if(!v)return;const now=new Date();const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate(),0,0)-330*60000+timeValue*3600000);v.clock.currentTime=Cesium.JulianDate.fromDate(d);v.clock.shouldAnimate=false;v.scene.globe.enableLighting=true;v.scene.requestRender();},[timeValue]);
 const flyTo=p=>{const v=viewerRef.current;if(!v)return;setCameraName(p.label.toUpperCase());v.trackedEntity=undefined;setFollow(false);v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height),orientation:{heading:0,pitch:Cesium.Math.toRadians(p.height>1000000?-75:p.height<350?-5:-48),roll:0},duration:2.2,complete:()=>{if(p.id==='street'){v.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);}}});};
 const enterStreetView=()=>{const v=viewerRef.current;if(!v)return;v.trackedEntity=undefined;setFollow(false);setCameraName('CHENNAI LOW-ALTITUDE 3D');v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(80.2707,13.0827,115),orientation:{heading:Cesium.Math.toRadians(15),pitch:Cesium.Math.toRadians(-4),roll:0},duration:1.8});};
 const enterOrbitView=()=>{const v=viewerRef.current;if(!v)return;v.trackedEntity=undefined;setFollow(false);setCameraName('CHENNAI ORBIT VIEW');v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(80.2707,13.0827,2600),orientation:{heading:Cesium.Math.toRadians(35),pitch:Cesium.Math.toRadians(-38),roll:0},duration:1.8});};
 const followVehicle=()=>{const v=viewerRef.current;const entity=entitiesRef.current.find(e=>e.id===selected?.id);if(v&&entity){v.trackedEntity=entity;setFollow(true);}};
 const toggle=k=>setLayers(x=>({...x,[k]:!x[k]}));
 const [clockSyncNote,setClockSyncNote]=useState('');
 const zoomBy=factor=>{const v=viewerRef.current;if(!v)return;v.camera.zoomIn(Math.max(80,Math.min(12000000,Cesium.Cartographic.fromCartesian(v.camera.positionWC).height*(1-factor))));};
 const zoomOut=()=>{const v=viewerRef.current;if(!v)return;v.camera.zoomOut(Math.max(100,Math.min(12000000,Cesium.Cartographic.fromCartesian(v.camera.positionWC).height*.45)));};
 const resetZoom=()=>{const v=viewerRef.current;if(!v)return;const p=PRESETS.find(x=>x.label.toUpperCase()===cameraName)||PRESETS[1];v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,p.height),duration:1.1});};
 const layerRows=[['oceans','Oceans','Globe water mask and terrain effect'],['clouds','Cloud passes','Animated cloud sprites over Chennai'],['buildings','3D buildings','Global Cesium OSM building tiles'],['planes','Aircraft','Aircraft layer'],['ships','Ships','Shipping layer'],['ground','Ground + pedestrians','Simulated cars, buses, autos and people'],['traffic','Road traffic samples','Mappls measured / estimated road-speed feed'],['roads','Road geometry','OpenStreetMap road alignments']];
 if(detailView)return <ProceduralCity onBack={()=>setDetailView(false)} timeOfDay={timeValue}/>;
 return <main className="world-app">
  <header className="world-header"><div className="world-brand"><div className="world-logo"><Icon name="globe"/></div><div><b>CITYVERSE<span>CHENNAI</span></b><small>LIVE 3D · CHENNAI CITY EXPERIENCE</small></div></div><div className="world-status"><i/> {status}</div><div className="world-time"><Icon name="clock"/> {clockLabel} IST <button className="detail-enter" onClick={()=>setDetailView(true)}>ENTER LIVE CHENNAI 3D</button><button onClick={()=>setLiveClock(x=>!x)}>{liveClock?'LIVE CLOCK ON':'CLOCK PAUSED'}</button></div></header>
  <section className="world-map"><div ref={mapRef} className="world-canvas"/>
   <button className="city-mode-toggle" onClick={()=>setDetailView(true)}>ENTER LIVE CHENNAI 3D</button>
   <StageOnePanel/>
   <div className="world-presets"><div className="hud-label">CAMERA DESTINATIONS</div><div className="preset-scroll">{PRESETS.map(p=><button key={p.id} onClick={()=>flyTo(p)} className={cameraName===p.label.toUpperCase()?'active':''}><Icon name={p.id==='global'?'globe':'pin'}/>{p.label}</button>)}<button onClick={enterOrbitView}>3D ORBIT</button><button onClick={enterStreetView}>LOW-ALTITUDE 3D</button></div></div>
   <div className="world-layers"><div className="hud-label"><Icon name="layers"/> LIVE LAYERS</div>{layerRows.map(([k,n,d])=><button key={k} className="layer-row" onClick={()=>toggle(k)}><span><b>{n}</b><small>{d}</small></span><i className={layers[k]?'on':''}/></button>)}</div>
   <div className="world-telemetry"><div className="hud-label">WORLD TELEMETRY</div><div className="telemetry-grid"><div><Icon name="plane"/><b>{counts.planes}</b><small>AIRCRAFT</small></div><div><Icon name="ship"/><b>{counts.ships}</b><small>SHIPS</small></div><div><Icon name="train"/><b>{counts.ground}</b><small>GROUND</small></div></div><p>{feed}</p><p>{terrainStatus}</p><p className="building-diagnostic">{buildingStatus}</p><p className="building-diagnostic">{cmaStatus}</p><p className="building-diagnostic">{trafficStatus}</p><p>CAMERA ALTITUDE · {(height/1000).toFixed(1)} KM</p></div>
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
