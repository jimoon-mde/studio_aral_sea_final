// === Aral ABM — TXT GeoJSON loaders, per-country flows, rivers→lake inflow, lake→country outflow ===
// Professional Web Application Integration
// Files expected (put in sketch files or assets/):
//   aral.txt, KAZ_b.txt, UZB_b.txt, TKM_b.txt, KGZ_b.txt, TJK_b.txt, AFG_b.txt
// Each .txt is a valid GeoJSON (Feature/FeatureCollection/Polygon/MultiPolygon).

// -------------------- CONFIG --------------------
const BOUNDS = { lonMin: 52, lonMax: 78, latMin: 32, latMax: 52 };
const ARAL_CENTER = { lon: 60.0, lat: 45.0 };

const COUNTRY_LIST = [
  { iso:'KAZ', name:'Kazakhstan', util:'Biodiversity' },
  { iso:'UZB', name:'Uzbekistan', util:'Cotton' },
  { iso:'TKM', name:'Turkmenistan', util:'Canals' },
  { iso:'KGZ', name:'Kyrgyzstan', util:'Hydro' },
  { iso:'TJK', name:'Tajikistan', util:'Hydro' },
  { iso:'AFG', name:'Afghanistan', util:'Canals' }
];

// candidate base names (.txt only; also tries assets/)
const COUNTRY_BASES = { KAZ:['KAZ_b'], UZB:['UZB_b'], TKM:['TKM_b'], KGZ:['KGS_b'], TJK:['TJK_b'], AFG:['AFG_b'] };
const ARAL_BASES = ['aral'];
const PREFIX = ['', 'assets/'];

// fallback simple rectangles
const FB_POLYS = {
  KAZ: [[55,43],[74,43],[74,52],[55,52],[55,43]],
  UZB: [[56,37],[68,37],[68,46],[56,46],[56,37]],
  TKM: [[52,35],[66,35],[66,42],[52,42],[52,35]],
  KGZ: [[69,39],[75,39],[75,43],[69,43],[69,39]],
  TJK: [[67,36],[71,36],[71,40],[67,40],[67,36]],
  AFG: [[60,32],[74,32],[74,38],[60,38],[60,32]]
};
const FB_CENTROIDS = { KAZ:[64.5,47.5], UZB:[62.0,41.5], TKM:[59.5,38.5], KGZ:[72.0,41.0], TJK:[69.0,38.0], AFG:[67.0,35.0] };

// fallback Aral ring (coarse)
const ARAL_FALLBACK_RING = [
  [58.2,46.8],[58.8,46.9],[59.4,47.0],[60.0,47.1],[60.6,47.0],
  [61.2,46.8],[61.8,46.5],[62.3,46.1],[62.7,45.6],[63.0,45.0],
  [63.2,44.3],[63.3,43.6],[63.2,42.9],[63.0,42.2],[62.6,41.6],
  [62.1,41.1],[61.5,40.7],[60.8,40.4],[60.0,40.2],[59.2,40.1],
  [58.4,40.2],[57.6,40.4],[56.9,40.7],[56.3,41.1],[55.8,41.6],
  [55.4,42.2],[55.2,42.9],[55.1,43.6],[55.2,44.3],[55.4,45.0],
  [55.7,45.6],[56.1,46.1],[56.6,46.5],[57.2,46.8],[58.2,46.8]
];

// rivers (ordered to cross borders correctly)
const SYR_DARYA = [
  [74.4,42.9],[72.9,43.0],[71.8,43.1],[70.5,43.3],[69.3,43.6],[68.4,43.9],
  [67.4,44.2],[66.6,44.6],[65.6,45.0],[64.7,45.4],[63.8,45.7],[63.2,45.8],
  [62.5,45.8],[61.9,45.7],[61.2,45.7],[60.4,45.6]
];
const AMU_DARYA = [
  [73.0,37.5],[71.5,37.8],[69.8,37.9],[68.8,38.3],[67.9,38.7],[67.1,39.1],
  [66.0,39.5],[65.2,40.0],[64.6,41.0],[64.1,41.8],[63.7,42.6],[63.0,43.6],
  [62.4,44.2],[61.9,44.6],[61.2,44.8],[60.8,44.6],[60.4,44.8],[60.2,45.0]
];

