/* ---------- rendering ---------- */
const cv=$('cv'),ctx=cv.getContext('2d'),VW=640,VH=320,GY=262;
const stars=Array.from({length:46},(_,i)=>[(i*97)%640,(i*53)%130+6,(i%3)+1]);
const petals=Array.from({length:18},(_,i)=>({x:(i*71)%640,y:(i*37)%240,s:.6+(i%4)*.25,p:i}));
let shake=0;
/* the canvas fills whatever space the screen leaves; the scene keeps its shape, sits on the bottom, and extra room becomes sky */
function fit(){const d=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
  const s=Math.min(cv.width/VW,cv.height/VH),ox=(cv.width-VW*s)/2,oy=cv.height-VH*s;
  ctx.setTransform(1,0,0,1,0,0);const g=ctx.createLinearGradient(0,0,0,Math.max(1,oy+60*s));g.addColorStop(0,'#070a1c');g.addColorStop(1,'#0e1433');ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(s,0,0,s,ox,oy)}
function line(x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function bg(time){
  let g=ctx.createLinearGradient(0,0,0,GY);g.addColorStop(0,'#0e1433');g.addColorStop(.6,'#2a2456');g.addColorStop(1,'#5a3a62');
  ctx.fillStyle=g;ctx.fillRect(0,0,VW,GY);
  ctx.fillStyle='#fff';for(const[x,y,s]of stars){ctx.globalAlpha=.25+.3*Math.sin(time*2+x);ctx.fillRect(x,y,s*.8,s*.8)}ctx.globalAlpha=1;
  ctx.fillStyle='#fbefc8';ctx.beginPath();ctx.arc(530,62,26,0,7);ctx.fill();ctx.globalAlpha=.12;ctx.beginPath();ctx.arc(530,62,52,0,7);ctx.fill();ctx.globalAlpha=1;
  /* distant temple roofs */
  ctx.fillStyle='#231d44';
  ctx.beginPath();ctx.moveTo(0,190);ctx.lineTo(60,170);ctx.lineTo(130,185);ctx.lineTo(200,150);ctx.lineTo(280,178);ctx.lineTo(360,160);ctx.lineTo(450,182);ctx.lineTo(540,158);ctx.lineTo(640,176);ctx.lineTo(640,230);ctx.lineTo(0,230);ctx.fill();
  ctx.fillStyle='#1a1536';
  for(const[x,w,h]of[[90,110,58],[430,130,70]]){
    ctx.beginPath();ctx.moveTo(x-12,GY-h);ctx.quadraticCurveTo(x+w/2,GY-h-26,x+w+12,GY-h);ctx.lineTo(x+w-6,GY-h+10);ctx.lineTo(x+6,GY-h+10);ctx.fill();
    ctx.fillRect(x+10,GY-h+10,w-20,h-10);
    ctx.fillStyle='rgba(255,201,120,.35)';for(let i=0;i<3;i++)ctx.fillRect(x+22+i*(w-44)/2-6,GY-h+24,12,16);ctx.fillStyle='#1a1536';
  }
  /* wooden dojo floor with perspective boards */
  g=ctx.createLinearGradient(0,GY,0,VH);g.addColorStop(0,'#a0743f');g.addColorStop(1,'#6b4a26');
  ctx.fillStyle=g;ctx.fillRect(0,GY,VW,VH-GY);
  ctx.strokeStyle='rgba(60,35,15,.45)';ctx.lineWidth=1;
  for(let i=-8;i<=16;i++){const x=320+(i-4)*48;line(320+(x-320)*.55,GY,x+(x-320)*.4,VH)}
  for(const y of[GY+18,GY+40])line(0,y,VW,y);
  ctx.fillStyle='#c79a5c';ctx.fillRect(0,GY,VW,4);
  ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(0,GY+4,VW,8);
  /* lanterns at the ring edges */
  for(const x of[16,624]){
    ctx.fillStyle='#2d1f14';ctx.fillRect(x-3,GY-110,6,112);
    const fl=.85+.15*Math.sin(time*7+x);
    ctx.globalAlpha=.2*fl;ctx.fillStyle='#ffb347';ctx.beginPath();ctx.arc(x,GY-118,34,0,7);ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle='#d9432f';rr(x-11,GY-134,22,30,8);
    ctx.fillStyle='#2d1f14';ctx.fillRect(x-9,GY-136,18,4);ctx.fillRect(x-9,GY-106,18,4);
    ctx.fillStyle=`rgba(255,220,140,${.5*fl})`;rr(x-6,GY-128,12,18,5);
  }
  /* drifting petals */
  ctx.fillStyle='#ffc6d6';
  for(const p of petals){const x=(p.x+time*14*p.s)%660-10,y=(p.y+time*18*p.s)%GY;ctx.globalAlpha=.7;ctx.save();ctx.translate(x,y);ctx.rotate(time*p.s+p.p);ctx.beginPath();ctx.ellipse(0,0,3*p.s+1,1.6,0,0,7);ctx.fill();ctx.restore()}
  ctx.globalAlpha=1;
}
/* skins: one drawing per bone, in bone space (u along the bone, v across). Swap these for art later. */
function boneSpace(b,fn){ctx.save();ctx.translate(b.x0,b.y0);ctx.rotate(b.a);fn(b.len);ctx.restore()}
function limb(b,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';line(b.x0,b.y0,b.x1,b.y1)}
const SKIN={
  legB1:(b,k)=>limb(b,13,'#141930'),
  legB2:(b,k)=>{limb(b,11,'#141930');ctx.fillStyle='#0b0d18';rr(b.x1-6,b.y1-3,16,4,2)},
  legF1:(b,k)=>limb(b,13,'#1e2440'),
  legF2:(b,k)=>{limb(b,11,'#1e2440');ctx.fillStyle='#0d0f1c';rr(b.x1-6,b.y1-3,17,4,2)},
  armB1:(b,k)=>limb(b,7,'#cfc9be'),
  armB2:(b,k)=>{limb(b,6,'#cfc9be');ctx.strokeStyle=k.dark;ctx.lineWidth=7;line(b.x0+(b.x1-b.x0)*.45,b.y0+(b.y1-b.y0)*.45,b.x1,b.y1)},
  armF1:(b,k)=>limb(b,8,'#ece7dd'),
  armF2:(b,k)=>{limb(b,7,'#ece7dd');ctx.strokeStyle=k.col;ctx.lineWidth=8;line(b.x0+(b.x1-b.x0)*.4,b.y0+(b.y1-b.y0)*.4,b.x1,b.y1);ctx.fillStyle=k.col;ctx.beginPath();ctx.arc(b.x1,b.y1,4.5,0,7);ctx.fill()},
  torso:(b,k)=>boneSpace(b,L=>{
    ctx.fillStyle='#e9e4da';rr(-4,-12,L+6,24,8);          /* gi */
    ctx.fillStyle=k.dark;rr(7,-11,L-7,22,7);             /* do chest armour */
    ctx.fillStyle=k.col;rr(L-12,-9,8,18,3);
    ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillRect(10,-8,L-14,2);
    ctx.fillStyle=k.dark;for(let i=-1;i<=1;i++)rr(-12,i*7-3,10,6,2);   /* tare */
  }),
  head:(b,k)=>{const cx=b.x0+Math.cos(b.a)*10,cy=b.y0+Math.sin(b.a)*10;ctx.save();ctx.translate(cx,cy);ctx.rotate(b.a+Math.PI/2);
    ctx.fillStyle='#1b2036';ctx.beginPath();ctx.arc(0,0,12,0,7);ctx.fill();
    ctx.fillStyle='#d9dde8';rr(2,-8,9,16,3);ctx.strokeStyle='#1b2036';ctx.lineWidth=1.2;for(let y=-5;y<=5;y+=3.4)line(2,y,11,y);
    ctx.fillStyle=k.col;ctx.fillRect(-12,6,10,3);
    ctx.strokeStyle=k.col;ctx.lineWidth=2.5;const w=Math.sin(k.time*9)*3;line(-11,-4,-24,-1+w);line(-11,-4,-22,4+w);ctx.restore()},
  sword:(b,k)=>boneSpace(b,L=>{
    ctx.strokeStyle='#2b2118';ctx.lineWidth=5;line(-13,0,0,0);
    ctx.fillStyle='#c9a24a';ctx.beginPath();ctx.ellipse(1,0,2.5,6,0,0,7);ctx.fill();
    ctx.strokeStyle='#f4f7fc';ctx.lineWidth=3.2;line(3,0,L,0);
    ctx.strokeStyle='rgba(150,170,205,.9)';ctx.lineWidth=1;line(5,1.2,L-2,1.2);
    if(k.wind){ctx.fillStyle=k.col;ctx.globalAlpha=.5+.5*Math.sin(k.time*30);ctx.beginPath();ctx.arc(L,0,4,0,7);ctx.fill();ctx.globalAlpha=1}
  })
};
function drawF(f,time,F){
  const col=COL[f.id],dark=f.id==='A'?'#8e2a22':'#1d5c8f',A=ACT[f.act]||{},dead=F.over&&f.hp<=0&&!(f.dying>0),px=f.x+20;
  const fl=FALLS[f.fall]||FALLS.stand,lying=f.act==='down'||(dead&&f.act!=='air');
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(px,GY+3,lying?30:18*Math.max(.5,1+f.y/200),5,0,0,7);ctx.fill();
  const rc=REACH[f.act]??A.reach??(A.fake?REACH.thrust:0); /* a feint shows the same reach bar as a thrust */
  if(f.phase==='wind'&&rc){ctx.fillStyle=col;ctx.globalAlpha=.25+.15*Math.sin(time*30);ctx.fillRect(f.dir>0?px:px-rc,GY+6,rc,4);ctx.globalAlpha=1}
  if(f.flash>0){ctx.globalAlpha=f.flash*.7;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(px,GY-50+f.y,30+20*(1-f.flash),56,0,0,7);ctx.fill();ctx.globalAlpha=1}
  if(!lying&&!F.kill&&f.act!=='getup'&&f.act!=='air'){ctx.fillStyle=col;ctx.font='900 15px "Noto Sans TC",sans-serif';ctx.textAlign='center';ctx.fillText(NAME[f.id]+'・'+({high:'上',mid:'中',low:'下'}[f.st]||''),px,GY-116+f.y)}
  ctx.save();ctx.translate(px,GY+f.y);ctx.scale(f.dir,1);
  const sg=(f.dir>0?f.x:W-f.x)<110?1:-1;
  if(lying){ctx.rotate(1.4*sg);ctx.translate(8*sg,-6)}
  else if(f.act==='air')ctx.rotate(.7*sg);
  else if(f.act==='getup')ctx.rotate(1.4*sg*Math.max(0,f.ft/fl.getup));
  let pose=poseOf(lying&&dead?{...f,act:'down'}:f);
  if(!F.over||!lying)pose=walkPose(pose,f,time);
  if(pose===POSE.idle)pose={...pose,hipY:Math.sin(time*3+(f.id==='A'?0:1))*.8};
  const B=fk(pose),k={col,dark,time,wind:f.phase==='wind'};
  /* sword arc: sampled along the swing from windup to strike pose, so the cut reads as a curve */
  if(STRIKE[f.act]&&f.phase==='rec'){
    const r=f.el-A.wind,prog=Math.min(1,r/.06),fade=f.zan&&F.over?1:Math.max(0,1-Math.max(0,r-.1)/.2);
    if(fade>0&&prog>0){const Wp=POSE[WIND[f.act]],Hp=POSE[STRIKE[f.act]],pts=[];
      for(let j=0;j<=10;j++){const q=fk(lerpPose(Wp,Hp,easeOut(prog*j/10))).sword;pts.push([q.x1,q.y1])}
      for(let j=1;j<pts.length;j++){const u=j/10;ctx.strokeStyle=f.zan?`rgba(255,226,150,${.9*fade*u})`:`rgba(255,255,255,${.6*fade*u})`;ctx.lineWidth=(f.zan?3:2)+u*(f.zan?9:6);ctx.lineCap='round';line(pts[j-1][0],pts[j-1][1],pts[j][0],pts[j][1])}}
  }
  for(const n of RIG.order)SKIN[n](B[n],k);
  if(f.act==='stun'||f.act==='down'){const h=B.head;ctx.fillStyle='#ffc94d';for(let i=0;i<3;i++){const a=time*6+i*2.1;ctx.beginPath();ctx.arc(h.x1+Math.cos(a)*15,h.y1-12+Math.sin(a)*4,2.6,0,7);ctx.fill()}}
  ctx.restore();
}
/* killing blow: white flash, slash streak across the screen, zoom toward the hit, dark vignette, big 一本 */
function killFx(F,rdt){
  const k=F.kill;if(!k||k.pend)return null;k.t+=rdt;
  const z=k.t<.18?1+.4*easeOut(k.t/.18):k.t<1.3?1.4-.08*(k.t-.18):Math.max(1,1.31-(k.t-1.3)*1.2);
  return {k,z,cx:k.x+20,cy:GY-60};
}
function killOverlay(K){
  const {k}=K,t=k.t;
  if(t<1.6){ctx.fillStyle=`rgba(0,0,0,${.45*Math.min(1,t/.15)*Math.max(0,Math.min(1,(1.6-t)/.3))})`;ctx.fillRect(-VW,-VH*3,VW*3,VH*4);
    const g=ctx.createRadialGradient(VW/2,VH/2,80,VW/2,VH/2,380);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${.6*Math.max(0,Math.min(1,(1.6-t)/.3))})`);ctx.fillStyle=g;ctx.fillRect(-VW,-VH*3,VW*3,VH*4)}
  if(t<.7){const a=Math.max(0,1-t/.7),w=34*a+2,dy=k.line==='high'?-1:k.line==='low'?.25:-.45;ctx.save();ctx.translate(K.cx,K.cy);ctx.rotate(Math.atan(dy));
    const L=VW*1.2*Math.min(1,t/.08);ctx.fillStyle=`rgba(255,255,255,${a})`;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(0,-w/2);ctx.lineTo(L,0);ctx.lineTo(0,w/2);ctx.fill();
    ctx.fillStyle=`rgba(255,201,77,${a*.8})`;ctx.fillRect(-L,-1.5,2*L,3);ctx.restore()}
  if(t<.2){ctx.fillStyle=`rgba(255,255,255,${.85*(1-t/.2)})`;ctx.fillRect(-VW,-VH*3,VW*3,VH*4)}
  if(t>.15&&t<2.2){const s=t<.35?2.2-1.2*easeOut((t-.15)/.2):1,a=Math.min(1,(t-.15)/.1)*Math.max(0,Math.min(1,(2.2-t)/.4));
    ctx.save();ctx.translate(VW/2,VH*.36);ctx.scale(s,s);ctx.globalAlpha=a;ctx.font='900 64px "Noto Sans TC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=10;ctx.strokeStyle='#1a0f08';ctx.strokeText('一本',0,0);ctx.fillStyle=COL[k.by];ctx.fillText('一本',0,0);
    ctx.lineWidth=2;ctx.strokeStyle='#ffc94d';ctx.strokeText('一本',0,0);ctx.restore();ctx.globalAlpha=1}
}
function draw(F,time){
  fit();
  const rdt=Math.min(.1,Math.max(0,time-(draw.lt??time)));draw.lt=time;
  const K=killFx(F,rdt);
  for(const x of F.fx)if(!x.seen){x.seen=1;sfx(x);if(x.k)shake=14;else if(!x.w&&!x.g)shake=Math.max(shake,x.v>=12?10:4)}
  for(const f of F.f)if(f.flash>0)f.flash=Math.max(0,f.flash-.09);
  ctx.save();
  if(K&&K.z>1.001){ctx.translate(K.cx,K.cy);ctx.scale(K.z,K.z);ctx.translate(-K.cx,-K.cy)}
  if(shake>.2){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.86}else shake=0;
  bg(time);
  const[a,b]=F.f,y=GY+30,l=Math.min(a.x,b.x)+20,r=Math.max(a.x,b.x)+20;
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1.5;ctx.setLineDash([4,4]);line(l,y,r,y);ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='700 13px "Noto Sans TC",sans-serif';ctx.textAlign='center';ctx.fillText(`距離 ${Math.round(r-l)}`,(l+r)/2,y+16);
  for(const f of F.f)drawF(f,time,F);
  for(const x of F.fx){
    const k=Math.max(0,x.life),cx=x.x+20,cy=GY-58;
    if(!x.w&&!x.g&&k>.4){ctx.strokeStyle=`rgba(255,240,200,${k})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,(1-k)*(x.v>=12?90:55)+6,0,7);ctx.stroke()}
    if(!x.w&&!x.g&&k>.55){ctx.strokeStyle='#fff6c8';ctx.lineWidth=2.5;const rr2=(1-k)*60+8;for(let i=0;i<8;i++){const an=i*.785+x.v;line(cx+Math.cos(an)*rr2*.4,cy+Math.sin(an)*rr2*.4,cx+Math.cos(an)*rr2,cy+Math.sin(an)*rr2)}}
    if(x.k)continue;
    ctx.globalAlpha=k;ctx.fillStyle=x.w?'#ffc94d':x.g?'#9fd3ff':'#fff';ctx.font=`900 ${x.k?34:x.w?18:20}px "Noto Sans TC",sans-serif`;ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.6)';ctx.lineWidth=4;const t=x.w||x.p?x.v:(x.g?'擋 ':'-')+x.v,ty=GY-128-(1-k)*30;ctx.strokeText(t,cx,ty);ctx.fillText(t,cx,ty);
  }
  ctx.globalAlpha=1;ctx.restore();
  if(K)killOverlay(K);
}

