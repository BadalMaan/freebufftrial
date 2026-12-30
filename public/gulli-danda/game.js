{
const $=i=>document.getElementById(i),T=window.THREE,TEAM=['Red','Blue'],R=42;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,r3=v=>Math.round(v*1000)/1000,ease=x=>x*x*(3-2*x);
const dir=y=>[Math.sin(y),-Math.cos(y)],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clock=()=>performance.now()/1000;
const say=t=>{$('msg').hidden=!t;$('msg').firstChild.textContent=t||''};
const shout=t=>{$('big').hidden=!t;$('big').textContent=t||''};

/* ---------- physics (SI units): gravity, air drag, bounce, sliding friction ---------- */
const DT=1/120,G=9.81,DRAG=.018,BOUNCE=.36,MU=.5,HAND=1.55;
function sim(s,g){
  const d=dir(s.yaw),p=[s.from[0],s.h,s.from[1]],h=s.v*Math.cos(s.el);
  let vx=d[0]*h,vz=d[1]*h,vy=s.v*Math.sin(s.el),air=true,hit=-1,caught=null,drop=null,spin=0,rate=s.v*1.5;
  const pts=[p.slice()],turn=[0],hops=[],ax=dir(Math.atan2(s.from[0],-s.from[1])),n=g.n[1-g.team],speed=[0,5.4,4.6,4][n];
  for(let i=1;i<2400;i++){
    const v=Math.hypot(vx,vy,vz),k=1-DRAG*v*DT;
    vx*=k;vz*=k;vy=vy*k-G*DT;
    p[0]+=vx*DT;p[1]+=vy*DT;p[2]+=vz*DT;spin+=rate*DT;
    if(p[1]<=.03){
      p[1]=.03;air=false;const hv=Math.hypot(vx,vz),down=-vy;
      // Coulomb friction: at a bounce it acts on the impulse, while sliding on the weight
      if(down>.9){hops.push([i,down]);const cut=hv?Math.max(0,hv-MU*(1+BOUNCE)*down)/hv:0;vx*=cut;vz*=cut;vy=down*BOUNCE;rate*=.55}
      else{vy=0;const cut=hv?Math.max(0,hv-MU*G*DT)/hv:0;vx*=cut;vz*=cut;rate=hv*2}
    }
    const r=Math.hypot(p[0],p[2]);
    if(r>R&&p[1]<1.1){vx*=.85;vz*=.85}
    if(r>R+5){p[0]*=(R+5)/r;p[2]*=(R+5)/r;vx=vz=0}
    pts.push(p.slice());turn.push(spin);
    if(s.k=='throw'){
      const perp=Math.abs(p[0]*ax[0]+p[2]*ax[1]),along=Math.abs(p[0]*-ax[1]+p[2]*ax[0]);
      if(hit<0&&perp<.13&&along<.51&&p[1]<.24){hit=i;vx*=-.22;vz*=-.22;vy=1.6}
    }else if(air&&!drop&&p[1]<2.25){
      const t=i*DT;
      for(let j=0;j<n;j++){const far=dist(g.f[j],[p[0],p[2]]);if(far>.75+speed*Math.max(0,t-.45))continue;
        // a running or fast catch is harder to hold
        const x=Math.sin(s.yaw*127.1+s.v*311.7+j*74.7+g.seq*19.3)*43758.5,luck=x-Math.floor(x);
        if(luck<clamp(.85-far*.07-Math.max(0,v-12)*.03,.25,.85))caught={i:j,k:i};
        else{drop={i:j,k:i};vx*=.22;vz*=.22;vy=1.1}
        break}
      if(caught)break;
    }
    if(!air&&vy==0&&Math.hypot(vx,vz)<.04)break;
  }
  const e=pts[pts.length-1],q=Math.hypot(e[0],e[2]),z=q>R-1?(R-1)/q:1;
  return{pts,turn,hops,hit,caught,drop,rest:[r3(e[0]*z),r3(e[2]*z)],time:hit>0?hit*DT+1.1:pts.length*DT};
}

/* ---------- rules ---------- */
let g=null,timer=0;
const opt={n:[1,1],bugs:3,names:[['','',''],['','','']]};
try{const o=JSON.parse(localStorage.gulli||'{}');if(o.size)opt.n=[o.size,o.size];if(Array.isArray(o.n))opt.n=o.n;if(o.bugs)opt.bugs=o.bugs;if(Array.isArray(o.names))opt.names=o.names}catch(e){}
const save=()=>{try{localStorage.gulli=JSON.stringify(opt)}catch(e){}};
const nm=(t,i)=>(opt.names[t][i]||'').trim()||TEAM[t]+' '+(i+1);
function fix(q,p){ // keep fielders inside the ground and 5m off the gulli
  let r=Math.hypot(q[0],q[1]);if(r>R-2)q=[q[0]*(R-2)/r,q[1]*(R-2)/r];
  const d=dist(q,p);if(d<5){const a=d>.01?[(q[0]-p[0])/d,(q[1]-p[1])/d]:[0,-1];q=[p[0]+a[0]*5,p[1]+a[1]*5];
    if(Math.hypot(q[0],q[1])>R)q=[p[0]-a[0]*5,p[1]-a[1]*5]}
  return[r3(q[0]),r3(q[1])];
}
const spread=n=>[...Array(n)].map((_,i)=>[(i-(n-1)/2)*11,-15]);
const fresh=(n,b)=>({seq:1,n:n.slice(),b,ph:'place',k:'khutti',team:0,bi:0,gp:[0,0],f:spread(n[1]),sc:[0,0],left:b,shot:null,thr:0,why:'',who:0});
function next(o){Object.assign(g,o);g.seq++;enter()}
function toPlace(k){next({ph:'place',k,f:g.f.map(q=>fix(q,g.gp))})}
function toThrow(){let b=0;g.f.forEach((q,i)=>{if(dist(q,g.gp)<dist(g.f[b],g.gp))b=i});
  const l=Math.hypot(...g.gp);if(l<4)g.gp=l>.1?[r3(g.gp[0]*4/l),r3(g.gp[1]*4/l)]:[0,-4];
  next({ph:'throw',thr:b})}
function later(s,f){clearTimeout(timer);const q=g.seq;timer=setTimeout(()=>{if(g&&g.seq==q)f()},s*1000)}
function out(why,who){next({ph:'out',why,who});later(3,()=>{
  let{team,bi}=g;bi++;if(bi>=g.n[team]){bi=0;team++}
  if(team>1)return next({ph:'over'});
  next({ph:'place',k:'khutti',team,bi,gp:[0,0],f:spread(g.n[1-team]),left:g.b,why:''})})}
function send(m){
  if(!g)return;
  if(g.ph=='place'&&m.t=='ready'){g.f=m.f.map(q=>fix(q,g.gp));next({ph:'bat'})}
  else if(g.ph=='bat'&&m.t=='miss'){if(--g.left<1)toThrow();else next({ph:'bat'})}
  else if(m.t=='hit'&&(g.ph=='bat'||g.ph=='throw')){
    const k=g.ph=='throw'?'throw':g.k;
    fly({k,from:g.gp,h:k=='throw'?HAND:k=='bug'?m.h:.08,yaw:m.yaw,el:m.el,v:m.v})}
}
function fly(shot){
  next({ph:'fly',shot});const r=sim(shot,g);
  later(r.time+(r.caught||r.hit>0?.15:.8),()=>{
    if(r.caught)return out('catch',r.caught.i);
    if(r.hit>0)return out('danda',g.thr);
    g.gp=r.rest;
    if(shot.k=='throw'){g.left=g.b;return toPlace('bug')}
    g.sc[g.team]++;
    if(shot.k=='bug'&&--g.left>0)return toPlace('bug');
    toThrow();
  });
}
function quit(){
  clearTimeout(timer);g=null;view='home';shout('');say('');$('home').hidden=false;
  for(const i of['hud','act','veil'])$(i).hidden=true;
}

/* ---------- screens ---------- */
const mine=()=>!!g&&['place','bat','throw'].includes(g.ph)&&$('veil').hidden;
const secret=()=>!!g&&g.ph=='bat'&&g.k=='khutti'; // batter must not learn the field before the first hit
let view='home',spots=[],sel=0,run=null,t0=0,held=-1,pop=-1,yaw=0,pit=.5,zoom=24,lastBat=0,swing=-9,snap=false,drag=null,plan=null,mid=0,tapAt=-1,end=1;
function veil(team,a,b){const v=$('veil');v.hidden=false;v.className=team?'blue':'red';v.textContent='';
  for(const[t,x]of[['span',a],['small',b],['em','Ready']]){const e=document.createElement(t);e.textContent=x;v.append(e)}}
function enter(){
  $('home').hidden=true;shout('');held=pop=tapAt=-1;drag=plan=null;$('act').style.setProperty('--p',0);$('veil').hidden=true;
  spots=g.f.map(q=>q.slice());const F=1-g.team;
  if(g.ph=='fly'){run=sim(g.shot,g);t0=clock();view='fly';swing=t0;snap=g.shot.k=='khutti';line(run);if(g.shot.k!='throw')knock(520);else whoosh()}
  else if(g.ph=='out')shout(g.why=='catch'?`Out! Caught by ${nm(F,g.who)}`:`Out! ${nm(F,g.who)} hit the danda`);
  else if(g.ph=='over'){const[a,b]=g.sc;view='orbit';run=null;shout(a==b?'Match tied':TEAM[a>b?0:1]+' team wins!')}
  else{
    run=null;
    if(g.ph=='place'){if(view!='orbit'){pit=.62;zoom=24}view='orbit';sel=0;if(g.k=='khutti'){yaw=0;veil(F,`${TEAM[F]} team, set your field`,`${TEAM[g.team]} team, look away`)}}
    else if(g.ph=='bat'){view='bat';mid=yaw=0;pit=.5;if(g.k=='khutti')veil(g.team,`${nm(g.team,g.bi)} to hit`,`Pass the screen to ${TEAM[g.team]} team`)}
    else{view='throw';yaw=Math.atan2(-g.gp[0],g.gp[1])+(g.seq%2?1:-1)*(.18+g.seq%5*.05);mid=yaw;pit=.12}
  }
  paint();
}
const FACE='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="17" r="8.5"/><path d="M6 48c0-13 8-19 18-19s18 6 18 19z"/></svg>';
function role(t,i){
  const F=1-g.team,thr=g.ph=='throw'||((g.ph=='fly'||g.ph=='out')&&g.shot?.k=='throw');
  if(g.ph=='over')return'';
  if(t==g.team)return i<g.bi||(g.ph=='out'&&i==g.bi)?'Out':i==g.bi&&!thr?(g.ph=='place'?'Next':'Hit'):'';
  if(t==0&&g.team==1&&!thr&&g.ph!='place'&&g.ph!='out')return'';
  if(g.ph=='place')return i==sel?'Move':'';
  if(g.ph=='out'&&g.why=='catch')return i==g.who?'Catch':'';
  return thr&&i==g.thr?'Throw':'';
}
function paint(){
  if(!g)return;
  $('hud').hidden=false;
  for(const t of[0,1]){const s=$('s'+t);s.textContent='';const p=document.createElement('p'),a=document.createElement('span'),b=document.createElement('b'),u=document.createElement('ul');a.textContent=TEAM[t]+' team';b.textContent=g.sc[t];p.append(a,b);
    for(let i=0;i<g.n[t];i++){const l=document.createElement('li'),c=document.createElement('span'),w=role(t,i);c.className='ic';c.innerHTML=FACE;if(w){const e=document.createElement('i');e.textContent=w;c.append(e);l.className=w=='Out'?'off':'on'}l.append(c,nm(t,i));u.append(l)}
    s.append(p,u)}
  const my=['place','bat','throw'].includes(g.ph),F=1-g.team;
  $('act').hidden=!(g.ph=='place'||g.ph=='over'||pop>=0);$('act').className=(g.ph=='bat'?g.team:F)?'blue':'red';label();
  say(g.ph=='place'?`${TEAM[F]} team: tap where to stand`:
    tapAt>=0?'Danda on the tip...':pop>=0?'Now press Hit!':
    g.ph=='bat'?nm(g.team,g.bi)+(g.k=='bug'?`, bug ${g.b-g.left+1} of ${g.b}`:'')+(g.k=='bug'?': pull from a tip, let go':': pull to aim, let go'):
    g.ph=='throw'?nm(F,g.thr)+': aim at the danda, let go':'');
}
function label(){$('act').firstChild.textContent=g.ph=='over'?'Play again':g.ph=='place'?'Ready':'Hit!'}

/* ---------- controls ---------- */
function menu(){
  const box=$('teams');box.textContent='';
  for(const t of[0,1]){const d=document.createElement('div');d.className='team '+(t?'blue':'red');const h=document.createElement('h2');h.textContent=TEAM[t]+' team';const s=document.createElement('div');s.className='seg';
    for(const v of[1,2,3]){const b=document.createElement('button');b.textContent=v;b.id=`n${t}${v}`;b.setAttribute('aria-label',`${TEAM[t]} team, ${v} player${v>1?'s':''}`);b.setAttribute('aria-pressed',opt.n[t]==v);b.onclick=()=>{opt.n[t]=v;save();menu();$(`n${t}${v}`).focus({preventScroll:true})};s.append(b)}
    d.append(h,s);
    for(let i=0;i<opt.n[t];i++){const e=document.createElement('input');e.id=`p${t}${i}`;e.maxLength=12;e.placeholder=`Player ${i+1} name`;e.setAttribute('aria-label',`${TEAM[t]} player ${i+1} name`);e.autocomplete='off';e.value=opt.names[t][i]||'';e.oninput=()=>{opt.names[t][i]=e.value;save()};d.append(e)}
    box.append(d)}
  for(const b of $('bugs').children)b.setAttribute('aria-pressed',+b.dataset.v==opt.bugs);
}
menu();
$('bugs').onclick=e=>{const b=e.target.closest('button');if(b){opt.bugs=+b.dataset.v;save();menu()}};
$('one').onclick=()=>{sound();document.activeElement?.blur();lastBat=0;g=fresh(opt.n,opt.bugs);enter()};
$('veil').onclick=()=>{$('veil').hidden=true};
function power(){const x=(clock()-held)/1.25%2;return ease(x<1?x:2-x)}
const sway=()=>{return[0,0];const t=clock()-(drag?drag.t:held),a=.004+Math.min(t,4)*.005;return[Math.sin(t*3.1)*a,Math.sin(t*4.3+1)*a*.6]};
const LIM=.5,near=a=>mid+clamp(Math.atan2(Math.sin(a-mid),Math.cos(a-mid)),-LIM,LIM); // shots stay inside a front sector, as in discus
const SLOW=.4; // the tapped gulli is shown in slow motion so there is time to hit
const lift0=(k,p)=>k=='throw'?.03+.2*p:.6; // launch angle: a throw is flat, a danda hit goes up
const force=(k,p)=>k=='throw'?6+20*p:k=='bug'?9+17*p:7+14*p;
const popT=()=>(clock()-pop)*SLOW;
const aimNow=()=>drag?drag:plan?plan:{yaw,p:held>=0?power():0};
const popY=t=>.08+4.7*t-G*t*t/2; // the tapped gulli rises and falls freely
const timing=()=>pop<0?0:clamp(1-Math.abs(popY(popT())-1)/.62,0,1);
function shoot(yw,p){ // let go of the arrow
  const k=g.ph=='throw'?'throw':g.k;
  if(k=='bug'){plan={yaw:yw,p};lastBat=yw;drag=null;tapAt=clock();return paint()}
  const w=sway();drag=null;held=-1;if(k!='throw')lastBat=yw;
  send({t:'hit',yaw:r3(yw+w[0]),el:r3(lift0(k,p)+w[1]),v:r3(force(k,p))});
}
function strike(){ // second half of a bug: hit the gulli while it is in the air
  const q=timing(),h=popY(popT()),{yaw:yw,p}=plan;pop=-1;swing=clock();
  if(q>0)send({t:'hit',h:r3(h),yaw:r3(yw),el:r3(mix(.8,.42,clamp((h-.4)/.8,0,1))),v:r3(force('bug',p)*(.6+.4*Math.min(1,q*1.2)))});
  else{whoosh();send({t:'miss'})}
}
function press(){
  if(!mine()||g.ph=='place'||tapAt>=0)return;
  if(pop>=0)return strike();
  held=clock();
}
function lift(){
  if(!g||!$('veil').hidden)return;
  if(g.ph=='over')return quit();
  if(g.ph=='place')return send({t:'ready',f:spots.map(q=>q.map(r3))});
  if(held>=0){const p=power();held=-1;shoot(yaw,p)}
}
let down=false;
$('act').onpointerdown=e=>{e.preventDefault();down=true;try{$('act').setPointerCapture(e.pointerId)}catch(x){}press()};
$('act').onpointerup=()=>{if(down)lift();down=false};
$('act').onpointercancel=()=>{down=false;held=-1};
$('act').oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
  if(!g||!$('veil').hidden)return;
  const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(k){yaw+=k[0]*.025;if(view!='orbit')yaw=near(yaw);tilt(k[1]*.025);e.preventDefault()}
  else if(e.key==' '){e.preventDefault();if(!e.repeat){down=true;press()}}});
