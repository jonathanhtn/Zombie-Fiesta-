// Run with: node --test tests/regression.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('map and launcher scripts compile',()=>{for(const p of ['index.html','maps/funfair.html','maps/manor.html','maps/carnival.html']){const code=read(p).match(/<script>([\s\S]*)<\/script>/)[1];assert.doesNotThrow(()=>new Function(code),p)}});
function fairPhysics(){const ls=read('maps/funfair.html').split('\n');const grid=ls.slice(ls.findIndex(x=>x.startsWith('const X=')),ls.findIndex(x=>x.startsWith('const $='))).join('\n');const funcs=ls.slice(ls.findIndex(x=>x.startsWith('const tile=')),ls.findIndex(x=>x.startsWith('function spawn('))).join('\n');return new Function(grid+'\nconst DOORS={D:500,F:700,G:900,H:900,K:500,L:700};let P={},Z=[],open={},flow={},flowT=0,crouch=false;\n'+funcs+`
function tick(dx,dz){move(P,dx,dz,.22,false);P.vy-=9*.016;P.y+=P.vy*.016;settleRoofDrop();const gy=P.roof?ROOF_Y:floorFor(P.y,P.x,P.z);if(P.y<=gy){P.y=gy;P.vy=0;if(P.roofDrop)P.roofDrop=false}}
return {decor(){const x=15.5,z=5.5,y=bump(x,z);OB.push([x,z,.3,.25,y,1]);P={x:x-1,z,y,roof:false};for(let i=0;i<35;i++)move(P,.04,0,.22,false);return P.x<x-.5&&P.x>x-.65&&!groundFits(x,z)&&decorDepth(x,z,.22,y+1.1)===0},exit(x,z,dx,dz,jump){P={x,z,y:ROOF_Y,vy:jump?3:0,roof:true,roofDrop:false};for(let i=0;i<180;i++)tick(i<14?dx:0,i<14?dz:0);return !P.roof&&!P.roofDrop&&groundFits(P.x,P.z)&&P.y<1},stairs(){P={x:30.3,z:13.5,y:0,roof:false,roofDrop:false,vy:0};function walk(dx,dz,n){for(let i=0;i<n;i++){move(P,dx,dz,.22,false);P.y=floorFor(P.y,P.x,P.z)}}walk(.04,0,85);const under=P.x>33.4&&P.y<.2;walk(0,.04,100);walk(-.04,0,52);walk(0,-.04,178);const landing=P.z<11&&P.y>1.7;walk(.04,0,168);const top=P.x>38.4&&P.y>3.9;P={x:32.5,z:11.5,y:1.8,roof:false};path();return under&&landing&&top&&flow['30,13']!==undefined}}
`)()}
test('roof exits land on clear ground',()=>{const p=fairPhysics();for(const [x,z,dx,dz] of [[.12,12,-.07,0],[39.88,14,.07,0],[14,9.12,0,-.07],[15,18.88,0,.07],[9,9.12,0,-.07],[20,18.88,0,.07],[.12,9.12,-.05,-.05]])for(const jump of [true,false])assert.ok(p.exit(x,z,dx,dz,jump),JSON.stringify({x,z,jump}))});
test('ground passage, two stair flights and layered navigation remain accessible',()=>assert.ok(fairPhysics().stairs()));

test('static batching keeps doors and barricades movable',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p);assert.ok(c.includes('queueWall(m,1,h,1,X,h/2,Z)'));assert.ok(c.includes('flushWalls();'));assert.ok(c.includes('new THREE.InstancedMesh(BOX,m,entries.length)'));assert.ok(c.includes('doorM[c]=doorM[c]||[]'));assert.ok(c.includes('plankM[x+'))}});
function aiPhysics(p){const c=read(p);const helpers=c.slice(c.indexOf('function decorDepth('),c.indexOf('function move(o,dx,dz,r,w)'));return new Function('const OB=[[1,0,.25,.25,0,1.4]],H=()=>0,zy=z=>z.y||0,free=()=>true;let Z=[];function move(o,dx,dz){o.x+=dx;o.z+=dz}'+helpers+`
return {depth:decorDepth,avoid(){const z={x:.3,z:0,sp:1};chaseMove(z,2,0,.1);return Math.abs(z.z)>.05&&z.x>.3},levels(){const z={x:0,z:0,y:0,rise:1},o={x:.1,z:0,y:1.8,rise:1};Z=[z,o];separateZombie(z,.1);return z.x===0&&z.z===0},crowd(){const z={x:0,z:0,rise:1},o={x:0,z:0,rise:1};Z=[z,o];separateZombie(z,.1);return z.x<0&&Math.abs(z.x)<=.061}}`)()}
test('obstacle avoidance and separation are height-aware and bounded',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const a=aiPhysics(p);assert.ok(a.depth(1,0,.2,0)>0);assert.ok(a.depth(1,0,.2,1.8)===0);assert.ok(a.avoid());assert.ok(a.levels());assert.ok(a.crowd())}});

test('fairground machine blocks player and roof landing, but not above its height',()=>assert.ok(fairPhysics().decor()));

test('wall fixtures retain clear approach and five perks per map',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),grid=c.slice(c.indexOf(p.includes('funfair')?'const X=':'const M='),c.indexOf('const $=')),items=c.match(/const IT=\[[^\n]*;/)[0],dir=c.match(/const wallDir=.*?;\n/)[0];const [M,IT,wallDir]=new Function(grid+items+dir+'return [M,IT,wallDir]')();const get=(x,z)=>M[z]?.[x]||'X';for(const k of ['hp','fast','revive','tap','stam'])assert.ok(IT.filter(i=>i[2]===k).length===1,p+' '+k);for(const [x,z,k] of IT){if(k==='part')continue;const [a,b]=wallDir(x,z);assert.ok(get(x+a,z+b)==='#',p+' '+k+' wall');assert.ok(['.','p','s','r'].includes(get(x-a,z-b)),p+' '+k+' approach');assert.ok(['.','p','s','r'].includes(get(x,z)),p+' '+k+' floor')}const traps=c.match(/const TRAPS=(\{[^\n]*?\}),flames/);if(traps){const areas=new Function('return '+traps[1])();for(const [x,z,k] of IT)if(k==='trap')assert.ok(areas[x+','+z],p+' trap key')}}});
test('zombie limb animation moves opposite legs and reuses material resources',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),code=c.slice(c.indexOf('function animateZombie('),c.indexOf('function spawn('));const run=new Function('const THREE={MathUtils:{lerp:(a,b,t)=>a+(b-a)*t}};'+code+`
const limbs=[-1,1].map(side=>({side,leg:{rotation:{}},arm:{rotation:{}}}));const z={m:{userData:{limbs}},rise:1,sp:1,a:0};animateZombie(z,3,.1);return limbs[0].leg.rotation.x*limbs[1].leg.rotation.x<0`);assert.ok(run(),p);assert.ok(c.includes('materials[key]||(materials[key]=new THREE.MeshStandardMaterial'));assert.ok(c.includes('rigZombie(m);S.add(m)'))}});

test('all shared fixture models construct and leave a reachable interaction point',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),grid=c.slice(c.indexOf(p.includes('funfair')?'const X=':'const M='),c.indexOf('const $=')),items=c.match(/const IT=\[[^\n]*;/)[0],end='for(const[x,z,k]of IT)buildFixture(x,z,k);',code=c.slice(c.indexOf('const wallDir='),c.indexOf(end)+end.length);const mock=`
class V{set(x,y,z){Object.assign(this,{x,y,z});return this}}
class MockObject{constructor(){this.position=new V();this.rotation={};this.scale=new V();this.children=[];this.instanceMatrix={}}add(o){this.children.push(o)}updateMatrix(){}setMatrixAt(){}}
const THREE={Group:MockObject,Object3D:MockObject,Mesh:MockObject,InstancedMesh:MockObject,MeshBasicMaterial:MockObject,CanvasTexture:MockObject,PlaneGeometry:MockObject,TorusGeometry:MockObject},S=new MockObject(),BOX={},CYL={},CONE={},BALL={},mesh=(...a)=>{const o=new MockObject();a[8].add(o);return o},document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
`;const result=new Function(grid+items+mock+code+`return IT.filter(i=>['hp','fast','revive','tap','stam','box','up','power','lev','tp','trap'].includes(i[2])).every(([x,z,k])=>{const [a,b]=wallDir(x,z),frontX=x+.5-a*.65,frontZ=z+.5-b*.65;return Math.hypot(frontX-x-.5,frontZ-z-.5)<1.2&&OB.every(([ox,oz,w,d])=>Math.abs(frontX-ox)>=w+.22||Math.abs(frontZ-oz)>=d+.22)})`)();assert.ok(result,p)}});

