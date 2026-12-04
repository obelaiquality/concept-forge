import {levelBlocks,abilityParams,hitTarget,studyParameters,studyProposal,readProposal,projectileStudy} from '../../../scripts/lib/design-studies.mjs';
import {referencePackage} from '../../../scripts/lib/composition.mjs';
export async function mountStudy(root){
 const THREE=await import('three'),{OrbitControls}=await import('three/addons/controls/OrbitControls.js');
 const q=s=>root.querySelector(s),study=JSON.parse(root.dataset.study),level=JSON.parse(root.dataset.level),identity=JSON.parse(root.dataset.identity);
 const viewport=q('[data-viewport]'),ui=q('[data-ui]'),status=q('[data-status]'),readout=q('[data-readout]');
 const saved=studyParameters(study.kind,study.parameters??{}),abort=new AbortController(),on=(e,t,fn)=>e?.addEventListener(t,fn,{signal:abort.signal});
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x172631);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.05,5000),controls=new OrbitControls(camera,renderer.domElement);
 controls.enableDamping=false;controls.minDistance=.1;controls.maxDistance=3000;
 const group=new THREE.Group();scene.add(group,new THREE.HemisphereLight(0xe4f5ff,0x5b4939,2));
 const light=new THREE.DirectionalLight(0xffdfb7,2);light.position.set(10,25,15);scene.add(light);
 let raf=0,observer,animated=null,animationTime=0,disposed=false,frame=new THREE.Box3(),lastView='iso',playData=null;
 const draw=()=>{if(!disposed)renderer.render(scene,camera);};
 const clear=()=>{cancelAnimationFrame(raf);raf=0;animated=null;playData=null;group.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}});group.clear();};
 const mat=(color,opacity=1)=>new THREE.MeshStandardMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:THREE.DoubleSide});
 function mesh(g,color,x,y,z,opacity=1,parent=group){const m=new THREE.Mesh(g,mat(color,opacity));m.position.set(x,y,z);parent.add(m);return m;}
 function box(x,y,z,w,h,d,color,parent=group){return mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z,1,parent);}
 function person(x,y,z,h,color,parent=group){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);mesh(new THREE.CapsuleGeometry(h*.13,h*.38,4,10),color,0,h*.52,0,1,g);mesh(new THREE.SphereGeometry(h*.11,12,8),color,0,h*.89,0,1,g);for(const sign of [-1,1])mesh(new THREE.CapsuleGeometry(h*.06,h*.32,3,8),color,sign*h*.09,h*.22,0,1,g);return g;}
 function label(text,x,y,z,parent=group){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');if(!ctx)return;ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillStyle='#14232e';ctx.fillRect(0,0,512,96);ctx.fillStyle='#e1f0f4';ctx.fillText(String(text).slice(0,40),256,57,500);const texture=new THREE.CanvasTexture(c),m=new THREE.SpriteMaterial({map:texture,depthTest:false,transparent:true});const s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.set(2.5,.47,1);s.renderOrder=5;parent.add(s);}
 function line(points,color,parent=group,dashed=false){const geom=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const m=dashed?new THREE.LineDashedMaterial({color,dashSize:.4,gapSize:.2}):new THREE.LineBasicMaterial({color});const l=new THREE.Line(geom,m);if(dashed)l.computeLineDistances();parent.add(l);return l;}
 function params(){return studyParameters(study.kind,Object.fromEntries([...root.querySelectorAll('[data-param]')].map(e=>[e.dataset.param,e.tagName==='SELECT'?e.value:Number(e.value)])));}
 function setParams(p){for(const e of root.querySelectorAll('[data-param]'))e.value=String(p[e.dataset.param]);}
 function updateReadouts(p){for(const e of root.querySelectorAll('[data-value]'))e.textContent=String(p[e.dataset.value]);}
 function grid(size,x=0,z=0){const g=new THREE.GridHelper(size,Math.min(60,Math.max(2,Math.ceil(size))),0x6a8490,0x36505b);g.position.set(x,-.025,z);group.add(g);}
 function preset(v){
  lastView=v;const center=frame.getCenter(new THREE.Vector3()),size=frame.getSize(new THREE.Vector3()),r=Math.max(3,size.length()/2),aspect=Math.max(.2,camera.aspect),half=Math.atan(Math.tan(Math.PI/8)*Math.min(1,aspect)),dist=r/Math.sin(half)*1.12;
  controls.target.copy(center);
  if(v==='eye'){camera.position.set(center.x+Math.max(3,size.x*.55),1.7,center.z+Math.max(3,size.z*.55));controls.target.set(center.x,1.7,center.z);}
  else{const dir=new THREE.Vector3(...(v==='top'?[0,1,.001]:v==='side'?[0,0,1]:[.85,.75,1])).normalize();camera.position.copy(center).addScaledVector(dir,dist);}
  controls.update();draw();
 }
 function bounds(x0,y0,z0,x1,y1,z1){frame=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));}
 function layer(name){const g=new THREE.Group();g.name=name;group.add(g);const input=q('[data-layer="'+name+'"]');g.visible=input?input.checked:true;return g;}
 function spatial(p){
  const s=study.scene,geo=layer('geometry'),refs=layer('references'),routes=layer('routes'),sights=layer('sightlines'),annotations=layer('annotations'),b=new THREE.Box3();
  for(const o of s.objects){
   const [x,y,z]=o.position,[w,baseH,d]=o.size,h=o.type==='wall'?baseH*p.wallHeight:baseH;
   const parent=o.type==='person'||o.type==='prop'?refs:geo,g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=(o.yaw??0)*Math.PI/180;parent.add(g);
   const color=o.color??(o.type==='person'?0x81c8b4:o.type==='wall'?0x98a3a7:0x657d87);
   if(o.type==='person')person(0,0,0,h,color,g);
   else if(o.type==='stairs')for(let i=0;i<o.steps;i++){const sh=h*(i+1)/o.steps;box(0,sh/2,-d/2+d*(i+.5)/o.steps,w,sh,d/o.steps,color,g);}
   else if(o.type==='ramp'){const shape=new THREE.Shape();shape.moveTo(-d/2,0);shape.lineTo(d/2,0);shape.lineTo(d/2,h);shape.closePath();const geom=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false});geom.translate(0,0,-w/2);geom.rotateY(-Math.PI/2);mesh(geom,color,0,0,0,1,g);}
   else box(0,h/2,0,w,h,d,color,g);
   b.expandByObject(g);if(o.label)label(o.label,x,y+h+.4,z,annotations);
  }
  for(const l of s.routes??[]){line(l.points,l.color??0x7de6ce,routes);const pt=l.points.at(-1);label(l.label,pt[0],pt[1]+.35,pt[2],annotations);}
  for(const l of s.sightlines??[]){line(l.points,l.color??0xf0c27d,sights,true);const pt=l.points.at(-1);label(l.label,pt[0],pt[1]+.35,pt[2],annotations);}
  frame=b;const size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());grid(Math.max(size.x,size.z,5)+2,center.x,center.z);
  readout.textContent=s.objects.length+' objects · '+size.x.toFixed(1)+' × '+size.y.toFixed(1)+' × '+size.z.toFixed(1)+' m · routes are annotations, not navigation validation.';
 }
 function rebuild(refit=false){
  clear();const p=params();updateReadouts(p);
  if(study.kind==='level'){
   const l=levelBlocks(level,p.wallHeight);grid(Math.max(l.width,l.depth,5)+2);bounds(-l.width/2,0,-l.depth/2,l.width/2,Math.max(p.wallHeight,3),l.depth/2);
   const colors={'#':0x87929c,H:0x9b826a,c:0x9b826a,L:0xd0b184,A:0xc47955,B:0xc47955,C:0xc47955,D:0x9fbcaf,'^':0xba735b,K:0x9e8c66,floor:0x526e75};
   for(const b of l.blocks)box(b.x,b.height/2,b.z,b.width,b.height,b.depth,colors[b.kind]??0x526e75);
   for(const m of l.markers)mesh(new THREE.SphereGeometry((level.cell_m??1)*.35,10,8),m.kind==='S'?0x58d3ad:m.kind==='G'?0xffd47e:m.kind==='E'?0xe18567:0x89bfdf,m.x,.4,m.z);
   readout.textContent=l.width.toFixed(1)+' × '+l.depth.toFixed(1)+' m · wall height '+p.wallHeight+' m · green start / gold goal / orange enemies. Gaps and water are empty space.';
  }else if(study.kind==='spatial')spatial(p);
  else if(study.kind==='ability'){
   const a=abilityParams(p);grid(26);bounds(-13,0,-13,13,Math.max(2,a.height),13);person(0,0,0,1.8,0x7cc6b5);
   const targets=[[2,0],[4,2],[-2,2],[6,-1]];for(const [x,z] of targets)person(x,0,z,1.8,hitTarget(a,x,z)?0xe6aa63:0x788e9c);
   if(a.shape==='ring')animated=mesh(new THREE.CylinderGeometry(a.range,a.range,a.height,64,1,false),0x54d9b8,0,a.height/2,0,.25);
   else if(a.shape==='beam')animated=mesh(new THREE.BoxGeometry(a.range,a.height,1),0x54d9b8,a.range/2,a.height/2,0,.3);
   else{const shape=new THREE.Shape();shape.moveTo(0,0);for(let i=0;i<=40;i++){const t=(-a.angle/2+a.angle*i/40)*Math.PI/180;shape.lineTo(a.range*Math.cos(t),-a.range*Math.sin(t));}shape.closePath();animated=mesh(new THREE.ExtrudeGeometry(shape,{depth:a.height,bevelEnabled:false}),0x54d9b8,0,0,0,.25);animated.rotation.x=-Math.PI/2;}
   animationTime=a.anticipation+a.active+a.recovery;playData=a;
   readout.textContent=a.shape+' · '+a.range+' m · '+a.height+' m · '+targets.filter(([x,z])=>hitTarget(a,x,z)).length+'/4 horizontal footprint hits · '+animationTime+' ms ('+a.anticipation+' / '+a.active+' / '+a.recovery+'). No occlusion or vertical hit test.';
  }else{
   const model=projectileStudy(p),{range,apex,impact,points}=model;playData=model;animationTime=impact.t*1000/Number(p.playback);
   const extent=Math.max(range,p.targetDistance,p.coverDistance,5)+2;
   // A narrow ground strip and rulers avoid the visual noise of a huge square grid.
   box((extent-2)/2,-.09,0,extent+2,.16,3,0x36515a);
   bounds(-2,0,-2,extent,Math.max(apex.y,p.coverHeight,2)+1,2);
   person(-.65,0,0,1.8,0x7cc6b5);label('Launch · '+p.launchHeight+' m',0,2.35,0);
   if(p.coverHeight>0){box(p.coverDistance,p.coverHeight/2,0,.35,p.coverHeight,1.6,0xb39a7d);label('Cover',p.coverDistance,p.coverHeight+.45,0);}
   person(p.targetDistance,0,0,1.8,0xd89a77);label('Target · '+p.targetDistance+' m',p.targetDistance,2.35,0);
   const targetBox=mesh(new THREE.BoxGeometry(.6,1.8,.6),0xd89a77,p.targetDistance,.9,0,.10);
   targetBox.material.wireframe=true;
   line(points.map(v=>[v.x,v.y,0]),0x78939d,group,true);
   const active=points.filter(v=>v.t<impact.t).map(v=>[v.x,v.y,0]);active.push([impact.x,impact.y,0]);if(active.length>1)line(active,0x7de6ce);
   mesh(new THREE.SphereGeometry(.13,14,10),0xffd080,impact.x,impact.y,0);label('Impact: '+impact.id,impact.x,impact.y+.45,.3);
   line([[apex.x,0,0],[apex.x,apex.y,0]],0xd5b574,group,true);
   const step=Math.max(1,Math.ceil(extent/12));for(let x=0;x<=extent;x+=step){line([[x,0,-.35],[x,0,.35]],0x9cb2ba);label(x+' m',x,.35,-.8);}
   animated=mesh(new THREE.SphereGeometry(.12,14,10),0xffd080,0,p.launchHeight,0);
   readout.textContent='First impact: '+impact.id+' at '+impact.x.toFixed(2)+' m / '+impact.t.toFixed(2)+' s · free-flight range '+range.toFixed(2)+' m · apex '+apex.y.toFixed(2)+' m'+(model.clearance===null?'':' · cover clearance '+model.clearance.toFixed(2)+' m')+'. Dashed path ignores collisions; target is a 0.6 × 1.8 m reference box.';
  }if(refit)preset(lastView);else draw();
 }
 function play(){
  if(!animated)return;cancelAnimationFrame(raf);const obj=animated,start=performance.now();
  const tick=now=>{if(disposed||obj!==animated)return;const elapsed=Math.min(now-start,animationTime);
   if(study.kind==='ability'){const p=playData;obj.material.opacity=elapsed < p.anticipation ? .08 : elapsed < p.anticipation+p.active ? .65 : .25;}
   else{const p=playData.parameters,t=elapsed/1000*Number(p.playback),a=p.angle*Math.PI/180;obj.position.set(p.speed*Math.cos(a)*t,Math.max(0,p.launchHeight+p.speed*Math.sin(a)*t-p.gravity*t*t/2),0);}
   draw();if(elapsed<animationTime)raf=requestAnimationFrame(tick);else raf=0;
  };raf=requestAnimationFrame(tick);
 }
 const resize=()=>{const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();};
 function cleanup(){if(disposed)return;disposed=true;abort.abort();observer?.disconnect();controls.dispose();clear();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();ui.hidden=true;status.textContent='3D study closed.';}
 try{
  ui.hidden=false;viewport.append(renderer.domElement);setParams(saved);q('[data-notes]').value='';for(const e of root.querySelectorAll('[data-layer]'))e.checked=true;rebuild();resize();preset('iso');observer=new ResizeObserver(resize);observer.observe(viewport);controls.addEventListener('change',draw);
  for(const b of root.querySelectorAll('[data-view]'))on(b,'click',()=>preset(b.dataset.view));
  for(const b of root.querySelectorAll('[data-camera]'))on(b,'click',()=>{const c=study.scene.cameras[Number(b.dataset.camera)];camera.position.set(...c.position);controls.target.set(...c.target);controls.update();draw();});
  for(const e of root.querySelectorAll('[data-param]'))on(e,'input',()=>rebuild(study.kind==='projectile'));
  for(const e of root.querySelectorAll('[data-layer]'))on(e,'change',()=>{const g=group.getObjectByName(e.dataset.layer);if(g)g.visible=e.checked;draw();});
  on(q('[data-play]'),'click',play);
  on(q('[data-reset]'),'click',()=>{setParams(saved);q('[data-notes]').value='';rebuild(true);status.textContent='Saved variant restored.';});
  on(q('[data-import]'),'change',async()=>{try{const input=q('[data-import]'),file=input.files?.[0];if(!file)return;if(file.size>256000)throw Error('Proposal exceeds 256 KB');const proposal=readProposal(JSON.parse(await file.text()),identity,study);if(disposed)return;setParams(proposal.study.parameters);q('[data-notes]').value=proposal.notes;rebuild(true);status.textContent='Proposal loaded; source unchanged.';}catch(e){status.textContent='Import rejected: '+e.message;}finally{q('[data-import]').value='';}});
  on(q('[data-export]'),'click',()=>{const proposal=studyProposal(identity,study,params(),q('[data-notes]').value);const blob=new Blob([JSON.stringify(proposal,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=identity.artefact+'-'+identity.variant+'-proposal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Identified proposal exported; source unchanged.';});
  function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
  on(q('[data-capture]'),'click',()=>{try{draw();download(renderer.domElement.toDataURL('image/png'),identity.artefact+'-'+identity.variant+'-reference.png');status.textContent='Camera reference PNG captured.';}catch(e){status.textContent='Capture failed: '+e.message;}});
  on(q('[data-camera-export]'),'click',()=>{try{
   // Match the exported viewport aspect and vertical FOV to the actual perspective camera.
   const w=renderer.domElement.width,h=renderer.domElement.height,scale=Math.min(1,4096/Math.max(w,h));
   const data=referencePackage(identity,{...study,parameters:params()},{position:camera.position.toArray(),target:controls.target.toArray(),up:camera.up.toArray(),fov:camera.fov,width:Math.max(64,Math.round(w*scale)),height:Math.max(64,Math.round(h*scale))},Object.fromEntries([...root.querySelectorAll('[data-layer]')].map(e=>[e.dataset.layer,e.checked])));
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));download(url,identity.artefact+'-'+identity.variant+'-composition.json');setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Composition reference exported; source unchanged.';
  }catch(e){status.textContent='Reference export failed: '+e.message;}});
  status.textContent='Drag to orbit; right-drag to pan; scroll to zoom.';return cleanup;
 }catch(e){cleanup();throw e;}
}
