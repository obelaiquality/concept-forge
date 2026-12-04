import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {sketch,motionScene} from '../../scripts/lib/creative-kit.mjs';
import {solvePose,reachArm,quantiseScene} from '../../scripts/lib/pose-study.mjs';
function buildWorkshop(sketch,motionScene,solvePose,reachArm,quantiseScene){
 const scenes={},rig={upperArm:49,forearm:47,thigh:49,shin:51,torso:71,head:25},paper="#d7d2be",ink="#263c40",olive="#697f70",dark="#405a53",brass="#c4a36d";
 const poses=[
 {label:"Rest",ms:320,lean:0,arm:6,elbow:20,handle:0},
 {label:"Reach",ms:180,lean:-8,arm:85,elbow:5,handle:0,contact:true},
 {label:"Grip",ms:160,lean:-8,arm:85,elbow:5,handle:0,contact:true},
 {label:"Pull",ms:220,lean:5,arm:70,elbow:15,handle:-48,contact:true},
 {label:"Hold",ms:380,lean:5,arm:65,elbow:15,handle:-62,contact:true},
 {label:"Release",ms:200,lean:0,arm:30,elbow:35,handle:-62},
 {label:"Return",ms:300,lean:0,arm:6,elbow:20,handle:0}
 ];
 const pivot=[316,244],knob=p=>[pivot[0]+Math.sin(p.handle*Math.PI/180)*78,pivot[1]-Math.cos(p.handle*Math.PI/180)*78];
 function joints(p){
  const j=solvePose(rig,{hip:[231,225],lean:p.lean,arm:p.arm,elbow:p.elbow,rearArm:-12,rearElbow:25,leg:12,knee:-12,rearLeg:-12,rearKnee:12});
  if(p.contact)j.frontArm=reachArm(rig,j.shoulder,knob(p),-1);return j;
 }
 function background(k,guide){
  k.layer("workshop-room");k.gradient("workshop-room","rectangle",{x:0,y:0,width:500,height:360,x0:0,y0:0,x1:0,y1:360},guide?"#eee6d0":"#344c4f",guide?"#c7c5b4":"#829083");
  if(!guide){k.texture("workshop-room","grain","#6b6759",3,{shape:"rectangle",x:0,y:0,width:500,height:360},{opacity:.12,scale:4});
   k.poly("workshop-room",[[0,323],[500,323],[500,360],[0,360]],"#43534f");for(let i=0;i<8;i++)k.stroke("workshop-room",[[0,325+i*5],[500,325+i*5]],"#536660",1,{opacity:.4});
   k.rect("workshop-room",353,56,100,111,"#273e45");k.rect("workshop-room",362,65,82,93,"#87a4a3");k.stroke("workshop-room",[[403,65],[403,158]],"#435c60",4);k.stroke("workshop-room",[[362,111],[444,111]],"#435c60",4);
  }else for(let y=45;y<=325;y+=40)k.stroke("workshop-room",[[20,y],[480,y]],"#9ea89e",1,{opacity:.5});
  k.stroke("workshop-room",[[20,325],[480,325]],guide?"#7d8a80":"#344945",1);
 }
 function character(k,j,guide){
  const seg=(layer,a,b,col,size)=>k.stroke(layer,[a,b],col,size);
  k.layer("character");
  const l="character",arm=j.frontArm,rear=j.rearArm,leg=j.frontLeg,back=j.rearLeg;
  if(guide){
   for(const [chain,c] of [[rear,"#a0a196"],[back,"#a0a196"],[arm,"#547c76"],[leg,"#547c76"]]){seg(l,chain[0],chain[1],c,3);seg(l,chain[1],chain[2],c,3);for(const p of chain)k.ellipse(l,p[0],p[1],4,4,c);}
   seg(l,j.hip,j.shoulder,"#547c76",4);seg(l,j.shoulder,j.head,"#547c76",3);k.ellipse(l,j.head[0],j.head[1],15,19,"#a8b8a8");
   k.text(l,"FIXED LIMB LENGTHS / SIDE VIEW",14,14,14,"#435853");return;
  }
  // Rear limbs first; fixed construction joints drive all silhouettes.
  for(const [chain,col,width] of [[back,"#344a4b",17],[rear,"#3b524d",16],[leg,"#516760",21]]){
   seg(l,chain[0],chain[1],ink,width+4);seg(l,chain[1],chain[2],ink,width+2);seg(l,chain[0],chain[1],col,width);seg(l,chain[1],chain[2],col,width-2);
  }
  for(const chain of [back,leg]){const [x,y]=chain[2];k.ellipse(l,x+5,y,14,6,ink);k.stroke(l,[[x-5,y-1],[x+13,y-1]],"#9a8767",2);}
  const [hx,hy]=j.hip,[sx,sy]=j.shoulder;
  k.poly(l,[[sx-18,sy-8],[sx+15,sy-7],[hx+23,hy+9],[hx-22,hy+10],[hx-26,hy-15]],ink);
  k.poly(l,[[sx-15,sy-5],[sx+12,sy-5],[hx+20,hy+5],[hx-18,hy+7],[hx-22,hy-14]],olive);
  k.poly(l,[[sx-15,sy-5],[sx-8,sy+22],[hx-5,hy+6],[hx-18,hy+7],[hx-22,hy-14]],dark);
  k.stroke(l,[[sx-6,sy+9],[hx+3,hy-10]],"#c4b693",3);k.stroke(l,[[hx-17,hy-4],[hx+18,hy-4]],"#4a4239",8);
  k.rect(l,hx+1,hy-8,11,8,brass);k.rect(l,hx-20,hy+2,13,20,"#967752");k.stroke(l,[[hx-18,hy+6],[hx-9,hy+6]],"#d2b28a",2);
  // Pack, apron, goggles and cap are repeated identity landmarks.
  k.poly(l,[[sx-22,sy+5],[sx-36,sy+9],[hx-36,hy-8],[hx-20,hy-4]],"#806c51");k.stroke(l,[[sx-29,sy+13],[hx-29,hy-12]],"#b49d75",3);
  const [x,y]=j.head;k.ellipse(l,x,y,19,22,ink);k.ellipse(l,x+3,y+1,16,19,"#c09c79");k.poly(l,[[x-18,y-9],[x-13,y-24],[x+8,y-25],[x+20,y-11],[x+24,y-7],[x-19,y-7]],"#485e59");
  k.stroke(l,[[x-17,y-8],[x+22,y-8]],brass,4);k.ellipse(l,x+11,y-1,7,6,ink);k.ellipse(l,x+12,y-1,4,3,"#a2c1b6");k.stroke(l,[[x-10,y-2],[x+6,y-2]],"#544739",3);k.stroke(l,[[x+10,y+12],[x+17,y+10]],"#775b47",2);
  seg(l,arm[0],arm[1],ink,22);seg(l,arm[1],arm[2],ink,18);seg(l,arm[0],arm[1],olive,18);seg(l,arm[1],arm[2],"#87958a",14);
  k.ellipse(l,arm[2][0],arm[2][1],8,7,"#bd9875");
 }
 function leverFrame(p,guide=false){
  const k=sketch(500,360,paper),j=joints(p);background(k,guide);
  k.layer("machine");const l="machine";
  k.poly(l,[[300,223],[390,223],[413,245],[413,324],[300,324]],"#35494b");k.poly(l,[[300,223],[390,223],[413,245],[322,245]],"#909789");k.rect(l,322,245,91,79,"#687d75");k.rect(l,333,264,65,42,"#3c5253");
  k.ellipse(l,pivot[0],pivot[1],12,12,"#3b4b48");k.stroke(l,[pivot,knob(p)],"#3c4543",9);k.stroke(l,[pivot,knob(p)],brass,5);k.ellipse(l,...knob(p),8,8,"#986d4d");
  k.ellipse(l,365,284,12,12,"#bca77c");k.ellipse(l,365,284,8,8,p.handle<-45?"#a4d4b3":"#4f6865");
  character(k,j,guide);if(!guide&&p.handle<-45){k.layer("feedback");k.light("feedback",365,284,34,"#acd7ad",.5);}
  return k;
 }
 for(const [id,idx,guide] of [["pose-rest",0,true],["pose-reach",1,true],["pose-hold",4,true],["character-rest",0,false],["character-hold",4,false]])scenes[id]=leverFrame(poses[idx],guide).save("out/"+id+".png");
 const frames=poses.map((p,i)=>({ms:p.ms,steps:leverFrame(p).steps,path:"out/lever-"+i+".png"}));
 scenes.lever=motionScene({width:500,height:360,background:paper,frames,gif:"out/lever.gif"});
 // Environmental activation: a workshop automaton bench responds to the action.
 const effects=[{label:"Dormant",ms:300,power:0},{label:"Charge",ms:150,power:.35},{label:"Ignition",ms:100,power:1},{label:"Settling",ms:180,power:.65},{label:"Steady",ms:450,power:.4}];
 function effect(p,i){
  const k=sketch(500,320,"#243a40");k.layer("room");k.gradient("room","rectangle",{x:0,y:0,width:500,height:320,x0:0,y0:0,x1:500,y1:320},"#20343b","#566c63");k.texture("room","grain","#9ca18b",17,{shape:"rectangle",x:0,y:0,width:500,height:320},{opacity:.12,scale:4});
  k.poly("room",[[0,254],[500,254],[500,320],[0,320]],"#394b49");k.layer("bench");
  k.poly("bench",[[65,204],[365,204],[436,239],[135,239]],"#a38b64");k.poly("bench",[[135,239],[436,239],[436,259],[135,259]],"#65513c");k.rect("bench",139,259,20,52,"#665a44");k.rect("bench",400,259,20,52,"#665a44");
  k.ellipse("bench",252,225,85,15,"#665e4b");k.poly("bench",[[182,205],[195,122],[305,122],[327,205]],"#384f52");k.poly("bench",[[195,122],[305,122],[286,83],[216,83]],"#8d9b8e");k.rect("bench",207,145,86,55,"#6f8881");
  for(let j=0;j<4;j++){k.rect("bench",216+j*18,155,10,34,"#3a5052");k.stroke("bench",[[221+j*18,155],[221+j*18,187]],"#b1b59d",1);}
  k.ellipse("bench",250,105,29,29,"#3a4e4e");k.ellipse("bench",250,105,22,22,brass);k.ellipse("bench",250,105,17,17,p.power?"#a5dec7":"#536d68");
  k.layer("effect");if(p.power){
   k.light("effect",250,105,30+p.power*80,"#a5f0c9",p.power*.7);k.light("effect",250,222,35+p.power*70,"#91d7be",p.power*.35);
   for(let j=0;j<Math.round(p.power*10);j++){const x=250+Math.sin(j*2.4+i)*(.8+j)*8,y=95-j*7-i*3;k.stroke("effect",[[x,y+10],[x+Math.sin(j)*7,y]],"#d7f7cc",1.5,{opacity:p.power*.8});k.ellipse("effect",x,y,1.5,1.5,"#e5f9d7");}
  }return k;
 }
 scenes.activation=motionScene({width:500,height:320,background:"#243a40",frames:effects.map((p,i)=>({ms:p.ms,steps:effect(p,i).steps,path:"out/activation-"+i+".png"})),gif:"out/activation.gif"});
 // Native interface drawings: same layout and affordances, different state art.
 const states=["idle","inspected","complete"];
 function screen(state){
  const k=sketch(720,420,"#263b40");k.layer("surface");k.gradient("surface","rectangle",{x:0,y:0,width:720,height:420,x0:0,y0:0,x1:720,y1:420},"#344c4d","#23373c");k.texture("surface","grain","#b9ac8c",5,{shape:"rectangle",x:0,y:0,width:720,height:420},{opacity:.1,scale:3});
  k.rect("surface",20,20,680,380,"#b7aa88");k.rect("surface",24,24,672,372,"#e6dcc4");k.rect("surface",28,28,664,48,"#48645d");k.text("surface","WORKBENCH  /  SIGNAL MODULE",42,41,20,"#f4ead3",{font:"bold"});
  k.layer("illustration");k.rect("illustration",42,95,270,221,"#c7c8b5");k.ellipse("illustration",176,286,93,12,"#a1ab99");
  k.poly("illustration",[[112,270],[125,158],[227,158],[246,270]],"#425759");k.poly("illustration",[[125,158],[227,158],[210,125],[143,125]],"#85968c");k.rect("illustration",137,184,83,58,"#70877e");
  for(let i=0;i<4;i++){k.rect("illustration",143+i*19,194,11,34,"#42595a");k.stroke("illustration",[[148+i*19,194],[148+i*19,226]],"#b8c4a7",1);}
  k.ellipse("illustration",176,145,23,23,brass);k.ellipse("illustration",176,145,17,17,state==="complete"?"#a4d9b4":"#4b6865");if(state==="complete")k.light("illustration",176,145,48,"#b8e9bb",.5);
  k.layer("copy");const head={idle:"UNEXAMINED",inspected:"CONTACT FAULT",complete:"SIGNAL RESTORED"}[state],body={idle:["Inspect the module","before selecting a tool."],inspected:["Oxidised contact found.","Repair is now available."],complete:["Contact restored.","Module is ready to use."]}[state];
  k.text("copy",head,335,110,22,"#3d5852",{font:"bold"});body.forEach((t,i)=>k.text("copy",t,335,155+i*26,17,"#4f5b52"));k.stroke("copy",[[335,218],[671,218]],"#b5a98d",2);
  k.text("copy",state==="idle"?"Status: unknown":state==="inspected"?"Status: repairable":"Status: operational",335,239,15,"#65786a");
  function button(x,y,w,h,label,enabled){k.rect("copy",x,y,w,h,enabled?"#4b6c60":"#b4b5a2");k.stroke("copy",[[x+2,y+2],[x+w-2,y+2]],enabled?"#d6bb83":"#d0caba",2);k.text("copy",label,x+15,y+13,17,enabled?"#f4ead1":"#626c61",{font:"bold"});}
  button(42,337,202,43,state==="complete"?"Inspect again":"Inspect",state!=="inspected");button(260,337,202,43,"Repair",state==="inspected");button(478,337,202,43,"Reset",true);
  return k.save("out/ui-"+state+".png");
 }
 for(const state of states)scenes["ui-"+state]=screen(state);
 return {scenes:Object.fromEntries(Object.entries(scenes).map(([k,v])=>[k,quantiseScene(v)])),rig,poses,effects,joints:poses.map(joints)};
}
export const buildStudies=()=>buildWorkshop(sketch,motionScene,solvePose,reachArm,quantiseScene);
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)for(const [id,s] of Object.entries(buildStudies().scenes))writeFileSync(new URL(id+'.scene.json',import.meta.url),JSON.stringify(s)+'\n');