test('zombie facing takes the short arc across the wrap and caps angular speed',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),code=c.slice(c.indexOf('function turnZombie('),c.indexOf('function animateZombie('));const run=new Function(code+`
const z={m:{rotation:{y:0}},heading:Math.PI-.02,dirX:Math.sin(Math.PI-.02),dirZ:Math.cos(Math.PI-.02)};let prev=z.heading;turnZombie(z,Math.sin(-Math.PI+.02),Math.cos(-Math.PI+.02),.016);if(Math.abs(z.heading-prev)>.094||z.heading<prev)return false;for(let i=0;i<80;i++){prev=z.heading;turnZombie(z,1,0,.016);if(Math.abs(z.heading-prev)>.094)return false}const aligned=Math.abs(Math.atan2(Math.sin(z.heading-Math.PI/2),Math.cos(z.heading-Math.PI/2)))<.03;prev=z.heading;turnZombie(z,0,0,.016);return aligned&&prev===z.heading`);assert.ok(run(),p);assert.ok(!c.includes('z.m.rotation.y=Math.atan2(z.x-px'));assert.ok(!c.includes('z.m.rotation.set(0,z.out?'))}});
test('weapon poses have distinct recoil and smooth reload endpoints',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),code=c.slice(c.indexOf('function recoilProfile('),c.indexOf('function registerSupport('));const run=new Function(code+`
const a=weaponPose('pompe',false,1,0,0,0,0,2),b=weaponPose('smg',false,1,0,0,0,0,2),r=weaponPose('pompe',false,0,.5,0,0,0,2),idle=weaponPose('pompe',false,0,0,0,0,0,2),end=weaponPose('pompe',false,0,1,0,0,0,2);return a.z>b.z&&r.y<idle.y&&r.hand>.9&&end.y===idle.y&&reloadEnvelope(0)===0&&reloadEnvelope(1)===0`);assert.ok(run(),p);assert.ok(c.includes('P.rl=P.rlTotal=P.fast?.7:1.6'));assert.ok(c.includes('z.flinch=.18'));assert.ok(c.includes('gun.localToWorld(flash.position)'))}});

