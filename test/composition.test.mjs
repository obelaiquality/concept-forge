import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projector,projectedFaces,parseReference,referencePackage,validateCamera} from '../scripts/lib/composition.mjs';
import {validateDocument,mediaPaths,mediaScenePaths} from '../scripts/lib/design-studies.mjs';
import {buildDirections} from '../examples/art-direction/build.mjs';
const root=new URL('../examples/art-direction/',import.meta.url),read=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const reference=parseReference(read('reference.json'));
test('perspective centre, aspect and near clipping',()=>{
 const c={position:[0,0,5],target:[0,0,0],fov:45,width:800,height:400},p=projector(c);
 assert.deepEqual(p.point([0,0,0]).xy,[400,200]);assert.equal(p.point([0,0,6]),null);
 const polygon=p.face([[-1,-1,4.99],[1,-1,4],[1,1,4],[-1,1,4.99]]);
 assert.ok(polygon.length>=3&&polygon.every(([x,y])=>x>=-1e-8&&x<=800+1e-8&&y>=-1e-8&&y<=400+1e-8));
 assert.throws(()=>validateCamera({...c,target:c.position}));assert.throws(()=>validateCamera({...c,fov:0}));
});
test('visible box faces and reference round trip',()=>{
 const s={kind:'spatial',scene:{objects:[{id:'cube',type:'box',position:[0,0,0],size:[2,2,2]}]}};
 const faces=projectedFaces(s,{position:[4,4,4],target:[0,1,0],fov:45,width:640,height:480});
 assert.equal(faces.length,3);assert.ok(faces.some(f=>f.normal[1]===1));assert.ok(faces.some(f=>f.normal[0]===1));assert.ok(faces.some(f=>f.normal[2]===1));
 assert.deepEqual(parseReference(JSON.parse(JSON.stringify(reference))),reference);
 assert.throws(()=>referencePackage({...reference.identity,variant:'../x'},reference.study,reference.camera));
});
test('native composition scenes regenerate and cover media',()=>{
 const scenes=buildDirections(reference),doc=validateDocument(read('design.json')),variants=doc.artefacts.flatMap(a=>a.variants);
 for(const [id,s] of Object.entries(scenes))assert.equal(readFileSync(new URL(id+'.scene.json',root),'utf8'),JSON.stringify(s)+'\n');
 assert.equal(new Set(variants.flatMap(mediaScenePaths)).size,3);
 assert.deepEqual(new Set(variants.flatMap(mediaPaths)),new Set(Object.values(scenes).map(s=>s.save.png)));
 assert.notDeepEqual(scenes['observatory-dawn'],scenes['observatory-night']);
 assert.ok(projectedFaces(reference.study,reference.camera).length>20);
});
