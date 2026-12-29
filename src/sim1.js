/*SIM-START*/
/* one-hit version: a clean hit ends the round. Same sword and moves for both sides. */
const W=600,MINSEP=34,DT=1/30,CONTACT=.07,MATCH_T=20,TMAX=20,MOVE_T=.4;
const ACT={
  idle:{n:'待機',d:'持劍站定'},
  fwd:{n:'前進',d:'走向對手，速度 110'},
  creep:{n:'碎步',d:'小碎步往前挪，速度 60'},
  back:{n:'後退',d:'往後退，速度 85'},
  halfin:{n:'半步進',d:'快速往前半步，約 30',lock:.18,sp:170},
  halfout:{n:'半步退',d:'快速往後半步，約 30',lock:.18,sp:-170},
  dashb:{n:'後跳',d:'瞬間往後跳約 100',cd:1.6,lock:.25,sp:-400},
  slidein:{n:'滑步進',d:'貼地快速滑進約 60',lock:.24,sp:280,mt:.21},
  slideout:{n:'滑步退',d:'貼地快速滑退約 60',lock:.24,sp:-280,mt:.21},
  dash:{n:'衝刺',d:'猛衝約 140，衝完有空檔',cd:1.4,lock:.45,sp:470,mt:.3},
  stutter:{n:'頓步',d:'往前一踏又收回，打亂節奏',lock:.3,sp:220,sp2:-220,mt:.1},
  thrust:{n:'刺擊（中段）',d:'快刺，前搖 0.15 秒，距離 75～105 一刀斃命，打中段',cd:.6,wind:.15,rec:.3,reach:105,line:'mid',pose:'thrust'},
  slash:{n:'劈砍（上段）',d:'舉劍往頭劈下，前搖 0.32 秒，距離 50～88 一刀斃命，打上段',cd:1,wind:.32,rec:.4,reach:95,line:'high',pose:'slash'},
  sweep:{n:'掃腿（下段）',d:'低砍腳，前搖 0.25 秒，距離 45～80 一刀斃命，打下段',cd:1,wind:.25,rec:.4,reach:85,line:'low',pose:'sweep'},
  lunge:{n:'弓步突刺（中段）',d:'前搖時往前踏約 90 再刺，打中段',cd:1.6,wind:.22,rec:.45,reach:100,lunge:410,line:'mid',pose:'thrust'},
  feint:{n:'假動作',d:'做出要刺的樣子 0.2 秒但不出手，引對手反應；之後 0.2 秒有空檔',cd:.9,wind:.2,rec:.2,fake:1,pose:'thrust'},
  guard:{n:'架劍',d:'舉劍防守 0.4 秒，只擋得住「跟自己架勢同一段」的攻擊',lock:.4},
  parry:{n:'招架',d:'撥劍 0.35 秒，任何一段都擋得下，對手僵住 0.6 秒；時機不對就白費，冷卻 1 秒',cd:1,lock:.35},
  sthigh:{n:'換上段架勢',d:'架勢改上段（擋劈砍）',lock:.12,st:'high'},
  stmid:{n:'換中段架勢',d:'架勢改中段（擋刺擊）',lock:.12,st:'mid'},
  stlow:{n:'換下段架勢',d:'架勢改下段（擋掃腿）',lock:.12,st:'low'}
};
const LINE={high:'上段',mid:'中段',low:'下段'};
/* sweet spots: an attack only kills when the distance at contact is inside its band.
   Closer = the hilt shoves them away; farther = the tip only grazes: a short stun (sweep: knockdown). */
