// Run after docs-site npm run build. Playwright is isolated from the core runtime.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const pw=process.env.CF_PLAYWRIGHT_ROOT;
if(!pw)throw Error('Set CF_PLAYWRIGHT_ROOT to an isolated playwright install prefix');
const {chromium}=await import(pathToFileURL(join(pw,'node_modules/playwright/index.mjs')).href);
const server=spawn(process.execPath,['node_modules/astro/astro.js','preview','--host','127.0.0.1','--port','4321'],{cwd:resolve('docs-site'),stdio:'inherit'});
const url='http://127.0.0.1:4321/concept-forge/examples/saltline/';
let browser;
try{
 let ready=false;
 for(let i=0;i<60;i++){try{const r=await fetch(url);if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}
 assert.ok(ready,'Astro preview failed to start');
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 const dir=resolve('browser-study-screenshots');mkdirSync(dir,{recursive:true});
 const study=id=>page.locator('.cf-study[data-identity*=\'"variant":"'+id+'"\']');
 async function open(s){await s.locator('xpath=ancestor::details[1]').evaluate(e=>e.open=true);await s.locator('[data-start]').click();await s.locator('canvas').waitFor({timeout:30000});}
 async function value(s,name,v){await s.locator('[data-param="'+name+'"]').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);}
 const high=study('ballistic'),low=study('low-arc'),spatial=study('vertical-study');
 await open(high);assert.equal(await high.locator('[data-param=angle]').inputValue(),'40');assert.match(await high.locator('[data-readout]').innerText(),/First impact: target/);
 await high.locator('[data-view=side]').click();await high.screenshot({path:join(dir,'projectile-high.png')});
 await value(high,'angle',10);assert.match(await high.locator('[data-readout]').innerText(),/First impact: cover/);
 await high.locator('[data-notes]').fill('Browser round trip');
 const downloadPromise=page.waitForEvent('download');await high.locator('[data-export]').click();const download=await downloadPromise;
 const exported=JSON.parse(readFileSync(await download.path(),'utf8'));assert.equal(exported.derived_from,'ballistic');assert.equal(exported.study.parameters.angle,10);
 await high.locator('[data-reset]').click();assert.equal(await high.locator('[data-param=angle]').inputValue(),'40');
 await high.locator('[data-import]').setInputFiles({name:'proposal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-status]')].some(e=>e.textContent.includes('Proposal loaded')));
 assert.equal(await high.locator('[data-param=angle]').inputValue(),'10');assert.equal(await high.locator('[data-notes]').inputValue(),'Browser round trip');
 await high.locator('[data-close]').click();await open(high);assert.equal(await high.locator('[data-param=angle]').inputValue(),'40');await high.locator('[data-close]').click();
 await open(low);assert.match(await low.locator('[data-readout]').innerText(),/First impact: cover/);await low.locator('[data-view=side]').click();await low.screenshot({path:join(dir,'projectile-low.png')});await low.locator('[data-close]').click();
 await open(spatial);assert.match(await spatial.locator('[data-readout]').innerText(),/8 objects/);await spatial.locator('[data-camera="0"]').click();await spatial.locator('[data-view=iso]').click();await spatial.screenshot({path:join(dir,'vertical-study.png')});await spatial.locator('[data-layer=routes]').uncheck();assert.equal(await spatial.locator('[data-layer=routes]').isChecked(),false);await spatial.locator('[data-close]').click();
 assert.deepEqual(errors,[]);console.log('PASS: projectile variants, saved defaults, parameter export/import/reset, close/reopen, spatial camera and layers');
}finally{await browser?.close();server.kill();}
