/* Shared visual-only arcade payloads. Hit detection and damage remain in each map.
   Every object uses shared geometry/materials and a small bounded pool. */
const ZFEffects=(()=>{
 const profiles=Object.freeze({
  pistol:{kind:'confetti',color:'#ff6caa',accent:'#ffdc50',speed:38,arc:.025,spin:14,back:.069,pitch:.20,drop:.16,tilt:.63,roll:.38,hand:.15,reload:'card',audio:[1,.07,.12,1750,370,92,.14,'triangle']},
  smg:{kind:'candy',color:'#ff634b',accent:'#fff4cf',speed:48,arc:.01,spin:17,back:.037,pitch:.10,drop:.14,tilt:.38,roll:.23,hand:.18,reload:'drum',audio:[.77,.045,.075,2400,290,105,.12,'square']},
  pompe:{kind:'toast',color:'#d89b50',accent:'#ffe0a2',speed:27,arc:.10,spin:8,back:.125,pitch:.29,drop:.21,tilt:.48,roll:.16,hand:.26,reload:'toast',audio:[1.34,.09,.19,950,155,50,.20,'triangle']},
  lourd:{kind:'rocket',color:'#ffbe33',accent:'#f34b4b',speed:42,arc:.03,spin:6,back:.048,pitch:.12,drop:.24,tilt:.29,roll:.12,hand:.22,reload:'belt',audio:[.88,.055,.10,1700,180,60,.14,'sawtooth']},
  sniper:{kind:'bowling',color:'#ae70ff',accent:'#38245a',speed:24,arc:.04,spin:12,back:.15,pitch:.33,drop:.22,tilt:.31,roll:.32,hand:.25,reload:'ball',audio:[1.4,.11,.25,600,100,35,.23,'triangle']},
  gros:{kind:'flamingo',color:'#ff66a3',accent:'#ffb4db',speed:25,arc:.08,spin:3,back:.16,pitch:.34,drop:.24,tilt:.32,roll:.27,hand:.22,reload:'pink',audio:[1.45,.115,.26,720,240,40,.22,'sawtooth']},
  frelon:{kind:'honey',color:'#ffb52e',accent:'#ffe387',speed:34,arc:.07,spin:7,back:.029,pitch:.075,drop:.16,tilt:.39,roll:.30,hand:.19,reload:'hive',audio:[.72,.05,.083,1900,460,180,.12,'sine']},
  eventail:{kind:'wave',color:'#64e5ff',accent:'#ff57bf',speed:32,arc:0,spin:2,back:.095,pitch:.17,drop:.15,tilt:.29,roll:.48,hand:.16,reload:'cell',audio:[1.14,.085,.20,2000,450,75,.18,'sawtooth']},
  laser:{kind:'plunger',color:'#48edff',accent:'#9e71ff',speed:48,arc:.015,spin:4,back:.044,pitch:.115,drop:.19,tilt:.42,roll:.20,hand:.23,reload:'battery',audio:[1.06,.08,.14,3200,1200,220,.15,'sine']},
  cowboy:{kind:'gnome',color:'#ee4a44',accent:'#e8f4e3',speed:25,arc:.18,spin:5,back:.10,pitch:.25,drop:.22,tilt:.51,roll:.29,hand:.27,reload:'gnome',audio:[1.16,.085,.18,1300,360,60,.17,'triangle']},
  tesla:{kind:'plasma',color:'#48cfff',accent:'#eaffff',speed:52,arc:0,spin:11,back:.13,pitch:.20,drop:.21,tilt:.35,roll:.2,hand:.24,reload:'capacitor',audio:[1.35,.10,.23,3800,760,85,.22,'sawtooth']}
 });
 const active=[],pool=new Map(),templates=new Map(),geos={},mats={};
 const MAX=64,MAX_PER_KIND=8;
 const profile=k=>profiles[k];
 function geometry(k){if(geos[k])return geos[k];const T=THREE;return geos[k]=k==='ball'?new T.SphereGeometry(.5,10,8):k==='cone'?new T.ConeGeometry(.5,1,9):k==='tube'?new T.CylinderGeometry(.5,.5,1,10):k==='ring'?new T.TorusGeometry(.5,.11,6,16):new T.BoxGeometry(1,1,1)}
 function material(c){return mats[c]||(mats[c]=new THREE.MeshBasicMaterial({color:c}))}
 function part(g,kind,c,x,y,z,sx,sy,sz,rx=0,rz=0){const m=new THREE.Mesh(geometry(kind),material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,0,rz);g.add(m);return m}
 function template(k){if(templates.has(k))return templates.get(k);const p=profiles[k],g=new THREE.Group(),c=p.color,a=p.accent;
  if(p.kind==='confetti'){for(let i=0;i<5;i++)part(g,'box',[c,a,'#66e9be','#973bff','#ff7a42'][i],Math.cos(i*2.4)*.06,Math.sin(i*2.4)*.06,-i*.027,.06,.025,.10,i*.44,i*.8)}
  else if(p.kind==='candy'){part(g,'ball',c,0,0,0,.14,.10,.18);part(g,'ring',a,0,0,0,.105,.105,.09);part(g,'cone',a,0,0,-.12,.10,.12,.10,Math.PI/2)}
  else if(p.kind==='toast'){part(g,'box','#a85f27',0,0,0,.17,.22,.07);part(g,'box',a,0,0,.009,.139,.185,.066);part(g,'box','#bd8440',.035,.035,.05,.035,.035,.012)}
  else if(p.kind==='rocket'){part(g,'tube',c,0,0,0,.095,.23,.095,Math.PI/2);part(g,'cone',a,0,0,.15,.13,.16,.13,Math.PI/2);part(g,'cone','#fff0ad',0,0,-.19,.10,.24,.10,-Math.PI/2)}
  else if(p.kind==='bowling'){part(g,'ball',c,0,0,0,.29,.29,.29);for(const [x,y] of [[-.055,.035],[.047,.042],[0,-.055]])part(g,'ball',a,x,y,.13,.052,.052,.04)}
  else if(p.kind==='flamingo'){part(g,'ball',c,0,0,0,.15,.20,.25);part(g,'tube',c,0,.12,.065,.065,.16,.065,-.45);part(g,'ball',a,0,.20,.13,.10,.105,.11);part(g,'cone','#ffdd8c',0,.19,.215,.055,.085,.055,Math.PI/2)}
  else if(p.kind==='honey'){part(g,'ball',c,0,0,0,.14,.14,.20);part(g,'cone',a,0,0,-.11,.095,.15,.095,-Math.PI/2);part(g,'ball','#fff1a3',.035,.035,.035,.035,.035,.055)}
  else if(p.kind==='wave'){part(g,'ring',c,0,0,0,.32,.32,.09);part(g,'ring',a,0,0,-.12,.23,.23,.06)}
  else if(p.kind==='plunger'){part(g,'tube',a,0,0,-.07,.045,.24,.045,Math.PI/2);part(g,'cone',c,0,0,.08,.20,.12,.20,Math.PI/2);part(g,'ring','#e7ffff',0,0,.13,.22,.22,.06);part(g,'box',c,.075,.035,-.09,.035,.035,.20,0,.25)}
  else if(p.kind==='gnome'){part(g,'tube','#327c58',0,-.065,0,.16,.16,.15);part(g,'ball','#ffd2a3',0,.04,0,.14,.14,.14);part(g,'cone',c,0,.18,0,.18,.25,.18);part(g,'cone',a,0,-.015,.065,.13,.15,.09,Math.PI);part(g,'ball','#2a2933',0,.045,.08,.04,.031,.04)}
  else if(p.kind==='plasma'){part(g,'ball',a,0,0,0,.14,.14,.22);for(let i=0;i<3;i++)part(g,'ring',c,0,0,-i*.08,.23-i*.04,.23-i*.04,.06);}
  templates.set(k,g);return g;
 }
 function duration(k,d){const p=profiles[k];return Math.max(.095,Math.min(.48,d/p.speed))}
 function pathAt(q,arc){return 4*q*(1-q)*arc}
 function launch(scene,k,from,to){if(!profiles[k]||active.length>=MAX||from.distanceTo(to)<.09)return false;const bucket=pool.get(k)||[],o=bucket.pop()||template(k).clone(true);pool.set(k,bucket);o.position.copy(from);o.lookAt(to);o.scale.setScalar(1);const rot=o.quaternion.clone();scene.add(o);active.push({scene,k,o,from:from.clone(),to:to.clone(),rot,t:0,d:duration(k,from.distanceTo(to))});return true}
 function dispose(f){f.scene.remove(f.o);const b=pool.get(f.k);if(b.length<MAX_PER_KIND)b.push(f.o)}
 function tick(dt,impact){for(let i=active.length-1;i>=0;i--){const f=active[i],p=profiles[f.k];f.t+=dt;const q=Math.min(1,f.t/f.d);f.o.position.copy(f.from).lerp(f.to,q);f.o.position.y+=pathAt(q,p.arc);f.o.quaternion.copy(f.rot);f.o.rotateZ(f.t*p.spin);if(f.t>=f.d){if(impact)impact(f.to,p);dispose(f);active.splice(i,1)}}}
 function clear(){for(const f of active)dispose(f);active.length=0}
 function reloadShape(k){const p=profiles[k];if(!p)return null;return {card:['box',.042,.115,.065],drum:['tube',.10,.075,.10],toast:['box',.105,.075,.035],belt:['tube',.06,.14,.06],ball:['ball',.13,.13,.13],pink:['ball',.09,.13,.09],hive:['ball',.10,.13,.10],cell:['box',.05,.11,.06],battery:['tube',.07,.12,.07],gnome:['cone',.10,.16,.10],capacitor:['tube',.09,.15,.09]}[p.reload]}
 function animateParts(gun,k,shot,reload,dt){const parts=gun.userData.weaponParts||{},r=Math.sin(Math.PI*reload),s=Math.min(1,shot),seat=reload>.70&&reload<.90?Math.sin((reload-.70)/.20*Math.PI):0;
  const move=(name,axis,v)=>{const a=parts[name];if(a)a.o.position[axis]=a.pos[axis]+v},rot=(name,axis,v)=>{const a=parts[name];if(a)a.o.rotation[axis]=a.rot[axis]+v};
  const spin=(name,axis,v)=>{const a=parts[name];if(a)a.o.rotation[axis]+=dt*v};
  if(k==='lourd'){spin('Rotor','x',s*24);move('Belt','y',-.19*r);rot('Belt','z',.20*r)}
  if(k==='smg'){spin('MintDrum','z',s*15);rot('GlobeLid','z',r*.95);move('GlobeLid','y',r*.10)}
  if(k==='pistol'){spin('Drum','x',s*12);move('Drum','z',-.13*r)}
  if(k==='pompe'){rot('Lever','z',-.6*s-.8*seat);move('Toast_1','y',.15*s+.14*r);move('Toast_2','y',.11*s+.12*r)}
  if(k==='sniper')move('BowlingBall','x',-.15*s-.13*r);
  if(k==='gros'){move('Flamingo_Main','x',-.12*s-.09*r);move('Flamingo_Main','y',.11*r)}
  if(k==='frelon')rot('Hive','x',.1*Math.sin(s*9)+r*.3);
  if(k==='eventail'){move('Chain_Top','x',.027*Math.sin(s*22));move('Chain_Bottom','x',-.027*Math.sin(s*22));move('Belt','y',-.12*r)}
  if(k==='laser'){move('MainPlunger','x',-.14*s);move('AuxPlunger','x',-.07*s);move('Battery','y',-.12*r)}
  if(k==='tesla'){move('Battery','y',-.18*r);spin('CopperCoil','x',s*9)}
  if(k==='cowboy'){move('BowString','x',-.16*s);move('Gnome_1','y',.08*r);move('Gnome_2','y',.08*r)}
 }
 return {profiles,profile,launch,tick,clear,duration,pathAt,reloadShape,geometry,animateParts,activeCount:()=>active.length};
})();
if(typeof module!=='undefined')module.exports=ZFEffects;
