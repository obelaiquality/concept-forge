import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateDocument,safePath,levelBlocks,abilityParams,hitTarget,trajectory} from '../scripts/lib/design-studies.mjs';
const sample=JSON.parse(readFileSync(new URL('../examples/saltline/design.json',import.meta.url),'utf8'));
test('example document and paths',()=>{assert.equal(validateDocument(sample),sample);for(const p of ['../x','/x','a/../b','https://x','a\\b','%2e%2e/x'])assert.equal(safePath(p),false);});
test('reject duplicate and invalid preferred variants',()=>{let d=structuredClone(sample);d.artefacts.push(d.artefacts[0]);assert.throws(()=>validateDocument(d));d=structuredClone(sample);d.artefacts[0].preferred='missing';assert.throws(()=>validateDocument(d));});
test('level layout metres, gaps and walls',()=>{const l=levelBlocks({cell_m:2,grid:['S#~','._G']},4);assert.equal(l.width,6);assert.equal(l.depth,4);assert.equal(l.markers.length,2);assert.equal(l.blocks.find(b=>b.kind==='#').height,4);assert.equal(l.blocks.length,4);assert.throws(()=>levelBlocks({cell_m:1,grid:['S','GG']}));});
test('ability parameters clamp and hit footprints',()=>{assert.equal(abilityParams({range:100}).range,12);assert.equal(hitTarget({shape:'ring',range:2},-1,0),true);assert.equal(hitTarget({shape:'cone',range:4,angle:35},-1,0),false);assert.equal(hitTarget({shape:'beam',range:4},2,1),false);assert.equal(hitTarget({shape:'cone',range:4,angle:35},2,0),true);});
test('ballistic study has a bounded deterministic trajectory',()=>{const p=trajectory(8,45);assert.equal(p.length,41);assert.equal(p[0].x,0);assert.ok(p[20].y>0);assert.ok(p.at(-1).y<1e-9);assert.ok(Math.abs(p.at(-1).x-64/9.81)<1e-9);assert.deepEqual(p,trajectory(8,45));});

import {studyParameters,studyProposal,readProposal,validateSpatial,projectileStudy} from '../scripts/lib/design-studies.mjs';
test('saved parameters and identified proposal round trip',()=>{
 const id={project:'saltline',artefact:'trajectory-experiment',variant:'ballistic'},study={kind:'projectile',parameters:{speed:10}};
 const p=studyProposal(id,study,{...studyParameters('projectile',study.parameters),angle:40},'test');
 assert.equal(p.study.parameters.speed,10);assert.equal(readProposal(JSON.parse(JSON.stringify(p)),id,study).study.parameters.angle,40);
 assert.throws(()=>readProposal(p,{...id,variant:'other'},study));assert.throws(()=>studyParameters('projectile',{speed:'10'}));assert.throws(()=>studyParameters('ability',{range:100}));
});
test('projectile first impact and clearance',()=>{
 const low=projectileStudy({speed:10,angle:10}),high=projectileStudy({speed:10,angle:40});
 assert.equal(low.impact.id,'cover');assert.ok(low.impact.x<4);assert.equal(high.impact.id,'target');assert.ok(high.clearance>0);
 const ground=projectileStudy({speed:2,angle:10,coverHeight:0,targetDistance:40});assert.equal(ground.impact.id,'ground');
 assert.ok(Math.abs(ground.impact.y)<1e-8);
});
test('spatial bounds and references',()=>{
 const s={objects:[{id:'stairs',type:'stairs',position:[0,0,0],size:[2,3,4],steps:12}],routes:[{label:'route',points:[[0,0,0],[0,3,4]]}]};
 assert.equal(validateSpatial(s),s);assert.throws(()=>validateSpatial({...s,objects:[{...s.objects[0],steps:100}]}));
 const d=structuredClone(sample);d.artefacts[0].related=['not-found'];assert.throws(()=>validateDocument(d));assert.throws(()=>levelBlocks({grid:['SXG'],cell_m:1}));
});