test('combat profiles differ between light, automatic, heavy and energy weapons',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),code=c.slice(c.indexOf('function combatStyle('),c.indexOf('let noiseBuffer'));const profile=new Function(code+'return combatStyle')();const light=profile('pistol'),auto=profile('smg'),heavy=profile('pompe'),energy=profile('laser');assert.ok(heavy[0]>light[0]&&heavy[2]>auto[2]&&energy[4]>light[4]);assert.ok(profile('click')[2]<light[2]);assert.ok(c.includes('flashMat.color.set(fx?fx.accent:G[7])'));assert.ok(c.includes('normalMap:(()=>{const n=nmap(c,3);n.repeat.copy(t.repeat);'))}});
test('fallen zombies clear promptly, are bounded, and do not count as living',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),code=c.slice(c.indexOf('const fallen=[];'),c.indexOf('function combatStyle('));const run=new Function('const zy=()=>0;let removed=0;function removeZombie(){removed++}'+code+`
function z(){return {m:{position:{y:0},rotation:{},scale:{x:1,setScalar(x){this.x=x}}}}}
for(let i=0;i<6;i++)fallZombie(z());if(fallen.length!==4||removed!==2)return false;updateFallen(.32);if(fallen.some(f=>f.m.rotation.x>-1))return false;updateFallen(.54);if(fallen.length||removed!==6)return false;fallZombie(z());clearFallen();return fallen.length===0&&removed===7
`);assert.ok(run(),p);assert.ok(c.includes('P.kills++;fallZombie(z);Z.splice(Z.indexOf(z),1)'));assert.ok(c.includes('clearFallen();miniAt='))}});
test('landmark posters are against walls, away from interaction fixtures and each other',()=>{for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p),grid=c.slice(c.indexOf(p.includes('funfair')?'const X=':'const M='),c.indexOf('const $=')),items=c.match(/const IT=\[[^\n]*;/)[0],code=c.slice(c.indexOf('function posterSpots('),c.indexOf('function addScenePosters('));const [M,IT,spots]=new Function(grid+items+code+'return [M,IT,posterSpots()]')();assert.ok(spots.length>=3,p);assert.ok(spots.length<=12);for(const [x,z,a,b] of spots){assert.equal(M[z+b][x+a],'#');assert.equal(M[z][x],'.');assert.ok(IT.every(i=>Math.hypot(i[0]-x,i[1]-z)>=2.5));assert.ok(spots.every(i=>i[0]===x&&i[1]===z||Math.hypot(i[0]-x,i[1]-z)>=7))}}});
test('eleven GLB models contain supported indexed geometry and embedded textures with coherent FPS placement',()=>{
 const W=require('../assets/weapon-models.js');
 assert.equal(Object.keys(W.catalog).length,11);
 for(const [k,info] of Object.entries(W.catalog)){
  const b=fs.readFileSync(path.join(__dirname,'..','assets','weapons',info.file));
  const doc=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),g=doc.json;
  assert.ok(g.images.length&&g.images.every(i=>i.bufferView!==undefined));
  let triangles=0,minX=Infinity,maxX=-Infinity,bodyY=0;
  for(const node of g.nodes){
   const delta=node.translation||[0,0,0];
   for(const p of g.meshes[node.mesh].primitives){
    const pos=W.accessor(doc,p.attributes.POSITION),normal=W.accessor(doc,p.attributes.NORMAL),uv=W.accessor(doc,p.attributes.TEXCOORD_0),idx=W.accessor(doc,p.indices);
    assert.equal(pos.n,3);assert.equal(normal.array.length,pos.array.length);assert.equal(uv.array.length/2,pos.array.length/3);
    triangles+=idx.array.length/3;assert.ok(idx.array.every(i=>i<pos.array.length/3));assert.ok(pos.array.every(Number.isFinite));
    const a=g.accessors[p.attributes.POSITION];if(W.visibleNode(node)){minX=Math.min(minX,a.min[0]+delta[0]);maxX=Math.max(maxX,a.max[0]+delta[0])}
    if(node.name==='Body')bodyY=(a.min[1]+a.max[1])/2;
   }
  }
  assert.ok(triangles>=10000&&triangles<=21000,k);
  const p=W.placement(info,{min:{x:minX},max:{x:maxX}},bodyY);
  assert.ok(p.scale>0&&p.tip<-.15&&p.tip>-.5&&Math.abs(p.tipY)<.18,k);
  assert.ok(Math.abs((p.z-minX*p.scale)-info.back)<1e-8);
  assert.ok(Math.abs((p.z-maxX*p.scale)-p.tip)<1e-8);
 }
 assert.equal(W.visibleNode({name:'ToastFX'}),false);assert.equal(W.visibleNode({name:'Body'}),true);
});
test('all maps load the same lazy GLB library with request guard and fallback weapon geometry',()=>{
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const c=read(p);
  assert.ok(c.includes('../assets/weapon-models.js?v=2.3.1'));
  assert.ok(c.includes('ZFWeapons.mount(w.k,gun,gun===mainGun,w.up)'));
  assert.ok(c.includes('gun.userData.ticket===ticket'));
  assert.ok(c.includes('P.guns[P.cur]===w'));
  assert.ok(c.includes("if(w.k=='smg'){candy("));
  assert.ok(c.includes('gun.userData.tipY??.015'));
  assert.ok(c.includes('GUNS[k][0]=v.name'));
 }
});
test('GLB loading failure is cached without breaking the game',async()=>{
 const W=require('../assets/weapon-models.js');
 const prev=global.fetch,warning=console.warn;let tries=0;
 try{global.fetch=async()=>{tries++;return {ok:false,status:404}};console.warn=()=>{};assert.equal(await W.request('pistol'),false);assert.equal(await W.request('pistol'),false);assert.equal(W.ready('pistol'),false);assert.equal(tries,1)}finally{global.fetch=prev;console.warn=warning}
});
test('optional arsenal selector is isolated from normal game progression',()=>{
 assert.ok(read('index.html').includes("'&arsenal=1'"));
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const c=read(p);assert.ok(c.includes("get('arsenal')==='1'"));assert.ok(c.includes("if(arsenalTest&&ZFWeapons.catalog[$('arsenalPick').value])"));
 }
});
test('all eleven projectile profiles have unique payloads, sounds, reloads and finite travel',()=>{
 const W=require('../assets/weapon-models.js'),E=require('../assets/weapon-effects.js');
 assert.deepEqual(Object.keys(E.profiles).sort(),Object.keys(W.catalog).sort());
 for(const key of ['kind','reload'])assert.equal(new Set(Object.values(E.profiles).map(p=>p[key])).size,11);
 assert.equal(new Set(Object.values(E.profiles).map(p=>p.audio.join())).size,11);
 for(const k of Object.keys(W.catalog)){const p=E.profile(k);assert.ok(E.duration(k,15)>=.095&&E.duration(k,15)<=.48);assert.ok(p.back>0&&p.pitch>0&&E.reloadShape(k).length===4);assert.equal(E.pathAt(0,p.arc),0);assert.equal(E.pathAt(1,p.arc),0)}
});
test('projectile groups are bounded, arrive once, and reset safely',()=>{
 const E=require('../assets/weapon-effects.js');
 class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z});return this}setScalar(x){return this.set(x,x,x)}copy(v){return this.set(v.x,v.y,v.z)}clone(){return new V(this.x,this.y,this.z)}lerp(v,q){return this.set(this.x+(v.x-this.x)*q,this.y+(v.y-this.y)*q,this.z+(v.z-this.z)*q)}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}}
 class Obj{constructor(){this.position=new V;this.rotation=new V;this.scale=new V;this.quaternion=new V;this.children=[]}add(o){this.children.push(o)}remove(o){this.children=this.children.filter(x=>x!==o)}lookAt(){}rotateZ(z){this.rotation.z=z}clone(){const o=new Obj;o.children=this.children.slice();return o}}
 const prev=global.THREE;global.THREE={Group:Obj,Mesh:Obj,BoxGeometry:Obj,SphereGeometry:Obj,ConeGeometry:Obj,CylinderGeometry:Obj,TorusGeometry:Obj,MeshBasicMaterial:Obj};
 try{const world=new Obj,from=new V(0,0,0),to=new V(0,0,12);for(const k of Object.keys(E.profiles))assert.ok(E.launch(world,k,from,to));assert.equal(E.activeCount(),11);for(let i=0;i<60;i++)E.launch(world,'pistol',from,to);assert.equal(E.activeCount(),64);let impacts=0;E.tick(.05,()=>impacts++);assert.equal(impacts,0);E.tick(.5,()=>impacts++);assert.equal(impacts,64);assert.equal(world.children.length,0);assert.equal(E.activeCount(),0);E.tick(.5,()=>impacts++);assert.equal(impacts,64);assert.ok(E.launch(world,'cowboy',from,to));E.clear();assert.equal(world.children.length,0);assert.equal(E.activeCount(),0)}finally{global.THREE=prev}
});
test('part animation restores neutral offsets and does not accumulate translation',()=>{
 const E=require('../assets/weapon-effects.js'),fixture=()=>({o:{position:{x:1,y:2},rotation:{x:0,z:0}},pos:{x:1,y:2},rot:{x:0,z:0}});
 const parts={MainPlunger:fixture(),AuxPlunger:fixture(),Battery:fixture(),BowString:fixture(),Gnome_1:fixture(),Gnome_2:fixture(),Chain_Top:fixture(),Chain_Bottom:fixture()}, gun={userData:{weaponParts:parts}};
 E.animateParts(gun,'laser',1,.5,.016);assert.ok(parts.MainPlunger.o.position.x<1);assert.ok(parts.Battery.o.position.y<2);E.animateParts(gun,'laser',0,0,.016);assert.equal(parts.MainPlunger.o.position.x,1);assert.equal(parts.Battery.o.position.y,2);
 E.animateParts(gun,'cowboy',1,.5,.016);assert.ok(parts.BowString.o.position.x<1);assert.ok(parts.Gnome_1.o.position.y>2);E.animateParts(gun,'cowboy',0,0,.016);assert.equal(parts.BowString.o.position.x,1);assert.equal(parts.Gnome_1.o.position.y,2);
});
test('all maps use the visual payloads without changing hitscan damage',()=>{
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const c=read(p);assert.ok(c.includes('../assets/weapon-effects.js?v=2.1.2'));assert.ok(c.includes('ZFEffects.launch(S,w.k,from,to)'));assert.ok(c.includes('ZFEffects.tick(dt'));assert.ok(c.includes('ZFEffects.clear()'));assert.ok(c.includes('ZFEffects.animateParts(gun,w.k'));assert.ok(c.includes('hurt(z,G[1]*(1+2*(w.up||0))'));assert.ok(c.includes('cd=G[2]*(P.tap?.67:1)'));
 }
});
test('FPS sizing is individual, the starter pistol stays compact, and grips stay in the mobile view',()=>{
 const W=require('../assets/weapon-models'),V=require('../assets/first-person');assert.deepEqual(Object.keys(V.specs).sort(),Object.keys(W.catalog).sort());
 for(const [k,info] of Object.entries(W.catalog)){
  const b=fs.readFileSync(path.join(__dirname,'..','assets','weapons',info.file)),g=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)).json,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let bodyY=0;
  for(const n of g.nodes){if(!W.visibleNode(n))continue;for(const p of g.meshes[n.mesh].primitives){const a=g.accessors[p.attributes.POSITION],t=n.translation||[0,0,0];for(let i=0;i<3;i++){min[i]=Math.min(min[i],a.min[i]+t[i]);max[i]=Math.max(max[i],a.max[i]+t[i])}if(n.name==='Body')bodyY=(a.min[1]+a.max[1])/2}}
  const bounds={min:{x:min[0]},max:{x:max[0]}},normal=W.placement(info,bounds,bodyY),fps=V.modelPlacement(k,info,bounds,bodyY);
  assert.ok(k==='pistol'?fps.scale/normal.scale>=.70&&fps.scale/normal.scale<=.78:fps.scale/normal.scale>=1.2&&fps.scale/normal.scale<=1.35,k);
  assert.ok(Math.abs(fps.z-max[0]*fps.scale-fps.tip)<1e-8,k);
  for(const aspect of [.6,1.3,1.8,2.2]){
   const f=V.framing(k,false,aspect);assert.ok(f.z<-.6&&f.x>0);
   for(const anchor of [V.specs[k].right,V.specs[k].left]){const pt=V.point(fps,anchor),z=-(f.z+pt[2]),y=(f.y+pt[1])/(z*Math.tan(Math.PI/6)),x=(f.x+pt[0])/(z*Math.tan(Math.PI/6)*aspect);assert.ok(z>.1&&y> -1.02&&y<.30&&Math.abs(x)<1.02,k+' '+aspect+' '+[x,y])}
  }
 }
});
test('six-stage support hand reload is continuous and returns exactly to its grip',()=>{
 const V=require('../assets/first-person');
 for(const k of Object.keys(V.specs)){const anchor=[-.05,-.10,-.1],port=[-.03,.1,-.23];
  assert.deepEqual(V.motion(k,anchor,port,0).position,anchor);assert.deepEqual(V.motion(k,anchor,port,1).position,anchor);
  assert.equal(V.motion(k,anchor,port,.45).carry,true);assert.equal(V.motion(k,anchor,port,.9).carry,false);
  for(const t of [.18,.36,.52,.74,.88]){const a=V.motion(k,anchor,port,t-.00001).position,b=V.motion(k,anchor,port,t+.00001).position;assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.001)}
  for(let i=0;i<=100;i++){const m=V.motion(k,anchor,port,i/100);assert.ok(m.position.every(Number.isFinite)&&m.open>=0&&m.open<=1)}
 }
});
test('all maps mount first-person hands on the weapon, use timed reload sounds and preserve duration',()=>{
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const c=read(p);assert.ok(c.includes('../assets/first-person.js?v=2.1.3'));assert.ok(c.includes('ZFView.mount(gun,w.k,gun.userData.viewPlacement)'));assert.ok(c.includes('ZFView.animate(gun,reload,cam.aspect)'));assert.ok(c.includes('gun.userData.viewRig=null'));assert.ok(c.includes('reloadToken.visible=!rigged'));assert.ok(c.includes("stage===4?'reloadLock'"));assert.ok(c.includes('P.rl=P.rlTotal=P.fast?.7:1.6'));
 }
});

test('starter pistol is substantially smaller than all heavy weapons and retains both grips',()=>{
 const W=require('../assets/weapon-models'),V=require('../assets/first-person');
 const size=k=>W.catalog[k].length*V.specs[k].factor;
 assert.ok(size('pistol')<.27);assert.ok(size('pistol')/(.34*1.32)<.60);
 for(const k of Object.keys(W.catalog).filter(k=>k!=='pistol'))assert.ok(size('pistol')<size(k)*.46,k);
 assert.ok(V.specs.pistol.left[0]<0&&V.specs.pistol.right[2]>0&&V.specs.pistol.left[2]<0);
});