// unified country colors (avoid blue)
const COUNTRY_COLOR = {
  KAZ:'#62676B', UZB:'#AABF56', TKM:'#0A7373', KGZ:'#EDAA25', TJK:'#FF0060', AFG:'#E5E3D6'
};

// -------------------- STATE --------------------
let ARAL_RINGS_LL = [];
let countryShapes = {}; // iso -> MultiPolygon
let centroids = [];
let usedFallback = false;
let loading = true;
let running = true;

const Strategy = { C:1, D:0, AUTO:2 };

let agents = []; // { iso,name,s,payoff,intake }
let W=2100, W0=2100, Wmax=4200, t=0, hist=[];
const MAX_HIST=400;

let sliders={}, checks={}, buttons={};
let inflowParticles=[], outflowParticles=[];
const MAX_PARTICLES=6000;
let utilEMA={};
let UI_BOTTOM = 320; // computed after building UI

// -------------------- UI help (tooltips) --------------------
const HELP = {
  Q:'강 유입량 (Syr/Amu→Aral). 커질수록 inflow 파티클 증가',
  E:'증발량. 커질수록 호수 수위 감소',
  coopB:'협력 보너스(이득) — 협력자의 페이오프에 가산',
  defP:'비협력 페널티 — 비협력자의 페이오프에서 감산',
  c:'협력 기본 채취량',
  d:'비협력 기본 채취량',
  kappa:'협력 비용',
  lambda:'희소성(물부족) 패널티 민감도',
  beta:'선택 강도(모방 강도)',
  mu:'돌연변이율',
  Wmax:'호수 상한 (넘치면 자동 증발/클램프)',
  W0:'초기 수위',
  showBorders:'국경 표시 on/off',
  showRivers:'강 경로 표시 on/off',
  showRadius:'호수 중심 반경 링 on/off',
  moveTri:'아웃플로 삼각형 에이전트 이동 on/off',
  isoView:'지도를 아이소메트릭 시점으로 보기'
};

// -------------------- p5 lifecycle --------------------
function setup(){
  // Create canvas and attach to container
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-container');
  
  pixelDensity(1); 
  noSmooth();
  textFont('Helvetica, Arial, sans-serif');

  loadAllGeo();
  initUI();
  resetSim();
  
  // Hide loading screen after setup
  setTimeout(() => {
    if (window.hideLoadingScreen) {
      window.hideLoadingScreen();
    }
  }, 1000);
}

function windowResized(){ 
  resizeCanvas(windowWidth, windowHeight); 
  pixelDensity(1); 
  noSmooth(); 
}

// -------------------- TXT loaders --------------------
function loadStringsJSON(path, onOk, onFail){
  loadStrings(path,(arr)=>{
    try{ const obj=JSON.parse(arr.join('\n')); onOk&&onOk(obj); }
    catch(e){ onFail&&onFail(e); }
  }, ()=> onFail&&onFail('load-fail'));
}

function tryLoadTxt(base, onOk, onFail){
  const paths=[`${base}.txt`, `assets/${base}.txt`];
  let i=0; const next=()=>{ if(i>=paths.length){ onFail&&onFail(); return; } loadStringsJSON(paths[i++], onOk, next); }; next();
}

function loadAllGeo(){
  loading=true;
  tryLoadTxt(ARAL_BASES[0], (obj)=>{
    const rings=toRings(obj); rings.sort((a,b)=>Math.abs(ringArea(b))-Math.abs(ringArea(a)));
    ARAL_RINGS_LL = rings.length? [rings[0]] : [ARAL_FALLBACK_RING];
    loadCountries(()=>{ loading=false; },()=>{ applyFallbackCountries(); loading=false; });
  }, ()=>{
    ARAL_RINGS_LL=[ARAL_FALLBACK_RING];
    loadCountries(()=>{ loading=false; },()=>{ applyFallbackCountries(); loading=false; });
  });
}

