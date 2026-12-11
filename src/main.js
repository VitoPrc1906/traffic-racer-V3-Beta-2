import * as THREE from 'three';import { attachCarLights, updateCarLights } from './carLights.js';import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';import { buildAmalfiCoast, scrollCoast } from './coastEnvironment.js';import { scrollWorld, disposeWorld } from './worldKit.js';import { buildGreenHighway, GREEN_HORIZON } from './worlds/greenHighway.js';import { buildSnowMountains, SNOW_HORIZON } from './worlds/snowMountains.js';import { buildDesertRun, DESERT_HORIZON } from './worlds/desertRun.js';import { buildNeonCity, NEON_HORIZON } from './worlds/neonCity.js';import { attachNitroFlames, updateNitroFlames } from './nitroFlames.js';
import { createPoliceSystem } from './police.js';
import { createRunSystem } from './runSystem.js';
import { PAINTS, RIMS, applyCarStyle, createGarageStage } from './garageStyle.js';
import { createAtmosphere, WEATHERS } from './atmosphere.js';
import { createShowroom } from './showroom.js';
import { physics } from './tuning.js';
import { sfx, updateEngine, unlockAudio, setMuted, suspendAudio, ENGINE_PROFILES, startMusic, setMusicLevel, setMusicEnabled, setRain, thunder, setCalmAudio } from './sound.js';import './fonts.css';import './style.css';
import { initI18n, setLang } from './i18n.js';
import { buildTrafficLod } from './trafficLod.js';
initI18n();document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang)));
/* Spielstand dauerhaft behalten: Browser (v. a. Safari/iOS) darf die Daten sonst irgendwann löschen */
try{navigator.storage?.persist?.()}catch{}
/* RUHIGER MODUS = eigener Spielstand für Geld, Autos, Tuning und Lack (Schlüssel trv_calm_…). Der normale Spielstand (trv_…) bleibt unberührt:
   Modus aus -> normaler Stand ist wieder da, Modus an -> die im ruhigen Modus gekauften Autos sind wieder da. */
let calmMode=false;const CALM_PROFILE_KEYS=new Set(['credits','owned','chosen','upgrades','customsOwned','carStyle','carSetups']);
const dbKey=k=>(calmMode&&CALM_PROFILE_KEYS.has(k)?'trv_calm_':'trv_')+k;
const $=id=>document.getElementById(id),db={get(k,d){try{return JSON.parse(localStorage.getItem(dbKey(k)))??d}catch{return d}},set(k,v){localStorage.setItem(dbKey(k),JSON.stringify(v))}};
calmMode=!!db.get('calmMode',false);
const cars=[
['AURORA X1',0xe8edf4,0,1.55,'hypercar.glb'],
['SALERNO R',0xd72d35,500,1.45,'track-day-coupe.glb'],
['POSITANO GT',0x238bd8,950,1.5,'mid-engine-sports-coupe.glb'],
['VESUVIO WIDE',0x343b4a,1600,1.4,'widebody-drift-coupe.glb'],
['AMALFI 68',0xc7fa35,2600,1.25,'classic-v8-fastback.glb'],
['VOLTA E',0xffa52b,4200,1.35,'electric-sports-saloon.glb'],
['CAPRI V12',0xb8b8c8,5500,1.5,'v12-grand-coupe.glb'],
['RAVELLO TARGA',0x36a89b,6500,1.4,'targa-sports-car.glb'],
['SORRENTO RALLY',0xe8e0c5,7500,1.3,'rally-hatchback.glb'],
['NAPOLI S',0x5c6e91,9000,1.45,'super-saloon.glb'],
['ETNA DRAG',0xc94b30,11000,1.6,'drag-coupe.glb'],
['ISCHIA MINI',0x8bce62,14000,1.25,'pocket-rocket-hatch.glb']
];
let credits=db.get('credits',0),/* ruhiger Modus: unendlich Credits (gespeicherter Kontostand bleibt unverändert) */owned=db.get('owned',[0]),chosen=db.get('chosen',0),best=db.get('best',0),score=0,velocity=0,nitro=100,nitroDisplay=100,steer=0,boost=false,jumpHeight=0,jumpVelocity=0,jumpCooldown=0,jumpTargets=0,playing=false,last=performance.now(),spawn=0,coinTimer=0,gyroBase=null,controlMode=db.get('controlMode','touch'),gyroListening=false,braking=false;
function showCredits(){const t=calmMode?'∞':credits;$('coins').textContent=t;$('wallet').textContent=t}
function pay(n){if(calmMode)return true;if(credits<n)return false;credits-=n;db.set('credits',credits);showCredits();return true}/* ruhiger Modus: alles gratis */
let combo=1,comboTimer=0,comboCount=0,saveMissionT=0,warmUp=0;addEventListener('pagehide',()=>db.set('missionState',missionState));document.addEventListener('visibilitychange',()=>{if(document.hidden)db.set('missionState',missionState)});
let missionState=db.get('missionState',{date:'',overtakes:0,jumps:0,nearMisses:0,coins:0,distance:0});
let upgrades=db.get('upgrades',{});
const dayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
function resetDailyMissions(){
  const today=dayKey();
  if(missionState.date!==today){missionState={date:today,overtakes:0,jumps:0,nearMisses:0,coins:0,distance:0};db.set('missionState',missionState);}
}
resetDailyMissions();
function getUpgrade(car=chosen,key){return (upgrades[car]||{})[key]||0;}
/* FAHRWERTE aus Grundleistung + Tuning-Teilen (src/tuning.js) */let dailyActive=false;const carPhys=()=>physics(cars[chosen][3],dailyActive?{}:(upgrades[chosen]||{}));
/* TAGES-CHALLENGE: Auto + Wetter des Tages nur für das Rennen; danach zurück zu deinem Auto/Wetter (nichts wird gespeichert) */
function enterDaily(){const d=runSys.daily;dailyActive=true;if(chosen!==d.car){chosen=d.car;setPlayerCar(d.car)}atmo.setWeather(d.weather);renderWeather();}
function leaveDaily(){if(!dailyActive)return;dailyActive=false;const own=db.get('chosen',0);if(chosen!==own){chosen=own;setPlayerCar(own)}atmo.setWeather(WEATHERS[db.get('weather','day')]?db.get('weather','day'):'day');renderWeather();}
function saveUpgrades(){db.set('upgrades',upgrades);}

showCredits();$('best').textContent=best;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8ca9bb);scene.fog=new THREE.Fog(0x8ca9bb,85,320);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,600);camera.position.set(0,8.4,18);
/* GRAFIK-STUFEN: AUTO misst im ersten Rennen die FPS und senkt die Stufe bei Bedarf (gespeichert). Kantenglättung wirkt erst nach Neustart. */
const GFX={low:{name:'NIEDRIG',pr:.85,shadow:0,aa:false,spot:false},mid:{name:'MITTEL',pr:1.2,shadow:1024,aa:true,spot:true},high:{name:'HOCH',pr:1.6,shadow:1536,aa:true,spot:true}};
const TOUCH_DEVICE=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;if(TOUCH_DEVICE)document.body.classList.add('touch-device');if(TOUCH_DEVICE)GFX.low.pr=1;let gfxSetting=db.get('gfx','auto');if(!['auto','low','mid','high'].includes(gfxSetting))gfxSetting='auto';
let gfxLevel=gfxSetting==='auto'?(GFX[db.get('gfxAuto','high')]?db.get('gfxAuto','high'):'high'):gfxSetting;/* Handy: Automatik startet höchstens bei MITTEL (HOCH kann man weiter selbst wählen) */if(TOUCH_DEVICE&&gfxSetting==='auto'&&gfxLevel==='high')gfxLevel='mid';
const gfxPR=()=>Math.min(devicePixelRatio||1,GFX[gfxLevel].pr);
const renderer=new THREE.WebGLRenderer({antialias:GFX[gfxLevel].aa,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(gfxPR());renderer.shadowMap.enabled=GFX[gfxLevel].shadow>0;renderer.shadowMap.type=TOUCH_DEVICE?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.domElement.style.width='100vw';renderer.domElement.style.height='100vh';renderer.domElement.style.display='block';$('game').appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xd7e9f5,0x343b32,1.5);scene.add(hemi);let sun=new THREE.DirectionalLight(0xffe7c7,2.4);sun.position.set(-15,25,10);sun.castShadow=GFX[gfxLevel].shadow>0;sun.shadow.mapSize.set(GFX[gfxLevel].shadow||1024,GFX[gfxLevel].shadow||1024);sun.shadow.camera.left=-25;sun.shadow.camera.right=25;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
const mat=(c,r=.65,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),asphalt=mat(0x242a30,.98),white=mat(0xe5e7e6),soil=mat(0x465944),railmat=mat(0x9ca6ad,.35,.7),rubber=mat(0x0b0d10),glass=mat(0x132738,.16,.55);
/* TAGESZEIT & WETTER (setzt nach jeder Karte auf deren Licht auf) */const atmo=createAtmosphere({scene,renderer,sun,hemi,asphalt,camera,sound:{setRain,thunder}});
function asphaltTexture(){let c=document.createElement('canvas');c.width=512;c.height=512;let x=c.getContext('2d');x.fillStyle='#343a40';x.fillRect(0,0,512,512);for(let i=0;i<18000;i++){let v=35+Math.random()*45;x.fillStyle=`rgba(${v},${v},${v},${Math.random()*.22})`;x.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2)}let t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,40);t.colorSpace=THREE.SRGBColorSpace;return t}
asphalt.map=asphaltTexture();asphalt.needsUpdate=true;
let ground=new THREE.Mesh(new THREE.PlaneGeometry(800,800),soil);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.16,-300);scene.add(ground);
let groundMapVisible=true;
function curveX(z){
  return 0;
}

const roadGeometry=new THREE.BufferGeometry();
const roadVertices=[];
const roadIndices=[];

for(let z=-640;z<=20;z+=2){
  const x=curveX(z);
  roadVertices.push(x-8.5,0.015,z,x+8.5,0.015,z);
}

for(let i=0;i<330;i++){
  const a=i*2;
  roadIndices.push(a,a+2,a+1,a+1,a+2,a+3);
}

roadGeometry.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3));
roadGeometry.setIndex(roadIndices);
roadGeometry.computeVertexNormals();

let road=new THREE.Mesh(roadGeometry,asphalt);
road.receiveShadow=true;
scene.add(road);
let trackEdges=[];
for(let z=-638;z<20;z+=4){
  const group=new THREE.Group();
  for(let side of [-1,1]){
    const edge=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,4),white);
    edge.position.set(side*8.6,.02,0);
    group.add(edge);
    const beam=new THREE.Mesh(new THREE.BoxGeometry(.16,.34,4),railmat);
    beam.position.set(side*8.85,.68,0);
    group.add(beam);
    for(let pz of [-1.5,1.5]){
      const post=new THREE.Mesh(new THREE.BoxGeometry(.13,.8,.15),railmat);
      post.position.set(side*8.85,.35,pz);
      group.add(post);
    }
  }
  group.position.set(curveX(z),0,z);
  scene.add(group);
  trackEdges.push(group);
}
/* LEISTUNG (Handy): gleiche Teile (Leitplanken, Randsteine, Fahrbahnstriche) als InstancedMesh zeichnen:
   statt ~1.700 einzelner Draw Calls nur noch eine Handvoll. Geometrie, Material und Position jedes Teils bleiben exakt gleich. */
