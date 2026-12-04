import {sketch} from '../../scripts/lib/creative-kit.mjs';
export function observatory(id){
 const k=sketch(960,540,'#21353e'),dusk=id!=='interior';
 k.layer('sky');k.gradient('sky','rectangle',{x:0,y:0,width:960,height:540,x0:0,y0:0,x1:0,y1:500},dusk?'#243d54':'#25343b',dusk?'#e4b78d':'#a28465');
 if(dusk){k.ellipse('sky',id==='ridge'?220:730,125,45,45,'#e7c9a2');k.texture('sky','clouds','#c6b7ac',14,{shape:'rectangle',x:0,y:0,width:960,height:300},{scale:90,opacity:.18});}
 k.layer('distance');
 if(dusk){
  for(const [i,c] of ['#87969a','#6a8088','#4b646c'].entries()){
   const pts=Array.from({length:25},(_,n)=>[n*40,275+i*35-50*Math.sin(n*.61+i)-33*Math.sin(n*1.11+i)]);k.poly('distance',[[0,540],...pts,[960,540]],c);
  }
  k.poly('distance',[[0,390],[165,344],[300,386],[470,319],[630,345],[800,300],[960,347],[960,540],[0,540]],'#45545a');
 }else{
  k.poly('distance',[[0,0],[960,0],[835,240],[125,240]],'#35474b');k.poly('distance',[[0,0],[125,240],[125,540],[0,540]],'#26383d');k.poly('distance',[[960,0],[835,240],[835,540],[960,540]],'#26383d');k.rect('distance',125,232,710,308,'#465458');
 }
 k.layer('architecture');const P=(pts,c)=>k.poly('architecture',pts,c),E=(x,y,rx,ry,c)=>k.ellipse('architecture',x,y,rx,ry,c),R=(x,y,w,h,c)=>k.rect('architecture',x,y,w,h,c),S=(pts,c,n=2)=>k.stroke('architecture',pts,c,n);
 if(id==='ridge'){
  P([[0,473],[240,428],[390,450],[530,390],[722,353],[960,398],[960,540],[0,540]],'#273d44');
  P([[110,540],[290,458],[407,455],[538,404],[665,383],[689,400],[558,427],[460,494],[310,540]],'#a49b87');
  P([[545,356],[545,244],[660,215],[782,250],[782,357],[660,389]],'#65716d');P([[660,215],[782,250],[782,357],[660,389]],'#344950');
  P([[538,244],[554,204],[587,177],[623,163],[660,159],[700,170],[743,192],[786,250],[660,268]],'#a0a69c');P([[660,159],[700,170],[743,192],[786,250],[660,268]],'#627777');S([[660,160],[650,196],[660,268]],'#40595f',4);
  R(578,290,31,65,'#d4a96d');R(680,282,34,68,'#d3a56a');for(let i=0;i<4;i++)S([[554,265+i*18],[647,285+i*18]],'#485b60');
  // Retaining walls, roof seams and rocky foreground break the silhouette.
  P([[0,490],[80,453],[165,478],[213,540],[0,540]],'#1b333b');P([[795,418],[859,393],[960,445],[960,540],[848,540]],'#1b333b');S([[615,166],[590,198],[583,250]],'#718382',3);S([[708,178],[733,212],[744,258]],'#415c62',3);
 }else if(id==='threshold'){
  P([[0,0],[196,0],[244,116],[244,540],[0,540]],'#25363e');P([[960,0],[764,0],[716,116],[716,540],[960,540]],'#26373f');P([[0,0],[960,0],[716,116],[244,116]],'#35464a');
  P([[244,540],[355,313],[605,313],[716,540]],'#b09b80');P([[350,326],[350,217],[480,184],[610,217],[610,326],[480,348]],'#657b7d');
  E(480,217,130,70,'#9aa59b');R(435,235,90,97,'#4c5d5e');R(459,264,42,66,'#e8bd7a');
  for(let i=0;i<6;i++){const y=346+i*i*5;S([[350-i*15,y],[610+i*15,y]],'#716b60');}
  S([[220,0],[265,128],[265,540]],'#b0a38b',8);S([[740,0],[695,128],[695,540]],'#8d8679',8);for(let i=0;i<5;i++){S([[10,140+i*83],[235,200+i*63]],'#46565a',3);S([[725,200+i*63],[950,140+i*83]],'#46565a',3);}
 }else{
  E(480,193,220,165,'#1e303b');E(480,193,193,141,'#74919d');E(480,193,178,128,'#263c51');
  for(let i=0;i<32;i++){const a=i*2.399,r=20+(i*53%155);E(480+Math.cos(a)*r,193+Math.sin(a)*r*.67,1.5,1.5,'#ded8b9');}
  P([[0,540],[125,330],[835,330],[960,540]],'#82796b');P([[460,460],[460,347],[515,347],[541,460]],'#313f43');E(500,465,85,18,'#34464a');
  P([[354,323],[550,152],[590,198],[395,373]],'#a69b82');P([[395,373],[590,198],[590,218],[409,390]],'#4d6265');
  E(568,175,35,30,'#334952');E(568,175,25,20,'#94c6c5');E(370,344,30,24,'#43565b');
  for(let i=0;i<5;i++)S([[i*180,540],[330+i*75,330]],'#5d625e');S([[400,315],[548,187]],'#dad0b5',5);
 }
 k.layer('details');
 if(dusk){for(let i=0;i<20;i++){const x=(i*149+20)%950,y=430+(i*41%100);k.stroke('details',[[x,y],[x+18,y-5],[x+32,y]],'#7a837b',2,{opacity:.4});}}
 else for(const side of [140,745]){k.rect('details',side,360,75,90,'#3d4c4e');k.rect('details',side+7,368,60,24,'#b99b67');for(let i=0;i<4;i++)k.ellipse('details',side+14+i*14,409,3,3,'#d6b878');}
 k.layer('figure');const x=id==='ridge'?390:id==='threshold'?410:260,y=id==='ridge'?451:id==='threshold'?448:435;
 k.ellipse('figure',x,y,20,5,'#25383c');k.poly('figure',[[x-10,y-48],[x+11,y-48],[x+17,y-6],[x-18,y-6]],'#323f40');k.ellipse('figure',x,y-58,10,12,'#485555');k.stroke('figure',[[x-6,y-8],[x-8,y]],'#25383c',7);k.stroke('figure',[[x+7,y-8],[x+10,y]],'#25383c',7);
 k.layer('atmosphere');if(id==='ridge'){k.light('atmosphere',593,320,48,'#e9bc77',.5);k.light('atmosphere',694,310,48,'#e9bc77',.45);}else if(id==='threshold')k.light('atmosphere',480,300,73,'#e9bd77',.7);else k.light('atmosphere',568,175,64,'#9cd5df',.5);
 k.texture('atmosphere','grain','#d5be9c',18,{shape:'rectangle',x:0,y:0,width:960,height:540},{scale:4,opacity:.09});
 return k.save('out/'+id+'.png');
}
export function buildObservatory(){return Object.fromEntries(['ridge','threshold','interior'].map(id=>[id,observatory(id)]));}