const BAND={thrust:[75,105,'stun'],lunge:[72,100,'stun'],slash:[50,88,'stun'],sweep:[45,80,'down']};
const GRAZE={stun:.35,down:.6},IMMUNE=.8,REACT=3; /* REACT: frames (0.1 s) before a fighter sees what the opponent does */
const CONDS={dist:{n:'距離',num:1},inslash:{n:'對手進入揮刀距離'},inthrust:{n:'對手進入刺擊距離'},opatk:{n:'對手出手前搖'},opfeint:{n:'對手剛假動作'},oprec:{n:'對手收招中（空檔）'},opstun:{n:'對手僵住'},
  opapp:{n:'對手正在靠近'},opret:{n:'對手正在後退'},opguard:{n:'對手在架劍'},opparry:{n:'對手在招架'},
  ophigh:{n:'對手上段架勢'},opmid:{n:'對手中段架勢'},oplow:{n:'對手下段架勢'},myparry:{n:'我的招架冷卻中'},
  time:{n:'比賽剩餘秒數',num:1},wall:{n:'我背後靠牆'},always:{n:'一律'}};
const OPS={ge:'≥',le:'≤',bt:'介於'};
const FALLS={stand:{n:'原地站起',d:'',down:1,getup:.4,move:0}};
const NOCTL={air:1,down:1,getup:1};
const R=(c,op,a,b,act)=>({c,op,a,b,act});
const PRESETS={
  straight:{n:'直刺',r:[R('opatk','ge',0,0,'parry'),R('dist','le',105,0,'thrust'),R('always','ge',0,0,'fwd')]},
  bait:{n:'誘敵',r:[R('oprec','ge',0,0,'thrust'),R('opstun','ge',0,0,'slash'),R('dist','le',120,0,'feint'),R('always','ge',0,0,'creep')]},
  wait:{n:'守勢',r:[R('opatk','ge',0,0,'parry'),R('opstun','ge',0,0,'slash'),R('oprec','ge',0,0,'thrust'),R('always','ge',0,0,'idle')]},
  lunger:{n:'弓步',r:[R('oprec','ge',0,0,'thrust'),R('dist','bt',140,185,'lunge'),R('dist','le',60,0,'halfout'),R('always','ge',0,0,'creep')]}
};
const TUT={prompt:0};
const ri=(rng,a,b)=>Math.round(a+rng()*(b-a));
const STYLES=[
  {n:'猛攻型',desc:'一路往前壓，進到劍長就出手。',make:g=>[R('dist','le',ri(g,85,95),0,g()<.5?'slash':'sweep'),R('dist','le',ri(g,98,105),0,'thrust'),R('always','ge',0,0,g()<.5?'fwd':'creep')]},
  {n:'假動作型',desc:'先用假動作騙你出手或招架，再趁空檔進攻。',make:g=>[R('oprec','ge',0,0,'thrust'),R('opstun','ge',0,0,'thrust'),R('opparry','ge',0,0,'halfin'),R('dist','le',ri(g,112,125),0,'feint'),R('dist','le',104,0,'thrust'),R('always','ge',0,0,'creep')]},
  {n:'守勢型',desc:'站著等你出手，招架後反擊。',make:g=>[R('opatk','ge',0,0,g()<.7?'parry':'guard'),R('opstun','ge',0,0,'thrust'),R('oprec','ge',0,0,'thrust'),R('time','le',ri(g,5,9),0,'fwd'),R('always','ge',0,0,g()<.5?'idle':'creep')]},
  {n:'擊劍型',desc:'保持一劍距離，找空檔弓步突刺。',make:g=>[R('oprec','ge',0,0,'thrust'),R('opatk','ge',0,0,'halfout'),R('dist','le',ri(g,50,65),0,'halfout'),R('dist','bt',ri(g,135,150),ri(g,170,185),'lunge'),R('always','ge',0,0,'creep')]},
  {n:'架勢型',desc:'看你的架勢，挑你沒在防的那一段打。',make:g=>{const d=ri(g,88,95),C=(c,op='ge',a=0)=>({c,op,a,b:0});return[R('opatk','ge',0,0,'guard'),{cs:[C('dist','le',d),C('opmid')],act:g()<.5?'slash':'sweep'},{cs:[C('dist','le',d),C('ophigh')],act:'sweep'},{cs:[C('dist','le',d),C('oplow')],act:'slash'},R('always','ge',0,0,'creep')]}}
];
function designBlue(rng){const s=STYLES[Math.floor(rng()*STYLES.length)];return{style:s.n,desc:s.desc,r:s.make(rng),st:['mid','high','low'][Math.floor(rng()*3)]}}

