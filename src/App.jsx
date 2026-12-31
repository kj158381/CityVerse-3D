import React,{useEffect,useRef,useState} from 'react';
import * as Cesium from 'cesium';
import * as THREE from 'three';
const C={lon:80.2707,lat:13.0827};
const Icon=({name,size=15})=>{
const paths={city:<><path d="M3 21V8l6-4v17"/><path d="M9 21V11l6-3v13"/><path d="M15 21V5l6 3v13"/><path d="M6 11h.01M6 14h.01M12 13h.01M12 16h.01M18 11h.01M18 14h.01"/></>,pin:<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,plus:<path d="M12 5v14M5 12h14"/>,minus:<path d="M5 12h14"/>,rotate:<><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></>,sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></>,orbit:<><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-28 12 12)"/></>,spark:<><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></>};
return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};
const places=[
{name:'Marina Beach',lon:80.2824,lat:13.05,type:'Coastline'},
{name:'Chennai Central',lon:80.275,lat:13.0827,type:'Railway station'},
{name:'Chennai Egmore',lon:80.2609,lat:13.0732,type:'Railway station'},
{name:'Kapaleeshwarar Temple',lon:80.269,lat:13.0338,type:'Temple'},
{name:'Fort St. George',lon:80.2885,lat:13.0797,type:'Heritage'},
{name:'Government Museum',lon:80.257,lat:13.0694,type:'Museum'},
{name:'Valluvar Kottam',lon:80.2432,lat:13.0527,type:'Monument'},
{name:'San Thome Basilica',lon:80.2788,lat:13.0333,type:'Church'},
{name:'Guindy National Park',lon:80.2265,lat:13.0067,type:'National park'},
{name:'T. Nagar',lon:80.2337,lat:13.0418,type:'District'},
{name:'Chennai Airport',lon:80.1693,lat:12.9941,type:'Airport'},
{name:'Adyar',lon:80.257,lat:13.0063,type:'District'},
{name:'Anna Nagar',lon:80.2101,lat:13.0878,type:'District'},
{name:'OMR · Sholinganallur',lon:80.227,lat:12.901,type:'Technology corridor'},
{name:'Elliot’s Beach',lon:80.2706,lat:12.9995,type:'Beach'},
{name:'Besant Nagar',lon:80.2668,lat:13.0003,type:'District'},
{name:'IIT Madras',lon:80.2336,lat:12.9916,type:'University'},
{name:'Anna University',lon:80.235,lat:13.0113,type:'University'},
{name:'TIDEL Park',lon:80.248,lat:12.9899,type:'Technology park'},
{name:'Phoenix Marketcity',lon:80.2178,lat:12.9915,type:'Shopping mall'},
{name:'Ripon Building',lon:80.2757,lat:13.0819,type:'Heritage'},
{name:'High Court of Madras',lon:80.286,lat:13.0872,type:'Public institution'},
{name:'MGR Memorial',lon:80.2837,lat:13.0648,type:'Memorial'},
{name:'Vadapalani Murugan Temple',lon:80.212,lat:13.0525,type:'Temple'},
{name:'Parthasarathy Temple',lon:80.2756,lat:13.0569,type:'Heritage temple'},
{name:'Thousand Lights Mosque',lon:80.2509,lat:13.0567,type:'Mosque'},
{name:'Semmozhi Poonga',lon:80.248,lat:13.056,type:'Botanical garden'},
{name:'Birla Planetarium',lon:80.244,lat:13.0068,type:'Science centre'},
{name:'Chennai Trade Centre',lon:80.2005,lat:13.0102,type:'Exhibition venue'},
{name:'Koyambedu Market',lon:80.1985,lat:13.0694,type:'Wholesale market'},
{name:'Vandalur Zoo',lon:80.081,lat:12.879,type:'Zoological park'},
{name:'DakshinaChitra',lon:80.244,lat:12.823,type:'Cultural museum'},
{name:'Cholamandal Artists’ Village',lon:80.251,lat:12.878,type:'Art village'},
{name:'Express Avenue',lon:80.264,lat:13.058,type:'Shopping mall'},
{name:'Spencer Plaza',lon:80.263,lat:13.061,type:'Shopping mall'},
{name:'Government Estate',lon:80.273,lat:13.064,type:'Metro and civic district'}];
const placeInfo={
'Marina Beach':'Chennai’s iconic Bay of Bengal waterfront. Explore the long promenade, lighthouse views and sunrise coastline.',
'Chennai Central':'Historic red-brick railway landmark and one of the city’s best-known transport hubs.',
'Chennai Egmore':'Heritage railway station serving central Chennai.',
'Kapaleeshwarar Temple':'Historic Dravidian-style temple in Mylapore, known for its colourful gopuram and temple tank.',
'Fort St. George':'17th-century fort complex and an important landmark in Chennai’s colonial history.',
'Government Museum':'Major museum complex in Egmore with archaeology, art and natural-history collections.',
'Valluvar Kottam':'Monument dedicated to Tamil poet and philosopher Thiruvalluvar.',
'San Thome Basilica':'Gothic-style basilica and pilgrimage landmark near the Marina coast.',
'Guindy National Park':'Protected green space and urban wildlife habitat in the heart of Chennai.',
'T. Nagar':'Busy shopping district known for textiles, jewellery and retail streets.',
'Chennai Airport':'Chennai International Airport, the city’s principal air gateway.',
'Adyar':'Riverside neighbourhood known for green spaces, institutions and the Theosophical Society area.',
'Anna Nagar':'Planned residential and commercial neighbourhood with parks and shopping streets.',
'OMR · Sholinganallur':'Part of Chennai’s IT corridor, with technology campuses and expanding residential districts.',
'Elliot’s Beach':'Popular Besant Nagar beach promenade and evening gathering place.',
'Besant Nagar':'Coastal neighbourhood with cafés, restaurants and access to Elliot’s Beach.',
'IIT Madras':'Leading technical university campus set within a large green reserve.',
'Anna University':'Major public university campus near Guindy.',
'TIDEL Park':'Prominent IT park on the Rajiv Gandhi Salai technology corridor.',
'Phoenix Marketcity':'Large shopping and entertainment destination in Velachery.',
'Ripon Building':'Distinctive white Indo-Saracenic heritage building near Chennai Central.',
'High Court of Madras':'Historic High Court complex noted for its Indo-Saracenic architecture.',
'MGR Memorial':'Waterfront memorial on the Marina promenade.',
'Vadapalani Murugan Temple':'Well-known Murugan temple and religious landmark in Vadapalani.',
'Parthasarathy Temple':'Ancient Vaishnavite temple in Triplicane, dedicated to Lord Krishna.',
'Thousand Lights Mosque':'Prominent mosque and landmark in the Thousand Lights neighbourhood.',
'Semmozhi Poonga':'Landscaped botanical garden in central Chennai.',
'Birla Planetarium':'Science centre and planetarium at the Periyar Science and Technology Centre.',
'Chennai Trade Centre':'Major convention and exhibition venue in Nandambakkam.',
'Koyambedu Market':'Large wholesale market complex and transport hub.',
'Vandalur Zoo':'Arignar Anna Zoological Park, a major zoological park on the outskirts of Chennai.',
'DakshinaChitra':'Living-history museum showcasing art, architecture and culture of South India.',
'Cholamandal Artists’ Village':'Artist community and gallery space on the East Coast Road.',
'Express Avenue':'Large central Chennai shopping and entertainment destination.',
'Spencer Plaza':'Historic shopping complex on Anna Salai.',
'Government Estate':'Central Chennai civic district and metro interchange area.',
};
const glyph=c=>c===0?'☀':[1,2].includes(c)?'🌤':c===3?'☁':c>=51&&c<=67?'🌧':c>=80?'⛈':'🌥';
export default function App(){
const map=useRef(null),viewer=useRef(null),rain=useRef(null),buildingEntities=useRef([]),mapplsView=useRef(null),mapplsClient=useRef(null);
const [weather,setWeather]=useState(null),[feed,setFeed]=useState('Connecting to weather provider…');
const [now,setNow]=useState(new Date()),[selected,setSelected]=useState(null);
const [layers,setLayers]=useState({places:true,traffic:true,weather:true,buildings:true,trees:true,roads:true,labels:true}),[photo,setPhoto]=useState(false),[ready,setReady]=useState(false),[buildingCount,setBuildingCount]=useState(0),[buildingStatus,setBuildingStatus]=useState('Loading 3D city data…'),[search,setSearch]=useState(''),[category,setCategory]=useState('All'),[mapplsActive,setMapplsActive]=useState(false),[worldStatus,setWorldStatus]=useState('Connecting to 3D city data…'),[lighting,setLighting]=useState('day'),[quality,setQuality]=useState('high'),[controlMode,setControlMode]=useState('orbit');
useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[]);
useEffect(()=>{let dead=false;const load=async()=>{try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=13.0827&longitude=80.2707&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FKolkata');if(!r.ok)throw Error();const j=await r.json();if(!dead){setWeather(j.current);setFeed('Open-Meteo · current conditions')}}catch{if(!dead)setFeed('Weather feed temporarily unavailable')}};load();const t=setInterval(load,600000);return()=>{dead=true;clearInterval(t)}},[]);
useEffect(()=>{
const apiKey=import.meta.env.VITE_MAPPLS_WORLD_KEY;
if(!apiKey||!map.current)return;
let dead=false,view=null,startupTimer=null;
const init=async()=>{
try{
const [{ImmersiveView,isSupported},{MapplsClient}]=await Promise.all([
import('@mapplsworld/immersive'),
import('@mapplsworld/sdk')
]);
if(dead)return;
let fallbackStarted=false;
const startCesiumFallback=async()=>{
if(dead||fallbackStarted||!map.current)return;
fallbackStarted=true;
try{view?.destroy();}catch{}
view=null;mapplsView.current=null;mapplsClient.current=null;
map.current.innerHTML='';
const ionToken=import.meta.env.VITE_CESIUM_ION_TOKEN;
if(ionToken)Cesium.Ion.defaultAccessToken=ionToken;
const fallback=new Cesium.Viewer(map.current,{animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,shouldAnimate:true,baseLayer:false});
viewer.current=fallback;
fallback.imageryLayers.addImageryProvider(new Cesium.UrlTemplateImageryProvider({url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',credit:'© OpenStreetMap contributors',maximumLevel:19}));
fallback.scene.globe.enableLighting=true;fallback.scene.skyAtmosphere.show=true;
fallback.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(C.lon,C.lat,10500),orientation:{heading:0,pitch:Cesium.Math.toRadians(-48),roll:0},duration:1.6});
setMapplsActive(false);setPhoto(true);setWorldStatus('3D fallback is rendering · loading building tiles in the background…');setReady(true);
places.forEach((p,index)=>fallback.entities.add({position:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,35),point:{pixelSize:13,color:Cesium.Color.fromCssColorString('#f2c66d'),outlineColor:Cesium.Color.fromCssColorString('#102331'),outlineWidth:3},label:{text:p.name,font:'bold 12px sans-serif',fillColor:Cesium.Color.WHITE,outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:4,style:Cesium.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new Cesium.Cartesian2(0,-20),scaleByDistance:new Cesium.NearFarScalar(1200,1,30000,.35),distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,35000)},properties:{placeName:p.name,type:p.type}}));
const handler=new Cesium.ScreenSpaceEventHandler(fallback.scene.canvas);
handler.setInputAction(movement=>{const hit=fallback.scene.pick(movement.position);const name=hit?.id?.properties?.placeName?.getValue?.();const p=places.find(item=>item.name===name);if(p){setSelected({...p,summary:placeInfo[p.name]||''});fallback.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,4200),duration:1.2});}},Cesium.ScreenSpaceEventType.LEFT_CLICK);
const googleKey=import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if(googleKey){
try{
setBuildingStatus('Loading Google Photorealistic 3D Tiles for Chennai…');
const photorealistic=await Cesium.Cesium3DTileset.fromUrl('https://tile.googleapis.com/v1/3dtiles/root.json?key='+encodeURIComponent(googleKey),{showCreditsOnScreen:true});
if(dead||fallback.isDestroyed())return;
fallback.scene.primitives.add(photorealistic);
setBuildingCount('PHOTO 3D');
setBuildingStatus('Google Photorealistic 3D Tiles active · real-world 3D mesh coverage depends on Google availability for each area.');
}catch(error){
setBuildingStatus('Google 3D Tiles could not load. Check the Maps Tiles API key, billing and website restrictions.');
if(ionToken){try{const buildings=await Cesium.createOsmBuildingsAsync();if(dead||fallback.isDestroyed())return;fallback.scene.primitives.add(buildings);setBuildingCount('GLOBAL 3D');setBuildingStatus('Google 3D unavailable; using Cesium OSM 3D buildings instead.');}catch{}}
}
}else if(ionToken){
try{const buildings=await Cesium.createOsmBuildingsAsync();if(dead||fallback.isDestroyed())return;fallback.scene.primitives.add(buildings);setBuildingCount('GLOBAL 3D');setBuildingStatus('Cesium OSM Buildings · mapped 3D building tiles loaded; coverage and building detail vary by area.');}
catch{setBuildingStatus('3D fallback active; building tiles could not load. Check the Cesium ion token.');}
}else setBuildingStatus('3D fallback active with mapped place markers. Add Google Photorealistic 3D Tiles or a Cesium ion token for building geometry.');
setMapplsActive(false);setPhoto(true);setWorldStatus('3D fallback active · Cesium building tiles');
};
if(!isSupported()){
setWorldStatus('Mappls 3D is not supported on this device; loading the Cesium 3D fallback.');
await startCesiumFallback();
return;
}
const client=new MapplsClient({apiKey,baseUrl:'https://api.mappls.world'});
mapplsClient.current=client;
view=new ImmersiveView('cityverse-world',{
apiKey,
baseUrl:'https://api.mappls.world',
camera:{lookAt:{lng:C.lon,lat:C.lat},distanceM:8500,heading:0,pitch:-48},
controls:'orbit',
lighting:'real',
time:'local-time',
quality:'auto',
weather:'clear',
language:'en',
labels:true,
collision:true,
credit:{position:'bottom-right',inset:{y:68}}
});
mapplsView.current=view;
view.setQuality('high');
view.setLayerVisible('buildings',true);
view.setLayerVisible('roads',true);
view.setLayerVisible('water',true);
places.forEach((p,index)=>view.addMarker({id:'city-place-'+index,position:[p.lon,p.lat],label:p.name,glyph:String((index%9)+1),color:'#f3c86b',kind:'pin'}));
view.setControlMode('orbit');
view.setLighting('day');
view.on('mode',({mode})=>{if(!dead&&['orbit','walk','fly'].includes(mode))setControlMode(mode);});
view.on('load',()=>{
if(dead)return;
if(startupTimer){clearTimeout(startupTimer);startupTimer=null;}
setMapplsActive(true);
setPhoto(true);
try{view.setQuality('high');view.setLayerVisible('buildings',true);view.setLayerVisible('trees',true);view.setLayerVisible('roads',true);view.setLayerVisible('water',true);view.setLayerVisible('labels',true);view.setLayerVisible('markers',true);}catch{}
setReady(true);
setWorldStatus('Mappls World 3D scene connected');
setBuildingStatus('Mappls World · streaming 3D city scene · building detail varies by neighbourhood coverage.');
setBuildingCount('3D SCENE');
});
let fallbackTimer=null;
view.on('status',status=>{
if(dead)return;
const detail=status.sceneDetail||'loading detail';
setBuildingStatus('3D buildings: '+detail+' · terrain: '+status.terrain+' · imagery: '+status.imagery);
if(status.scene==='unavailable'||status.sceneDetail==='none'){
setWorldStatus('No Mappls 3D scene tiles for this area. Switching to mapped 3D building tiles…');
if(!fallbackTimer)fallbackTimer=setTimeout(()=>startCesiumFallback(),1800);
}
if(status.scene==='live')setPhoto(true);
});
view.on('error',event=>{
if(!dead){setWorldStatus('Mappls World error: '+(event?.message||'Loading the 3D fallback…'));if(!fallbackTimer)fallbackTimer=setTimeout(()=>startCesiumFallback(),1200);}
});
startupTimer=setTimeout(()=>{
if(!dead&&!ready){
setWorldStatus('Mappls 3D did not finish starting. Switching to the Cesium fallback…');
startCesiumFallback();
}
},15000);
view.on('click',async({pick})=>{
if(!pick){setSelected(null);return;}
const pickedName=pick.name||'';
const markerPlace=places.find((p,index)=>pick.id==='city-place-'+index);
const known=markerPlace||places.find(p=>p.name===pickedName);
if(known){fly(known);return;}
const initial={name:pickedName||('Selected '+pick.kind),type:pick.kind||'Mapped feature',height:'',summary:'Explore this feature in the 3D Chennai scene.'};
setSelected(initial);
if(!pick.mid)return;
try{
const feature=await client.http.get('/features/'+pick.mid,{near:pick.coordinate?.lat+','+pick.coordinate?.lng});
const properties=feature?.properties||{};
setSelected(prev=>({...prev,name:properties.name||properties['addr:housename']||pickedName||'Mapped feature',type:properties.amenity||properties.building||pick.kind||'Mapped feature',height:properties.height?String(properties.height)+' m':''}));
}catch{}
});
setWorldStatus('Connecting to Mappls World 3D Chennai…');
}catch(error){
if(!dead){
setWorldStatus('Mappls 3D could not initialise: '+(error?.message||'Starting the Cesium building fallback…'));
await startCesiumFallback();
}
}
};
init();
return()=>{
dead=true;
if(startupTimer)clearTimeout(startupTimer);
view?.destroy();
mapplsView.current=null;
mapplsClient.current=null;
};
},[]);
useEffect(()=>{
if(!weather||!mapplsView.current)return;
const code=weather.weather_code;
const condition=code>=95?'storm':code>=80||code>=51?'rain':[45,48].includes(code)?'fog':code===3?'overcast':[1,2].includes(code)?'fair':'clear';
try{mapplsView.current.setWeather(condition);}catch{}
},[weather]);
useEffect(()=>{
if(!mapplsView.current)return;
try{
mapplsView.current.setLayerVisible('markers',layers.places);
mapplsView.current.setLayerVisible('traffic',layers.traffic);
mapplsView.current.setLayerVisible('labels',layers.labels&&layers.places);
mapplsView.current.setLayerVisible('buildings',layers.buildings);
mapplsView.current.setLayerVisible('trees',layers.trees);
mapplsView.current.setLayerVisible('roads',layers.roads);
}catch{}
},[layers,mapplsActive]);
useEffect(()=>{
if(import.meta.env.VITE_MAPPLS_WORLD_KEY)return;
if(!map.current||viewer.current)return;
const v=new Cesium.Viewer(map.current,{animation:false,timeline:false,geocoder:false,homeButton:false,sceneModePicker:false,baseLayerPicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,shouldAnimate:true,requestRenderMode:false,baseLayer:false});
viewer.current=v;
const osmProvider=new Cesium.UrlTemplateImageryProvider({url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',credit:'© OpenStreetMap contributors',maximumLevel:19});
v.imageryLayers.addImageryProvider(osmProvider);
v.scene.globe.show=true;v.scene.globe.baseColor=Cesium.Color.fromCssColorString('#dce5e8');v.scene.globe.enableLighting=true;v.scene.skyAtmosphere.show=true;v.scene.fog.enabled=true;
v.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(C.lon,C.lat,26000),orientation:{heading:0,pitch:Cesium.Math.toRadians(-48),roll:0},duration:2});
const ionToken=import.meta.env.VITE_CESIUM_ION_TOKEN;
if(ionToken){
  Cesium.Ion.defaultAccessToken=ionToken;
  Cesium.createOsmBuildingsAsync().then(osmBuildings=>{
    if(v.isDestroyed())return;
    v.scene.primitives.add(osmBuildings);
    setBuildingCount('GLOBAL');
    setBuildingStatus('Cesium OSM Buildings · global 3D building tiles loaded; per-building detail varies by OpenStreetMap coverage.');
  }).catch(()=>{
    setBuildingStatus('Cesium ion building tiles could not load. Check the VITE_CESIUM_ION_TOKEN setting.');
  });
}
let buildingTimer=null,buildingAbort=null,lastBuildingBox='';
const loadMappedBuildings=async()=>{
if(ionToken)return;
const rect=v.camera.computeViewRectangle(v.scene.globe.ellipsoid);if(!rect)return;
const cameraHeight=Cesium.Cartographic.fromCartesian(v.camera.positionWC).height;
const west=Cesium.Math.toDegrees(rect.west),south=Cesium.Math.toDegrees(rect.south),east=Cesium.Math.toDegrees(rect.east),north=Cesium.Math.toDegrees(rect.north);
const area=(east-west)*(north-south);
if(cameraHeight>9500||area>0.012){setBuildingStatus('Zoom closer to a neighbourhood for mapped 3D building footprints.');return;}
const box=[west,south,east,north].map(x=>x.toFixed(3)).join(',');
if(box===lastBuildingBox)return;lastBuildingBox=box;
if(buildingAbort)buildingAbort.abort();buildingAbort=new AbortController();
setBuildingStatus('Loading OpenStreetMap building footprints…');
const query='[out:json][timeout:20];way["building"]('+south+','+west+','+north+','+east+');out body geom;';
const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];let data=null;
for(const endpoint of endpoints){try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'data='+encodeURIComponent(query),signal:buildingAbort.signal});if(!response.ok)throw Error('Overpass '+response.status);data=await response.json();break;}catch(err){if(err.name==='AbortError')return;}}
if(!data){setBuildingStatus('Building data service is busy. Try again in a moment.');return;}
if(v.isDestroyed())return;
buildingEntities.current.forEach(entity=>v.entities.remove(entity));buildingEntities.current=[];
const features=(data.elements||[]).filter(item=>item.type==='way'&&item.geometry?.length>=4).slice(0,900);
for(const feature of features){
const coords=[];for(const point of feature.geometry)coords.push(point.lon,point.lat);
const tags=feature.tags||{},rawHeight=parseFloat(tags.height),levels=parseFloat(tags['building:levels']);
const height=Math.min(180,Math.max(4,Number.isFinite(rawHeight)?rawHeight:(Number.isFinite(levels)?levels*3:9)));
const entity=v.entities.add({polygon:{hierarchy:Cesium.Cartesian3.fromDegreesArray(coords),height:0,extrudedHeight:height,material:Cesium.Color.fromCssColorString('#89bac6').withAlpha(.52),outline:true,outlineColor:Cesium.Color.fromCssColorString('#d9f4f0').withAlpha(.45)},properties:{osmBuildingId:feature.id,building:true,heightSource:tags.height?'OSM height':tags['building:levels']?'OSM levels':'estimated 9m'}});
buildingEntities.current.push(entity);
}
setBuildingCount(features.length);
setBuildingStatus(features.length?'OpenStreetMap · '+features.length+' mapped footprints; heights may be estimated':'No mapped building footprints in this view.');
};
const scheduleBuildings=()=>{clearTimeout(buildingTimer);buildingTimer=setTimeout(loadMappedBuildings,1400);};
if(!ionToken){v.camera.moveEnd.addEventListener(scheduleBuildings);buildingTimer=setTimeout(loadMappedBuildings,3200);}
places.forEach(p=>v.entities.add({position:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,40),point:{pixelSize:13,color:Cesium.Color.fromCssColorString('#f2c66d'),outlineColor:Cesium.Color.fromCssColorString('#102331'),outlineWidth:3},label:{text:p.name,font:'bold 13px sans-serif',fillColor:Cesium.Color.WHITE,outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:4,style:Cesium.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new Cesium.Cartesian2(0,-21),scaleByDistance:new Cesium.NearFarScalar(1200,1.15,38000,.45),distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,42000)},properties:{placeName:p.name,type:p.type}}));
const clickHandler=new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
clickHandler.setInputAction(movement=>{
  const hit=v.scene.pick(movement.position);
  const name=hit?.id?.properties?.placeName?.getValue?.();
  if(name){const place=places.find(p=>p.name===name);if(place){setSelected(place);return;}}
  if(hit&&typeof hit.getProperty==='function'){
    const get=key=>{try{return hit.getProperty(key)}catch{return undefined}};
    const buildingName=get('name')||get('addr:housename')||get('building')||'Mapped building';
    const street=get('addr:street'),number=get('addr:housenumber'),height=get('height')||get('cesium#estimatedHeight');
    const address=[number,street].filter(Boolean).join(' ');
    setSelected({name:buildingName,type:address||'OpenStreetMap building record',height:height?String(height)+' m':''});
  }
},Cesium.ScreenSpaceEventType.LEFT_CLICK);
const key=import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
if(key){Cesium.Cesium3DTileset.fromUrl('https://tile.googleapis.com/v1/3dtiles/root.json?key='+encodeURIComponent(key),{showCreditsOnScreen:true}).then(t=>{if(!v.isDestroyed()){v.scene.primitives.add(t);setPhoto(true)}}).catch(()=>setPhoto(false))}
const routes=[[[80.2707,13.0827],[80.2337,13.0418],[80.21,13.02]],[[80.2707,13.0827],[80.257,13.0063],[80.227,12.901]],[[80.2707,13.0827],[80.2824,13.05],[80.3,13.02]]],dots=[];
routes.forEach((route,k)=>{const pos=route.map(x=>Cesium.Cartesian3.fromDegrees(x[0],x[1],18));v.entities.add({polyline:{positions:pos,width:4,material:new Cesium.PolylineGlowMaterialProperty({glowPower:.18,color:k===1?Cesium.Color.ORANGE:Cesium.Color.fromCssColorString('#5de3c5').withAlpha(.8)})}});for(let n=0;n<4;n++)dots.push({entity:v.entities.add({position:pos[0],point:{pixelSize:6,color:k===1?Cesium.Color.ORANGE:Cesium.Color.WHITE,outlineColor:Cesium.Color.BLACK,outlineWidth:1}}),route,phase:n/4})});
let tick=0;const traffic=setInterval(()=>{tick+=.008;dots.forEach(d=>{const t=(tick+d.phase)%1,s=t*(d.route.length-1),i=Math.min(Math.floor(s),d.route.length-2),f=s-i,a=d.route[i],b=d.route[i+1];d.entity.position=Cesium.Cartesian3.fromDegrees(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,18)})},100);
setReady(true);return()=>{clearInterval(traffic);clearTimeout(buildingTimer);buildingAbort?.abort();clickHandler.destroy();buildingEntities.current=[];if(!v.isDestroyed())v.destroy();viewer.current=null}
},[]);
useEffect(()=>{const v=viewer.current;if(!v)return;v.entities.values.forEach(e=>{if(e.properties?.placeName)e.show=layers.places;if(e.polyline)e.show=layers.traffic;if(e.point&&!e.properties?.placeName)e.show=layers.traffic})},[layers]);
useEffect(()=>{const el=rain.current;if(!el)return;const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.1,100);camera.position.z=5;let renderer;try{renderer=new THREE.WebGLRenderer({canvas:el,alpha:true,antialias:false})}catch{return}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));const count=weather&&weather.precipitation>0?500:0,pos=new Float32Array(Math.max(count,1)*3);for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*12;pos[i*3+1]=Math.random()*8-4}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const points=new THREE.Points(geo,new THREE.PointsMaterial({color:0xa9d9ff,size:.025,transparent:true,opacity:.7}));scene.add(points);const resize=()=>{renderer.setSize(el.clientWidth,el.clientHeight,false);camera.aspect=el.clientWidth/Math.max(el.clientHeight,1);camera.updateProjectionMatrix()};resize();addEventListener('resize',resize);let raf;const draw=()=>{for(let i=0;i<count;i++){pos[i*3+1]-=.075;if(pos[i*3+1]<-4)pos[i*3+1]=4}geo.attributes.position.needsUpdate=true;renderer.render(scene,camera);raf=requestAnimationFrame(draw)};if(count)draw();else renderer.render(scene,camera);return()=>{cancelAnimationFrame(raf);removeEventListener('resize',resize);geo.dispose();points.material.dispose();renderer.dispose()}},[weather]);
const loadPlaceDetails=async p=>{
const client=mapplsClient.current;
if(!client)return;
setSelected(prev=>prev?.name===p.name?{...prev,reviewsLoading:true}:prev);
try{
const result=await client.search.text({q:p.name,near:{lat:p.lat,lng:p.lon},limit:5});
const items=result?.items||[];
const exact=items.find(item=>(item.name||'').trim().toLowerCase()==p.name.trim().toLowerCase());
const match=exact||items[0];
if(!match?.id)throw new Error('No place record returned');
const [detail,reviews]=await Promise.all([client.places.get(match.id),client.places.reviews(match.id,{limit:4})]);
setSelected(prev=>prev?.name===p.name?{...prev,mapplsId:match.id,address:detail?.address?.formatted||'',summary:detail?.summary||placeInfo[p.name]||'Explore this Chennai landmark.',rating:reviews?.rating||detail?.rating||match.rating||null,reviews:reviews?.items||[],reviewsLoading:false}:prev);
}catch{
setSelected(prev=>prev?.name===p.name?{...prev,summary:placeInfo[p.name]||'Explore this Chennai landmark.',reviews:[],reviewsLoading:false,reviewsUnavailable:true}:prev);
}
};
const fly=p=>{
setSelected({...p,summary:placeInfo[p.name]||'Explore this Chennai landmark.',reviewsLoading:!!mapplsClient.current});
if(mapplsClient.current)loadPlaceDetails(p);
if(mapplsView.current){
mapplsView.current.flyTo({lookAt:{lng:p.lon,lat:p.lat},distanceM:3600,heading:0,pitch:-42},{durationMs:1700});
return;
}
viewer.current?.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(p.lon,p.lat,4500),duration:1.7});
};
const zoomMap=direction=>{const world=mapplsView.current;if(world){try{const camera=world.getCamera();const look=world.getLookAt();const target=look?.lookAt||{lng:camera.position?.lng??C.lon,lat:camera.position?.lat??C.lat,altitudeM:0};const current=Number(look?.distanceM)||Math.max(250,Number(camera.position?.altitudeM)||8500);const distance=Math.max(120,Math.min(180000,current*(direction>0?0.62:1.62)));world.setCamera({lookAt:{lng:target.lng,lat:target.lat,altitudeM:target.altitudeM||0},distanceM:distance,heading:Number.isFinite(look?.heading)?look.heading:(camera.heading||0),pitch:Number.isFinite(look?.pitch)?look.pitch:(camera.pitch||-48)},{animate:true,durationMs:550,easing:'ease-out'});return;}catch(error){setWorldStatus('Zoom control error: '+(error?.message||'Please drag or scroll the 3D map.'));return;}}const v=viewer.current;if(v&&!v.isDestroyed()){const camera=v.camera;const current=Cesium.Cartographic.fromCartesian(camera.positionWC).height;const distance=Math.max(80,Math.min(50000,current*.22));direction>0?camera.zoomIn(distance):camera.zoomOut(Math.max(1500,current*.28));v.scene.requestRender();}};
const time=now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
return <main className="shell"><header className="topbar"><div className="brand"><div className="mark"><Icon name="city" size={20}/></div><div><b>CITYVERSE<span>3D</span></b><small>LIVING CITY INTELLIGENCE</small></div></div><div className="location"><i/> CHENNAI · TAMIL NADU <span>/ EARTH VIEW</span></div><div className="right"><label>● {mapplsActive?'WORLD ENGINE ONLINE':'CITY ENGINE ONLINE'}</label><time>{time}</time></div></header><div className="workspace"><aside className="sidebar"><div className="eyebrow">CITY OVERVIEW</div><h1>Chennai,<br/><em>in motion.</em></h1><p className="intro">A spatial window into the city. Explore its districts, coastline and connected places in an interactive 3D environment.</p><div className="date">{now.toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})} · IST</div><hr/><div className="section">ATMOSPHERE <span>LIVE FEED</span></div><div className="weather"><div className="weather-top"><strong>{weather?glyph(weather.weather_code):'◌'} &nbsp;{weather?Math.round(weather.temperature_2m)+'°':'--°'}</strong><small>Chennai · current conditions</small></div><div className="stats"><div><small>HUMIDITY</small><b>{weather?weather.relative_humidity_2m+'%':'--'}</b></div><div><small>WIND</small><b>{weather?weather.wind_speed_10m+' km/h':'--'}</b></div><div><small>RAIN</small><b>{weather?weather.precipitation+' mm':'--'}</b></div></div><footer>{feed}</footer></div><div className="section layer-title">MAP LAYERS <span>CONTROL</span></div>{[['places','Places & landmarks','36 curated Chennai places'],['buildings','3D buildings','Show mapped building geometry'],['trees','Trees & green cover','Where 3D data is available'],['roads','Road network','Show road geometry'],['labels','Map labels','Names and local labels'],['traffic','Traffic overlay','Visual traffic layer · availability varies'],['weather','Weather effects','Live conditions from weather feed']].map(([k,n,d])=><div className="layer" key={k}><div><b>{n}</b><small>{d}</small></div><button className={layers[k]?'switch active':'switch'} onClick={()=>setLayers(x=>({...x,[k]:!x[k]}))}><i/></button></div>)}<hr/><div className="section">3D CITY DATA <span>{buildingCount} LOADED</span></div><div className="building-note">{mapplsActive?worldStatus:buildingStatus}</div><div className="section">EXPLORE CHENNAI <span>{places.length} LOCATIONS</span></div><p className="review-hint">Select a landmark to see its overview and open genuine visitor reviews, photos and directions.</p><input className="place-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Chennai locations…"/><select className="category-select" value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{[...new Set(places.map(p=>p.type))].sort().map(type=><option key={type}>{type}</option>)}</select><div className="places">{places.filter(p=>(p.name.toLowerCase().includes(search.toLowerCase())||p.type.toLowerCase().includes(search.toLowerCase()))&&(category==='All'||p.type===category)).map((p,i)=><button key={p.name} className={selected?.name===p.name?'chosen':''} onClick={()=>fly(p)}><small>{String(i+1).padStart(2,'0')}</small><span><b>{p.name}</b><em>{p.type}</em></span>↗</button>)}</div><div className="foot">REAL MAP DATA · LIVE WEATHER · PLACE DISCOVERY<br/>BUILT FOR A MORE CONNECTED WORLD<br/>v0.1.0 · CHENNAI PILOT</div></aside><section className="mapstage"><div id="cityverse-world" ref={map} className="cesiummap"/><canvas ref={rain} className="rain" style={{display:layers.weather?'block':'none'}}/><div className="maptop"><span>◉ &nbsp;3D CITY VIEW</span><span>{mapplsActive?'MAPPLS WORLD · IMMERSIVE 3D':photo?'CESIUM 3D BUILDINGS':'OPEN-DATA 3D PREVIEW'}</span></div><div className="controls"><button onClick={()=>mapplsView.current?mapplsView.current.setCamera({lookAt:{lng:C.lon,lat:C.lat},distanceM:8500,heading:0,pitch:-48},{animate:true,durationMs:1500}):viewer.current?.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(C.lon,C.lat,12000),duration:1.5})}><Icon name="pin"/> CHENNAI</button><button aria-label="Zoom in" onClick={()=>zoomMap(1)}><Icon name="plus" size={17}/></button><button aria-label="Zoom out" onClick={()=>zoomMap(-1)}><Icon name="minus" size={17}/></button><button aria-label="Rotate view" onClick={()=>{if(mapplsView.current){const c=mapplsView.current.getCamera();const t=mapplsView.current.getLookAt()||{lng:C.lon,lat:C.lat};mapplsView.current.setCamera({lookAt:{lng:t.lng,lat:t.lat},distanceM:c.position?.altitudeM||5000,heading:(c.heading||0)+35,pitch:c.pitch||-48},{animate:true,durationMs:500});}else if(viewer.current)viewer.current.camera.rotateRight(.25);}}><Icon name="rotate" size={16}/></button><button onClick={()=>{const next=lighting==='day'?'night':'day';setLighting(next);mapplsView.current?.setLighting(next);}}><Icon name="sun"/> {lighting.toUpperCase()}</button><button disabled={!mapplsActive||!mapplsView.current} title={!mapplsActive?'Walk mode is available when the Mappls World 3D engine is active':'Switch between orbit and ground-level walk'} onClick={()=>{const next=controlMode==='walk'?'orbit':'walk';try{if(!mapplsView.current)return;mapplsView.current.setControlMode(next);setControlMode(next);setWorldStatus(next==='walk'?'Walk mode active · use W/A/S/D or arrow keys to move and drag to look.':'Orbit mode active · drag to pan and scroll to zoom.');}catch(error){setWorldStatus('Could not change camera mode: '+(error?.message||'Map engine rejected the mode.'));}}}><Icon name="orbit"/> {mapplsActive?controlMode.toUpperCase():'WALK N/A'}</button><button onClick={()=>{const next=quality==='high'?'ultra':'high';setQuality(next);mapplsView.current?.setQuality(next);}}><Icon name="spark"/> {quality.toUpperCase()}</button></div>{!ready&&<div className="loading">INITIALISING CITY ENGINE</div>}{selected&&<div className="selected"><button onClick={()=>setSelected(null)}>×</button><small>CHENNAI PLACE PROFILE</small><b>{selected.name}</b><span>{selected.type} · Chennai, Tamil Nadu</span>{selected.address&&<span>{selected.address}</span>}<p>{selected.summary||placeInfo[selected.name]||'Explore this Chennai location in the interactive 3D city view.'}</p>{selected.rating&&<div className="place-rating"><strong>★ {Number(selected.rating.value||0).toFixed(1)} / 5</strong><span>{selected.rating.count||0} ratings · {selected.rating.source||'Mappls'}</span></div>}{selected.reviewsLoading&&<span>Loading visitor reviews…</span>}{selected.reviews?.length>0&&<div className="review-list">{selected.reviews.map(review=><article key={review.id}><strong>★ {review.rating}/5 · {review.user?.name||'Visitor'}</strong><p>{review.text}</p></article>)}</div>}{!selected.reviewsLoading&&!selected.reviews?.length&&<span>{selected.reviewsUnavailable?'Mappls reviews are not available for this place yet.':'No Mappls reviews have been published for this place yet.'}</span>}<a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected.name+' Chennai India')}`} target="_blank" rel="noreferrer">More reviews, photos & directions ↗</a>{selected.height&&<span>Mapped height: {selected.height}</span>}</div>}<div className="legend">● CITY PLACES &nbsp;&nbsp; ━ ROUTE DEMO</div><div className="coords">13.0827° N &nbsp; 80.2707° E &nbsp; | &nbsp; 5 KM</div><div className="disclaimer" style={{display:mapplsActive?'none':'block'}}>© OpenStreetMap contributors · Building footprints come from OpenStreetMap; untagged heights are estimated. Moving traffic is simulated, not live. {worldStatus}</div></section></div></main>
}