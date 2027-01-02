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
    const img=j.images[j.textures[j.materials[0].pbrMetallicRoughness.baseColorTexture.index].source],v=j.bufferViews[img.bufferView],offset=v.byteOffset||0;
    const url=URL.createObjectURL(new Blob([doc.bin.slice(offset,offset+v.byteLength)],{type:img.mimeType}));
    let map;
    try{map=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
    map.flipY=false;map.encoding=T.sRGBEncoding;map.anisotropy=2;
    const regular=new T.MeshStandardMaterial({map,metalness:0,roughness:.82,side:T.DoubleSide});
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
    const spec=catalog[key];if(!spec)return Promise.resolve(false);
    if(!pending.has(key))pending.set(key,fetch(base+spec.file).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>load(ZFWeapons.decode(b),spec)).then(m=>{models.set(key,m);return true}).catch(e=>{console.warn('Zombie Fiesta: '+key+' fallback',e);return false}));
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
    // Source faces +X; the existing enemy controller faces +Z.
    const scale=spec.height/spec.source;root.rotation.y=-Math.PI/2;root.scale.setScalar(scale);root.position.y=-spec.ground*scale;
    return {root,skeleton,mixer,actions,current:'Idle',elapsed:0,spec,attackCount:0,wasAttack:false,hitHold:0};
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
    if(barricade||z.attackPending>0||z.a>.63||z.out&&z.climb!==undefined)return 'Attack';
    return z.walkSpeed>(['Skate','Walk'].includes(z.m?.userData?.pizza?.current)?.045:.11)?'Skate':'Idle';
  }
  function update(z,d,dt){
    const rig=z.m.userData.pizza;if(!rig)return false;
    const semantic=state(z,d),attacking=semantic==='Attack',motion=rig.spec.motion;
    let next=semantic==='Skate'?motion:semantic;
    if(attacking&&!rig.wasAttack)rig.attackCount++;
    rig.wasAttack=attacking;
    // The exported Specials are cosmetic variations, retaining the original
    // attack interval and damage. Hit animations never delay movement.
    if(attacking&&rig.actions.Special&&rig.attackCount%3===0)next='Special';
    if(!attacking&&z.rise>=1&&rig.actions.Hit){
      if((z.flinch||0)>.13&&rig.current!=='Hit')rig.hitHold=.22;
      rig.hitHold=Math.max(0,rig.hitHold-dt);if(rig.hitHold>0)next='Hit';
    }else rig.hitHold=0;
    if(next!==rig.current){rig.actions[next].reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play().crossFadeFrom(rig.actions[rig.current],.18,false);rig.current=next}
    rig.actions[motion].setEffectiveTimeScale(Math.max(.65,Math.min(1.65,(z.walkSpeed||.4)/.75)));
    rig.elapsed+=dt;
    // Keep near enemies smooth; distant models are sampled at a lower rate.
    if(d<9||rig.elapsed>=.075){rig.mixer.update(rig.elapsed);rig.elapsed=0}
    return true;
  }
  function release(parent){
    const r=parent.userData.pizza;if(!r)return;
    r.mixer.stopAllAction();r.mixer.uncacheRoot(r.root);if(r.skeleton.dispose)r.skeleton.dispose();
    parent.remove(r.root);delete parent.userData.pizza;if(r.spec.boss)activeBoss=Math.max(0,activeBoss-1);else active=Math.max(0,active-1);
  }
  return {catalog,kind,resetOrder,request,mount,update,release,state,clips,create,MAX,MAX_BOSS,HEIGHT,SOURCE_HEIGHT,ready:(key='pizza')=>models.has(key)};
})();
if(typeof module!=='undefined')module.exports=ZFZombies;