const _bm=new THREE.Matrix4();
function srcMatrix(m){m.updateMatrix();if(m.parent&&m.parent!==scene){m.parent.updateMatrix();_bm.multiplyMatrices(m.parent.matrix,m.matrix)}else _bm.copy(m.matrix);return _bm}
function batchMeshes(meshes,dynamic){
  const groups=new Map(),out=[];
  for(const m of meshes){const key=m.geometry.type+JSON.stringify(m.geometry.parameters)+'|'+m.material.uuid;let g=groups.get(key);if(!g)groups.set(key,g={geo:m.geometry,mat:m.material,src:[]});g.src.push(m)}
  for(const g of groups.values()){const im=new THREE.InstancedMesh(g.geo,g.mat,g.src.length);im.frustumCulled=false;im.castShadow=g.src[0].castShadow;im.receiveShadow=g.src[0].receiveShadow;if(dynamic)im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.src.forEach((m,i)=>{im.setMatrixAt(i,srcMatrix(m));m.visible=false});im.userData.src=g.src;scene.add(im);out.push(im)}
  return out;
}
function syncBatches(list){for(const im of list){const s=im.userData.src;for(let i=0;i<s.length;i++)im.setMatrixAt(i,srcMatrix(s[i]));im.instanceMatrix.needsUpdate=true}}
{const parts=[];trackEdges.forEach(g=>g.children.forEach(m=>parts.push(m)));batchMeshes(parts,false);trackEdges.forEach(g=>scene.remove(g))}/* Leitplanken stehen fest */
let dashes=[];
for(let z=-640;z<25;z+=13)for(let offset of [-2.83,2.83]){
  let d=new THREE.Mesh(new THREE.BoxGeometry(.14,.025,5.5),white);
  d.position.set(curveX(z)+offset,.03,z);
  d.userData.offset=offset;
  scene.add(d);
  dashes.push(d);
}
const dashBatches=batchMeshes(dashes,true);
// A more sculpted, low-poly-but-proportioned vehicle mesh with hood, fenders, windows, bumpers, mirrors and lights.
function makeCar(color=0xe8edf4,type='car'){let g=new THREE.Group(),truck=type==='truck',van=type==='van',w=truck?2.25:1.9,len=truck?6:van?4.2:3.8;
let body=new THREE.Mesh(new THREE.BoxGeometry(w,truck?1.35:van?1.3:.48,len),mat(color,.27,.48));body.position.y=truck?1.12:van?1:.68;g.add(body);
if(!truck){let hood=new THREE.Mesh(new THREE.BoxGeometry(w*.94,.17,len*.3),mat(color,.24,.5));hood.position.set(0,truck?1.8:1.02,-len*.32);g.add(hood);let cabin=new THREE.Mesh(new THREE.BoxGeometry(w*.76,truck?1.2:.68,len*.43),glass);cabin.position.set(0,truck?1.95:1.16,.08);g.add(cabin);let roof=new THREE.Mesh(new THREE.BoxGeometry(w*.7,.11,len*.3),mat(color,.23,.45));roof.position.set(0,truck?2.57:1.53,.08);g.add(roof);for(let side of [-1,1]){let mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.13,.3),mat(color));mirror.position.set(side*w*.55,1.18,-.35);g.add(mirror)}}else{let cab=new THREE.Mesh(new THREE.BoxGeometry(w*.95,1.45,1.5),glass);cab.position.set(0,1.55,-2.1);g.add(cab)}
let bumper=new THREE.Mesh(new THREE.BoxGeometry(w*1.03,.18,.16),mat(0x20252a,.45,.3));bumper.position.set(0,.46,-len/2-.04);g.add(bumper);
let wheelGeo=new THREE.CylinderGeometry(.39,.39,.24,20);wheelGeo.rotateZ(Math.PI/2);g.userData.wheelPivots=[];for(let side of [-1,1])for(let z of (truck?[-2.2,0,2.2]:[-1.15,1.15])){let pivot=new THREE.Group();pivot.position.set(side*(w/2+.02),.42,z);let tire=new THREE.Mesh(wheelGeo,rubber);tire.castShadow=true;pivot.add(tire);let hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.25,16),mat(0x8d969d,.25,.8));hub.rotation.z=Math.PI/2;pivot.add(hub);g.add(pivot);g.userData.wheelPivots.push(pivot)}
let head=mat(0xfff2d2,.15),tail=mat(0xff1e1e,.18);for(let side of [-1,1]){let l=new THREE.Mesh(new THREE.BoxGeometry(.38,.13,.06),head);l.position.set(side*w*.31,.76,-len/2-.05);g.add(l);let t=new THREE.Mesh(new THREE.BoxGeometry(.35,.13,.06),tail);t.position.set(side*w*.31,.76,len/2+.05);g.add(t)}
g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
function spinVehicleWheels(vehicle,distance){
  if(!vehicle || !distance) return;
  const angle=distance/.39;
  const pivots=vehicle.userData.wheelPivots||[];
  for(const wheel of pivots) wheel.rotation.x+=angle;
  const namedWheels=vehicle.userData.rollingWheels||[];
  for(const wheel of namedWheels) wheel.rotation.x+=angle;
}

let playerLaneX=0;
let player=makeCar(cars[chosen][1]);
player.position.set(curveX(5)+playerLaneX,0,5);
scene.add(player);
attachNitroFlames(player);attachCarLights(player);applyCarStyle(player,(db.get('carStyle',{})||{})[chosen]||{});


const coastLoader=new GLTFLoader();
let coastEnvironment=null;
let coastLoadToken=0;

// Amalfi-GLB wird nur einmal geladen; Ausrichtung/Maßstab/Korridor: siehe src/coastEnvironment.js
let coastGltfPromise=null;
async function loadCoastEnvironment(token){
  try{
    const path=import.meta.env.BASE_URL+'models/environment/amalfi-coast.glb';
    if(!coastGltfPromise){
      console.log("Lade Amalfiküste:",path);
      coastGltfPromise=coastLoader.loadAsync(path).catch(error=>{coastGltfPromise=null;throw error;});
    }
    const gltf=await coastGltfPromise;

    if(token!==coastLoadToken || selectedMap!==0) return;

    const root=buildAmalfiCoast(gltf);
    scene.add(root);
    coastEnvironment=root;
  }catch(error){
    console.error("Fehler beim Laden der Amalfiküste:",error);
  }
}

const carLoader=new GLTFLoader();
const carModelCache=new Map();
let carLoadToken=0;

/* LEISTUNG: Verkehrs- und Polizeiautos zeigen keinen Innenraum/Unterboden (sieht man von oben nicht)
   und nur Karosserie, Scheiben und Reifen werfen Schatten -> deutlich weniger Zeichenaufrufe. Spielerauto/Garage bleiben voll. */
const TRAFFIC_HIDE=/^(Seat.*|Skin|Carpet|Speaker|Pedal|Belt.*|Headliner.*|Screen.*|Screens|Wood|Handle_Cup|Damper|Spring|Under|Chassis|Bolt|Steel|Steel_Dark|Mirror|Wiper|Plate_Back|Rubber|Seal)$/i,TRAFFIC_SHADOW=/^(Paint_.*|Glass.*|Tyre|Sidewall|Tread.*|Carbon|Trim|Dark|Arch)$/i;
function lightenCar(v){v.traverse(o=>{if(!o.isMesh)return;const n=(Array.isArray(o.material)?o.material[0]:o.material)?.name||'';if(TRAFFIC_HIDE.test(n)){o.visible=false;return}o.castShadow=TRAFFIC_SHADOW.test(n);o.receiveShadow=false});return v}
/* Verkehr + Polizei: einmal pro Modell vereinfachen (src/trafficLod.js), danach nur noch kopieren */
const trafficLodCache=new Map();
async function loadTrafficModel(index){
  if(!trafficLodCache.has(index))trafficLodCache.set(index,loadCarModel(index).then(m=>buildTrafficLod(lightenCar(m))).catch(e=>{trafficLodCache.delete(index);throw e}));
  const c=(await trafficLodCache.get(index)).clone(true);
  c.rotation.set(0,Math.PI,0);c.userData.rollingWheels=[];c.traverse(o=>{if(/^Wheel_(FL|FR|RL|RR)$/i.test(o.name))c.userData.rollingWheels.push(o)});
  return c;
}
async function loadCarModel(index){
  if(!carModelCache.has(index)){
    const path=import.meta.env.BASE_URL+'models/cars/'+cars[index][4];
    carModelCache.set(index,carLoader.loadAsync(path).then(gltf=>{
      const model=gltf.scene;model.rotation.y=Math.PI;
      model.updateMatrixWorld(true);
      let bounds=new THREE.Box3().setFromObject(model);
      const size=bounds.getSize(new THREE.Vector3());
      const largest=Math.max(size.x,size.z);
      if(!largest || !Number.isFinite(largest)) throw new Error('Ungültige Modellgröße');
      model.scale.setScalar(4.4/largest);
      model.updateMatrixWorld(true);
      bounds.setFromObject(model);
      const center=bounds.getCenter(new THREE.Vector3());
      model.position.x-=center.x;
      model.position.y-=bounds.min.y;
      model.position.z-=center.z;
      model.updateMatrixWorld(true);
      model.traverse(o=>{
        if(o.isMesh){
          o.castShadow=true;
          o.receiveShadow=true;
          if(o.material){
            const materials=Array.isArray(o.material)?o.material:[o.material];
            materials.forEach(m=>{if(m)m.needsUpdate=true});
          }
        }
      });
      return model;
    }).catch(error=>{
      carModelCache.delete(index);
      throw error;
    }));
  }
  const source=await carModelCache.get(index);
  const clone=source.clone(true);
  /* Drehung eindeutig setzen: beim Kopieren wird 180° sonst oft als X=180°/Z=180° gespeichert (rotation.y = 0!) -> Verkehr stand verkehrt herum */
  clone.rotation.set(0,Math.PI,0);
  clone.userData.carIndex=index;/* für den Werks-Look (garageStyle.js FACTORY) */
  clone.userData.rollingWheels=[];
  clone.traverse(o=>{
    if(o.isMesh){
      o.castShadow=true;
      o.receiveShadow=true;
    }
    if(/^Wheel_(FL|FR|RL|RR)$/i.test(o.name)){
      clone.userData.rollingWheels.push(o);
    }
  });
  return clone;
}

async function setPlayerCar(index){
  const token=++carLoadToken;
  try{
    const model=await loadCarModel(index);
    if(token!==carLoadToken)return;
    const replacement=new THREE.Group();
    replacement.add(model);
    replacement.userData.rollingWheels=model.userData.rollingWheels||[];
    replacement.position.set(curveX(5)+playerLaneX,0,5);
    replacement.rotation.copy(player.rotation);
    const oldPlayer=player;
    scene.add(replacement);
    player=replacement;
    attachNitroFlames(player);attachCarLights(player);applyCarStyle(player,(db.get('carStyle',{})||{})[chosen]||{});
    scene.remove(oldPlayer);
    console.log('Fahrzeug geladen:',cars[index][0]);
  }catch(error){
    console.error('Fehler beim Laden des Fahrzeugs:',cars[index][4],error);
    if(token===carLoadToken)message('Auto konnte nicht geladen werden');
  }
}
setPlayerCar(chosen);
let roadProps=[];
const curbRed=mat(0xd52b32,.72);
const curbWhite=mat(0xf1f1e9,.72),CURB_GEO=new THREE.BoxGeometry(.42,.055,2.5);let curbBatches=[];

for(let z=-640;z<20;z+=5){
  const group=new THREE.Group();
  for(let side of [-1,1]){
    const block=new THREE.Mesh(
      new THREE.BoxGeometry(.42,.055,2.5),
      (Math.floor((z+640)/5)%2===0)?curbRed:curbWhite
    );
    block.position.set(side*8.05,.055,0);
    block.receiveShadow=true;
    group.add(block);
  }
  group.position.z=z;
  scene.add(group);
  roadProps.push(group);
}
function tree(x,z){let group=new THREE.Group(),trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.19,1.7,8),mat(0x60442e));trunk.position.y=.85;group.add(trunk);for(let i=0;i<3;i++){let cone=new THREE.Mesh(new THREE.ConeGeometry(1.05-i*.15,2.4,9),mat([0x234a36,0x2e5c40,0x376a49][i]));cone.position.y=2.1+i*.45;group.add(cone)}group.position.set(x,0,z);scene.add(group);roadProps.push(group)}
function lamp(x,z){let group=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,5,8),railmat);pole.position.y=2.5;group.add(pole);let arm=new THREE.Mesh(new THREE.BoxGeometry(1.5,.08,.08),railmat);arm.position.set(x<0?.7:-.7,4.8,0);group.add(arm);let light=new THREE.Mesh(new THREE.BoxGeometry(.55,.13,.3),mat(0xffedc1,.25));light.position.set(x<0?1.35:-1.35,4.75,0);group.add(light);group.position.set(x,0,z);scene.add(group);roadProps.push(group)}
for(let z=-620;z<15;z+=25){tree(-12-Math.random()*4,z);tree(12+Math.random()*4,z-12);if(z%50===0){lamp(-9,z);lamp(9,z-24)}}

// PREMIUM MOBILE CITY: klassische und moderne Gebaeude
const cityFacadeMaterials = [
  mat(0xc7b9a5,.88), mat(0xb7a99a,.9), mat(0xd0c8b8,.9),
  mat(0x777f87,.72), mat(0x596873,.55,.18),
  mat(0xa5a9a7,.75), mat(0xb58f70,.85)
];
const cityWindowMaterials = [
  new THREE.MeshStandardMaterial({color:0x263b4b,roughness:.28,metalness:.25}),
  new THREE.MeshStandardMaterial({color:0x40596a,roughness:.3,metalness:.2}),
  new THREE.MeshStandardMaterial({color:0xffd99a,emissive:0x6b4218,emissiveIntensity:.22,roughness:.4})
];

