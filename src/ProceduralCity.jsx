import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const CITY={x:13,z:13,spacing:34};
function seeded(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function makeCity(scene){
 const root=new THREE.Group();scene.add(root);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),new THREE.MeshStandardMaterial({color:0x263b3d,roughness:.96}));ground.rotation.x=-Math.PI/2;ground.position.y=-.8;ground.receiveShadow=true;root.add(ground);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(1800,420),new THREE.MeshPhysicalMaterial({color:0x0c526a,metalness:.18,roughness:.22,clearcoat:.8,clearcoatRoughness:.12}));water.rotation.x=-Math.PI/2;water.position.set(0,-.55,-900);root.add(water);
 const roadMat=new THREE.MeshStandardMaterial({color:0x18252b,roughness:.88});
 const roadGeo=new THREE.PlaneGeometry(1800,15);
 for(let i=-6;i<=6;i++){const x=i*CITY.spacing;const road=new THREE.Mesh(roadGeo,roadMat);road.rotation.x=-Math.PI/2;road.position.set(x,-.45,0);root.add(road);const cross=new THREE.Mesh(roadGeo,roadMat);cross.rotation.set(-Math.PI/2,0,Math.PI/2);cross.position.set(0,-.44,x);root.add(cross)}
 const palette=[0xb7b4a9,0x9caeb4,0xc5bca8,0x82969a,0xd0c9ba,0x6e8790];
 const geos=palette.map(()=>new THREE.BoxGeometry(1,1,1));
 const materials=palette.map((c,i)=>new THREE.MeshStandardMaterial({color:c,roughness:i===1?.28:.78,metalness:i===1?.22:.04}));
 const capacity=260,meshes=geos.map((g,i)=>{const m=new THREE.InstancedMesh(g,materials[i],capacity);m.castShadow=true;m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.StaticDrawUsage);root.add(m);return m});
 const windowMat=new THREE.MeshStandardMaterial({color:0x162a35,emissive:0xffc978,emissiveIntensity:0,roughness:.34});
 const windowGeo=new THREE.BoxGeometry(1,.7,.12);const windows=new THREE.InstancedMesh(windowGeo,windowMat,1600);windows.castShadow=false;root.add(windows);
 const dummy=new THREE.Object3D();let counts=Array(6).fill(0),windowCount=0,buildingCount=0;
 for(let gx=-6;gx<=6;gx++)for(let gz=-6;gz<=6;gz++){
  if(Math.abs(gx)<=1||Math.abs(gz)<=1)continue;
  for(let k=0;k<2;k++){
   const seed=(gx+8)*31+(gz+8)*17+k*101;
   const x=gx*CITY.spacing+(seeded(seed)-.5)*12+(k?8:-8);
   const z=gz*CITY.spacing+(seeded(seed+3)-.5)*12;
   const w=9+seeded(seed+5)*12,d=9+seeded(seed+6)*12;
   let h=10+seeded(seed+7)*38;
   if(Math.abs(gx)<=3&&Math.abs(gz)<=3&&seeded(seed+8)>.76)h=65+seeded(seed+9)*105;
   const material=(seeded(seed+10)*palette.length)|0;
   const mesh=meshes[material];dummy.position.set(x,h/2,z);dummy.scale.set(w,h,d);dummy.rotation.y=(seeded(seed+11)-.5)*.12;dummy.updateMatrix();mesh.setMatrixAt(counts[material]++,dummy.matrix);
   buildingCount++;
   if(windowCount+4<1600&&h>20){for(let side=0;side<2;side++)for(let floor=2;floor<Math.min(10,Math.floor(h/4));floor+=2){dummy.position.set(x+(side?1:-1)*(w/2+.07),floor*3.2,z+(seeded(seed+floor+side)*.7-.35)*d);dummy.scale.set(.8,.62,.12);dummy.rotation.set(0,0,0);dummy.updateMatrix();windows.setMatrixAt(windowCount++,dummy.matrix)}}
  }
 }
 meshes.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true});
 windows.count=windowCount;windows.instanceMatrix.needsUpdate=true;
 // Landmark towers: Marina Lighthouse, business district and airport control tower-inspired silhouettes.
 const towerMat=new THREE.MeshStandardMaterial({color:0xc7d2d3,metalness:.38,roughness:.3});
 const towers=[[-185,0,-85,22,105,22],[175,0,110,18,145,18],[280,0,260,14,70,14],[-320,0,270,12,55,12]];
 towers.forEach(([x,y,z,w,h,d],i)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),towerMat);mesh.position.set(x,h/2,z);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);const beacon=new THREE.PointLight(0xffa75e,2,100);beacon.position.set(x,h+4,z);root.add(beacon)});
 // Tree GPU instances
 const trunkGeo=new THREE.CylinderGeometry(.45,.65,5,6),leafGeo=new THREE.IcosahedronGeometry(3.1,1);
 const trunkMat=new THREE.MeshStandardMaterial({color:0x614633,roughness:1}),leafMat=new THREE.MeshStandardMaterial({color:0x287b58,roughness:.9});
 const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,420),leaves=new THREE.InstancedMesh(leafGeo,leafMat,420);let ti=0;
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(let side of [-1,1]){const x=i*CITY.spacing+side*10,z=j*CITY.spacing+11;if(Math.abs(i)<=1||Math.abs(j)<=1)continue;dummy.position.set(x,2.5,z);dummy.scale.setScalar(.8+seeded(i*70+j*9+side)*.5);dummy.updateMatrix();trunks.setMatrixAt(ti,dummy.matrix);dummy.position.y=7;dummy.scale.setScalar(.9+seeded(i*9+j*77+side)*.6);dummy.updateMatrix();leaves.setMatrixAt(ti++,dummy.matrix)}
 trunks.count=ti;leaves.count=ti;root.add(trunks,leaves);
 return {root,windows,buildingCount,trees:ti,water};
}
export default function ProceduralCity({onBack,timeOfDay=12}){
 const host=useRef(null),api=useRef(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b7c3);scene.fog=new THREE.FogExp2(0x91b7c3,.00072);
  const camera=new THREE.PerspectiveCamera(48,1,.1,6000);camera.position.set(330,270,390);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=70;controls.maxDistance=1800;controls.target.set(0,20,0);
  const hemi=new THREE.HemisphereLight(0xc9e8ff,0x33402d,1.8);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe0b5,3.2);sun.position.set(-260,420,210);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-650;sun.shadow.camera.right=650;sun.shadow.camera.top=650;sun.shadow.camera.bottom=-650;sun.shadow.bias=-.00018;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x70b9d8,.65);fill.position.set(300,180,-300);scene.add(fill);
  const city=makeCity(scene);api.current={scene,sun,hemi,renderer,city};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let raf=0;const animate=()=>{raf=requestAnimationFrame(animate);controls.update();const t=((timeOfDay%24)+24)%24;const daylight=Math.max(0,Math.sin((t-6)/12*Math.PI));sun.intensity=.12+daylight*3.1;hemi.intensity=.35+daylight*1.5;city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-daylight)*2.2,0,1.7);city.water.material.roughness=.2+daylight*.12;renderer.render(scene,camera)};animate();
  return()=>{cancelAnimationFrame(raf);observer.disconnect();controls.dispose();city.root.traverse(o=>{o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});renderer.dispose();renderer.domElement.remove();api.current=null};
 },[]);
 useEffect(()=>{if(!api.current)return;const t=((timeOfDay%24)+24)%24;const daylight=Math.max(0,Math.sin((t-6)/12*Math.PI));api.current.sun.intensity=.12+daylight*3.1;api.current.hemi.intensity=.35+daylight*1.5;api.current.city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-daylight)*2.2,0,1.7)},[timeOfDay]);
 return <div className="procedural-city" ref={host}>
  <div className="city-scene-hud"><div><b>CHENNAI · PROCEDURAL DISTRICT</b><small>GENERATED URBAN MASSING · GPU INSTANCED</small></div><button onClick={onBack}>← BACK TO WORLD</button></div>
  <div className="city-scene-stats"><span>BUILDINGS <b>~330</b></span><span>INSTANCED TREES <b>169</b></span><span>REAL-TIME LIGHTING <b>ON</b></span></div>
 </div>
}