test('pizza courier GLB has valid independent rig inputs and all three animation clips',()=>{
 const W=require('../assets/weapon-models.js'),Z=require('../assets/zombie-models.js');
 const b=fs.readFileSync(path.join(__dirname,'..','assets','zombies','zombie_livreur_pizza_3d.glb'));
 const doc=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),j=doc.json;
 assert.equal(j.skins.length,1);const skin=j.skins[0],ib=W.accessor(doc,skin.inverseBindMatrices);
 assert.equal(ib.n,16);assert.equal(ib.array.length,skin.joints.length*16);
 assert.ok(ib.array.every(Number.isFinite));
 assert.deepEqual(j.animations.map(a=>a.name),['Idle','Skate','Attack']);
 let triangles=0;
 for(const n of j.nodes)if(n.skin!==undefined)for(const p of j.meshes[n.mesh].primitives){
   const pos=W.accessor(doc,p.attributes.POSITION),joints=W.accessor(doc,p.attributes.JOINTS_0),weights=W.accessor(doc,p.attributes.WEIGHTS_0);
   assert.equal(joints.array.length,pos.array.length/3*4);assert.equal(joints.array.length,weights.array.length);
   assert.ok(joints.array.every(i=>i<skin.joints.length));
   for(let i=0;i<weights.array.length;i+=4)assert.ok(Math.abs(weights.array.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<.001);
   triangles+=W.accessor(doc,p.indices).array.length/3;
 }
 assert.ok(triangles<20000);assert.ok(Z.MAX<=5);
 class Track{constructor(name,times,values,interpolation){Object.assign(this,{name,times,values,interpolation})}}
 class Clip{constructor(name,duration,tracks){Object.assign(this,{name,duration,tracks})}}
 global.ZFWeapons=W;
 const clips=Z.clips(doc,{AnimationClip:Clip,QuaternionKeyframeTrack:Track,VectorKeyframeTrack:Track,InterpolateDiscrete:'STEP',InterpolateLinear:'LINEAR'});
 delete global.ZFWeapons;
 for(const c of clips)for(const t of c.tracks){assert.ok(t.times.length&&t.values.every(Number.isFinite));assert.equal(t.values.length/t.times.length,t.name.endsWith('quaternion')?4:3);assert.ok(t.times.every((x,i)=>i===0||x>t.times[i-1]));assert.ok(/^PizzaNode_\d+\.(position|quaternion|scale)$/.test(t.name))}
});
test('pizza courier chooses motion from actual movement, attacking and barricades; all maps keep fallback and cleanup',()=>{
 const Z=require('../assets/zombie-models.js'),z={rise:1,out:false,x:0,z:0,a:0,walkSpeed:.5};
 assert.equal(Z.state(z,3),'Skate');z.walkSpeed=0;assert.equal(Z.state(z,3),'Idle');z.a=1;assert.equal(Z.state(z,.4),'Attack');
 Object.assign(z,{out:true,a:0,wx:0,wz:0,dx:1,dz:0,x:.65});assert.equal(Z.state(z,3),'Attack');z.rise=.5;assert.equal(Z.state(z,3),'Idle');
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const s=read(p);assert.ok(s.includes('zombie-models.js?v=2.3.3'));assert.ok(s.includes('ZFZombies.request()'));assert.ok(s.includes('ZFZombies.release(m)'));assert.ok(s.includes('z.rise<1||z.boss'));assert.ok(s.includes('if(ZFZombies.update(z,d,dt))return;'));assert.ok(s.includes('rigZombie(m);S.add(m)'));
 }
});

function makeNavGrid(rows,props=[]){
 const Nav=require('../assets/zombie-navigation.js'),h=rows.length,w=rows[0].length;
 const free=(x,z,window=false)=>rows[Math.floor(z)]?.[Math.floor(x)]==='.'||(window&&rows[Math.floor(z)]?.[Math.floor(x)]==='W');
 const depth=(x,z,r)=>props.reduce((d,[px,pz,a,b])=>Math.max(d,Math.min(a+r-Math.abs(x-px),b+r-Math.abs(z-pz))),0);
 let field={},p={};
 const E={height:()=>0,playerHeight:()=>0,depth,inWindow:(x,z)=>[-.23,.23].some(a=>[-.23,.23].some(b=>rows[Math.floor(z+b)]?.[Math.floor(x+a)]==='W')),
  walk(x,z,y,r,ww,old){return [-r,r].every(a=>[-r,r].every(b=>free(x+a,z+b,ww)))&&depth(x,z,r)<=old+.0001?0:null},
  field:()=>field,node:(x,z)=>({x:Math.floor(x)+.5,z:Math.floor(z)+.5,y:0,key:[Math.floor(x),Math.floor(z)]}),
  next(n){let low=field[n.key]??Infinity,out=null;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=n.key[0]+a,z=n.key[1]+b,v=field[[x,z]];if(v<low){low=v;out=E.node(x,z)}}return out},cost:n=>field[n.key],reachable:n=>field[n.key]!==undefined};
 function path(player){p=player;field={};const first=E.node(p.x,p.z),q=[first];field[first.key]=0;for(let i=0;i<q.length;i++){const n=q[i];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=n.x+a,z=n.z+b,t=E.node(x,z);if(free(x,z)&&field[t.key]===undefined){field[t.key]=field[n.key]+1;q.push(t)}}}}
 function run(start,player,seconds=25){path(player);const z={...start,sp:1.2},trace=[];for(let i=0;i<seconds*60;i++){const goal=Nav.target(z,p,E,1/60);if(goal)Nav.step(z,goal,E,1/60,(o,dx,dz)=>{o.x+=dx;o.z+=dz});trace.push([z.x,z.z]);if(Math.hypot(z.x-p.x,z.z-p.z)<.55)break}return {z,trace,d:Math.hypot(z.x-p.x,z.z-p.z)}}
 return {E,run,path,Nav};
}
test('continuous navigation takes diagonal shortcuts and follows real player coordinates',()=>{
 const g=makeNavGrid(Array(10).fill('..........'));const a=g.run({x:1.4,z:1.5},{x:7.3,z:6.2});
 assert.ok(a.d<.55);let diag=0;for(let i=1;i<a.trace.length;i++)if(Math.abs(a.trace[i][0]-a.trace[i-1][0])>.002&&Math.abs(a.trace[i][1]-a.trace[i-1][1])>.002)diag++;
 assert.ok(diag/a.trace.length>.85);assert.ok(a.trace.length<400);
});
test('continuous navigation rounds an L-shaped wall without cutting through corners',()=>{
 const g=makeNavGrid(['#########','#...#...#','#...#...#','#...#...#','#...#...#','#.......#','#.......#','#########']);
 const a=g.run({x:2.4,z:2.2},{x:6.3,z:2.4});assert.ok(a.d<.55,JSON.stringify(a.z));
 assert.ok(a.trace.some(([x,z])=>z>5.2));
 assert.ok(a.trace.every(([x,z])=>g.E.walk(x,z,0,.2,false,0)!==null));
});
test('continuous navigation detours a solid prop and permits leaving a breached window',()=>{
 const g=makeNavGrid(['#########','#.......#','#.......#','W.......#','#.......#','#.......#','#########'],[[4,3.5,.7,.65]]);
 const a=g.run({x:1.15,z:3.5,justClimbed:true},{x:7.1,z:3.5});assert.ok(a.d<.55,JSON.stringify(a.z));
 assert.ok(a.trace.every(([x,z])=>g.E.depth(x,z,.2,0)<.0001));assert.ok(a.trace.some(([x,z])=>Math.abs(z-3.5)>.8));
 assert.equal(g.Nav.clear(g.E,1.15,3.5,0,.5,3.5,0),false);
});
test('lookahead rejects a shortcut to a different floor and all maps use continuous steering',()=>{
 const Nav=require('../assets/zombie-navigation.js'),E={depth:()=>0,walk:()=>0};assert.ok(!Nav.clear(E,1,1,0,2,2,1.8));
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){const c=read(p);assert.ok(c.includes('ZFNav.target(z,P,zombieNav,dt)'));assert.ok(c.includes('ZFNav.step(z,goal,zombieNav,dt,move)'));assert.ok(c.includes('zombie-navigation.js?v=2.3.2'));assert.ok(c.includes('z.justClimbed=true'))}
});

test('actual three map physics: continuous pursuit crosses rooms and both fairground stair flights',()=>{
 const Nav=require('../assets/zombie-navigation.js');
 function harness(p){
  const c=read(p),grid=c.slice(c.indexOf(p.includes('funfair')?'const X=':'const M='),c.indexOf('const $=')),doors=c.match(/DOORS=(\{[^\n]*?\});/)[1],f=c.slice(c.indexOf('const tile='),c.indexOf('function spawn('));
  return new Function('ZFNav',grid+'\nconst DOORS='+doors+';let P={},Z=[],open={},flow={},flowT=0,crouch=false;\n'+f+`
  return (start,target)=>{P={...target,roof:false};Object.keys(DOORS).forEach(k=>open[k]=true);path();const z={...start,sp:1.35,rise:1,out:false};for(let t=0;t<2400;t++){const goal=ZFNav.target(z,P,zombieNav,1/60);if(goal)ZFNav.step(z,goal,zombieNav,1/60,move);if(Math.hypot(z.x-P.x,z.z-P.z)<.55&&Math.abs(zy(z)-P.y)<.35)return true}return false}
  `)(Nav)
 }
 const fair=harness('maps/funfair.html');
 assert.ok(fair({x:30.3,z:13.5,levelY:0},{x:32.5,z:11.5,y:1.8}));
 assert.ok(fair({x:30.3,z:13.5,levelY:0},{x:38.2,z:11.5,y:3.68}));
 assert.ok(fair({x:21.5,z:13.5},{x:35.5,z:14.5,y:0}));
 assert.ok(harness('maps/manor.html')({x:12.5,z:4.5},{x:43.5,z:7.5,y:0}));
 assert.ok(harness('maps/carnival.html')({x:23.5,z:7.5},{x:11.5,z:11.5,y:0}));
});

