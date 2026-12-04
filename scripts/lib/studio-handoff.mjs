import {validateDocument,mediaPaths,mediaScenePaths} from './design-studies.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,realpathSync,lstatSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function safe(root,p){
 const target=resolve(root,p),r=relative(root,target);
 if(!r||r==='..'||r.startsWith('..'+sep)||isAbsolute(r))throw Error('Unsafe handoff path');
 if(existsSync(target)){
  const physical=relative(realpathSync(root),realpathSync(target));
  if(physical==='..'||physical.startsWith('..'+sep)||isAbsolute(physical)||!lstatSync(target).isFile())throw Error('Unsafe handoff file');
 }
 return target;
}
export function exportIntent(dir,{project,artefact,variant,commit}){
 if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(project)||!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid project or commit');
 const root=resolve(dir),raw=readFileSync(safe(root,'design.json')),doc=validateDocument(JSON.parse(raw));
 const a=doc.artefacts.find(x=>x.id===artefact),v=a?.variants.find(x=>x.id===variant);
 if(!v)throw Error('Unknown artefact or variant');
 const refs=new Map();
 for(const [kind,paths] of [['scene',mediaScenePaths(v)],['media',mediaPaths(v)]]){
  for(const p of paths){
   const file=safe(root,p),present=existsSync(file);
   if(kind==='scene'&&!present)throw Error('Missing drawing source: '+p);
   refs.set(p,{path:p,kind,sha256:present?hash(readFileSync(file)):null,status:present?'present':'pending'});
  }
 }
 return {schema:'obel.creative-intent/1',project,source:{repository:'obelaiquality/concept-forge',commit,designSha256:hash(raw)},
  selection:{artefact:a.id,variant:v.id,section:a.section,status:a.status,preferred:a.preferred??null,decision:a.preferred===v.id?a.decision??null:null},
  intent:a.intent,title:a.title,variant:v,questions:a.questions??[],references:[...refs.values()],
  productionStatus:'NOT_ACCEPTED'};
}
