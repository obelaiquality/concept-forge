// Bounded image-backed interaction states. No arbitrary scripts or HTML in design data.
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=80;
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=400;
const path=x=>typeof x==='string'&&x.length<=240&&x.split('/').every(s=>/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s))&&/\.png$/i.test(x);
export function validateUI(b){
 need(b&&Array.isArray(b.states)&&b.states.length>=1&&b.states.length<=20,'Invalid UI states');
 const ids=new Set();
 for(const s of b.states){
  need(id(s.id)&&!ids.has(s.id)&&str(s.label)&&path(s.path),'Invalid UI state');ids.add(s.id);
  if(s.scene!==undefined)need(typeof s.scene==='string'&&s.scene.length<=240&&s.scene.split('/').every(x=>/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(x))&&s.scene.endsWith('.scene.json'),'Invalid UI scene');
  need(Array.isArray(s.actions)&&s.actions.length<=12,'Invalid UI actions');
  const actions=new Set();
  for(const a of s.actions){
   need(id(a.id)&&!actions.has(a.id)&&str(a.label),'Invalid UI action');actions.add(a.id);
   const r=a.rect;need(Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]>.01&&r[3]>.01&&r[0]+r[2]<=1+1e-9&&r[1]+r[3]<=1+1e-9,'Invalid hotspot');
   need(a.disabled===true?a.target===undefined:id(a.target),'Invalid UI transition');
  }
 }
 need(ids.has(b.initial),'Invalid initial state');
 for(const s of b.states)for(const a of s.actions)if(!a.disabled)need(ids.has(a.target),'Unknown UI target');
 return b;
}
export function nextUI(b,state,action){
 validateUI(b);const s=b.states.find(s=>s.id===state);need(s,'Unknown current state');const a=s.actions.find(a=>a.id===action);need(a,'Unknown action');return a.disabled?state:a.target;
}
