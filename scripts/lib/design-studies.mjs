import {validateChoice} from './choice-study.mjs';
import {validateUI} from './ui-study.mjs';
// Dependency-free, bounded design data shared by the browser and Node tests.
export const SECTIONS = ['vision','art-direction','world','narrative','storyboards','characters','levels','mechanics','abilities','ui','audio','decisions'];
const ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function safePath(p) {
  return typeof p==='string' && p.length<=240 && p.split('/').every(s=>/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s) && s!=='.' && s!=='..');
}
function need(ok,msg){if(!ok)throw new Error(msg);}
function str(x){return typeof x==='string'&&x.trim().length>0&&x.length<=4000;}
export function validateDocument(d){
  need(d?.version===1 && Array.isArray(d.artefacts) && d.artefacts.length<=100,'Invalid design document');
  const ids=new Set();
  for(const a of d.artefacts){
    need(ID.test(a.id??'')&&!ids.has(a.id),'Invalid or duplicate artefact ID');ids.add(a.id);
    need(SECTIONS.includes(a.section)&&str(a.title)&&str(a.intent),'Invalid artefact section/title/intent');
    need(['exploring','preferred','accepted'].includes(a.status),'Invalid status');
    need(Array.isArray(a.variants)&&a.variants.length>0&&a.variants.length<=20,'Invalid variants');
    const variants=new Set();
    for(const v of a.variants){
      need(ID.test(v.id??'')&&!variants.has(v.id)&&str(v.title)&&str(v.description),'Invalid or duplicate variant');variants.add(v.id);
      for(const k of ['preview','scene']) if(v[k]!==undefined) need(safePath(v[k]),'Unsafe '+k);
      if(v.preview)need(/\.(png|gif|webp|jpg|jpeg)$/i.test(v.preview),'Unsupported preview');
      if(v.scene)need(v.scene.endsWith('.scene.json'),'Unsupported scene');
      if(v.blocks!==undefined)validateBlocks(v.blocks);
      if(v.study) {need(Object.hasOwn(STUDY_CONTROLS,v.study.kind),'Unknown study kind');validateStudy(v.study);}
    }
    need(a.preferred==null||variants.has(a.preferred),'Unknown preferred variant');
    if(a.status!=='exploring')need(variants.has(a.preferred)&&str(a.decision),'Preferred or accepted needs a decision');
    if(a.questions!==undefined)need(Array.isArray(a.questions)&&a.questions.every(str),'Invalid questions');
  }
  for(const a of d.artefacts)if(a.related!==undefined)need(Array.isArray(a.related)&&new Set(a.related).size===a.related.length&&a.related.every(id=>ids.has(id)&&id!==a.id),'Unknown or duplicate related artefact');
  return d;
}
const bound=(n,lo,hi,def)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):def;
export function levelBlocks(level,wallHeight=2.5){
  const g=level?.grid,m=level?.cell_m??1;
  need(Array.isArray(g)&&g.length>0&&g.length<=128&&typeof g[0]==='string'&&g[0].length>0&&g[0].length<=128&&g.every(r=>typeof r==='string'&&r.length===g[0].length),'Invalid level grid');
  need(Number.isFinite(m)&&m>=.1&&m<=10,'Invalid cell size');
  need(g.every(row=>[...row].every(t=>'#.SG~^E*?!TL123ABC D_cHK'.includes(t))),'Unknown level cell');
  const w=g[0].length,h=g.length,blocks=[],markers=[];
  const solid={'#':bound(wallHeight,.5,8,2.5),'H':1.8,'c':1,'L':3,'A':2,'B':2,'C':2};
  for(let y=0;y<h;y++){
    for(let x=0;x<w;){
      const t=g[y][x];let end=x+1;while(end<w&&g[y][end]===t)end++;
      if(t!==' '&&t!=='~'&&t!=='_') {
        const height=Object.hasOwn(solid,t)?solid[t]:.12;
        blocks.push({x:((x+end)/2-w/2)*m,z:(y+.5-h/2)*m,width:(end-x)*m,depth:m,height,kind:Object.hasOwn(solid,t)||['D','^','K'].includes(t)?t:'floor'});
      }
      if('SGE*!?T123'.includes(t)&&t!==' ')for(let k=x;k<end;k++)markers.push({x:(k+.5-w/2)*m,z:(y+.5-h/2)*m,kind:t});
      x=end;
    }
  }
  return {width:w*m,depth:h*m,blocks,markers};
}
export function abilityParams(p={}){
  return {shape:['ring','cone','beam'].includes(p.shape)?p.shape:'ring',range:bound(p.range,1,12,4),height:bound(p.height,.25,4,1),angle:bound(p.angle,15,120,35),anticipation:bound(p.anticipation,100,1500,300),active:bound(p.active,50,1500,250),recovery:bound(p.recovery,50,1500,350)};
}
export function hitTarget(p,x,z){
  const a=abilityParams(p),d=Math.hypot(x,z);
  if(a.shape==='ring')return d<=a.range;
  if(a.shape==='beam')return x>=0&&x<=a.range&&Math.abs(z)<=.5;
  return d<=a.range&&Math.abs(Math.atan2(z,x))<=a.angle*Math.PI/360;
}
export function trajectory(speed,angle,gravity=9.81){
  speed=bound(speed,1,20,8);angle=bound(angle,10,80,45);gravity=bound(gravity,1,30,9.81);
  const r=angle*Math.PI/180,vy=speed*Math.sin(r),vx=speed*Math.cos(r),flight=2*vy/gravity;
  return Array.from({length:41},(_,i)=>{const t=flight*i/40;return {x:vx*t,y:Math.max(0,vy*t-gravity*t*t/2),t};});
}