function loadCountries(done, fail){
  countryShapes={}; centroids=[]; usedFallback=false;
  let remain=COUNTRY_LIST.length;
  const finish=()=>{ if(--remain===0) done&&done(); };

  for(const c of COUNTRY_LIST){
    tryLoadTxt((COUNTRY_BASES[c.iso]||[c.iso])[0], (obj)=>{
      const g=geomFromAny(obj);
      if(g){
        countryShapes[c.iso]=g;
        const ctr=centroidFromMultiPolygon(g)||FB_CENTROIDS[c.iso];
        centroids.push({iso:c.iso,name:c.name,lon:ctr[0],lat:ctr[1]});
      }else{ usedFallback=true; useFallbackOne(c); }
      finish();
    }, ()=>{ usedFallback=true; useFallbackOne(c); finish(); });
  }
  function useFallbackOne(c){
    countryShapes[c.iso]=toFeature(FB_POLYS[c.iso]);
    const [lon,lat]=FB_CENTROIDS[c.iso]; centroids.push({iso:c.iso,name:c.name,lon,lat});
  }
}

function applyFallbackCountries(){
  usedFallback=true; countryShapes={}; centroids=[];
  for(const c of COUNTRY_LIST){
    countryShapes[c.iso]=toFeature(FB_POLYS[c.iso]);
    const [lon,lat]=FB_CENTROIDS[c.iso]; centroids.push({iso:c.iso,name:c.name,lon,lat});
  }
}

// -------------------- UI --------------------
function addSlider(label,key,min,max,val,step,y,tip){
  const s=createSlider(min,max,val,step); s.position(16,y); s.style('width','220px'); if(tip) s.attribute('title',tip);
  const l=createDiv(`${label}: <span id="${key}_v">${val}</span>`); l.position(250,y-6); l.style('color','#c9d4ea'); l.style('font-size','12px'); if(tip) l.attribute('title',tip);
  sliders[key]=s; return s;
}

function addCheck(label,key,val,y,tip){ 
  const c=createCheckbox(label,val); c.position(16,y); c.style('color','#c9d4ea'); if(tip) c.attribute('title',tip); checks[key]=c; return c; 
}

function addSelect(label,key,opts,def,y,tip){
  const l=createDiv(`${label}:`).position(16,y-10).style('color','#c9d4ea').style('font-size','12px'); if(tip) l.attribute('title',tip);
  const s=createSelect(); s.position(120,y-14); for(const o of opts) s.option(o); s.selected(def); if(tip) s.attribute('title',tip);
  sliders[key]=s; return s;
}

function updateUIBadges(){ 
  for(const k in sliders){ 
    const el=document.getElementById(`${k}_v`); 
    if(el && typeof sliders[k].value==='function') el.textContent=sliders[k].value(); 
  } 
}

function initUI(){
  let y=16;
  addSlider('Q (inflow)','Q',0,300,140,1,y,HELP.Q); y+=26;
  addSlider('E (evap)','E',0,300,110,1,y,HELP.E); y+=26;
  addSlider('Coop benefit','coopB',0,80,16,1,y,HELP.coopB); y+=26;
  addSlider('Defect penalty','defP',0,80,12,1,y,HELP.defP); y+=26;
  addSlider('c (coop take)','c',0,120,22,1,y,HELP.c); y+=26;
  addSlider('d (defect take)','d',0,160,58,1,y,HELP.d); y+=26;
  addSlider('κ (coop cost)','kappa',0,80,10,1,y,HELP.kappa); y+=26;
  addSlider('λ (scarcity)','lambda',0,4,1.2,0.1,y,HELP.lambda); y+=26;
  addSlider('β (selection)','beta',0,6,1.8,0.1,y,HELP.beta); y+=26;
  addSlider('μ (mutation)','mu',0,0.2,0.02,0.005,y,HELP.mu); y+=26;
  addSlider('Wmax','Wmax',1000,8000,4200,100,y,HELP.Wmax); y+=26;
  addSlider('W0','W0',500,6000,2100,50,y,HELP.W0); y+=12;

  const opts=['Auto','Coop','Defect'];
  for(const c of COUNTRY_LIST){
    addSelect(`${c.name} strat`,`sel_${c.iso}`,opts,'Auto',y,'전략 고정/자동'); 
    addSlider(`${c.iso} out weight`,`out_${c.iso}`,0,4,1.6,0.1,y+18,'이 나라로 빠지는 유량 가중치');
    y+=44;
  }

  y+=2;
  addCheck('Show borders','showBorders',true,y,HELP.showBorders); y+=22;
  addCheck('Show rivers','showRivers',true,y,HELP.showRivers); y+=22;
  addCheck('Show radius ring','showRadius',true,y,HELP.showRadius); y+=22;
  addCheck('Move outflow triangles','moveTri',true,y,HELP.moveTri); y+=22;
  addCheck('Isometric view','isoView',false,y,HELP.isoView); y+=6;

  buttons.pause=createButton('Pause/Run'); buttons.pause.position(16,y+18); buttons.pause.mousePressed(()=> running=!running );
  buttons.step=createButton('Step'); buttons.step.position(110,y+18); buttons.step.mousePressed(()=>{ if(!running) stepOnce(); });
  buttons.reset=createButton('Reset'); buttons.reset.position(170,y+18); buttons.reset.mousePressed(resetSim);

  // bottom of UI controls
  UI_BOTTOM = (y+18) + 28;

  for(const c of COUNTRY_LIST){ utilEMA[c.iso]=0; }
}

