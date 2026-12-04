import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {loadScene,runScene} from '../scripts/forge.mjs';
test('native Drawing MCP animation exports GIF and tracks cache',{timeout:90000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'forge-animation-'));
  try {
    const source=JSON.parse(readFileSync(new URL('../examples/saltline/studies/pulse.scene.json',import.meta.url),'utf8'));
    const file=join(dir,'pulse.scene.json');writeFileSync(file,JSON.stringify(source));
    const s=loadScene(file);assert.equal(s.outputs.length,2);
    const log=()=>{};assert.equal((await runScene(s,{log})).cached,false);
    const gif=readFileSync(join(dir,'out/pulse.gif'));assert.equal(gif.subarray(0,6).toString(),'GIF89a');assert.ok(gif.length>100);
    assert.equal((await runScene(s,{log})).cached,true);
    rmSync(join(dir,'out/pulse.gif'));assert.equal((await runScene(s,{log})).cached,false);
    assert.deepEqual(readFileSync(join(dir,'out/pulse.gif')),gif);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
