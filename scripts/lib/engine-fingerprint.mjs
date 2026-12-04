import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

// Hash every runtime file, not a stale list of tool modules. No dependence on checkout path.
export function engineFingerprint(server,runner){
 const root=dirname(resolve(server)),h=createHash('sha256');
 if(!lstatSync(server).isFile())throw Error('Drawing server must be a regular file');
 function add(label,file){const bytes=readFileSync(file);h.update(JSON.stringify([label,bytes.length]));h.update(bytes);}
 function walk(dir){for(const name of readdirSync(dir).sort()){
  const p=join(dir,name),s=lstatSync(p);
  if(s.isSymbolicLink())throw Error('Unexpected symlink in drawing runtime: '+p);
  if(s.isDirectory())walk(p);else if(s.isFile())add('src/'+relative(root,p).split(sep).join('/'),p);
 }}
 walk(root);
 for(const name of ['package.json','package-lock.json','server.json']){
  const p=join(root,'..',name);if(existsSync(p))add(name,p);
 }
 add('forge-runner',runner);add('fingerprint',fileURLToPath(import.meta.url));
 return h.digest('hex');
}