// -------------------- SIM --------------------
function resetSim(){
  W0=float(sliders.W0.value()); Wmax=float(sliders.Wmax.value()); W=W0;
  agents = COUNTRY_LIST.map(c=>({ iso:c.iso, name:c.name, s:Strategy.AUTO, payoff:0, intake:0 }));
  t=0; hist=[]; inflowParticles=[]; outflowParticles=[];
}

function scarcityPenalty(_W){
  const lambda=float(sliders.lambda.value());
  const x=constrain((0.6*W0 - _W)/(0.6*W0),0,1);
  return lambda*(1+4*x*x);
}

function stepOnce(){
  t++;
  const Q=float(sliders.Q.value()), E=float(sliders.E.value());
  const cTake=float(sliders.c.value()), dTake=float(sliders.d.value());
  const coopB=float(sliders.coopB.value()), defP=float(sliders.defP.value());
  const kappa=float(sliders.kappa.value());

  // inflow from rivers
  spawnInflowFromRivers(Q); W += Q;

  // evaporation & clamp
  W -= E; if(W>Wmax) W=Wmax; if(W<0) W=0;

  // strategies from UI
  for(const a of agents){
    const sel=sliders[`sel_${a.iso}`].value();
    a.s = (sel==='Coop')? Strategy.C : (sel==='Defect'? Strategy.D : Strategy.AUTO);
  }

  // per-country demand & extraction
  let perDemand={}; let totalExtraction=0;
  for(const a of agents){
    const outW=float(sliders[`out_${a.iso}`].value());
    const sEff = (a.s===Strategy.AUTO)? Strategy.C : a.s;
    const base=(sEff===Strategy.C? cTake : dTake);
    perDemand[a.iso]=max(0, base*outW);
    totalExtraction += perDemand[a.iso];
  }
  W = max(0, W - totalExtraction);

  // payoff (coop benefit / defect penalty explicitly)
  const pen=scarcityPenalty(W);
  for(const a of agents){
    const sNow=(a.s===Strategy.AUTO)? Strategy.C : a.s;
    const base=(sNow===Strategy.C? cTake : dTake);
    const bonus=(sNow===Strategy.C? coopB : -defP);
    const cost =(sNow===Strategy.C? kappa : 0);
    a.payoff = (base + bonus) - cost - pen;
  }

  // pseudo evolution for AUTO
  const beta=float(sliders.beta.value()), mu=float(sliders.mu.value());
  const newS=[];
  for(let i=0;i<agents.length;i++){
    const A=agents[i]; if(A.s!==Strategy.AUTO){ newS[i]=A.s; continue; }
    const j=(i+1+int(random(agents.length-1)))%agents.length;
    const B=agents[j];
    const p=1/(1+Math.exp(-beta*(B.payoff - A.payoff)));
    let sC = (random()<p)? (B.s===Strategy.AUTO? Strategy.C:B.s) : Strategy.C;
    if(random()<mu) sC = (sC===Strategy.C)? Strategy.D : Strategy.C;
    newS[i]=sC;
  }
  for(let i=0;i<agents.length;i++){ if(agents[i].s===Strategy.AUTO) agents[i].s=newS[i]; }

  // visualize outflow particles
  emitOutflowParticles(perDemand);

  // utilization EMA (0..1)
  for(const iso in perDemand){
    const denom = (dTake*4+1e-6);
    const v = constrain(perDemand[iso]/denom,0,1);
    utilEMA[iso] = lerp(utilEMA[iso]||0, v, 0.15);
  }

  hist.push(W); if(hist.length>MAX_HIST) hist.shift();
}