addEventListener('keyup',e=>{if(e.key==' '&&g&&$('veil').hidden){e.preventDefault();if(down)lift();down=false}});
const tilt=d=>{pit=view=='orbit'?clamp(pit-d,.18,1.35):view=='bat'?clamp(pit+d,.1,1):clamp(pit+d,-.4,.95)};
const cv=$('c'),ptr=new Map();let moved=0,pinch=0;
cv.onpointerdown=e=>{document.activeElement?.blur();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(ptr.size==1){moved=0;
    if(mine()&&g.ph!='place'&&tapAt<0){if(pop>=0){moved=99;return strike()}const o=origin();if(Math.hypot(e.clientX-o[0],e.clientY-o[1])<95){end=e.clientX<o[0]?-1:1;drag={id:e.pointerId,o,yaw,p:0,t:clock(),far:0}}}}
  else drag=null};
cv.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
  if(drag&&drag.id==e.pointerId){const l=Math.hypot(e.clientX-drag.o[0],e.clientY-drag.o[1]);drag.far=l;drag.p=clamp((l-30)/(Math.min(innerHeight*.38,330)-30),0,1);if(l>22)drag.yaw=near(heading(e.clientX,e.clientY));return}
  if(ptr.size>1){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom=clamp(zoom*pinch/d,8,60);pinch=d;moved=99;return}
  const k=view=='throw'?.0026:.005;yaw-=dx*k;if(view!='orbit')yaw=near(yaw);tilt(view=='orbit'?-dy*k:-dy*k)};
