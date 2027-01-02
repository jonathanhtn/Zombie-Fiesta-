/* Local GLB weapon library. Supports the indexed, embedded, static GLB 2.0
   subset used by the eleven original Zombie Fiesta assets. No CDN loader required. */
const ZFWeapons=(()=>{
  const catalog=Object.freeze({
    pistol:{file:'pistolet_confettis_3d.glb',name:'Pistolet à confettis',length:.34,back:.13,muzzleY:.12,holdY:-.10},
    pompe:{file:'fusil_toaster_3d.glb',name:'Fusil toaster',length:.54,back:.19,muzzleY:.04,holdY:-.12},
    lourd:{file:'firework_gatling_3d.glb',name:'Gatling feu d’artifice',length:.58,back:.20,muzzleY:0,holdY:-.13},
    sniper:{file:'canon_bowling_3d.glb',name:'Canon bowling',length:.55,back:.18,muzzleY:.015,holdY:-.12},
    gros:{file:'bazooka_flamant_rose_3d.glb',name:'Bazooka flamant rose',length:.57,back:.20,muzzleY:.14,holdY:-.12},
    frelon:{file:'lance_ruche_miel_3d.glb',name:'Lance-ruche à miel',length:.56,back:.19,muzzleY:.09,holdY:-.12},
    eventail:{file:'guitare_tronconneuse_3d.glb',name:'Guitare-tronçonneuse',length:.59,back:.20,muzzleY:0,holdY:-.12},
    smg:{file:'mitraillette_bonbons_3d.glb',name:'Mitraillette à bonbons',length:.50,back:.15,muzzleY:.07,holdY:-.12},
    laser:{file:'fusil_ventouse_electrique_3d.glb',name:'Fusil à ventouses électriques',length:.55,back:.19,muzzleY:.08,holdY:-.12},
    cowboy:{file:'propulseur_gnomes_3d.glb',name:'Propulseur de gnomes',length:.56,back:.18,muzzleY:.11,holdY:-.12},
    tesla:{file:'canon_tesla_3d.glb',name:'Canon Tesla',length:.60,back:.22,muzzleY:.07,holdY:-.14}
  });
  const base=typeof document!=='undefined'&&document.currentScript?new URL('weapons/',document.currentScript.src).href:'';
  const caches=new Map(),pending=new Map(),failed=new Set();
  function decode(buffer){
    const d=new DataView(buffer);
    if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buffer.byteLength)throw Error('GLB header');
    let json,bin;
    for(let i=12;i+8<=buffer.byteLength;){const n=d.getUint32(i,true),type=d.getUint32(i+4,true);i+=8;if(i+n>buffer.byteLength)throw Error('GLB chunk');if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,i,n)));else if(type===0x004e4942)bin=buffer.slice(i,i+n);i+=n}
    if(!json||!bin)throw Error('GLB chunks');
    return {json,bin};
  }
  function accessor(doc,index){
    const {json,bin}=doc,a=json.accessors[index],v=json.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],C={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    if(!C||!n||a.sparse)throw Error('Unsupported accessor');
    const start=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*C.BYTES_PER_ELEMENT;
    if(start+(a.count-1)*stride+n*C.BYTES_PER_ELEMENT>bin.byteLength)throw Error('Accessor bounds');
    if(stride===n*C.BYTES_PER_ELEMENT)return {array:new C(bin,start,a.count*n),n,normalized:!!a.normalized};
    const array=new C(a.count*n);for(let i=0;i<a.count;i++)array.set(new C(bin,start+i*stride,n),i*n);return {array,n,normalized:!!a.normalized};
  }
  function visibleNode(n){return !/FX$/.test(n.name||'')}
  async function construct(doc){
    const {json,bin}=doc,T=THREE;
    const textureCache=new Map();
    function texture(i){const source=json.textures[i].source;if(!textureCache.has(source)){const image=json.images[source],v=json.bufferViews[image.bufferView],url=URL.createObjectURL(new Blob([bin.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)],{type:image.mimeType}));textureCache.set(source,new T.TextureLoader().loadAsync(url).then(t=>{t.flipY=false;t.encoding=T.sRGBEncoding;t.anisotropy=2;return t}).finally(()=>URL.revokeObjectURL(url)))}return textureCache.get(source)}
    const materials=await Promise.all(json.materials.map(async m=>{const p=m.pbrMetallicRoughness||{},color=p.baseColorFactor||[1,1,1,1],mat=new T.MeshStandardMaterial({color:new T.Color().setRGB(...color.slice(0,3)),roughness:p.roughnessFactor??1,metalness:p.metallicFactor??0,side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',opacity:m.alphaMode==='BLEND'?(color[3]??1):1,depthWrite:m.alphaMode!=='BLEND',alphaTest:m.alphaMode==='MASK'?(m.alphaCutoff??.5):0});if(p.baseColorTexture)mat.map=await texture(p.baseColorTexture.index);if(m.emissiveFactor)mat.emissive.setRGB(...m.emissiveFactor);if(m.emissiveTexture)mat.emissiveMap=await texture(m.emissiveTexture.index);mat.emissiveIntensity=m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1;return mat}));
    const meshes=json.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();for(const [attr,id] of Object.entries(p.attributes)){const a=accessor(doc,id),key={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'}[attr];if(key)g.setAttribute(key,new T.BufferAttribute(a.array,a.n,a.normalized))}if(p.indices!==undefined){const a=accessor(doc,p.indices);g.setIndex(new T.BufferAttribute(a.array,1))}g.computeBoundingBox();g.computeBoundingSphere();return {g,m:materials[p.material]}}));
    const nodes=json.nodes.map(n=>{const o=new T.Group();o.name=n.name||'';if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);if(n.mesh!==undefined)for(const p of meshes[n.mesh])o.add(new T.Mesh(p.g,p.m));return o});
    json.nodes.forEach((n,i)=>{for(const child of n.children||[])nodes[i].add(nodes[child])});
    const root=new T.Group();for(const i of json.scenes[json.scene||0].nodes)if(visibleNode(json.nodes[i]))root.add(nodes[i]);root.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(root),body=root.getObjectByName('Body'),b=body?new T.Box3().setFromObject(body):box;
    if(box.isEmpty()||!Number.isFinite(box.max.x-box.min.x))throw Error('Empty model');
    return {root,box,bodyY:(b.min.y+b.max.y)/2};
  }
  function request(k){
    if(!catalog[k]||failed.has(k))return Promise.resolve(false);
    if(caches.has(k))return Promise.resolve(true);
    if(!pending.has(k))pending.set(k,fetch(base+catalog[k].file).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(decode).then(construct).then(model=>{caches.set(k,model);return true}).catch(e=>{failed.add(k);console.warn('Zombie Fiesta: fallback '+k,e);return false}).finally(()=>pending.delete(k)));
    return pending.get(k);
  }
  // The models point along +X in glTF; the FPS camera points along -Z.
  function placement(info,box,bodyY){const s=info.length/(box.max.x-box.min.x);return {scale:s,z:info.back+box.min.x*s,y:-.02-bodyY*s,tip:info.back-info.length,tipY:-.02+(info.muzzleY-bodyY)*s}}
  // Cache cosmetic variants per original material; never modify shared GLBs.
  const upgradeCache=new WeakMap();
  function upgradedMaterial(mat,level){
    if(!level||mat.transparent||!mat.color)return mat;
    let variants=upgradeCache.get(mat);if(!variants){variants={};upgradeCache.set(mat,variants)}
    if(!variants[level]){const m=mat.clone(),tint=new THREE.Color(level===2?'#55e4f0':'#e9b55c');m.color.lerp(tint,level===2?.24:.16);
      m.metalness=Math.min(.85,(m.metalness||0)+(level===2?.18:.10));m.roughness=Math.max(.24,(m.roughness||.8)-(level===2?.12:.07));
      if(m.emissive&&m.emissive.getHex()===0){m.emissive.copy(tint);m.emissiveIntensity=level===2?.08:.035}variants[level]=m}
    return variants[level];
  }
  function mount(k,parent,firstPerson=false,level=0){
    const model=caches.get(k),info=catalog[k];if(!model)return false;
    const o=model.root.clone(true),p=(firstPerson&&typeof ZFView!=='undefined'&&ZFView.modelPlacement(k,info,model.box,model.bodyY))||placement(info,model.box,model.bodyY);parent.userData.viewPlacement=p;
    if(level)o.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(m=>upgradedMaterial(m,level)):upgradedMaterial(n.material,level)});
    o.rotation.y=Math.PI/2;o.scale.setScalar(p.scale);o.position.set(0,p.y,p.z);parent.add(o);
    parent.userData.tip=p.tip;parent.userData.tipY=p.tipY;parent.userData.rotor=o.getObjectByName('Rotor');
    const parts={};for(const name of ['Rotor','MintDrum','Drum','Lever','Toast_1','Toast_2','MainPlunger','AuxPlunger','BowString','Gnome_1','Gnome_2','BowlingBall','Flamingo_Main','Hive','Chain_Top','Chain_Bottom','Battery','GlobeLid','Belt','CandyBalls','Bow','BowlingPin']){const part=o.getObjectByName(name);if(part)parts[name]={o:part,pos:part.position.clone(),rot:part.rotation.clone(),scale:part.scale.clone()}}parent.userData.weaponParts=parts;return true;
  }
  return {catalog,decode,accessor,visibleNode,placement,request,mount,upgradedMaterial,ready:k=>caches.has(k)};
})();
if(typeof module!=='undefined')module.exports=ZFWeapons;