function createCityBuilding(side,z){
  const group = new THREE.Group();
  const width = 10 + Math.random()*5;
  const depth = 14 + Math.random()*9;
  const height = 10 + Math.random()*12;
  const modern = Math.random() > .48;
  const facade = cityFacadeMaterials[Math.floor(Math.random()*cityFacadeMaterials.length)];
  const facing = side < 0 ? 1 : -1;
  const frontX = facing*(width/2 + .055);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(width,height,depth),
    facade
  );
  shell.position.y = height/2;
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width+.35,.35,depth+.35),
    mat(modern?0x424d55:0x76685b,.85)
  );
  roof.position.y = height+.16;
  roof.castShadow = true;
  group.add(roof);

  // Fenster als InstancedMesh: viele Details mit wenigen Draw Calls
  const floors = Math.max(2,Math.floor((height-2.5)/2.5));
  const columns = 3;
  const windowGeo = new THREE.BoxGeometry(.09,1.05,1.35);
  const windows = new THREE.InstancedMesh(
    windowGeo,
    cityWindowMaterials[Math.floor(Math.random()*cityWindowMaterials.length)],
    floors*columns
  );
  const dummy = new THREE.Object3D();
  let index = 0;
  for(let floor=0;floor<floors;floor++){
    for(let col=0;col<columns;col++){
      dummy.position.set(
        frontX,
        1.9+floor*2.5,
        (col-1)*(depth*.27)
      );
      dummy.rotation.set(0,0,0);
      dummy.updateMatrix();
      windows.setMatrixAt(index++,dummy.matrix);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  group.add(windows);

  // Erdgeschoss: Schaufenster und Eingang
  const shopGlass = new THREE.Mesh(
    new THREE.BoxGeometry(.1,2.1,depth*.68),
    new THREE.MeshStandardMaterial({
      color:0x263e4b,metalness:.35,roughness:.2,
      emissive:0x17252d,emissiveIntensity:.18
    })
  );
  shopGlass.position.set(frontX,1.25,0);
  group.add(shopGlass);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(.14,2.05,1.05),
    mat(0x343b40,.35,.35)
  );
  door.position.set(frontX+facing*.07,1.2,depth*.31);
  group.add(door);

  // Balkone an klassischen Gebaeuden
  if(!modern){
    const balconyGeo = new THREE.BoxGeometry(.85,.13,1.9);
    const balconyMat = mat(0x777b7c,.65,.25);
    const balconyCount = Math.min(floors,5);
    const balconies = new THREE.InstancedMesh(
      balconyGeo,balconyMat,balconyCount*2
    );
    index = 0;
    for(let floor=1;floor<=balconyCount;floor+=2){
      for(let col of [-1,1]){
        dummy.position.set(
          frontX+facing*.42,
          1.35+floor*2.5,
          col*depth*.2
        );
        dummy.rotation.set(0,0,0);
        dummy.updateMatrix();
        balconies.setMatrixAt(index++,dummy.matrix);
      }
    }
    balconies.count = index;
    balconies.instanceMatrix.needsUpdate = true;
    group.add(balconies);
  }

  // Dezente vertikale Fassadenelemente bei modernen Gebaeuden
  if(modern){
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(.13,height,depth+.12),
      mat(0x89969d,.5,.4)
    );
    trim.position.set(frontX+facing*.09,height/2,0);
    group.add(trim);
  }

  group.position.set(side*(19+Math.random()*4),0,z);
  group.traverse(o=>{
    if(o.isMesh && !o.isInstancedMesh){
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  scene.add(group);
  roadProps.push(group);
}

// Dichte Bebauung auf beiden Strassenseiten
for(let z=-625;z<5;z+=34){
  createCityBuilding(-1,z);
  createCityBuilding(1,z-16);
}


// =====================================================
// FIVE MAP SYSTEM
// =====================================================
const mapNames = [
  "ITALIAN COAST",
  "NEON CITY",
  "GREEN HIGHWAY",
  "DESERT RUN",
  "SNOW MOUNTAINS"
];

let selectedMap = db.get("map", 0);
if (!Number.isInteger(selectedMap) || selectedMap < 0 || selectedMap > 4) selectedMap = 0;
let mapStaticObjects = [];
const USE_LEGACY_COAST_SEA=false;
// Neue Welten (World Kit). Karten ohne Eintrag nutzen weiter buildRebornLandmarks.
const WORLD_BUILDERS={1:buildNeonCity,2:buildGreenHighway,3:buildDesertRun,4:buildSnowMountains};
let worldEnvironment=null;
function setWorldEnvironment(index){
  if(worldEnvironment){scene.remove(worldEnvironment);disposeWorld(worldEnvironment);worldEnvironment=null;}
  const builder=WORLD_BUILDERS[index];
  if(!builder) return;
  try{worldEnvironment=builder();scene.add(worldEnvironment);}
  catch(error){console.error("Fehler beim Aufbau der Welt",index,error);}
}

function addMapProp(object,x,y,z){
  object.position.set(x,y,z);
  object.traverse?.(o=>{
    if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}
  });
  scene.add(object);
  roadProps.push(object);
  return object;
}

function makePalm(x,z){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(
    new THREE.CylinderGeometry(.18,.32,6,8),
    mat(0x806044)
  );
  trunk.position.y=3;
  trunk.rotation.z=-.12;
  g.add(trunk);

  for(let i=0;i<7;i++){
    const leaf=new THREE.Mesh(
      new THREE.ConeGeometry(.38,4.2,6),
      mat(i%2?0x28734a:0x39864d)
    );
    const a=i*Math.PI*2/7;
    leaf.position.set(Math.cos(a)*1.35,5.7,Math.sin(a)*1.35);
    leaf.rotation.z=-Math.cos(a)*.85;
    leaf.rotation.x=Math.sin(a)*.85;
    g.add(leaf);
  }
  addMapProp(g,x,0,z);
}

function makeCactus(x,z){
  const g=new THREE.Group();
  const green=mat(0x36733c,.9);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.32,.4,3.8,8),green);
  stem.position.y=1.9;
  g.add(stem);
  for(const side of [-1,1]){
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,1.5,7),green);
    arm.position.set(side*.55,2.1,0);
    arm.rotation.z=side*-.65;
    g.add(arm);
  }
  addMapProp(g,x,0,z);
}


// REBORN WORLD KIT: große Landmarken und echte Silhouetten pro Welt.
function rbBox(parent,w,h,d,color,x,y,z,metal=.08){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,.72,metal));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function rbGlow(parent,w,h,d,color,x,y,z,power=2){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.3}));m.position.set(x,y,z);parent.add(m);return m}
function rbArch(z,color=0x39dfff){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.8});for(const x of [-9.2,9.2]){const p=new THREE.Mesh(new THREE.BoxGeometry(.32,9,.32),m);p.position.set(x,4.5,0);g.add(p)}const top=new THREE.Mesh(new THREE.BoxGeometry(18.7,.34,.34),m);top.position.y=9;g.add(top);g.position.z=z;addMapProp(g,0,0,z)}
function rbVilla(side,z){const g=new THREE.Group(),base=[0xe7d5b5,0xf1e6d2,0xc9b18d][Math.floor(Math.random()*3)];rbBox(g,10,7,9,base,0,3.5,0);rbBox(g,10.8,.45,9.8,0x9b5140,0,7.2,0);for(let f=0;f<2;f++)for(let c=-1;c<=1;c++){rbBox(g,1.05,1.5,.12,0x31566b,c*2.7,2.2+f*2.5,-4.58);rbBox(g,1.3,.13,.25,0xf2e7d5,c*2.7,1.4+f*2.5,-4.68)}rbBox(g,2.1,2.6,.16,0x604533,0,1.3,-4.65);g.position.set(side*(25+Math.random()*5),0,z);addMapProp(g,g.position.x,0,z)}
function rbCliff(side,z,color=0x8b765f){const g=new THREE.Group();for(let i=0;i<6;i++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(5+Math.random()*5,1),mat(color,.98));r.scale.set(.8+Math.random()*.8,1.2+Math.random()*1.4,1.5+Math.random());r.position.set((Math.random()-.5)*9,r.scale.y*3,(Math.random()-.5)*18);r.rotation.set(Math.random(),Math.random(),Math.random());g.add(r)}g.position.set(side*42,0,z);addMapProp(g,g.position.x,0,z)}
function rbDesertArch(z){const g=new THREE.Group(),stone=mat(0xb77d49,.95);for(const x of [-14,14]){const p=new THREE.Mesh(new THREE.BoxGeometry(4,15,5),stone);p.position.set(x,7.5,0);g.add(p)}const crown=new THREE.Mesh(new THREE.BoxGeometry(32,4.5,5),stone);crown.position.y=15;g.add(crown);g.position.z=z;addMapProp(g,0,0,z)}
function rbPine(x,z){const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,2,7),mat(0x594333));tr.position.y=1;g.add(tr);for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(1.8-i*.27,3.3,7),mat(i===3?0xf1f7fb:0x244638));c.position.y=2.2+i*1.45;g.add(c)}addMapProp(g,x,0,z)}
function rbTunnel(z,night=false){const g=new THREE.Group(),con=mat(night?0x25283e:0x69747c,.85,.15);for(const x of [-9.4,9.4]){const wall=new THREE.Mesh(new THREE.BoxGeometry(2,8,5),con);wall.position.set(x,4,0);g.add(wall)}const roof=new THREE.Mesh(new THREE.BoxGeometry(20,2.2,5),con);roof.position.y=8.2;g.add(roof);for(const x of [-7,7])rbGlow(g,.18,.18,.18,night?0x48dfff:0xffe4a5,x,7.1,0,1.5);g.position.z=z;addMapProp(g,0,0,z)}
function makeTerrain(side,z,color,kind='ridge',width=52,length=105,height=34){
  const g=new THREE.Group(),cols=18,rows=26,verts=[],indices=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
    const u=c/cols,v=r/rows;
    const x=(u-.5)*width;
    const wave=Math.sin(v* Math.PI*3.2 + side*.7)*.16 + Math.sin(v*13.5+x*.09)*.07;
    let profile;
    if(kind==='dune') profile=Math.max(0,Math.sin(u*Math.PI))*Math.max(0,Math.sin(v*Math.PI))*height*(.45+.35*Math.sin(v*5+x*.045));
    else if(kind==='coast') profile=Math.max(0,Math.sin(u*Math.PI))*height*(.45+.3*Math.sin(v*4+x*.06))+Math.max(0,Math.sin(v*8+x*.12))*2.2;
    else profile=Math.max(0,Math.sin(u*Math.PI))*(.58+.42*Math.sin(v*5+x*.055))*height*(.78+wave);
    verts.push(x,profile,(v-.5)*length);
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=r*(cols+1)+c,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.98,flatShading:false}));mesh.receiveShadow=true;mesh.castShadow=true;g.add(mesh);
  g.position.set(side*width*.72,kind==='coast'?-1:0,z);addMapProp(g,g.position.x,0,z);return g;
}
function makeNaturalPine(x,z,s=1,snow=false){
  const g=new THREE.Group(),trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*s,.24*s,2.8*s,7),mat(0x594333,.98));trunk.position.y=1.4*s;g.add(trunk);
  const green=snow?0x203b35:0x244b35;
  for(let i=0;i<5;i++){
    const h=(2.1-i*.17)*s,rad=(1.35-i*.14)*s;
    const crown=new THREE.Mesh(new THREE.ConeGeometry(rad,h,9,2),mat(i%2?green:(snow?0x29483d:0x315b3e),.96));
    crown.position.set((Math.random()-.5)*.22*s,(2.3+i*.72)*s,(Math.random()-.5)*.22*s);crown.rotation.z=(Math.random()-.5)*.08;crown.rotation.x=(Math.random()-.5)*.08;g.add(crown);
    if(snow&&i<3){const cap=new THREE.Mesh(new THREE.ConeGeometry(rad*.78,h*.48,9),mat(0xe8f0f3,.9));cap.position.copy(crown.position);cap.position.y+=h*.18;g.add(cap)}
  }
  g.position.set(x,0,z);addMapProp(g,x,0,z);return g;
}
function makeRoadLight(x,z,night=false){
  const g=new THREE.Group(),metal=mat(night?0x303849:0x657078,.45,.72),pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.09,6.5,8),metal);pole.position.y=3.25;g.add(pole);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,1.8,7),metal);arm.rotation.z=Math.PI/2;arm.position.set(x<0?.75:-.75,6.35,0);g.add(arm);
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(.55,.14,.28),new THREE.MeshStandardMaterial({color:night?0x9eeaff:0xffedc5,emissive:night?0x238dff:0x8d7045,emissiveIntensity:night?1.4:.35}));lamp.position.set(x<0?1.55:-1.55,6.25,0);g.add(lamp);addMapProp(g,x,0,z);
}
// ITALIAN COAST V2: continuous coastal terrain, stratified limestone cliffs,
// terraced Mediterranean village and open sea. Geometry is generated once per map.
function makeCoastBank(side, seaSide=false){
  const cols=48, rows=100, verts=[], indices=[], colors=[];
  const color=new THREE.Color();

  for(let r=0;r<=rows;r++){
    const v=r/rows, z=-650+v*680;

    for(let c=0;c<=cols;c++){
      const u=c/cols;
      const distance=9+u*(seaSide?48:58);
      const broad=Math.sin(v*8.5+u*3.2);
      const detail=Math.sin(v*29+u*17)*.65+
                   Math.sin(v*61-u*23)*.24+
                   Math.sin(v*113+u*41)*.10;
      let h;

      if(seaSide){
        // High Mediterranean cliff, irregular limestone edge and lower shoreline.
        if(u<.48){
          h=2.0+u*5.0+broad*1.1+detail;
        }else if(u<.64){
          const t=(u-.48)/.16;
          h=4.4+t*6.2+broad*1.4+detail;
        }else if(u<.75){
          const t=(u-.64)/.11;
          h=10.6-t*15.0+broad*.8+detail*.65;
        }else{
          h=-4.4-(u-.75)*2.0+broad*.35+detail*.25;
        }

        // Break up the cliff edge without creating giant isolated rocks.
        h+=Math.sin(v*13+u*9)*.55;
        color.setRGB(
          .43+Math.max(0,h)*.012,
          .40+Math.max(0,h)*.010,
          .33+Math.max(0,h)*.009
        );
      }else{
        // Broad green terraces rising inland, with natural variation.
        h=1.1+Math.pow(u,.82)*(14+4.5*Math.sin(v*9+u*4));
        h+=broad*1.8+detail*1.35;
        h+=Math.max(0,Math.sin(v*8+u*2))*1.8;
        h+=Math.sin(u*19+v*37)*.35;

        color.setRGB(
          .30+u*.035+Math.max(0,h)*.002,
          .36+u*.045+Math.max(0,h)*.002,
          .22+u*.018
        );
      }

      verts.push(side*distance,h,z);
      colors.push(color.r,color.g,color.b);
    }
  }

  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      const a=r*(cols+1)+c,b=a+cols+1;
      if(side>0) indices.push(a,a+1,b,b,a+1,b+1);
      else indices.push(a,b,a+1,b,b+1,a+1);
    }
  }

  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh=new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors:true,
      roughness:.97,
      side:THREE.DoubleSide
    })
  );

  mesh.receiveShadow=true;
  mesh.castShadow=true;
  addMapProp(mesh,0,0,0);
}
function makeCypress(x,z,scale=1){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13*scale,.22*scale,5.5*scale,7),mat(0x66513b,.98));trunk.position.y=2.75*scale;g.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(1.05*scale,7.8*scale,9),mat(0x244b3b,.96));crown.position.y=6.3*scale;g.add(crown);
  const crown2=new THREE.Mesh(new THREE.ConeGeometry(.72*scale,5.1*scale,9),mat(0x315b45,.96));crown2.position.y=8.1*scale;g.add(crown2);
  addMapProp(g,x,0,z);
}
function makeCoastVilla(side,z,scale=1){
  const g=new THREE.Group();
  const plaster=[0xe9ddc8,0xd7c3a5,0xf0e7d7,0xcbb79c][Math.floor(Math.random()*4)];
  rbBox(g,8*scale,5.2*scale,7*scale,plaster,0,2.6*scale,0);
  // terracotta roof with visible overhang
  rbBox(g,8.8*scale,.34*scale,7.8*scale,0x9b5140,0,5.35*scale,0);
  for(let f=0;f<2;f++)for(let c=-1;c<=1;c++){
    rbBox(g,1.05*scale,1.35*scale,.12,0x426477,c*2.25*scale,(1.7+f*2.05)*scale,-3.56*scale);
    rbBox(g,1.25*scale,.12,.2,0xf3e8d8,c*2.25*scale,(1.02+f*2.05)*scale,-3.64*scale);
  }
  rbBox(g,1.3*scale,2.3*scale,.14,0x604a38,0,1.15*scale,-3.62*scale);
  // balcony slab and rail
  rbBox(g,8.5*scale,.18*scale,1.05*scale,0xd8c8b0,0,2.9*scale,-4.0*scale);
  for(let x=-3.4;x<=3.5;x+=.55)rbBox(g,.055,.75*scale,.055,0xddd2bd,x*scale,3.35*scale,-4.42*scale,.2);
  g.scale.setScalar(1);g.position.set(side*(26+Math.random()*12),.4,z);g.rotation.y=side<0?.08:-.12;addMapProp(g,g.position.x,0,z);
}
function makeCoastRock(side,z){
  // Small, distant shoreline stones only: keep the road shoulder completely clear.
  const g=new THREE.Group();
  for(let i=0;i<3;i++){
    const rock=new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.1+Math.random()*.8,1),
      mat(i%2?0x9b927f:0x827968,.98)
    );
    rock.scale.set(1.25,.7,1.5);
    rock.position.set((Math.random()-.5)*5,.5+Math.random()*.35,(Math.random()-.5)*7);
    g.add(rock);
  }
  addMapProp(g,side*(34+Math.random()*8),0,z);
}

