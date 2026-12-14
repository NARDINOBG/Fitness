/* One diagonal repetition, rigged from the existing anatomical illustration.
 * The near hand and knee and the trunk remain fixed. The far shoulder/elbow
 * and hip/knee rotate; shared joint caps prevent disconnected silhouettes. */
const birdFigureAsset='assets/workout-anatomy-v2/bird-dog.webp';
const birdRest=new WeakMap();
const birdShoulder=[785,302],birdElbow=[913,311],birdWrist=[1013,302];
const birdHip=[420,383],birdKnee=[258,443],birdAnkle=[58,537];
const birdPolys={
 body:[[385,412],[384,389],[396,365],[422,341],[452,326],[488,327],[539,330],[576,318],[597,276],[616,258],[645,247],[672,242],[711,240],[737,224],[752,212],[755,189],[766,171],[788,158],[807,155],[829,161],[842,174],[850,194],[852,215],[847,237],[837,260],[822,281],[826,298],[808,319],[796,343],[787,371],[783,406],[786,435],[790,469],[789,492],[785,530],[780,564],[781,591],[795,597],[822,597],[846,603],[871,609],[873,615],[867,621],[812,623],[773,625],[763,618],[756,594],[753,565],[746,528],[738,491],[735,459],[739,427],[732,394],[732,368],[713,383],[678,399],[636,408],[585,413],[534,422],[514,425],[508,440],[512,467],[512,503],[508,538],[503,571],[501,595],[491,611],[474,620],[425,623],[385,623],[340,619],[306,614],[272,612],[212,621],[203,617],[204,611],[213,601],[237,590],[253,580],[271,557],[283,551],[297,555],[309,565],[334,567],[364,558],[389,552],[416,549],[438,552],[456,563],[451,545],[429,508],[410,479],[402,452],[406,426]],
 upperArm:[[780,293],[800,286],[827,284],[856,289],[882,293],[908,292],[928,296],[935,313],[925,329],[897,332],[873,334],[844,338],[822,336],[795,333],[778,321]],
 foreArm:[[895,300],[906,292],[927,285],[945,283],[961,285],[978,290],[1000,290],[1016,291],[1021,301],[1015,311],[991,316],[968,319],[941,326],[919,330],[905,327]],
 hand:[[1001,292],[1016,289],[1029,288],[1045,289],[1053,291],[1072,291],[1078,294],[1084,296],[1084,300],[1081,303],[1075,305],[1063,305],[1049,310],[1035,311],[1020,312],[1006,310]],
 thigh:[[420,351],[429,362],[431,385],[420,409],[399,429],[376,444],[347,451],[320,457],[285,464],[255,465],[235,458],[222,448],[230,431],[253,421],[274,407],[304,393],[336,381],[366,370],[399,359]],
 shin:[[270,413],[283,420],[284,435],[274,447],[253,459],[224,472],[200,481],[165,491],[130,505],[107,517],[88,527],[72,544],[56,554],[43,549],[34,539],[36,526],[49,517],[67,510],[88,496],[107,481],[129,466],[155,443],[184,426],[209,419],[237,416]],
 foot:[[39,518],[57,515],[74,521],[77,537],[69,549],[66,566],[65,584],[67,601],[79,610],[89,613],[92,619],[88,625],[78,629],[67,628],[57,622],[47,609],[43,596],[43,576],[38,558],[30,544],[28,532],[32,523]]
};
function birdSetup(){
 const c=document.createElement('canvas');c.width=1100;c.height=825;
 const x=c.getContext('2d');
 let g=x.createLinearGradient(0,0,0,825);
 g.addColorStop(0,'#08272e');g.addColorStop(.66,'#103c43');g.addColorStop(.79,'#18505b');g.addColorStop(1,'#0c353e');
 x.fillStyle=g;x.fillRect(0,0,1100,825);
 g=x.createLinearGradient(0,585,0,670);g.addColorStop(0,'#244951');g.addColorStop(1,'#113239');
 x.beginPath();x.moveTo(66,585);x.lineTo(984,585);x.quadraticCurveTo(998,584,1010,596);x.lineTo(1069,647);x.quadraticCurveTo(1083,667,1063,668);x.lineTo(25,668);x.quadraticCurveTo(2,668,14,649);x.lineTo(53,592);x.quadraticCurveTo(56,587,66,585);x.closePath();x.fillStyle=g;x.fill();x.strokeStyle='#30585f';x.lineWidth=2;x.stroke();
 return c;
}
function birdFx(ctx,img,poly,center,target,angle,sx=1){
 ctx.save();ctx.translate(...target);ctx.rotate(angle);ctx.scale(sx,1);ctx.translate(-center[0],-center[1]);wallClip(ctx,poly);ctx.drawImage(img,0,0,1100,825);ctx.restore();
}
const birdArc=(v,l,a)=>[v[0]+l*Math.cos(a),v[1]+l*Math.sin(a)];
const birdMix=(a,b,t)=>a+(b-a)*t;
function birdLimb(phase){
 // Smooth lift, brief hold and controlled return, with no jump at the seam.
 const ease=t=>t*t*t*(t*(6*t-15)+10);
 const t=phase<.10||phase>.94?0:phase<.44?ease((phase-.10)/.34):phase<.59?1:1-ease((phase-.59)/.35);
 const aa=birdMix(1.43,-.025,t),fa=birdMix(1.49,.015,t)+.15*Math.sin(Math.PI*t);
 const armL=birdMix(148,128,t),foreL=birdMix(137,100,t);
 const e=birdArc(birdShoulder,armL,aa), w=birdArc(e,foreL,fa);
 const ta=birdMix(1.41,Math.PI+.015,t),sa=birdMix(Math.PI+.06,Math.PI+.015,t);
 const l1=birdMix(197,168,t),l2=birdMix(173,174,t);
 const k=birdArc(birdHip,l1,ta), a=birdArc(k,l2,sa);
 return {e,w,k,a,aa,fa,ta,sa,armL,foreL,l1,l2,t};
}
function birdRigDraw(s){
 const c=s.canvas,ctx=s.ctx,i=s.image,p=birdLimb(s.phase);
 ctx.setTransform(c.width/1100,0,0,c.height/825,0,0);
 let bg=birdRest.get(i);if(!bg){bg=birdSetup();birdRest.set(i,bg);}
 ctx.drawImage(bg,0,0);
 function bone(poly,from,end,target,angle,length){
  const sourceAngle=wallAxis(from,end),scale=length/Math.hypot(end[0]-from[0],end[1]-from[1]);
  ctx.save();ctx.translate(...target);ctx.rotate(angle);ctx.scale(scale,1);ctx.rotate(-sourceAngle);ctx.translate(-from[0],-from[1]);
  wallClip(ctx,poly);ctx.drawImage(i,0,0,1100,825);ctx.restore();
 }
 function joints(center,r){
  const g=ctx.createRadialGradient(center[0]-r*.2,center[1]-r*.29,0,center[0],center[1],r);
  g.addColorStop(0,'#526b85');g.addColorStop(.74,'#344b62');g.addColorStop(1,'#253c52');
  ctx.beginPath();ctx.arc(...center,r,0,2*Math.PI);ctx.fillStyle=g;ctx.fill();
 }
 joints(p.k,20);bone(birdPolys.shin,birdKnee,birdAnkle,p.k,p.sa,p.l2);
 bone(birdPolys.thigh,birdHip,birdKnee,birdHip,p.ta,p.l1);
 birdFx(ctx,i,birdPolys.foot,birdAnkle,p.a,birdMix(1.44,1.03,p.t));
 joints(p.e,13);bone(birdPolys.foreArm,birdElbow,birdWrist,p.e,p.fa,p.foreL);
 bone(birdPolys.upperArm,birdShoulder,birdElbow,birdShoulder,p.aa,p.armL);
 birdFx(ctx,i,birdPolys.hand,birdWrist,p.w,birdMix(.36,-.025,p.t));
 birdFx(ctx,i,birdPolys.body,[0,0],[0,0],0);
 c.dataset.reach=p.t.toFixed(3);
}
