/* FPS-specific framing, articulated fingerless gloves and reloading choreography.
   Cosmetic only: the game keeps its own ammunition, reload duration and hit detection. */
const ZFView=(()=>{
 const specs=Object.freeze({
  pistol:{factor:.74,hip:.16,low:.145,back:.10,right:[-.17,-.23,.09],left:[-.10,-.28,-.105],port:[-.04,.015,-.08],mode:'drum',lift:.06},
  smg:{factor:1.29,hip:.19,low:.17,back:.21,right:[-.36,-.23,.085],left:[.16,-.21,-.105],port:[-.21,.47,-.07],mode:'fill',lift:.19},
  pompe:{factor:1.27,hip:.20,low:.16,back:.22,right:[-.39,-.18,.12],left:[.23,-.17,-.14],port:[-.14,.22,-.07],mode:'top',lift:.17},
  lourd:{factor:1.27,hip:.22,low:.145,back:.23,right:[-.33,-.18,.16],left:[.06,-.21,-.19],port:[-.05,-.27,-.11],mode:'belt',lift:.07},
  sniper:{factor:1.28,hip:.21,low:.145,back:.22,right:[-.38,-.20,.12],left:[.22,-.18,-.16],port:[.63,.02,-.16],mode:'ball',lift:.15},
  gros:{factor:1.23,hip:.20,low:.17,back:.23,right:[-.36,-.20,.13],left:[.24,-.18,-.14],port:[.57,.14,-.10],mode:'rocket',lift:.15},
  frelon:{factor:1.27,hip:.20,low:.155,back:.22,right:[-.38,-.22,.14],left:[.20,-.18,-.14],port:[.57,.10,-.14],mode:'hive',lift:.13},
  eventail:{factor:1.23,hip:.21,low:.155,back:.23,right:[-.34,-.16,.11],left:[.08,-.14,-.10],port:[-.30,-.10,-.08],mode:'cell',lift:.10},
  laser:{factor:1.30,hip:.19,low:.15,back:.23,right:[-.43,-.23,.09],left:[.13,-.17,-.10],port:[-.57,-.09,-.10],mode:'battery',lift:.08},
  cowboy:{factor:1.25,hip:.12,low:.18,back:.23,right:[-.39,-.23,.10],left:[.11,-.15,-.12],port:[.43,.20,-.05],mode:'gnome',lift:.16},
  tesla:{factor:1.24,hip:.21,low:.16,back:.23,right:[-.52,-.30,.10],left:[.18,-.21,-.14],port:[-.2,-.12,-.1],mode:'battery',lift:.10}
 });
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function framing(k,aim,aspect){const s=specs[k];if(!s)return null;const ratio=Math.max(.5,Math.min(2.4,aspect||1.7)),narrow=Math.min(1,ratio/1.25);return {x:aim?0:s.hip*narrow,y:-(aim?(['smg','cowboy','gros','frelon'].includes(k)?s.low+.07:Math.max(.15,s.low-.015)):s.low)-(1-narrow)*.025,z:-.65-(1-narrow)*.14}}
 function modelPlacement(k,info,box,bodyY){const s=specs[k];if(!s)return null;const length=info.length*s.factor,scale=length/(box.max.x-box.min.x),z=s.back+box.min.x*scale,y=-.02-bodyY*scale;return {scale,z,y,tip:s.back-length,tipY:-.02+(info.muzzleY-bodyY)*scale}}
 function point(p,src){return [src[2]*p.scale,p.y+src[1]*p.scale,p.z-src[0]*p.scale]}
 // Hand paths in weapon-local space; exact end poses and smooth transitions.
 // 0-.18 release, .18-.36 reach, .36-.52 retrieve, .52-.74 insert,
 // .74-.88 seat/cock, .88-1 return. Prop remains attached to the palm.
 function reloadState(k,t){t=clamp(t);const s=specs[k]||specs.pistol;
  const phase=t<.18?0:t<.36?1:t<.52?2:t<.74?3:t<.88?4:5;
  const edge=[0,.18,.36,.52,.74,.88,1],q=smooth((t-edge[phase])/(edge[phase+1]-edge[phase]));
  const states=[0,.8,1,1,1,.6,0],open=states[phase]+(states[phase+1]-states[phase])*q;
  return {phase,q,open,carry:t>=.36&&t<.76,seat:t>=.74&&t<.88?smooth((t-.74)/.14):t>=.88?1:0,portLift:s.lift};
 }
 const geos={},mats={};
 function geo(k){if(geos[k])return geos[k];const T=THREE;return geos[k]=k==='ball'?new T.SphereGeometry(.5,12,8):k==='tube'?new T.CylinderGeometry(.5,.46,1,12):k==='ring'?new T.TorusGeometry(.5,.09,6,12):k==='cone'?new T.ConeGeometry(.5,1,10):new T.BoxGeometry(1,1,1)}
 function mat(c,rough=.72){const key=c+rough;return mats[key]||(mats[key]=new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:.02}))}
 function part(g,k,c,pos,size,rotation=[0,0,0]){const m=new THREE.Mesh(geo(k),mat(c));m.position.set(...pos);m.scale.set(...size);m.rotation.set(...rotation);g.add(m);return m}
 const skin='#eab18a',glove='#302b3e',panel='#51445d',sleeve='#334c7b',band='#dbab4d';
 function makeHand(side){
  const g=new THREE.Group(),finger=[];
  part(g,'ball',glove,[0,0,0],[.064,.095,.105]); // tapered palm
  part(g,'ball',panel,[side*.027,.006,0],[.025,.068,.084]);
  // Four distinct finger chains, knuckles and exposed tips. Fingers curl inward.
  for(let i=0;i<4;i++){const f=new THREE.Group(),width=[.023,.024,.022,.019][i],len=[.047,.055,.052,.044][i];f.position.set(-side*.006,.026,-.036+i*.024);g.add(f);part(f,'ball',glove,[0,len*.25,0],[width,len*.64,width]);part(f,'ball',skin,[-side*.015,len*.61,0],[width*.94,len*.57,width*.94],[0,0,side*.6]);finger.push(f)}
  const thumb=new THREE.Group();thumb.position.set(-side*.026,-.009,.040);thumb.rotation.x=-.5;g.add(thumb);part(thumb,'ball',glove,[0,.019,0],[.033,.061,.033],[0,0,-side*.45]);part(thumb,'ball',skin,[-side*.014,.041,-.005],[.025,.035,.025]);
  part(g,'ring',band,[0,-.03,0],[.063,.09,.063],[Math.PI/2,0,0]);return {g,finger,thumb};
 }
 function makeArm(root,side){const hand=makeHand(side),arm=part(root,'tube',sleeve,[0,0,0],[.10,.25,.10]),cuff=part(root,'tube',glove,[0,0,0],[.103,.055,.103]);const seam=part(root,'tube',band,[0,0,0],[.106,.013,.106]);root.add(hand.g);return {...hand,arm,cuff,seam,side}}
 function makeAmmo(k){const g=new THREE.Group(),s=specs[k],p=typeof ZFEffects!=='undefined'&&ZFEffects.profile(k),a=p?p.color:'#ffc83d';
  switch(s.mode){
   case 'drum':case 'fill':part(g,'tube',a,[0,0,0],[.078,.093,.078]);part(g,'tube','#e9e4d7',[0,.04,0],[.083,.014,.083]);for(let i=0;i<3;i++)part(g,'ball',['#ff81b7','#ffd254','#75dfc3'][i],[(i-1)*.025,.055,0],[.022,.025,.022]);break;
   case 'top':part(g,'box','#b4692c',[0,0,0],[.085,.106,.035]);part(g,'box','#f9d99b',[0,0,.018],[.071,.09,.007]);break;
   case 'belt':for(let i=0;i<3;i++){part(g,'tube','#e2b760',[(i-1)*.029,0,0],[.023,.102,.023]);part(g,'cone','#ed624b',[(i-1)*.029,.064,0],[.025,.035,.025])}break;
   case 'ball':part(g,'ball',a,[0,0,0],[.118,.118,.118]);for(const x of [-.025,.025])part(g,'ball','#30233f',[x,.025,.056],[.022,.022,.012]);break;
   case 'rocket':part(g,'ball','#ff72b1',[0,-.015,0],[.09,.10,.075]);part(g,'tube','#ff72b1',[0,.06,0],[.035,.10,.035]);part(g,'ball','#ffc2dc',[0,.11,.015],[.055,.05,.05]);part(g,'cone','#ffcc7b',[0,.11,.052],[.023,.04,.023],[Math.PI/2,0,0]);break;
   case 'hive':part(g,'ball','#f1b245',[0,0,0],[.095,.12,.095]);for(let i=0;i<3;i++)part(g,'ring','#a96321',[0,(i-1)*.026,0],[.084,.084,.084],[Math.PI/2,0,0]);break;
   case 'cell':case 'battery':part(g,'tube',a,[0,0,0],[.052,.116,.052]);part(g,'tube','#dfe7ed',[0,.067,0],[.047,.019,.047]);part(g,'ring','#32343e',[0,-.039,0],[.055,.055,.055],[Math.PI/2,0,0]);break;
   case 'gnome':part(g,'tube','#40805d',[0,-.025,0],[.057,.058,.057]);part(g,'ball',skin,[0,.02,0],[.052,.052,.052]);part(g,'cone','#eb554f',[0,.078,0],[.065,.086,.065]);part(g,'cone','#e7e8d8',[0,.005,.023],[.048,.042,.03],[Math.PI,0,0]);break
  }return g;
 }
 function mount(parent,k,placement){const s=specs[k];if(!s||!placement)return false;const root=new THREE.Group();root.name='ZF first person hands';parent.add(root);const right=makeArm(root,1),left=makeArm(root,-1),ammo=makeAmmo(k);left.g.add(ammo);if(k==='pistol')ammo.scale.setScalar(.72);ammo.position.set(.03,.065,.016);ammo.rotation.z=-.35;ammo.visible=false;
  parent.userData.viewRig={root,right,left,ammo,k,anchorR:point(placement,s.right),anchorL:point(placement,s.left),port:point(placement,s.port)};return true;
 }
 function segment(mesh,a,b,diam){const T=THREE,d=new T.Vector3().subVectors(b,a),len=Math.max(.001,d.length());mesh.position.copy(a).lerp(b,.5);mesh.scale.set(diam,len,diam);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())}
 function orientArm(parent,r,anchor,open,aspect){const T=THREE;const g=r.g;g.position.set(...anchor);g.rotation.set(-.25-open*.55,0,r.side*(.21+open*.28));for(let i=0;i<r.finger.length;i++)r.finger[i].rotation.z=r.side*(.55-open*.49+(i===0?-.12:0));r.thumb.rotation.z=-r.side*(.38-open*.35);
  const wrist=new T.Vector3(0,-.045,.019).applyQuaternion(g.quaternion).add(g.position),elbow=parent.worldToLocal(new T.Vector3(r.side*(.24*Math.min(1,aspect/1.4)+.09),-.43,-.16));const d=new T.Vector3().subVectors(elbow,wrist).normalize(),cuffEnd=wrist.clone().addScaledVector(d,.038),seamEnd=wrist.clone().addScaledVector(d,.049);segment(r.arm,cuffEnd,elbow,.104);segment(r.cuff,wrist,cuffEnd,.108);segment(r.seam,cuffEnd,seamEnd,.112)
 }
 function motion(k,anchor,port,t){const st=reloadState(k,t),s=specs[k],reach=[anchor[0]-.10,anchor[1]-.12,anchor[2]+.09],retrieve=[anchor[0]-.12,anchor[1]-.20,anchor[2]+.10],above=[port[0]-.064,port[1]+s.lift,port[2]+.035],seat=[port[0]-.048,port[1]+.025,port[2]+.02],points=[anchor,reach,retrieve,above,seat,seat,anchor];return {position:mix(points[st.phase],points[st.phase+1],st.q),...st}}
 function animate(parent,reload,aspect){const rig=parent.userData.viewRig;if(!rig)return false;const q=motion(rig.k,rig.anchorL,rig.port,reload);parent.updateMatrixWorld(true);orientArm(parent,rig.right,rig.anchorR,.04,aspect);orientArm(parent,rig.left,q.position,q.open,aspect);rig.ammo.visible=q.carry;return true}
 return {specs,framing,modelPlacement,point,reloadState,motion,mount,animate};
})();
if(typeof module!=='undefined')module.exports=ZFView;
