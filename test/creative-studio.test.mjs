import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMerchant} from '../examples/creative-studio/merchant.mjs';
import {buildObservatory} from '../examples/creative-studio/observatory.mjs';
import {validateDocument,mediaPaths,mediaScenePaths,motionFrameAt} from '../scripts/lib/design-studies.mjs';
import {motionScene} from '../scripts/lib/creative-kit.mjs';
const root=new URL('../examples/creative-studio/',import.meta.url);
const data=JSON.parse(readFileSync(new URL('design.json',root),'utf8'));
test('design-only studio document and declared source coverage',()=>{
 assert.equal(validateDocument(data),data);
 const variants=data.artefacts.flatMap(a=>a.variants),sources=new Set(variants.flatMap(mediaScenePaths));
 assert.equal(sources.size,11);
 const outputs=new Set();
 for(const p of sources){const s=JSON.parse(readFileSync(new URL(p,root),'utf8'));for(const step of s.steps)if(step.tool==='save_canvas')outputs.add(step.path);for(const p of Object.values(s.save))outputs.add(p);}
 for(const p of variants.flatMap(mediaPaths))assert.ok(outputs.has(p),'missing output '+p);
 const copy=structuredClone(data);copy.artefacts[0].variants[0].blocks[0].scene='../escape.scene.json';assert.throws(()=>validateDocument(copy));
});
test('committed native drawing scenes regenerate byte for byte',()=>{
 const scenes={...buildMerchant(),...buildObservatory()};
 for(const [name,s] of Object.entries(scenes))assert.equal(readFileSync(new URL(name+'.scene.json',root),'utf8'),JSON.stringify(s)+'\n',name);
 assert.equal(new Set(['peddler','wayfarer','courier'].map(k=>JSON.stringify(scenes[k+'-silhouette'].steps))).size,3);
 assert.equal(scenes.lantern.animation.frames,7);
});
test('motion timeline handles uneven holds and boundaries',()=>{
 const frames=data.artefacts.find(a=>a.id==='lantern-gesture').variants[0].blocks[0].frames;
 assert.equal(motionFrameAt(frames,249),0);assert.equal(motionFrameAt(frames,250),1);assert.equal(motionFrameAt(frames,450),3);assert.equal(motionFrameAt(frames,99999),6);
 assert.throws(()=>motionScene({frames:[{ms:0}]}));
});
