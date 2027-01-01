import * as Cesium from 'cesium';

const BBOX='lamin=11.5&lomin=78.8&lamax=14.5&lomax=81.8';
const FALLBACK=[
 [80.18,13.02,7200,84],[80.24,13.09,6500,-32],[80.32,13.13,8100,118],
 [80.37,12.95,5600,202],[80.12,13.16,9400,286],[80.41,13.03,7000,41]
];
function positionProperty(viewer,lat,lng,alt,heading){
 const now=Cesium.JulianDate.now(),start=Cesium.JulianDate.addSeconds(now,-1800,new Cesium.JulianDate()),p=new Cesium.SampledPositionProperty();
 p.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
 for(let i=0;i<=24;i++){
  const t=i/24,angle=Cesium.Math.toRadians(heading)+t*.22;
  const lon=lng+Math.sin(angle)*t*.16,la=lat+Math.cos(angle)*t*.09;
  p.addSample(Cesium.JulianDate.addSeconds(start,t*3600,new Cesium.JulianDate()),Cesium.Cartesian3.fromDegrees(lon,la,alt));
 }
 return p;
}
function addEntity(viewer,p,name,color,kind,source='LIVE'){
 const entity=viewer.entities.add({
  name,position:p,orientation:new Cesium.VelocityOrientationProperty(p),
  point:{pixelSize:kind==='ship'?9:7,color,outlineColor:Cesium.Color.fromCssColorString('#071522'),outlineWidth:2,disableDepthTestDistance:5000},
  label:{text:name,font:'bold 10px sans-serif',fillColor:Cesium.Color.WHITE,outlineColor:Cesium.Color.BLACK,outlineWidth:2,pixelOffset:new Cesium.Cartesian2(0,-15),scaleByDistance:new Cesium.NearFarScalar(1000,1,120000,.25)},
  properties:{kind,name,source}
 });
 return entity;
}
export async function attachLiveFlights(viewer,onStatus=()=>{}){
 let entities=[];
 const load=async()=>{
  try{
   const response=await fetch('https://opensky-network.org/api/states/all?'+BBOX,{mode:'cors'});
   if(!response.ok)throw new Error('OpenSky HTTP '+response.status);
   const data=await response.json(),states=Array.isArray(data.states)?data.states:[];
   entities.forEach(e=>viewer.entities.remove(e));entities=[];
   states.slice(0,45).forEach((s,i)=>{
    const lng=Number(s[5]),lat=Number(s[6]),alt=Number(s[7])||7200,heading=Number(s[10])||i*37;
    if(!Number.isFinite(lng)||!Number.isFinite(lat))return;
    const p=positionProperty(viewer,lat,lng,alt,heading);
    entities.push(addEntity(viewer,p,s[1]?.trim()||'OpenSky flight '+i,Cesium.Color.fromCssColorString('#7ddcff'),'flight'));
   });
   onStatus(states.length?'OpenSky live flights · '+states.length+' states':'OpenSky returned no flights');
  }catch{
   entities.forEach(e=>viewer.entities.remove(e));entities=[];
   FALLBACK.forEach((f,i)=>{
    const p=positionProperty(viewer,f[1],f[0],f[2],f[3]);
    entities.push(addEntity(viewer,p,'Simulated fallback flight '+(i+1),Cesium.Color.fromCssColorString('#7ddcff'),'flight','SIMULATED'));
   });
   onStatus('OpenSky unavailable · procedural flight fallback');
  }
 };
 await load();const timer=setInterval(load,60000);
 return ()=>{clearInterval(timer);entities.forEach(e=>viewer.entities.remove(e));};
}
export function attachShips(viewer){
 const entities=[];
 const lanes=[
  [[80.30,13.105],[80.36,13.06],[80.43,13.00],[80.51,12.93]],
  [[80.30,13.105],[80.37,13.17],[80.45,13.24],[80.53,13.30]],
  [[80.30,13.105],[80.24,13.02],[80.18,12.94],[80.10,12.85]]
 ];
 lanes.forEach((route,i)=>{
  const now=Cesium.JulianDate.now(),start=Cesium.JulianDate.addSeconds(now,-1800,new Cesium.JulianDate()),p=new Cesium.SampledPositionProperty();
  p.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
  for(let j=0;j<=route.length*12;j++){
   const t=j/(route.length*12),seg=Math.min(route.length-2,Math.floor(t*(route.length-1))),f=t*(route.length-1)-seg,a=route[seg],b=route[seg+1];
   p.addSample(Cesium.JulianDate.addSeconds(start,t*3600,new Cesium.JulianDate()),Cesium.Cartesian3.fromDegrees(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,2));
  }
  entities.push(addEntity(viewer,p,'Simulated vessel route '+(i+1),Cesium.Color.fromCssColorString('#f2bd72'),'ship','SIMULATED'));
 });
 return ()=>entities.forEach(e=>viewer.entities.remove(e));
}