// -------------------- Particles --------------------
class InflowParticle{
  constructor(x,y,tx,ty){ this.x=x; this.y=y; this.tx=tx; this.ty=ty; this.life=400; this.speed=1.7; }
  update(){ const dx=this.tx-this.x, dy=this.ty-this.y; const d=max(0.001,Math.hypot(dx,dy));
    this.x+=(dx/d)*this.speed; this.y+=(dy/d)*this.speed; if(d<2){ this.life=0; } this.life--; }
  draw(){ noStroke(); fill(120,170,255,180); circle(this.x|0,this.y|0,3); }
  dead(){ return this.life<=0; }
}

function pickSegment(path){ const i=int(random(path.length-1)); const a=path[i], b=path[i+1]; const [ax,ay]=P(a[0],a[1]); const [bx,by]=P(b[0],b[1]); return [ax,ay,bx,by]; }
function jitterOnSegment(seg){ const [ax,ay,bx,by]=seg; const t=random(0.2,0.9); return [lerp(ax,bx,t)+random(-2,2), lerp(ay,by,t)+random(-2,2)]; }

function spawnInflowFromRivers(Q){
  if(ARAL_RINGS_LL.length===0) return;
  const [ax,ay]=P(ARAL_CENTER.lon, ARAL_CENTER.lat);
  const nS = floor(map(Q,0,300,1,12));
  const nA = floor(map(Q,0,300,1,12));
  for(let i=0;i<nS;i++){ const [x,y]=jitterOnSegment(pickSegment(SYR_DARYA)); inflowParticles.push(new InflowParticle(x,y,ax,ay)); }
  for(let i=0;i<nA;i++){ const [x,y]=jitterOnSegment(pickSegment(AMU_DARYA)); inflowParticles.push(new InflowParticle(x,y,ax,ay)); }
}

class OutflowParticle{
  constructor(x,y,iso){ this.x=x; this.y=y; this.iso=iso; this.speed=1.5; this.life=1200; this.size=1.5; }
  update(){
    if(!checks.moveTri.checked()) return; // 이동 토글
    const dest=centroids.find(c=>c.iso===this.iso);
    const [tx,ty]=dest?P(dest.lon,dest.lat):P(ARAL_CENTER.lon,ARAL_CENTER.lat);
    const dx=tx-this.x, dy=ty-this.y; const d=max(0.001,Math.hypot(dx,dy));
    const sp=this.speed + map(d,0,600,0,1.6);
    this.x+=(dx/d)*sp; this.y+=(dy/d)*sp;
    if(d<6){ this.x=tx; this.y=ty; this.life=0; }
    this.life--;
  }
  draw(){
    const col = COUNTRY_COLOR[this.iso] || '#dddddd';
    push(); noStroke(); fill(col);
    const dest=centroids.find(c=>c.iso===this.iso); const [tx,ty]=dest?P(dest.lon,dest.lat):[this.x+1,this.y];
    const ang=atan2(ty-this.y, tx-this.x);
    translate(this.x,this.y); rotate(ang);
    triangle(-this.size*0.6,this.size*0.6,-this.size*0.6,-this.size*0.6,this.size*0.9,0);
    pop();
  }
  dead(){ return this.life<=0; }
}

function emitOutflowParticles(perDemand){
  if(ARAL_RINGS_LL.length===0 || W<=0) return;
  for(const a of agents){
    const want=perDemand[a.iso]||0;
    const n = constrain(floor(want/3), 0, 40);
    for(let i=0;i<n;i++){
      const spawn = randomPointInAral(); if(!spawn) break;
      const [sx,sy]=spawn;
      if(outflowParticles.length>MAX_PARTICLES) outflowParticles.shift();
      outflowParticles.push(new OutflowParticle(sx+random(-6,6), sy+random(-6,6), a.iso));
      W = max(0, W - 0.08);
    }
  }
}