const range=(label,min,max,step,value)=>({label,min,max,step,value});
export const STUDY_CONTROLS=Object.freeze({
 level:{wallHeight:range('Wall height (m)',.5,6,.5,2.5)},
 ability:{shape:{label:'Shape',options:['ring','cone','beam'],value:'ring'},range:range('Range (m)',1,12,.5,4),height:range('Height (m)',.25,4,.25,1),angle:range('Spread (deg)',15,120,5,35),anticipation:range('Anticipation (ms)',100,1500,50,300),active:range('Active (ms)',50,1500,50,250),recovery:range('Recovery (ms)',50,1500,50,350)},
 projectile:{speed:range('Launch speed (m/s)',1,20,.5,8),angle:range('Launch angle (deg)',10,80,5,45),gravity:range('Gravity (m/s²)',1,30,.01,9.81),launchHeight:range('Launch height (m)',0,3,.1,1.4),coverHeight:range('Cover height (m)',0,4,.1,1.5),coverDistance:range('Cover distance (m)',1,20,.5,4),targetDistance:range('Target distance (m)',1,40,.5,10),playback:{label:'Playback speed',options:['0.25','0.5','1','2'],value:'1'}},
 spatial:{wallHeight:range('Wall height multiplier',.5,2,.1,1)}
});
export function studyParameters(kind,params={}){
 need(Object.hasOwn(STUDY_CONTROLS,kind),'Unknown study kind');
 need(params&&typeof params==='object'&&!Array.isArray(params),'Invalid parameters');
 const spec=STUDY_CONTROLS[kind];
 for(const k of Object.keys(params))need(Object.hasOwn(spec,k),'Unknown parameter '+k);
 return Object.fromEntries(Object.entries(spec).map(([k,s])=>{
  const v=Object.hasOwn(params,k)?params[k]:s.value;
  need(s.options?s.options.includes(v):Number.isFinite(v)&&v>=s.min&&v<=s.max,'Invalid parameter '+k);return [k,v];
 }));
}
const vector=(v,lo=-500,hi=500)=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&x>=lo&&x<=hi);
const color=x=>x===undefined||typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
export function validateSpatial(s){
 need(s&&Array.isArray(s.objects)&&s.objects.length>0&&s.objects.length<=150,'Invalid spatial objects');
 const ids=new Set();
 for(const o of s.objects){
  need(o&&ID.test(o.id??'')&&!ids.has(o.id),'Invalid spatial object ID');ids.add(o.id);
  need(['box','wall','platform','stairs','ramp','person','prop'].includes(o.type),'Unknown spatial object type');
  need(vector(o.position)&&vector(o.size,.05,100)&&color(o.color),'Invalid spatial dimensions or color');
  need(o.yaw===undefined||Number.isFinite(o.yaw)&&Math.abs(o.yaw)<=360,'Invalid yaw');
  if(o.type==='stairs')need(Number.isInteger(o.steps)&&o.steps>=2&&o.steps<=32,'Invalid stair count');
  if(o.label!==undefined)need(str(o.label),'Invalid object label');
 }
 for(const k of ['routes','sightlines']){
  const lines=s[k]??[];need(Array.isArray(lines)&&lines.length<=30,'Invalid '+k);
  for(const l of lines)need(str(l.label)&&Array.isArray(l.points)&&l.points.length>=2&&l.points.length<=100&&l.points.every(p=>vector(p))&&color(l.color),'Invalid spatial line');
 }
 const cameras=s.cameras??[];need(Array.isArray(cameras)&&cameras.length<=12,'Invalid cameras');
 for(const c of cameras)need(str(c.label)&&vector(c.position)&&vector(c.target)&&c.position.some((x,i)=>x!==c.target[i]),'Invalid camera');
 return s;
}
export function validateStudy(s){
 need(s&&Object.hasOwn(STUDY_CONTROLS,s.kind),'Unknown study');studyParameters(s.kind,s.parameters??{});
 if(s.kind==='level')need(str(s.level),'Missing level reference');
 if(s.kind==='spatial')validateSpatial(s.scene);return s;
}
export function studyProposal(identity,study,parameters,notes=''){
 need(identity&&['project','artefact','variant'].every(k=>ID.test(identity[k]??'')),'Invalid study identity');
 validateStudy(study);need(typeof notes==='string'&&notes.length<=4000,'Invalid notes');
 return {version:1,project:identity.project,artefact:identity.artefact,derived_from:identity.variant,study:{...study,parameters:studyParameters(study.kind,parameters)},notes};
}
export function readProposal(p,identity,study){
 need(p?.version===1&&p.project===identity.project&&p.artefact===identity.artefact&&p.derived_from===identity.variant,'Proposal belongs to another variant');
 validateStudy(p.study);need(p.study.kind===study.kind,'Study type differs');
 return studyProposal(identity,study,p.study.parameters,p.notes??'');
}
export function projectileStudy(parameters={}){
 const p=studyParameters('projectile',parameters),a=p.angle*Math.PI/180,vx=p.speed*Math.cos(a),vy=p.speed*Math.sin(a),g=p.gravity,h=p.launchHeight;
 const flight=(vy+Math.sqrt(vy*vy+2*g*h))/g,range=vx*flight;
 const y=x=>h+vy*x/vx-g*(x/vx)**2/2;
 const obstacles=[...(p.coverHeight>0?[{id:'cover',x:p.coverDistance,width:.35,height:p.coverHeight}]:[]),{id:'target',x:p.targetDistance,width:.6,height:1.8}];
 function intersect(o){
  const lo=Math.max(0,o.x-o.width/2),hi=Math.min(range,o.x+o.width/2);
  if(hi<lo)return null;if(y(lo)>=-1e-8&&y(lo)<=o.height+1e-8)return lo;
  const disc=vy*vy+2*g*(h-o.height);if(disc<0)return null;
  return [(vy-Math.sqrt(disc))/g*vx,(vy+Math.sqrt(disc))/g*vx].filter(x=>x>=lo-1e-8&&x<=hi+1e-8).sort((a,b)=>a-b)[0]??null;
 }
 const hits=obstacles.map(o=>({id:o.id,x:intersect(o)})).filter(o=>o.x!==null).sort((a,b)=>a.x-b.x);
 const impact=hits[0]??{id:'ground',x:range};impact.y=Math.max(0,y(impact.x));impact.t=impact.x/vx;
 const points=Array.from({length:81},(_,i)=>{const t=flight*i/80,x=vx*t;return {x,y:Math.max(0,y(x)),t};});
 const apex={x:vx*vy/g,y:h+vy*vy/(2*g)};
 return {parameters:p,points,obstacles,impact,range,flight,apex,clearance:p.coverHeight>0&&range>=p.coverDistance+.175?Math.min(y(p.coverDistance-.175),y(p.coverDistance+.175))-p.coverHeight:null};
}

