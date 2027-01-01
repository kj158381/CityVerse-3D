import * as Cesium from 'cesium';

const METRO=[
 [[80.2751,13.0827],[80.260,13.070],[80.245,13.055],[80.225,13.020],[80.2068,13.0077]],
 [[80.2751,13.0827],[80.278,13.063],[80.282,13.040],[80.285,13.020],[80.2824,13.0500]],
 [[80.2068,13.0077],[80.215,12.975],[80.227,12.930],[80.2270,12.9010]]
];
const PEDESTRIAN=[
 [[80.2760,13.0500],[80.2770,13.0512],[80.2780,13.0524]],
 [[80.2700,13.0600],[80.2710,13.0610],[80.2720,13.0620]],
 [[80.2820,13.0640],[80.2830,13.0650],[80.2840,13.0660]]
];
function sampled(viewer,route,height){
 const now=Cesium.JulianDate.now(),start=Cesium.JulianDate.addSeconds(now,-1800,new Cesium.JulianDate()),p=new Cesium.SampledPositionProperty();
 p.setInterpolationOptions({interpolationDegree:1,interpolationAlgorithm:Cesium.LinearApproximation});
 for(let j=0;j<=route.length*12;j++){
  const t=j/(route.length*12),seg=Math.min(route.length-2,Math.floor(t*(route.length-1))),f=t*(route.length-1)-seg,a=route[seg],b=route[seg+1];
  p.addSample(Cesium.JulianDate.addSeconds(start,t*3600,new Cesium.JulianDate()),Cesium.Cartesian3.fromDegrees(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,height));
 }
 return p;
}
export function attachLivingTransport(viewer){
 const entities=[];
 METRO.forEach((route,i)=>{
  const p=sampled(viewer,route,18);
  entities.push(viewer.entities.add({name:'Metro train '+(i+1),position:p,orientation:new Cesium.VelocityOrientationProperty(p),box:{dimensions:new Cesium.Cartesian3(24,3.2,3.2),material:i===0?Cesium.Color.fromCssColorString('#2f90d9'):i===1?Cesium.Color.fromCssColorString('#4ed2aa'):Cesium.Color.fromCssColorString('#d64f52'),outline:true,outlineColor:Cesium.Color.WHITE,shadows:Cesium.ShadowMode.ENABLED},properties:{kind:'metro',name:'Metro train '+(i+1),source:'SIMULATED'}}));
 });
 PEDESTRIAN.forEach((route,i)=>{
  const p=sampled(viewer,route,1);
  entities.push(viewer.entities.add({name:'Pedestrian '+(i+1),position:p,point:{pixelSize:5,color:Cesium.Color.fromCssColorString('#b7f2d6'),outlineColor:Cesium.Color.BLACK,outlineWidth:1,disableDepthTestDistance:2500},properties:{kind:'pedestrian',name:'Pedestrian '+(i+1),source:'SIMULATED'}}));
 });
 return ()=>entities.forEach(e=>viewer.entities.remove(e));
}
