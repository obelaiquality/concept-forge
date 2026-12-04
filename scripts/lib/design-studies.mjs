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
      if(v.study) {need(['level','ability','projectile'].includes(v.study.kind),'Unknown study kind');if(v.study.kind==='level')need(str(v.study.level),'Missing level reference');}
    }
    need(a.preferred==null||variants.has(a.preferred),'Unknown preferred variant');
    if(a.status!=='exploring')need(variants.has(a.preferred)&&str(a.decision),'Preferred or accepted needs a decision');
    if(a.questions!==undefined)need(Array.isArray(a.questions)&&a.questions.every(str),'Invalid questions');
  }
  return d;
}
const bound=(n,lo,hi,def)=>Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):def;
export function levelBlocks(level,wallHeight=2.5){
  const g=level?.grid,m=level?.cell_m;
  need(Array.isArray(g)&&g.length>0&&g.length<=128&&typeof g[0]==='string'&&g[0].length>0&&g[0].length<=128&&g.every(r=>typeof r==='string'&&r.length===g[0].length),'Invalid level grid');
  need(Number.isFinite(m)&&m>=.1&&m<=10,'Invalid cell size');
  const w=g[0].length,h=g.length,blocks=[],markers=[];
  const solid={'#':bound(wallHeight,.5,8,2.5),'H':1.8,'c':1,'L':3,'A':2,'B':2,'C':2};
  for(let y=0;y<h;y++){
    for(let x=0;x<w;){
      const t=g[y][x];let end=x+1;while(end<w&&g[y][end]===t)end++;
      if(t!==' '&&t!=='~'&&t!=='_') {
        const height=Object.hasOwn(solid,t)?solid[t]:.12;
        blocks.push({x:((x+end)/2-w/2)*m,z:(y+.5-h/2)*m,width:(end-x)*m,depth:m,height,kind:Object.hasOwn(solid,t)?t:'floor'});
      }
      if('SGE*!?T123'.includes(t)&&t!==' ')for(let k=x;k<end;k++)markers.push({x:(k+.5-w/2)*m,z:(y+.5-h/2)*m,kind:t});
      x=end;
    }
  }
  return {width:w*m,depth:h*m,blocks,markers};
}
export function abilityParams(p={}){
  return {shape:['ring','cone','beam'].includes(p.shape)?p.shape:'ring',range:bound(p.range,1,12,4),height:bound(p.height,.25,4,1),angle:bound(p.angle,15,120,35),anticipation:bound(p.anticipation,100,1500,300),active:250,recovery:350};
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
