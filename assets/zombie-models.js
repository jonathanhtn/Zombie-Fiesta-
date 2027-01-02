/* Original Zombie Fiesta character GLBs: shared geometry/atlas, independent skeletons and
   animation mixers. The existing lightweight zombies remain the fallback. */
const ZFZombies=(()=>{
  const base=typeof document!=='undefined'&&document.currentScript?new URL('zombies/',document.currentScript.src).href:'';
  const MAX=5, MAX_BOSS=1, HEIGHT=1.42, SOURCE_HEIGHT=2.285;
  const catalog=Object.freeze({
    pizza:{file:'zombie_livreur_pizza_3d.glb',name:'Livreur de pizza',height:1.42,source:2.285,ground:-.005,motion:'Skate'},
    touriste:{file:'zombie_touriste_3d.glb',name:'Touriste en vacances',height:1.40,source:2.165,ground:-.007,motion:'Walk'},
    clown:{file:'zombie_clown_3d.glb',name:'Clown forain',height:1.43,source:2.2955,ground:-.01128,motion:'Walk'},
    mascotte:{file:'zombie_mascotte_3d.glb',name:'Mascotte éventrée',height:1.42,source:2.8828,ground:-.01735,motion:'Walk',boss:true},
    directeur:{file:'zombie_directeur_3d.glb',name:'Directeur du supermarché',height:1.42,source:2.40844,ground:-.04008,motion:'Walk',boss:true}
  });
  // The original file is deliberately retained for an exact in-game A/B test.
  const pizzaVariants=Object.freeze({
    v1:{file:catalog.pizza.file,ground:-.005},
    hd:{file:'zombie_livreur_pizza_v2.glb',ground:-.005},
    lod1:{file:'zombie_livreur_pizza_v2_lod1.glb',ground:-.034914},
    lod2:{file:'zombie_livreur_pizza_v2_lod2.glb',ground:-.034914}
  });
  const pizzaMode=value=>Object.hasOwnProperty.call(pizzaVariants,value)?value:'hd';
  const selectedPizza=pizzaMode(typeof location!=='undefined'?new URLSearchParams(location.search).get('pizza'):null);
  function pizzaSpec(mode){return {...catalog.pizza,...pizzaVariants[pizzaMode(mode)],key:'pizza'}}
  // Distinct stride cadence for each character, normalized to world speed.
  const gait={pizza:{speed:.95,min:.40,max:1.55},touriste:{speed:.78,min:.32,max:1.9},clown:{speed:.83,min:.34,max:1.9},mascotte:{speed:.73,min:.30,max:1.7},directeur:{speed:.80,min:.30,max:1.65}};
  const normal=['pizza','touriste','clown'],models=new Map(),pending=new Map(),broken=new Set();
  let active=0,activeBoss=0,ordinal=0;
  function kind(boss,round){return boss?Math.floor(round/3)%2?'mascotte':'directeur':normal[ordinal++%normal.length]}
  function resetOrder(){ordinal=0}
  const nodeName=i=>'PizzaNode_'+i;
  function geometry(doc,p,T){
    const g=new T.BufferGeometry(),attrs={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'};
    for(const [key,index] of Object.entries(p.attributes)){
      if(!attrs[key])continue;
      const a=ZFWeapons.accessor(doc,index);
      g.setAttribute(attrs[key],new T.BufferAttribute(a.array,a.n,a.normalized));
    }
    if(g.getAttribute('uv')&&doc.json.materials[p.material??0]?.pbrMetallicRoughness?.metallicRoughnessTexture)g.setAttribute('uv2',g.getAttribute('uv'));
    const a=ZFWeapons.accessor(doc,p.indices);
    g.setIndex(new T.BufferAttribute(a.array,1));g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
  function clips(doc,T){
    const prop={translation:'position',rotation:'quaternion',scale:'scale'};
    return doc.json.animations.map(a=>new T.AnimationClip(a.name,-1,a.channels.map(c=>{
      const s=a.samplers[c.sampler],times=ZFWeapons.accessor(doc,s.input).array,values=ZFWeapons.accessor(doc,s.output).array;
      const Track=c.target.path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
      return new Track(nodeName(c.target.node)+'.'+prop[c.target.path],times,values,s.interpolation==='STEP'?T.InterpolateDiscrete:T.InterpolateLinear);
    })));
  }
  async function load(doc,spec){
    const T=THREE,j=doc.json;
    if(j.skins.length!==1||!['Idle',spec.motion,'Attack'].every(n=>j.animations.some(a=>a.name===n)))throw Error('Character rig invalid');
    const material=j.materials[0],pbr=material.pbrMetallicRoughness||{};
    async function texture(info,color=false){
      if(!info)return null;
      const img=j.images[j.textures[info.index].source],v=j.bufferViews[img.bufferView],offset=v.byteOffset||0;
      const url=URL.createObjectURL(new Blob([doc.bin.slice(offset,offset+v.byteLength)],{type:img.mimeType}));
      let map;try{map=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
      map.flipY=false;map.encoding=color?T.sRGBEncoding:T.LinearEncoding;map.anisotropy=2;return map;
    }
    const [map,normalMap,orm]=await Promise.all([texture(pbr.baseColorTexture,true),texture(material.normalTexture),texture(pbr.metallicRoughnessTexture)]);
    // V2 packs occlusion, roughness and metalness into R/G/B respectively.
    // The old assets retain their original matte look.
    const options={map,metalness:pbr.metallicFactor??(orm?1:0),roughness:pbr.roughnessFactor??(orm?1:.82),side:T.DoubleSide};
    if(normalMap){options.normalMap=normalMap;const strength=material.normalTexture.scale??1;options.normalScale=new T.Vector2(strength,strength);}
    if(orm){options.roughnessMap=orm;options.metalnessMap=orm;options.aoMap=orm;options.aoMapIntensity=.85;}
    const regular=new T.MeshStandardMaterial(options);
    const skin=regular.clone();skin.skinning=true;
    const geometries=j.meshes.map(m=>m.primitives.map(p=>geometry(doc,p,T)));
    const matrices=ZFWeapons.accessor(doc,j.skins[0].inverseBindMatrices).array;
    return {j,regular,skin,geometries,matrices,clips:clips(doc,T),spec};
  }
  function request(key){
    if(key===undefined){
      // Three ordinary enemies first. Bosses load in the background afterwards.
      return Promise.all(normal.map(k=>request(k))).then(()=>Promise.all(['mascotte','directeur'].map(k=>request(k))));
    }
    const spec=key==='pizza'?pizzaSpec(selectedPizza):catalog[key];if(!spec)return Promise.resolve(false);
    const fetchModel=s=>fetch(base+s.file).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>load(ZFWeapons.decode(b),s));
    if(!pending.has(key))pending.set(key,fetchModel(spec).catch(e=>{
      if(key==='pizza'&&selectedPizza!=='v1'){console.warn('Zombie Fiesta: V2 pizza fallback V1',e);return fetchModel(pizzaSpec('v1'))}
      throw e;
    }).then(m=>{models.set(key,m);return true}).catch(e=>{console.warn('Zombie Fiesta: '+key+' fallback',e);return false}));
    return pending.get(key);
  }
  function create(m,T){
    const {j,regular,skin,geometries,matrices,spec}=m,def=j.skins[0],jointSet=new Set(def.joints);
    const nodes=j.nodes.map((n,i)=>{
      const o=jointSet.has(i)?new T.Bone():new T.Group();o.name=nodeName(i);
      if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o;
    });
    const root=new T.Group(),skinned=[];
    j.nodes.forEach((n,i)=>{
      for(const child of n.children||[])nodes[i].add(nodes[child]);
      if(n.mesh!==undefined&&n.name!=='SparkFX')for(const g of geometries[n.mesh]){
        const mesh=n.skin!==undefined?new T.SkinnedMesh(g,skin):new T.Mesh(g,regular);
        if(n.skin!==undefined){skinned.push(mesh);mesh.frustumCulled=false}
        nodes[i].add(mesh);
      }
    });
    for(const i of j.scenes[j.scene||0].nodes)if(j.nodes[i].name!=='SparkFX')root.add(nodes[i]);
    root.updateMatrixWorld(true);
    const skeleton=new T.Skeleton(def.joints.map(i=>nodes[i]),def.joints.map((_,i)=>new T.Matrix4().fromArray(matrices,i*16)));
    for(const mesh of skinned)mesh.bind(skeleton,new T.Matrix4());
    // The exported pizza is a separate prop; preserve its original world pose
    // but parent it to the right hand so it follows the attack.
    const hand=j.nodes.findIndex(n=>n.name==='Hand_R'),pizza=j.nodes.findIndex(n=>n.name==='Pizza');
    if(hand>=0&&pizza>=0)nodes[hand].attach(nodes[pizza]);
    const mixer=new T.AnimationMixer(root),actions=Object.fromEntries(m.clips.map(c=>[c.name,mixer.clipAction(c)]));
    actions.Idle.play();mixer.update(0);
    for(const name of ['Attack','Special'])if(actions[name]){
      actions[name].setLoop(T.LoopOnce,1);actions[name].clampWhenFinished=true;
    }
    // Source faces +X; the existing enemy controller faces +Z.
    const scale=spec.height/spec.source;root.rotation.y=-Math.PI/2;root.scale.setScalar(scale);root.position.y=-spec.ground*scale;
    return {root,skeleton,mixer,actions,current:'Idle',elapsed:0,spec,key:spec.key||Object.keys(catalog).find(k=>catalog[k]===spec),attackCount:0,wasAttack:false,hitHold:0,pace:1,phase:Math.random()};
  }
  function mount(parent,shadowMaterial,key='pizza'){
    const model=models.get(key),spec=catalog[key];
    if(!model||!spec||broken.has(key)||parent.userData.pizza||(spec.boss?activeBoss>=MAX_BOSS:active>=MAX))return false;
    let rig;
    try{rig=create(model,THREE)}catch(e){broken.add(key);console.warn('Zombie Fiesta: '+key+' rig fallback',e);return false}
    // Only replace visuals after the full rig was constructed successfully.
    for(const o of [...parent.children]){
      if(o.material===shadowMaterial)continue;
      o.traverse(child=>{if(child.isInstancedMesh&&typeof child.dispose==='function')child.dispose()});parent.remove(o);
    }
    parent.userData.limbs=null;parent.userData.pizza=rig;parent.add(rig.root);if(spec.boss)activeBoss++;else active++;return true;
  }
  function state(z,d){
    const barricade=z.out&&z.climb===undefined&&Math.hypot(z.x-z.wx-z.dx*.65,z.z-z.wz-z.dz*.65)<=.1;
    if(z.rise<1)return 'Idle';
    if(barricade||z.attackPending>0||z.a>(z.boss?.10:.26)||z.out&&z.climb!==undefined)return 'Attack';
    return z.walkSpeed>(['Skate','Walk'].includes(z.m?.userData?.pizza?.current)?.045:.11)?'Skate':'Idle';
  }
  function update(z,d,dt){
    const rig=z.m.userData.pizza;if(!rig)return false;
    const semantic=state(z,d),attacking=semantic==='Attack',motion=rig.spec.motion;
    let next=semantic==='Skate'?motion:semantic;
    // A barricade has its own repeated strike cycle. Never restart an attack
    // every frame; one complete clip plays for each strike.
    const barricade=attacking&&z.out&&z.climb===undefined;
    const newStrike=attacking&&(!rig.wasAttack||barricade&&z.t<(rig.lastBarricadeT??0));
    if(newStrike)rig.attackCount++;
    rig.lastBarricadeT=z.t||0;rig.wasAttack=attacking;
    if(attacking&&rig.actions.Special&&rig.attackCount%3===0)next='Special';
    if(!attacking&&z.rise>=1&&rig.actions.Hit){
      if((z.flinch||0)>.13&&rig.current!=='Hit')rig.hitHold=.22;
      rig.hitHold=Math.max(0,rig.hitHold-dt);if(rig.hitHold>0)next='Hit';
    }else rig.hitHold=0;
    if(next!==rig.current||newStrike&&attacking){
      const action=rig.actions[next],old=rig.actions[rig.current];
      action.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if(attacking){
        const length=action.getClip?.().duration||1;
        const duration=barricade?1.32:rig.spec.boss?.95:.76;
        action.setEffectiveTimeScale(length/duration);
      }else if(next===motion&&rig.phase!==undefined){
        action.time=(action.getClip?.().duration||1)*rig.phase;rig.phase=undefined;
      }
      if(old!==action)action.crossFadeFrom(old,attacking?.09:next==='Hit'?.09:.21,false);
      rig.current=next;
    }
    const profile=gait[rig.key]||gait.touriste;
    const wanted=Math.max(profile.min,Math.min(profile.max,(z.walkSpeed||0)/profile.speed));
    rig.pace=(rig.pace??wanted)+(wanted-(rig.pace??wanted))*(1-Math.exp(-dt*7));
    rig.actions[motion].setEffectiveTimeScale(rig.pace);
    // Refresh all close or attacking rigs every frame; distant walkers only
    // use the existing lower sampling rate. No extra skeletons or meshes.
    rig.elapsed+=dt;
    if(d<9||attacking||rig.elapsed>=.075){rig.mixer.update(rig.elapsed);rig.elapsed=0}
    return true;
  }
  function release(parent){
    const r=parent.userData.pizza;if(!r)return;
    r.mixer.stopAllAction();r.mixer.uncacheRoot(r.root);if(r.skeleton.dispose)r.skeleton.dispose();
    parent.remove(r.root);delete parent.userData.pizza;if(r.spec.boss)activeBoss=Math.max(0,activeBoss-1);else active=Math.max(0,active-1);
  }
  return {catalog,pizzaVariants,pizzaMode,pizzaSpec,selectedPizza,kind,resetOrder,request,mount,update,release,state,clips,create,load,geometry,MAX,MAX_BOSS,HEIGHT,SOURCE_HEIGHT,ready:(key='pizza')=>models.has(key)};
})();
if(typeof module!=='undefined')module.exports=ZFZombies;
