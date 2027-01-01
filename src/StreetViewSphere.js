import * as Cesium from 'cesium';
const STATIC='https://maps.googleapis.com/maps/api/streetview';
const FALLBACK='https://upload.wikimedia.org/wikipedia/commons/e/e6/Chennai_Central_Station_panorama.jpg';
const url=(key,lat,lng,heading,pitch)=>`${STATIC}?size=640x640&location=${lat},${lng}&fov=90&heading=${heading}&pitch=${pitch}&key=${key}`;
function planePrimitive(viewer,image,position,heading,pitch,face){
 const hpr=new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(heading),Cesium.Math.toRadians(pitch),0);
 const base=Cesium.Transforms.headingPitchRollQuaternion(position,hpr);
 const rotation=face==='front'?Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_X,-Math.PI/2):face==='back'?Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_X,Math.PI/2):face==='right'?Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Y,Math.PI/2):face==='left'?Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Y,-Math.PI/2):face==='bottom'?Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_X,Math.PI):Cesium.Quaternion.IDENTITY;
 const quaternion=Cesium.Quaternion.multiply(base,rotation,new Cesium.Quaternion());
 const offset=face==='front'?new Cesium.Cartesian3(0,50,0):face==='back'?new Cesium.Cartesian3(0,-50,0):face==='right'?new Cesium.Cartesian3(50,0,0):face==='left'?new Cesium.Cartesian3(-50,0,0):face==='top'?new Cesium.Cartesian3(0,0,50):new Cesium.Cartesian3(0,0,-50);
 const enu=Cesium.Transforms.eastNorthUpToFixedFrame(position),worldOffset=new Cesium.Cartesian3();
 Cesium.Matrix4.multiplyByPoint(enu,offset,worldOffset);
 const modelMatrix=Cesium.Matrix4.fromTranslationQuaternionRotationScale(worldOffset,quaternion,new Cesium.Cartesian3(1,1,1));
 const material=Cesium.Material.fromType('Image',{image});
 const appearance=new Cesium.MaterialAppearance({material,closed:true,cull:false,faceForward:true,renderState:{depthTest:{enabled:false}}});
 const primitive=new Cesium.Primitive({geometryInstances:new Cesium.GeometryInstance({geometry:new Cesium.PlaneGeometry({vertexFormat:Cesium.MaterialAppearance.VERTEX_FORMAT,width:100,height:100}),modelMatrix}),appearance,asynchronous:false});
 viewer.scene.primitives.add(primitive);return primitive;
}
export async function createStreetViewSphere(viewer,lat,lng,key){
 if(!key){
  const position=Cesium.Cartesian3.fromDegrees(lng,lat,2.5);
  const faces=[['front',0,0],['right',90,0],['back',180,0],['left',270,0],['top',0,90],['bottom',0,-90]];
  const primitives=faces.map(([face,heading,pitch])=>planePrimitive(viewer,FALLBACK,position,heading,pitch,face));
  return {primitives,position,fallback:true};
 }
 try{
  const metadata=await fetch(`${STATIC}/metadata?location=${lat},${lng}&key=${key}`).then(r=>r.json());
  if(metadata.status!=='OK')return null;
  const pano=metadata.location||{lat,lng},position=Cesium.Cartesian3.fromDegrees(pano.lng,pano.lat,2.5);
  const faces=[
   ['front',0,0],['right',90,0],['back',180,0],['left',270,0],['top',0,90],['bottom',0,-90]
  ];
  const primitives=faces.map(([face,heading,pitch])=>planePrimitive(viewer,url(key,pano.lat,pano.lng,heading,pitch),position,heading,pitch,face));
  return {primitives,position};
 }catch{return null;}
}
export function destroyStreetViewSphere(viewer,sphere){sphere?.primitives?.forEach(p=>viewer.scene.primitives.remove(p));}
