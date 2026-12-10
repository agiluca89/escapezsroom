/* The original room photograph remains unchanged. Each fire has its own
   feathered extinguished texture and a smoothly displaced photographic flame. */
(()=>{
'use strict';
const W=1672,H=941;
const fires=[
 {x:0,y:365,w:205,h:460,dy:108,left:20,right:141,top:440,rim:[[0,548],[35,547],[80,547],[125,549],[165,554],[205,554]],cx:83,cy:531,rx:62,ry:68,hit:[0,455,166,123],reflection:[83,830,44,125]},
 {x:250,y:490,w:155,h:450,dy:82,left:295,right:366,top:538,rim:[[250,622],[275,622],[300,618],[330,618],[360,619],[381,622],[405,622]],cx:331,cy:607,rx:43,ry:65,hit:[275,560,107,89],reflection:[327,842,26,120]},
 {x:1250,y:490,w:155,h:450,dy:82,left:1301,right:1376,top:538,rim:[[1250,622],[1280,622],[1300,619],[1338,618],[1365,619],[1390,622],[1405,622]],cx:1340,cy:607,rx:43,ry:65,hit:[1280,560,110,89],reflection:[1340,842,26,120]},
 {x:1470,y:365,w:202,h:460,dy:108,left:1529,right:1653,top:440,rim:[[1470,555],[1505,555],[1540,550],[1580,548],[1620,547],[1672,547]],cx:1587,cy:531,rx:62,ry:68,hit:[1505,455,167,123],reflection:[1590,830,44,125]}
];
// Include the reflections below the bowls without covering other objects.
fires[0].h=H-fires[0].y;fires[3].h=H-fires[3].y;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
function rimAt(p,x){for(let i=1;i<p.rim.length;i++){const a=p.rim[i-1],b=p.rim[i];if(x<=b[0])return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]),0,1)}return p.rim.at(-1)[1]}
function pos(el,x,y,w,h){Object.assign(el.style,{left:100*x/W+'%',top:100*y/H+'%',width:100*w/W+'%',height:100*h/H+'%'})}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function prepare(source,p){
 const {x,y,w,h}=p,canvas=makeCanvas(w,h),ctx=canvas.getContext('2d',{alpha:false});
 const original=source.getImageData(x,y,w,h),clone=source.getImageData(x,y-p.dy,w,h),off=ctx.createImageData(w,h);
 const moving=ctx.createImageData(w,Math.min(h,Math.ceil(Math.max(...p.rim.map(a=>a[1]))-y+2)));
 const warp=new Float32Array(w*moving.height),rim=new Float32Array(w);
 const [fx,fy,frx,fry]=p.reflection;
 for(let i=0;i<w;i++)rim[i]=rimAt(p,x+i);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const X=x+i,Y=y+j,k=(j*w+i)*4,r=rim[i];
   // Replace the entire flame footprint, including its darker outline.
   // The blend is independent of the original flame brightness.
   const feather=smooth(p.left-22,p.left+8,X)*(1-smooth(p.right-8,p.right+22,X))*smooth(p.top-30,p.top+12,Y)*(1-smooth(r-1,r+1,Y));
   const edge=Math.min(p.x===0?1:smooth(0,35,i),p.x+w===W?1:smooth(0,35,w-1-i),smooth(0,40,j),p.y+h===H?1:smooth(0,40,h-1-j));
   const glow=Math.exp(-.5*((X-p.cx)**2/p.rx**2+(Y-p.cy)**2/p.ry**2))*edge;
   const refl=Math.exp(-.5*((X-fx)**2/frx**2+(Y-fy)**2/fry**2))*edge*smooth(745,800,Y);
   for(let c=0;c<3;c++){
     const v=original.data[k+c]*(1-feather)+clone.data[k+c]*(c===0?1.18:c===1?1.12:1.04)*feather;
     off.data[k+c]=v*(1-glow*(1-feather)*(c===0?.34:c===1?.29:.12)-refl*(c===0?.28:c===1?.24:.12));
   }
   off.data[k+3]=255;
   if(j<moving.height){
     // Only the hot region moves; the bowl rim, marble and statue stay fixed.
     const red=original.data[k],green=original.data[k+1],blue=original.data[k+2];
     const hot=smooth(135,230,red)*smooth(65,150,green)*smooth(8,45,red-blue);
     warp[j*w+i]=Math.max(hot*.8,feather*.35)*smooth(p.left-10,p.left+12,X)*(1-smooth(p.right-12,p.right+10,X))*smooth(p.top-5,p.top+12,Y)*(1-smooth(r-9,r-2,Y));
   }
 }
 return {canvas,ctx,original,off,moving,warp,rim,p};
}
function paint(a,lit,t,phase,level=lit?1:0){
 const {ctx,original,off,moving,warp,rim,p}=a,{w,h}=p;
 if(level<=0){ctx.putImageData(off,0,0);return}
 ctx.putImageData(original,0,0);
 const src=original.data,dst=moving.data,clock=t*.001;
 const flicker=.975+.025*Math.sin(clock*10.4+phase);
 for(let j=0;j<moving.height;j++)for(let i=0;i<w;i++){
   const n=j*w+i,k=n*4,m=warp[n],Y=p.y+j;
   const rise=clamp((rim[i]-Y)/Math.max(1,rim[i]-p.top),0,1);
   const dx=m*rise*(Math.sin(clock*7.1+phase+j*.105)*8+Math.sin(clock*11.3+phase+i*.08)*3);
   const dy=m*rise*(Math.sin(clock*6.2+phase+i*.09)*7+Math.sin(clock*9.5+phase+j*.08)*3);
   const X=clamp(i+dx,0,w-1),V=clamp(j+dy,0,moving.height-1),x0=Math.floor(X),y0=Math.floor(V),x1=Math.min(w-1,x0+1),y1=Math.min(moving.height-1,y0+1),u=X-x0,v=V-y0;
   for(let c=0;c<3;c++){
     const sample=(src[(y0*w+x0)*4+c]*(1-u)+src[(y0*w+x1)*4+c]*u)*(1-v)+(src[(y1*w+x0)*4+c]*(1-u)+src[(y1*w+x1)*4+c]*u)*v;
     const on=sample*(1-m*(1-flicker));
     dst[k+c]=on*level+off.data[k+c]*(1-level);
   }
   dst[k+3]=255;
 }
 if(level<1){const blended=ctx.createImageData(w,h);for(let k=0;k<blended.data.length;k++)blended.data[k]=original.data[k]*level+off.data[k]*(1-level);ctx.putImageData(blended,0,0)}
 ctx.putImageData(moving,0,0);
}
// The two armillary spheres retain their photographed metalwork when unlit.
const spheres=[
 {x:105,y:195,w:204,h:170,cx:235,cy:320,hit:[201,287,68,67],name:'sinistra',slope:.065},
 {x:1363,y:195,w:204,h:170,cx:1440,cy:320,hit:[1406,287,68,67],name:'destra',slope:-.065}
];
function prepareSphere(source,p){
 const {x,y,w,h,cx,cy}=p,original=source.getImageData(x,y,w,h),off=source.createImageData(w,h),out=source.createImageData(w,h);
 const data=original.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const X=x+i,Y=y+j,dx=X-cx,dy=Y-cy,k=(j*w+i)*4;
   const r=Math.hypot(dx,dy),edge=Math.min(smooth(0,20,i),smooth(0,20,w-1-i),smooth(0,20,j),smooth(0,16,h-1-j));
   const ring=(1-smooth(31,39,r))*edge;
   const glow=Math.exp(-.5*((dx/47)**2+(dy/52)**2))*edge;
   const ray=(1-smooth(1.2,5.5,Math.abs(dy-p.slope*dx)))*smooth(29,38,Math.abs(dx))*edge;
   const core=(1-smooth(2,13,r))*edge;
   const j0=clamp(j-8,0,h-1),j1=clamp(j+8,0,h-1);
   let rgb=[0,1,2].map(c=>data[k+c]*(1-ray)+(data[(j0*w+i)*4+c]+data[(j1*w+i)*4+c])*.5*ray);
   const luma=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
   const hot=smooth(75,205,luma);
   // Compress emissive highlights into bronze, not grey or black paint.
   const metal=[Math.min(177,36+luma*.55),Math.min(123,23+luma*.39),Math.min(69,12+luma*.22)];
   const amount=ring*(.20+.80*hot);
   for(let c=0;c<3;c++){
     let v=rgb[c]*(1-glow*(c===0?.34:c===1?.25:.10));
     v=v*(1-amount)+metal[c]*amount;
     // Remove the central white flare while leaving a small bronze hub.
     v=v*(1-core*.78)+[124,82,39][c]*core*.78;
     off.data[k+c]=v;
   }
   off.data[k+3]=255;
 }
 return {p,original,off,out};
}
function drawSphere(ctx,a,level){
 const {p,original,off,out}=a;
 if(level>=1){ctx.putImageData(original,p.x,p.y);return}
 if(level<=0){ctx.putImageData(off,p.x,p.y);return}
 for(let k=0;k<out.data.length;k++)out.data[k]=off.data[k]+(original.data[k]-off.data[k])*level;
 ctx.putImageData(out,p.x,p.y);
}
window.mountSecretBraziers=function(scene,states,onChange,sphereStates=[true,true],onSphereChange=()=>{}){
 if(!scene)return;const img=scene.querySelector('img');if(!img)return;
 let surface=null,surfaceCtx=null;
 const buttons=[],patches=[],levels=states.map(Number),starts=levels.slice(),times=states.map(()=>0);
 const sphereButtons=[],spherePatches=[],sphereLevels=sphereStates.map(Number),sphereStarts=sphereLevels.slice(),sphereTimes=[0,0];
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,last=0,ready=false;
 function sync(i){buttons[i].setAttribute('aria-pressed',String(states[i]));buttons[i].setAttribute('aria-label',(states[i]?'Spegni':'Accendi')+' il braciere '+(i+1))}
 function syncSphere(i){sphereButtons[i].setAttribute('aria-pressed',String(sphereStates[i]));sphereButtons[i].setAttribute('aria-label',(sphereStates[i]?'Spegni':'Accendi')+' la sfera della statua di '+spheres[i].name)}
 function drawPatch(i){const a=patches[i];surfaceCtx.drawImage(a.canvas,a.p.x,a.p.y)}
 function tick(t){
   if(!scene.isConnected){frame=0;return}
   if(t-last>=32){last=t;for(let i=0;i<4;i++){
     const target=Number(states[i]),old=levels[i];
     levels[i]=reduced?target:starts[i]+(target-starts[i])*smooth(0,240,t-times[i]);
     if(levels[i]>0||old!==levels[i]){paint(patches[i],states[i],reduced?0:t,i*1.73,levels[i]);drawPatch(i)}
   }
   for(let i=0;i<2;i++){
     const target=Number(sphereStates[i]),old=sphereLevels[i];
     sphereLevels[i]=reduced?target:sphereStarts[i]+(target-sphereStarts[i])*smooth(0,300,t-sphereTimes[i]);
     if(old!==sphereLevels[i])drawSphere(surfaceCtx,spherePatches[i],sphereLevels[i]);
   }}
   frame=(!reduced&&(states.some(Boolean)||levels.some((v,i)=>v!==Number(states[i]))||sphereLevels.some((v,i)=>v!==Number(sphereStates[i]))))?requestAnimationFrame(tick):0;
 }
 function start(){
   if(ready||!scene.isConnected||!img.naturalWidth)return;
   try{
     const full=makeCanvas(W,H),ctx=full.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,W,H);
     for(const p of fires)patches.push(prepare(ctx,p));
     for(const p of spheres)spherePatches.push(prepareSphere(ctx,p));
     surface=full;surfaceCtx=ctx;surface.className='secret-brazier-patch';pos(surface,0,0,W,H);scene.appendChild(surface);for(let i=0;i<4;i++){const a=patches[i];paint(a,states[i],0,i*1.73,levels[i]);drawPatch(i);buttons[i].disabled=false}
     for(let i=0;i<2;i++){drawSphere(ctx,spherePatches[i],sphereLevels[i]);sphereButtons[i].disabled=false}
     ready=true;if(!reduced&&states.some(Boolean))frame=requestAnimationFrame(tick);
   }catch(e){console.error('Secret braziers:',e);surface?.remove()}
 }
 fires.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='secret-brazier-hit';b.disabled=true;pos(b,...p.hit);buttons.push(b);sync(i);b.addEventListener('click',()=>{starts[i]=levels[i];times[i]=performance.now();states[i]=!states[i];sync(i);onChange(states.slice());if(reduced){levels[i]=Number(states[i]);paint(patches[i],states[i],0,i*1.73,levels[i]);drawPatch(i)}else if(!frame)frame=requestAnimationFrame(tick)});scene.appendChild(b)});
 spheres.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='secret-brazier-hit secret-sphere-hit';b.disabled=true;pos(b,...p.hit);sphereButtons.push(b);syncSphere(i);b.addEventListener('click',()=>{sphereStarts[i]=sphereLevels[i];sphereTimes[i]=performance.now();sphereStates[i]=!sphereStates[i];syncSphere(i);onSphereChange(sphereStates.slice());if(reduced){sphereLevels[i]=Number(sphereStates[i]);drawSphere(surfaceCtx,spherePatches[i],sphereLevels[i])}else if(!frame)frame=requestAnimationFrame(tick)});scene.appendChild(b)});
 if(img.complete&&img.naturalWidth)start();else img.addEventListener('load',start,{once:true});
};
})();
