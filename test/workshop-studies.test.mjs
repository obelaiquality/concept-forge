import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildStudies} from '../examples/workshop-studies/build.mjs';
import {solvePose,reachArm,segmentError} from '../scripts/lib/pose-study.mjs';
import {validateUI,nextUI} from '../scripts/lib/ui-study.mjs';
import {validateDocument,mediaPaths,mediaScenePaths} from '../scripts/lib/design-studies.mjs';
const root=new URL('../examples/workshop-studies/',import.meta.url);
const doc=validateDocument(JSON.parse(readFileSync(new URL('design.json',root),'utf8'))),data=buildStudies();
test('character construction retains limb lengths and exact hand contact',()=>{
 for(const [i,j] of data.joints.entries()){
  assert.ok(segmentError(data.rig,j)<1e-8);
  const p=data.poses[i];if(p.contact){const a=p.handle*Math.PI/180;assert.ok(Math.hypot(j.frontArm[2][0]-(316+Math.sin(a)*78),j.frontArm[2][1]-(244-Math.cos(a)*78))<1e-8);}
 }
 assert.throws(()=>reachArm(data.rig,[0,0],[1000,1000]));
 assert.throws(()=>solvePose({...data.rig,forearm:0},{}));
});
test('native workshop source regeneration and full media coverage',()=>{
 const variants=doc.artefacts.flatMap(a=>a.variants),sources=new Set(variants.flatMap(mediaScenePaths));
 assert.equal(sources.size,10);
 const outputs=new Set();
 for(const [id,s] of Object.entries(data.scenes)){assert.equal(readFileSync(new URL(id+'.scene.json',root),'utf8'),JSON.stringify(s)+'\n',id);for(const step of s.steps)if(step.tool==='save_canvas')outputs.add(step.path);for(const p of Object.values(s.save))outputs.add(p);}
 assert.deepEqual(new Set(variants.flatMap(mediaPaths)),outputs);
 assert.equal(data.scenes.lever.animation.frames,7);assert.equal(data.scenes.activation.animation.frames,5);
});
test('UI state transitions and disabled actions',()=>{
 const b=doc.artefacts.find(a=>a.id==='module-ui').variants[0].blocks[0];
 assert.equal(validateUI(b),b);assert.equal(nextUI(b,'idle','repair'),'idle');assert.equal(nextUI(b,'idle','inspect'),'inspected');assert.equal(nextUI(b,'inspected','repair'),'complete');assert.equal(nextUI(b,'complete','reset'),'idle');
 const wrong=structuredClone(b);wrong.states[0].actions[0].target='nonexistent';assert.throws(()=>validateUI(wrong));
 const unsafe=structuredClone(b);unsafe.states[0].path='../escape.png';assert.throws(()=>validateUI(unsafe));
 const outside=structuredClone(b);outside.states[0].actions[0].rect=[.9,0,.5,.3];assert.throws(()=>validateUI(outside));
});