cv.onpointerup=cv.onpointercancel=e=>{ptr.delete(e.pointerId);if(drag&&drag.id==e.pointerId){const d=drag;if(e.type=='pointerup'&&d.far>40&&mine())shoot(d.yaw,d.p);drag=null;return}if(e.type=='pointerup'&&moved<9)tap(e.clientX,e.clientY)};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(1+e.deltaY*.001),8,60)},{passive:false});
function tap(x,y){
  if(!mine()||g.ph!='place')return;
  const q=ground(x,y);if(!q)return;
  const n=spots.findIndex(s=>dist(s,q)<1.6);if(n>=0&&n!=sel){sel=n;return paint()}
  spots[sel]=fix(q,g.gp);if(spots.length>1)sel=(sel+1)%spots.length;paint();
}
let ac=null;
function sound(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}
function knock(f){if(!ac)return;const t=ac.currentTime;for(const[m,a]of[[1,.45],[2.76,.18]]){const o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f*m,t);o.frequency.exponentialRampToValueAtTime(f*m*.7,t+.09);v.gain.setValueAtTime(a,t);v.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(v).connect(ac.destination);o.start();o.stop(t+.14)}}
function whoosh(){if(!ac)return;const n=ac.sampleRate*.22|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI)*.16;const s=ac.createBufferSource(),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=900;s.buffer=b;s.connect(f).connect(ac.destination);s.start()}

/* ---------- body poses: limb directions with +z ahead, +x to the player's left, +y up ---------- */
const KEYS=['la','lf','ra','rf','ll','ls','rl','rs','st'],NUMS=['lean','twist','side','hip','nod'];
const BASE={la:[.24,-1,.02],lf:[.12,-1,.22],ra:[-.24,-1,.02],rf:[-.12,-1,.22],ll:[.1,-1,.03],ls:[.05,-1,-.04],rl:[-.1,-1,.03],rs:[-.05,-1,-.04],st:[-.05,-1,.35],lean:0,twist:0,side:0,hip:0,nod:0};
const pose=o=>{const q={...BASE,...o};return[...KEYS.flatMap(k=>{const l=Math.hypot(...q[k]);return q[k].map(v=>v/l)}),...NUMS.map(k=>q[k])]};
const LEGS={ll:[.3,-1,.62],ls:[.06,-1,-.5],rl:[-.3,-1,.5],rs:[-.06,-1,-.55]};
const PO={
  idle:pose({}),
  ready:pose({...LEGS,lean:.42,la:[.4,-.8,.45],lf:[-.1,-.35,.9],ra:[-.4,-.8,.45],rf:[.1,-.35,.9],nod:-.3}),
  low:pose({ll:[.28,-1,.95],ls:[.04,-1,-.6],rl:[-.3,-1,.45],rs:[-.05,-1,-.75],lean:.72,la:[.3,-.8,.5],lf:[-.05,-.75,.5],ra:[-.12,-1,.4],rf:[.06,-.8,.62],st:[-.28,-.5,1],nod:-.35}),
  load:pose({ll:[.28,-1,.85],ls:[.04,-1,-.55],rl:[-.3,-1,.4],rs:[-.05,-1,-.7],lean:.62,twist:-.25,la:[.35,-.6,.6],lf:[0,-.4,.8],ra:[-.3,-1,-.05],rf:[-.05,-.9,.5],st:[-.22,-.62,.8],nod:-.3}),
  flick:pose({ll:[.24,-1,.5],ls:[.04,-1,-.3],rl:[-.25,-1,.05],rs:[-.05,-1,-.4],lean:.18,twist:.2,la:[.6,-.6,-.1],lf:[.4,-.4,.6],ra:[-.12,.25,1],rf:[0,.6,.9],st:[.05,.95,.45]}),
  back:pose({ll:[.28,-1,.45],ls:[.05,-1,-.25],rl:[-.3,-1,.2],rs:[-.05,-1,-.5],lean:.14,twist:-.7,la:[.35,-.35,.9],lf:[-.5,0,.8],ra:[-.9,.05,-.5],rf:[-.35,.85,-.35],st:[-.1,.75,-.65],nod:0}),
  hit:pose({ll:[.28,-1,.5],ls:[.05,-1,-.2],rl:[-.25,-1,0],rs:[-.05,-1,-.6],lean:.28,twist:.35,la:[.7,-.5,-.2],lf:[.4,-.2,.6],ra:[-.4,-.3,1],rf:[.05,-.12,1],st:[-.25,-.05,1]}),
  thru:pose({ll:[.28,-1,.45],ls:[.05,-1,-.2],rl:[-.2,-1,-.15],rs:[-.05,-1,-.7],lean:.12,twist:.85,la:[.7,-.6,-.4],lf:[.5,-.5,.3],ra:[.35,.2,.9],rf:[.85,.6,.1],st:[.75,.4,-.6]}),
  wind:pose({ll:[.2,-1,.5],ls:[.04,-1,-.1],rl:[-.2,-1,-.1],rs:[-.05,-1,-.5],lean:-.12,twist:-.75,la:[.3,.05,1],lf:[.1,.25,1],ra:[-.85,.15,-.55],rf:[-.2,.95,-.35]}),
  rel:pose({ll:[.2,-1,.55],ls:[.04,-1,-.2],rl:[-.15,-1,-.35],rs:[-.05,-1,-.8],lean:.3,twist:.45,la:[.6,-.6,-.1],lf:[.2,-.7,.4],ra:[-.4,.35,1],rf:[-.1,.15,1]}),
  done:pose({ll:[.2,-1,.6],ls:[.04,-1,-.3],rl:[-.15,-1,-.4],rs:[-.05,-1,-.9],lean:.5,twist:.7,la:[.6,-.6,-.4],lf:[.3,-.8,.1],ra:[.25,-.6,.9],rf:[.4,-.9,.4]}),
  grab:pose({ll:[.18,-1,.2],ls:[.05,-1,-.2],rl:[-.18,-1,.12],rs:[-.05,-1,-.2],la:[.32,.35,.75],lf:[-.12,1,.3],ra:[-.32,.35,.75],rf:[.12,1,.3],nod:-.35}),
  joy:pose({la:[.45,.9,.1],lf:[.1,1,.05],ra:[-.45,.9,.1],rf:[-.1,1,.05],nod:-.2}),
  sad:pose({lean:.15,nod:.5,la:[.4,-.8,.1],lf:[-.5,-.7,.4]})};
const blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
const track=(t,...f)=>{for(let i=1;i<f.length;i++)if(t<f[i][0])return blend(f[i-1][1],f[i][1],ease(clamp((t-f[i-1][0])/(f[i][0]-f[i-1][0]),0,1)));return f[f.length-1][1]};
function stride(f){const L=a=>[0,-Math.cos(a),Math.sin(a)],o={lean:.26,twist:Math.sin(f)*.22,nod:-.15};
  for(const[s,x,e]of[['l',1,f],['r',-1,f+Math.PI]]){const a=.12+Math.sin(e)*.78,kn=.25+1.35*Math.max(0,Math.cos(e+.35));const t=L(a),c=L(a-kn);t[0]=x*.07;c[0]=x*.02;o[s+'l']=t;o[s+'s']=c;
    const w=-Math.sin(e)*.75;o[s+'a']=[x*.28,-Math.cos(w),Math.sin(w)-.1];o[s+'f']=[x*-.1,-.25+Math.max(0,w)*.7,.9]}
  o.st=[-.2,-.2,1];return pose(o)}