function buildRebornLandmarks(i){
  if(i===0){
    // Left: olive-green inland terraces. Right: limestone coast dropping to open water.
    makeCoastBank(-1,false);
    makeCoastBank(1,true);
    for(let z=-620;z<0;z+=210){
      makeCoastVilla(-1,z,.9+Math.random()*.22);
      makeCypress(-17-Math.random()*8,z-42,.8+Math.random()*.45);
      makeCypress(-36-Math.random()*8,z-105,.9+Math.random()*.5);
    }
    for(let z=-610;z<0;z+=118){
      makeCoastRock(1,z-25);
      if(z%236===0)makePalm(-19-Math.random()*5,z-45);
    }
  }
  if(i===1){
    for(let z=-620;z<0;z+=90){
      const g=new THREE.Group();
      for(const side of [-1,1]){
        const h=30+Math.random()*42,w=11+Math.random()*10,d=12+Math.random()*9,x=side*(23+Math.random()*7);
        const shell=rbBox(g,w,h,d,side<0?0x202b3c:0x293344,x,h/2,0,.22);
        rbBox(g,w+0.5,.35,d+0.5,0x111b2b,x,h+.17,0,.35);
        const floors=Math.floor(h/4);for(let f=0;f<floors;f++)for(let col=0;col<4;col++){
          const wx=x+(col-1.5)*(w*.19),wy=3+f*3.8;
          rbGlow(g,.12,1.45,.13,Math.random()>.58?0x23b9d5:0xc14e91,wx,wy,-d/2-.08,.45);
        }
        rbGlow(g,w*.65,.28,.25,0x583b9e,x,h*.76,-d/2-.18,1.15);
      }
      addMapProp(g,0,0,z);
      if(z%180===0){makeRoadLight(-10,z-35,true);makeRoadLight(10,z-80,true)}
    }
  }
  if(i===2){
    for(let z=-620;z<0;z+=105){makeTerrain(-1,z,0x36563c,'ridge',62,130,32);makeTerrain(1,z-50,0x456747,'ridge',62,130,28)}
    for(let z=-620;z<0;z+=17){makeNaturalPine(-13-Math.random()*12,z,0.72+Math.random()*.62);makeNaturalPine(13+Math.random()*12,z-8,.72+Math.random()*.62)}
    for(let z=-590;z<0;z+=135){makeRoadLight(-9,z,false);makeRoadLight(9,z-65,false)}
  }
  if(i===3){
    for(let z=-620;z<0;z+=95){makeTerrain(-1,z,0xc39a61,'dune',68,125,17);makeTerrain(1,z-45,0xd0a96e,'dune',68,125,21)}
    for(let z=-610;z<0;z+=37){makeCactus(-14-Math.random()*18,z);makeCactus(14+Math.random()*18,z-19)}
    for(let z=-570;z<0;z+=165){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(5+Math.random()*4,1),mat(0x9c7045,.99));rock.scale.set(1.3,.8,1.8);addMapProp(rock,(Math.random()>.5?1:-1)*(30+Math.random()*18),2,z)}
  }
  if(i===4){
    for(let z=-620;z<0;z+=100){makeTerrain(-1,z,0x718494,'ridge',64,130,38);makeTerrain(1,z-50,0x8496a5,'ridge',64,130,34)}
    for(let z=-620;z<0;z+=18){makeNaturalPine(-13-Math.random()*13,z,.75+Math.random()*.6,true);makeNaturalPine(13+Math.random()*13,z-9,.75+Math.random()*.6,true)}
    for(let z=-600;z<0;z+=125){const snowbank=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat(0xe6eef2,.96));snowbank.scale.set(15,2.4,24);addMapProp(snowbank,-28,0,z)}
  }
}

function applyMap(index){
  index=Math.max(0,Math.min(4,index));
  selectedMap=index;
  db.set("map",index);
  ground.visible=index!==0&&!WORLD_BUILDERS[index];
  coastLoadToken++;
  if(coastEnvironment){
    scene.remove(coastEnvironment);
    coastEnvironment=null;
  }


  roadProps.forEach(o=>scene.remove(o));
  roadProps.length=0;
  mapStaticObjects.forEach(o=>scene.remove(o));
  mapStaticObjects.length=0;

  const settings=[
    {sky:0xf2d6bb,soil:0x8c9b62,road:0x242a30,sun:0xffd3a0,power:2.7,near:140,far:560,fog:0xf2d6bb},
    {sky:NEON_HORIZON,soil:0x171827,road:0x171923,sun:0x8a8cff,power:.65,near:90,far:540,fog:NEON_HORIZON},
    {sky:GREEN_HORIZON,soil:0x42633b,road:0x292e30,sun:0xfff0d5,power:2.5,near:140,far:560,fog:GREEN_HORIZON},
    {sky:DESERT_HORIZON,soil:0xc69b5d,road:0x51443a,sun:0xffc183,power:2.6,near:140,far:560,fog:DESERT_HORIZON},
    {sky:SNOW_HORIZON,soil:0xd5e0e7,road:0x414b54,sun:0xf1f5ff,power:2.1,near:120,far:560,fog:SNOW_HORIZON}
  ];
  const cfg=settings[index];

  scene.background=new THREE.Color(cfg.sky);
  scene.fog=new THREE.Fog(cfg.fog,cfg.near,cfg.far);
  renderer.toneMappingExposure=index===1?1.55:index===3?1.28:1.2;
  soil.color.setHex(cfg.soil);
  asphalt.color.setHex(cfg.road);
  sun.color.setHex(cfg.sun);
  sun.intensity=cfg.power;
  atmo.reapply(index);

  // Straßenrand auf jeder Map
  const curbBlocks=[];
  for(let z=-640;z<20;z+=5){
    const group=new THREE.Group();
    for(const side of [-1,1]){
      const block=new THREE.Mesh(
        CURB_GEO,
        (Math.floor((z+640)/5)%2===0)?curbRed:curbWhite
      );
      block.position.set(side*8.05,.055,0);
      group.add(block);curbBlocks.push(block);
    }
    group.position.z=z;
    scene.add(group);
    roadProps.push(group);
  }
  curbBatches.forEach(b=>scene.remove(b));curbBatches=batchMeshes(curbBlocks,true);/* Randsteine: 2 statt 264 Draw Calls */

  if(index===0){
    loadCoastEnvironment(coastLoadToken);
    // Altes Meer + Headlands: deaktiviert (nicht gelöscht). Neues Meer kommt aus src/coastEnvironment.js.
    if(USE_LEGACY_COAST_SEA){
    // One broad sea plane beyond the right-hand coastal cliff.
    const seaMat=new THREE.MeshStandardMaterial({color:0x087eaa,roughness:.24,metalness:.12});
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(520,1000,1,1),seaMat);
    sea.rotation.x=-Math.PI/2;
    sea.position.set(320,-.12,-310);
    scene.add(sea);mapStaticObjects.push(sea);
    // Distant hazy headlands create a real coastline horizon.
    for(let z=-650;z<0;z+=240){
      const headland=new THREE.Mesh(new THREE.DodecahedronGeometry(13+Math.random()*5,2),mat(0x78816e,.98));
      headland.scale.set(2.6,.85,1.8);headland.position.set(105+Math.random()*20,8,z-80);
      addMapProp(headland,headland.position.x,headland.position.y,headland.position.z);
    }
    }
  }

  if(index===1&&!WORLD_BUILDERS[1]){
    // NEON CITY: Nacht, Hochhäuser und leuchtende Neonflächen
    for(let z=-620;z<0;z+=155){createCityBuilding(-1,z);createCityBuilding(1,z-75);}
  }

  if(index===2){
    // GREEN HIGHWAY: Wälder und Berge
  }

  if(index===3){
    // DESERT RUN: Sanddünen und Kakteen
  }

  if(index===4){
    // SNOW MOUNTAINS: Berge, Tannen und Schnee
  }

  setWorldEnvironment(index);
  if(index!==0&&!WORLD_BUILDERS[index]) buildRebornLandmarks(index);

  const cards=mapScreen.querySelectorAll("[data-map]");
  cards.forEach(card=>{
    card.classList.toggle("selected",Number(card.dataset.map)===index);
  });

  message("MAP: "+mapNames[index]);const mapNameEl=document.getElementById("mapName");if(mapNameEl)mapNameEl.textContent=mapNames[index];
}

// Map-Auswahlmenü
/* MENÜ-SYSTEM: Kacheln/Chips stehen in index.html; hier nur verbunden */
const mapButton=$("maps");

