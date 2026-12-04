// A small, deterministic design sketch for dialogue, quests and resource decisions.
// No executable project code, persistence, random events or runtime game engine.
const need=(v,m)=>{if(!v)throw Error(m);};
const id=v=>typeof v==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<=80;
const text=(v,n=400)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const safe=v=>typeof v==='string'&&v.length<=240&&v.split('/').every(s=>/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s));
export function validateChoice(b){
 need(obj(b)&&Array.isArray(b.resources)&&b.resources.length<=12,'Invalid resources');
 const resources=new Map();
 for(const r of b.resources){need(id(r.id)&&!resources.has(r.id)&&text(r.label,80)&&integer(r.max,1,10000)&&integer(r.initial,0,r.max),'Invalid resource');resources.set(r.id,r);}
 need(Array.isArray(b.nodes)&&b.nodes.length>0&&b.nodes.length<=60,'Invalid nodes');
 const nodes=new Map();
 for(const n of b.nodes){
  need(id(n.id)&&!nodes.has(n.id)&&text(n.title,120)&&text(n.text,2000),'Invalid node');nodes.set(n.id,n);
  if(n.speaker!==undefined)need(text(n.speaker,80),'Invalid speaker');
  if(n.objective!==undefined)need(text(n.objective,240),'Invalid objective');
  if(n.image!==undefined)need(safe(n.image)&&/\.png$/i.test(n.image),'Invalid node image');
  if(n.scene!==undefined)need(safe(n.scene)&&n.scene.endsWith('.scene.json'),'Invalid node scene');
  need(Array.isArray(n.choices)&&n.choices.length<=10,'Invalid choices');
  const ids=new Set();
  for(const c of n.choices){
   need(id(c.id)&&!ids.has(c.id)&&text(c.label,240)&&id(c.target),'Invalid choice');ids.add(c.id);
   if(c.feedback!==undefined)need(text(c.feedback,400),'Invalid feedback');
   for(const [k,v] of Object.entries(c.requires??{}))need(resources.has(k)&&integer(v,0,resources.get(k).max),'Invalid requirement');
   for(const [k,v] of Object.entries(c.delta??{}))need(resources.has(k)&&integer(v,-resources.get(k).max,resources.get(k).max),'Invalid resource delta');
   need(obj(c.requires??{})&&obj(c.delta??{}),'Invalid conditions');
  }
 }
 need(nodes.has(b.initial),'Unknown start node');
 for(const n of b.nodes)for(const c of n.choices)need(nodes.has(c.target),'Unknown choice target');
 const seen=new Set(),todo=[b.initial];while(todo.length){const k=todo.pop();if(seen.has(k))continue;seen.add(k);for(const c of nodes.get(k).choices)todo.push(c.target);}
 need(seen.size===nodes.size,'Unreachable narrative node in topology');
 return b;
}
export function startChoice(b){validateChoice(b);return {node:b.initial,resources:Object.fromEntries(b.resources.map(r=>[r.id,r.initial])),history:[],feedback:''};}
export function choiceAvailability(b,state,c){
 if(state.history.length>=100)return 'Study limit reached; reset or undo.';
 for(const r of b.resources){
  const v=state.resources[r.id],required=Object.hasOwn(c.requires??{},r.id)?c.requires[r.id]:0,d=Object.hasOwn(c.delta??{},r.id)?c.delta[r.id]:0;
  if(v<required||v+d<0)return 'Requires '+Math.max(required,-d)+' '+r.label;
  if(v+d>r.max)return r.label+' capacity exceeded';
 }
 return null;
}
export function applyChoice(b,state,choiceId){
 const node=b.nodes.find(n=>n.id===state.node),c=node?.choices.find(c=>c.id===choiceId);need(c,'Unknown choice');
 const reason=choiceAvailability(b,state,c);need(!reason,reason??'Unavailable');
 return {node:c.target,resources:Object.fromEntries(b.resources.map(r=>[r.id,state.resources[r.id]+(Object.hasOwn(c.delta??{},r.id)?c.delta[r.id]:0)])),history:[...state.history,{node:state.node,choice:c.id}],feedback:c.feedback??''};
}
export function replayChoice(b,history){
 need(Array.isArray(history)&&history.length<=100,'Invalid history');let s=startChoice(b);
 for(const h of history){need(h.node===s.node,'History node mismatch');s=applyChoice(b,s,h.choice);}return s;
}
