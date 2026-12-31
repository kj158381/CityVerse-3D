import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const CITY={spacing:34};
function seeded(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function makeCity(scene){
 const root=new THREE.Group();scene.add(root);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),new THREE.MeshStandardMaterial({color:0x354748,roughness:.96}));ground.rotation.x=-Math.PI/2;ground.position.y=-.8;ground.receiveShadow=true;root.add(ground);
 const waterGeo=new THREE.PlaneGeometry(1800,520,180,52);
 const water=new THREE.Mesh(waterGeo,new THREE.MeshPhysicalMaterial({color:0x087b9a,metalness:.22,roughness:.2,clearcoat:1,clearcoatRoughness:.08,transparent:false}));water.rotation.x=-Math.PI/2;water.position.set(0,-.45,-880);water.receiveShadow=true;root.add(water);
 const waterBase=waterGeo.attributes.position.array.slice();
 const roadMat=new THREE.MeshStandardMaterial({color:0x18252b,roughness:.88});
 const roadGeo=new THREE.PlaneGeometry(1800,15);
 for(let i=-6;i<=6;i++){const x=i*CITY.spacing;const road=new THREE.Mesh(roadGeo,roadMat);road.rotation.x=-Math.PI/2;road.position.set(x,-.42,0);root.add(road);const cross=new THREE.Mesh(roadGeo,roadMat);cross.rotation.set(-Math.PI/2,0,Math.PI/2);cross.position.set(0,-.41,x);root.add(cross)}
 const palette=[0xb7b4a9,0x9caeb4,0xc5bca8,0x82969a,0xd0c9ba,0x6e8790];
 const geos=palette.map(()=>new THREE.BoxGeometry(1,1,1));
 const materials=palette.map((c,i)=>new THREE.MeshStandardMaterial({color:c,roughness:i===1?.28:.78,metalness:i===1?.22:.04}));
 const capacity=260,meshes=geos.map((g,i)=>{const m=new THREE.InstancedMesh(g,materials[i],capacity);m.castShadow=true;m.receiveShadow=true;root.add(m);return m});
 const windowMat=new THREE.MeshStandardMaterial({color:0x162a35,emissive:0xffc978,emissiveIntensity:0,roughness:.34});
 const windows=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.7,.12),windowMat,1600);
 const dummy=new THREE.Object3D();let counts=Array(6).fill(0),windowCount=0,buildingCount=0;
 for(let gx=-6;gx<=6;gx++)for(let gz=-6;gz<=6;gz++){if(Math.abs(gx)<=1||Math.abs(gz)<=1)continue;for(let k=0;k<2;k++){
  const seed=(gx+8)*31+(gz+8)*17+k*101,x=gx*CITY.spacing+(seeded(seed)-.5)*12+(k?8:-8),z=gz*CITY.spacing+(seeded(seed+3)-.5)*12,w=9+seeded(seed+5)*12,d=9+seeded(seed+6)*12;
  let h=10+seeded(seed+7)*38;if(Math.abs(gx)<=3&&Math.abs(gz)<=3&&seeded(seed+8)>.76)h=65+seeded(seed+9)*105;
  const mat=(seeded(seed+10)*palette.length)|0;dummy.position.set(x,h/2,z);dummy.scale.set(w,h,d);dummy.rotation.y=(seeded(seed+11)-.5)*.12;dummy.updateMatrix();meshes[mat].setMatrixAt(counts[mat]++,dummy.matrix);buildingCount++;
  if(windowCount+4<1600&&h>20)for(let side=0;side<2;side++)for(let floor=2;floor<Math.min(10,Math.floor(h/4));floor+=2){dummy.position.set(x+(side?1:-1)*(w/2+.07),floor*3.2,z+(seeded(seed+floor+side)*.7-.35)*d);dummy.scale.set(.8,.62,.12);dummy.rotation.set(0,0,0);dummy.updateMatrix();windows.setMatrixAt(windowCount++,dummy.matrix)}
 }}
 meshes.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true});windows.count=windowCount;windows.instanceMatrix.needsUpdate=true;root.add(windows);
 const towerMat=new THREE.MeshStandardMaterial({color:0xc7d2d3,metalness:.38,roughness:.3});
 [[-185,-85,22,105,22],[175,110,18,145,18],[280,260,14,70,14],[-320,270,12,55,12]].forEach(([x,z,w,h,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),towerMat);m.position.set(x,h/2,z);m.castShadow=true;root.add(m)});
 const trunkGeo=new THREE.CylinderGeometry(.45,.65,5,6),leafGeo=new THREE.IcosahedronGeometry(3.1,1),trunks=new THREE.InstancedMesh(trunkGeo,new THREE.MeshStandardMaterial({color:0x614633}),420),leaves=new THREE.InstancedMesh(leafGeo,new THREE.MeshStandardMaterial({color:0x287b58}),420);let ti=0;
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(const side of [-1,1]){const x=i*CITY.spacing+side*10,z=j*CITY.spacing+11;if(Math.abs(i)<=1||Math.abs(j)<=1)continue;dummy.position.set(x,2.5,z);dummy.scale.setScalar(.8+seeded(i*70+j*9+side)*.5);dummy.updateMatrix();trunks.setMatrixAt(ti,dummy.matrix);dummy.position.y=7;dummy.scale.setScalar(.9+seeded(i*9+j*77+side)*.6);dummy.updateMatrix();leaves.setMatrixAt(ti++,dummy.matrix)}
 trunks.count=ti;leaves.count=ti;root.add(trunks,leaves);
 // Lightweight animated traffic on the procedural road grid.
 const traffic=[];const carBody=new THREE.BoxGeometry(6,2.2,3),carCabin=new THREE.BoxGeometry(2.8,1.5,2.6);
 for(let i=0;i<28;i++){const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:[0xe5e9e8,0xd5a65f,0x5f9eb4,0x9dabb0,0xc76f55][i%5],metalness:.25,roughness:.38});const body=new THREE.Mesh(carBody,paint);body.position.y=1.6;body.castShadow=true;const cabin=new THREE.Mesh(carCabin,new THREE.MeshStandardMaterial({color:0x29495a,metalness:.25,roughness:.2}));cabin.position.set(-.2,3.1,0);g.add(body,cabin);root.add(g);traffic.push({g,lane:i%13-6,offset:seeded(i+99)*CITY.spacing*13,speed:12+seeded(i+40)*17,axis:i%2})}
 return {root,windows,buildingCount,trees:ti,water,waterGeo,waterBase,traffic};
}
export default function ProceduralCity({onBack,timeOfDay=12}){
 const host=useRef(null),api=useRef(null),[cameraMode,setCameraMode]=useState('orbit');
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b7c3);scene.fog=new THREE.FogExp2(0x91b7c3,.00072);
  const camera=new THREE.PerspectiveCamera(66,1,.1,6000);camera.position.set(330,270,390);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.maxPolarAngle=Math.PI*.49;controls.minDistance=3;controls.maxDistance=1800;controls.target.set(0,20,0);
  const hemi=new THREE.HemisphereLight(0xc9e8ff,0x33402d,1.8);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe0b5,3.2);sun.position.set(-260,420,210);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-650;sun.shadow.camera.right=650;sun.shadow.camera.top=650;sun.shadow.camera.bottom=-650;sun.shadow.bias=-.00018;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x70b9d8,.65);fill.position.set(300,180,-300);scene.add(fill);
  const city=makeCity(scene);api.current={scene,sun,hemi,renderer,camera,controls,city};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let raf=0,last=0;const animate=now=>{raf=requestAnimationFrame(animate);const dt=Math.min(.05,(now-last)/1000||0);last=now;controls.update();const t=((timeOfDay%24)+24)%24,daylight=Math.max(0,Math.sin((t-6)/12*Math.PI));sun.intensity=.12+daylight*3.1;hemi.intensity=.35+daylight*1.5;city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-daylight)*2.2,0,1.7);
   const pos=city.waterGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=city.waterBase[i*3],y=city.waterBase[i*3+1];pos.setZ(i,city.waterBase[i*3+2]+Math.sin(x*.018+now*.0008)*.9+Math.cos(y*.035+now*.0011)*.45)}pos.needsUpdate=true;city.waterGeo.computeVertexNormals();
   city.traffic.forEach(v=>{const distance=(v.offset+now*.001*v.speed*60)% (CITY.spacing*13);if(v.axis===0){v.g.position.set(-220+distance,0,v.lane*CITY.spacing);v.g.rotation.y=0}else{v.g.position.set(v.lane*CITY.spacing,0,-220+distance);v.g.rotation.y=Math.PI/2}});
   renderer.render(scene,camera)};animate(0);
  return()=>{cancelAnimationFrame(raf);observer.disconnect();controls.dispose();city.root.traverse(o=>{o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});renderer.dispose();renderer.domElement.remove();api.current=null};
 },[]);
 useEffect(()=>{if(!api.current)return;const {sun,hemi,city}=api.current,t=((timeOfDay%24)+24)%24,daylight=Math.max(0,Math.sin((t-6)/12*Math.PI));sun.intensity=.12+daylight*3.1;hemi.intensity=.35+daylight*1.5;city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-daylight)*2.2,0,1.7)},[timeOfDay]);
 const setView=mode=>{const a=api.current;if(!a)return;setCameraMode(mode);if(mode==='street'){a.camera.position.set(0,5,90);a.controls.target.set(0,4,-100);a.controls.minDistance=2;a.controls.maxDistance=260;a.controls.maxPolarAngle=Math.PI*.47}else{a.camera.position.set(330,270,390);a.controls.target.set(0,20,0);a.controls.minDistance=35;a.controls.maxDistance=1800;a.controls.maxPolarAngle=Math.PI*.49}a.controls.update()};
 return <div className="procedural-city" ref={host}>
  <div className="city-scene-hud"><div><b>CHENNAI · 3D CITY EXPERIENCE</b><small>PROCEDURAL BUILDINGS · ANIMATED OCEAN · MOVING TRAFFIC</small></div><button onClick={onBack}>← BACK TO WORLD</button></div>
  <div className="city-camera-controls"><button className={cameraMode==='orbit'?'active':''} onClick={()=>setView('orbit')}>ORBIT VIEW</button><button className={cameraMode==='street'?'active':''} onClick={()=>setView('street')}>STREET VIEW</button><span>DRAG TO LOOK · SCROLL TO ZOOM</span></div>
  <div className="city-scene-stats"><span>BUILDINGS <b>200</b></span><span>TREES <b>200</b></span><span>TRAFFIC <b>28 MOVING</b></span><span>OCEAN <b>ANIMATED</b></span></div>
 </div>
}