/* ---------- 3D village ---------- */
let ground=()=>null,line=()=>{},origin=()=>[0,0],heading=()=>0;
function world(files){
  const ren=new T.WebGLRenderer({canvas:cv,antialias:true});let PR=Math.min(devicePixelRatio,1.5);ren.setPixelRatio(PR);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;
  const aniso=ren.capabilities.getMaxAnisotropy(),sc=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.05,420);sc.fog=new T.Fog(0xe3c3a0,50,230);
  const std=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.92,metalness:0,...o});
  const mesh=(geo,m,x,y,z,p,sh=1)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!!sh;o.receiveShadow=true;p.add(o);return o};
  const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,s=12)=>new T.CylinderGeometry(a,b,h,s);
  let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=aniso;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
  sc.add(new T.HemisphereLight(0xdfeaf5,0x7d5a44,.75));
  const sun=new T.DirectionalLight(0xffe2b4,1.75);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:120});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sc.add(sun,sun.target);
  sc.add(new T.Mesh(new T.SphereGeometry(230,40,24),new T.MeshBasicMaterial({side:T.BackSide,fog:false,toneMapped:false,map:tex(2048,1024,(x,w,h)=>{
    const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,'#3f7fb5');q.addColorStop(.3,'#8db9d2');q.addColorStop(.45,'#ecd0ab');q.addColorStop(.5,'#e3c3a0');q.addColorStop(1,'#e3c3a0');x.fillStyle=q;x.fillRect(0,0,w,h);
    for(let i=0;i<26;i++){const cx=rnd()*w,cy=h*(.2+rnd()*.2),s=60+rnd()*130;for(let j=0;j<26;j++){const a=cx+(rnd()-.5)*s*3.4,b=cy+(rnd()-.5)*s*.32,r=s*(.12+rnd()*.24),k=x.createRadialGradient(a,b,0,a,b,r);k.addColorStop(0,'rgba(255,243,226,.17)');k.addColorStop(1,'rgba(255,243,226,0)');x.fillStyle=k;x.fillRect(a-r,b-r,r*2,r*2)}}})})));
  // soil: black, red and sandy earth mixed by layered noise
  const N=256,grid=[...Array(N*N)].map(rnd),noise=(x,y,P)=>{const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j),at=(a,b)=>grid[(a%P+P)%P%N+((b%P+P)%P%N)*N];return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)};
  const fbm=(x,y,P,o)=>{let s=0,a=.5;for(let k=0;k<o;k++){s+=a*noise(x,y,P);x*=2;y*=2;P*=2;a/=2}return s/(1-a*2+a)};
  const pix=(x,w,h,f)=>{const d=x.createImageData(w,h);for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){const c=f(i,j);d.data[k++]=c[0];d.data[k++]=c[1];d.data[k++]=c[2];d.data[k++]=255}x.putImageData(d,0,0)};
  const soil=tex(1024,1024,(x,w,h)=>pix(x,w,h,(i,j)=>{const a=fbm(i/32,j/32,32,5),d=fbm(i/6+3,j/6,170,3),k=.8+a*.26+d*.16;return[178*k,121*k,70*k]}));
  const grit=tex(512,512,(x,w,h)=>{pix(x,w,h,(i,j)=>{const v=105+fbm(i/16,j/16,32,4)*95+(rnd()-.5)*44;return[v,v,v]});for(let i=0;i<420;i++){const a=rnd()*w,b=rnd()*h,r=.8+rnd()*2.6;x.fillStyle='rgba(20,12,10,.6)';x.beginPath();x.ellipse(a+1,b+1.3,r,r*.7,0,0,7);x.fill();x.fillStyle=`rgba(${190+rnd()*50|0},${165+rnd()*40|0},145,.85)`;x.beginPath();x.ellipse(a,b,r,r*.7,0,0,7);x.fill()}},[1,1]);grit.encoding=T.LinearEncoding;
  const fm=std(0xffffff,{map:soil,roughness:1});fm.onBeforeCompile=s=>{s.uniforms.grit={value:grit};s.fragmentShader='uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat gA=texture2D(grit,vUv*46.).r,gB=texture2D(grit,vUv*9.3).r;diffuseColor.rgb*=.42+gA*.68+gB*.42;')};
  const flat=(r,m,y)=>{const o=new T.Mesh(new T.CircleGeometry(r,80),m);o.rotation.x=-Math.PI/2;o.position.y=y;o.receiveShadow=true;sc.add(o);return o};
  flat(225,std(0x9a8f4a),-.06);const floor=flat(R+3,fm,0);
  // mustard plants: crossed cut-out cards
  const card=(w,h)=>{const g=new T.BufferGeometry(),p=[],u=[],n=[],ix=[];for(const[a,b]of[[1,0],[0,1]]){const k=p.length/3;for(const[s,t]of[[-1,0],[1,0],[1,1],[-1,1]]){p.push(a*s*w/2,t*h,b*s*w/2);u.push((s+1)/2,t);n.push(0,1,0)}ix.push(k,k+1,k+2,k,k+2,k+3)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g};
  const plant=tex(256,256,(x,w,h)=>{for(let i=0;i<17;i++){const b=30+rnd()*196,t=26+rnd()*70,e=b+(rnd()-.5)*46;x.strokeStyle=['#4d6f22','#5f8429','#3f5f1d'][i%3];x.lineWidth=3.4;x.beginPath();x.moveTo(b,h);x.quadraticCurveTo(b,h*.6,e,t);x.stroke();for(let j=0;j<7;j++){const y=h-j*22-10,q=mix(b,e,j/9);x.fillStyle=x.strokeStyle;x.beginPath();x.ellipse(q+(j%2?11:-11),y,13,4.6,j%2?-.5:.5,0,7);x.fill()}for(let j=0;j<26;j++){x.fillStyle=['#f4c414','#ffdb3d','#d9a30c'][j%3];x.beginPath();x.arc(e+(rnd()-.5)*30,t+(rnd()-.35)*40,3.2+rnd()*2.6,0,7);x.fill()}}});
  const crop=new T.InstancedMesh(card(1.7,1.45),new T.MeshBasicMaterial({color:0xd9cfc0,map:plant,alphaTest:.35,alphaToCoverage:true,side:T.DoubleSide}),4200),o=new T.Object3D();
  for(let i=0;i<4200;i++){let a,r;do{a=rnd()*6.283;r=R+2.2+Math.pow(rnd(),1.7)*42}while(Math.abs(Math.sin(a*2+.4))<.05);const s=.65+rnd()*.75;o.position.set(Math.cos(a)*r,-.03,Math.sin(a)*r);o.scale.set(s*1.15,s,s*1.15);o.rotation.set(0,rnd()*3,0);o.updateMatrix();crop.setMatrixAt(i,o.matrix)}crop.receiveShadow=true;sc.add(crop);
  const blade=tex(128,128,(x,w,h)=>{for(let i=0;i<46;i++){const b=14+rnd()*100,l=30+rnd()*80;x.strokeStyle=['#6d7a33','#8c8f45','#55682a','#a79a55'][i%4];x.lineWidth=2.6;x.beginPath();x.moveTo(b,h);x.quadraticCurveTo(b,h-l*.6,b+(rnd()-.5)*44,h-l);x.stroke()}}),turf=new T.InstancedMesh(card(.6,.38),new T.MeshBasicMaterial({color:0xd9cfc0,map:blade,alphaTest:.35,alphaToCoverage:true,side:T.DoubleSide}),1500);
  for(let i=0;i<1500;i++){const a=rnd()*6.283,q=R+2.4-Math.pow(rnd(),2.2)*17,s=.5+rnd()*.9;o.position.set(Math.cos(a)*q,-.01,Math.sin(a)*q);o.scale.set(s,s,s);o.rotation.set(0,rnd()*3,0);o.updateMatrix();turf.setMatrixAt(i,o.matrix)}sc.add(turf);
  const puff=tex(64,64,x=>{const k=x.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,'rgba(222,190,146,.8)');k.addColorStop(1,'rgba(222,190,146,0)');x.fillStyle=k;x.fillRect(0,0,64,64)}),dust=[...Array(36)].map(()=>{const d=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false}));d.visible=false;d.t=9;sc.add(d);return d});let di=0;
  const kick=(x,z,f)=>{for(let i=0;i<8;i++){const d=dust[di++%36];d.t=0;d.f=f;d.position.set(x,.05,z);d.v=[(Math.random()-.5)*f,.35+Math.random()*f*.5,(Math.random()-.5)*f]}};
  // trees: trunk plus leafy cards
  const leaf=tex(256,256,(x,w,h)=>{for(let i=0;i<330;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*112;x.save();x.translate(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);x.rotate(rnd()*6);x.fillStyle=['#3f5e22','#527530','#6b8d3b','#2f4a1b'][i%4];x.beginPath();x.ellipse(0,0,11,5,0,0,7);x.fill();x.restore()}});
  const bark=std(0x59412f),TR=34,CL=46,crown=new T.InstancedMesh(new T.PlaneGeometry(3.4,3.4),std(0xffffff,{map:leaf,alphaTest:.3,alphaToCoverage:true,side:T.DoubleSide}),TR*CL);let ci=0;
  for(let i=0;i<TR;i++){const a=i/TR*6.283+rnd()*.16,r=72+rnd()*54,s=.95+rnd()*.8,x=Math.cos(a)*r,z=Math.sin(a)*r,tall=i%4==0,q=new T.Group();q.position.set(x,0,z);q.scale.setScalar(s);mesh(cyl(.16,.42,tall?9:4.6),bark,0,tall?4.5:2.3,0,q,0);for(let j=0;j<3;j++){const b=mesh(cyl(.08,.17,3.2),bark,Math.sin(j*2.1)*.9,tall?6.6:5,Math.cos(j*2.1)*.9,q,0);b.rotation.set(Math.cos(j*2.1)*.6,0,-Math.sin(j*2.1)*.6)}sc.add(q);
    for(let j=0;j<CL;j++){const u=rnd()*6.28,v=Math.acos(2*rnd()-1),k=.55+rnd()*.45,w=tall?1.7:3.5,h=tall?4.2:2.5;o.position.set(x+Math.sin(v)*Math.cos(u)*w*k*s,((tall?8.6:6.6)+Math.cos(v)*h*k)*s,z+Math.sin(v)*Math.sin(u)*w*k*s);o.rotation.set(rnd()*3,rnd()*6,rnd()*3);o.scale.setScalar(s*(.6+rnd()*.5)*(tall?.8:1));o.updateMatrix();crown.setMatrixAt(ci++,o.matrix)}}
  sc.add(crown);
  // houses
  const brick=tex(512,512,(x,w,h)=>{x.fillStyle='#a08a74';x.fillRect(0,0,w,h);for(let j=0;j<16;j++)for(let i=-1;i<8;i++){const v=rnd();x.fillStyle=`rgb(${138+v*46|0},${66+v*30|0},${44+v*20|0})`;x.fillRect(i*64+(j%2)*32+2,j*32+2,60,28)}},[3,2]);
  const mud=tex(512,512,(x,w,h)=>pix(x,w,h,(i,j)=>{const v=fbm(i/64,j/64,8,5)*.6+.65;return[186*v,148*v,108*v]}),[1,1]);
  const wood=std(0x5b3a22),teal=std(0x2d6d6b),lime=std(0xd8c9ae),pane=std(0x1c1a1a,{roughness:.4});
  for(const[a,r,w,h,b]of[[-1.92,66,13,4.6,1],[-1.65,71,11,7.4,0],[-1.38,65,9,4.1,1],[.5,68,12,4.6,0],[2.6,66,11,6,1],[2.86,69,9,4.1,0]]){const q=new T.Group();q.position.set(Math.cos(a)*r,0,Math.sin(a)*r);q.lookAt(0,0,0);const m=std(0xffffff,{map:b?brick:mud});mesh(box(w,h,7),m,0,h/2,0,q,0);mesh(box(w+.5,.22,7.5),lime,0,h,0,q,0);for(const s of[-1,1])mesh(box(.2,.8,7.2),m,s*w/2,h+.45,0,q,0);mesh(box(w,.8,.2),m,0,h+.45,3.5,q,0);
    mesh(box(1.9,2.7,.12),wood,-w*.2,1.35,3.52,q,0);mesh(box(1.6,2.4,.16),teal,-w*.2,1.25,3.55,q,0);for(const x of[.1,.33]){mesh(box(1.5,1.5,.12),wood,w*x,2.2,3.52,q,0);mesh(box(1.25,1.25,.16),pane,w*x,2.2,3.53,q,0);for(let i=-2;i<3;i++)mesh(box(.04,1.25,.05),lime,w*x+i*.24,2.2,3.63,q,0)}mesh(box(w*.75,.12,1.7),wood,0,h*.72+.1,4.3,q,0);if(!b)mesh(cyl(.8,.8,1.3,20),pane,w*.25,h+1.1,-1,q,0);sc.add(q)}
  // woven cots at the edge
  const weave=tex(128,128,(x,w,h)=>{x.fillStyle='#cdb98f';x.fillRect(0,0,w,h);for(let i=-16;i<32;i++){x.strokeStyle=i%2?'#a98f5f':'#e8d9b6';x.lineWidth=4;x.beginPath();x.moveTo(i*8,0);x.lineTo(i*8+128,128);x.moveTo(i*8+128,0);x.lineTo(i*8,128);x.stroke()}},[2,4]);
  for(const[a,r]of[[-1.15,40.8],[.95,40.8]]){const q=new T.Group();q.position.set(Math.cos(a)*r,0,Math.sin(a)*r);q.rotation.y=a;mesh(box(1,.03,1.95),std(0xffffff,{map:weave}),0,.47,0,q);for(const x of[-.52,.52]){const b=mesh(cyl(.035,.035,2.05),wood,x,.47,0,q);b.rotation.x=Math.PI/2;for(const z of[-1,1])mesh(cyl(.05,.035,.62),wood,x,.31,z,q)}sc.add(q)}
  // khutti: the groove in the earth
  const pit3=mesh(new T.CircleGeometry(.17,28),new T.MeshBasicMaterial({color:0x0c0706}),0,.006,0,sc,0);pit3.rotation.x=-Math.PI/2;pit3.scale.y=1.7;const rim=mesh(new T.TorusGeometry(.21,.05,10,36),std(0x5a3218),0,.004,0,sc);rim.rotation.x=-Math.PI/2;rim.scale.set(1,1.6,.35);
  const timber=(a,b)=>tex(64,256,(x,w,h)=>{x.fillStyle=a;x.fillRect(0,0,w,h);for(let i=0;i<46;i++){x.strokeStyle=b;x.globalAlpha=.12+rnd()*.3;x.beginPath();const k=rnd()*w;x.moveTo(k,0);x.bezierCurveTo(k+6,80,k-6,170,k+3,h);x.stroke()}});
  const gul=new T.Mesh(new T.LatheGeometry([[0,-.078],[.004,-.077],[.019,-.038],[.0195,-.037],[.0195,.037],[.019,.038],[.004,.077],[0,.078]].map(p=>new T.Vector2(...p)),14),std(0xffffff,{map:timber('#8a3d14','#3c1604'),roughness:.7}));gul.castShadow=true;gul.rotation.order='YXZ';sc.add(gul);
  const marks=[-1,1].map(i=>{const m=new T.Mesh(new T.CylinderGeometry(.0055,.0205,.043,14),new T.MeshBasicMaterial({color:0xfff1c4,toneMapped:false}));m.position.y=i*.058;if(i<0)m.rotation.x=Math.PI;gul.add(m);return m}); // fresh-cut faces
  const stick=()=>{const m=new T.Mesh(new T.LatheGeometry([[0,-.45],[.018,-.448],[.021,-.2],[.024,.2],[.025,.43],[.018,.45],[0,.45]].map(p=>new T.Vector2(...p)),14),std(0xffffff,{map:timber('#7a4420','#2c1407'),roughness:.65,transparent:true}));m.castShadow=true;return m};
  const danda=stick();sc.add(danda);

  /* players */
  const v=()=>new T.Vector3(),qt=()=>new T.Quaternion(),UP=new T.Vector3(0,1,0),tl=new T.TextureLoader(),pic=n=>{const t=tl.load(files[n]);t.flipY=false;t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(4,aniso);return t};
  const skins={},mat=(n,c=0xffffff,r=.85)=>skins[n+(c.r||c)]=skins[n+(c.r||c)]||std(c,{map:pic(n+'.jpg'),roughness:r,skinning:true,side:T.DoubleSide});
  const DYE=[0xd23a28,0x3a70c8].map(c=>new T.Color(c).convertSRGBToLinear()),bones={};
  function person(kind,team){
    const inner=T.SkeletonUtils.clone(files[kind]),hold=new T.Group(),B={};hold.add(inner);
    inner.traverse(m=>{if(m.isBone)B[m.name.replace(/_\d+$/,'')]=m;if(m.isMesh){m.frustumCulled=false;m.castShadow=m.receiveShadow=true;const n=m.material.name;
      m.material=kind=='man'?mat(team?'man-blue':'man-red'):/top/.test(n)?mat('boy-top',DYE[team]):/bottom/.test(n)?mat('boy-bottom'):/shoes/.test(n)?mat('boy-shoes'):/hair/.test(n)?mat('boy-hair'):/Eye/.test(n)?mat('boy-eye',0xffffff,.3):/Head/.test(n)?mat('boy-head'):mat('boy-body');if(/hair/.test(n))m.castShadow=false}});
    hold.updateMatrixWorld(true);const h0=B.HeadTop_End||B.head_end,top=h0.getWorldPosition(v()).y,tall=kind=='man'?1.76:1.64,s=tall/top;inner.scale.multiplyScalar(s);hold.updateMatrixWorld(true);
    // remember the resting pose in body space, then drive each limb by direction
    const order=[];(function walk(b){order.push(b);b.children.forEach(c=>c.isBone&&walk(c))})(B.Hips);
    const rest=new Map(order.map(b=>[b,{w:b.getWorldQuaternion(qt()),l:b.quaternion.clone(),p:b.getWorldPosition(v()),d:qt(),W:qt()}]));
    const aim={},pair=(k,a,b)=>aim[B[a].uuid]={k:KEYS.indexOf(k)*3,d:rest.get(B[b]).p.clone().sub(rest.get(B[a]).p).normalize()};
    for(const[x,S]of[['l','Left'],['r','Right']]){pair(x+'a',S+'Arm',S+'ForeArm');pair(x+'f',S+'ForeArm',S+'Hand');pair(x+'l',S+'UpLeg',S+'Leg');pair(x+'s',S+'Leg',S+'Foot')}
    const spine=order.filter(b=>/^Spine/.test(b.name)),neck=order.filter(b=>/^[Nn]eck/.test(b.name)),base=rest.get(B.Hips),root=B.Hips.parent.getWorldQuaternion(qt()),ankle=Math.min(rest.get(B.LeftFoot).p.y,rest.get(B.RightFoot).p.y);
    for(const b of order){const f=b.name.match(/^(Left|Right)Hand(Index|Middle|Ring|Pinky)([123])/);if(f){const r=rest.get(b),q=qt().setFromAxisAngle(new T.Vector3(0,0,1),(f[1]=='Left'?-1:1)*.95);r.l.multiply(r.w.clone().invert().multiply(q).multiply(r.w))}}
    const st=stick();hold.add(st);const e=new T.Euler(),tq=qt(),td=v(),tt=v(),iq=qt(),hand=v(),el=v();
    const P={hold,inner,st,B,p:[0,0],y:0,gait:rnd()*6,cur:PO.idle.slice(),hand,
      apply(){const c=P.cur,L=KEYS.length*3,[lean,twist,side,hip,nod]=c.slice(L);
        for(const b of order){const r=rest.get(b),pr=rest.get(b.parent),a=aim[b.uuid],si=spine.indexOf(b),pw=pr?pr.W:root;
          if(b==B.Hips)r.d.setFromEuler(e.set(lean*.35,hip+twist*.25,0,'YXZ'));
          else if(si>=0){const f=(si+1)/spine.length;r.d.setFromEuler(e.set(lean*(.35+.65*f),hip+twist*(.25+.75*f),side*f,'YXZ'))}
          else if(neck.includes(b)||b==B.Head){tq.setFromEuler(e.set(nod+lean*.3,twist*.15,0,'YXZ'));r.d.copy(pr.d).slerp(tq,b==B.Head?1:.4)}
          else if(a){td.copy(a.d).applyQuaternion(pr.d);tt.set(c[a.k],c[a.k+1],c[a.k+2]).normalize();r.d.setFromUnitVectors(td,tt).multiply(pr.d)}
          else if(b==B.LeftFoot||b==B.RightFoot){tq.setFromEuler(e.set(0,hip,0));r.d.copy(pr.d).slerp(tq,.78)}
          else{r.d.copy(pr.d);b.quaternion.copy(r.l);r.W.copy(pw).multiply(r.l);continue}
          r.W.copy(r.d).multiply(r.w);b.quaternion.copy(iq.copy(pw).invert()).multiply(r.W)}
        inner.position.y=0;hold.updateMatrixWorld(true);
        inner.position.y=ankle-Math.min(B.LeftFoot.getWorldPosition(tt).y,B.RightFoot.getWorldPosition(td).y);
        hold.updateMatrixWorld(true);B.RightHand.getWorldPosition(hand);B.RightForeArm.getWorldPosition(el);hand.add(td.copy(hand).sub(el).setLength(.075));
        if(st.visible){const k=L-3;td.set(c[k],c[k+1],c[k+2]).normalize();st.quaternion.setFromUnitVectors(UP,tt.copy(td).negate());st.position.copy(hold.worldToLocal(tt.copy(hand))).addScaledVector(td,.34);st.scale.y=1;if(P.touch){const a=hold.worldToLocal(hand.clone()),b=hold.worldToLocal(new T.Vector3(...P.touch));const sl=Math.max(1,(a.distanceTo(b)+.06)/.9);td.copy(b).sub(a).normalize();st.scale.y=sl;st.position.copy(b).addScaledVector(td,-.45*sl);st.quaternion.setFromUnitVectors(UP,a.copy(td).negate())}}}};
    // the models face +z, the game's yaw 0 faces -z
    sc.add(hold);return P}
  const crew=[0,1].map(t=>[0,1,2].map(i=>person((i+t)%2?'boy':'man',t)));
  const ring=new T.Mesh(new T.RingGeometry(.55,.68,44),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));ring.rotation.x=-Math.PI/2;sc.add(ring);
  // aiming dots: the first part of the real flight path, longer with more force
  const ND=40,dotGeo=new T.BufferGeometry(),dotPos=new Float32Array(ND*3);dotGeo.setAttribute('position',new T.BufferAttribute(dotPos,3));
  const dots=new T.Points(dotGeo,new T.PointsMaterial({size:15*ren.getPixelRatio(),sizeAttenuation:false,transparent:true,depthTest:false,toneMapped:false,map:tex(32,32,x=>{x.beginPath();x.arc(16,16,12,0,7);x.fillStyle='rgba(60,28,10,.75)';x.fill();x.beginPath();x.arc(16,16,8.5,0,7);x.fillStyle='#fff';x.fill()})}));dots.frustumCulled=false;dots.renderOrder=5;sc.add(dots);
  const EMPTY={n:[0,0],team:0,f:[],seq:0};
  let lastKey='',lastQ=null;
  function point(shot,p){
    // the path is worked out again only when the aim or power really changes
    const key=[shot.k,shot.from[0].toFixed(2),shot.from[1].toFixed(2),shot.yaw.toFixed(3),shot.el.toFixed(3),shot.v.toFixed(2)].join();
    if(key!==lastKey){lastKey=key;lastQ=sim(shot,EMPTY).pts}
    const q=lastQ,top=Math.min(q.length-1,14+p*46),GAP=.5;let n=0,acc=0,want=GAP;
    for(let i=1;i<=Math.ceil(top)&&n<ND;i++){const a=q[i-1],b=q[i],f=i>top?top-(i-1):1,l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*f;
      while(acc+l>=want&&n<ND){const k=(want-acc)/l*f;dotPos.set([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],n*3);n++;want+=GAP}acc+=l}
    dotGeo.attributes.position.needsUpdate=true;dotGeo.setDrawRange(0,n)}
  // chalk lines marking the allowed front sector
  const chalk=[-1,1].map(()=>{const m=new T.Mesh(new T.PlaneGeometry(.045,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,toneMapped:false}));m.rotation.order='YXZ';sc.add(m);return m});
  // flight line: the exact path the physics gave
  const RAD=6,trail=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,toneMapped:false,depthWrite:false}));trail.frustumCulled=false;trail.visible=false;sc.add(trail);let segs=0,hop=0;
  line=r=>{hop=0;if(r.pts[0][1]<.2)kick(r.pts[0][0],r.pts[0][2],.9);segs=Math.min(260,Math.max(8,Math.ceil(r.pts.length/3)));const n=r.pts.length-1,at=t=>{const f=clamp(t,0,1)*n,i=Math.min(n-1,Math.floor(f)),k=f-i,a=r.pts[i],b=r.pts[i+1];return new T.Vector3(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k))};
    const pos=[],ix=[],t=v(),a=v(),b=v();let last=new T.Vector3(0,0,1);
    for(let i=0;i<=segs;i++){const p=at(i/segs);t.copy(at((i+.6)/segs)).sub(at((i-.6)/segs));if(t.lengthSq()<1e-9)t.copy(last);t.normalize();last=t.clone();a.crossVectors(t,Math.abs(t.y)>.95?new T.Vector3(1,0,0):UP).normalize();b.crossVectors(t,a);for(let j=0;j<RAD;j++){const u=j/RAD*6.283;pos.push(p.x+(a.x*Math.cos(u)+b.x*Math.sin(u))*.006,Math.max(.012,p.y+(a.y*Math.cos(u)+b.y*Math.sin(u))*.006),p.z+(a.z*Math.cos(u)+b.z*Math.sin(u))*.006);if(i<segs){const k=i*RAD,m=(j+1)%RAD;ix.push(k+j,k+RAD+j,k+m,k+m,k+RAD+j,k+RAD+m)}}}
    trail.geometry.dispose();trail.geometry=new T.BufferGeometry();trail.geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));trail.geometry.setIndex(ix)};
  const ray=new T.Raycaster();ground=(x,y)=>{ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const h=ray.intersectObject(floor)[0];return h?[h.point.x,h.point.z]:null};
  origin=()=>{const q=new T.Vector3(g.gp[0],g.ph=='throw'?HAND:.05,g.gp[1]).project(cam);return[(q.x+1)/2*innerWidth,(1-q.y)/2*innerHeight]};
  window.__gdOrigin=()=>origin();
  heading=(x,y)=>{ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);const d=ray.ray.direction,c=cam.position,t=d.y<-.012?-c.y/d.y:c.y/.012;return Math.atan2(c.x+d.x*t-g.gp[0],-(c.z+d.z*t-g.gp[1]))};
  const size=()=>{ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?62:50;cam.updateProjectionMatrix()};size();addEventListener('resize',size);

  const at=v(),want=v(),look=v(),fps={t:0,n:0};let last=clock(),prev='',knocked=false;
  function go(k,to,dt,face,sp,ps,rate=10,jump=30){
    const d=dist(k.p,to);if(d>jump)k.p=to.slice();const m=Math.min(dist(k.p,to),sp*dt),q=dist(k.p,to);if(q>.001)k.p=[k.p[0]+(to[0]-k.p[0])/q*m,k.p[1]+(to[1]-k.p[1])/q*m];
    const mv=dist(k.p,to)>.12,y=mv?Math.atan2(to[0]-k.p[0],-(to[1]-k.p[1])):face;k.y+=Math.atan2(Math.sin(y-k.y),Math.cos(y-k.y))*Math.min(1,dt*(mv?12:rate));
    k.gait+=dt*Math.min(sp,7)*2.05;k.cur=blend(k.cur,mv?stride(k.gait):ps,1-Math.exp(-dt*(mv?14:rate)));
    k.hold.position.set(k.p[0],0,k.p[1]);k.hold.rotation.y=Math.PI-k.y;k.apply()}
  function frame(){
    requestAnimationFrame(frame);const now=clock(),raw=now-last,dt=Math.min(.05,raw);last=now;
    if(raw<.5){fps.t+=raw;fps.n++;if(fps.t>2){const f=fps.n/fps.t;fps.t=fps.n=0;if(f<45&&PR>.85){PR=Math.max(.85,PR-.2);ren.setPixelRatio(PR);size();dots.material.size=15*PR}}}
    const home=!g,s=g||{n:[2,2],team:0,bi:0,gp:[0,0],ph:'home',k:'khutti',f:[]},bt=s.team,ft=1-bt,nf=s.n[ft],flying=run&&(s.ph=='fly'||s.ph=='out'),thr=s.ph=='throw'||(flying&&s.shot.k=='throw'),gp=s.gp,over=s.ph=='over';
    let gx=gp[0],gy=.03,gz=gp[1],spin=0,kI=0;
    if(home){view='home';if(!calm)yaw=Math.sin(now*.12)*.5}
    if(flying){kI=Math.min(run.pts.length-1,Math.floor((now-t0)/DT));[gx,gy,gz]=run.pts[kI];spin=run.turn[kI]}
    else if(s.k=='khutti'&&!thr)gy=.05;
    if(tapAt>=0&&now-tapAt>.63){tapAt=-1;pop=now;knock(760);kick(gp[0],gp[1],.6);paint()}
    if(pop>=0&&s.ph=='bat'){$('act').style.setProperty('--p',timing());gy=popY(popT());spin=end*popT()*15;if(gy<.03){gy=.03;pop=-1;send({t:'miss'})}}
    const w=now-swing,A=aimNow(),p=A.p,drawing=held>=0||!!drag,by=view=='bat'?A.yaw:lastBat,bd=dir(by),won=over&&s.sc[0]!=s.sc[1]?(s.sc[0]>s.sc[1]?0:1):-1;
    // batting side
    for(let i=0;i<3;i++){const k=crew[bt][i];k.hold.visible=i<s.n[bt];if(!k.hold.visible)continue;
      if(i==s.bi&&!over){
        const from=flying&&!thr?s.shot.from:gp,rt=[-bd[1],bd[0]],fw=s.k=='bug'?.62:.98,sd=s.k=='bug'?.74:.5,to=thr?[-2.3,1.2]:home?[-.35,.8]:[from[0]-bd[0]*fw-rt[0]*sd,from[1]-bd[1]*fw-rt[1]*sd];
        const bug=s.k=='bug',ps=s.ph=='out'?PO.sad:thr?PO.ready:w<.75&&!home?(bug?track(w,[0,PO.back],[.1,PO.hit],[.32,PO.thru],[.75,PO.thru]):track(w,[0,PO.load],[.11,PO.flick],[.75,PO.flick])):pop>=0?PO.back:drawing?blend(PO.low,PO.load,p):s.ph=='place'?PO.idle:PO.low;
        k.touch=null;
        if(!thr&&!home&&!flying&&pop<0&&w>.75&&s.ph=='bat'){const sc1=gul.scale.x*.068,x=tapAt>=0||bug?end*sc1:0,u=tapAt>=0?now-tapAt:0,up=tapAt>=0?(u<.5?ease(u/.5):1-ease(clamp((u-.5)/.13,0,1)))*.42:.02;k.touch=[gp[0]+rt[0]*x-bd[0]*.01,.05+up,gp[1]+rt[1]*x-bd[1]*.01]}
        k.st.visible=!thr;go(k,to,dt,thr?Math.atan2(gx-to[0],-(gz-to[1])):home?0:by,view=='bat'?60:6,ps,w<.4?45:12,view=='bat'?.6:30)}
      else{k.st.visible=false;go(k,over?[(i-1)*1.4-3,-3]:home?[1.5,2.6]:[-9+i*1.3,R-7],dt,over?Math.PI:home?-.5:0,6,won==bt?PO.joy:PO.idle)}}
    // fielding side; while the first hit is pending only far-off stand-ins are drawn, never the real spots
    const hide=secret();
    for(let i=0;i<3;i++){const k=crew[ft][i];k.hold.visible=i<nf;k.st.visible=false;if(i>=nf)continue;
      if(hide){go(k,[(i-(nf-1)/2)*7,-R+3],dt,Math.PI,6,PO.idle,10,1);continue}
      if(snap)k.p=(spots[i]||[0,-15]).slice();
      let to=home?[-3.2+i*6.2,-6-i*2.4]:over?[(i-1)*1.4+3,-3]:spots[i]||[0,-15],sp=7,ps=home||s.ph=='place'?(i==sel||home?PO.ready:PO.idle):over?(won==ft?PO.joy:PO.idle):PO.ready,f=over?Math.PI:Math.atan2(gx-to[0],-(gz-to[1])),rate=10,jump=30;
      if(thr&&i==s.thr){const y=flying?s.shot.yaw:A.yaw,d=dir(y),b=flying?s.shot.from:gp;to=[b[0]-d[0]*.55+d[1]*.42,b[1]-d[1]*.55-d[0]*.42];f=y;jump=view=='throw'?.5:30;sp=view=='throw'?60:5;
        ps=flying?track(w,[0,PO.wind],[.1,PO.rel],[.4,PO.done],[1.2,PO.idle]):drawing?blend(PO.ready,PO.wind,Math.min(1,.35+p*1.3)):pose({la:[.25,-1,.1],ra:[-.3,-.8,.35],rf:[0,.35,.9]});rate=flying?40:12}
      else if(flying&&!thr&&now-t0>.3){const c=run.caught||run.drop;
        if(c&&c.i==i){const e=run.pts[c.k],m=clamp((kI-36)/Math.max(1,c.k-36),0,1),q=spots[i],l=dist(q,[e[0],e[2]])||1,x=[e[0]-(e[0]-q[0])/l*.3,e[2]-(e[2]-q[1])/l*.3];to=[mix(q[0],x[0],m),mix(q[1],x[1],m)];sp=14;if(dist(k.p,to)>1)k.p=to.slice();if(m<.97)to=[mix(q[0],x[0],Math.min(1,m+.06)),mix(q[1],x[1],Math.min(1,m+.06))]}
        else if(!c){const e=run.rest,d=dist(to,e)||1,m=Math.min(Math.max(0,d-1),(now-t0-.3)*6,9);to=[to[0]+(e[0]-to[0])/d*m,to[1]+(e[1]-to[1])/d*m]}}
      const C=flying&&!thr&&(run.caught||run.drop);if(C&&C.i==i&&kI>=C.k-32&&kI<C.k+40){ps=PO.grab;rate=22}
      go(k,to,dt,f,sp,ps,rate,jump);
      if(flying&&!thr&&run.caught?.i==i&&kI==run.caught.k){gx=k.hand.x;gy=k.hand.y+.05;gz=k.hand.z}
      if(s.ph=='throw'&&i==s.thr){gx=k.hand.x;gy=k.hand.y;gz=k.hand.z}
      if(s.ph=='place'&&i==sel&&!home)ring.position.set(k.p[0],.025,k.p[1])}
    if(s.ph=='fly'&&run.drop&&!run.said&&kI>=run.drop.k){run.said=1;shout('Dropped!');const h=run;setTimeout(()=>{if(run==h&&g&&g.ph=='fly')shout('')},1100)}
    snap=false;ring.visible=s.ph=='place'&&mine();
    gul.position.set(gx,gy,gz);gul.rotation.set(Math.PI/2+spin,-(flying?s.shot.yaw:view=='bat'||view=='throw'?A.yaw:0)+Math.PI/2*(flying||pop>=0?0:1),0);
    if(!flying&&pop<0)gul.rotation.set(0,-(view=='bat'?A.yaw:0),Math.PI/2);
    gul.scale.setScalar(clamp(cam.position.distanceTo(gul.position)/(s.k=='bug'&&s.ph=='bat'?2:4.2),1,3.4));
    trail.visible=!!flying&&kI>2;if(trail.visible)trail.geometry.setDrawRange(0,Math.floor(kI/(run.pts.length-1)*segs)*RAD*6);
    // danda lying across the khutti: clear when near, faded out when far
    danda.visible=!!thr;if(thr){const fr=flying?s.shot.from:gp,a=Math.atan2(fr[0],-fr[1]),op=clamp((26-Math.hypot(cam.position.x,cam.position.z))/9,0,1),j=flying&&run.hit>0&&kI>=run.hit?now-(t0+run.hit*DT):0;danda.material.opacity=op;danda.visible=op>.02;danda.castShadow=op>.5;
      if(j&&!knocked){knocked=true;knock(430)}if(!j)knocked=false;const u=Math.min(j,.52);danda.rotation.set(Math.PI/2,0,a+Math.PI/2+u*7);danda.position.set(-Math.sin(a)*u*1.1,.055+Math.max(0,2.55*u-G*u*u/2),Math.cos(a)*u*1.1)}
    if(flying)while(hop<run.hops.length&&run.hops[hop][0]<=kI){const h=run.hops[hop++],e=run.pts[h[0]];kick(e[0],e[2],clamp(h[1]*.22,.5,1.8))}
    for(const d of dust){d.t+=dt;d.visible=d.t<1;if(d.visible){for(const[i,k]of['x','y','z'].entries())d.position[k]+=d.v[i]*dt;d.v=d.v.map(v=>v*(1-2.4*dt));d.scale.setScalar(d.f*(.25+d.t*.75));d.material.opacity=.75*(1-d.t)}}
    // arrow
    const wv=sway(),aiming=mine()&&(s.ph=='bat'||s.ph=='throw');dots.visible=aiming&&pop<0&&tapAt<0;
    if(dots.visible){const k=s.ph=='throw'?'throw':s.k;point({k,from:gp,h:k=='throw'?HAND:k=='bug'?.5:.08,yaw:A.yaw+wv[0],el:lift0(k,p)+wv[1],v:force(k,p)},p)}
    chalk.forEach((m,i)=>{m.visible=aiming;if(aiming){const a=mid+(i?LIM:-LIM),d=dir(a);let l=1;while(l<60&&Math.hypot(gp[0]+d[0]*l,gp[1]+d[1]*l)<R)l+=.5;m.scale.y=l;m.position.set(gp[0]+d[0]*(l/2+.35),.012,gp[1]+d[1]*(l/2+.35));m.rotation.set(-Math.PI/2,-a,0)}});
    marks.forEach((m,i)=>{const on=aiming&&s.ph=='bat'&&s.k=='bug'&&pop<0&&(i?-1:1)==end;m.material.color.setHex(on?0xffc91f:0xfff1c4)});
    // camera
    const y=dir(yaw),rt=[-y[1],y[0]];let hard=prev!=view;
    if(view=='home'){const n=cam.aspect<1;want.set(y[0]*-(n?5.4:4.6)+.6,1.75,y[1]*-(n?5.4:4.6));look.set(n?0:-1.5*y[1]*-1,n?.1:.75,n?-1:-1);hard=true}
    else if(view=='orbit'){const c=Math.cos(pit)*zoom;want.set(gp[0]-y[0]*c,Math.sin(pit)*zoom+.4,gp[1]-y[1]*c);look.set(gp[0],.6,gp[1])}
    else if(view=='bat'){const n=cam.aspect<1,c=(n?4.6:3.9)-(s.k=='bug'?.9:0),o=n?.35:.85,q=n?-.35:.35;want.set(gp[0]-y[0]*c+rt[0]*o,2.5,gp[1]-y[1]*c+rt[1]*o);look.set(gp[0]+y[0]*4+rt[0]*q,.05+pit*1.1,gp[1]+y[1]*4+rt[1]*q);hard=true}
    else if(view=='throw'){const c=3.7;want.set(gp[0]-y[0]*c+rt[0]*.7,3.05,gp[1]-y[1]*c+rt[1]*.7);look.set(gp[0]+y[0]*6,1+pit*2.2,gp[1]+y[1]*6);hard=true}
    else if(run){const d=dir(s.shot.yaw),b=thr?3.6:5.2,q=[-d[1],d[0]],sd=thr?1.3:2.6;want.set(gx-d[0]*b+q[0]*sd,Math.max(1.25,gy*.75+(thr?.9:1.5)),gz-d[1]*b+q[1]*sd);look.set(gx,Math.max(.4,gy),gz);hard=false}
    if(hard){cam.position.copy(want);at.copy(look)}else{cam.position.lerp(want,1-Math.exp(-dt*(view=='orbit'?14:4.5)));at.lerp(look,1-Math.exp(-dt*12))}
    cam.lookAt(at);prev=view;
    const cx=view=='fly'?gx:gp[0],cz=view=='fly'?gz:gp[1];sun.target.position.set(cx,0,cz);sun.position.set(cx+30,34,cz+22);
    ren.render(sc,cam);
  }
  frame();
}

