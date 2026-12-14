/* Render the original two-pose dumbbell-curl artwork on a single continuous,
 * projected elbow rig. No replacement mannequin or additional image download. */
const curlFigureAsset='assets/workout-anatomy-v2/dumbbell-curl.webp';
const curlArms=[
 {e:[236,325],w:[230,452],top:[306,233],forward:65,
  arm:[[216,320],[222,314],[234,316],[248,322],[263,324],[264,347],[260,371],[253,397],[250,423],[250,442],[244,455],[225,460],[213,451],[216,421],[215,397],[212,375],[211,346],[213,320]],
  grip:[[164,473],[167,459],[174,450],[190,446],[201,450],[204,458],[210,454],[216,444],[225,438],[240,438],[246,443],[248,452],[250,460],[254,460],[257,449],[275,446],[284,450],[292,464],[294,482],[292,494],[284,503],[269,506],[259,501],[256,491],[250,487],[243,489],[238,496],[224,498],[217,496],[210,488],[204,486],[201,494],[194,500],[181,504],[170,501],[166,493]],
  muscle:[[265,216],[274,222],[278,240],[278,263],[273,286],[267,305],[259,317],[251,315],[245,306],[240,288],[240,266],[246,245],[253,228]],
  center:[260,268]},
 {e:[437,324],w:[477,446],top:[501,230],forward:53,
  arm:[[418,324],[425,320],[439,318],[452,322],[463,326],[466,347],[467,372],[473,395],[482,417],[493,433],[491,449],[474,457],[459,448],[456,433],[447,416],[436,399],[422,380],[417,357],[415,332]],
  grip:[[432,456],[440,446],[450,444],[459,447],[465,442],[474,436],[485,433],[495,437],[504,443],[510,443],[514,440],[527,438],[539,440],[546,452],[548,467],[544,483],[538,489],[526,491],[516,488],[511,481],[505,480],[499,484],[486,488],[478,486],[470,481],[465,483],[461,492],[453,496],[441,497],[437,493],[436,484]],
  muscle:[[421,226],[427,229],[435,244],[441,261],[445,279],[446,298],[442,310],[435,317],[428,313],[422,304],[416,286],[413,263],[416,241]],
  center:[431,273]}
];
const curlBases=new WeakMap();
function curlRigBase(img){
 if(curlBases.has(img))return curlBases.get(img);
 const c=document.createElement('canvas');c.width=700;c.height=933;
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,700,933,0,0,700,933);
 // The second pose exposes the space occupied by the hanging forearms
 // and weights in the first pose. Restore only that portion of the scene.
 for(const poly of [
  [[207,338],[238,338],[264,340],[268,381],[258,413],[257,440],[293,442],[300,459],[301,497],[291,513],[158,511],[155,440],[209,442],[207,393]],
  [[417,343],[443,338],[466,343],[474,375],[487,408],[505,428],[553,431],[558,501],[432,505],[428,479],[425,443],[422,413],[409,380]]
 ]){ctx.save();wallClip(ctx,poly);ctx.drawImage(img,-700,0);ctx.restore();}
 curlBases.set(img,c);return c;
}
function curlWrist(a,phase){
 // Start and finish softly; project the forearm toward the viewer mid-curl.
 const travel=(1-Math.cos(phase*Math.PI*2))/2;
 return [a.w[0]+(a.top[0]-a.w[0])*travel+a.forward*Math.sin(travel*Math.PI),
         a.w[1]+(a.top[1]-a.w[1])*travel];
}
function curlDrawForearm(ctx,img,a,w){
 const dx=a.w[0]-a.e[0],dy=a.w[1]-a.e[1],l=Math.hypot(dx,dy);
 const tx=w[0]-a.e[0],ty=w[1]-a.e[1],m=Math.hypot(tx,ty);
 // Rotate around the elbow and foreshorten in depth; keep forearm width.
 ctx.save();ctx.translate(...a.e);ctx.rotate(Math.atan2(ty,tx));ctx.scale(m/l,1);
 ctx.rotate(-Math.atan2(dy,dx));ctx.translate(-a.e[0],-a.e[1]);
 wallClip(ctx,a.arm);ctx.drawImage(img,0,0);ctx.restore();
}
function curlRigDraw(s){
 const c=s.canvas,ctx=s.ctx,img=s.image;
 ctx.setTransform(c.width/700,0,0,c.height/933,0,0);
 ctx.drawImage(curlRigBase(img),0,0);
 const force=s.phase<.54?Math.pow(Math.sin(Math.PI*s.phase/.54),2):0;
 for(const a of [...curlArms].reverse()){
  const w=curlWrist(a,s.phase);
  if(force>.002){
   ctx.save();wallClip(ctx,a.muscle);ctx.globalCompositeOperation='screen';
   const g=ctx.createRadialGradient(a.center[0],a.center[1],6,a.center[0],a.center[1],46);
   g.addColorStop(0,'rgba(104,255,201,'+(.24*force)+')');g.addColorStop(1,'rgba(104,255,201,0)');
   ctx.fillStyle=g;ctx.fillRect(a.center[0]-50,a.center[1]-50,100,100);ctx.restore();
  }
  curlDrawForearm(ctx,img,a,w);
  wallDrawPiece(ctx,img,a.grip,a.w,w,0);
 }
 c.dataset.glow=force.toFixed(3);
 s.slider.value=Math.round(s.phase*1000);
}