const mapScreen=document.createElement("div");
mapScreen.id="mapScreen";
mapScreen.className="screen hidden";
mapScreen.innerHTML=`
  <section class="map-panel reborn-map-panel">
    <button class="x" id="closeMaps">×</button>
    <label>SELECT YOUR DESTINATION / WORLD TOUR</label>
    <h2>CHOOSE YOUR <em>WORLD.</em></h2>
    <p class="map-intro">Fünf deutlich unterschiedliche Welten mit eigener Atmosphäre und Landmarken.</p>
    <div class="map-grid reborn-map-grid">
      <button data-map="0" class="map-coast"><b>01 / SUNSET DRIVE</b><strong>ITALIAN COAST</strong><small>Amalfiküste · Villen · Klippen · Meer</small><i>EXPLORE WORLD ↗</i></button>
      <button data-map="1" class="map-neon"><b>02 / AFTER DARK</b><strong>NEON TOKYO</strong><small>Megacity · Neon · Skyline · Tunnel</small><i>EXPLORE WORLD ↗</i></button>
      <button data-map="2" class="map-green"><b>03 / WILD COUNTRY</b><strong>ALPINE RUN</strong><small>Wälder · Felswände · Bergtunnel</small><i>EXPLORE WORLD ↗</i></button>
      <button data-map="3" class="map-desert"><b>04 / DUST DEVIL</b><strong>DESERT STORM</strong><small>Canyons · Felsbögen · Sandwüste</small><i>EXPLORE WORLD ↗</i></button>
      <button data-map="4" class="map-snow"><b>05 / FROZEN PEAK</b><strong>SNOW MOUNTAINS</strong><small>Schneewälder · Felsmassive · Tunnel</small><i>EXPLORE WORLD ↗</i></button>
    </div>
  </section>`;
$("hud").appendChild(mapScreen);
const careerButton=$('career');
const careerScreen=document.createElement('div');
careerScreen.className='screen hidden';careerScreen.id='careerScreen';
careerScreen.innerHTML='<section class="feature-panel"><button class="x" id="closeCareer">×</button><label>CAREER / CHALLENGES</label><h2>KARRIERE</h2><h3 class="sub">TAGESBONUS</h3><p id="dailyText"></p><button class="go" id="claimDaily">BELOHNUNG ABHOLEN</button><h3 class="sub">TAGESMISSIONEN</h3><div id="missionList"></div><p class="muted">Missionen und Bonus erneuern sich täglich. Fortschritt wird lokal gespeichert.</p></section>';
$("hud").appendChild(careerScreen);
const dailyScreen=document.createElement('div');
dailyScreen.className='screen hidden';dailyScreen.id='dailyScreen';
dailyScreen.innerHTML='<section class="feature-panel"><button class="x" id="closeDaily">×</button></section>';/* Tagesbonus steht jetzt im Karriere-Fenster */
$("hud").appendChild(dailyScreen);
careerButton.onclick=()=>{renderMissions();careerScreen.classList.remove('hidden');};
const closeCareerScreen=()=>{careerScreen.classList.add('hidden');careerScreen.style.setProperty('display','none','important');careerScreen.setAttribute('aria-hidden','true');};
const openCareerScreen=()=>{renderMissions();renderDaily();careerScreen.style.removeProperty('display');careerScreen.classList.remove('hidden');careerScreen.setAttribute('aria-hidden','false');};
careerButton.onclick=openCareerScreen;
careerScreen.querySelector('#closeCareer').addEventListener('click',(event)=>{event.preventDefault();event.stopPropagation();closeCareerScreen();});
document.addEventListener('click',(event)=>{if(event.target.closest?.('#closeCareer')){event.preventDefault();event.stopImmediatePropagation();closeCareerScreen();}else if(event.target===careerScreen){closeCareerScreen();}},{capture:true});
document.addEventListener('keydown',(event)=>{if(event.key==='Escape'&&!careerScreen.classList.contains('hidden')){event.preventDefault();closeCareerScreen();}},true);
const closeDailyReward=()=>{
  dailyScreen.classList.add('hidden');
  dailyScreen.style.setProperty('display','none','important');
  dailyScreen.setAttribute('aria-hidden','true');
};
const openDailyReward=()=>{
  renderDaily();
  dailyScreen.style.removeProperty('display');
  dailyScreen.classList.remove('hidden');
  dailyScreen.setAttribute('aria-hidden','false');
};

// Capture clicks before any game/canvas handlers. This also works if a child
// element or another overlay interferes with ordinary bubbling handlers.
document.addEventListener('click',(event)=>{
  const close=event.target.closest?.('#closeDaily');
  const backdrop=event.target===dailyScreen;
  if(close||backdrop){event.preventDefault();event.stopImmediatePropagation();closeDailyReward();}
},{capture:true});
document.addEventListener('keydown',(event)=>{
  if(event.key==='Escape'&&!dailyScreen.classList.contains('hidden')){event.preventDefault();closeDailyReward();}
},true);


mapButton.onclick=()=>mapScreen.classList.remove("hidden");
mapScreen.querySelector("#closeMaps").onclick=()=>mapScreen.classList.add("hidden");
mapScreen.querySelectorAll("[data-map]").forEach(card=>{
  card.onclick=()=>{
    if(calmMode&&Number(card.dataset.map)===CALM_LOCKED_MAP){message('🔒 NEON TOKYO IST IM RUHIGEN MODUS GESPERRT');return;}/* Neon-Licht/Flackern: zu viele Reize */
    applyMap(Number(card.dataset.map));
    mapScreen.classList.add("hidden");
  };
});

applyMap(selectedMap);

let traffic=[],coins=[],trafficLoading=0,survivalTime=0;
/* Verkehr bewegt sich echt relativ zur Straße: Autos in gleicher Richtung fahren vorwärts (früher ×1,8 -> sie rollten rückwärts auf dich zu) */
const TRAFFIC_K=1;
// POLIZEI: eigenes Modul, Sirene stummschaltbar (gespeichert unter trv_sirenMuted)
let sirenMuted=!!db.get('soundMuted',db.get('sirenMuted',false));setMuted(sirenMuted);
const police=createPoliceSystem({trafficK:TRAFFIC_K,scene,loadCarModel:loadTrafficModel,message,isMuted:()=>false,onEvent:e=>{if(e==='star')sfx.starUp();else if(e==='roadblock'||e==='interceptor'||e==='ram')sfx.warning();else if(e==='rammed')sfx.land()},onReward:(amount,label)=>awardCredits(amount,label),spinWheels:(v,d)=>spinVehicleWheels(v,d)});
const garageStage=createGarageStage(scene);
const runSys=createRunSystem({db,award:(a,l)=>awardCredits(a,l),message,sfx,addScore:n=>{score+=n},carNames:cars.map(c=>c[0])});
function endRun(title,text){if(/BUSTED/.test(title))sfx.busted();else if(/TIME/.test(title))sfx.escaped();else sfx.crash();score=runSys.finalScore(score);/* Sprint: Punkte aus der Zielzeit */const res=runSys.finish(score,title);if(res){$('results').innerHTML=res;$('results').classList.remove('hidden');}playing=false;best=Math.max(best,Math.floor(score));db.set('best',best);$('best').textContent=best;$('menu').classList.remove('hidden');$('menu').querySelector('h1').innerHTML=title;$('menu').querySelector('p').textContent=text+' · Score: '+Math.floor(score);$('start').textContent='NOCHMAL FAHREN';leaveDaily();}
/* VERKEHR-POOL: entfernte Autos werden wiederverwendet statt jedes Mal neu kopiert */
const trafficPool=new Map(),TRAFFIC_KEYS=['lane','targetLane','behavior','aiTimer','v','overtaken','nearMiss','jumped','queued','laneChanger','twoWay','pendingLane','signalT','brakeT'];
function releaseTraffic(v){scene.remove(v);const i=v.userData.modelIndex;if(i===undefined)return;let p=trafficPool.get(i);if(!p)trafficPool.set(i,p=[]);if(p.length<4)p.push(v)}
/* VERKEHRSFARBEN: helle, gut sichtbare Lacke statt der Originalfarben (kein Schwarz/Dunkel mehr, das man nicht sieht) */
const TRAFFIC_COLORS=[0xf4f4f2,0xc9ced6,0xd8232a,0xffc21a,0xff7a1a,0x3fa9ff,0x2fbf71,0xff5fa8,0x22d3e6,0x9b8cff,0xe8dcc0,0x8fe03a];
const trafficPaintCache=new Map();
function mainPaintName(v){/* Hauptlack = Lack-Material mit der größten Fläche (beim Drag-Coupé ist das z. B. Paint_Black) */
  if(v.userData.mainPaint!==undefined)return v.userData.mainPaint;const cnt={};
  v.traverse(o=>{if(!o.isMesh)return;const ms=o.userData.origMats||(Array.isArray(o.material)?o.material:[o.material]);const n=(o.geometry.index||o.geometry.attributes.position).count;
    if(o.geometry.groups.length&&ms.length>1)o.geometry.groups.forEach(g=>{const m=ms[g.materialIndex];if(m&&/^paint/i.test(m.name||''))cnt[m.name]=(cnt[m.name]||0)+g.count});
    else{const m=ms[0];if(m&&/^paint/i.test(m.name||''))cnt[m.name]=(cnt[m.name]||0)+n}});
  let best=null,bc=-1;for(const k in cnt)if(cnt[k]>bc){bc=cnt[k];best=k}return v.userData.mainPaint=best}
function paintTraffic(v){const c=TRAFFIC_COLORS[Math.floor(Math.random()*TRAFFIC_COLORS.length)];const main=mainPaintName(v);
  v.traverse(o=>{if(!o.isMesh||!o.material)return;const arr=Array.isArray(o.material);if(!o.userData.origMats)o.userData.origMats=arr?o.material.slice():[o.material];let ch=false;
    const next=o.userData.origMats.map(m=>{if(!m||m.name!==main)return m;const k=m.uuid+'|'+c;let n=trafficPaintCache.get(k);
      if(!n){n=m.clone();n.color.setHex(c);if(n.metalness!==undefined)n.metalness=Math.min(n.metalness,.55);if(n.roughness!==undefined)n.roughness=Math.max(n.roughness,.25);trafficPaintCache.set(k,n)}ch=true;return n});
    if(ch)o.material=arr?next:next[0]})}
async function getTrafficCar(i){const p=trafficPool.get(i);let v=p&&p.pop();if(!v){v=await loadTrafficModel(i);v.userData.modelIndex=i;v.userData.baseScale=v.scale.x;v.userData.baseRotY=v.rotation.y;attachCarLights(v)}if(v.userData.carLights)v.userData.carLights.userData.blinkDir=null;
  paintTraffic(v);v.scale.setScalar(v.userData.baseScale);v.rotation.set(0,v.userData.baseRotY,0);v.position.y=0;v.visible=true;TRAFFIC_KEYS.forEach(k=>delete v.userData[k]);return v}
/* VORLADEN: alle Automodelle im Hintergrund laden, Texturen hochladen und Shader übersetzen -> kein Hänger, wenn ein Autotyp zum ersten Mal auftaucht */
const warmedModels=new Set(),nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>r())),pause=ms=>new Promise(r=>setTimeout(r,ms));
async function warmModel(i){if(warmedModels.has(i))return;warmedModels.add(i);try{const v=await getTrafficCar(i);const tex=new Set();v.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m)for(const k in m){const x=m[k];if(x&&x.isTexture)tex.add(x)}})});
  for(const t of tex){renderer.initTexture(t);await nextFrame()}
  v.position.set(0,-300,0);scene.add(v);try{await renderer.compileAsync(v,camera,scene)}catch(e){}releaseTraffic(v)}catch(e){warmedModels.delete(i)}}