/* ---------- loading ---------- */
const PICS=['man-red','man-blue','boy-top','boy-bottom','boy-head','boy-body','boy-shoes','boy-eye','boy-hair'].map(n=>n+'.jpg');
async function load(){
  if(!T?.GLTFLoader||!T.SkeletonUtils)throw Error('library');
  if(window.ASSETS){const o={...window.ASSETS};for(const n of['man','boy'])o[n]=(await new Promise((y,x)=>new T.GLTFLoader().parse(o[n],'',y,x))).scene;return o}
  const out={},SIZE=3925317;let got=0;
  const grab=async n=>{const r=await fetch(n);if(!r.ok)throw Error(n);const rd=r.body.getReader(),a=[];for(;;){const{done,value}=await rd.read();if(done)break;a.push(value);got+=value.length;$('one').textContent=`Loading players ${Math.min(99,Math.round(got/SIZE*100))}%`}return new Blob(a,n.endsWith('jpg')?{type:'image/jpeg'}:{})};
  await Promise.all([...PICS.map(async n=>{out[n]=URL.createObjectURL(await grab(n))}),...['man','boy'].map(async n=>{const t=await(await grab(n+'.gltf.json')).text();out[n]=(await new Promise((y,x)=>new T.GLTFLoader().parse(t,'',y,x))).scene})]);
  return out;
}
const start=async d=>{
  if(Array.isArray(d?.opt?.n)&&Array.isArray(d.opt.names)){Object.assign(opt,d.opt);menu()}
  try{world(await load())}catch(e){console.error(e);$('one').textContent='Could not load, reload the page';return}
  $('one').disabled=false;$('one').textContent='Play';
  if(Array.isArray(d?.g?.n)){g=d.g;if(g.ph=='fly'||g.ph=='out')Object.assign(g,{gp:[0,0],ph:'place',k:'khutti',left:g.b,f:spread(g.n[1-g.team])});enter()}};
window.claude?.hot?.snapshot(()=>({g,opt}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
