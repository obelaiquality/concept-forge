import {levelBlocks,abilityParams,hitTarget,trajectory} from '../../../scripts/lib/design-studies.mjs';
export async function mountStudy(root){
  const THREE=await import('three'),{OrbitControls}=await import('three/addons/controls/OrbitControls.js');
  const q=s=>root.querySelector(s),study=JSON.parse(root.dataset.study),level=JSON.parse(root.dataset.level);
  const viewport=q('[data-viewport]'),ui=q('[data-ui]'),status=q('[data-status]'),readout=q('[data-readout]');
  const abort=new AbortController(),on=(e,t,fn)=>e?.addEventListener(t,fn,{signal:abort.signal});
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x172631);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.05,2000);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=.5;controls.maxDistance=500;
  const group=new THREE.Group();scene.add(group,new THREE.HemisphereLight(0xe4f5ff,0x5b4939,2));
  const light=new THREE.DirectionalLight(0xffdfb7,2);light.position.set(10,25,15);scene.add(light);
  let span=15,raf=0,observer,animated=null,animationTime=0,disposed=false;
  const draw=()=>{if(!disposed)renderer.render(scene,camera);};
  const clear=()=>{cancelAnimationFrame(raf);raf=0;animated=null;group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});group.clear();};
  const mat=(color,opacity=1)=>new THREE.MeshStandardMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:THREE.DoubleSide});
  function mesh(geometry,color,x,y,z,opacity=1){const m=new THREE.Mesh(geometry,mat(color,opacity));m.position.set(x,y,z);group.add(m);return m;}
  function box(x,y,z,w,h,d,color){return mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z);}
  function params(){return Object.fromEntries([...root.querySelectorAll('[data-param]')].map(e=>[e.dataset.param,e.tagName==='SELECT'?e.value:Number(e.value)]));}
  function preset(v){const d=span;controls.target.set(0,0,0);camera.position.set(...(v==='top'?[0,d*1.4,.001]:v==='eye'?[d*.7,1.7,d*.7]:[d*.8,d*.75,d*.9]));controls.update();draw();}
  function grid(size){const g=new THREE.GridHelper(size,Math.min(60,Math.ceil(size)),0x6a8490,0x36505b);g.position.y=-.02;group.add(g);}
  function rebuild(){
    clear();const p=params();
    if(study.kind==='level'){
      const l=levelBlocks(level,p.wallHeight);span=Math.max(l.width,l.depth,5);grid(span+2);
      const colors={'#':0x87929c,H:0x9b826a,c:0x9b826a,L:0xd0b184,A:0xc47955,B:0xc47955,C:0xc47955,floor:0x526e75};
      for(const b of l.blocks)box(b.x,b.height/2,b.z,b.width,b.height,b.depth,colors[b.kind]??0x526e75);
      for(const m of l.markers)mesh(new THREE.SphereGeometry(level.cell_m*.35,10,8),m.kind==='S'?0x58d3ad:m.kind==='G'?0xffd47e:m.kind==='E'?0xe18567:0x89bfdf,m.x,.4,m.z);
      readout.textContent=l.width.toFixed(1)+' × '+l.depth.toFixed(1)+' m · wall height '+p.wallHeight+' m · green start / gold goal / orange enemies. Gaps and water are empty space.';
    } else if(study.kind==='ability'){
      const a=abilityParams(p);span=24;grid(24);mesh(new THREE.CapsuleGeometry(.3,1,5,12),0x7cc6b5,0,.8,0);
      const targets=[[2,0],[4,2],[-2,2],[6,-1]];
      for(const [x,z] of targets)mesh(new THREE.CapsuleGeometry(.25,.8,4,10),hitTarget(a,x,z)?0xe6aa63:0x788e9c,x,.65,z);
      if(a.shape==='ring')animated=mesh(new THREE.CylinderGeometry(a.range,a.range,a.height,64,1,true),0x54d9b8,0,a.height/2,0,.25);
      else if(a.shape==='beam')animated=mesh(new THREE.BoxGeometry(a.range,a.height,1),0x54d9b8,a.range/2,a.height/2,0,.3);
      else {const shape=new THREE.Shape();shape.moveTo(0,0);for(let i=0;i<=40;i++){const t=(-a.angle/2+a.angle*i/40)*Math.PI/180;shape.lineTo(a.range*Math.cos(t),-a.range*Math.sin(t));}shape.closePath();animated=mesh(new THREE.ExtrudeGeometry(shape,{depth:a.height,bevelEnabled:false}),0x54d9b8,0,0,0,.25);animated.rotation.x=-Math.PI/2;}
      animationTime=a.anticipation+a.active+a.recovery;
      readout.textContent=a.shape+' · '+a.range+' m · '+a.height+' m · '+targets.filter(([x,z])=>hitTarget(a,x,z)).length+'/4 targets · '+animationTime+' ms total ('+a.anticipation+' / 250 / 350).';
    } else {
      const points=trajectory(p.speed,p.angle,p.gravity),end=points.at(-1);span=Math.max(12,end.x*1.1);grid(span*2);
      const geometry=new THREE.BufferGeometry().setFromPoints(points.map(v=>new THREE.Vector3(v.x,v.y,0)));
      group.add(new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0x7de6ce})));
      animated=mesh(new THREE.SphereGeometry(.25,14,10),0xffd080,0,0,0);
      animationTime=end.t*1000;animated.userData.points=points;
      readout.textContent='Ideal ballistic path · range '+end.x.toFixed(2)+' m · flight '+end.t.toFixed(2)+' s · no drag or collisions.';
    }draw();
  }
  function play(){
    if(!animated)return;cancelAnimationFrame(raf);const obj=animated,p=abilityParams(params()),start=performance.now();
    const tick=now=>{if(disposed||obj!==animated)return;const elapsed=Math.min(now-start,animationTime);
      if(study.kind==='ability'){obj.material.opacity=elapsed < p.anticipation ? .08 : elapsed < p.anticipation + p.active ? .65 : .25;}
      else {const pts=obj.userData.points,idx=Math.min(40,Math.round(elapsed/animationTime*40));obj.position.set(pts[idx].x,pts[idx].y,0);}
      draw();if(elapsed<animationTime)raf=requestAnimationFrame(tick);else raf=0;
    };raf=requestAnimationFrame(tick);
  }
  const resize=()=>{const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();};
  function cleanup(){if(disposed)return;disposed=true;abort.abort();observer?.disconnect();controls.dispose();clear();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();ui.hidden=true;status.textContent='3D study closed.';}
  try{
    ui.hidden=false;viewport.append(renderer.domElement);rebuild();preset('iso');resize();observer=new ResizeObserver(resize);observer.observe(viewport);controls.addEventListener('change',draw);
    for(const b of root.querySelectorAll('[data-view]'))on(b,'click',()=>preset(b.dataset.view));
    for(const e of root.querySelectorAll('[data-param]'))on(e,'input',()=>{rebuild();});
    on(q('[data-play]'),'click',play);
    on(q('[data-export]'),'click',()=>{const blob=new Blob([JSON.stringify({kind:study.kind,...(study.level?{level:study.level}:{}),parameters:params()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='study-parameters.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Parameters exported as a proposal; source unchanged.';});
    status.textContent='Drag to orbit; right-drag to pan; scroll to zoom.';
    return cleanup;
  }catch(e){cleanup();throw e;}
}