function fighter(id,x){return{id,x,px:x,vel:0,mv:0,flash:0,y:0,vy:0,hp:1,cd:{},act:'idle',t:0,el:0,phase:null,stun:0,kbv:0,rule:-1,dir:1,fall:'stand',ft:0,st:'mid',feintAt:-9}}
function newFight(quiet,gap=300,stB='mid'){const F={t:0,f:[fighter('A',300-gap/2),fighter('B',300+gap/2)],proj:[],fx:[],log:[],over:null,quiet};F.f[1].st=stB;return F}
function say(F,who,txt){if(!F.quiet)F.log.push({t:F.t,who,txt})}
function cond(r,f,o,F){
  let v;
  switch(r.c){
    case'dist':v=Math.abs(f.x-o.x);break;
    case'inslash':return Math.abs(f.x-o.x)<=BAND.slash[1]; /* 揮刀距離 = slash's killing range */
    case'inthrust':return Math.abs(f.x-o.x)<=REACH.thrust;
    case'opatk':return o.phase==='wind';
    case'opfeint':return false; /* removed: nobody can tell a feint from a real attack */
    case'oprec':return o.phase==='rec';
    case'opstun':return o.act==='stun';
    case'opapp':return (f.x>o.x?o.vel:-o.vel)>25;
    case'opret':return (f.x>o.x?o.vel:-o.vel)<-25;
    case'opguard':return o.act==='guard';
    case'opparry':return o.act==='parry';
    case'ophigh':return o.st==='high';case'opmid':return o.st==='mid';case'oplow':return o.st==='low';
    case'myparry':return f.cd.parry>0;
    case'time':v=MATCH_T-(F?F.t:0);break; /* each round has its own clock */
    case'wall':return (f.dir>0?f.x-20:W-20-f.x)<45;
    default:return true;
  }
  const a=+r.a||0,b=+r.b||0;
  return r.op==='ge'?v>=a:r.op==='le'?v<=a:(v>=Math.min(a,b)&&v<=Math.max(a,b));
}
const ruleOk=(r,f,o,F)=>r.cs?r.cs.every(c=>cond(c,f,o,F)):cond(r,f,o,F);
/* what f sees of o: o's actions as they were REACT frames ago (distance stays current) */
function seen(o,F){const h=F.hist&&F.hist[o.id];if(!h||!h.length)return o;return Object.assign(Object.create(o),h[Math.max(0,h.length-1-REACT)])}
function decide(f,o,rules,F){o=seen(o,F);
  for(let i=0;i<rules.length;i++){const r=rules[i];if(ACT[r.act]&&!(f.cd[r.act]>0)&&ruleOk(r,f,o,F))return[r.act,i,r.then]}
  return['idle',-1];
}
/* a rule's action can be a chain (e.g. 半步退 → 刺擊): the rest waits in f.q and runs back to back; moves in a chain last MOVE_T */
function start(F,f,o,act,i,rng,then,queued){
  const A=ACT[act],prev=f.act,prevRule=f.rule;
  if(!queued)f.q=Array.isArray(then)?then.filter(a=>ACT[a]).slice(0,2):[];
  const chain=queued||f.q.length>0;
  f.act=act;f.rule=i;f.el=0;
  f.phase=A.wind?'wind':null;
  f.t=A.wind?A.wind+A.rec+(rng()-.5)*.08:(A.lock||(chain?MOVE_T:0));
  if(A.cd)f.cd[act]=A.cd;
  if(A.st){f.st=A.st}
  if(prev!==act||prevRule!==i||A.cd||A.lock)say(F,f.id,`${A.fake?ACT.thrust.n:A.n}${i>=0?`（規則 ${i+1}）`:'（沒有規則成立）'} 距離 ${Math.round(Math.abs(f.x-o.x))}`);
}
/* resolve a strike: parry beats any line, guard beats its own line, otherwise one clean hit wins the round */
function strike(F,f,o,A){
  if(o.act==='parry'){f.q=[];f.stun=f.stun0=.6;f.downS=false;f.act='stun';f.phase=null;f.t=0;f.kbv=-f.dir*30;F.stop=.1;F.fx.push({x:o.x,y:0,v:'招架',w:1,life:1});say(F,o.id,'招架成功！對手僵住');return 'parry'}
  if(o.act==='guard'&&o.st===A.line){o.kbv=f.dir*90;F.stop=.07;F.fx.push({x:o.x,y:0,v:'擋',g:1,life:1});say(F,o.id,`架劍擋下${LINE[A.line]}`);return 'block'}
  if(NOCTL[o.act])return 'miss';
  const B=BAND[f.act];
  if(B){const d=Math.abs(f.x-o.x);
    if(d<B[0]){o.kbv=f.dir*320;f.kbv=-f.dir*120;F.stop=.05;F.fx.push({x:o.x,y:0,v:'推開',g:1,p:1,life:1});say(F,f.id,`${A.n}太近，只把對手推開`);return 'push'}
    if(d>B[1]){if(o.stun>0||o.immune>0){say(F,f.id,`${A.n}擦過`);return 'miss'}
      o.q=[];o.stun=o.stun0=GRAZE[B[2]];o.downS=B[2]==='down';o.act='stun';o.phase=null;o.t=0;o.kbv=f.dir*40;o.immNext=1;F.stop=.06;o.flash=.6;
      F.fx.push({x:o.x,y:0,v:B[2]==='down'?'擊倒':'擊暈',w:1,life:1});say(F,f.id,B[2]==='down'?`${A.n}擦到腳，對手倒地`:`${A.n}劍尖擦到，對手暈眩`);return 'stun'}}
  /* the decision is made now, but the body reacts only when the blade visibly lands (CONTACT later) */
  o.hp=0;o.q=[];o.dying=CONTACT;o.killer=f.dir;
  if(!F.kill)F.kill={x:(f.x+o.x)/2,by:f.id,line:A.line,t:0,pend:1};f.zan=1;
  say(F,f.id,`${A.n}命中，一本！`);return 'hit';
}
function step(F,rules,rng){
  if(F.over&&F.over!=='?'){ /* keep the loser falling after the round ends */
    for(const f of F.f){
      /* finish the downstroke, then hold the cut (zanshin) */
      f.mv*=.8;
      if(f.zan&&STRIKE[f.act]){const A=ACT[f.act];f.el=Math.min(f.el+DT,A.wind+.15);f.phase='rec'}
      if(f.dying>0){f.dying-=DT;if(f.dying<=0){f.dying=0;f.act='air';f.vy=-230;f.kbv=f.killer*260;f.phase=null;f.flash=1;if(F.kill)F.kill.pend=0;F.fx.push({x:f.x,y:0,v:'一本！',w:1,k:1,life:1.4})}continue}
      if(f.act==='air'){f.x+=f.kbv*DT;f.vy+=1400*DT;f.y+=f.vy*DT;if(f.y>=0){f.y=0;f.vy=0;f.act='down';f.kbv=0}}f.x=Math.max(20,Math.min(W-20,f.x))}
    return;
  }
  if(F.stop>0){F.stop-=DT;return}
  F.t+=DT;F.hist=F.hist||{A:[],B:[]};for(const f of F.f){const h=F.hist[f.id];h.push({act:f.act,phase:f.phase,vel:f.vel,st:f.st,stun:f.stun});if(h.length>8)h.shift()}
  const[a,b]=F.f;a.dir=b.x>a.x?1:-1;b.dir=-a.dir;
  for(const f of F.f){for(const k in f.cd)f.cd[k]-=DT}
  const dec=F.f.map(f=>{const o=f===a?b:a;if(!(f.stun<=0&&f.t<=0&&!NOCTL[f.act]))return null;
    while(f.q&&f.q.length){const n=f.q.shift();if(!(f.cd[n]>0))return[n,f.rule,null,1]}
    return decide(f,o,rules[f.id],F)});
  F.f.forEach((f,k)=>{if(dec[k])start(F,f,k?a:b,dec[k][0],dec[k][1],rng,dec[k][2],dec[k][3])});
  const hits=[];
  for(const f of F.f){
    const o=f===a?b:a;
    f.x+=f.kbv*DT;f.kbv*=.75;if(Math.abs(f.kbv)<5)f.kbv=0;
    if(f.immune>0)f.immune-=DT;
    if(f.stun>0){f.mv=0;f.stun-=DT;if(f.stun<=0){f.act='idle';f.rule=-1;f.downS=false;if(f.immNext){f.immune=IMMUNE;f.immNext=0}}continue}
    const A=ACT[f.act];f.el+=DT;f.t-=DT;
    const tgt=f.act==='fwd'?110:f.act==='creep'?60:f.act==='back'?-85:0;
    f.mv+=(tgt-f.mv)*Math.min(1,DT*(tgt?12:16)); /* snappier start and stop */f.x+=f.dir*f.mv*DT;
    if(A.sp){const sp=!A.mt||f.el<=A.mt?A.sp:A.sp2&&f.el<=A.mt*2?A.sp2:0;f.x+=f.dir*sp*DT}
    if(A.lunge&&f.phase==='wind')f.x+=f.dir*A.lunge*DT;
    if(A.wind&&f.phase==='wind'&&f.el>=A.wind){f.phase='rec';if(A.fake){f.feintAt=F.t;say(F,f.id,'假動作！')}else hits.push([f,o,A])}
    if(f.t<=0&&f.phase)f.phase=null;
  }
  /* both strikes land on the same frame: both resolve (相打ち) */
  F.atk=(F.atk||0)+hits.length;
  const res=hits.map(([f,o,A])=>{const d=Math.abs(f.x-o.x),rc=REACH[f.act]??A.reach;if(d<=rc)return[f,strike(F,f,o,A)];say(F,f.id,`${A.n}揮空（劍尖差 ${Math.round(d-rc)}）`);return[f,'miss']});
  for(const f of F.f)f.x=Math.max(20,Math.min(W-20,f.x));
  const gap=Math.abs(a.x-b.x);
  if(gap<MINSEP){const push=(MINSEP-gap)/2,s=a.x<=b.x?1:-1;a.x-=s*push;b.x+=s*push;for(const f of F.f)f.x=Math.max(20,Math.min(W-20,f.x))}
  for(const f of F.f){f.vel=f.vel*.7+((f.x-f.px)/DT)*.3;f.px=f.x}
  const ka=a.hp<=0,kb=b.hp<=0;
  if(ka||kb){F.over=ka&&kb?'D':ka?'B':'A';say(F,'sys',F.over==='D'?'相打ち（同時命中），這回合不算':`${{A:'赤',B:'蒼'}[F.over]} 拿下這回合`)}
  else if(F.t>=MATCH_T){F.over='T';say(F,'sys','時間到，這回合平手')}
}
/* best of 5: first to 3 round wins; starting distance changes a little each round */
const GAPS=[300,320,280,340,260,300,320,280,340];
function playMatch(rA,blue,rng,maxRounds=9){
  const sc={A:0,B:0};let rd=0;
  while(sc.A<3&&sc.B<3&&rd<maxRounds){const F=newFight(true,GAPS[rd%GAPS.length],blue.st||'mid');while(!F.over)step(F,{A:rA,B:blue.r},rng);if(F.over==='A'||F.over==='B')sc[F.over]++;rd++}
  return sc.A>=3?'A':sc.B>=3?'B':'D';
}
/*SIM-END*/
