// Run after docs-site npm run build. Playwright is isolated from the core runtime.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdirSync,readFileSync,statSync,createReadStream} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const pw=process.env.CF_PLAYWRIGHT_ROOT;
if(!pw)throw Error('Set CF_PLAYWRIGHT_ROOT to an isolated playwright install prefix');
const {chromium}=await import(pathToFileURL(join(pw,'node_modules/playwright/index.mjs')).href);
const dist=resolve('docs-site/dist');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg','.json':'application/json','.woff2':'font/woff2'};
const server=createServer((req,res)=>{try{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(!p.startsWith('/concept-forge/')){res.writeHead(404).end();return;}
 let file=resolve(dist,p.slice('/concept-forge/'.length));
 if(file!==dist&&!file.startsWith(dist+'/')){res.writeHead(403).end();return;}
 if(statSync(file).isDirectory())file=join(file,'index.html');
 const ext=file.slice(file.lastIndexOf('.'));res.writeHead(200,{'Content-Type':mime[ext]??'application/octet-stream'});createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end();}});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(4321,'127.0.0.1',ok);});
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
 await page.goto('http://127.0.0.1:4321/concept-forge/examples/creative-studio/');
 const art=page.locator('#merchant-form');await art.waitFor();
 assert.equal(await art.locator('details').count(),3);
 for(const img of await art.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0));}
 await art.screenshot({path:join(dir,'merchant-directions.png')});
 const world=page.locator('#observatory-composition');assert.equal(await world.locator('details').count(),3);
 for(const img of await world.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());}
 await world.screenshot({path:join(dir,'observatory-compositions.png')});
 const motion=page.locator('#lantern-gesture .cf-motion');await motion.waitFor();await motion.locator('[data-frame]').evaluate(e=>e.decode());
 assert.equal(await motion.locator('[data-jump]').count(),7);
 await motion.locator('[data-jump="3"]').click();assert.match(await motion.locator('[data-caption]').innerText(),/Hold/);
 await motion.locator('[data-prev]').click();assert.match(await motion.locator('[data-caption]').innerText(),/Lift/);
 await motion.locator('[data-time]').evaluate(e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));});
 assert.match(await motion.locator('[data-caption]').innerText(),/Rest/);
 await motion.locator('[data-speed]').selectOption('2');await motion.locator('[data-loop]').uncheck();await motion.locator('[data-play]').click();
 await page.waitForFunction(()=>document.querySelector('#lantern-gesture [data-play]').textContent==='Play',{},{timeout:5000});
 await motion.locator('[data-jump="3"]').click();await motion.locator('[data-frame]').evaluate(e=>e.decode());await motion.screenshot({path:join(dir,'lantern-motion.png')});
 const animatic=page.locator('#opening-animatic .cf-motion');assert.equal(await animatic.count(),2);
 assert.match(await animatic.nth(0).locator('[data-caption]').innerText(),/Wide/);
 assert.match(await animatic.nth(1).locator('[data-caption]').innerText(),/Cold open/);
 await page.locator('#opening-animatic').screenshot({path:join(dir,'animatic-variants.png')});
 console.log('PASS: native creative images, distinct alternatives, motion frame stepping, timeline, playback and storyboard ordering');
 await page.goto('http://127.0.0.1:4321/concept-forge/examples/art-direction/');
 const comp=page.locator('#observatory-composition .cf-study');await open(comp);
 await comp.locator('[data-camera="0"]').click();
 for(const name of ['routes','sightlines','annotations'])await comp.locator('[data-layer='+name+']').uncheck();
 const jsonEvent=page.waitForEvent('download');await comp.locator('[data-camera-export]').click();const jsonDownload=await jsonEvent;
 const ref=JSON.parse(readFileSync(await jsonDownload.path(),'utf8'));assert.equal(ref.kind,'composition-reference');assert.equal(ref.identity.project,'art-direction');assert.equal(ref.layers.annotations,false);assert.equal(ref.camera.fov,45);
 const pngEvent=page.waitForEvent('download');await comp.locator('[data-capture]').click();const png=await pngEvent;assert.equal(readFileSync(await png.path()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 await comp.locator('[data-close]').click();
 const artDirection=page.locator('#lighting-directions');for(const img of await artDirection.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0));}
 await artDirection.screenshot({path:join(dir,'observatory-lighting.png')});
 console.log('PASS: composition JSON, PNG capture and native art direction outputs');
 await page.goto('http://127.0.0.1:4321/concept-forge/examples/workshop-studies/');
 const keeper=page.locator('#keeper-poses');await keeper.waitFor();
 for(const img of await keeper.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());}
 await keeper.screenshot({path:join(dir,'workshop-poses.png')});
 const lever=page.locator('#lever-gesture .cf-motion');assert.equal(await lever.locator('[data-jump]').count(),7);await lever.locator('[data-jump="4"]').click();assert.match(await lever.locator('[data-caption]').innerText(),/Hold/);await lever.locator('[data-frame]').evaluate(e=>e.decode());await lever.screenshot({path:join(dir,'lever-motion.png')});
 const effect=page.locator('#activation-effect .cf-motion');assert.equal(await effect.locator('[data-jump]').count(),5);await effect.locator('[data-jump="2"]').click();assert.match(await effect.locator('[data-caption]').innerText(),/Ignition/);await effect.locator('[data-frame]').evaluate(e=>e.decode());await effect.screenshot({path:join(dir,'activation-effect.png')});
 const ui=page.locator('#module-ui .cf-ui-study'),state=id=>ui.locator('[data-state="'+id+'"]');
 assert.equal(await state('idle').locator('[data-action=repair]').isDisabled(),true);
 await state('idle').locator('[data-action=inspect]').focus();await page.keyboard.press('Enter');
 assert.match(await ui.locator('[data-state-label]').innerText(),/Contact fault/);
 await state('inspected').locator('[data-action=repair]').click();
 assert.match(await ui.locator('[data-state-label]').innerText(),/Signal restored/);
 await state('complete').locator('img').evaluate(e=>e.decode());await ui.screenshot({path:join(dir,'workshop-ui-complete.png')});
 await ui.locator('[data-reset-ui]').click();assert.match(await ui.locator('[data-state-label]').innerText(),/Unexamined/);
 console.log('PASS: workshop pose images, motion frames, environmental effect and keyboard/click UI states');
 await page.goto('http://127.0.0.1:4321/concept-forge/examples/canal-courier/');
 const quest=page.locator('#keeper-dialogue .cf-choice').first();
 const pick=(view,id)=>view.locator('[data-choice-id="'+id+'"]').click();
 await pick(quest,'ask');await pick(quest,'offer');await pick(quest,'short');assert.match(await quest.locator('[data-node]').innerText(),/shared delivery/i);
 await quest.locator('[data-illustration]').evaluate(e=>e.decode());await quest.screenshot({path:join(dir,'canal-quest.png')});
 await quest.locator('[data-undo-choice]').click();assert.match(await quest.locator('[data-node]').innerText(),/Choose the passage/);
 await quest.locator('[data-reset-choice]').click();await pick(quest,'demand');await pick(quest,'press');assert.equal(await quest.locator('[data-choice-id=short]').isDisabled(),true);
 const economy=page.locator('#reward-study .cf-choice').first();assert.equal(await economy.locator('[data-choice-id=shortcut]').isDisabled(),true);
 for(const id of ['salvage','craft','shortcut','deliver'])await pick(economy,id);
 assert.match(await economy.locator('[data-resources]').innerText(),/Tokens: 4/);
 const traceEvent=page.waitForEvent('download');await economy.locator('[data-export-choice]').click();const trace=JSON.parse(readFileSync(await (await traceEvent).path(),'utf8'));assert.equal(trace.resources.deliveries,1);assert.equal(trace.history.length,4);
 await economy.locator('[data-illustration]').evaluate(e=>e.decode());await economy.screenshot({path:join(dir,'canal-economy.png')});
 const board=page.locator('#delivery-systems img');await board.scrollIntoViewIfNeeded();await board.evaluate(e=>e.decode());await board.screenshot({path:join(dir,'canal-systems-board.png')});
 console.log('PASS: branching quest, locked choices, undo, crafting progression, economy trace and native diagram');
 assert.deepEqual(errors,[]);console.log('PASS: projectile variants, saved defaults, parameter export/import/reset, close/reopen, spatial camera and layers');
}finally{await browser?.close();server.close();}
