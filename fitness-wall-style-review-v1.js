/* Isolated review: one anatomy texture, reduced inactive detail, planted palms. */
(()=>{
 const original=wallRigDraw;
 const softened=new WeakMap();
 function softTexture(img){
  if(softened.has(img))return softened.get(img);
  const out=document.createElement('canvas');out.width=img.naturalWidth;out.height=img.naturalHeight;
  const g=out.getContext('2d');
  g.drawImage(img,0,0);g.save();g.filter='blur(5px)';g.globalAlpha=.52;g.drawImage(img,0,0);g.restore();
  // Soften the color transition towards the surrounding body; the original
  // saturated turquoise pixels are blended in the same surface texture.
  const x0=932,y0=210,w=103,h=149,patch=g.getImageData(x0,y0,w,h),d=patch.data;
  const mask=new Float32Array(w*h);
  for(let i=0;i<mask.length;i++){
   const k=i*4;mask[i]=Math.max(0,Math.min(1,(d[k+1]-d[k]-24)/115));
  }
  const clamp=(v)=>Math.max(0,Math.min(255,v));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,k=i*4,m=mask[i];if(m<.02)continue;
   let inner=m;
   for(const [dx,dy] of [[7,0],[-7,0],[0,7],[0,-7],[5,5],[-5,5],[5,-5],[-5,-5]]){
    const xx=x+dx,yy=y+dy;inner=Math.min(inner,xx<0||xx>=w||yy<0||yy>=h?0:mask[yy*w+xx]);
   }
   const active=Math.min(.85,.29+.56*inner),lum=d[k+1]/200;
   const neutral=[25+15*lum,43+23*lum,59+34*lum];
   const teal=[19+18*lum,92+88*lum,85+74*lum];
   for(let j=0;j<3;j++)d[k+j]=clamp(d[k+j]*(1-m)+m*(neutral[j]*(1-active)+teal[j]*active));
  }
  g.putImageData(patch,x0,y0);
  softened.set(img,out);return out;
 }
 wallRigDraw=function draw(s){
  if(!s.box.closest('#simplified'))return original(s);
  if(!s.ready)return;
  const c=s.canvas,ctx=s.ctx,q=wallRigPose(s.phase),img=softTexture(s.image),from=wallS;
  ctx.setTransform(c.width/1152,0,0,c.height/1170,0,0);
  ctx.drawImage(wallBackdrop||(wallBackdrop=wallSetupBackdrop()),0,0);ctx.translate(-144,120);
  const farS=[q.shoulder[0]-22,q.shoulder[1]-21],farE=[q.elbow[0]-23,q.elbow[1]-27],farW=[1069,344];
  wallDrawPiece(ctx,img,wallRigPolys.upper,from,farS,wallAxis(farS,farE)-wallAxis(wallS,wallE),.83,.88);
  wallDrawPiece(ctx,img,wallRigPolys.lower,wallW,farW,wallAxis(farE,farW)-wallAxis(wallE,wallW),.86,.88);
  const farContact=[1118,334],nearContact=[1187,371];
  wallDrawPiece(ctx,img,wallRigPolys.handFar,farContact,farContact,0,1,.84);
  const upperTurn=wallAxis(q.shoulder,q.elbow)-wallAxis(wallS,wallE),lowerTurn=wallAxis(q.elbow,q.wrist)-wallAxis(wallE,wallW);
  wallDrawPiece(ctx,img,wallRigPolys.body,wallA,wallA,q.angle);
  wallDrawPiece(ctx,img,wallRigPolys.upper,from,q.shoulder,upperTurn);
  wallDrawPiece(ctx,img,wallRigPolys.lower,wallW,q.wrist,lowerTurn);
  wallDrawPiece(ctx,img,wallRigPolys.hand,nearContact,nearContact,0,1,.82);
  wallDrawPiece(ctx,img,wallRigPolys.feet,[0,0],[0,0],0);
 };
 for(const key of ['original','simplified']){
  const parent=document.getElementById(key);
  parent.innerHTML=workoutMotionDemo(['Wall Push-up']);
  wallRigMount(parent);
 }
})();
