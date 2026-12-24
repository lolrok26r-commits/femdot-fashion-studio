import * as THREE from './vendor/three.module.js';
import {createAvatar} from './avatar.js';
import {createWardrobe} from './wardrobe.js';
import {createUI} from './ui.js';
import {createSoftwareRenderer} from './software.js';
const STORAGE='femdot-fashion-3d-v2';
const defaults={height:172,skin:'#efd1b8',hair:'#423747',hairstyle:'swept',eye:'#655070',top:'hoodie',bottom:'pleated',sock:'thigh',sockLength:62,sockFit:100,sockBase:'#b889dc',sockAccent:'#f1e7ff',sockPattern:'top',sockLayer:'none',layerColor:'#f1e7ff',topColor:'#c7a7e9',bottomColor:'#51475c',glove:'none',gloveColor:'#51475c',mask:'none',maskColor:'#a28bc0',fabric:'cotton',camera:'full',view:'front',mode:'cloth'};
const enums={top:['hoodie','tee','tank','sweater','cropJacket','cardigan','cropTank','cropTee'],bottom:['pleated','aline','circle','pencil','tiered','shorts','sportShorts','denimShorts','bermuda','dolphin'],sock:['thigh','knee','calf','ankle'],sockPattern:['top','stripes','solid','stars'],sockLayer:['none','cuff','ribbed','solid'],glove:['none','short','long','fishnet'],mask:['none','cloth','sport','medical'],fabric:['cotton','knit','silk','denim'],camera:['full','face','arms','waist','legs'],view:['front','side','back'],hairstyle:['swept','curly','wavy'],mode:['cloth','orbit']};
const numeric={height:[145,200],sockLength:[20,80],sockFit:[60,120]};const hexKeys=['skin','hair','eye','sockBase','sockAccent','layerColor','topColor','bottomColor','gloveColor','maskColor'];const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function normalize(input,base=defaults){let out={...base};for(const [k,values] of Object.entries(enums))if(values.includes(input?.[k]))out[k]=input[k];for(const [k,[min,max]] of Object.entries(numeric))if(typeof input?.[k]==='number'&&Number.isFinite(input[k]))out[k]=Math.round(clamp(input[k],min,max));for(const k of hexKeys)if(/^#[\da-f]{6}$/i.test(input?.[k]||''))out[k]=input[k].toLowerCase();return out}
function load(){try{return normalize(JSON.parse(localStorage.getItem(STORAGE)||'{}'))}catch{return {...defaults}}}
let state=load();let ui,renderer,scene,camera,model,avatar,wardrobe,timeout,savePending=false;const stage=document.querySelector('#scene');const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const poses={full:{y:.85,h:2.13,w:.83},face:{y:1.56,h:.6,w:.46},arms:{y:1.15,h:.87,w:.88},waist:{y:.94,h:.74,w:.67},legs:{y:.43,h:1.13,w:.57}};
let yaw=0,yawGoal=0,pitch=.02,pitchGoal=.02,lookY=.87,zoom=1,zoomGoal=1,camDist=2.5,camDistGoal=2.5;let prev=0,frame=0,time=0,sceneReady=false;const target=new THREE.Vector3(),ndc=new THREE.Vector2(),ray=new THREE.Raycaster(),dummy=new THREE.Vector3();
function persist(){clearTimeout(timeout);timeout=setTimeout(()=>{try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}},130)}
function sync(patch={},options={}){const previous=state;if(gesture?.mode==='grab'&&Object.keys(patch).some(k=>['camera','view','height','mode','top','topColor','bottom','bottomColor','glove','gloveColor','mask','maskColor'].includes(k)&&patch[k]!==state[k]))endGesture();const clean=normalize(patch,state);if(patch.sock&&patch.sock!==previous.sock&&patch.sockLength===undefined){clean.sockLength={thigh:62,knee:45,calf:32,ankle:20}[clean.sock]};if(Object.hasOwn(patch,'sockLength')&&!Object.hasOwn(patch,'sock')){clean.sock=clean.sockLength<25?'ankle':clean.sockLength<40?'calf':clean.sockLength<52?'knee':'thigh'};state=clean;if(previous.camera!==state.camera)zoomGoal=1;if(previous.view!==state.view){const goal={front:0,side:Math.PI/2,back:Math.PI}[state.view];yawGoal=yaw+Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw));pitchGoal=.02}ui?.update?.(state);if(!options.skipPersist)persist()}
function selectCamera(which){if(!poses[which])return;zoomGoal=1;sync({camera:which});}
function rotate(which){if(typeof which==='number'){yawGoal+=which;return}if(enums.view.includes(which)){const goal={front:0,side:Math.PI/2,back:Math.PI}[which];yawGoal=yaw+Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw));pitchGoal=.02;sync({view:which})}}
function reset(){endGesture(true);clearHover();state={...defaults};yawGoal=yaw+Math.atan2(Math.sin(-yaw),Math.cos(-yaw));pitchGoal=.02;zoomGoal=1;ui?.update?.(state);persist()}
function warn(message){ui?.showError?.(message);const el=document.getElementById('sceneError'), detail=document.getElementById('sceneErrorMessage');if(el)el.hidden=false;if(detail)detail.textContent=message;const loading=document.getElementById('sceneLoader');if(loading){loading.hidden=true;loading.style.display='none'}}
async function save(){if(!renderer||!sceneReady)throw Error('3D недоступно');if(savePending)return;savePending=true;try{renderer.render(scene,camera,true);const blob=await new Promise((resolve,reject)=>renderer.domElement.toBlob(b=>b?resolve(b):reject(Error('PNG недоступен')),'image/png'));const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Femdot-Fashion-Studio-3D.png';a.click();ui?.notify?.('Образ сохранён');setTimeout(()=>URL.revokeObjectURL(url),1500)}finally{savePending=false}}
function makeUI(){ui=createUI({state,onChange:sync,onCamera:selectCamera,onReset:reset,onSave:save,onRotate:rotate,onLegacy:()=>location.href='legacy.html'});ui.update?.(state)}
function chooseRenderer(){const canvas=document.createElement('canvas');let context=null;try{context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'default'})}catch{};if(context){try{return new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'default'})}catch(e){console.info('Switching to compatible 3D renderer',e.message)}}return createSoftwareRenderer(THREE)}
function init(){makeUI();try{renderer=chooseRenderer();if(renderer.isSoftware){const badge=document.querySelector('.studio-live');if(badge){badge.innerHTML='<span></span> Совместимый 3D';badge.title='Те же 3D-объекты, расчёт на процессоре вместо WebGL.'}}renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Интерактивная 3D-примерочная. Перетаскивание, вращение и приближение.');renderer.domElement.setAttribute('tabindex','0');renderer.domElement.style.touchAction='none';renderer.domElement.style.display='block';renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';scene=new THREE.Scene();scene.background=new THREE.Color('#f7effa');scene.fog=new THREE.Fog('#f7effa',6,15);camera=new THREE.PerspectiveCamera(33,1,.035,30);
const hemi=new THREE.HemisphereLight('#fff6ff','#a39bc9',2.35);scene.add(hemi);const key=new THREE.DirectionalLight('#fff4e8',3.15);key.position.set(-3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=2;key.shadow.camera.bottom=-2;key.shadow.camera.near=.1;key.shadow.camera.far=15;key.shadow.bias=-.00015;key.shadow.normalBias=.018;scene.add(key);const fill=new THREE.DirectionalLight('#d9bcff',1.8);fill.position.set(4,2,-3);scene.add(fill);const front=new THREE.DirectionalLight('#fff',.8);front.position.set(0,1.5,5);scene.add(front);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#f7effa',roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-.037;floor.receiveShadow=true;scene.add(floor);const podium=new THREE.Mesh(new THREE.CylinderGeometry(.52,.55,.072,80),new THREE.MeshStandardMaterial({color:'#eee0f5',roughness:.75,metalness:0}));podium.position.y=-.036;podium.receiveShadow=true;scene.add(podium);const trim=new THREE.Mesh(new THREE.TorusGeometry(.515,.004,8,96),new THREE.MeshStandardMaterial({color:'#d0aedc',roughness:.68}));trim.rotation.x=Math.PI/2;trim.position.y=.001;scene.add(trim);
model=new THREE.Group();scene.add(model);avatar=createAvatar(THREE);wardrobe=createWardrobe(THREE);model.add(avatar.group,wardrobe.group);yawGoal=yaw={front:0,side:Math.PI/2,back:Math.PI}[state.view];lookY=poses[state.camera].y*state.height/172;sceneReady=true;const loading=document.getElementById('sceneLoader');if(loading){loading.hidden=true;loading.style.display='none'};resize();model.scale.y=state.height/172;const initialPose=poses[state.camera]||poses.full;camDist=camDistGoal=initialPose.h*model.scale.y*Math.max(1,initialPose.w/(Math.max(.35,camera.aspect)*initialPose.h*model.scale.y))/(2*Math.tan(camera.fov*Math.PI/360));bindInput();new ResizeObserver(resize).observe(stage);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);sceneReady=false;warn('Графический контекст потерян. Перезагрузи страницу или открой 2D-версию.')});frame=requestAnimationFrame(tick)}catch(e){console.error(e);warn('Не удалось запустить WebGL 3D. Попробуй Chrome/Edge с аппаратным ускорением или открой прежнюю 2D-версию.')}}
function resize(){if(!renderer||!camera)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function visibleMeshes(){let raw=wardrobe?.getInteractiveMeshes?.()||wardrobe?.group?.children||[];return raw.filter(Boolean)}
// The same camera-space plane follows the material point selected by the user.
// This maps pointer pixels to real model-space displacement at any camera zoom or height.
const grabPlane=new THREE.Plane(),grabNormal=new THREE.Vector3(),grabWorld=new THREE.Vector3(),grabLocal=new THREE.Vector3(),grabOffset=new THREE.Vector3(),grabRest=new THREE.Vector3();
function setRay(e){const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return false;ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);camera.updateMatrixWorld(true);model.updateMatrixWorld(true);ray.setFromCamera(ndc,camera);return true}
// Re-grabbing a settling wrinkle must select its original fabric coordinate,
// not treat the currently stretched position as a different rest vertex.
function restGrabPoint(hit,fallback){
  const {object,face,barycoord}=hit,base=object?.userData?.base;
  if(!face||!barycoord||!base)return grabRest.copy(fallback);
  const a=face.a*3,b=face.b*3,c=face.c*3,{x,y,z}=barycoord;
  if(c+2>=base.length||b+2>=base.length||a+2>=base.length)return grabRest.copy(fallback);
  grabRest.set(base[a]*x+base[b]*y+base[c]*z,base[a+1]*x+base[b+1]*y+base[c+1]*z,base[a+2]*x+base[b+2]*y+base[c+2]*z);
  object.localToWorld(grabRest);model.worldToLocal(grabRest);return grabRest;
}
function rayPart(e){if(!setRay(e))return null;const hits=ray.intersectObjects(visibleMeshes(),true);for(const h of hits){let o=h.object;while(o&&o!==wardrobe.group){if(o.userData?.fabricPart)return {part:o.userData.fabricPart,object:o,hit:h};o=o.parent}}return null}
const pointers=new Map();let gesture=null,lastHover=null;let pinchDist=0,pinchZoom=1;
function twoDistance(){let [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
function endGesture(cancel=false){if(!gesture)return;if(gesture.mode==='grab'){if(cancel)wardrobe.cancelGrab();else wardrobe.releaseGrab()}else if(gesture.part)wardrobe.interact(gesture.part,0,0,'release');gesture=null}
function clearHover(){if(lastHover?.part)wardrobe.interact(lastHover.part,0,0,'release');lastHover=null}
function bindInput(){
 const c=renderer.domElement;
 c.addEventListener('pointerdown',e=>{
   if(e.button!==0&&e.pointerType==='mouse')return;
   c.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{c.setPointerCapture(e.pointerId)}catch{}
   clearHover();
   if(pointers.size>=2){endGesture();pinchDist=twoDistance();pinchZoom=zoomGoal;return}
   const h=state.mode==='cloth'?rayPart(e):null;
   gesture={id:e.pointerId,part:h?.part||null,x:e.clientX,y:e.clientY,y0:e.clientY,len0:state.sockLength,mode:h?'fabric':'orbit'};
   if(h?.part&&h.part!=='socks'){
     camera.getWorldDirection(grabNormal);
     grabPlane.setFromNormalAndCoplanarPoint(grabNormal,h.hit.point);
     grabLocal.copy(h.hit.point);model.worldToLocal(grabLocal);
     restGrabPoint(h.hit,grabLocal);grabOffset.copy(grabLocal).sub(grabRest);
     if(wardrobe.beginGrab(h.part,grabRest))gesture.mode='grab';
     else gesture.mode='orbit';
   }
   if(gesture.mode==='fabric'&&h)wardrobe.interact(h.part,0,0,'drag');
   c.style.cursor='grabbing';
 });
 c.addEventListener('pointermove',e=>{
   if(pointers.has(e.pointerId)){
     pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
     if(pointers.size>=2&&pinchDist>0){zoomGoal=clamp(pinchZoom*pinchDist/Math.max(10,twoDistance()),.55,2);return}
     if(!gesture||gesture.id!==e.pointerId)return;
     const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture.x=e.clientX;gesture.y=e.clientY;
     if(gesture.mode==='orbit'){yawGoal-=dx*.008;pitchGoal=clamp(pitchGoal+dy*.003,-.30,.40)}
     else if(gesture.mode==='grab'){
       if(setRay(e)&&ray.ray.intersectPlane(grabPlane,grabWorld)){grabLocal.copy(grabWorld);model.worldToLocal(grabLocal).sub(grabOffset);wardrobe.updateGrab(grabLocal)}
     }else if(gesture.part){
       wardrobe.interact(gesture.part,clamp(dx/100,-1,1),clamp(dy/100,-1,1),'drag');
       if(gesture.part==='socks'&&Math.abs(e.clientY-gesture.y0)>=3){
         const delta=(gesture.y0-e.clientY)/Math.max(160,stage.clientHeight)*state.height*poses[state.camera].h/1.93;
         sync({sockLength:clamp(Math.round(gesture.len0+delta),20,80)})
       }
     }
     return;
   }
   if(e.pointerType!=='mouse'||state.mode!=='cloth')return;
   const h=rayPart(e);const dx=lastHover?e.clientX-lastHover.x:0,dy=lastHover?e.clientY-lastHover.y:0;
   if(lastHover?.part&&lastHover.part!==h?.part)clearHover();
   if(h)wardrobe.interact(h.part,clamp(dx/100,-.4,.4),clamp(dy/100,-.4,.4),'move');
   c.style.cursor='grab';lastHover={part:h?.part,x:e.clientX,y:e.clientY};
 });
 function release(e){if(gesture?.id===e.pointerId){
    if(e.type==='pointerup'&&gesture.mode==='grab'&&setRay(e)&&ray.ray.intersectPlane(grabPlane,grabWorld)){
      grabLocal.copy(grabWorld);model.worldToLocal(grabLocal).sub(grabOffset);wardrobe.updateGrab(grabLocal)
    }
    endGesture();
  }
  pointers.delete(e.pointerId);if(pointers.size<2)pinchDist=0;c.style.cursor='grab';
 }
 c.addEventListener('pointerup',release);c.addEventListener('pointercancel',release);c.addEventListener('lostpointercapture',release);c.addEventListener('pointerleave',clearHover);
 window.addEventListener('blur',()=>{endGesture();clearHover();pointers.clear();pinchDist=0;c.style.cursor='grab'});
 c.addEventListener('wheel',e=>{e.preventDefault();if(gesture?.mode==='grab')return;zoomGoal=clamp(zoomGoal*Math.exp(e.deltaY*.001),.55,2)},{passive:false});
 c.addEventListener('keydown',e=>{if(e.key==='Escape'){endGesture();return}
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)){e.preventDefault();endGesture();if(e.key==='ArrowLeft')yawGoal+=.18;else if(e.key==='ArrowRight')yawGoal-=.18;else if(e.key==='ArrowUp'||e.key==='+')zoomGoal=clamp(zoomGoal*.9,.55,2);else if(e.key==='ArrowDown'||e.key==='-')zoomGoal=clamp(zoomGoal*1.1,.55,2);else{zoomGoal=1;rotate('front')}}
 });
}
function tick(ms){if(!sceneReady)return;const dt=prev?Math.min(.05,(ms-prev)/1000):.016;prev=ms;time+=dt;const smooth=(v,t,k)=>reduced.matches?t:v+(t-v)*(1-Math.exp(-dt*k));model.scale.y=smooth(model.scale.y,state.height/172,12);const pose=poses[state.camera]||poses.full;const yTarget=pose.y*model.scale.y;lookY=smooth(lookY,yTarget,9);yaw=smooth(yaw,yawGoal,12);pitch=smooth(pitch,pitchGoal,12);zoom=smooth(zoom,zoomGoal,12);const aspect=Math.max(.35,camera.aspect);const hNeed=pose.h*model.scale.y*Math.max(1,pose.w/(aspect*pose.h*model.scale.y));camDistGoal=hNeed/(2*Math.tan(camera.fov*Math.PI/360))*zoom;camDist=smooth(camDist,camDistGoal,10);target.set(0,lookY,0);camera.position.set(Math.sin(yaw)*camDist*Math.cos(pitch),lookY+Math.sin(pitch)*camDist,Math.cos(yaw)*camDist*Math.cos(pitch));camera.lookAt(target);avatar.update(state,dt,time);wardrobe.update(state,dt,time);renderer.render(scene,camera);frame=requestAnimationFrame(tick)}
window.addEventListener('pagehide',()=>{try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
