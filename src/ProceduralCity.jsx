import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {AfterimagePass} from 'three/addons/postprocessing/AfterimagePass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const GRID=34,ROAD_COUNT=13,ROAD_SPAN=GRID*ROAD_COUNT;
const rand=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const mat=(color,roughness=.7,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
function addBox(parent,geo,material,x,y,z,sx,sy,sz){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}

function createCity(scene){
 const root=new THREE.Group();scene.add(root);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1900,1900),mat(0x52635b,.98));ground.rotation.x=-Math.PI/2;ground.position.y=-1;ground.receiveShadow=true;root.add(ground);
 const makeTexture=(size,draw)=>{const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;const ctx=canvas.getContext('2d');draw(ctx,size);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=8;return texture};
 const asphaltTexture=makeTexture(256,(ctx,size)=>{ctx.fillStyle='#202a30';ctx.fillRect(0,0,size,size);for(let i=0;i<1400;i++){const v=28+Math.floor(rand(i+991)*24);ctx.fillStyle=`rgba(${v},${v+3},${v+4},${.08+rand(i+1171)*.12})`;ctx.fillRect(rand(i+1301)*size,rand(i+1401)*size,1+rand(i+1501)*2,1+rand(i+1601)*2)}});
 const facadeTexture=makeTexture(256,(ctx,size)=>{ctx.fillStyle='#b9b6aa';ctx.fillRect(0,0,size,size);for(let y=8;y<size;y+=24){ctx.fillStyle='rgba(54,65,70,.22)';ctx.fillRect(0,y,size,1);for(let x=10;x<size;x+=32){ctx.fillStyle=rand(x+y)>0.28?'#3e5863':'#7c6855';ctx.fillRect(x,y+4,18,14);ctx.fillStyle='rgba(255,255,255,.16)';ctx.fillRect(x+2,y+5,14,2)}}for(let i=0;i<250;i++){ctx.fillStyle=`rgba(70,68,60,${rand(i+1701)*.07})`;ctx.fillRect(rand(i+1801)*size,rand(i+1901)*size,1+rand(i+2001)*3,1+rand(i+2101)*2)}});
 asphaltTexture.repeat.set(18,18);
 facadeTexture.repeat.set(2,3);
 const asphalt=new THREE.MeshStandardMaterial({map:asphaltTexture,color:0xffffff,roughness:.94}),sidewalk=mat(0x9b9b8d,.94),concrete=mat(0xc2b9a8,.82),lanePaint=mat(0xd7d4b8,.62),white=mat(0xf2eee0,.5),curb=mat(0xbab9ac,.9);
 // Road corridors, pavements, kerbs, dashed centre lines and pedestrian crossings.
 const roadPlane=new THREE.PlaneGeometry(1900,15),sidePlane=new THREE.PlaneGeometry(1900,4),dashGeo=new THREE.PlaneGeometry(7,.22),crossGeo=new THREE.PlaneGeometry(2,.22);
 for(let i=-6;i<=6;i++){
  const p=i*GRID;
  for(const axis of [0,1]){
   const road=new THREE.Mesh(roadPlane,asphalt);road.rotation.x=-Math.PI/2;road.position.set(axis?p:0,-.45,axis?0:p);root.add(road);
   for(const s of [-1,1]){const walk=new THREE.Mesh(sidePlane,sidewalk);walk.rotation.x=-Math.PI/2;walk.position.set(axis?p:0,-.2,axis?0:p+s*9.7);root.add(walk);const edge=new THREE.Mesh(new THREE.BoxGeometry(1900,.35,.35),curb);edge.position.set(axis?p:0,-.08,axis?0:p+s*7.8);root.add(edge)}
   for(let k=-26;k<=26;k++){const d=new THREE.Mesh(dashGeo,lanePaint);d.rotation.x=-Math.PI/2;d.position.set(axis?p:k*34,-.39,axis?k*34:p);root.add(d)}
  }
 }
 // Small blocks and crossings around the centre junction.
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){if((i+j)%3===0){for(let k=0;k<7;k++){const s=new THREE.Mesh(crossGeo,white);s.rotation.x=-Math.PI/2;s.position.set(i*GRID-5+k*1.6,-.37,j*GRID+7.1);root.add(s)}}}
 // Ocean, shore strip and animated wave mesh.
 const shore=new THREE.Mesh(new THREE.PlaneGeometry(1900,18),mat(0xc9bfa5,.92));shore.rotation.x=-Math.PI/2;shore.position.set(0,-.3,-610);root.add(shore);
 const waterGeo=new THREE.PlaneGeometry(1900,650,190,65),waterMat=new THREE.MeshPhysicalMaterial({color:0x087d9d,metalness:.15,roughness:.08,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.92});
 const reflector=new Reflector(new THREE.PlaneGeometry(1900,650),{clipBias:.002,textureWidth:1024,textureHeight:1024,color:0x8aaab4});reflector.rotation.x=-Math.PI/2;reflector.position.set(0,-.46,-940);reflector.material.transparent=true;reflector.material.opacity=.16;root.add(reflector);
 const water=new THREE.Mesh(waterGeo,waterMat);water.rotation.x=-Math.PI/2;water.position.set(0,-.42,-940);root.add(water);const waterBase=waterGeo.attributes.position.array.slice();
 const foamTexture=makeTexture(256,(ctx,size)=>{ctx.fillStyle='#087d9d';ctx.fillRect(0,0,size,size);ctx.strokeStyle='rgba(215,245,242,.72)';ctx.lineWidth=2;for(let i=0;i<34;i++){ctx.beginPath();const y=rand(i+3101)*size;ctx.moveTo(0,y);for(let x=0;x<size;x+=12)ctx.lineTo(x,y+Math.sin(x*.075+i)*4+rand(i+x)*3);ctx.stroke()}});
 foamTexture.repeat.set(8,4);const foamMat=new THREE.MeshBasicMaterial({map:foamTexture,transparent:true,opacity:.42,depthWrite:false,blending:THREE.AdditiveBlending});const foam=new THREE.Mesh(new THREE.PlaneGeometry(1900,650),foamMat);foam.rotation.x=-Math.PI/2;foam.position.set(0,-.38,-940);root.add(foam);
 // Building massing: varied Chennai-style low-rise blocks, apartments and glass towers.
 const palette=[0xc7bda9,0xb7b7ad,0xd0c8b8,0x9eb0b4,0x879ba1,0xe0d9c9,0xa88f79,0x718994];
 const buildingMats=palette.map((c,i)=>new THREE.MeshStandardMaterial({map:facadeTexture,color:c,roughness:i===4?.28:.78,metalness:i===4?.2:.02}));
 const boxGeo=new THREE.BoxGeometry(1,1,1),buildingMeshes=buildingMats.map(m=>{const im=new THREE.InstancedMesh(boxGeo,m,240);im.castShadow=true;im.receiveShadow=true;root.add(im);return im});
 const windowMat=mat(0x233d4b,.24,.15,{emissive:0xffc879,emissiveIntensity:0});
 const windowGeo=new THREE.BoxGeometry(1,.85,.16),windows=new THREE.InstancedMesh(windowGeo,windowMat,12500);windows.castShadow=false;
 const balconyGeo=new THREE.BoxGeometry(1,.22,.7),balconies=new THREE.InstancedMesh(balconyGeo,mat(0xd7d0c1,.82),2600);
 const roofGeo=new THREE.BoxGeometry(1,.5,1),roofUnits=new THREE.InstancedMesh(roofGeo,mat(0x7a8583,.8),450);
 const dummy=new THREE.Object3D();let bCounts=Array(8).fill(0),windowCount=0,balconyCount=0,roofCount=0,buildingCount=0;
 for(let gx=-6;gx<=6;gx++)for(let gz=-6;gz<=6;gz++){
  if(Math.abs(gx)<=1||Math.abs(gz)<=1)continue;
  for(let k=0;k<2;k++){
   const seed=(gx+8)*31+(gz+8)*17+k*101,x=gx*GRID+(rand(seed)-.5)*10+(k?8:-8),z=gz*GRID+(rand(seed+3)-.5)*10,w=9+rand(seed+5)*12,d=9+rand(seed+6)*12;
   let floors=3+Math.floor(rand(seed+7)*8),h=floors*3.25;
   if(Math.abs(gx)<=3&&Math.abs(gz)<=3&&rand(seed+8)>.7){floors=15+Math.floor(rand(seed+9)*24);h=floors*3.25}
   const type=Math.floor(rand(seed+10)*8);dummy.position.set(x,h/2,z);dummy.scale.set(w,h,d);dummy.rotation.y=(rand(seed+11)-.5)*.06;dummy.updateMatrix();buildingMeshes[type].setMatrixAt(bCounts[type]++,dummy.matrix);buildingCount++;
   // Repeated inset glazing on two visible façades, with balcony slabs on apartments.
   const rows=Math.min(floors,28),cols=Math.max(2,Math.floor(w/2.2)),sideCols=Math.max(2,Math.floor(d/2.2));
   for(let floor=1;floor<rows;floor++)for(let col=0;col<cols;col++){
    if(windowCount>=windows.instanceMatrix.count)break;
    const wx=x-w/2+(col+.5)*w/cols,wy=floor*3.25;
    dummy.position.set(wx,wy,z+d/2+.09);dummy.scale.set(Math.min(1.15,w/cols*.62),1.25,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();windows.setMatrixAt(windowCount++,dummy.matrix);
    if((type===0||type===1||type===5)&&balconyCount<balconies.instanceMatrix.count){dummy.position.set(wx,wy-.82,z+d/2+.32);dummy.scale.set(w/cols*.86,.18,.62);dummy.updateMatrix();balconies.setMatrixAt(balconyCount++,dummy.matrix)}
   }
   for(let floor=1;floor<rows;floor++)for(let col=0;col<sideCols;col++){
    if(windowCount>=windows.instanceMatrix.count)break;
    const wz=z-d/2+(col+.5)*d/sideCols;dummy.position.set(x+w/2+.09,floor*3.25,wz);dummy.scale.set(1,1.25,Math.min(1.15,d/sideCols*.62));dummy.updateMatrix();windows.setMatrixAt(windowCount++,dummy.matrix);
   }
   // Parapet rim, rooftop utility room and water tank.
   if(roofCount<roofUnits.instanceMatrix.count){dummy.position.set(x,h+.4,z);dummy.scale.set(w*.8,.8,d*.8);dummy.updateMatrix();roofUnits.setMatrixAt(roofCount++,dummy.matrix)}
  }
 }
 buildingMeshes.forEach((m,i)=>{m.count=bCounts[i];m.instanceMatrix.needsUpdate=true});windows.count=windowCount;windows.instanceMatrix.needsUpdate=true;balconies.count=balconyCount;balconies.instanceMatrix.needsUpdate=true;roofUnits.count=roofCount;roofUnits.instanceMatrix.needsUpdate=true;root.add(windows,balconies,roofUnits);
 // Roof tanks, aerials and landmark-inspired tall silhouettes.
 const tankMat=mat(0x9aa5a4,.45,.12),tankGeo=new THREE.CylinderGeometry(1.1,1.1,2.1,10);
 for(let i=0;i<52;i++){const x=(rand(i+501)-.5)*410,z=(rand(i+601)-.5)*410,y=10+rand(i+701)*42;const tank=new THREE.Mesh(tankGeo,tankMat);tank.position.set(x,y,z);tank.castShadow=true;root.add(tank)}
 const landmarkMat=mat(0xc9d4d4,.3,.25);
 [[-185,-85,24,118,24],[175,110,20,150,20],[280,260,17,85,17],[-320,270,15,64,15]].forEach(([x,z,w,h,d])=>{const tower=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),landmarkMat);tower.position.set(x,h/2,z);tower.castShadow=true;root.add(tower);for(let floor=6;floor<h;floor+=6){const band=new THREE.Mesh(new THREE.BoxGeometry(w*1.02,.25,d*1.02),mat(0x66818a,.28,.2));band.position.set(x,floor,z);root.add(band)}});
 // Palms and shade trees in medians and pavements.
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.32,.5,5,7),mat(0x745239),360),crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.8,1),mat(0x267653,.85),360);let treeCount=0;
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(const side of [-1,1]){if(Math.abs(i)<=1||Math.abs(j)<=1)continue;const x=i*GRID+side*10,z=j*GRID+11;dummy.position.set(x,2.5,z);dummy.scale.setScalar(.8+rand(i*70+j*9+side)*.5);dummy.updateMatrix();trunks.setMatrixAt(treeCount,dummy.matrix);dummy.position.y=7;dummy.scale.setScalar(.9+rand(i*9+j*77+side)*.6);dummy.updateMatrix();crowns.setMatrixAt(treeCount++,dummy.matrix)}
 trunks.count=treeCount;crowns.count=treeCount;root.add(trunks,crowns);
 // Street lamps with warm LED heads.
 const lampMat=mat(0x35444a,.38,.65),lampGeo=new THREE.CylinderGeometry(.12,.18,7,7),headGeo=new THREE.BoxGeometry(1.4,.25,.5),lampHead=mat(0xffdca0,.3,.1,{emissive:0xffb95c,emissiveIntensity:.6});
 for(let i=-6;i<=6;i+=2)for(let s of [-1,1]){const x=i*GRID+s*10,z=-250;const pole=new THREE.Mesh(lampGeo,lampMat);pole.position.set(x,3.5,z);root.add(pole);const head=new THREE.Mesh(headGeo,lampHead);head.position.set(x+.55,7,z);root.add(head)}
 // Detailed road vehicles: sedans, auto-rickshaws, buses, vans and delivery trucks.
 const traffic=[],wheelGeo=new THREE.CylinderGeometry(.72,.72,.42,12),rubber=mat(0x171d21,.95),rim=mat(0x9da9ad,.35,.65),glass=mat(0x23495b,.18,.2),lamp=mat(0xffe4ad,.25,.1,{emissive:0xffd27a,emissiveIntensity:.8}),tail=mat(0xb63e32,.32,.05,{emissive:0x8d2018,emissiveIntensity:.3});
 const bodyGeo=new THREE.BoxGeometry(6.8,1.8,3.1),cabinGeo=new THREE.BoxGeometry(3.7,1.45,2.85),wheelPositions=[[-2.2,.75,-1.65],[2.2,.75,-1.65],[-2.2,.75,1.65],[2.2,.75,1.65]];
 function vehicle(kind,index){
  const g=new THREE.Group(),colors=[0xe7e6dc,0xd6a34e,0x4e93a9,0xc96f55,0x7f9d91,0xe8d9bd],paint=mat(colors[index%colors.length],.36,.22);
  if(kind==='bus'||kind==='truck'){
   const length=kind==='bus'?13:11,width=kind==='bus'?3.4:3.6,height=kind==='bus'?4.2:3.6;
   addBox(g,new THREE.BoxGeometry(length,height,width),paint,0,height/2,0,1,1,1);
   addBox(g,new THREE.BoxGeometry(length*.72,1.05,width+.04),glass,-.3,height*.68,0,1,1,1);
   for(let n=0;n<5;n++)addBox(g,new THREE.BoxGeometry(.12,1.05,width+.08),mat(0x1b3039,.4),-length*.35+n*length*.17,height*.68,0,1,1,1);
   for(const x of [-length*.32,length*.32])for(const z of [-width/2,width/2]){const w=new THREE.Mesh(wheelGeo,rubber);w.rotation.z=Math.PI/2;w.position.set(x,.75,z);g.add(w)}
  }else if(kind==='auto'){
   addBox(g,new THREE.BoxGeometry(5,1.3,2.6),mat(0x19a66e,.5),0,1,0,1,1,1);
   addBox(g,new THREE.BoxGeometry(2.8,1.5,2.5),mat(0xe7c94f,.4),-.1,2.15,0,1,1,1);
   addBox(g,new THREE.BoxGeometry(2.2,.9,2.35),glass,-.2,2.25,0,1,1,1);
   for(const x of [-1.7,1.7])for(const z of [-1.3,1.3]){const w=new THREE.Mesh(wheelGeo,rubber);w.rotation.z=Math.PI/2;w.position.set(x,.65,z);g.add(w)}
  }else{
   const roundedBody=new THREE.Mesh(new THREE.CapsuleGeometry(1.55,3.2,8,16),paint);roundedBody.position.set(0,1.35,0);roundedBody.rotation.z=Math.PI/2;roundedBody.castShadow=true;roundedBody.receiveShadow=true;g.add(roundedBody);
   addBox(g,cabinGeo,glass,-.2,2.75,0,1,1,1);
   addBox(g,new THREE.BoxGeometry(1.1,.45,3.15),mat(0x27333a,.45),3.35,1.2,0,1,1,1);
   for(const [x,y,z] of wheelPositions){const w=new THREE.Mesh(wheelGeo,rubber);w.rotation.z=Math.PI/2;w.position.set(x,y,z);g.add(w);const r=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.44,10),rim);r.rotation.z=Math.PI/2;r.position.copy(w.position);g.add(r)}
   for(const z of [-.92,.92]){addBox(g,new THREE.BoxGeometry(.35,.35,.12),lamp,3.43,1.7,z,1,1,1);addBox(g,new THREE.BoxGeometry(.3,.3,.12),tail,-3.43,1.55,z,1,1,1)}
  }
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});root.add(g);return g;
 }
 const kinds=['car','car','car','auto','bus','truck','van','car'];for(let i=0;i<42;i++){const kind=kinds[i%kinds.length],g=vehicle(kind,i);traffic.push({g,lane:i%13-6,offset:rand(i+99)*ROAD_SPAN,speed:7+rand(i+40)*12,axis:i%2,dir:i%3===0?-1:1,kind})}
 const cloudMat=new THREE.MeshBasicMaterial({color:0xddeaf0,transparent:true,opacity:.18,depthWrite:false});
 const clouds=[];
 for(let i=0;i<14;i++){
  const group=new THREE.Group(),parts=4+Math.floor(rand(i+907)*4);
  for(let p=0;p<parts;p++){
   const cloud=new THREE.Mesh(new THREE.SphereGeometry(18+rand(i*50+p+1100)*24,12,8),cloudMat);
   cloud.position.set((p-(parts-1)/2)*22+rand(i*19+p)*7,rand(i*23+p)*8,(rand(i*29+p)-.5)*18);
   cloud.scale.set(1.8,.55,.8);group.add(cloud);
  }
  group.position.set(-850+rand(i+1301)*1700,155+rand(i+1401)*95,-650+rand(i+1501)*900);
  group.userData.speed=3+rand(i+1601)*5;group.userData.phase=rand(i+1701)*Math.PI*2;
  root.add(group);clouds.push(group);
 }
 return {root,windows,buildingCount,trees:treeCount,waterGeo,waterBase,traffic,reflector,clouds,foamTexture};
}
export default function ProceduralCity({onBack,timeOfDay=12}){
 const host=useRef(null),api=useRef(null),[cameraMode,setCameraMode]=useState('orbit');
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bbdc6);scene.fog=new THREE.FogExp2(0x9bbdc6,.00048);
  const camera=new THREE.PerspectiveCamera(64,1,.1,6000);camera.position.set(330,270,390);
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.065;controls.maxPolarAngle=Math.PI*.49;controls.minDistance=2;controls.maxDistance=1900;controls.target.set(0,22,0);
  const hemi=new THREE.HemisphereLight(0xd5edff,0x3a4032,1.7);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe3c0,3.1);sun.position.set(-260,420,210);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-650;sun.shadow.camera.right=650;sun.shadow.camera.top=650;sun.shadow.camera.bottom=-650;sun.shadow.bias=-.0002;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x75bcd8,.7);fill.position.set(300,180,-300);scene.add(fill);
  const city=createCity(scene);
  // Post-processing: emissive bloom, restrained temporal motion blur, cinematic colour grade.
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  const afterimage=new AfterimagePass();afterimage.uniforms.damp.value=.91;composer.addPass(afterimage);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(el.clientWidth||1,el.clientHeight||1),.42,.55,.82));
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uSaturation:{value:1.08},uContrast:{value:1.07},uWarmth:{value:.035}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'uniform sampler2D tDiffuse;uniform float uSaturation;uniform float uContrast;uniform float uWarmth;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 sat=mix(vec3(l),c.rgb,uSaturation);sat=(sat-.5)*uContrast+.5;sat.r+=uWarmth;sat.b-=uWarmth*.35;gl_FragColor=vec4(sat,c.a);}'});
  composer.addPass(grade);composer.addPass(new OutputPass());
  // Stylised sun shafts in the haze; lightweight additive cones, not a costly full-screen raymarch.
  const shaftMat=new THREE.MeshBasicMaterial({color:0xffd49a,transparent:true,opacity:.055,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const shafts=[];for(let i=0;i<3;i++){const beam=new THREE.Mesh(new THREE.CylinderGeometry(0,95+i*28,520,24,1,true),shaftMat);beam.position.set(-260+i*52,185,-250-i*35);beam.rotation.z=-.18;beam.rotation.x=.12;scene.add(beam);shafts.push(beam)}
  api.current={sun,hemi,renderer,composer,camera,controls,city,shafts};
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h)};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let raf=0,last=0;const animate=now=>{raf=requestAnimationFrame(animate);const t=((timeOfDay%24)+24)%24,day=Math.max(0,Math.sin((t-6)/12*Math.PI));controls.update();sun.intensity=.12+day*3.1;hemi.intensity=.35+day*1.5;city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-day)*2.2,0,1.7);
   const pos=city.waterGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=city.waterBase[i*3],y=city.waterBase[i*3+1];pos.setZ(i,city.waterBase[i*3+2]+Math.sin(x*.018+now*.0012)*3.7+Math.cos(y*.035+now*.0017)*1.8+Math.sin((x+y)*.012+now*.0009)*1.2)}pos.needsUpdate=true;city.waterGeo.computeVertexNormals();city.foamTexture.offset.x=(now*.000045)%1;city.foamTexture.offset.y=(now*.000018)%1;
   city.traffic.forEach(v=>{const d=(v.offset+now*.001*v.speed*60)%ROAD_SPAN,along=v.dir>0?d:ROAD_SPAN-d;if(v.axis===0){v.g.position.set(-ROAD_SPAN/2+along,0,v.lane*GRID+(v.dir>0?3.3:-3.3));v.g.rotation.y=v.dir>0?0:Math.PI}else{v.g.position.set(v.lane*GRID+(v.dir>0?3.3:-3.3),0,-ROAD_SPAN/2+along);v.g.rotation.y=v.dir>0?Math.PI/2:-Math.PI/2}});
   city.clouds.forEach((cloud,index)=>{cloud.position.x=((cloud.position.x+cloud.userData.speed*.016+1050)%2100)-1050;cloud.position.y+=Math.sin(now*.00013+cloud.userData.phase)*.006;cloud.position.z+=Math.cos(now*.00009+cloud.userData.phase)*.004;cloud.scale.setScalar(.82+Math.sin(now*.00018+index)*.08)});
   composer.render()};animate(0);
  return()=>{cancelAnimationFrame(raf);observer.disconnect();controls.dispose();city.reflector.getRenderTarget().dispose();composer.dispose();city.root.traverse(o=>{o.geometry?.dispose?.();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});renderer.dispose();renderer.domElement.remove();api.current=null};
 },[]);
 useEffect(()=>{if(!api.current)return;const {sun,hemi,city}=api.current,t=((timeOfDay%24)+24)%24,day=Math.max(0,Math.sin((t-6)/12*Math.PI));sun.intensity=.12+day*3.1;hemi.intensity=.35+day*1.5;city.windows.material.emissiveIntensity=THREE.MathUtils.clamp((.55-day)*2.2,0,1.7)},[timeOfDay]);
 const setView=mode=>{const a=api.current;if(!a)return;setCameraMode(mode);if(mode==='street'){a.camera.position.set(0,3.8,-520);a.controls.target.set(0,3.5,-720);a.controls.minDistance=1.5;a.controls.maxDistance=280;a.controls.maxPolarAngle=Math.PI*.46}else{a.camera.position.set(330,270,390);a.controls.target.set(0,22,-550);a.controls.minDistance=35;a.controls.maxDistance=1900;a.controls.maxPolarAngle=Math.PI*.49}a.controls.update()};
 return <div className="procedural-city" ref={host}>
  <div className="city-scene-hud"><div><b>CHENNAI · 3D CITY EXPERIENCE</b><small>DETAILED FACADES · ROADS · VEHICLES · ANIMATED BAY</small></div><button onClick={onBack}>← BACK TO WORLD</button></div>
  <div className="city-camera-controls"><button className={cameraMode==='orbit'?'active':''} onClick={()=>setView('orbit')}>ORBIT VIEW</button><button className={cameraMode==='street'?'active':''} onClick={()=>setView('street')}>LOW-ALTITUDE 3D</button><span>DRAG TO LOOK · SCROLL TO ZOOM</span></div>
  <div className="city-scene-stats"><span>BUILDINGS <b>200 DETAILED</b></span><span>TREES <b>200+</b></span><span>TRAFFIC <b>42 VEHICLES</b></span><span>OCEAN <b>LIVE ANIMATION</b></span></div>
 </div>
}