// Reproducible perspective construction for native Drawing MCP scenes.
// This is a guide, not a general-purpose 3D renderer: convex faces, painter ordering.
import {validateStudy,studyParameters} from './design-studies.mjs';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=5000);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=Math.hypot(...a);need(d>1e-8,'Degenerate camera or face');return mul(a,1/d);};
export function validateCamera(c){
 need(c&&vec(c.position)&&vec(c.target)&&Math.hypot(...sub(c.position,c.target))>.01,'Invalid camera position/target');
 need(Number.isFinite(c.fov)&&c.fov>=10&&c.fov<=120,'Invalid vertical FOV');
 need(Number.isInteger(c.width)&&Number.isInteger(c.height)&&c.width>=64&&c.height>=64&&c.width<=4096&&c.height<=4096,'Invalid viewport');
 const up=c.up??[0,1,0];need(vec(up)&&Math.hypot(...cross(sub(c.target,c.position),up))>1e-6,'Invalid camera up');
 return c;
}
export function projector(c){
 validateCamera(c);const forward=unit(sub(c.target,c.position)),right=unit(cross(forward,c.up??[0,1,0])),up=cross(right,forward),focal=c.height/2/Math.tan(c.fov*Math.PI/360);
 const camera=p=>{const d=sub(p,c.position);return [dot(d,right),dot(d,up),dot(d,forward)];};
 const screen=p=>[c.width/2+p[0]*focal/p[2],c.height/2-p[1]*focal/p[2]];
 // Clip to the near plane before projection, not by dropping individual points.
 const near=.05;
 function clip(points){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ia=a[2]>=near,ib=b[2]>=near;if(ia)out.push(a);if(ia!==ib)out.push(add(a,mul(sub(b,a),(near-a[2])/(b[2]-a[2]))));}return out;}
 // Viewport clipping prevents near-plane geometry creating enormous draw bounds.
 function clipScreen(points){let out=points;for(const [axis,limit,sign] of [[0,0,1],[0,c.width,-1],[1,0,1],[1,c.height,-1]]){const next=[];for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length],ia=sign*(a[axis]-limit)>=0,ib=sign*(b[axis]-limit)>=0;if(ia)next.push(a);if(ia!==ib){const t=(limit-a[axis])/(b[axis]-a[axis]);next.push(a.map((v,j)=>v+(b[j]-v)*t));}}out=next;}return out;}
 return {point:p=>{const v=camera(p);return v[2]>=near?{xy:screen(v),depth:v[2]}:null;},face:points=>{const cp=clip(points.map(camera));return cp.length>=3?clipScreen(cp.map(screen)):[];}};
}
const FACES=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
// Vertices in local bottom-centre coordinates, consistent with StudyViewer.
function vertices(w,h,d){return [[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[-w/2,h,-d/2],[w/2,h,-d/2],[w/2,h,d/2],[-w/2,h,d/2]];}
export function projectedFaces(study,camera,{references=true}={}){
 validateStudy(study);need(study.kind==='spatial','Perspective construction requires spatial study');
 const p=studyParameters('spatial',study.parameters??{}),proj=projector(camera),faces=[];
 for(const o of study.scene.objects){
  if(!references&&['person','prop'].includes(o.type))continue;
  const [w,baseH,d]=o.size,h=o.type==='wall'?baseH*p.wallHeight:baseH,r=(o.yaw??0)*Math.PI/180;
  const world=v=>add(o.position,[v[0]*Math.cos(r)+v[2]*Math.sin(r),v[1],-v[0]*Math.sin(r)+v[2]*Math.cos(r)]);
  // Persons are explicitly box proxies; stairs and ramps use the same footprint/rise as browser geometry.
  const solids=o.type==='stairs'?Array.from({length:o.steps},(_,i)=>vertices(w,h*(i+1)/o.steps,d/o.steps).map(v=>add(v,[0,0,-d/2+d*(i+.5)/o.steps]))):[vertices(w,h,d)];
  if(o.type==='ramp')solids[0][4][1]=solids[0][5][1]=0;
  for(const solid of solids){const vs=solid.map(world);for(const ix of FACES){
   const pts=ix.map(i=>vs[i]).filter((v,i,all)=>all.findIndex(w=>Math.hypot(...sub(v,w))<1e-8)===i);if(pts.length<3)continue;const n=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));if(Math.hypot(...n)<1e-8)continue;
   // FACES are inward oriented; reverse the normal for outward lighting.
   const normal=mul(unit(n),-1),center=mul(pts.reduce(add,[0,0,0]),1/pts.length);
   if(dot(normal,sub(camera.position,center))<=0)continue;
   const points=proj.face(pts);if(points.length<3)continue;
   const depth=dot(sub(center,camera.position),unit(sub(camera.target,camera.position)));
   faces.push({id:o.id,type:o.type,color:o.color??'#819294',normal,depth,points});
  }}
 }
 return faces.sort((a,b)=>b.depth-a.depth);
}
export function referencePackage(identity,study,camera,layers={}){
 need(identity&&['project','artefact','variant'].every(k=>typeof identity[k]==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(identity[k])),'Invalid reference identity');
 validateStudy(study);need(study.kind==='spatial','Spatial reference required');validateCamera(camera);
 return {version:1,kind:'composition-reference',identity:{...identity},study:structuredClone(study),camera:structuredClone(camera),layers:Object.fromEntries(['geometry','references','routes','sightlines','annotations'].map(k=>[k,layers[k]!==false]))};
}
export function parseReference(r){
 need(r?.version===1&&r.kind==='composition-reference','Invalid composition reference');
 return referencePackage(r.identity,r.study,r.camera,r.layers??{});
}
export function shade(color,normal,light,ambient=.45){
 need(/^#[0-9a-f]{6}$/i.test(color),'Invalid colour');
 const factor=ambient+(1-ambient)*Math.max(0,dot(normal,unit(light)));
 return '#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*factor).toString(16).padStart(2,'0')).join('');
}