// Ordered creative media. Existing single-preview variants remain valid.
const isImage=p=>safePath(p)&&/\.(png|jpg|jpeg|webp|gif)$/i.test(p);
export function validateBlocks(blocks){
 need(Array.isArray(blocks)&&blocks.length<=40,'Invalid media blocks');
 for(const b of blocks){
  need(b&&['text','image','gallery','motion','study','ui','choice'].includes(b.kind),'Unknown media block');
  if(b.title!==undefined)need(str(b.title),'Invalid block title');
  const source=x=>{if(x.scene!==undefined)need(safePath(x.scene)&&x.scene.endsWith('.scene.json'),'Invalid media scene');};source(b);
  if(b.kind==='text')need(str(b.text),'Invalid text block');
  if(b.kind==='image')need(isImage(b.path)&&str(b.alt),'Invalid image block');
  if(b.kind==='gallery'){
   need(Array.isArray(b.images)&&b.images.length>0&&b.images.length<=16,'Invalid gallery');
   for(const i of b.images){need(isImage(i.path)&&str(i.alt),'Invalid gallery image');source(i);}
  }
  if(b.kind==='motion'){
   need(Array.isArray(b.frames)&&b.frames.length>=2&&b.frames.length<=120,'Invalid motion frames');
   let total=0;
   for(const frame of b.frames){need(isImage(frame.path)&&/\.png$/i.test(frame.path)&&Number.isInteger(frame.durationMs)&&frame.durationMs>=20&&frame.durationMs<=60000&&str(frame.label),'Invalid motion frame');total+=frame.durationMs;source(frame);}
   need(total<=600000,'Motion exceeds ten minutes');
   if(b.gif!==undefined)need(isImage(b.gif)&&/\.gif$/i.test(b.gif),'Invalid GIF');
  }
  if(b.kind==='study')validateStudy(b.study);
  if(b.kind==='ui')validateUI(b);
  if(b.kind==='choice')validateChoice(b);
 }
 return blocks;
}
export function mediaPaths(v){
 const result=new Set(v.preview?[v.preview]:[]);
 for(const b of v.blocks??[]){
  if(b.kind==='image')result.add(b.path);
  if(b.kind==='gallery')for(const i of b.images)result.add(i.path);
  if(b.kind==='motion'){for(const frame of b.frames)result.add(frame.path);if(b.gif)result.add(b.gif);}
  if(b.kind==='ui')for(const state of b.states)result.add(state.path);
  if(b.kind==='choice')for(const node of b.nodes)if(node.image)result.add(node.image);
 }
 return [...result];
}
export function motionFrameAt(frames,ms){
 const total=frames.reduce((s,f)=>s+f.durationMs,0);
 const t=Math.max(0,Math.min(total,Number.isFinite(ms)?ms:0));
 let elapsed=0;for(let i=0;i<frames.length;i++){elapsed+=frames[i].durationMs;if(t<elapsed)return i;}
 return frames.length-1;
}

export function mediaScenePaths(v){const paths=new Set(v.scene?[v.scene]:[]);for(const b of v.blocks??[]){if(b.scene)paths.add(b.scene);for(const i of b.images??[])if(i.scene)paths.add(i.scene);for(const f of b.frames??[])if(f.scene)paths.add(f.scene);for(const s of b.states??[])if(s.scene)paths.add(s.scene);for(const n of b.nodes??[])if(n.scene)paths.add(n.scene);}return [...paths];}