test('all five original GLBs support independent animated skeletons and the expected boss roles',()=>{
 const W=require('../assets/weapon-models.js'),Z=require('../assets/zombie-models.js');
 assert.equal(Object.keys(Z.catalog).length,5);assert.equal(Z.MAX,5);assert.equal(Z.MAX_BOSS,1);
 Z.resetOrder();assert.deepEqual(Array.from({length:6},()=>Z.kind(false,1)),['pizza','touriste','clown','pizza','touriste','clown']);
 assert.deepEqual([3,6,9,12].map(r=>Z.kind(true,r)),['mascotte','directeur','mascotte','directeur']);
 for(const [key,spec] of Object.entries(Z.catalog)){
  const b=fs.readFileSync(path.join(__dirname,'..','assets','zombies',spec.file));
  const doc=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),j=doc.json;
  assert.equal(j.skins.length,1);const sk=j.skins[0],ib=W.accessor(doc,sk.inverseBindMatrices);
  assert.equal(ib.array.length,sk.joints.length*16);assert.ok(ib.array.every(Number.isFinite));
  const names=j.animations.map(a=>a.name);for(const n of ['Idle',spec.motion,'Attack'])assert.ok(names.includes(n),key+n);
  if(key!=='pizza')assert.ok(names.includes('Hit'));if(spec.boss)assert.ok(names.includes('Special'));
  let triangles=0;
  for(const n of j.nodes)if(n.skin!==undefined)for(const p of j.meshes[n.mesh].primitives){
   const pos=W.accessor(doc,p.attributes.POSITION),joints=W.accessor(doc,p.attributes.JOINTS_0),weights=W.accessor(doc,p.attributes.WEIGHTS_0),indices=W.accessor(doc,p.indices);
   assert.equal(joints.array.length,pos.array.length/3*4);assert.equal(joints.array.length,weights.array.length);
   assert.ok(indices.array.every(i=>i<pos.array.length/3));assert.ok(joints.array.every(i=>i<sk.joints.length));
   for(let i=0;i<weights.array.length;i+=4)assert.ok(Math.abs(weights.array.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<.001,key);
   triangles+=indices.array.length/3;
  }
  assert.ok(triangles>=15000&&triangles<=22000,key);
  const props={translation:3,rotation:4,scale:3};
  for(const a of j.animations)for(const c of a.channels){
   const s=a.samplers[c.sampler],times=W.accessor(doc,s.input).array,values=W.accessor(doc,s.output).array;
   assert.ok(sk.joints.includes(c.target.node));assert.ok(times.every((x,i)=>i===0||x>times[i-1]));
   assert.equal(values.length,times.length*props[c.target.path]);assert.ok(values.every(Number.isFinite));
   assert.ok(['STEP','LINEAR'].includes(s.interpolation),key);
  }
  assert.ok(spec.height>=1.35&&spec.height<=1.45);
 }
});
test('new rig animation switching keeps movement, reacts to hits, and varies boss attacks cosmetically',()=>{
 const Z=require('../assets/zombie-models.js'),action=()=>({reset(){return this},setEffectiveTimeScale(){return this},setEffectiveWeight(){return this},play(){return this},crossFadeFrom(){return this}});
 const rig={spec:Z.catalog.mascotte,actions:Object.fromEntries(['Idle','Walk','Attack','Hit','Special'].map(k=>[k,action()])),current:'Idle',elapsed:0,attackCount:0,wasAttack:false,hitHold:0,mixer:{update(){}}};
 const z={m:{userData:{pizza:rig}},rise:1,out:false,x:0,z:0,a:0,walkSpeed:.8,flinch:0};
 assert.ok(Z.update(z,3,.016));assert.equal(rig.current,'Walk');
 z.flinch=.18;Z.update(z,3,.016);assert.equal(rig.current,'Hit');z.flinch=0;Z.update(z,3,.3);assert.equal(rig.current,'Walk');
 for(let i=1;i<=3;i++){z.a=1;Z.update(z,.5,.016);assert.equal(rig.current,i===3?'Special':'Attack');z.a=0;Z.update(z,1,.4)}
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const s=read(p);assert.ok(s.includes('q.modelKind=ZFZombies.kind(!!q.boss,round)'));assert.ok(s.includes('ZFZombies.mount(z.m,spawn.shadowMat,z.modelKind)'));assert.ok(s.includes('q.hp*=5'));assert.ok(s.includes('ZFZombies.resetOrder()'));
 }
});

test('bosses telegraph a single hit and can be dodged without changing ordinary attacks',()=>{
 const C=require('../assets/zombie-combat.js');let hits=0;const hit=()=>hits++;
 const common={a:0};assert.equal(C.attack(common,.016,true,hit),'hit');assert.equal(hits,1);assert.equal(common.a,1.1);assert.equal(C.attack(common,.016,true,hit),'idle');
 for(const key of ['mascotte','directeur']){
  const z={a:0,boss:true,modelKind:key};const before=hits;
  assert.equal(C.attack(z,.016,true,hit),'windup');assert.equal(hits,before);assert.equal(z.a,1.1);
  const duration=C.bossProfile(z).windup;assert.equal(C.attack(z,duration/2,true,hit),'windup');
  assert.equal(C.attack(z,duration/2,false,hit),'miss');assert.equal(hits,before);
  z.a=0;C.attack(z,.016,true,hit);assert.equal(C.attack(z,duration+.01,true,hit),'hit');assert.equal(hits,before+1);
  assert.equal(C.attack(z,.016,true,hit),'idle');assert.equal(hits,before+1);
 }
});
test('impact direction, hitmarker priority, and fall poses remain bounded and finite',()=>{
 const C=require('../assets/zombie-combat.js'),z={x:0,z:0,heading:0,variant:0,m:{position:{y:0},rotation:{x:0,z:0},scale:{x:1}}};
 C.impact(z,{x:0,z:1});assert.ok(C.recoil(z).pitch<0);
 C.impact(z,{x:0,z:-1});assert.ok(C.recoil(z).pitch>0);
 C.impact(z,{x:1,z:0},true);assert.ok(C.recoil(z).roll>0);
 const p={x:0,z:0,yaw:0};assert.equal(C.indicator(p,{x:0,z:-1}),0);assert.equal(C.indicator(p,{x:1,z:0}),90);assert.equal(C.indicator(p,{x:-1,z:0}),-90);
 assert.ok(Math.abs(C.indicator(p,{x:0,z:1}))===180);
 assert.ok(C.marker(false,true,true).time>C.marker(true,false,false).time);
 for(const boss of [false,true]){z.boss=boss;const f=C.startFall(z,0);let q=C.fallPose(f);assert.equal(q.y,0);f.t=.6;q=C.fallPose(f);assert.ok(Math.abs(q.x)>1);assert.ok(!q.done);f.t=2;q=C.fallPose(f);assert.ok(q.done&&q.y<0);assert.equal(z.m.scale.x,1)}
});
test('all maps resolve combat through the shared module, initialize true boss HP, and clear cues',()=>{
 const C=require('../assets/zombie-combat.js');
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const c=read(p),func=c.slice(c.indexOf('function enemyAttack(z,dt)'),c.indexOf('function update(dt)'));
  const check=new Function('ZFCombat', 'let P={x:1,z:1,y:0,hp:100,hurt:9},easy=false,damageCue=null,blocked=false;const zy=z=>z.y||0,free=()=>!blocked;'+func+`
  const z={x:1.5,z:1,a:0};enemyAttack(z,.016);if(P.hp!==55||damageCue.x!==1.5)return false;
  z.a=0;blocked=true;enemyAttack(z,.016);if(P.hp!==55)return false;blocked=false;
  z.boss=true;z.modelKind='mascotte';enemyAttack(z,.016);if(P.hp!==55||!z.attackPending)return false;
  P.x=3;enemyAttack(z,.6);return P.hp===55&&z.attackPending===0
  `);assert.ok(check(C),p);
  assert.ok(c.includes('q.name=ZFZombies.catalog[q.modelKind].name;q.max=q.hp'));assert.ok(c.includes('id="damageCue"'));assert.ok(c.includes('damageCue=null'));assert.ok(c.includes('zombie-combat.js?v=2.3.1'));assert.ok(c.includes('ZFCombat.fallPose(f)'));assert.ok(c.includes('old.length>=12'));
 }
});

