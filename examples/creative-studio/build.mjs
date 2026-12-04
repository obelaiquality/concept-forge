import {writeFileSync} from 'node:fs';
import {buildMerchant} from './merchant.mjs';
import {buildObservatory} from './observatory.mjs';
for(const [name,scene] of Object.entries({...buildMerchant(),...buildObservatory()}))writeFileSync(new URL(name+'.scene.json',import.meta.url),JSON.stringify(scene)+'\n');