(async()=>{await pause(1200);const order=[...cars.keys()].sort((a,b)=>(a===chosen)-(b===chosen));for(const i of order){await warmModel(i);await pause(200)}})();
async function addTraffic(){
  const maxTraffic=Math.min(TOUCH_DEVICE?16:22,9+Math.floor(survivalTime/18));/* Handy: höchstens 16 wie bisher (Leistung) *//* gleiche Richtung: Autos bleiben länger im Bild -> mehr gleichzeitig */
  if(traffic.length+trafficLoading>=maxTraffic||trafficLoading>=2)return;
  trafficLoading++;
  try{
    let lane=[-4.8,0,4.8][Math.floor(Math.random()*3)];
    /* nie eine Wand aus drei Autos: liegen beim Startpunkt schon zwei Spuren belegt, in eine davon einreihen (eine Spur bleibt frei) */
    if(runSys.trafficDir==='oncoming'||calmMode){const busy=new Set(traffic.filter(o=>Math.abs(o.position.z+225)<(runSys.trafficDir==='oncoming'?45:30)).map(o=>o.userData.targetLane));if(busy.size>=2&&!busy.has(lane))lane=[...busy][Math.floor(Math.random()*busy.size)];}
    const index=Math.floor(Math.random()*cars.length);
    const v=await getTrafficCar(index);

    if(!playing){releaseTraffic(v);return;}

    v.scale.multiplyScalar(.88+Math.random()*.10);
    /* Das Modell zeigt nach dem Laden schon in Fahrtrichtung (Nase -z): Verkehr in gleicher Richtung zeigt dir das Heck */
    const roll=Math.random();
    /* GEGENVERKEHR: alle Autos kommen dir in allen drei Spuren entgegen (Front zu dir) und bleiben in ihrer Spur */
    const twoWay=runSys.trafficDir==='oncoming';
    const behavior=twoWay?'oncoming':roll<.42?'lane-changer':roll<.67?'blocker':'cruiser';
    v.userData.laneChanger=behavior!=='oncoming';v.userData.twoWay=twoWay;/* Gegenverkehr bleibt in seiner Spur */
    v.userData.lane=lane;
    v.userData.targetLane=lane;
    v.userData.behavior=behavior;
    v.userData.aiTimer=(2+Math.random()*3)*(calmMode?1.6:1);/* ruhiger Modus: seltener Spurwechsel */
    v.userData.v=behavior==='oncoming'?-(calmMode?45+Math.random()*25:70+Math.random()*45):behavior==='blocker'?(38+Math.random()*14):(55+Math.random()*40);/* echte km/h auf der Straße */
    v.userData.overtaken=false;
    if(behavior==='blocker')v.scale.multiplyScalar(1.12);
    if(behavior==='oncoming')v.rotation.y+=Math.PI;/* Gegenverkehr: Front zu dir */
    v.position.set(curveX(-225)+lane,0,-225);

    scene.add(v);
    traffic.push(v);
  }catch(error){
    console.error('Verkehrsauto konnte nicht geladen werden:',error);
  }finally{
    trafficLoading--;
  }
}
function addCoin(){let c=new THREE.Mesh(new THREE.TorusGeometry(.43,.12,12,24),mat(0xffc943,.22,.75));c.rotation.y=Math.PI/2;c.userData.lane=[-4.8,0,4.8][Math.floor(Math.random()*3)];c.position.set(curveX(-220)+c.userData.lane,1.3,-220);scene.add(c);coins.push(c)}
function message(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1300)}
const missionDefs=[
  ['overtakes','Überhole 10 Fahrzeuge',10,180],
  ['jumps','Springe über 3 Fahrzeuge',3,220],
  ['nearMisses','Schaffe 5 Near Misses',5,200],
  ['coins','Sammle 5 Coins',5,250],
  ['distance','Fahre 5 km',5000,300]
];
function renderMissions(){
  resetDailyMissions();
  $('missionList').innerHTML=missionDefs.map(([key,label,target,reward])=>{
    const value=Math.min(target,missionState[key]||0),done=value>=target;
    return `<div class="mission"><div><b>${label}</b><small>${value}/${target} · ${reward} CR</small></div><div class="mission-track"><i style="width:${value/target*100}%"></i></div><strong>${done?'✓':'IN ARBEIT'}</strong></div>`;
  }).join('');
}
function renderDaily(){
  const today=dayKey(),claimed=db.get('dailyClaimed',''),streak=Number(db.get('dailyStreak',0))||0;
  const button=$('claimDaily');
  const alreadyClaimed=claimed===today;
  $('dailyText').textContent=alreadyClaimed?'Deine Tagesbelohnung wurde bereits abgeholt. Komm morgen wieder!':`Tag ${streak+1} · Deine nächste Belohnung: ${250+Math.min(streak,6)*100} Credits.`;
  button.disabled=alreadyClaimed;
  button.textContent=alreadyClaimed?'BEREITS ABGEHOLT':'BELOHNUNG ABHOLEN';
  button.setAttribute('aria-disabled',String(alreadyClaimed));
}
// Daily reward: deliberately independent from awardCredits/localStorage success,
// so a blocked browser storage API can never make the button appear dead.
$('claimDaily').addEventListener('click',()=>{
  const button=$('claimDaily');
  if(button.disabled)return;
  const today=dayKey();
  if(db.get('dailyClaimed','')===today){renderDaily();return;}
  const lastDay=db.get('dailyLastDay','');
  let streak=Number(db.get('dailyStreak',0))||0;
  const yesterdayDate=new Date();yesterdayDate.setDate(yesterdayDate.getDate()-1);
  const yesterday=`${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth()+1).padStart(2,'0')}-${String(yesterdayDate.getDate()).padStart(2,'0')}`;
  streak=lastDay===yesterday?(streak%7)+1:1;
  const reward=250+(streak-1)*100;
  // Update the visible game state first; persistence is best-effort.
  credits+=reward;
  showCredits();
  $('dailyText').textContent=`GESCHAFFT! Du hast ${reward} Credits erhalten. Komm morgen wieder!`;
  button.disabled=true;
  button.textContent='BELOHNUNG ABGEHOLT ✓';
  try{
    db.set('credits',credits);
    db.set('dailyStreak',streak);
    db.set('dailyLastDay',today);
    db.set('dailyClaimed',today);
  }catch(error){
    console.warn('Daily Reward konnte nicht dauerhaft gespeichert werden:',error);
    message('Belohnung gutgeschrieben – Speicherung im Browser blockiert');
  }
  message('DAILY REWARD  +'+reward+' CREDITS');
});
function renderTuning(){
  const defs=[['engine','MOTOR',350],['nitro','NITRO',300],['handling','HANDLING',275],['brakes','BREMSEN',250]];
  $('tuningList').innerHTML=defs.map(([key,label,base])=>{
    const level=getUpgrade(chosen,key),cost=base*(level+1);
    return `<div class="upgrade"><span><b>${label}</b><small>LEVEL ${level}/5</small></span><button data-upgrade="${key}" ${level>=5?'disabled':''}>${level>=5?'MAX':cost+' CR'}</button></div>`;
  }).join('');
  $('tuningList').querySelectorAll('[data-upgrade]').forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.upgrade,level=getUpgrade(chosen,key),base={engine:350,nitro:300,handling:275,brakes:250}[key],cost=base*(level+1);
    if(level>=5)return;
    if(!pay(cost)){message('Nicht genug Credits');return;}
   upgrades[chosen]=upgrades[chosen]||{};upgrades[chosen][key]=level+1;saveUpgrades();db.set('credits',credits);
    showCredits();renderTuning();message(labelForUpgrade(key)+' VERBESSERT');if(typeof showroom!=='undefined')showroom.refresh();
  });
}
function labelForUpgrade(key){return ({engine:'MOTOR',nitro:'NITRO',handling:'HANDLING',brakes:'BREMSEN'})[key]||key;}

function renderGarage(){$('cars').innerHTML='';cars.forEach((c,i)=>{let d=document.createElement('div');d.className='car'+(i===chosen?' active':'');d.innerHTML=`<div class="swatch" style="background:linear-gradient(130deg,#${c[1].toString(16)},#101723)"></div><b>${c[0]}</b><small>POWER × ${c[3].toFixed(2)}</small><button>${owned.includes(i)?(i===chosen?'SELECTED':'SELECT'):c[2]+' CREDITS'}</button>`;d.querySelector('button').onclick=()=>{if(owned.includes(i)){chosen=i;db.set('chosen',i);setPlayerCar(i);$('carname').textContent=c[0];renderGarage();renderTuning();renderCustoms()}else if(pay(c[2])){owned.push(i);db.set('credits',credits);db.set('owned',owned);showCredits();renderGarage();renderTuning()}else message('Nicht genug Credits')};$('cars').append(d)})}
/* SHOWROOM-GARAGE: eigene 3D-Halle mit Autoauswahl, optischem und Leistungs-Tuning */
const showroom=createShowroom({renderer,cars,loadCarModel,db,getUpgrade,message,sfx,
  getLevels:i=>Object.assign({},upgrades[i]||{}),setLevels:(i,lv)=>{upgrades[i]=Object.assign({},lv);saveUpgrades()},
  credits:()=>calmMode?Infinity:credits,
  spend:n=>pay(n),
  isOwned:i=>owned.includes(i),
  buyCar:i=>{if(!pay(cars[i][2]))return false;owned.push(i);db.set('credits',credits);db.set('owned',owned);showCredits();return true},
  chosen:()=>chosen,
  choose:i=>{chosen=i;db.set('chosen',i);setPlayerCar(i);$('carname').textContent=cars[i][0]},
  onStyleChanged:(i,st)=>{if(i===chosen)applyCarStyle(player,st)},
  onClose:()=>openGarage(false)});
function openGarage(v,mode='garage'){showroom.setOpen(v,mode);$('garageScreen').classList.add('hidden');$('menu').classList.toggle('hidden',v);$('carname').textContent=cars[chosen][0]}
$('garage').onclick=()=>openGarage(true,'garage');$('shop').onclick=()=>openGarage(true,'shop');$('chipCar').onclick=()=>openGarage(true,'garage');$('chipMap').onclick=()=>mapScreen.classList.remove('hidden');
/* Alle Unterfenster gleich: "← ZURÜCK" oben links */document.querySelectorAll('.screen section > .x').forEach(b=>b.textContent='← ZURÜCK');$('closeGarage').onclick=()=>openGarage(false);
/* LACK & FELGEN: gekaufte Varianten gelten für alle Autos; Auswahl je Auto */
function renderCustoms(){
  const style=db.get('carStyle',{})||{},own=db.get('customsOwned',{})||{},cur=style[chosen]||{};
  const row=(list,key,prefix)=>list.map((p,i)=>{const have=i===0||own[prefix+i],sel=(cur[key]||0)===i;
    const sw=p.color!==undefined?'#'+p.color.toString(16).padStart(6,'0'):'linear-gradient(135deg,#888,#222)';
    return `<button class="sw${sel?' sel':''}" data-k="${key}" data-i="${i}" title="${p.name}"><i style="background:${sw}"></i><span>${p.name}</span><small>${sel?'AKTIV':have?'BESITZ':p.price+' CR'}</small></button>`}).join('');
  $('paintList').innerHTML=row(PAINTS,'paint','p');$('rimList').innerHTML=row(RIMS,'rim','r');
  document.querySelectorAll('#paintList .sw,#rimList .sw').forEach(b=>b.onclick=()=>{
    const key=b.dataset.k,i=+b.dataset.i,list=key==='paint'?PAINTS:RIMS,id=(key==='paint'?'p':'r')+i,own=db.get('customsOwned',{})||{};
    if(i>0&&!own[id]){if(!pay(list[i].price)){message('Nicht genug Credits');return;}db.set('credits',credits);own[id]=true;db.set('customsOwned',own);showCredits();message(list[i].name+' GEKAUFT');}
    const st=db.get('carStyle',{})||{};st[chosen]=Object.assign({},st[chosen],{[key]:i});db.set('carStyle',st);applyCarStyle(player,st[chosen]);renderCustoms();});
}
function jump(){if(!playing||jumpCooldown>0||jumpHeight>0||jumpVelocity>0)return;jumpVelocity=17.5;jumpCooldown=1.2;jumpTargets=0;sfx.jump();message('JUMP!')}
/* RUHIGER MODUS: weniger Licht-Reize, langsameres Spiel, ×1,5 Credits, 3 Schutzschilde pro Rennen */
let shieldT=0;const CALM_SPEED=.8,CALM_STEER=.75,CALM_TRAFFIC=1.4,CALM_CREDITS=1.5,CALM_LOCKED_MAP=1;
function start(){unlockAudio();sfx.start();score=0;gyroBase=null;tiltTarget=0;/* Haltung beim Start = Mitte */shieldT=0;velocity=0;nitro=100;nitroDisplay=100;survivalTime=0;spawn=0;combo=1;comboCount=0;comboTimer=0;missionState.distance=missionState.distance||0;jumpHeight=0;jumpVelocity=0;jumpCooldown=0;jumpTargets=0;player.position.y=0;traffic.forEach(x=>releaseTraffic(x));traffic=[];if(runSys.mode==='daily')enterDaily();else leaveDaily();police.reset();runSys.start();$('results').classList.add('hidden');if(runSys.mode==='pursuit')police.setStartHeat(56);coins.forEach(x=>scene.remove(x));coins=[];playing=true;$('menu').classList.add('hidden');$('garageScreen').classList.add('hidden');document.body.classList.remove('garage-3d');garageStage.setOpen(false)}
$('start').onclick=start;
function renderMute(){$('mute').textContent=sirenMuted?'🔇':'🔊';$('mute').title=sirenMuted?'Sound aus':'Sound an'}
$('mute').onclick=()=>{sirenMuted=!sirenMuted;db.set('soundMuted',sirenMuted);setMuted(sirenMuted);unlockAudio();renderMute()};renderMute();
document.addEventListener('visibilitychange',()=>suspendAudio(document.hidden));
/* Menü-Klicks (nicht die Fahr-Knöpfe) + Audio beim ersten Antippen freischalten */let musicEnabled=db.get('music',true)!==false;setMusicEnabled(musicEnabled);
document.addEventListener('pointerdown',e=>{unlockAudio();startMusic();const b=e.target.closest&&e.target.closest('button');if(b&&!b.closest('.controls'))sfx.click()},true);
$('pause').onclick=()=>{if(playing){playing=false;leaveDaily();$('menu').classList.remove('hidden')}else start()};
function steerSet(v){steer=v}for(let [id,n] of [['left',-1],['right',1]]){$(id).onpointerdown=e=>{e.preventDefault();steerSet(n)};$(id).onpointerup=()=>steerSet(0);$(id).onpointercancel=()=>steerSet(0)}/* TOUCH-KNÖPFE: Finger festhalten (Pointer-Capture), Markieren/Kontextmenü verhindern, bei Abbruch immer loslassen */
function holdButton(id,on,off){const b=$(id);b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}on()};const end=()=>off();b.onpointerup=end;b.onpointercancel=end;b.onlostpointercapture=end;b.oncontextmenu=e=>e.preventDefault()}
holdButton('boost',()=>{boost=true},()=>{boost=false});
holdButton('left',()=>steerSet(-1),()=>steerSet(0));holdButton('right',()=>steerSet(1),()=>steerSet(0));
addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='s'||e.key==='S')braking=true;if(['ArrowLeft','a','A'].includes(e.key))steerSet(-1);if(['ArrowRight','d','D'].includes(e.key))steerSet(1);if(e.key==='Shift')boost=true;if(e.code==='Space'){e.preventDefault();jump()}});$('jump').onpointerdown=e=>{e.preventDefault();jump()};$('jump').oncontextmenu=e=>e.preventDefault();
/* Im Spiel nie Text markieren oder Kontextmenü (langes Drücken) öffnen */document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('selectstart',e=>e.preventDefault());addEventListener('keyup',e=>{if(e.key==='ArrowDown'||e.key==='s'||e.key==='S')braking=false;if(['ArrowLeft','ArrowRight','a','A','d','D'].includes(e.key))steerSet(0);if(e.key==='Shift')boost=false});
$('settings').onclick=()=>{
  $('settingsScreen').classList.remove('hidden');
  $('menu').classList.add('hidden');
};
$('closeSettings').onclick=()=>{
  $('settingsScreen').classList.add('hidden');
  $('menu').classList.remove('hidden');
};

