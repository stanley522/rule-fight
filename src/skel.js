/* ---------- skeleton rig ----------
   Local space: hip at (0,-34), facing +x, y down. Angles are world angles in degrees
   (0 = forward, -90 = up, 90 = down). Each bone hangs from its parent's end, or from
   a point `at` (0..1) along the parent. Poses list world angles per bone; the back arm
   is solved with two-bone IK onto the sword grip, so both hands hold the sword.
   Art can replace the drawn parts later: each bone has a slot name and draw order. */
const RIG={
  bones:[
    {n:'hip',   p:null,   len:0},
    {n:'torso', p:'hip',  len:28},
    {n:'head',  p:'torso',len:16},
    {n:'armF1', p:'torso',len:16,at:.9},
    {n:'armF2', p:'armF1',len:15},
    {n:'sword', p:'armF2',len:52},
    {n:'armB1', p:'torso',len:16,at:.9,ik:1},
    {n:'armB2', p:'armB1',len:15,ik:1},
    {n:'legF1', p:'hip',  len:18},
    {n:'legF2', p:'legF1',len:18},
    {n:'legB1', p:'hip',  len:18},
    {n:'legB2', p:'legB1',len:18}
  ],
  order:['legB1','legB2','armB1','armB2','torso','legF1','legF2','head','sword','armF1','armF2'],
  hip:[0,-34],grip:-9,hurt:12
};
const P=(torso,head,a1,a2,sw,f1,f2,b1,b2,hip=0)=>({torso,head,armF1:a1,armF2:a2,sword:sw,legF1:f1,legF2:f2,legB1:b1,legB2:b2,hipY:hip});
const POSE={
  idle:      P(-86,-86, 52,-8,-32,  70,94, 116,98),
  thrustWind:P(-94,-90, 96,40,-6,   76,94, 108,98, 1),
  thrustHit:P(-66.6,-72, 2, 0, 0,  58,84, 128,110,-2),
  slashWind: P(-98,-92,-72,-128,-160,80,92, 104,96),
  slashHit:  P(-80,-80, 26,20,29.7, 64,86, 122,104,-2),
  lungeWind: P(-88,-86, 40,-4,-14,  60,96, 116,100, 4),
  lungeHit:  P(-70,-74, 39.3,0,0, 34,74, 142,170, 8),
  guard:     P(-88,-86, 62,-28,-92, 80,92, 104,96, 1),
  parry:     P(-86,-86, 40,-46,-62, 80,92, 104,96),
  stun:      P(-110,-120,80,60,40, 90,96, 100,90),
  air:       P(-120,-130,-30,-60,-40,50,20, 130,160),
  down:      P(-90,-90, 120,100,80, 90,90, 92,92),
  sit:       P(-128,-118, 60,20,10,  6,40, 24,70, 21),
  dashf:     P(-74,-80, 40,-6,-18,  50,90, 132,110,2),
  dashb:     P(-100,-96,60,0,-40,  100,96, 70,96,-2),
  sweepWind: P(-96,-92, 70,40,-150, 70,94, 116,98, 2),
  sweepHit:  P(-60,-70, 40,40,44,   50,90, 130,104, 6),
  idleHigh:  P(-88,-88, 10,-40,-60, 70,94, 116,98),
  idleLow:   P(-84,-84, 64,30,24,   70,94, 116,98, 2),
  guardHigh: P(-88,-86,-20,-60,-2,  70,94, 116,98, 1),
  guardLow:  P(-82,-84, 70,20,62,   70,94, 116,98, 3)
};
const BI=Object.fromEntries(RIG.bones.map((b,i)=>[b.n,i]));
const rad=d=>d*Math.PI/180;
function lerpPose(a,b,t){const o={};for(const k in a)o[k]=a[k]+(b[k]-a[k])*t;return o}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t),easeOut=t=>t<0?0:t>1?1:1-(1-t)*(1-t);
/* forward kinematics: returns world points per bone {x0,y0,x1,y1,a,len} */
function fk(pose){
  const out={},[hx,hy]=RIG.hip;
  for(const b of RIG.bones){
    if(b.ik)continue;
    let x0,y0;
    if(!b.p){x0=hx;y0=hy+(pose.hipY||0)}
    else{const q=out[b.p],t=b.at??1;x0=q.x0+(q.x1-q.x0)*t;y0=q.y0+(q.y1-q.y0)*t}
    const a=b.n==='hip'?0:rad(pose[b.n]);
    out[b.n]={x0,y0,a,len:b.len,x1:x0+Math.cos(a)*b.len,y1:y0+Math.sin(a)*b.len};
  }
  /* back arm: two-bone IK to a point on the grip behind the front hand */
  const s=out.sword,sh=out.armF1,tx=s.x0+Math.cos(s.a)*RIG.grip,ty=s.y0+Math.sin(s.a)*RIG.grip;
  const L1=16,L2=15,dx=tx-sh.x0,dy=ty-sh.y0,d=Math.min(L1+L2-.01,Math.hypot(dx,dy)),base=Math.atan2(dy,dx);
  const c=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
  const a1=base+c,ex=sh.x0+Math.cos(a1)*L1,ey=sh.y0+Math.sin(a1)*L1,a2=Math.atan2(ty-ey,tx-ex);
  out.armB1={x0:sh.x0,y0:sh.y0,a:a1,len:L1,x1:ex,y1:ey};
  out.armB2={x0:ex,y0:ey,a:a2,len:L2,x1:ex+Math.cos(a2)*L2,y1:ey+Math.sin(a2)*L2};
  return out;
}
const tipOf=pose=>{const s=fk(pose).sword;return{x:s.x1,y:s.y1}};
/* strike pose per attack; its sword tip decides the hit */
const STRIKE={thrust:'thrustHit',slash:'slashHit',lunge:'lungeHit',sweep:'sweepHit'};
const WIND={thrust:'thrustWind',slash:'slashWind',lunge:'lungeWind',sweep:'sweepWind'};
const REACH={};for(const k in STRIKE)REACH[k]=tipOf(POSE[STRIKE[k]]).x+RIG.hurt;
/* the pose a fighter shows right now, from its action and timers */
function poseOf(f){
  const A=ACT[f.act]||{},IDLE=f.st==='high'?POSE.idleHigh:f.st==='low'?POSE.idleLow:POSE.idle;
  if(f.act==='down')return POSE.down;
  if(f.act==='air')return POSE.air;
  if(f.act==='getup')return lerpPose(POSE.idle,POSE.down,ease(f.ft/((FALLS[f.fall]||FALLS.stand).getup||.4)));
  if(f.act==='stun')return lerpPose(IDLE,f.downS?POSE.sit:POSE.stun,Math.min(ease(((f.stun0||.6)-f.stun)/.1),ease(f.stun/.15)));
  if(STRIKE[f.act]){
    const W=POSE[WIND[f.act]],H=POSE[STRIKE[f.act]];
    if(f.phase==='wind')return lerpPose(IDLE,W,easeOut(f.el/A.wind));
    const r=f.el-A.wind;
    if(r<.06)return lerpPose(W,H,easeOut(r/.06));
    if(r<.16)return H;
    return lerpPose(H,IDLE,ease((r-.16)/Math.max(.1,A.rec)));
  }
  if(f.act==='feint'){if(f.phase==='wind')return lerpPose(IDLE,POSE.thrustWind,easeOut(f.el/ACT.thrust.wind)); /* same windup as a real thrust */return lerpPose(POSE.thrustWind,IDLE,ease((f.el-A.wind)/A.rec))}
  if(f.act==='halfin')return lerpPose(IDLE,POSE.dashf,.6);
  if(f.act==='slidein'||f.act==='dash'||f.act==='stutter'){const m=A.mt||.2,k=f.act==='stutter'?Math.sin(Math.PI*Math.min(1,f.el/(m*2))):Math.min(easeOut(f.el/.06),ease((A.lock-f.el)/.12));return lerpPose(IDLE,POSE.dashf,(f.act==='dash'?1:.7)*k)}
  if(f.act==='slideout')return lerpPose(IDLE,POSE.dashb,.7*Math.min(easeOut(f.el/.06),ease((A.lock-f.el)/.1)));
  if(f.act==='halfout')return lerpPose(IDLE,POSE.dashb,.6);
  /* guard and parry ease in and out, so the sword glides instead of snapping */
  if(f.act==='guard'){const G=f.st==='high'?POSE.guardHigh:f.st==='low'?POSE.guardLow:POSE.guard;return lerpPose(IDLE,G,Math.min(easeOut(f.el/.1),ease(f.t/.12)))}
  if(f.act==='parry'){const p=lerpPose(IDLE,POSE.parry,Math.min(easeOut(f.el/.08),ease(f.t/.12)));p.sword-=26*Math.sin(Math.PI*Math.min(1,f.el/.35));return p}
  if(f.act==='dashf')return POSE.dashf;
  if(f.act==='dashb')return POSE.dashb;
  return IDLE;
}
/* walking: swing legs from the idle pose by movement speed */
function walkPose(p,f,time){
  const sp=Math.abs(f.mv||0);if(sp<8)return p;
  const ph=time*(6+sp/9),amp=Math.min(24,sp/4.5),s=Math.sin(ph);
  return {...p,legF1:p.legF1+s*amp,legF2:p.legF2+Math.max(0,s)*amp*.8,legB1:p.legB1-s*amp,legB2:p.legB2+Math.max(0,-s)*amp*.8,hipY:(p.hipY||0)+Math.abs(Math.cos(ph))*1.5};
}
