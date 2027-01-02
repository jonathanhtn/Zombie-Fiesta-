/* Original Pizza courier GLB: shared geometry/atlas, independent skeletons and
   animation mixers. The existing lightweight zombies remain the fallback. */
const ZFZombies=(()=>{
  const base=typeof document!=='undefined'&&document.currentScript?new URL('zombies/',document.currentScript.src).href:'';
  const MAX=5, HEIGHT=1.42, SOURCE_HEIGHT=2.285;
  let model=null,pending=null,active=0;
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
  async function load(doc){
    const T=THREE,j=doc.json;
    if(j.skins.length!==1||!['Idle','Skate','Attack'].every(n=>j.animations.some(a=>a.name===n)))throw Error('Pizza rig invalid');
    const img=j.images[j.textures[j.materials[0].pbrMetallicRoughness.baseColorTexture.index].source],v=j.bufferViews[img.bufferView],offset=v.byteOffset||0;
    const url=URL.createObjectURL(new Blob([doc.bin.slice(offset,offset+v.byteLength)],{type:img.mimeType}));
    let map;
    try{map=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
    map.flipY=false;map.encoding=T.sRGBEncoding;map.anisotropy=2;
    const regular=new T.MeshStandardMaterial({map,metalness:0,roughness:.82,side:T.DoubleSide});
    const skin=regular.clone();skin.skinning=true;
    const geometries=j.meshes.map(m=>m.primitives.map(p=>geometry(doc,p,T)));
    const matrices=ZFWeapons.accessor(doc,j.skins[0].inverseBindMatrices).array;
    return {j,regular,skin,geometries,matrices,clips:clips(doc,T)};
  }
  function request(){
    if(!pending)pending=fetch(base+'zombie_livreur_pizza_3d.glb').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>load(ZFWeapons.decode(b))).then(m=>{model=m;return true}).catch(e=>{console.warn('Zombie Fiesta: pizza zombie fallback',e);return false});
    return pending;
  }
  function create(m,T){
    const {j,regular,skin,geometries,matrices}=m,def=j.skins[0],jointSet=new Set(def.joints);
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
    root.rotation.y=-Math.PI/2;root.scale.setScalar(HEIGHT/SOURCE_HEIGHT);
    return {root,skeleton,mixer,actions,current:'Idle',elapsed:0};
  }
  function mount(parent,shadowMaterial){
    if(!model||active>=MAX||parent.userData.pizza)return false;
    let rig;
    try{rig=create(model,THREE)}catch(e){console.warn('Zombie Fiesta: pizza rig fallback',e);return false}
    // Only replace visuals after the full rig was constructed successfully.
    for(const o of [...parent.children]){
      if(o.material===shadowMaterial)continue;
      o.traverse(child=>{if(child.isInstancedMesh&&typeof child.dispose==='function')child.dispose()});parent.remove(o);
    }
    parent.userData.limbs=null;parent.userData.pizza=rig;parent.add(rig.root);active++;return true;
  }
  function state(z,d){
    const barricade=z.out&&z.climb===undefined&&Math.hypot(z.x-z.wx-z.dx*.65,z.z-z.wz-z.dz*.65)<=.1;
    if(z.rise<1)return 'Idle';
    if(barricade||z.a>.63||z.out&&z.climb!==undefined)return 'Attack';
    return z.walkSpeed>.08?'Skate':'Idle';
  }
  function update(z,d,dt){
    const rig=z.m.userData.pizza;if(!rig)return false;
    const next=state(z,d);
    if(next!==rig.current){rig.actions[next].reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play().crossFadeFrom(rig.actions[rig.current],.16,false);rig.current=next}
    rig.actions.Skate.setEffectiveTimeScale(Math.max(.65,Math.min(1.65,(z.walkSpeed||.4)/.75)));
    rig.elapsed+=dt;
    // Keep near enemies smooth; distant models are sampled at a lower rate.
    if(d<9||rig.elapsed>=.075){rig.mixer.update(rig.elapsed);rig.elapsed=0}
    return true;
  }
  function release(parent){
    const r=parent.userData.pizza;if(!r)return;
    r.mixer.stopAllAction();r.mixer.uncacheRoot(r.root);if(r.skeleton.dispose)r.skeleton.dispose();
    parent.remove(r.root);delete parent.userData.pizza;active=Math.max(0,active-1);
  }
  return {request,mount,update,release,state,clips,create,MAX,HEIGHT,SOURCE_HEIGHT,ready:()=>!!model};
})();
if(typeof module!=='undefined')module.exports=ZFZombies;