// -------------------- DRAW --------------------
function draw(){
  background('#0b1220');
  updateUIBadges();
  if(running && !loading) stepOnce();
  renderScene();

  // update/draw particles
  for(let i=inflowParticles.length-1;i>=0;i--){ const p=inflowParticles[i]; p.update(); p.draw(); if(p.dead()) inflowParticles.splice(i,1); }
  for(let i=outflowParticles.length-1;i>=0;i--){ const p=outflowParticles[i]; p.update(); p.draw(); if(p.dead()) outflowParticles.splice(i,1); }
}

function renderScene(){
  const mv=mapViewport();
  // frame
  push(); noFill(); stroke('#1f2a44'); rect(mv.x-6,mv.y-6,mv.w+12,mv.h+12,12); pop();

  // borders
  if(checks.showBorders.checked()){
    for(const c of COUNTRY_LIST){ const g=countryShapes[c.iso]; if(g) drawCountryMultiPolygon(g,c.iso); else drawCountryFallback(c.iso); }
  }else{
    for(const c of COUNTRY_LIST) drawCountryFallback(c.iso);
  }

  // rivers
  if(checks.showRivers.checked()){
    drawRiverPath(SYR_DARYA,'#77b7ff',2.2);
    drawRiverPath(AMU_DARYA,'#7de0ff',2.2);
  }

  // aral (base + shrink overlay)
  drawAralSeaBoundaryDouble();

  if(checks.showRadius.checked()){
    const [lx,ly]=P(ARAL_CENTER.lon,ARAL_CENTER.lat);
    const sc = map(Math.sqrt(W),0,Math.sqrt(Wmax),6, Math.min(mv.w,mv.h)*0.20);
    noFill(); stroke(255,60); circle(lx,ly,sc*1.6);
  }

  drawCountryLabels();

  // utilization panels (2 columns) — below UI, above history
  drawUtilizationPanels(UI_BOTTOM + 22);

  drawWaterLevelBar();
  drawWaterHistory();

  // HUD
  push(); noStroke(); fill('#a2b4d6'); textSize(12);
  text(`W=${nf(W,1,1)}  t=${t}${loading?'  (loading...)':''}${usedFallback?'  (fallback borders/lake)':''}`, 16, height-10);
  pop();
}

// -------------------- VIS HELPERS --------------------
function drawCountryMultiPolygon(geom, iso){
  if(!geom||geom.type!=='MultiPolygon'||!geom.coordinates) return;
  const col = COUNTRY_COLOR[iso] || '#dddddd';
  const fillCol = color(col); fillCol.setAlpha(42);
  const strokeCol = color(col); strokeCol.setAlpha(215);
  push();
  for(const poly of geom.coordinates){
    const ring=poly&&poly[0]; if(!ring||ring.length<3) continue;
    noStroke(); fill(fillCol);
    beginShape(); for(const ll of ring){ const [x,y]=P(ll[0],ll[1]); vertex(x,y);} endShape(CLOSE);
    noFill(); stroke(strokeCol);
    beginShape(); for(const ll of ring){ const [x,y]=P(ll[0],ll[1]); vertex(x,y);} endShape(CLOSE);
  }
  pop();
}

