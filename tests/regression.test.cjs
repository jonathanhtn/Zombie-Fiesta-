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
test('ten GLB models contain supported indexed geometry and embedded textures with coherent FPS placement',()=>{
 const W=require('../assets/weapon-models.js');
 assert.equal(Object.keys(W.catalog).length,10);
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
  assert.ok(c.includes('../assets/weapon-models.js?v=2.2.0'));
  assert.ok(c.includes('ZFWeapons.mount(w.k,gun,gun===mainGun)'));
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
test('all ten projectile profiles have unique payloads, sounds, reloads and finite travel',()=>{
 const W=require('../assets/weapon-models.js'),E=require('../assets/weapon-effects.js');
 assert.deepEqual(Object.keys(E.profiles).sort(),Object.keys(W.catalog).sort());
 for(const key of ['kind','reload'])assert.equal(new Set(Object.values(E.profiles).map(p=>p[key])).size,10);
 assert.equal(new Set(Object.values(E.profiles).map(p=>p.audio.join())).size,10);
 for(const k of Object.keys(W.catalog)){const p=E.profile(k);assert.ok(E.duration(k,15)>=.095&&E.duration(k,15)<=.48);assert.ok(p.back>0&&p.pitch>0&&E.reloadShape(k).length===4);assert.equal(E.pathAt(0,p.arc),0);assert.equal(E.pathAt(1,p.arc),0)}
});
test('projectile groups are bounded, arrive once, and reset safely',()=>{
 const E=require('../assets/weapon-effects.js');
 class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z});return this}setScalar(x){return this.set(x,x,x)}copy(v){return this.set(v.x,v.y,v.z)}clone(){return new V(this.x,this.y,this.z)}lerp(v,q){return this.set(this.x+(v.x-this.x)*q,this.y+(v.y-this.y)*q,this.z+(v.z-this.z)*q)}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}}
 class Obj{constructor(){this.position=new V;this.rotation=new V;this.scale=new V;this.quaternion=new V;this.children=[]}add(o){this.children.push(o)}remove(o){this.children=this.children.filter(x=>x!==o)}lookAt(){}rotateZ(z){this.rotation.z=z}clone(){const o=new Obj;o.children=this.children.slice();return o}}
 const prev=global.THREE;global.THREE={Group:Obj,Mesh:Obj,BoxGeometry:Obj,SphereGeometry:Obj,ConeGeometry:Obj,CylinderGeometry:Obj,TorusGeometry:Obj,MeshBasicMaterial:Obj};
 try{const world=new Obj,from=new V(0,0,0),to=new V(0,0,12);for(const k of Object.keys(E.profiles))assert.ok(E.launch(world,k,from,to));assert.equal(E.activeCount(),10);for(let i=0;i<60;i++)E.launch(world,'pistol',from,to);assert.equal(E.activeCount(),64);let impacts=0;E.tick(.05,()=>impacts++);assert.equal(impacts,0);E.tick(.5,()=>impacts++);assert.equal(impacts,64);assert.equal(world.children.length,0);assert.equal(E.activeCount(),0);E.tick(.5,()=>impacts++);assert.equal(impacts,64);assert.ok(E.launch(world,'cowboy',from,to));E.clear();assert.equal(world.children.length,0);assert.equal(E.activeCount(),0)}finally{global.THREE=prev}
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
  const s=read(p);assert.ok(s.includes('zombie-models.js?v=2.2.0'));assert.ok(s.includes('ZFZombies.request()'));assert.ok(s.includes('ZFZombies.release(m)'));assert.ok(s.includes('!z.boss&&z.rise<1'));assert.ok(s.includes('if(ZFZombies.update(z,d,dt))return;'));assert.ok(s.includes('rigZombie(m);S.add(m)'));
 }
});
