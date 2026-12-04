import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {sketch} from '../../scripts/lib/creative-kit.mjs';
import {parseReference,projectedFaces,projector,shade} from '../../scripts/lib/composition.mjs';
function renderDirections(reference,sketch,projectedFaces,projector,shade){
 const {study,camera}=reference,{width:w,height:h}=camera,faces=projectedFaces(study,camera,{references:true}),proj=projector(camera),scenes={};
 const point=p=>proj.point(p)?.xy;
 for(const [id,mode] of [["construction-guide","guide"],["observatory-dawn","dawn"],["observatory-night","night"]]){
  const guide=mode==="guide",night=mode==="night",k=sketch(w,h,guide?"#deded4":night?"#182a3a":"#b9c5ba");
  k.layer("sky");k.gradient("sky","rectangle",{x:0,y:0,width:w,height:h,x0:0,y0:0,x1:0,y1:h},guide?"#e6e4db":night?"#19283c":"#557d91",guide?"#d0d0c3":night?"#647482":"#efd3a3");
  if(!guide){
   k.texture("sky","clouds",night?"#6d8194":"#e5d1b4",16,{shape:"rectangle",x:0,y:0,width:w,height:350},{opacity:.16,scale:95});
   k.light("sky",night?855:190,night?120:155,130,night?"#c4d4e6":"#ffcf87",.42);
   k.layer("distance");
   for(let i=0;i<3;i++){const pts=Array.from({length:29},(_,j)=>[j*40,300+i*35-Math.sin(j*.54+i)*65-Math.sin(j*1.19+i)*25]);k.poly("distance",[[0,h],...pts,[w,h]],(night?["#475c73","#344d60","#233d4a"]:["#a3aca3","#7f9895","#526e70"])[i]);}
  }
  k.layer("construction");
  for(const face of faces){
   if(!guide&&face.type==="person")continue;
   let fill=shade(guide?"#a1adae":face.color,face.normal,night?[.8,1,-.7]:[-1,1.2,1.1],night?.28:.54);
   if(!guide&&["entrance","slit","window-one","window-two"].includes(face.id)&&face.normal[2]>.8)fill=face.id==="entrance"?(night?"#f3c17a":"#dcb377"):night?"#7198ad":"#46666d";
   k.poly("construction",face.points,fill);
   if(guide)k.stroke("construction",[...face.points,face.points[0]],"#53636a",1.3);
   else{
    const seed=face.id.split("").reduce((n,c)=>n+c.charCodeAt(0),0)+Math.round(face.depth),wood=face.id==="supply-crate";
    k.texture("construction",wood?"wood":"grain",night?"#c5c4aa":"#6d746b",seed,{shape:"polygon",points:face.points},{opacity:wood?.20:.085,scale:wood?8:3});
    k.stroke("construction",[face.points[0],face.points[1]],night?"#798f96":"#d0ccae",1.1,{opacity:.58});
   }
  }
  if(!guide){
   k.layer("detail");const line3=(pts,c,n=1.5,opacity=.6)=>{const q=pts.map(point);if(q.every(Boolean))k.stroke("detail",q,c,n,{opacity});};
   for(let y=.45;y<3.3;y+=.45){line3([[-4.5,y,1.501],[-2.3,y,1.501]],night?"#82918f":"#7c806e",1.4,.42);line3([[.3,y,1.501],[2.5,y,1.501]],night?"#82918f":"#7c806e",1.4,.42);}
   for(const x of [-3,1.2]){line3([[x,1.5,1.64],[x,2.7,1.64]],"#b9b8a1",2,.75);line3([[x-.425,2.1,1.64],[x+.425,2.1,1.64]],"#b9b8a1",2,.75);}
   line3([[-1.75,2.44,1.64],[-.25,2.44,1.64]],"#e4d5af",2,.8);
   for(let i=0;i<6;i++){const x=-3.5+i*.7;line3([[x,.02,3.9],[x+.35,.02,4.7]],"#636d64",1,.45);}
   const foot=point([-2.3,0,4.2]),head=point([-2.3,1.8,4.2]);
   if(foot&&head){const [x,y]=foot,hh=Math.hypot(x-head[0],y-head[1]),sx=hh*.14;
    k.ellipse("detail",x+hh*.18,y,hh*.32,hh*.055,night?"#182c32":"#4c5e5b");
    k.poly("detail",[[x-sx*.65,y-hh*.80],[x+sx*.7,y-hh*.80],[x+sx*1.6,y-hh*.16],[x-sx*1.6,y-hh*.18]],night?"#29474c":"#56776c");
    k.poly("detail",[[x-sx*.65,y-hh*.79],[x-sx*1.6,y-hh*.18],[x,y-hh*.18],[x+sx*.08,y-hh*.67]],night?"#20373d":"#3c5d56");
    k.ellipse("detail",x,y-hh*.89,sx*.74,hh*.095,night?"#a39b83":"#b79a76");
    k.poly("detail",[[x-sx,y-hh*.91],[x,y-hh*1.05],[x+sx,y-hh*.91],[x+sx*.6,y-hh*.84],[x-sx*.7,y-hh*.85]],"#354d4c");
    k.stroke("detail",[[x-sx*.45,y-hh*.22],[x-sx*.6,y]],"#293d3e",Math.max(2,hh*.045));k.stroke("detail",[[x+sx*.45,y-hh*.22],[x+sx*.7,y]],"#293d3e",Math.max(2,hh*.045));
    k.stroke("detail",[[x+sx*.7,y-hh*.70],[x+sx*1.75,y-hh*.49]],"#465d55",Math.max(2,hh*.065));k.rect("detail",x+sx*1.45,y-hh*.48,sx*.68,hh*.12,"#e6b878");
   }
   k.layer("light");const glow=point([-1,1.25,1.72]);if(glow)k.light("light",glow[0],glow[1],night?70:29,"#ffd293",night?.75:.26);
   k.texture("light","grain",night?"#a9b3b9":"#e6d9b9",87,{shape:"rectangle",x:0,y:0,width:w,height:h},{opacity:.09,scale:3});
  }
  scenes[id]=JSON.parse(JSON.stringify(k.save("out/"+id+".png"),(_,v)=>typeof v==='number'?Math.round(v*10000)/10000:v));
 }
 return scenes;
}
export function buildDirections(reference){return renderDirections(reference,sketch,projectedFaces,projector,shade);}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const reference=parseReference(JSON.parse(readFileSync(new URL('reference.json',import.meta.url),'utf8')));for(const [id,s] of Object.entries(buildDirections(reference)))writeFileSync(new URL(id+'.scene.json',import.meta.url),JSON.stringify(s)+'\n');}
