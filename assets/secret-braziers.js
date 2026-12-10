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
   const rise=clamp((r-Y)/Math.max(1,r-p.top),0,1);
   const half=(p.right-p.left)*.5,center=(p.left+p.right)*.5;
   const span=half*(1-.38*rise);
   const shape=(1-smooth(span*.66,span+12,Math.abs(X-center)))*smooth(p.top-4,p.top+35,Y)*(1-smooth(r-2,r+1,Y));
   const red=original.data[k],green=original.data[k+1],blue=original.data[k+2];
   const bright=smooth(125,215,red)*smooth(65,145,green);
   const feather=shape*(.30+.70*bright);
   const edge=Math.min(p.x===0?1:smooth(0,35,i),p.x+w===W?1:smooth(0,35,w-1-i),smooth(0,40,j),p.y+h===H?1:smooth(0,40,h-1-j));
   const glow=Math.exp(-.5*((X-p.cx)**2/p.rx**2+(Y-p.cy)**2/p.ry**2))*edge;
   const refl=Math.exp(-.5*((X-fx)**2/frx**2+(Y-fy)**2/fry**2))*edge*smooth(745,800,Y);
   for(let c=0;c<3;c++){
     const v=original.data[k+c]*(1-feather)+clone.data[k+c]*(c===0?1.12:c===1?1.03:.91)*feather;
     off.data[k+c]=v*(1-glow*(c===0?.34:c===1?.29:.12)-refl*(c===0?.28:c===1?.24:.12));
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
window.mountSecretBraziers=function(scene,states,onChange){
 if(!scene)return;const img=scene.querySelector('img');if(!img)return;
 let surface=null,surfaceCtx=null;
 const buttons=[],patches=[],levels=states.map(Number),starts=levels.slice(),times=states.map(()=>0);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,last=0,ready=false;
 function sync(i){buttons[i].setAttribute('aria-pressed',String(states[i]));buttons[i].setAttribute('aria-label',(states[i]?'Spegni':'Accendi')+' il braciere '+(i+1))}
 function drawPatch(i){const a=patches[i];surfaceCtx.drawImage(a.canvas,a.p.x,a.p.y)}
 function tick(t){
   if(!scene.isConnected){frame=0;return}
   if(t-last>=32){last=t;for(let i=0;i<4;i++){
     const target=Number(states[i]),old=levels[i];
     levels[i]=reduced?target:starts[i]+(target-starts[i])*smooth(0,240,t-times[i]);
     if(levels[i]>0||old!==levels[i]){paint(patches[i],states[i],reduced?0:t,i*1.73,levels[i]);drawPatch(i)}
   }}
   frame=(!reduced&&(states.some(Boolean)||levels.some((v,i)=>v!==Number(states[i]))))?requestAnimationFrame(tick):0;
 }
 function start(){
   if(ready||!scene.isConnected||!img.naturalWidth)return;
   try{
     const full=makeCanvas(W,H),ctx=full.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,W,H);
     for(const p of fires)patches.push(prepare(ctx,p));
     surface=full;surfaceCtx=ctx;surface.className='secret-brazier-patch';pos(surface,0,0,W,H);scene.appendChild(surface);for(let i=0;i<4;i++){const a=patches[i];paint(a,states[i],0,i*1.73,levels[i]);drawPatch(i);buttons[i].disabled=false}
     ready=true;if(!reduced&&states.some(Boolean))frame=requestAnimationFrame(tick);
   }catch(e){console.error('Secret braziers:',e);surface?.remove()}
 }
 fires.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='secret-brazier-hit';b.disabled=true;pos(b,...p.hit);buttons.push(b);sync(i);b.addEventListener('click',()=>{starts[i]=levels[i];times[i]=performance.now();states[i]=!states[i];sync(i);onChange(states.slice());if(reduced){levels[i]=Number(states[i]);paint(patches[i],states[i],0,i*1.73,levels[i]);drawPatch(i)}else if(!frame)frame=requestAnimationFrame(tick)});scene.appendChild(b)});
 if(img.complete&&img.naturalWidth)start();else img.addEventListener('load',start,{once:true});
};
})();
