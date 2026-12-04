import {sketch,materialSwatch,motionScene} from '../../scripts/lib/creative-kit.mjs';
const ink='#253638',paper='#e8ddc7';
export function merchant(id,{gesture=0,caption=true,silhouette=false}={}){
 const k=sketch(640,480,paper);
 k.layer('paper');k.gradient('paper','rectangle',{x:0,y:0,width:640,height:480,x0:0,y0:0,x1:640,y1:480},'#f6eedc','#d8c6aa');k.texture('paper','grain','#9b896d',7,{shape:'rectangle',x:0,y:0,width:640,height:480},{opacity:.12,scale:4});
 k.layer('ground');k.ellipse('ground',320,410,170,12,'#b9ae98');
 k.layer('figure');
 const C=c=>silhouette?ink:c,P=(pts,c)=>k.poly('figure',pts,C(c)),E=(x,y,rx,ry,c)=>k.ellipse('figure',x,y,rx,ry,C(c)),R=(x,y,w,h,c)=>k.rect('figure',x,y,w,h,C(c)),S=(pts,c,n=3)=>k.stroke('figure',pts,C(c),n);
 if(id==='peddler'){
  P([[180,155],[224,105],[370,105],[411,151],[400,300],[183,293]],'#765d46');P([[183,155],[225,110],[369,112],[400,150],[369,177],[211,177]],'#bc9969');
  for(let i=0;i<8;i++){S([[197,180+i*13],[391,180+i*13]],'#9d805c',4);S([[213+i*22,178],[213+i*22,277]],'#594b3c',2);}
  P([[265,240],[362,240],[385,344],[353,380],[282,380],[244,344]],'#66796d');
  P([[266,345],[305,345],[306,400],[266,401]],'#354747');P([[331,346],[365,344],[375,400],[335,401]],'#354747');E(283,402,26,10,'#343130');E(357,402,27,10,'#343130');
  E(317,218,45,48,'#b88a63');P([[259,187],[285,152],[338,149],[369,183],[402,190],[376,201],[245,200]],'#43584f');
  P([[259,251],[234,276],[208,329],[229,340],[270,299]],'#52695e');P([[363,251],[394,273],[418,315],[395,328],[363,294]],'#52695e');
  R(198,326,51,31,'#9a764e');S([[210,326],[210,308],[237,308],[237,326]],'#534a3a',4);
  if(!silhouette){S([[281,272],[355,272]],'#b39b69',8);R(312,268,15,10,'#d9c18c');E(302,222,3,3,ink);E(332,222,3,3,ink);S([[307,240],[322,244],[333,239]],'#674b3f',2);}
 }else if(id==='wayfarer'){
  P([[291,153],[269,198],[244,301],[205,395],[352,407],[388,374],[358,302],[355,217],[337,159]],'#53665d');
  P([[291,158],[271,218],[254,317],[223,384],[291,395],[313,270]],'#778879');P([[335,169],[350,231],[351,315],[374,373],[335,395],[318,285]],'#354b49');
  P([[281,151],[286,112],[314,87],[342,120],[347,160],[324,174],[299,167]],'#485a54');P([[292,143],[304,116],[324,113],[339,140],[328,160],[306,159]],'#ad8765');
  P([[273,184],[308,169],[348,179],[367,206],[324,224],[284,213]],'#b79a67');
  P([[293,361],[317,363],[315,405],[286,407]],'#333c3a');P([[333,361],[354,355],[363,405],[337,407]],'#333c3a');E(300,407,23,8,'#322f2b');E(352,407,24,8,'#322f2b');
  const x=399+gesture*10,y=255-gesture*12,lx=x+8,ly=y+52;
  P([[344,212],[361,211],[x,y-9],[x+5,y+9],[362,249],[339,240]],'#6a7b6d');E(x,y,12,10,'#ac835d');
  S([[x,y],[lx,ly-22]],'#403a31',5);P([[lx-20,ly-19],[lx,ly-32],[lx+20,ly-19],[lx+17,ly+23],[lx-17,ly+23]],'#705b3b');
  R(lx-12,ly-12,24,29,'#e6b86c');S([[lx,ly-12],[lx,ly+17]],'#80643e',3);S([[261,226],[244,306],[233,381]],'#403c32',5);
  if(!silhouette){for(let i=0;i<5;i++)S([[277+i*11,231],[265+i*17,351],[260+i*17,380]],'#a9a08a',2);E(311,141,3,3,ink);E(327,141,3,3,ink);R(306,200,20,12,'#d5b477');for(let i=0;i<4;i++)E(311,231+i*15,3,3,'#c9a76e');k.layer('glow');k.light('glow',lx,ly,43,'#f4c070',.8);}
 }else if(id==='courier'){
  P([[295,171],[352,169],[374,222],[343,303],[279,295],[255,238]],'#a16647');P([[267,211],[305,198],[335,228],[310,304],[272,291]],'#c68c62');
  P([[303,287],[338,292],[377,354],[356,400],[324,399],[341,358]],'#4c5b5c');P([[283,285],[314,296],[288,351],[278,406],[250,406],[256,350]],'#55696b');E(266,407,25,8,'#3c3a34');E(345,404,27,8,'#3c3a34');
  P([[304,160],[314,115],[345,106],[370,139],[355,176],[328,183]],'#b78f68');P([[284,125],[331,80],[371,107],[399,141],[351,134],[299,144]],'#49545b');
  P([[254,201],[242,146],[215,163],[222,297],[263,304],[275,241]],'#5b6d6b');P([[219,165],[233,155],[246,212],[242,290],[227,287]],'#9ba99a');
  P([[353,198],[385,217],[414,264],[398,280],[368,249],[345,229]],'#b57c55');E(408,273,11,10,'#ad835c');P([[280,181],[349,188],[377,212],[359,223],[296,204],[260,204]],'#dac08a');
  if(!silhouette){S([[275,225],[333,244]],'#513e37',7);R(301,232,14,12,'#e3c07b');E(340,145,3,3,ink);E(354,146,3,3,ink);S([[333,164],[348,166]],'#735444',2);S([[232,180],[242,280]],'#b5ba9d',3);}
 }else throw Error('Unknown direction');
 if(caption){k.layer('type');k.text('type',id.toUpperCase(),26,24,24,ink,{font:'bold'});k.text('type',silhouette?'SILHOUETTE / FORM':'TRAVELLING MERCHANT / FORM AND MATERIAL',26,55,12,'#615a4d');}
 return k;
}
export function materials(){
 const k=sketch(640,300,paper);k.layer('swatches');k.text('swatches','WAYFARER / MATERIAL NOTES',25,17,22,ink,{font:'bold'});
 [['Oiled canvas','grain','#697e6e','#344846','#b2b29b'],['Worn brass','grain','#ad8b56','#5b462e','#e8c68e'],['Ash wood','wood','#ad8862','#5d4635','#d7b78a']].forEach(([name,kind,base,shade,highlight],i)=>{const x=25+205*i;materialSwatch(k,x,65,180,150,{kind,base,shade,highlight,seed:i+8});k.text('swatches',name,x,230,17,ink);});
 return k.save('out/materials.png');
}
export function buildMerchant(){
 const scenes={};
 for(const id of ['peddler','wayfarer','courier']){scenes[id]=merchant(id).save('out/'+id+'.png');scenes[id+'-silhouette']=merchant(id,{silhouette:true}).save('out/'+id+'-silhouette.png');}
 scenes.materials=materials();
 // Smaller animation frames reduce native rendering cost. Preserve original composition.
 const frames=[0,1,2,3,2,1,0].map((gesture,i)=>({ms:[250,100,100,250,120,120,250][i],steps:merchant('wayfarer',{gesture,caption:false}).steps,path:'out/lantern-'+i+'.png'}));
 scenes.lantern=motionScene({width:640,height:480,background:paper,frames,gif:'out/lantern.gif'});
 return scenes;
}
