#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportIntent} from './lib/studio-handoff.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
try{
 const [project,artefact,variant,out]=process.argv.slice(2);
 if(!project||!artefact||!variant||!out)throw Error('Usage: node scripts/studio-handoff.mjs PROJECT ARTEFACT VARIANT OUTPUT.json');
 if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(project))throw Error('Invalid project');
 const commit=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const record=exportIntent(resolve(root,'examples',project),{project,artefact,variant,commit});
 record.source.checkoutClean=!execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=normal'],{encoding:'utf8'}).trim();
 writeFileSync(resolve(out),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({ok:true,output:resolve(out),productionStatus:record.productionStatus}));
}catch(e){console.error(e.message);process.exitCode=1;}
