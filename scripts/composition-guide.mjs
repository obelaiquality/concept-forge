import {readFileSync,writeFileSync} from 'node:fs';
import {parseReference,projectedFaces,shade} from './lib/composition.mjs';
import {sketch} from './lib/creative-kit.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output||!output.endsWith('.scene.json'))throw Error('Usage: node scripts/composition-guide.mjs reference.json guide.scene.json');
const r=parseReference(JSON.parse(readFileSync(input,'utf8'))),{width,height}=r.camera,k=sketch(width,height,'#d6d5ca');
k.layer('construction');
for(const face of projectedFaces(r.study,r.camera,{references:r.layers.references})){
 if(!r.layers.geometry&&!['person','prop'].includes(face.type))continue;
 k.poly('construction',face.points,shade('#9aa8aa',face.normal,[-.7,1,.4]));
 k.stroke('construction',[...face.points,face.points[0]],'#53636a',1);
}
writeFileSync(output,JSON.stringify(k.save(output.split(/[\\/]/).at(-1).replace('.scene.json','.png')),null,2)+'\n');