test('fine recovery backs out of furniture corners instead of oscillating at a blocked tile centre',()=>{
 const rows=['##########','#........#','#........#','#........#','#........#','#........#','#........#','#........#','##########'];
 // A U-shaped furniture pocket: the enemy must first move away from the player.
 const props=[[4.6,4,.35,1.3],[3.3,2.7,1.3,.28],[3.3,5.3,1.3,.28]];
 const g=makeNavGrid(rows,props),a=g.run({x:3.85,z:4},{x:7.8,z:4},35);
 assert.ok(a.d<.55,JSON.stringify(a.z));
 assert.ok(a.trace.some(([x])=>x<1.9),'must back out of the pocket');
 assert.ok(a.trace.every(([x,z])=>g.E.depth(x,z,.22,0)<.0001));
});
test('recovery retries an oscillating zombie even if tiny per-frame movements keep succeeding',()=>{
 const g=makeNavGrid(Array(10).fill('..........'),[[4,4,.55,.55]]),p={x:7,z:4};g.path(p);
 const z={x:3,z:4,sp:1.2,navAnchor:{x:3,z:4,t:.89},navRetry:0,navGoal:{x:4,z:4}};
 const goal=g.Nav.target(z,p,g.E,.02);
 assert.ok(goal&&z.navDetour?.length);
 assert.ok(g.Nav.clear(g.E,z.x,z.z,0,goal.x,goal.z,goal.y));
});
test('boss HUD reserves no blank warning row, and attack clips receive time to complete',()=>{
 const Z=require('../assets/zombie-models.js');
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html']){
  const s=read(p);assert.ok(s.includes('width:min(28vw,220px)'));assert.ok(s.includes('#bs .bossWarn{display:none'));assert.ok(s.includes('#bs[data-windup="1"] .bossWarn{display:block'));assert.ok(s.includes('zombieNav.walk(nx,nz,y,r,'));
 }
 const z={rise:1,a:.35,walkSpeed:.3};assert.equal(Z.state(z,1),'Attack');z.a=.20;assert.equal(Z.state(z,1),'Skate');
});

test('all pizza V2 levels preserve skeleton, actual textures and valid animation tracks',()=>{
 const W=require('../assets/weapon-models.js'),Z=require('../assets/zombie-models.js');
 const sizes={hd:[29339,2048],lod1:[16599,1024],lod2:[8521,512]};
 for(const [mode,[tris,res]] of Object.entries(sizes)){
  const spec=Z.pizzaSpec(mode),b=fs.readFileSync(path.join(__dirname,'..','assets','zombies',spec.file));
  const doc=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),j=doc.json;
  assert.equal(j.skins.length,1);const sk=j.skins[0];assert.equal(sk.joints.length,19);
  assert.deepEqual(j.animations.map(a=>a.name),['Idle','Skate','Hit','Attack']);
  const pbr=j.materials[0].pbrMetallicRoughness;assert.ok(pbr.baseColorTexture&&pbr.metallicRoughnessTexture&&j.materials[0].normalTexture);
  assert.equal(j.images.length,3);
  for(const name of ['normalTexture']){const img=j.images[j.textures[j.materials[0][name].index].source],v=j.bufferViews[img.bufferView],a=new DataView(doc.bin,v.byteOffset||0,v.byteLength);assert.equal(a.getUint32(16),res);assert.equal(a.getUint32(20),res)}
  assert.equal(j.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),0),tris);
  for(const n of j.nodes)if(n.skin!==undefined)for(const p of j.meshes[n.mesh].primitives){
   const joints=W.accessor(doc,p.attributes.JOINTS_0),weights=W.accessor(doc,p.attributes.WEIGHTS_0);
   assert.ok(joints.array.every(x=>x<sk.joints.length));assert.equal(joints.array.length,weights.array.length);
   for(let i=0;i<weights.array.length;i+=4)assert.ok(Math.abs(weights.array.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<.002);
  }
  for(const a of j.animations)for(const c of a.channels){const s=a.samplers[c.sampler],t=W.accessor(doc,s.input).array;assert.ok(sk.joints.includes(c.target.node));assert.ok(t.every((x,i)=>i===0||x>t[i-1]));assert.ok(W.accessor(doc,s.output).array.every(Number.isFinite))}
 }
 assert.equal(Z.pizzaMode('bad'),'hd');assert.equal(Z.pizzaSpec('v1').file,Z.catalog.pizza.file);
 for(const p of ['maps/funfair.html','maps/manor.html','maps/carnival.html'])assert.ok(read(p).includes('zombie-models.js?v=2.3.3'));
 assert.ok(read('index.html').includes("['v1','hd','lod1','lod2']"));
});
test('V2 loader uses separate color, normal, packed ORM maps and shared UV2; V1 remains matte',async()=>{
 const W=require('../assets/weapon-models.js'),Z=require('../assets/zombie-models.js');
 class Geometry{constructor(){this.a={}}setAttribute(k,x){this.a[k]=x}getAttribute(k){return this.a[k]}setIndex(){}computeBoundingBox(){}computeBoundingSphere(){}}
 class Material{constructor(options){Object.assign(this,options)}clone(){return new Material(this)}}
 class Track{constructor(name,times,values){Object.assign(this,{name,times,values})}}
 class Clip{constructor(name,duration,tracks){Object.assign(this,{name,duration,tracks})}}
 global.ZFWeapons=W;global.THREE={BufferGeometry:Geometry,BufferAttribute:class{},TextureLoader:class{async loadAsync(){return {}}},MeshStandardMaterial:Material,Vector2:class{constructor(x,y){this.x=x;this.y=y}},AnimationClip:Clip,QuaternionKeyframeTrack:Track,VectorKeyframeTrack:Track,sRGBEncoding:3001,LinearEncoding:3000,DoubleSide:2};
 try{
  for(const mode of ['v1','hd','lod1','lod2']){
   const spec=Z.pizzaSpec(mode),b=fs.readFileSync(path.join(__dirname,'..','assets','zombies',spec.file)),doc=W.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),m=await Z.load(doc,spec);
   assert.equal(m.regular.map.encoding,3001);assert.equal(m.skin.skinning,true);
   if(mode==='v1'){assert.equal(m.regular.normalMap,undefined);assert.equal(m.regular.metalness,0)}
   else{assert.equal(m.regular.normalMap.encoding,3000);assert.equal(m.regular.aoMap,m.regular.roughnessMap);assert.equal(m.regular.metalnessMap,m.regular.roughnessMap);assert.ok(Math.abs(m.regular.normalScale.x-.63)<.001);assert.ok(m.geometries.flat().every(g=>g.a.uv===g.a.uv2))}
  }
 }finally{delete global.THREE;delete global.ZFWeapons}
});

const studio=require('../assets/studio-layout.js');
function studioFlood(start,opened=[]){
 const q=[start],seen=new Set([start.join()]);for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,k=[X,Z].join(),t=studio.tile(X,Z);if(seen.has(k)||!(t==='.'||opened.includes(t)))continue;seen.add(k);q.push([X,Z]);}}return seen;
}
test('Studio Alpha scripts compile and are selected without deleting the old manor',()=>{
 assert.doesNotThrow(()=>new Function(read('maps/studio.html').match(/<script>([\s\S]*)<\/script>/)[1]));
 assert.doesNotThrow(()=>new Function(read('assets/studio-scenery.js')));
 assert.ok(read('index.html').includes('maps/studio.html'));
 assert.ok(!read('index.html').includes('maps/manor.html'));
 assert.ok(fs.existsSync(path.join(__dirname,'../maps/manor.html')));
});
test('Studio progression gates isolate both sets, full map opens, secret stays isolated',()=>{
 const closed=studioFlood([34,3]),all=studioFlood([34,3],Object.keys(studio.DOORS));
 assert.equal(closed.has('13,23'),false);assert.equal(closed.has('55,23'),false);
 for(const r of studio.rooms)assert.equal(all.has([Math.floor(r.x),Math.floor(r.z)].join()),r.id!=='secret',r.id);
 for(const [x,z,k,,id]of studio.items)assert.equal(all.has([x,z].join()),id!=='secret',k);
 assert.ok(studioFlood([12,40]).has(studio.items.find(i=>i[2]==='reward').slice(0,2).join()));
 assert.equal(studio.DOORS.A,750);assert.equal(studio.DOORS.C,1000);
});
test('Studio windows and fixtures have clear approach and no secret spawns',()=>{
 assert.equal(studio.windows.length,15);
 for(const w of studio.windows){assert.equal(studio.tile(w.x,w.z),'W');assert.equal(studio.tile(w.x-w.dx,w.z-w.dz),'.');assert.notEqual(studio.zone(w.x,w.z),'secret')}
 for(const [x,z,k]of studio.items){if(k==='part')continue;const[a,b]=studio.wallDir(x,z);assert.equal(studio.tile(x+a,z+b),'#');assert.equal(studio.tile(x-a,z-b),'.')}
 for(const k of ['hp','fast','revive','tap','stam','hatch','reward','bench','box','up'])assert.equal(studio.items.filter(i=>i[2]===k).length,1,k);
 assert.equal(studio.items.filter(i=>i[2]==='part').length,5);
 assert.equal(studio.items.filter(i=>i[2]==='lev').length,3);assert.equal(Object.keys(studio.trapSpecs).length,3);
});
test('Studio editing platform uses an accessible ramp; power and traps follow the new rules',()=>{
 assert.ok(Math.abs(studio.height(40,39))<.08);assert.equal(studio.height(46,39),1.45);
 for(let x=40;x<46;x+=.1)assert.ok(Math.abs(studio.height(x+.1,39)-studio.height(x,39))<.06);
 const s=read('maps/studio.html');assert.ok(s.includes('if(count===3){power=true'));assert.ok(s.includes('if(k==\'up\'&&!power)'));assert.ok(s.includes('secret=30'));assert.ok(s.includes('if(secret>0)continue;'));assert.ok(s.includes('pause=on?60:5'));
});