function updateControlSettings(){
  $('tiltMode').classList.toggle('active',controlMode==='tilt');
  $('touchMode').classList.toggle('active',controlMode==='touch');
  document.body.classList.toggle('ctl-tilt',controlMode==='tilt');
  $('controlHint').textContent=controlMode==='tilt'
    ?'Neige dein Handy nach links oder rechts.'
    :'Benutze die Links- und Rechtstasten zum Lenken.';
}

function selectControl(mode){
  controlMode=mode;
  db.set('controlMode',mode);
  gyroBase=null;
  steer=0;
  updateControlSettings();
  if(mode==='tilt' && playing) gyro();
}

function applyGfx(level){
  const old=GFX[gfxLevel],g=GFX[level];gfxLevel=level;
  renderer.setPixelRatio(gfxPR());resizeGame();
  const shadowChanged=(old.shadow>0)!==(g.shadow>0)||old.shadow!==g.shadow;
  if(shadowChanged){
    renderer.shadowMap.enabled=g.shadow>0;sun.castShadow=g.shadow>0;
    if(g.shadow>0){sun.shadow.mapSize.set(g.shadow,g.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    scene.traverse(o=>{const m=o.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.needsUpdate=true)});
  }
  police.setSpotlight(g.spot);
}
function renderGfx(){
  document.querySelectorAll('[data-gfx]').forEach(b=>b.classList.toggle('active',b.dataset.gfx===gfxSetting));
  $('gfxHint').textContent=(gfxSetting==='auto'?'Automatisch – aktuell ':'Feste Stufe: ')+GFX[gfxLevel].name+(GFX[gfxLevel].aa?'':' · ohne Kantenglättung')+'. Kantenglättung ändert sich erst nach Neustart.';
  $('fpsToggle').textContent='FPS-ANZEIGE: '+(showFps?'AN':'AUS');
  $('musicToggle').textContent='MUSIK: '+(musicEnabled?'AN':'AUS');
  $('calmToggle').textContent='🌿 RUHIGER MODUS: '+(calmMode?'AN':'AUS');$('calmToggle').classList.toggle('on',calmMode);document.body.classList.toggle('calm',calmMode);atmo.setCalm(calmMode);police.setCalm?.(calmMode);showCredits();if(typeof showroom!=='undefined'&&showroom.open)showroom.refresh();if(calmMode&&selectedMap===CALM_LOCKED_MAP)applyMap(0);/* Tokyo gesperrt -> Italian Coast */runSys.setTimeScale?.(calmMode?.5:1);setCalmAudio(calmMode);
  $('fps').classList.toggle('hidden',!showFps);
}
let showFps=!!db.get('showFps',false);
document.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{gfxSetting=b.dataset.gfx;db.set('gfx',gfxSetting);applyGfx(gfxSetting==='auto'?(db.get('gfxAuto','high')||'high'):gfxSetting);renderGfx()});
$('calmToggle').onclick=()=>{calmMode=!calmMode;db.set('calmMode',calmMode);loadProfile();renderGfx()};
/* CREDITS & LIZENZEN (CC BY 4.0 verlangt Namensnennung der Automodelle) */
$('openCredits').onclick=()=>$('creditsScreen').classList.remove('hidden');$('closeCredits').onclick=()=>$('creditsScreen').classList.add('hidden');
/* ERSTER START: ruhigen oder normalen Modus wählen lassen (wird nur einmal gefragt, später in den Optionen änderbar) */
function pickMode(calm){if(calmMode!==calm){calmMode=calm;db.set('calmMode',calmMode);loadProfile();renderGfx();}db.set('modeChosen',true);$('welcomeScreen').classList.add('hidden');}
$('pickCalm').onclick=()=>pickMode(true);$('pickNormal').onclick=()=>pickMode(false);
if(!db.get('modeChosen',false))$('welcomeScreen').classList.remove('hidden');
/* Spielstand des jeweiligen Modus laden (Geld, Autos, Tuning, Lack) */
function loadProfile(){credits=db.get('credits',0);owned=db.get('owned',[0]);upgrades=db.get('upgrades',{});let c=db.get('chosen',0);if(!owned.includes(c))c=owned[0]??0;chosen=c;setPlayerCar(chosen);$('carname').textContent=cars[chosen][0];showCredits();renderGarage();renderTuning();renderCustoms();}renderGfx();/* gespeicherte Einstellungen (u. a. ruhiger Modus) beim Start anwenden */
$('fpsToggle').onclick=()=>{showFps=!showFps;db.set('showFps',showFps);renderGfx()};
$('musicToggle').onclick=()=>{musicEnabled=!musicEnabled;db.set('music',musicEnabled);setMusicEnabled(musicEnabled);startMusic();renderGfx()};
renderGfx();police.setSpotlight(GFX[gfxLevel].spot);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>runSys.setMode(b.dataset.mode));runSys.renderModes();
function renderWeather(){document.querySelectorAll('[data-weather]').forEach(b=>b.classList.toggle('active',b.dataset.weather===atmo.weather))}
document.querySelectorAll('[data-weather]').forEach(b=>b.onclick=()=>{atmo.setWeather(b.dataset.weather);db.set('weather',b.dataset.weather);renderWeather()});
atmo.setWeather(WEATHERS[db.get('weather','day')]?db.get('weather','day'):'day');renderWeather();
/* CODES: im Optionen-Menü einlösbar, jeder Code einmal. Gespeichert als Hash (Code steht nicht im Klartext im Quelltext). Eingelöst: trv_redeemedCodes */
{const vs=document.querySelector('.hub-brand small');if(vs&&typeof __BUILD__!=='undefined'&&import.meta.env.BASE_URL!=='./')vs.textContent+=' · V '+__BUILD__;}/* Versionsstempel */
const REDEEM_CODES={ed864167:{credits:1000000,reuse:true},c5708ab4:{credits:1000000,reuse:true}};/* reuse: Entwickler-Codes, beliebig oft einlösbar */
const codeHash=s=>{let x=0x811c9dc5;for(const c of s){x^=c.charCodeAt(0);x=Math.imul(x,16777619)>>>0}return x.toString(16)};
function redeemCode(){const inp=$('codeInput'),raw=(inp.value||'').trim().toLowerCase().replace(/\s+/g,'');if(!raw)return;const h=codeHash(raw),c=REDEEM_CODES[h],used=db.get('redeemedCodes',{});
  if(!c){$('codeHint').textContent='❌ Ungültiger Code';sfx.warning?.();return}
  if(used[h]&&!c.reuse){$('codeHint').textContent='⚠ Dieser Code wurde schon eingelöst';return}
  used[h]=Date.now();db.set('redeemedCodes',used);credits+=c.credits;db.set('credits',credits);showCredits();inp.value='';
  const txt='🎁 CODE EINGELÖST: +'+c.credits.toLocaleString('de-DE')+' CREDITS';$('codeHint').textContent='✓ '+txt.slice(3);message(txt);sfx.reward?.(3)}
/* Verkehrsrichtung umgeschaltet: stehengebliebene Autos des letzten Rennens entfernen (sonst zeigt der Hintergrund noch die alte Richtung) */
document.querySelectorAll('[data-traffic]').forEach(b=>b.addEventListener('click',()=>{if(!playing){traffic.forEach(x=>releaseTraffic(x));traffic=[]}}));
$('codeRedeem').onclick=redeemCode;$('codeInput').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();redeemCode()}});$('codeInput').addEventListener('keyup',e=>e.stopPropagation());
$('trophies').onclick=()=>{runSys.renderTrophies();$('trophyScreen').classList.remove('hidden')};$('closeTrophies').onclick=()=>$('trophyScreen').classList.add('hidden');
/* FPS messen; im AUTO-Modus nach 4 s Fahrt einmalig eine Stufe senken, wenn unter 42 FPS */
const fpsMeter={frames:0,time:0,value:60,raceTime:0,checked:false};
function trackFps(dt){
  fpsMeter.frames++;fpsMeter.time+=dt;
  if(fpsMeter.time>=.5){fpsMeter.value=fpsMeter.frames/fpsMeter.time;fpsMeter.frames=0;fpsMeter.time=0;if(showFps)$('fps').textContent=Math.round(fpsMeter.value)+' FPS · '+GFX[gfxLevel].name;
    if(playing&&gfxSetting==='auto'){fpsMeter.raceTime+=.5;
      if(fpsMeter.raceTime>=4&&fpsMeter.raceTime<=12){fpsMeter.samples=(fpsMeter.samples||[]).concat(fpsMeter.value);}
      if(fpsMeter.raceTime>12&&!fpsMeter.checked){fpsMeter.checked=true;const arr=(fpsMeter.samples||[]).sort((a,b)=>a-b),med=arr[Math.floor(arr.length/2)]||60;
        if(med<42&&gfxLevel!=='low'){const next=gfxLevel==='high'?'mid':'low';db.set('gfxAuto',next);applyGfx(next);renderGfx();message('Grafik automatisch auf '+GFX[next].name+' gesenkt ('+Math.round(med)+' FPS)');}
        fpsMeter.samples=[];fpsMeter.raceTime=0;fpsMeter.checked=false;}}}
}
$('tiltMode').onclick=()=>selectControl('tilt');
$('touchMode').onclick=()=>selectControl('touch');
$('calibrate').onclick=()=>{
  gyroBase=null;
  message('Neigung wird neu kalibriert');
};
updateControlSettings();

/* NEIGUNG (Android + iOS): Links/Rechts-Kippen hängt von der Bildschirmdrehung ab
   Hochformat: gamma · Querformat (90°): beta · Querformat (270°): -beta · Kopfüber: -gamma */
let tiltTarget=0;
function screenAngle(){const a=screen.orientation?.angle??window.orientation??0;return((a%360)+360)%360}
function tiltAngle(e){if(e.gamma==null||e.beta==null)return null;const a=screenAngle();return a===90?e.beta:a===270?-e.beta:a===180?-e.gamma:e.gamma}
function listen(){
  if(gyroListening)return;
  gyroListening=true;
  addEventListener('deviceorientation',e=>{
    if(controlMode!=='tilt')return;
    const tilt=tiltAngle(e);if(tilt===null)return;
    if(gyroBase===null)gyroBase=tilt;
    /* weiche Totzone + stufenlos: 3° Ruhe in der Mitte, volle Lenkung bei 20° */
    const d=tilt-gyroBase,a=Math.max(0,Math.abs(d)-3)/17;
    tiltTarget=Math.sign(d)*Math.min(1,a);
  });
  addEventListener('orientationchange',()=>{gyroBase=null});screen.orientation?.addEventListener?.('change',()=>{gyroBase=null});
}

function gyro(){
  if(controlMode!=='tilt')return;
  try{
    if(typeof DeviceOrientationEvent!=='undefined' &&
       typeof DeviceOrientationEvent.requestPermission==='function'){
      DeviceOrientationEvent.requestPermission().then(p=>{
        if(p==='granted')listen();
        else message('Neigungszugriff nicht erlaubt');
      }).catch(()=>message('Neigungssteuerung nicht verfügbar'));
    }else listen();
  }catch{
    message('Neigungssteuerung nicht verfügbar');
  }
}
$('start').addEventListener('click',gyro);
function chargeNitro(amount){nitro=Math.min(100,nitro+amount+carPhys().nitroCharge);/* Anzeige wird weich an den echten Nitrostand angeglichen. */}

