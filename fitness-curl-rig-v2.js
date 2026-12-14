/* Preserve the source character. Composite a continuous, rounded forearm
 * with an aligned, projected grip; use both original poses for the hands. */
const curlFigureAsset='assets/workout-anatomy-v2/dumbbell-curl.webp';
const curlArms=[
 {e:[235,323],grips:[[230,472],[319,225]],arc:47,
  source:[[235,323],[231,445]],width:24,wrist:14,
  low:[[164,473],[166,458],[174,449],[191,446],[202,449],[207,464],[212,459],[218,454],[227,454],[234,455],[246,451],[251,461],[255,459],[259,449],[275,446],[284,450],[293,466],[293,485],[289,498],[282,504],[269,506],[259,502],[256,492],[250,488],[242,491],[237,497],[225,498],[216,494],[208,486],[203,487],[199,497],[191,501],[179,504],[168,500],[164,489]],
  high:[[246,216],[251,203],[261,195],[275,193],[288,198],[295,209],[301,209],[307,204],[316,205],[324,208],[333,206],[341,211],[345,205],[356,200],[368,200],[377,206],[381,218],[380,239],[375,250],[368,256],[353,258],[343,254],[337,242],[332,240],[327,246],[319,250],[309,249],[300,244],[297,237],[292,235],[288,247],[277,251],[264,249],[256,245],[249,235]]},
 {e:[437,322],grips:[[491,462],[510,225]],arc:56,
  source:[[437,323],[477,438]],width:24,wrist:15,
  low:[[432,459],[439,448],[450,445],[461,448],[466,453],[474,451],[485,451],[495,451],[504,447],[510,445],[516,440],[526,438],[538,440],[546,451],[548,468],[545,481],[539,488],[527,491],[516,488],[510,481],[503,481],[498,485],[485,488],[477,486],[469,480],[464,484],[461,492],[453,496],[442,496],[436,491],[432,478]],
  high:[[441,230],[445,217],[455,209],[466,206],[476,206],[484,209],[489,218],[494,217],[500,212],[508,208],[516,206],[525,207],[533,211],[538,213],[545,210],[549,202],[562,198],[575,197],[584,204],[588,219],[588,233],[581,243],[571,250],[557,251],[548,248],[542,237],[533,235],[527,240],[519,247],[512,249],[502,245],[493,237],[487,239],[481,250],[471,258],[458,259],[448,255],[444,249]]}
];
const curlBases=new WeakMap();
const curlMix=(a,b,t)=>a+(b-a)*t;
const curlSmooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function curlRigBase(img){
 if(curlBases.has(img))return curlBases.get(img);
 const c=document.createElement('canvas');c.width=700;c.height=933;
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,700,933,0,0,700,933);
 for(const poly of [
  [[207,339],[234,336],[262,338],[269,387],[258,420],[257,440],[298,442],[303,475],[301,505],[286,515],[153,512],[152,440],[206,440],[205,388]],
  [[416,342],[441,340],[467,342],[478,379],[487,407],[504,426],[554,430],[560,497],[431,505],[427,485],[425,445],[421,413],[408,381]]
 ]){ctx.save();wallClip(ctx,poly);ctx.drawImage(img,-700,0);ctx.restore();}
 // Fill the narrow band above the second pose’s clear space using nearby
 // negative space. This takes the resting elbow silhouette out of the layer.
 for (const [poly,src,x,width] of [
  [[[200,323],[217,321],[231,323],[244,321],[252,316],[259,309],[268,313],[271,356],[204,356]],150,200,73],
  [[[418,319],[426,321],[436,319],[444,314],[452,308],[463,310],[472,356],[418,357],[414,345]],563,414,60]
 ]){ctx.save();wallClip(ctx,poly);ctx.drawImage(img,src,305,4,55,x,305,width,55);ctx.restore();}
 curlBases.set(img,c);return c;
}
function curlRigPose(a,phase){
 const t=(1-Math.cos(phase*Math.PI*2))/2;
 const [lo,hi]=a.grips;
 const grip=[curlMix(lo[0],hi[0],t)+a.arc*Math.sin(t*Math.PI),curlMix(lo[1],hi[1],t)];
 const dx=grip[0]-a.e[0],dy=grip[1]-a.e[1],d=Math.hypot(dx,dy);
 // The forearm's axis continues into the palm, never past the weight.
 const palmDepth=21;
 const wrist=[grip[0]-dx*palmDepth/d,grip[1]-dy*palmDepth/d];
 return {t,grip,wrist,angle:Math.atan2(dy,dx)};
}
function curlFabric(ctx,img,a,p){
 const d=Math.hypot(p.wrist[0]-a.e[0],p.wrist[1]-a.e[1]);
 const r=a.width,w=a.wrist;
 ctx.save();ctx.translate(...a.e);ctx.rotate(p.angle);
 // Rounded elbow cap, one clean contour and a tapered wrist. The contour
 // is generated independently from the source crop so no cutoff fragments rotate.
 ctx.beginPath();ctx.moveTo(-8,-r+8);
 ctx.bezierCurveTo(7,-r-5,24,-r-2,d*.48,-r+1);
 ctx.bezierCurveTo(d*.68,-r+3,d*.87,-w,d+8,-w);
 ctx.quadraticCurveTo(d+13,-w+2,d+12,0);
 ctx.quadraticCurveTo(d+11,w,d+6,w);
 ctx.bezierCurveTo(d*.81,w,d*.62,r-3,d*.43,r);
 ctx.bezierCurveTo(20,r+2,-1,r+2,-9,r-7);
 ctx.bezierCurveTo(-20,r-13,-19,-r+10,-8,-r+8);ctx.closePath();
 const g=ctx.createLinearGradient(0,-r,0,r);
 g.addColorStop(0,'#2b4258');g.addColorStop(.33,'#5c778f');g.addColorStop(.65,'#435b74');g.addColorStop(1,'#233b51');
 ctx.fillStyle=g;ctx.fill();ctx.clip();
 // Map only interior muscle fibres, not the old wrist or silhouette.
 const [from,to]=a.source,l=Math.hypot(to[0]-from[0],to[1]-from[1]);
 for(const [radius,alpha] of [[.81,.22],[.75,.32],[.66,.54]]){
  ctx.save();ctx.globalAlpha=alpha;
  ctx.beginPath();ctx.ellipse(d*.49,0,Math.max(10,d*.54),r*radius,0,0,2*Math.PI);ctx.clip();
  ctx.scale(d/l,.92);ctx.rotate(-wallAxis(from,to));ctx.translate(-from[0],-from[1]);ctx.drawImage(img,0,0);ctx.restore();
 }
 ctx.restore();
}
function curlGrip(ctx,img,a,p){
 const raised=curlSmooth((p.t-.35)/.35);
 for(const [j,opacity] of [[0,1],[1,raised]]){
  if(opacity<=0||(j===0&&raised>=.999))continue;
  ctx.save();ctx.globalAlpha=opacity;ctx.translate(...p.grip);
  ctx.rotate(.095*Math.sin((p.t-.45)*Math.PI));
  ctx.translate(-a.grips[j][0],-a.grips[j][1]);wallClip(ctx,j?a.high:a.low);ctx.drawImage(img,j?-700:0,0);ctx.restore();
 }
}
function curlRigDraw(s){
 const c=s.canvas,ctx=s.ctx,img=s.image;
 ctx.setTransform(c.width/700,0,0,c.height/933,0,0);
 ctx.drawImage(curlRigBase(img),0,0);
 for(const a of [...curlArms].reverse()){
  const p=curlRigPose(a,s.phase);
  curlFabric(ctx,img,a,p);curlGrip(ctx,img,a,p);
 }
}