test('Studio shots reach every barricade zombie through intact boards but stop at solid alcove walls',()=>{
 const B=studio.backstage;
 for(const w of studio.windows){
  const X=w.x+.5-w.dx*1.6,Z=w.z+.5-w.dz*1.6,base=studio.windowLocal(w,X,Z).base,h=()=>base+1.12;
  const t=studio.traceShot(X,Z,w.dx,w.dz,h);
  assert.ok(t>1.6+B.spawn&&t<=1.6+B.end+.051,JSON.stringify(w)+' '+t);
  const low=studio.traceShot(X,Z,w.dx,w.dz,()=>base+.15),high=studio.traceShot(X,Z,w.dx,w.dz,()=>base+2.25);
  assert.ok(low<1.6&&high<1.6,'sill and lintel block');
  const side=studio.traceShot(X+w.dz*.6,Z-w.dx*.6,w.dx,w.dz,h);
  assert.ok(side<1.6+B.spawn,'side wall blocks');
  assert.ok(studio.traceShot(X,Z,w.dx,w.dz,h,{},(x,z)=>Math.hypot(x-X,z-Z)>.38)<.45,'scenery still blocks');
  assert.equal(studio.tile(w.x,w.z),'W');
 }
});
test('Studio shooting retains closed-door and ordinary wall occlusion',()=>{
 const x=22.5,z=8.5;
 const shut=studio.traceShot(x,z,1,0,()=>1),open=studio.traceShot(x,z,1,0,()=>1,{A:true});
 assert.ok(shut<2&&open>shut+2);
 const s=read('maps/studio.html');
 assert.ok(s.includes('L.traceShot(P.x,P.z,dx,dz,h,open'));
 assert.ok(s.includes("(w&&c=='W')")); // only zombie pathing, not player
});
test('Studio archive clue is shuffled per game, errors reset progress, and reward can be saved',()=>{
 const a=studio.createArchive(()=>0),b=studio.createArchive(()=>.99);
 assert.notDeepEqual(a.order,b.order);assert.equal(new Set(a.order).size,4);
 assert.equal(a.search(),false);assert.equal(a.take(),false);
 assert.equal(a.clue,false);assert.equal(a.read(),a.order.map(k=>studio.archiveLabels[k]).join(' → '));assert.equal(a.clue,true);
 assert.equal(a.press(a.order[0]),'correct');assert.equal(a.press(a.order[0]),'wrong');assert.equal(a.progress,0);
 assert.equal(a.press(a.order[0]),'correct');assert.equal(a.press(a.order[1]),'correct');assert.equal(a.press(a.order[2]),'correct');assert.equal(a.press(a.order[3]),'unlocked');
 assert.equal(a.search(),true);assert.equal(a.search(),false);assert.equal(a.claimed,false);
 a.defer();assert.equal(a.deferred,true);assert.equal(a.take(),false);
 a.reopen();assert.equal(a.take(),true);assert.equal(a.take(),false);assert.equal(a.claimed,true);
 assert.equal(b.progress,0);assert.equal(b.searched,false);
 assert.equal(studio.items.filter(i=>i[2].startsWith('archive_')).length,5);
});
test('Studio archive actions do not claim on search, and return leaves puzzle state intact',()=>{
 const s=read('maps/studio.html'),fragment=s.slice(s.indexOf('function leaveSecret'),s.indexOf("if(k=='part')"));
 const r=new Function('L',`let P={x:12,z:39.8,y:0,vy:0,pts:2000,guns:[{}],cur:0},secret=30,secretReturn={x:12,z:30},flowT=0,archive=L.createArchive(()=>0),IT=L.items,H=L.height,studio={updateArchive(){}},given=0;function say(){}function give(k){given++} const buy=(n,c,f)=>({t:n+' ('+c+')',f:()=>{if(P.pts>=c){P.pts-=c;f()}}}); `+fragment+`}return null} return {state:()=>({P,archive,given,secret}),leaveSecret,near,place(k){const[x,z]=IT.find(i=>i[2]===k);P.x=x+.5;P.z=z+.5;P.y=H(P.x,P.z)},enter(){secret=30;secretReturn={x:12,z:30}}}`)(studio);
 r.place('archive_clue');r.near().f();const a=r.state().archive;
 for(const k of a.order){r.place(k);r.near().f()}
 r.place('reward');r.near().f();assert.equal(r.state().given,0);
 r.near().defer();r.leaveSecret();r.enter();r.place('reward');assert.equal(r.near().t,'Rouvrir le coffre Tesla');r.near().f();r.near().f();
 assert.equal(r.state().given,1);assert.equal(r.state().P.pts,0);assert.equal(r.near().f,undefined);
});

test('Studio coffee shortcut joins the sets independently and preserves alternate return route',()=>{
 function go(start,doors,avoid=[]){
  const q=[start],seen=new Set([start.join()]);
  for(let i=0;i<q.length;i++){const[x,z]=q[i];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,k=[X,Z].join(),t=studio.tile(X,Z);if(seen.has(k)||avoid.includes(studio.zone(X+.5,Z+.5))||!(t==='.'||doors.includes(t)))continue;seen.add(k);q.push([X,Z]);}}
  return seen;
 }
 const direct=go([13,23],['F','G'],['lobby','court','cemetery','edit','secret']);
 assert.ok(direct.has('34,-7'));assert.ok(direct.has('55,23'));
 assert.ok(go([55,23],['C','D'],['cafe','service','cemetery','lobby','edit','secret']).has('13,23'));
 assert.ok(!go([13,23],['F'],['lobby','court','cemetery','edit','secret']).has('55,23'));
 assert.ok(!go([34,3],[]).has('13,23'));assert.ok(!go([34,3],[]).has('55,23'));
 assert.equal(studio.DOORS.F,750);assert.equal(studio.DOORS.G,750);
 assert.equal(studio.name(34,-7),'SALLE DE PAUSE CAFÉ');
 assert.equal(studio.name(26,-7),'COULOIR DES STUDIOS');
});
test('Studio coffee scenery and minimap include the new area without changing the combat rules',()=>{
 const art=read('assets/studio-scenery.js'),game=read('maps/studio.html');
 assert.ok(art.includes('cafe:cafeTile,service:concrete'));
 assert.ok(art.includes("['lobby','scifi','edit','secret','cafe','service']"));
 assert.ok(art.includes('hit(cx,cz,2.16,.72,0,1.48)'));
 assert.ok(game.includes("cafe:'#e9be6d99',service:'#c2d7b077'"));
 assert.ok(game.includes('studio-layout.js?v=3.0.5'));
});

test('Studio puzzle requires the secret archive clue and actions in four different rooms',()=>{
 const a=studio.createArchive(()=>.5),items=studio.items;
 assert.equal(a.press(a.order[0]),'clue');assert.equal(a.progress,0);
 assert.equal(items.find(i=>i[2]==='archive_clue')[4],'secret');
 assert.deepEqual(new Set(items.filter(i=>i[2] in studio.archiveLabels).map(i=>i[4])),new Set(['western','scifi','edit','court']));
 a.read();for(const k of a.order)a.press(k);assert.ok(a.unlocked);assert.ok(a.search());a.defer();assert.equal(a.take(),false);a.reopen();assert.ok(a.take());
});
test('Studio bench has five unique physical components and armor absorbs only available protection',()=>{
 assert.equal(new Set(Object.values(studio.partLabels)).size,5);
 assert.deepEqual(studio.absorbArmor(100,45),{armor:73,damage:18});
 assert.deepEqual(studio.absorbArmor(10,45),{armor:0,damage:35});
 assert.deepEqual(studio.absorbArmor(0,45),{armor:0,damage:45});
 const s=read('maps/studio.html');assert.ok(s.includes('Fabriquer le gilet renforcé'));assert.ok(s.includes("buy('Réparer le gilet',750"));assert.ok(s.includes("L.absorbArmor(P.armor,easy?28:45)"));
});
test('Studio clearance field routes around rotated caravans, honors gates and finds recovery positions',()=>{
 const F=require('../assets/studio-navigation'),L={W:12,D:10,DOORS:{A:750},height:()=>0,tile(x,z){return x<1||z<1||x>=11||z>=9?'#':x===6?'A':'.'}};
 const ob=[[4,5,1.9,.65,0,2,Math.PI/4],[8,5,1.7,.73,0,2,-Math.PI/4]];
 assert.ok(F.obstacleDepth(ob,5,4,.22,0)>.1);assert.equal(F.obstacleDepth(ob,5,6.6,.22,0),0);
 const nav=F.create(L,ob);nav.update({x:9,z:5},{A:false});assert.equal(nav.reachable(nav.node(2,5,0)),false);
 nav.update({x:9,z:5},{A:true});let n=nav.node(2,5,0),cost=nav.cost(n);assert.ok(cost>7);
 for(let i=0;i<100&&nav.cost(n)>0;i++){const k=nav.next(n);assert.ok(k);assert.ok(nav.cost(k)<nav.cost(n));assert.equal(F.obstacleDepth(ob,k.x,k.z,.22,0),0);n=k}
 assert.equal(nav.cost(n),0);const safe=nav.rescue(4,5,0,()=>true);assert.ok(safe&&nav.reachable(safe));assert.equal(F.obstacleDepth(ob,safe.x,safe.z,.22,0),0);
});
test('Studio barricade facade uses wall UV height rather than squeezed box texture',()=>{
 const a=read('assets/studio-scenery.js');assert.ok(a.includes('facadeBand(0,sillBase)'));assert.ok(a.includes('low/h,.5,low/h,.5,high/h'));assert.ok(a.includes('facadeBand(Bk.top,h)'));
});