function awardCredits(amount,label){
  police.notify(label);
  comboCount++;comboTimer=3.2;combo=Math.min(5,1+Math.floor(comboCount/3));
  const paid=Math.round(amount*combo*(calmMode?CALM_CREDITS:1));
  runSys.event(label,paid);
  if(label.startsWith('COIN'))sfx.coin();else if(label.includes('AIR PASS'))sfx.airPass();else if(label.startsWith('ESCAPED'))sfx.escaped();else if(!label.startsWith('OVERTAKE'))sfx.reward(combo);
  credits+=paid;db.set('credits',credits);
  showCredits();
  message(label+' · '+combo+'X  +'+paid);
  if(label.startsWith('OVERTAKE'))missionState.overtakes++;
  if(label.startsWith('AIR PASS'))missionState.jumps++;
  if(label.startsWith('NEAR MISS'))missionState.nearMisses++;
  if(label.startsWith('COIN'))missionState.coins++;
  db.set('missionState',missionState);
}

function animate(t){requestAnimationFrame(animate);trackFps(Math.min((t-last)/1000,.25));let dt=Math.min((t-last)/1000,.04);last=t;if(playing){let boostOn=boost&&nitro>0;/* SANFTER START: Reisetempo steigt in den ersten 40 s von 55 % auf 100 %, Nitro von 70 % auf 100 % */warmUp=THREE.MathUtils.smoothstep(survivalTime,0,40);const PH=carPhys(),SF=runSys.speedFactor,brk=braking&&runSys.allowBrake;velocity=THREE.MathUtils.lerp(velocity,brk?Math.max(45,PH.brake):boostOn?PH.boost*(SF??(.7+.3*warmUp))*(calmMode?CALM_SPEED:1):PH.cruise*(SF??(.55+.45*warmUp))*(calmMode?CALM_SPEED:1),dt*(brk?3.8:PH.accel));if(boostOn)nitro=Math.max(0,nitro-PH.nitroDrain*dt);/* Nitro lädt ausschließlich durch Near Misses und erfolgreiche Sprünge auf. */if(controlMode==='tilt')steer+=(tiltTarget-steer)*Math.min(1,dt*14);/* Neigung geglättet */playerLaneX=THREE.MathUtils.clamp(playerLaneX+steer*dt*PH.steer*(calmMode?CALM_STEER:1),-5.6,5.6);player.position.x=curveX(player.position.z)+playerLaneX;jumpCooldown=Math.max(0,jumpCooldown-dt);if(jumpHeight>0||jumpVelocity>0){jumpVelocity-=48*dt;jumpHeight+=jumpVelocity*dt;if(jumpHeight<=0){jumpHeight=0;jumpVelocity=0;jumpTargets=0;sfx.land()}}player.position.y=jumpHeight;player.rotation.z=THREE.MathUtils.lerp(player.rotation.z,-steer*.09,dt*5);shieldT=Math.max(0,shieldT-dt);let move=velocity/3.6*dt;spinVehicleWheels(player,move);survivalTime+=dt;spawn+=dt;coinTimer+=dt;score+=move*.6*runSys.scoreMult*runSys.distScore;
missionState.distance+=move;saveMissionT+=dt;if(saveMissionT>2){saveMissionT=0;db.set('missionState',missionState)}
if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0){comboCount=0;combo=1;}}
dashes.forEach(o=>{o.position.z+=move;if(o.position.z>18)o.position.z-=665;o.position.x=curveX(o.position.z)+o.userData.offset});roadProps.forEach(o=>{o.position.z+=move;if(o.position.z>28)o.position.z-=665});syncBatches(dashBatches);syncBatches(curbBatches);if(coastEnvironment)scrollCoast(coastEnvironment,move);if(worldEnvironment)scrollWorld(worldEnvironment,move);traffic.forEach((v,i)=>{
  spinVehicleWheels(v,Math.abs(v.userData.v/3.6)*dt);
  v.userData.aiTimer-=dt;
  if(v.userData.aiTimer<=0){
    v.userData.aiTimer=(2.2+Math.random()*3.2)*(calmMode?1.6:1);
    if(v.userData.behavior==='lane-changer'){
      const choices=[-4.8,0,4.8].filter(l=>l!==v.userData.lane&&!(v.userData.twoWay&&l<0));/* bei Gegenverkehr nie in die Gegenspur */
      const candidate=choices[Math.floor(Math.random()*choices.length)];
      const blocked=traffic.some(other=>other!==v&&Math.abs(other.position.z-v.position.z)<17&&Math.abs(other.userData.lane-candidate)<.5);
      if(!blocked){v.userData.pendingLane=candidate;v.userData.signalT=calmMode?1.6:.9;}/* erst blinken, dann wechseln */
    }
  }
  if(v.userData.pendingLane!==undefined){v.userData.signalT-=dt;if(v.userData.signalT<=0){v.userData.targetLane=v.userData.pendingLane;delete v.userData.pendingLane}}
  const vBefore=v.userData.v;
  v.userData.lane=THREE.MathUtils.lerp(v.userData.lane,v.userData.targetLane,dt*(v.userData.behavior==='oncoming'?1.0:.48));
  /* nicht durch das vordere Auto in derselben Spur fahren: Tempo anpassen */
  if(v.userData.behavior!=='oncoming'){const ahead=traffic.find(o=>o!==v&&o.userData.behavior!=='oncoming'&&o.position.z<v.position.z&&v.position.z-o.position.z<13&&Math.abs(o.userData.lane-v.userData.lane)<1.6);if(ahead&&ahead.userData.v<v.userData.v)v.userData.v=ahead.userData.v;}
  else{const ahead=traffic.find(o=>o!==v&&o.userData.behavior==='oncoming'&&o.position.z>v.position.z&&o.position.z-v.position.z<13&&Math.abs(o.userData.lane-v.userData.lane)<1.6);if(ahead&&ahead.userData.v>v.userData.v)v.userData.v=ahead.userData.v;}/* Gegenverkehr: nicht auffahren */
  if(v.userData.v<vBefore-.01)v.userData.brakeT=.9;v.userData.brakeT=Math.max(0,(v.userData.brakeT||0)-dt);
  {const goal=v.userData.pendingLane??v.userData.targetLane,dl=goal-v.userData.lane;updateCarLights(v,{calm:calmMode,lights:atmo.lightsOn,brake:v.userData.brakeT>0?1:0,blink:Math.abs(dl)>.35?Math.sign(dl):0,time:t/1000})}
  v.position.z+=(velocity/3.6-v.userData.v/3.6)*dt*TRAFFIC_K;
  v.position.x=curveX(v.position.z)+v.userData.lane;
if(v.position.z>player.position.z+3&&!v.userData.overtaken&&velocity>v.userData.v){
  v.userData.overtaken=true;
  sfx.passBy(Math.sign(v.position.x-player.position.x));
  awardCredits(100,'OVERTAKE +100');
}
if(v.position.z>18){releaseTraffic(v);traffic.splice(i,1);score+=30}else if(v.position.z<-330){releaseTraffic(v);traffic.splice(i,1)}/* schneller als du davongefahren */});const spawnInterval=Math.max(.38,1.15-survivalTime*.0025)*(runSys.speedFactor?1:1+.45*(1-warmUp))*runSys.trafficFactor*(calmMode?CALM_TRAFFIC:1)*(runSys.trafficDir==='oncoming'?.85:1);/* am Anfang etwas weniger Verkehr; RUSH: immer dichter */if(spawn>spawnInterval&&police.allowTrafficSpawn()){spawn=0;addTraffic()}if(coinTimer>2.6){coinTimer=0;addCoin()}coins.forEach((c,i)=>{c.position.z+=move;c.position.x=curveX(c.position.z)+c.userData.lane;c.rotation.z+=dt*2;if(Math.abs((c.position.x-curveX(c.position.z))-playerLaneX)<(calmMode?2.1:1.35)&&Math.abs(c.position.z-player.position.z)<(calmMode?2.6:2)){awardCredits(200,'COIN +200');scene.remove(c);coins.splice(i,1)}else if(c.position.z>18){scene.remove(c);coins.splice(i,1)}});for(let v of traffic){
let lateralGap=Math.abs((v.position.x-curveX(v.position.z))-playerLaneX);
let longitudinalGap=Math.abs(v.position.z-player.position.z);
if(lateralGap>=(calmMode?2.0:2.3)&&lateralGap<3.8&&longitudinalGap<3.0&&!v.userData.nearMiss){
  v.userData.nearMiss=true;
  sfx.nearMiss(Math.sign(v.position.x-player.position.x));
  chargeNitro(12);
  awardCredits(150,'NEAR MISS +150');
}
const hitW=calmMode?2.0:2.3,hitL=calmMode?2.6:3.0;/* ruhiger Modus: etwas kleinere Trefferzone */
if(lateralGap<hitW&&longitudinalGap<hitL){if(jumpHeight>1.65&&!v.userData.jumped&&jumpTargets<1){v.userData.jumped=true;jumpTargets++;chargeNitro(22);awardCredits(300,'AIR PASS +300');continue;}if(jumpHeight>1.65&&v.userData.jumped)continue;if(shieldT>0)continue;if(calmMode){shieldT=1.8;releaseTraffic(v);traffic.splice(traffic.indexOf(v),1);message(('🛡 GESCHÜTZT – WEITERFAHREN!'));sfx.land();break}/* ruhiger Modus: Unfall beendet das Rennen nie */endRun('RACE<br><em>OVER.</em>','Unfall');break}}$('score').textContent=Math.floor(score);$('speed').textContent=Math.floor(velocity);nitroDisplay=THREE.MathUtils.lerp(nitroDisplay,nitro,1-Math.exp(-4.5*dt));if(Math.abs(nitroDisplay-nitro)<.08)nitroDisplay=nitro;$('nitrobar').style.width=nitroDisplay+'%'}if(!playing){player.rotation.y=Math.sin(t*.00042)*.075;}if(!garageStage.update(dt,camera,player)){/* Verfolgungs-Kamera: bei Polizei in der Nähe höher, weiter zurück, steiler und weiter (zeigt die Cops hinter dem Auto). Ohne Polizei exakt die alte Kamera. *//* HOCHFORMAT (Handy): Kamera weiter zurück/höher + weiteres Sichtfeld, damit alle Spuren sichtbar sind; dort zeigt sie die Cops schon ohne Verfolgungs-Zoom */const camP=THREE.MathUtils.clamp((1.05-camera.aspect)/.6,0,1),camF=police.cameraFocus,camE=camF*camF*(3-2*camF)*(1-camP);camera.fov=THREE.MathUtils.lerp(camera.fov,(playing&&boost&&nitro>0?(calmMode?61:67):58)+camE*6+camP*15,dt*2.8);camera.updateProjectionMatrix();camera.position.x=THREE.MathUtils.lerp(camera.position.x,curveX(5)+playerLaneX*.25*(1-camP*.6),dt*2.5);camera.position.y=8.4+camP*4.4+camE*4.1;camera.position.z=18+camP*10.5+camE*5;camera.lookAt(curveX(-17)+playerLaneX*.16*(1-camP*.6),1.15-camE*1.15,-17+camE*11);}updateNitroFlames(player,playing&&boost&&nitro>0,dt,t/1000);updateCarLights(player,{lights:atmo.lightsOn,brake:playing&&braking&&runSys.allowBrake?1:0,blink:0,time:t/1000});setMusicLevel(!playing?0:police.stars>=3?2:1);atmo.update(dt,{move:playing?velocity/3.6*dt:0,player,cars:[player,...traffic,...police._debug.cops,...police._debug.blocks.flatMap(b=>b.cars)],time:t/1000});updateEngine({speed:velocity,topSpeed:carPhys().boost,boost:playing&&boost&&nitro>0,running:playing,electric:chosen===5,profile:ENGINE_PROFILES[chosen],profileKey:'car'+chosen});{if(playing){const rr=runSys.tick(dt,{velocity,topSpeed:carPhys().cruise,braking,stars:police.stars,score});if(rr)endRun(rr.end.title,rr.end.text);}const pr=police.update(dt,{camera,playing,velocity,boostOn:playing&&boost&&nitro>0,playerLaneX,jumpHeight,traffic,cruise:carPhys().cruise*(runSys.speedFactor??(.55+.45*warmUp)),time:t/1000});if(pr){if(calmMode){police.forgive();shieldT=1.8;message(('🛡 POLIZEI ABGEHÄNGT – WEITERFAHREN!'))}else endRun(pr.title,pr.text);}}if(showroom.open)showroom.render(dt);else{/* MENÜ (Handy): Hintergrund-Szene seltener zeichnen -> Menü reagiert flüssiger; im Rennen immer jedes Bild */
  let skip=0;if(!playing&&TOUCH_DEVICE&&!document.body.classList.contains('garage-3d')){if(++menuCheck>=15){menuCheck=0;menuCovered=!!document.querySelector('.screen:not(.hidden):not(#menu)')}skip=menuCovered?6:2}
  if(!skip||(++menuFrame%skip)===0)renderer.render(scene,camera)}}
let menuFrame=0,menuCheck=99,menuCovered=false;
requestAnimationFrame(animate);function resizeGame(){const w=window.innerWidth,h=window.innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.setPixelRatio(gfxPR());renderer.domElement.style.width='100vw';renderer.domElement.style.height='100vh';if(typeof showroom!=='undefined')showroom.resize()}addEventListener('resize',resizeGame);resizeGame();$('carname').textContent=cars[chosen][0];