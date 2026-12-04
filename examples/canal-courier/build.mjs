import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {sketch} from '../../scripts/lib/creative-kit.mjs';
function makeArt(sketch){
 const scenes={},w=760,h=420,quantise=s=>JSON.parse(JSON.stringify(s,(_,v)=>typeof v==="number"?Math.round(v*10000)/10000:v));
 for(const [id,mode] of [["lock-keeper","keeper"],["canal-crossing","crossing"],["garden-delivery","garden"]]){
  const garden=mode==="garden",crossing=mode==="crossing",k=sketch(w,h,"#223c43");
  k.layer("sky");k.gradient("sky","rectangle",{x:0,y:0,width:w,height:h,x0:0,y0:0,x1:0,y1:h},"#627e85",garden?"#e8ce9f":"#c5cbb4");
  k.texture("sky","clouds","#e5dbbc",12,{shape:"rectangle",x:0,y:0,width:w,height:170},{scale:70,opacity:.14});
  k.layer("distance");for(let i=0;i<10;i++){const x=i*82-30,y=146+(i%3)*13;k.poly("distance",[[x,y],[x+20,y-23],[x+61,y-23],[x+83,y],[x+83,250],[x,250]],i%2?"#879c91":"#9aa99a");for(let j=0;j<3;j++)k.rect("distance",x+12+j*22,y+22,8,17,"#697f79");}
  k.layer("water");k.gradient("water","rectangle",{x:0,y:240,width:w,height:180,x0:0,y0:240,x1:0,y1:420},"#76998d","#30525c");
  for(let i=0;i<38;i++){const x=(i*97)%740,y=249+(i*29)%165;k.stroke("water",[[x,y],[Math.min(w,x+13+(i%5)*12),y]],i%2?"#b1bfa3":"#466b72",1.5,{opacity:.55});}
  k.layer("banks");k.poly("banks",[[0,198],[208,206],[290,249],[103,420],[0,420]],"#7a8171");k.poly("banks",[[0,218],[197,220],[254,250],[85,420],[0,420]],"#aea68a");
  k.poly("banks",[[505,217],[760,186],[760,420],[679,420]],"#656f65");k.poly("banks",[[525,219],[760,205],[760,266],[570,264]],"#a6a48b");
  if(crossing){k.layer("bridge");k.poly("bridge",[[75,232],[202,178],[567,181],[675,231],[644,247],[555,207],[215,207],[103,249]],"#506763");k.stroke("bridge",[[75,232],[202,178],[567,181],[675,231]],"#b8b9a0",8);for(let i=0;i<9;i++){const x=205+i*44;k.stroke("bridge",[[x,180],[x,156]],"#475f5c",4);}k.stroke("bridge",[[202,156],[567,156]],"#b4b9a0",3);}
  k.layer("boat");k.poly("boat",[[252,304],[404,273],[489,306],[421,344],[293,343]],"#354a4e");k.poly("boat",[[252,304],[404,273],[489,306],[419,321],[294,320]],"#947752");k.poly("boat",[[272,305],[403,285],[465,306],[416,314],[295,313]],"#c4a678");k.stroke("boat",[[295,331],[420,332],[472,311]],"#6f978d",3);k.rect("boat",353,287,32,20,"#666d54");
  if(!crossing){k.layer("figure");const x=garden?607:139,y=garden?281:294;k.ellipse("figure",x,y+1,24,6,"#626b59");k.poly("figure",[[x-11,y-42],[x+10,y-42],[x+19,y-6],[x-18,y-6]],garden?"#9b8060":"#516b62");k.poly("figure",[[x-11,y-40],[x-17,y-6],[x-1,y-6],[x+3,y-31]],"#43574e");k.ellipse("figure",x,y-51,12,14,"#bda17b");k.poly("figure",[[x-16,y-57],[x-9,y-70],[x+8,y-70],[x+17,y-55]],"#3f5550");k.stroke("figure",[[x-20,y-55],[x+20,y-55]],"#b49b67",3);k.stroke("figure",[[x-7,y-8],[x-8,y]],"#33494a",5);k.stroke("figure",[[x+8,y-8],[x+9,y]],"#33494a",5);
   if(garden){for(let i=0;i<8;i++){const x=547+i*25,y=220+(i%3)*11;k.rect("figure",x,y,20,18,"#7d7456");k.ellipse("figure",x+9,y-6,12,13,"#657e58");k.ellipse("figure",x+4,y-13,7,8,"#99a572");}}else{k.rect("figure",48,224,35,52,"#586d67");k.ellipse("figure",65,223,17,9,"#b6ac7d");k.stroke("figure",[[65,216],[65,193],[91,193]],"#50645e",5);}}
  k.layer("atmosphere");k.light("atmosphere",garden?650:176,110,160,"#f2cc8e",.25);k.texture("atmosphere","grain","#ded3ac",79,{shape:"rectangle",x:0,y:0,width:w,height:h},{scale:3,opacity:.09});
  scenes[id]=quantise(k.save("out/"+id+".png"));
 }
 const k=sketch(860,520,"#e4dfce");k.layer("paper");k.gradient("paper","rectangle",{x:0,y:0,width:860,height:520,x0:0,y0:0,x1:0,y1:520},"#f2ead7","#cbcaba");k.layer("diagram");k.text("diagram","CANAL COURIER / SYSTEMS DESIGN",28,24,25,"#3b5550",{font:"bold"});
 function arrow(points){k.stroke("diagram",points,"#6e7e70",3);const p=points.at(-1),q=points.at(-2),a=Math.atan2(p[1]-q[1],p[0]-q[0]);k.poly("diagram",[p,[p[0]-9*Math.cos(a-.5),p[1]-9*Math.sin(a-.5)],[p[0]-9*Math.cos(a+.5),p[1]-9*Math.sin(a+.5)]],"#6e7e70");}
 function row(y,labels){labels.forEach(([t,s],i)=>{const x=38+206*i;k.rect("diagram",x,y,166,88,"#516e64");k.stroke("diagram",[[x+2,y+2],[x+164,y+2]],"#c2ac78",3);k.text("diagram",t,x+12,y+17,18,"#f5ebd1",{font:"bold"});k.text("diagram",s,x+12,y+47,13,"#e2e4cd");if(i<3)arrow([[x+167,y+44],[x+202,y+44]]);});}
 row(108,[["PLAN","Choose a route"],["TRAVEL","Spend supplies"],["DELIVER","Resolve objective"],["REWARD","Earn tokens"]]);arrow([[739,198],[739,237],[120,237],[120,202]]);k.text("diagram","RETURN / RESTOCK / CHOOSE NEXT DELIVERY",258,249,14,"#4f665b");
 k.text("diagram","PROGRESSION AND CRAFTING",38,306,18,"#3b5550",{font:"bold"});row(346,[["SALVAGE","Collect scrap"],["CRAFT","2 scrap + 1 token"],["UPGRADE","Improved boat"],["ACCESS","New short route"]]);k.text("diagram","Hypothesis: route choice changes effort, cost and reward.",38,470,14,"#4b5d55");scenes["systems-board"]=quantise(k.save("out/systems-board.png"));
 return scenes;
}
export const buildArt=()=>makeArt(sketch);
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(const [id,s] of Object.entries(buildArt()))writeFileSync(new URL(id+'.scene.json',import.meta.url),JSON.stringify(s)+'\n');