test('Studio north cafe has only the two independent set accesses and negative coordinates route correctly',()=>{
 const L=studio,F=require('../assets/studio-navigation');
 const cafe=[34,-7],west=[13,23],east=[55,23],lobby=[34,3];
 const isolated=studioFlood(cafe);
 for(const p of [west,east,lobby,[34,23],[34,39]])assert.equal(isolated.has(p.join()),false,p.join());
 assert.ok(studioFlood(cafe,['F']).has(west.join()));
 assert.ok(!studioFlood(cafe,['F']).has(east.join()));
 assert.ok(studioFlood(cafe,['G']).has(east.join()));
 assert.ok(!studioFlood(cafe,['G']).has(west.join()));
 const linked=studioFlood(cafe,['F','G']);assert.ok(linked.has(west.join())&&linked.has(east.join()));assert.ok(!linked.has(lobby.join()));
 assert.equal(L.doorAxis.F,'z');assert.equal(L.doorAxis.G,'z');
 assert.notEqual(L.zone(34,32.7),'cafe');assert.ok(L.Z0< -7&&L.tile(34,-7)==='.');
 const n=F.create(L,[]);n.update({x:34,z:-7},{F:true,G:true});
 for(const [x,z] of [[13,23],[55,23],[34,-7],[7,7],[62,7]]){const p=n.node(x,z,L.height(x,z));assert.ok(n.reachable(p));assert.ok(Math.hypot(p.x-x,p.z-z)<.6)}
 assert.ok(!n.reachable(n.node(34,3,L.height(34,3))));
 n.update({x:34,z:-7},{F:false,G:false});assert.ok(!n.reachable(n.node(13,23,L.height(13,23))));assert.ok(n.reachable(n.node(34,-7,0)));
});

test('Studio pays exactly 500 points per archive action including mistakes; clues and claiming are free',()=>{
 const s=read('maps/studio.html'),fragment=s.slice(s.indexOf('function leaveSecret'),s.indexOf("if(k=='part')")),buy=s.slice(s.indexOf('const buy='),s.indexOf('function give('));
 const r=new Function('L',`let P={x:12,z:39.8,y:0,vy:0,pts:2499,guns:[{}],cur:0},secret=30,secretReturn={x:12,z:30},flowT=0,archive=L.createArchive(()=>0),IT=L.items,H=L.height,studio={updateArchive(){}},given=0;function say(){}function give(){given++} `+buy+fragment+`}return null} return {state:()=>({P,archive,given}),near,place(k){const[x,z]=IT.find(i=>i[2]===k);P.x=x+.5;P.z=z+.5;P.y=H(P.x,P.z)}}`)(studio);
 const {P,archive:a}=r.state();r.place(a.order[0]);assert.equal(r.near().f,undefined);r.place('archive_clue');r.near().f();assert.equal(P.pts,2499);
 r.place(a.order[1]);r.near().f();assert.equal(P.pts,1999);assert.equal(a.progress,0);
 for(const k of a.order.slice(0,3)){r.place(k);r.near().f()}assert.equal(P.pts,499);assert.equal(a.progress,3);
 r.place(a.order[3]);r.near().f();assert.equal(a.progress,3);assert.equal(P.pts,499);
 P.pts++;r.near().f();assert.equal(a.progress,4);assert.equal(P.pts,0);
 r.near().f?.();assert.equal(P.pts,0);r.place('reward');r.near().f();r.near().f();assert.equal(r.state().given,1);assert.equal(P.pts,0);
});
test('all maps stop firing at zero, reload from actual reserve, and switch only to a usable weapon',()=>{
 for(const file of ['studio','funfair','carnival','manor']){
  const s=read('maps/'+file+'.html'),head=s.slice(s.indexOf('function shoot()'),s.indexOf('w.a--;',s.indexOf('function shoot()')));
  const run=new Function('guns',`let P={guns,cur:0,rl:0},GUNS={pistol:[],smg:[]},cd=0,drinkT=0,shots=0,clicks=0,reloads=0,messages=[];function reload(){reloads++}function swap(){P.cur^=1}function say(t){messages.push(t)}function combatSound(){clicks++}`+head+`w.a--;shots++} return {shoot(){cd=0;shoot()},state:()=>({P,shots,clicks,reloads,messages})}`);
  const dry=run([{k:'pistol',a:1,r:0}]);for(let i=0;i<10;i++)dry.shoot();assert.equal(dry.state().shots,1,file);assert.equal(dry.state().P.guns[0].a,0);assert.equal(dry.state().clicks,9);
  const reserve=run([{k:'pistol',a:0,r:3}]);reserve.shoot();assert.equal(reserve.state().reloads,1);assert.equal(reserve.state().shots,0);
  const two=run([{k:'pistol',a:0,r:0},{k:'smg',a:1,r:0}]);two.shoot();two.shoot();two.shoot();assert.equal(two.state().P.cur,1);assert.equal(two.state().shots,1);assert.equal(two.state().P.guns[1].a,0);
 }
});
test('upgrades cost 3000 per level, cancel pending reloads and stop after two levels',()=>{
 assert.equal(studio.items.find(i=>i[2]==='up')[3],3000);
 for(const file of ['studio','funfair','carnival','manor']){
  const s=read('maps/'+file+'.html'),start=s.indexOf("if(k=='up')return w.up"),end=s.indexOf('});',s.indexOf("say('Arme améliorée",start))+3;
  const stmt=s.slice(start,end);const run=new Function(`let P={pts:6000,rl:1},w={k:'pistol',up:false,a:0,r:0},GUNS={pistol:[0,0,0,8,64]},c=3000,k='up';function say(){}const buy=(n,c,f)=>({t:n,f:()=>{if(P.pts>=c){P.pts-=c;f()}}});function near(){`+stmt+`}return {P,w,near}`)();
  run.near().f();assert.equal(run.w.up,1);assert.equal(run.P.pts,3000);assert.equal(run.P.rl,0);run.near().f();assert.equal(run.w.up,2);assert.equal(run.P.pts,0);assert.equal(run.near().f,undefined);assert.equal(run.w.a,16);
 }
});

test('weapon upgrades cache independent cosmetic materials, keeping transparent glass and originals intact',()=>{
 const W=require('../assets/weapon-models');
 class Color{constructor(v){this.v=v}lerp(c,t){this.v=[this.v,c.v,t];return this}getHex(){return this.v}copy(c){this.v=c.v;return this}}
 class Mat{constructor(){this.color=new Color('base');this.emissive=new Color(0);this.metalness=.1;this.roughness=.8;this.transparent=false}clone(){const out=new Mat;out.color=new Color(this.color.v);out.emissive=new Color(this.emissive.v);return out}}
 const previous=global.THREE;global.THREE={Color};
 try{const base=new Mat,one=W.upgradedMaterial(base,1),two=W.upgradedMaterial(base,2);assert.notEqual(one,base);assert.notEqual(two,one);assert.equal(base.color.v,'base');assert.equal(W.upgradedMaterial(base,1),one);assert.notDeepEqual(one.color.v,two.color.v);assert.ok(two.metalness>one.metalness);const glass=new Mat;glass.transparent=true;assert.equal(W.upgradedMaterial(glass,2),glass)}finally{global.THREE=previous}
});
test('Studio distinguishes trap buttons and power handles and removes the overlapping sill top',()=>{
 const s=read('maps/studio.html'),a=read('assets/studio-scenery.js');
 assert.ok(s.includes("faceSign(G,'PIÈGE · 1000 PTS'"));assert.ok(s.includes("faceSign(G,'COURANT'"));
 assert.ok(s.includes('powerHandles.push'));assert.ok(s.includes('fixtureLED.push'));
 assert.ok(a.includes('const sillH=.10,sillBase=Bk.bottom-sillH'));
 assert.ok(a.includes('Y+sillBase/2,Z,.956,sillBase,.94'));assert.ok(a.includes('Y+sillBase+sillH/2,Z,.956,sillH,1.024'));
 assert.ok(!a.includes('Y+Bk.bottom-.05'));
 assert.ok(s.includes('archive.clue?(secret>0?archive.order.map')); 
});
