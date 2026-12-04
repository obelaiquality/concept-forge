import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {engineFingerprint} from '../scripts/lib/engine-fingerprint.mjs';
import {exportIntent} from '../scripts/lib/studio-handoff.mjs';
const fixture=t=>{const dir=mkdtempSync(join(tmpdir(),'cf-handoff-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return dir;};
test('new runtime modules change cache identity without hard-coded filenames',t=>{
 const root=fixture(t),src=join(root,'src');mkdirSync(src);const server=join(src,'server.js'),runner=join(root,'runner.mjs');writeFileSync(server,'server');writeFileSync(runner,'runner');
 const a=engineFingerprint(server,runner);writeFileSync(join(src,'pbr.js'),'new');const b=engineFingerprint(server,runner);assert.notEqual(a,b);writeFileSync(join(src,'pbr.js'),'refined');assert.notEqual(b,engineFingerprint(server,runner));
});
test('creative handoff uses existing document validation and preserves alternatives/status',t=>{
 const dir=fixture(t),doc={version:1,artefacts:[{id:'wheel',section:'characters',title:'Wheel',intent:'Explore forms',status:'exploring',variants:[{id:'a',title:'A',description:'First',preview:'a.png'},{id:'b',title:'B',description:'Second'}]}]};
 writeFileSync(join(dir,'design.json'),JSON.stringify(doc));
 const r=exportIntent(dir,{project:'pilot',artefact:'wheel',variant:'a',commit:'a'.repeat(40)});
 assert.equal(r.productionStatus,'NOT_ACCEPTED');assert.equal(r.selection.status,'exploring');assert.equal(r.references[0].status,'pending');assert.equal(r.references[0].sha256,null);assert.equal(r.variant.id,'a');
 assert.throws(()=>exportIntent(dir,{project:'pilot',artefact:'wheel',variant:'missing',commit:'a'.repeat(40)}));
 doc.artefacts[0].variants[0].preview='../escape.png';writeFileSync(join(dir,'design.json'),JSON.stringify(doc));
 assert.throws(()=>exportIntent(dir,{project:'pilot',artefact:'wheel',variant:'a',commit:'a'.repeat(40)}));
});
