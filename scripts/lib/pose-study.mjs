// Simple 2D side-view construction rig for concept art, not skeletal animation for a game engine.
const need=(v,m)=>{if(!v)throw Error(m);};
const finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
export const SEGMENTS=['upperArm','forearm','thigh','shin'];
export function validateRig(r){
 need(r&&SEGMENTS.every(k=>finite(r[k],5,200))&&finite(r.torso,10,250)&&finite(r.head,5,100),'Invalid rig dimensions');return r;
}
export function solvePose(r,pose){
 validateRig(r);need(pose&&Array.isArray(pose.hip)&&pose.hip.length===2&&pose.hip.every(v=>finite(v,-2048,2048)),'Invalid hip');
 const keys=['lean','arm','elbow','rearArm','rearElbow','leg','knee','rearLeg','rearKnee'];
 for(const k of keys)need(finite(pose[k],-180,180),'Invalid angle '+k);
 const end=(p,length,deg)=>{const a=deg*Math.PI/180;return [p[0]+Math.sin(a)*length,p[1]+Math.cos(a)*length];};
 const hip=pose.hip.slice(),shoulder=end(hip,r.torso,180+pose.lean),head=end(shoulder,r.head*.85,180+pose.lean);
 const chain=(p,l1,l2,a,b)=>{const joint=end(p,l1,a);return [p,joint,end(joint,l2,a+b)];};
 return {hip,shoulder,head,frontArm:chain(shoulder,r.upperArm,r.forearm,pose.arm,pose.elbow),rearArm:chain(shoulder,r.upperArm,r.forearm,pose.rearArm,pose.rearElbow),frontLeg:chain(hip,r.thigh,r.shin,pose.leg,pose.knee),rearLeg:chain(hip,r.thigh,r.shin,pose.rearLeg,pose.rearKnee)};
}
export function segmentError(r,j){
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 return Math.max(...[['frontArm','upperArm','forearm'],['rearArm','upperArm','forearm'],['frontLeg','thigh','shin'],['rearLeg','thigh','shin']].flatMap(([k,a,b])=>[Math.abs(dist(j[k][0],j[k][1])-r[a]),Math.abs(dist(j[k][1],j[k][2])-r[b])]));
}
export function quantiseScene(s){return JSON.parse(JSON.stringify(s,(_,v)=>typeof v==='number'?Math.round(v*10000)/10000:v));}

export function reachArm(r,shoulder,target,bend=1){
 validateRig(r);need([shoulder,target].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)),'Invalid reach target');
 need(bend===1||bend===-1,'Invalid bend direction');
 const dx=target[0]-shoulder[0],dy=target[1]-shoulder[1],d=Math.hypot(dx,dy),a=r.upperArm,b=r.forearm;
 need(d>Math.abs(a-b)+1e-6&&d<a+b+1e-6,'Target outside arm reach');
 const along=(a*a-b*b+d*d)/(2*d),off=Math.sqrt(Math.max(0,a*a-along*along)),ux=dx/d,uy=dy/d;
 return [shoulder,[shoulder[0]+along*ux-bend*off*uy,shoulder[1]+along*uy+bend*off*ux],target.slice()];
}