function drawCountryFallback(iso){
  const ring=FB_POLYS[iso]; if(!ring) return;
  const col = COUNTRY_COLOR[iso] || '#dddddd';
  const fillCol = color(col); fillCol.setAlpha(26);
  const strokeCol = color(col); strokeCol.setAlpha(170);
  push(); noStroke(); fill(fillCol);
  beginShape(); for(const [lon,lat] of ring){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(CLOSE);
  noFill(); stroke(strokeCol); beginShape(); for(const [lon,lat] of ring){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(CLOSE); pop();
}

function drawCountryLabels(){
  push(); noStroke(); fill('#c9d4ea'); textSize(11); textAlign(CENTER,BOTTOM);
  for(const c of centroids){ const [x,y]=P(c.lon,c.lat); text(c.name, x, y-6); }
  pop();
}

function drawRiverPath(pathLL,col,sw){
  push(); noFill(); stroke(col); strokeWeight(sw||2);
  beginShape(); for(const [lon,lat] of pathLL){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(); pop();
}

function drawAralSeaBoundaryDouble(){
  if(ARAL_RINGS_LL.length===0) return; const ring=ARAL_RINGS_LL[0];
  // base
  push(); noSmooth();
  const f=constrain(W/Wmax,0,1), baseColor=lerpColor(color(100,150,255,110), color(150,200,255,160), f);
  noStroke(); fill(baseColor); beginShape(); for(const [lon,lat] of ring){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(CLOSE);
  noFill(); stroke('#4a9eff'); strokeWeight(2); beginShape(); for(const [lon,lat] of ring){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(CLOSE); pop();
  // inner shrink overlay: factor=f (0→점수렴, 1→경계)
  const factor=f;
  if(factor<=0.002){
    const [cx,cy]=P(ARAL_CENTER.lon,ARAL_CENTER.lat);
    noStroke(); fill(255,80,80,160); circle(cx,cy,4); // 점 표현
    return;
  }
  const inner=shrinkRingTowardCenter(ring,ARAL_CENTER,factor);
  const shrinkCol = lerpColor(color(70,140,255,90), color(255,70,70,150), 1-f); // f 작을수록 붉게
  push(); noStroke(); fill(shrinkCol);
  beginShape(); for(const [lon,lat] of inner){ const [x,y]=P(lon,lat); vertex(x,y);} endShape(CLOSE);
  pop();
}

function drawWaterLevelBar(){
  const h=height*0.7, w=16, x=width-28, y=(height-h)/2;
  noFill(); stroke('#2a385c'); rect(x,y,w,h,8);
  const f=constrain(W/Wmax,0,1); const fillH=max(0,h*f-4); noStroke();
  const c=lerpColor(color('#6fb6ff'), color('#bfe0ff'), f);
  fill(c); rect(x+2, y+h-fillH-2, w-4, fillH, 6);
  fill('#c9d4ea'); noStroke(); textSize(12); textAlign(RIGHT,BOTTOM);
  text('W', x-6, y+h-fillH-6);
}

function drawWaterHistory(){
  const sx=20, sy=height-54, sw=320, sh=32;
  noFill(); stroke('#2f79ff');
  beginShape();
  for(let i=0;i<hist.length;i++){
    const x=sx+i*(sw/max(1,MAX_HIST-1));
    const y=sy - map(hist[i],0,Wmax,0,sh);
    vertex(x,y);
  }
  endShape();
  stroke(255,40); line(sx,sy,sx+sw,sy);
  noStroke(); fill('#a2b4d6'); textSize(12); textAlign(LEFT,TOP);
  text('Water history', sx, sy-sh-14);
}

function drawUtilizationPanels(topY){
  // two columns, label above bar (no overlap)
  const x0=16, y0=topY; const barW=200, barH=10;
  const colGap=40, rowGap=26, labelGap=12;
  const cols=2;
  push(); textSize(12); noStroke();
  for(let i=0;i<COUNTRY_LIST.length;i++){
    const c=COUNTRY_LIST[i];
    const col=i%cols, row=int(i/cols);
    const x=x0 + col*(barW + colGap);
    const y=y0 + row*(barH + labelGap + rowGap);
    const v=constrain(utilEMA[c.iso]||0,0,1);
    // label line
    fill('#c9d4ea'); textAlign(LEFT,BOTTOM);
    text(`${c.name} — ${c.util}`, x, y);
    // bar
    noFill(); stroke('#334467'); rect(x, y+4, barW, barH, 4);
    noStroke(); fill(COUNTRY_COLOR[c.iso]||'#ddd'); rect(x+1, y+5, (barW-2)*v, barH-2, 3);
  }
  pop();
}

// -------------------- GEO / MATH --------------------
function toRings(g){
  if(!g) return [];
  if(g.type==='Feature') return toRings(g.geometry);
  if(g.type==='FeatureCollection'){ let out=[]; for(const f of (g.features||[])) out=out.concat(toRings(f)); return out; }
  if(g.type==='GeometryCollection'){ let out=[]; for(const gm of (g.geometries||[])) out=out.concat(toRings(gm)); return out; }
  if(g.type==='Polygon') return [g.coordinates[0]];
  if(g.type==='MultiPolygon') return g.coordinates.map(p=>p[0]);
  return [];
}

function geomFromAny(obj){
  if(!obj) return null;
  if(obj.type==='Feature') return geomFromAny(obj.geometry);
  if(obj.type==='FeatureCollection'){ const list=(obj.features||[]).map(f=>geomFromAny(f)).filter(Boolean); return mergeMulti(list); }
  if(obj.type==='GeometryCollection'){ const list=(obj.geometries||[]).map(g=>geomFromAny(g)).filter(Boolean); return mergeMulti(list); }
  if(obj.type==='Polygon') return { type:'MultiPolygon', coordinates:[obj.coordinates] };
  if(obj.type==='MultiPolygon') return { type:'MultiPolygon', coordinates: obj.coordinates };
  return null;
}

function mergeMulti(list){ const coords=[]; for(const g of list){ if(g&&g.type==='MultiPolygon'&&Array.isArray(g.coordinates)) coords.push(...g.coordinates); } if(!coords.length) return null; return { type:'MultiPolygon', coordinates: coords }; }

function centroidFromMultiPolygon(geom){
  if(!geom||geom.type!=='MultiPolygon'||!geom.coordinates) return null;
  let A=0,Cx=0,Cy=0; let found=false;
  for(const poly of geom.coordinates){
    const ring=poly&&poly[0]; if(!ring||ring.length<3) continue; found=true;
    for(let i=0;i<ring.length-1;i++){
      const x1=ring[i][0],y1=ring[i][1],x2=ring[i+1][0],y2=ring[i+1][1];
      const a=x1*y2 - x2*y1; A+=a; Cx+=(x1+x2)*a; Cy+=(y1+y2)*a;
    }
  }
  if(!found||Math.abs(A)<1e-9) return null; return [Cx/(3*A), Cy/(3*A)];
}

function toFeature(ring){ return { type:'MultiPolygon', coordinates: [ [ ring ] ] }; }

function isPointInPolygon(point, ring){
  const [x,y]=point; let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i], [xj,yj]=ring[j];
    const intersect = ((yi>y)!==(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi) + xi);
    if(intersect) inside=!inside;
  }
  return inside;
}

function randomPointInAral(){
  if(ARAL_RINGS_LL.length===0) return null;
  let minLon=999,maxLon=-999,minLat=999,maxLat=-999;
  for(const [lon,lat] of ARAL_RINGS_LL[0]){ minLon=min(minLon,lon); maxLon=max(maxLon,lon); minLat=min(minLat,lat); maxLat=max(maxLat,lat); }
  for(let tries=0; tries<300; tries++){
    const lon=random(minLon,maxLon), lat=random(minLat,maxLat);
    if(isPointInPolygon([lon,lat], ARAL_RINGS_LL[0])) return P(lon,lat);
  }
  return P(ARAL_CENTER.lon, ARAL_CENTER.lat);
}

function ringArea(ring){ let A=0; for(let i=0;i<ring.length-1;i++){ const [x1,y1]=ring[i], [x2,y2]=ring[i+1]; A += x1*y2 - x2*y1; } return 0.5*A; }

// ---- map projection & isometric toggle ----
function mapViewport(){ const w=width*0.62, h=height*0.86; const x=width*0.36, y=height*0.07; return {x,y,w,h}; }

function projectLonLat(lon,lat){
  const m=mapViewport();
  const x=m.x + ((lon-BOUNDS.lonMin)/(BOUNDS.lonMax-BOUNDS.lonMin))*m.w;
  const y=m.y + (1- (lat-BOUNDS.latMin)/(BOUNDS.latMax-BOUNDS.latMin))*m.h;
  return [x,y];
}

function isoTransform(x,y){
  // simple isometric-ish skew+scale around map center
  const m=mapViewport(); const cx=m.x+m.w/2, cy=m.y+m.h/2;
  const dx=x-cx, dy=y-cy;
  const shear=-0.5; // skew x by y
  const scaleY=0.8;
  const x2 = cx + dx + dy*shear;
  const y2 = cy + dy*scaleY;
  return [x2,y2];
}

function P(lon,lat){
  const [x,y]=projectLonLat(lon,lat);
  if(checks.isoView && checks.isoView.checked()) return isoTransform(x,y);
  return [x,y];
}

function shrinkRingTowardCenter(ring, centerLL, factor){
  const out=[]; for(const [lon,lat] of ring){
    const lon2=centerLL.lon + (lon-centerLL.lon)*factor;
    const lat2=centerLL.lat + (lat-centerLL.lat)*factor;
    out.push([lon2,lat2]);
  } return out;
}
