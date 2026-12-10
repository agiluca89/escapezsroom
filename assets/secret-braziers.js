/* Secret room: animate the photographed flames, not an illustrated overlay. */
(()=>{
'use strict';
const specs=[
 {x:23,y:442,w:126,h:103,cx:85,top:460,base:544,half:51,hit:[4,465,151,108]},
 {x:278,y:543,w:98,h:70,cx:327,top:568,base:612,half:37,hit:[278,567,98,68]},
 {x:1275,y:543,w:98,h:70,cx:1324,top:568,base:612,half:38,hit:[1275,567,98,68]},
 {x:1507,y:442,w:132,h:103,cx:1572,top:460,base:544,half:55,hit:[1493,465,155,108]}
];
const RW=1648,RH=928;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const position=(el,x,y,w,h)=>Object.assign(el.style,{left:(100*x/RW)+'%',top:(100*y/RH)+'%',width:(100*w/RW)+'%',height:(100*h/RH)+'%'});
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function prepare(img,p){
 const sx=img.naturalWidth/RW,sy=img.naturalHeight/RH;
 const w=Math.round(p.w*sx),h=Math.round(p.h*sy),x=Math.round(p.x*sx),y=Math.round(p.y*sy);
 const c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,x,y,w,h,0,0,w,h);
 const original=ctx.getImageData(0,0,w,h),N=w*h,mask=new Float32Array(N);
 // A feathered flame-shaped mask, bounded above the metal rim.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const X=p.x+i/sx,Y=p.y+j/sy,t=clamp((Y-p.top)/(p.base-p.top),0,1);
   const width=p.half*(.48+.52*Math.pow(t,.6));
   const center=p.cx+Math.sin(t*3.1)*2;
   const lateral=1-smooth(width-10,width+3,Math.abs(X-center));
   const vertical=smooth(p.top-10,p.top+7,Y);
   const edge=Math.min(smooth(0,5,i),smooth(0,5,w-1-i));
   mask[j*w+i]=lateral*vertical*edge;
 }
 // Reconstruct the small area behind the fire from the surrounding photograph.
 // Fixed boundary pixels preserve the pillar, statue and bowl edges.
 const src=original.data,clean=new Float32Array(N*3),next=new Float32Array(N*3);
 for(let j=0;j<h;j++){
   let l=0,r=w-1;while(l<w-1&&mask[j*w+l]<.05)l++;while(r>0&&mask[j*w+r]<.05)r--;
   l=Math.max(0,l-2);r=Math.min(w-1,r+2);
   for(let i=0;i<w;i++)for(let k=0;k<3;k++){
     const n=j*w+i,q=clamp((i-l)/Math.max(1,r-l),0,1);
     clean[n*3+k]=mask[n]>.05?src[(j*w+l)*4+k]*(1-q)+src[(j*w+r)*4+k]*q:src[n*4+k];
   }
 }
 for(let step=0;step<95;step++){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const n=j*w+i,a=n*3;
     for(let k=0;k<3;k++){
       if(mask[n]<.08||i===0||i===w-1||j===0){next[a+k]=src[n*4+k];continue}
       const up=(n-w)*3+k,down=(j<h-1?n+w:n-w)*3+k;
       next[a+k]=(clean[a-3+k]+clean[a+3+k]+clean[up]+clean[down])*.25;
     }
   }
   clean.set(next);
 }
 const base=canvas(w,h),bc=base.getContext('2d'),bi=bc.createImageData(w,h);
 const flame=canvas(w,h),fc=flame.getContext('2d'),fi=fc.createImageData(w,h);
 for(let n=0;n<N;n++){
   const a=mask[n],off=n*4;
   for(let k=0;k<3;k++){
     const v=src[off+k],b=Math.round(v*(1-a)+clean[n*3+k]*a);
     bi.data[off+k]=b;
     fi.data[off+k]=Math.max(0,v-b);
   }
   bi.data[off+3]=255;fi.data[off+3]=255;
 }
 bc.putImageData(bi,0,0);fc.putImageData(fi,0,0);
 return {c,ctx,base,flame,w,h};
}
window.mountSecretBraziers=function(scene,states,onChange){
 if(!scene)return;
 const img=scene.querySelector('img');if(!img)return;
 const buttons=[],patches=[];
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,last=0,ready=false;
 function sync(i){
   const b=buttons[i];b.setAttribute('aria-pressed',String(states[i]));
   b.setAttribute('aria-label',(states[i]?'Spegni':'Accendi')+' il braciere '+(i+1));
 }
 function paint(i,t){
   const p=patches[i];if(!p)return;
   const {ctx,base,flame,w,h}=p;
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(base,0,0);
   if(!states[i])return;
   ctx.globalCompositeOperation='lighter';
   const phase=i*1.73,clock=t*.001;
   ctx.globalAlpha=reduced?1:.92+.075*Math.sin(clock*9.1+phase);
   if(reduced){ctx.drawImage(flame,0,0)}
   else{
     // The base of the flame stays anchored to the bowl; the tips sway.
     for(let y=0;y<h;y+=2){
       const u=1-y/h,dy=Math.sin(clock*5.2+phase+y*.14)*u*2.1;
       const dx=(Math.sin(clock*7.2+phase+y*.13)*2.8+Math.sin(clock*11.4-phase+y*.07)*1.1)*u;
       const sh=Math.min(2,h-y);
       ctx.drawImage(flame,0,y,w,sh,dx,y+dy,w,sh+.6);
     }
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 }
 function tick(t){
   if(!scene.isConnected){frame=0;return}
   if(t-last>=32){last=t;for(let i=0;i<4;i++)if(states[i])paint(i,t)}
   frame=states.some(Boolean)&&!reduced?requestAnimationFrame(tick):0;
 }
 function start(){
   if(ready||!scene.isConnected||!img.naturalWidth)return;
   try{
     for(let i=0;i<4;i++){
       const p=specs[i],patch=prepare(img,p);patches.push(patch);
       patch.c.className='secret-brazier-patch';position(patch.c,p.x,p.y,p.w,p.h);
     }
     for(let i=0;i<4;i++){scene.appendChild(patches[i].c);paint(i,performance.now());buttons[i].disabled=false}
     ready=true;if(!reduced&&states.some(Boolean))frame=requestAnimationFrame(tick);
   }catch(e){console.warn('Secret brazier effect unavailable',e);for(const p of patches)p.c.remove()}
 }
 specs.forEach((p,i)=>{
   const b=document.createElement('button');b.type='button';b.className='secret-brazier-hit';b.disabled=true;
   position(b,...p.hit);buttons.push(b);sync(i);
   b.addEventListener('click',()=>{states[i]=!states[i];sync(i);paint(i,performance.now());onChange(states.slice());if(!frame&&!reduced&&states.some(Boolean))frame=requestAnimationFrame(tick)});
   scene.appendChild(b);
 });
 if(img.complete&&img.naturalWidth)start();else img.addEventListener('load',start,{once:true});
};
})();
