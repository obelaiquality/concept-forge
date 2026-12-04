// Native Drawing MCP creative recipes. Explicit compositions, no alternative renderer.
export function sketch(width,height,background){
 const steps=[],emit=(tool,args)=>steps.push({tool,...args});
 const layer=name=>emit('add_layer',{name});
 const poly=(layer,points,color)=>emit('draw_gradient',{layer,shape:'polygon',points,color});
 const ellipse=(layer,cx,cy,rx,ry,color)=>emit('draw_gradient',{layer,shape:'ellipse',cx,cy,rx,ry,color});
 const rect=(layer,x,y,width,height,color)=>emit('draw_gradient',{layer,shape:'rectangle',x,y,width,height,color});
 const gradient=(layer,shape,args,from,to)=>emit('draw_gradient',{layer,shape,...args,from,to});
 const stroke=(layer,points,color,size=2,extra={})=>emit('stroke',{layer,points,color,size,brush:'ink',...extra});
 const text=(layer,text,x,y,size=16,color='#363b3c',extra={})=>emit('draw_text',{layer,text,x,y,size,color,...extra});
 const texture=(layer,kind,color,seed,shape,extra={})=>emit('draw_texture',{layer,kind,color,seed,opacity:.22,scale:18,...shape,...extra});
 const light=(layer,cx,cy,radius,color,intensity=.7)=>emit('draw_light',{layer,kind:'pool',cx,cy,radius,color,intensity});
 return {steps,emit,layer,poly,ellipse,rect,gradient,stroke,text,texture,light,save:path=>({canvas:{width,height,background},steps,save:{png:path}})};
}
export function materialSwatch(k,x,y,w,h,{kind,base,shade,highlight,seed=1}){
 k.gradient('swatches','rectangle',{x,y,width:w,height:h,x0:x,y0:y,x1:x+w,y1:y+h},highlight,shade);
 k.texture('swatches',kind,base,seed,{shape:'rectangle',x,y,width:w,height:h},{opacity:.5,scale:kind==='wood'?8:18});
 k.stroke('swatches',[[x+1,y+h-1],[x+w-1,y+h-1]],shade,2);
}
export function motionScene({width,height,background,frames,fps=12,gif}){
 if(!Array.isArray(frames)||!frames.length||frames.length>24)throw Error('Invalid frame count');
 const steps=[];
 for(let i=0;i<frames.length;i++){
  const f=frames[i];if(!Number.isInteger(f.ms)||f.ms<20||f.ms>60000)throw Error('Invalid duration');
  steps.push({tool:'select_frame',frame:i+1,durationMs:f.ms},...f.steps,{tool:'save_canvas',path:f.path});
 }
 return {canvas:{width,height,background},animation:{frames:frames.length,fps},steps,save:{animation:gif}};
}
