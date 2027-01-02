/* Studio Alpha art kit: seeded hand-painted surfaces, curved structures and
   instanced set dressing. No external textures, no extra rendering pass. */
const ZFStudioArt=(()=>{
 function build(T,S,L,OB,doorM,plankM){
  let seed=18237;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),H=L.height;
  const B=new T.BoxGeometry(1,1,1),C=new T.CylinderGeometry(.5,.5,1,20),J=new T.SphereGeometry(.5,16,12),N=new T.ConeGeometry(.5,1,12),Torus=new T.TorusGeometry(.5,.035,8,36),dummy=new T.Object3D();
  const batches=new Map(),plain=new Map(),glows=new Map(),geoBySize=new Map(),decor=[];
  const solid=(c,r=.85,m=0)=>{const k=c+'/'+r+'/'+m;if(!plain.has(k))plain.set(k,new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}));return plain.get(k)};
  const glow=c=>{if(!glows.has(c))glows.set(c,new T.MeshBasicMaterial({color:c}));return glows.get(c)};
  function instance(g,m,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0){if(typeof m==='string')m=solid(m);const key=g.id+':'+m.id+':'+Math.floor(x/12)+','+Math.floor(z/12);if(!batches.has(key))batches.set(key,{g,m,a:[]});batches.get(key).a.push([x,y,z,sx,sy,sz,ry,rx,rz]);}
  const box=(m,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>instance(B,m,x,y,z,w,h,d,ry,rx,rz);
  const cyl=(m,x,y,z,w,h,d=w,ry=0,rx=0,rz=0)=>instance(C,m,x,y,z,w,h,d,ry,rx,rz);
  const ball=(m,x,y,z,w,h=w,d=w,ry=0,rx=0,rz=0)=>instance(J,m,x,y,z,w,h,d,ry,rx,rz);
  const ring=(m,x,y,z,w,h=w,d=w,ry=0,rx=0)=>instance(Torus,m,x,y,z,w,h,d,ry,rx);
  const cone=(m,x,y,z,w,h,d=w,ry=0,rx=0,rz=0)=>instance(N,m,x,y,z,w,h,d,ry,rx,rz);
  function mesh(g,m,x,y,z,ry=0,rx=0,rz=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.receiveShadow=true;S.add(o);return o}
  function beam(m,a,b,w=.08,d=w){const va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va);dummy.position.copy(va.add(vb).multiplyScalar(.5));dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());dummy.scale.set(w,v.length(),d);dummy.updateMatrix();const key=B.id+':'+m.id+':beam:'+Math.floor(dummy.position.x/12)+','+Math.floor(dummy.position.z/12);if(!batches.has(key))batches.set(key,{g:B,m,a:[]});batches.get(key).a.push(dummy.matrix.clone());}
  function hit(x,z,w,d,y=H(x,z),h=1.6,yaw=0){OB.push([x,z,w/2,d/2,y,h,yaw]);}
  // The atlas is painted from seeded marks and seams; the matching relief map
  // is derived from the same surface pattern, not random uncorrelated noise.
  function surface(type,base,accent,r=.88,metal=0){
   const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,n,n);
   if(type==='wood'){for(let i=0;i<8;i++){const y=i*64;g.fillStyle=i%2?'#ffffff0d':'#22120720';g.fillRect(0,y,n,63);g.fillStyle='#3220199c';g.fillRect(0,y,512,3);g.fillStyle='#f9db9a39';g.fillRect(0,y+3,512,2);for(let j=0;j<20;j++){g.strokeStyle=j%3?'#3b211d24':'#f9dfa026';g.lineWidth=.8+rand()*2;const yy=y+5+rand()*54;g.beginPath();g.moveTo(-10,yy);g.bezierCurveTo(120,yy+rand()*10-5,350,yy+rand()*12-6,520,yy+2);g.stroke()}for(const x of [18,494]){g.fillStyle='#2d2119';g.beginPath();g.arc(x,y+14,2,0,TAU);g.fill()}}}
   if(type==='tile'||type==='metal'){const step=type==='metal'?128:128;for(let y=0;y<512;y+=step)for(let x=0;x<512;x+=step){g.fillStyle=rand()>.5?'#ffffff16':'#00000012';g.fillRect(x+3,y+3,step-6,step-6);g.strokeStyle='#242d3970';g.lineWidth=3;g.strokeRect(x+1,y+1,step-2,step-2);g.strokeStyle='#ffffff35';g.lineWidth=1;g.strokeRect(x+5,y+5,step-10,step-10);if(type==='metal'){for(const X of[x+9,x+step-9])for(const Y of[y+9,y+step-9]){g.fillStyle='#1c2938';g.beginPath();g.arc(X,Y,3,0,TAU);g.fill();g.fillStyle='#c9dbe0';g.fillRect(X-2,Y-1,4,1)}}}}
   if(type==='checker'){for(let y=0;y<512;y+=128)for(let x=0;x<512;x+=128){g.fillStyle=(x/128+y/128)%2?'#58756e':'#d7c7a2';g.fillRect(x+2,y+2,124,124);g.strokeStyle='#483f3766';g.lineWidth=2;g.strokeRect(x+2,y+2,124,124)}}
   if(type==='wall'){g.fillStyle='#6b4737';g.fillRect(0,350,512,162);g.fillStyle='#b69259';g.fillRect(0,340,512,9);g.fillStyle='#4b352d';g.fillRect(0,502,512,10);for(let i=0;i<4;i++){g.strokeStyle='#3f2a25';g.lineWidth=4;g.strokeRect(i*128+11,366,106,125);g.strokeStyle='#c19c664d';g.lineWidth=2;g.strokeRect(i*128+16,371,96,115)}}
   if(type==='carpet'){g.strokeStyle='#bc8b50';g.lineWidth=5;g.strokeRect(4,4,504,504);g.strokeStyle='#e2b67555';g.lineWidth=2;g.strokeRect(11,11,490,490);for(let i=0;i<36;i++){let x=rand()*512,y=rand()*512;g.fillStyle='#351a2233';g.fillRect(x,y,rand()*19+3,rand()*3+1)}}
   for(let i=0;i<4800;i++){g.fillStyle=i%3?'#1e17110c':'#fff8df12';let x=rand()*512,y=rand()*512;g.fillRect(x,y,1+rand()*4,1+rand()*3)}
   if(type==='sand'||type==='stone'||type==='wall'||type==='tile'){for(let k=0;k<52;k++){let x=rand()*512,y=rand()*512;g.strokeStyle=type==='sand'?'#8f5c2c32':'#382e303a';g.lineWidth=type==='sand'?1:1.6;g.beginPath();g.moveTo(x,y);for(let i=0;i<4;i++){x+=rand()*26-13;y+=rand()*18+2;g.lineTo(x,y)}g.stroke()}for(let i=0;i<60;i++){g.fillStyle=accent+'22';g.beginPath();g.ellipse(rand()*512,rand()*512,3+rand()*14,1+rand()*6,rand()*TAU,0,TAU);g.fill()}}
   const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
   const h=g.getImageData(0,0,n,n).data,o=document.createElement('canvas');o.width=o.height=n;const b=o.getContext('2d'),img=b.createImageData(n,n),sample=(x,y)=>(h[(((y+n)%n)*n+(x+n)%n)*4]+h[(((y+n)%n)*n+(x+n)%n)*4+1])*.5/255;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(sample(x-1,y)-sample(x+1,y))*2,dy=(sample(x,y-1)-sample(x,y+1))*2,k=1/Math.hypot(dx,dy,1),i=(y*n+x)*4;img.data[i]=(dx*k*.5+.5)*255;img.data[i+1]=(dy*k*.5+.5)*255;img.data[i+2]=(k*.5+.5)*255;img.data[i+3]=255}b.putImageData(img,0,0);const nm=new T.CanvasTexture(o);nm.wrapS=nm.wrapT=T.RepeatWrapping;
   return new T.MeshStandardMaterial({map:t,normalMap:nm,normalScale:new T.Vector2(.45,.45),roughness:r,metalness:metal,side:T.DoubleSide});
  }
  const plaster=surface('wall','#b6a48b','#705342'),wood=surface('wood','#9c744b','#321c14'),steel=surface('metal','#667985','#293f50',.63,.32),stone=surface('stone','#827d7b','#4d434b'),dirt=surface('sand','#c2a277','#6e4928'),tile=surface('tile','#a4a295','#50423b',.74),concrete=surface('tile','#858b86','#454b49'),cloth=surface('carpet','#873e36','#682b2b'),green=surface('wall','#42794c','#23492e'),iron=solid('#414850',.48,.5),brass=solid('#b28b4d',.54,.48),dark=solid('#302b2d',.88),ivory=solid('#d2c7af',.7),glass=new T.MeshStandardMaterial({color:'#86c8d3',roughness:.18,metalness:.18,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide});
  const savedSeed=seed,cafeTile=surface('checker','#675a4b','#b89a6b',.73),cafeWall=surface('wall','#d6c6a6','#9b6b46'),serviceWall=surface('wall','#9aaba7','#4c6969');seed=savedSeed;
  const floorM={lobby:tile,western:dirt,scifi:steel,court:concrete,cemetery:stone,edit:wood,secret:concrete,cafe:cafeTile,service:concrete},wallM={lobby:plaster,western:wood,scifi:steel,court:plaster,cemetery:stone,edit:plaster,secret:steel,cafe:cafeWall,service:serviceWall};
  const ceiling={lobby:3.75,western:5.7,scifi:4.15,court:5.3,cemetery:3.1,edit:4.4,secret:3.1,cafe:3.25,service:3.25};
  const data=new Map(),edges=[],edgeStart=new Map();
  function quad(m,verts,uv){let a=data.get(m);if(!a){a={p:[],uv:[],i:[]};data.set(m,a)}let n=a.p.length/3;for(const v of verts)a.p.push(...v);a.uv.push(...uv);a.i.push(n,n+1,n+2,n,n+2,n+3)}
  const uvFloor=(x,z)=>[x/3,z/3],walk=c=>c==='.'||L.DOORS[c]||c==='W';
  function wall(a,b,baseA,baseB,h,m){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const f of [0])quad(m,[[a[0],baseA+f,a[1]],[b[0],baseB+f,b[1]],[b[0],baseB+h,b[1]],[a[0],baseA+h,a[1]]],[0,0,d/2,0,d/2,1,0,1]);}
  // Continuous, tessellated floor geometry with actual terrain elevation.
  // Boundary joints use diagonally bevelled wall ends rather than voxel cubes.
  for(let z=L.Z0;z<L.Z1;z++)for(let x=0;x<L.W;x++){const c=L.tile(x,z);if(!walk(c))continue;const id=L.zone(x+.5,z+.5)||L.zone(x+.5,z-.5)||'court',m=floorM[id],pts=[[x,z],[x,z+1],[x+1,z+1],[x+1,z]];
   quad(m,pts.map(([a,b])=>[a,H(a,b)-.015,b]),pts.flatMap(([a,b])=>uvFloor(a,b)));
   if(c==='W')continue;
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=L.tile(x+dx,z+dz);if(walk(n))continue;
    let a,b;if(dx===1){a=[x+1,z];b=[x+1,z+1]}else if(dx===-1){a=[x,z+1];b=[x,z]}else if(dz===1){a=[x+1,z+1];b=[x,z+1]}else{a=[x,z];b=[x+1,z]}
    const h=ceiling[id],ma=wallM[id],y0=H(...a),y1=H(...b);const edge={a,b,h,ma,id};edges.push(edge);edgeStart.set(a.join(','),edge);
    const X=(a[0]+b[0])/2,Z=(a[1]+b[1])/2,Y=(y0+y1)/2,ry=dx?Math.PI/2:0;
    
    // Interior wall ribs, spaced to read as architecture rather than tiles.
    if((x+z)%3===0){box(id==='scifi'?iron:wood,X-dx*.05,Y+h*.5,Z-dz*.05,.10,h,.13,ry);if(id==='scifi')box(glow('#71d8ed'),X-dx*.13,Y+h*.55,Z-dz*.13,.035,h*.75,.04,ry)}
   }
   if(['lobby','scifi','edit','secret','cafe','service'].includes(id)){const y=ceiling[id]+H(x+.5,z+.5);quad(id==='lobby'||id==='cafe'?plaster:steel,pts.map(([a,b])=>[a,y,b]).reverse(),[0,0,0,.5,.5,.5,.5,0]);}
  }
  // Trace the continuous inside edges and replace 90-degree staircase
  // junctions with a short quadratic arc. Gate and window gaps remain exact.
  const edgeEnd=new Map(edges.map(e=>[e.b.join(','),e]));
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const corner=(a,b)=>a&&b&&(a.b[0]-a.a[0])*(b.b[0]-b.a[0])+(a.b[1]-a.a[1])*(b.b[1]-b.a[1])===0;
  function wallPiece(e,a,b){const ya=H(...a),yb=H(...b);wall(a,b,ya,yb,e.h,e.ma);let X=(a[0]+b[0])/2,Z=(a[1]+b[1])/2,Y=(ya+yb)/2,len=Math.hypot(b[0]-a[0],b[1]-a[1]),ry=-Math.atan2(b[1]-a[1],b[0]-a[0]);box(e.id==='scifi'?iron:dark,X,Y+.045,Z,len+.015,.09,.09,ry);box(e.id==='scifi'?glow('#61bacb'):e.id==='lobby'?brass:dark,X,Y+e.h-.12,Z,len+.015,.07,.095,ry)}
  for(const e of edges){const prev=edgeEnd.get(e.a.join(',')),next=edgeStart.get(e.b.join(',')),start=corner(prev,e)?mix(e.a,e.b,.22):e.a,end=corner(e,next)?mix(e.b,e.a,.22):e.b;wallPiece(e,start,end);if(corner(e,next)){let point=end;const q=mix(next.a,next.b,.22);for(let i=1;i<=3;i++){const t=i/3,p=mix(mix(end,e.b,t),mix(e.b,q,t),t);wallPiece(e,point,p);point=p}}}
  // Door assemblies and window frames share real collision tiles.
  for(let z=L.Z0;z<L.Z1;z++)for(let x=0;x<L.W;x++){const c=L.tile(x,z);if(L.DOORS[c]){const X=x+.5,Z=z+.5,Y=H(X,Z),g=new T.Group(),horizontal=L.doorAxis[c]==='z';g.position.set(X,Y,Z);if(horizontal)g.rotation.y=Math.PI/2;S.add(g);doorM[c]??=[];doorM[c].push(g);
    const q=(m,w,h,d,px,py,pz,rz=0)=>{const o=new T.Mesh(B,m);o.scale.set(w,h,d);o.position.set(px,py,pz);o.rotation.z=rz;o.castShadow=o.receiveShadow=true;g.add(o);};
    q(wood,.13,2.7,.98,0,1.35,0);for(let i=0;i<4;i++)q(dark,.18,.16,.98,0,.38+i*.63,0);q(brass,.20,.25,.23,0,1.2,0);
    if(L.tile(x-(horizontal?1:0),z-(horizontal?0:1))!==c){const a=sign(String(L.DOORS[c])+' PTS',X-(horizontal?0:.125),Y+2.25,Z+(horizontal?.125:0),.84,.29,'#533226',horizontal?0:-Math.PI/2),b=sign(String(L.DOORS[c])+' PTS',X+(horizontal?0:.125),Y+2.25,Z-(horizontal?.125:0),.84,.29,'#533226',horizontal?Math.PI:Math.PI/2);a.material.side=b.material.side=T.FrontSide;g.attach(a);g.attach(b)}
   }}
  for(const w of L.windows){let {x,z,dx,dz}=w,X=x+.5,Z=z+.5,Y=H(X-dx,Z-dz),ry=dx?Math.PI/2:0,id=L.zone(X-dx,Z-dz)||'court',m=wallM[id];
    const Bk=L.backstage,h=ceiling[id],wide=2*Bk.half,depth=Bk.end-Bk.near,mid=(Bk.end+Bk.near)/2;
    // Full-height, opaque jambs meet the interior walls, with enclosed
    // backstage floor, roof and rear wall; no view into the world void.
    // The sill cap owns the entire exposed top surface. Previously the
    // wall block and brass cap both ended at Bk.bottom, causing z-fighting.
    const sillH=.10,sillBase=Bk.bottom-sillH;
    box(m,X,Y+sillBase/2,Z,.956,sillBase,.94,ry);
    box(m,X,Y+(h+Bk.top)/2,Z,.956,h-Bk.top,.94,ry);
    const faceX=X-dx*.501,faceZ=Z-dz*.501,a=[faceX+dz*.478,faceZ-dx*.478],b=[faceX-dz*.478,faceZ+dx*.478];
    // Match the wall atlas' vertical UV interval instead of shrinking the
    // entire wall texture into the sill (which repeated the baseboards).
    const facadeBand=(low,high)=>quad(m,[[a[0],Y+low,a[1]],[b[0],Y+low,b[1]],[b[0],Y+high,b[1]],[a[0],Y+high,a[1]]],[0,low/h,.5,low/h,.5,high/h,0,high/h]);
    facadeBand(0,sillBase);facadeBand(Bk.top,h);
    box(id==='scifi'?iron:dark,faceX-dx*.012,Y+.045,faceZ-dz*.012,1.02,.09,.09,ry);
    box(id==='scifi'?glow('#61bacb'):id==='lobby'?brass:dark,faceX-dx*.012,Y+h-.12,faceZ-dz*.012,1.02,.07,.095,ry);
    for(const d of[-1,1]){
     box(wood,X+dz*d*.55,Y+h/2,Z-dx*d*.55,.14,h,1.04,ry);
     box(stone,X+dx*mid+dz*d*.56,Y+h/2,Z+dz*mid-dx*d*.56,.14,h,depth+.12,ry);
    }
    box(id==='scifi'?steel:id==='western'?wood:stone,X,Y+sillBase+sillH/2,Z,.956,sillH,1.024,ry);
    box(dark,X+dx*mid,Y-.055,Z+dz*mid,wide+.28,.11,depth+.14,ry);
    box(dark,X+dx*mid,Y+h-.045,Z+dz*mid,wide+.28,.12,depth+.14,ry);
    box(stone,X+dx*(Bk.end+.07),Y+h/2,Z+dz*(Bk.end+.07),wide+.28,h,.14,ry);
    plankM[x+','+z]=[];for(let i=0;i<5;i++){const o=new T.Mesh(B,wood);o.position.set(X,Y+.60+i*.27,Z);o.scale.set(1.05,.17,.13);o.rotation.set(0,ry,((i%2)*2-1)*.08);o.castShadow=o.receiveShadow=true;S.add(o);plankM[x+','+z].push(o)}

  }
  function sign(t,x,y,z,w,h,bg='#302b2d',ry=0){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,128);g.strokeStyle='#c8ad75';g.lineWidth=5;g.strokeRect(8,8,496,112);g.fillStyle='#f1dbab';g.textAlign='center';g.textBaseline='middle';g.font='bold 45px Georgia, serif';g.fillText(t,256,66,475);const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}),x,y,z,ry)}
  function poster(t,x,y,z,ry=0,col='#754338'){const c=document.createElement('canvas');c.width=256;c.height=384;const g=c.getContext('2d');g.fillStyle='#c2a878';g.fillRect(0,0,256,384);g.fillStyle=col;g.fillRect(10,10,236,364);const sky=g.createLinearGradient(0,0,0,300);sky.addColorStop(0,'#262d35');sky.addColorStop(1,'#c98e48');g.fillStyle=sky;g.fillRect(18,18,220,260);g.fillStyle='#eac27d';g.beginPath();g.arc(128,96,56,0,TAU);g.fill();g.fillStyle='#272b30';g.beginPath();g.moveTo(20,250);g.lineTo(85,150);g.lineTo(115,210);g.lineTo(168,128);g.lineTo(236,245);g.closePath();g.fill();g.fillStyle='#f4ddab';g.textAlign='center';g.font='bold 28px Georgia';g.fillText(t,128,321,222);g.font='15px serif';g.fillText('STUDIO ALPHA',128,351);const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;mesh(new T.PlaneGeometry(.76,1.12),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}),x,y,z,ry);}
  function rail(m,x,y,z,r,thick=.045){const geo=new T.TorusGeometry(r,thick,6,96);mesh(geo,m,x,y,z,0,Math.PI/2);}
  function circularBand(m,x,z,r,width,y){mesh(new T.RingGeometry(r-width/2,r+width/2,96),m,x,y,z,0,-Math.PI/2)}
  function shadow(x,z,w,d){const c=shadow.mat||(shadow.mat=(()=>{let a=document.createElement('canvas');a.width=a.height=64;let g=a.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#251a1980');r.addColorStop(1,'#251a1900');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.MeshBasicMaterial({map:new T.CanvasTexture(a),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})());mesh(new T.PlaneGeometry(w,d),c,x,H(x,z)+.006,z,0,-Math.PI/2);}
  // Lobby: ring carpet, ticket kiosk, brass rails, art-deco ceiling and lamps.
  {const ps=[],uv=[],ix=[],n=128;for(let i=0;i<=n;i++){const a=i*TAU/n,inner=3+.025*Math.sin(i*1.6),outer=5+.11*Math.sin(i*.62)+.07*Math.sin(i*2.9);for(const r of[inner,outer]){ps.push(34+Math.cos(a)*r,.014,8+Math.sin(a)*r);uv.push((Math.cos(a)*r+5)/3,(Math.sin(a)*r+5)/3)}if(i<n){let k=i*2;ix.push(k,k+1,k+3,k,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();mesh(g,cloth,0,0,0);}circularBand(brass,34,8,5.05,.045,.02);circularBand(brass,34,8,2.95,.045,.02);
  shadow(34,8,4.5,4.5);cyl(wood,34,.5,8,2.55,1,2.55);cyl(brass,34,1.02,8,2.68,.12);cyl(wood,34,2.47,8,2.82,.20);cyl(brass,34,2.59,8,2.95,.09);
  for(let i=0;i<10;i++){let a=i*TAU/10,X=34+Math.cos(a)*1.24,Z=8+Math.sin(a)*1.24;box(wood,X,1.74,Z,.12,1.38,.13,-a);if(i%3!==0){let a2=a+TAU/10,vx=34+Math.cos(a2)*1.24,vz=8+Math.sin(a2)*1.24;box(glass,(X+vx)/2,1.72,(Z+vz)/2,Math.hypot(X-vx,Z-vz),1.26,.025,-Math.atan2(vz-Z,vx-X));}box(brass,34+Math.cos(a)*1.29,.49,8+Math.sin(a)*1.29,.55,.69,.045,Math.PI/2-a)}
  sign('GUICHET CENTRAL',34,2.62,6.53,2.4,.48,'#65432e',Math.PI);hit(34,8,2.6,2.6,0,2.65);
  rail(brass,34,3.57,8,5.7,.055);rail(brass,34,3.53,8,3.15,.055);cyl(ivory,34,3.55,8,.95,.20);ball(glow('#fff2c5'),34,3.38,8,.65,.14,.65);
  for(const [X,Z] of [[30.5,6.3],[37.5,6.3],[30.5,10.5],[37.5,10.5]]){cyl(brass,X,.48,Z,.074,.96);ball(brass,X,.99,Z,.14);cyl(dark,X,.035,Z,.3,.07);shadow(X,Z,.50,.5)}
  for(const [x,z,r]of [[29.2,5.3,1.25],[38.8,5.3,-1.25],[29,11,2],[39,11,-2]])poster('AVANT-PREMIÈRE',x,1.94,z,r);
  // Western backlot: full facades, timber porches, panelled doors, windows,
  // water tower and a curved wooden catwalk (scenery above playing height).
  function facade(x,z,w,d,ry,name,h=3.5){const Y=H(x,z),co=Math.cos(ry),si=Math.sin(ry),at=(a,b)=>[x+a*co+b*si,z-a*si+b*co],q=(m,a,y,b,W,H,D,r=0)=>{let [X,Z]=at(a,b);box(m,X,Y+y,Z,W,H,D,ry+r)};
    q(wood,0,h/2,0,w,h,d);q(dark,0,h+.05,0,w+.3,.15,d+.2);q(wood,0,h+.48,-d*.28,w+.15,.92,.16);q(brass,0,.12,d*.55,w+.32,.16,.24);q(wood,0,.45,d*.55,w+.24,.12,.8);q(wood,0,2.45,d*.6,w+.6,.18,.90);
    for(let i=-1;i<=1;i++){q(dark,i*w/3,1.28,d/2+.03,.61,1.8,.10);q(wood,i*w/3,1.28,d/2+.1,.51,1.7,.06);q(dark,i*w/3,2.98,d/2+.06,.60,.63,.08);q(ivory,i*w/3,2.98,d/2+.1,.05,.62,.03);q(ivory,i*w/3,2.98,d/2+.1,.60,.05,.03)}
    for(let i of[-1,1]){q(wood,i*(w/2-.2),1.25,d*.85,.15,2.45,.15);q(dark,i*(w/2-.2),.12,d*.85,.24,.25,.24)}
    const [X,Z]=at(0,d/2+.15);sign(name,X,Y+h+.52,Z,w*.74,.43,'#5e3b24',ry);hit(x,z,w,d,Y,h+.95,ry);shadow(x,z,w+1,d+1);
  }
  facade(7.5,20,3.7,1.65,Math.PI/2,'SALOON');facade(11,15.9,3.8,1.5,0,'HÔTEL');facade(8.7,28.5,3.3,1.6,1.0,'GENERAL STORE');facade(18.6,27.8,3,1.4,-1.2,'SHÉRIF');
  const wx=16.8,wz=17.4,wy=H(wx,wz);for(const a of[-.65,.65])for(const b of[-.65,.65]){beam(wood,[wx+a*1.35,wy,wz+b*1.35],[wx+a,wy+3.1,wz+b],.13);beam(wood,[wx+a*1.35,wy+.2,wz+b*1.35],[wx-a,wy+2.85,wz+b],.09)}
  cyl(wood,wx,wy+3.75,wz,1.9,1.25);for(const v of[3.2,3.75,4.31])cyl(iron,wx,wy+v,wz,1.96,.07);cone(wood,wx,wy+4.62,wz,2.08,.54);hit(wx,wz,1.9,1.9,wy,4.8);shadow(wx,wz,2.6,2.6);
  function crate(x,z,s=.65,y=H(x,z),ry=0){box(wood,x,y+s/2,z,s,s,s,ry);for(let i of[-1,1])box(dark,x+i*s*.39,y+s/2,z,s*.08,s*.95,s*1.02,ry);box(wood,x,y+s/2,z+s*.51,s*.92,.09,.04,ry,0,.67);hit(x,z,s,s,y,s);shadow(x,z,s*1.4,s*1.4)}
  function barrel(x,z,c=wood){const y=H(x,z);cyl(c,x,y+.42,z,.57,.84);for(const n of[.12,.42,.71])cyl(iron,x,y+n,z,.60,.055);hit(x,z,.56,.56,y,.84)}
  crate(9,24,.75);barrel(6.6,23);barrel(7.3,24);crate(18.5,20,.70);
  // Raised scenic catwalk with curved rail, supports outside the central lane.
  const walkPts=[];for(let i=0;i<=22;i++){let z=15+i*.74,x=18.2-Math.sin(i/22*Math.PI)*2.5;walkPts.push([x,z]);box(wood,x,2.92,z,1.15,.16,.85,Math.atan2(-.35*Math.cos(i/22*Math.PI),.74));for(const d of[-.55,.55]){box(wood,x+d,3.46,z,.08,.92,.08);if(i)beam(wood,[walkPts[i-1][0]+d,3.87,walkPts[i-1][1]],[x+d,3.87,z],.085)}if(i%5===1){box(wood,x+.55,1.46,z,.14,2.92,.14);hit(x+.55,z,.15,.15,H(x,z),2.92)}}
  // Sci-fi soundstage: curved rib arches, cables, console screens, crashed saucer, green screen.
  const cyan=glow('#69e3ff'),pink=glow('#cf6ded'),black=solid('#23323d',.42,.4);
  for(const zz of [16.4,19.5,22.6,25.7,28.8]){const x=53.4,y=H(x,zz),rr=3.7;for(let i=0;i<16;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;let A=[x+Math.cos(a)*rr,y+1.4+Math.sin(a)*2.35,zz],B0=[x+Math.cos(b)*rr,y+1.4+Math.sin(b)*2.35,zz];beam(iron,A,B0,.20,.34);beam(i%3?cyan:pink,[A[0],A[1]-.05,zz+.18],[B0[0],B0[1]-.05,zz+.18],.055,.046)}for(const d of[-1,1]){box(iron,x+d*rr,y+.72,zz,.2,1.44,.34);box(cyan,x+d*rr-d*.14,y+.72,zz,.045,1.28,.05)}}
  function consoleAt(x,z,ry){const y=H(x,z);box(black,x,y+.45,z,1.5,.9,.70,ry);box(steel,x,y+.98,z,1.54,.22,.78,ry,-.27);box(dark,x,y+1.3,z,1.4,.68,.12,ry);for(let i=-1;i<=1;i++)box(i===0?pink:cyan,x+i*.38*Math.cos(ry),y+1.31,z-i*.38*Math.sin(ry),.31,.43,.018,ry);for(let i=0;i<7;i++)box(i%2?cyan:glow('#f4bf57'),x+(i-3)*.14,y+1.04,z+.24,.06,.035,.06,ry);hit(x,z,1.55,.78,y,1.6);shadow(x,z,1.9,1.2)}
  consoleAt(53,15.7,0);consoleAt(59.3,19.7,-.8);consoleAt(54.5,30.2,Math.PI);
  const ux=56.7,uz=24.8,uy=H(ux,uz);shadow(ux,uz,5.4,4.6);ball(steel,ux,uy+.65,uz,4.4,.85,3.6,0,0,-.12);ball(black,ux,uy+.50,uz,4.0,.32,3.3,0,0,-.12);ball(glass,ux-.12,uy+1.12,uz,1.92,1.2,1.6,0,0,-.12);ring(cyan,ux,uy+.65,uz,4.32,3.5,1,0,Math.PI/2);for(let i=0;i<10;i++){let a=i*TAU/10;ball(i%2?pink:cyan,ux+2*Math.cos(a),uy+.53,uz+1.6*Math.sin(a),.2,.11,.2)}hit(ux,uz,3.7,3.05,uy,1.65);
  // Torn canvas is a mesh with wave-shaped edges, folds and actual holes.
  {const x=62,z=23,y=.1,cols=26,rows=22,ps=[],uv=[],ix=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const u=i/cols,v=j/rows;ps.push(x+.11*Math.sin(u*19)+.05*Math.cos(v*20),y+v*3.25+.14*Math.sin(u*7)*(1-v),z+(u-.5)*4.5);uv.push(u,v)}for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i+.5)/cols,v=(j+.5)/rows;if(((u-.63)/.13)**2+((v-.59)/.17)**2<1+Math.sin(i*3+j)*.16||u<.07&&v<.3)continue;let a=j*(cols+1)+i;ix.push(a,a+1,a+cols+2,a,a+cols+2,a+cols+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();mesh(g,solid('#407d47',.98),0,0,0).material.side=T.DoubleSide;beam(wood,[x,3.54,z-2.4],[x,3.54,z+2.4],.12);for(const d of[-2.35,2.35])box(wood,x,1.78,z+d,.13,3.56,.13);hit(x,z,.24,4.8,0,3.5)}
  // Courtyard: circular dolly tracks, caravans with curved roofs, film cameras, lights.
  rail(iron,34,.08,23,4.48,.045);rail(iron,34,.08,23,5.02,.045);
  for(let i=0;i<56;i++){const a=i*TAU/56;box(wood,34+Math.cos(a)*4.75,.035,23+Math.sin(a)*4.75,.88,.065,.13,-a)}
  function caravan(x,z,ry){const y=H(x,z),co=Math.cos(ry),si=Math.sin(ry),at=(a,b)=>[x+a*co+b*si,z-a*si+b*co],q=(m,a,h,b,w,H,d)=>{let [X,Z]=at(a,b);box(m,X,y+h,Z,w,H,d,ry)};q(ivory,0,1.05,0,3.5,1.66,1.45);q(steel,0,.35,0,3.53,.22,1.48);q(solid('#b76b48'),0,.83,.74,3.44,.15,.04);let [X,Z]=at(0,0);ball(ivory,X,y+1.86,Z,3.63,.48,1.52,ry);
    for(const a of[-.93,.75]){q(black,a,1.34,.735,.78,.56,.06);q(glass,a,1.34,.77,.69,.46,.03);q(brass,a,1.34,.79,.035,.46,.025)}
    q(wood,1.28,1.05,.745,.48,1.42,.05);q(iron,1.28,.19,.95,.68,.10,.5);for(let d of[-1,1]){let [X,Z]=at(.8,d*.70);cyl(dark,X,y+.31,Z,.67,.23,.67,ry,Math.PI/2);ball(iron,X,y+.31,Z+d*.12,.29,.29,.06)}
    hit(x,z,3.54,1.50,y,2.1,ry);shadow(x,z,4.0,2.1);
  }
  caravan(29.4,19.2,.72);caravan(39.1,19.3,-.74);caravan(29.1,26.8,-.66);caravan(39.0,26.6,.68);
  function cameraAt(x,z,ry=0){const y=H(x,z);const m=iron;box(m,x,y+.12,z,.68,.18,.51,ry);for(let a of[-1,1])for(let b of[-1,1])cyl(dark,x+a*.23,y+.08,z+b*.15,.18,.12);cyl(m,x,y+.61,z,.12,.98);box(m,x,y+1.12,z,.45,.43,.6,ry);for(const d of[-.18,.18]){cyl(black,x+d,y+1.45,z,.42,.12,.42,ry,Math.PI/2);cyl(brass,x+d,y+1.45,z+.07,.15,.12,.15,ry,Math.PI/2)}ball(glass,x,y+1.14,z+.36,.26,.25,.12,ry);hit(x,z,.68,.60,y,1.7)}
  cameraAt(33,18.3,.4);cameraAt(38.1,24.5,-.4);cameraAt(31.3,27.6,1);
  function lamp(x,z,y=0){const Y=H(x,z);for(let i=0;i<3;i++){let a=i*TAU/3;beam(iron,[x+Math.cos(a)*.38,Y,z+Math.sin(a)*.38],[x,Y+.67,z],.055)}cyl(iron,x,Y+1.15,z,.075,1.35);box(iron,x,Y+1.90,z,.37,.31,.38);cyl(glow('#ffe0a2'),x,Y+1.90,z-.21,.25,.07,.25,0,Math.PI/2);hit(x,z,.39,.39,Y,2);}
  lamp(27.5,22);lamp(40.9,22);lamp(33,28);
  // Independent northern backstage corridor, with a two-exit coffee room.
  const teal=solid('#416d67',.68),redSeat=solid('#8d443a',.82),cream=solid('#e0cba5',.62),coffee=solid('#493025',.65);
  const cz0=-7;
  for(const [x,ry]of[[29.7,-Math.PI/2],[38.3,Math.PI/2]]){
   box(wood,x,2.95,cz0,.24,.24,2.8);
   sign('PAUSE CAFÉ',x+Math.sin(ry)*.14,2.81,cz0,2.13,.37,'#466b63',ry).material.side=T.FrontSide;
  }
  // Counter, espresso machine with cups, and wall menu. All sit off the run lane.
  const cx=31.5,cz=cz0+1.25;
  box(teal,cx,.48,cz,2.0,.96,.58);box(cream,cx,.99,cz,2.16,.13,.72);
  for(const x of[cx-.65,cx,cx+.65])box(wood,x,.43,cz-.304,.47,.70,.045);
  box(iron,cx-.48,1.25,cz,.68,.39,.39);box(dark,cx-.48,1.21,cz-.21,.58,.21,.045);
  cyl(brass,cx-.48,1.13,cz-.25,.07,.07);box(steel,cx-.48,1.065,cz-.25,.47,.045,.22);
  for(const x of[cx+.20,cx+.42,cx+.66]){cyl(cream,x,1.135,cz,.15,.17,.15);ring(cream,x+.09,1.15,cz,.12,.12,.12);cyl(coffee,x,1.224,cz,.115,.008)}
  hit(cx,cz,2.16,.72,0,1.48);
  box(wood,cx,1.96,cz+.32,1.75,.68,.09);
  sign('CAFÉ • THÉ • PAUSE',cx,1.96,cz+.26,1.65,.55,'#263831',Math.PI).material.side=T.FrontSide;
  function cafeBooth(x,z){
   box(teal,x,.26,z,.85,.52,.56);box(redSeat,x,.54,z,.86,.13,.61);box(redSeat,x,.87,z-.27,.87,.61,.16);
   hit(x,z,.87,.62,0,1.22);
   const tz=z+.68; cyl(iron,x,.35,tz,.10,.7);cyl(wood,x,.75,tz,.67,.085);hit(x,tz,.67,.67,0,.81);
   cyl(cream,x+.14,.86,tz,.125,.13);cyl(coffee,x+.14,.927,tz,.095,.006);
  }
  cafeBooth(36.8,cz0-1.75);
  const sz=cz0+1.38;
  box(wood,37.0,.44,sz,1.12,.87,.53);box(teal,37.0,.91,sz,1.20,.10,.59);hit(37,sz,1.2,.59,0,1.2);
  for(const x of[36.68,36.98,37.28]){cyl(steel,x,1.08,sz,.14,.24);cyl(cream,x,1.22,sz,.15,.04)}
  for(const x of[31.3,34,36.7]){cyl(iron,x,3.04,cz0,.045,.34);cone(teal,x,2.84,cz0,.48,.22,.48,0,Math.PI);cyl(glow('#ffd59b'),x,2.735,cz0,.29,.035)}
  // Covered service corridors: repeated practical lighting, readable exit signs,
  // and yellow/black protection stripes high enough to leave the run lane clear.
  for(const [x,z,ry] of[[7,9,0],[7,5,0],[10,1,Math.PI/4],[16,-3.3,Math.PI/3],[23,-6.5,Math.PI/2],[27,-7,Math.PI/2],[41,-7,-Math.PI/2],[46,-6.5,-Math.PI/2],[52,-4,-Math.PI/3],[59,1,-Math.PI/4],[62,5,0],[62,9,0]]){
   box(iron,x,3.06,z,.13,.10,2.2,ry);box(glow('#d6e5bc'),x,2.99,z,.11,.07,1.58,ry);
  }
  sign('PAUSE CAFÉ',7,2.89,12.05,2.05,.32,'#466b63',0).material.side=T.FrontSide;
  sign('PAUSE CAFÉ',62,2.89,12.05,2.05,.32,'#466b63',0).material.side=T.FrontSide;
  sign('PLATEAU WESTERN',29.45,2.44,cz0,2.22,.27,'#6b4326',Math.PI/2).material.side=T.FrontSide;
  sign('STATION ZÉRO',38.55,2.44,cz0,2.14,.27,'#315265',-Math.PI/2).material.side=T.FrontSide;
  // Cemetery sets: weathered memorials, crypt, twisted leafless trees / grass.
  function tree(x,z,scale=1){const y=H(x,z);let a=[x,y,z],b=[x+.14*scale,y+1.8*scale,z-.13*scale],c=[x-.15*scale,y+2.9*scale,z+.12*scale];beam(wood,a,b,.30*scale);beam(wood,b,c,.19*scale);for(let i=0;i<6;i++){let r=i*2.39,h=y+(1.45+i*.22)*scale,A=[x,h,z],B0=[x+Math.cos(r)*.75*scale,h+.75*scale,z+Math.sin(r)*.75*scale],C0=[x+Math.cos(r)*1.25*scale,h+1.16*scale,z+Math.sin(r)*1.25*scale];beam(wood,A,B0,.13*scale);beam(wood,B0,C0,.065*scale);beam(wood,B0,[B0[0]+Math.cos(r+.8)*.45*scale,B0[1]+.45*scale,B0[2]+Math.sin(r+.8)*.45*scale],.05*scale)}hit(x,z,.40*scale,.40*scale,y,3.2*scale);shadow(x,z,1.5*scale,1.5*scale)}
  for(const [x,z,s]of [[28,36,1.2],[39,35,1],[30,43,1.25],[39,43,1.15]])tree(x,z,s);
  function grave(x,z,ry){let y=H(x,z);box(stone,x,y+.09,z,.77,.18,.46,ry);box(stone,x,y+.48,z,.55,.72,.23,ry);cyl(stone,x,y+.86,z,.55,.24,.55,ry,Math.PI/2);box(dark,x,y+.54,z+.13,.34,.33,.02,ry);box(ivory,x,y+.55,z+.15,.06,.25,.02,ry);box(ivory,x,y+.61,z+.15,.23,.06,.02,ry);hit(x,z,.77,.48,y,.98);shadow(x,z,1.0,.85)}
  for(const [x,z]of [[30,36.8],[36.3,35.8],[28.6,39],[32,40],[36.6,40.5],[39.6,38],[34,44]])grave(x,z,(rand()-.5)*.8);
  facade(29.5,41.5,1.8,1.2,.2,'CRYPT',1.8);for(let i=0;i<55;i++){let x=26+rand()*16,z=34+rand()*12;if(L.zone(x,z)!=='cemetery')continue;for(let j=0;j<3;j++)cone(solid(i%2?'#6c7253':'#4c624b'),x+rand()*.16,H(x,z)+.10,z+rand()*.16,.07,.18,.06,0,0,(rand()-.5)*.5)}
  // Editing suite: ramp top, projector, reel racks and control workbench.
  const ex=46,ez=39,ey=H(ex,ez);box(wood,47,ey+.48,40.4,2.1,.95,.75);box(dark,47,ey+1.10,40.4,1.8,.42,.17);for(const a of[-.52,.52]){cyl(iron,47+a,ey+1.53,40.42,.7,.13,.7,0,Math.PI/2);ring(brass,47+a,ey+1.53,40.5,.56,.56,.8)}hit(47,40.4,2.1,.75,ey,1.9);sign('MONTAGE 35 mm',46,ey+2.48,41.7,2.5,.39,'#3f3643',Math.PI);box(glow('#edc7aa'),48,ey+1.85,37.7,.15,.65,.92,Math.PI/2);
  // Basement: safe hideout, shelving, film terminal and unique reward chest.
  for(const [x,z]of [[9,40.5],[14.5,41.3]]){box(iron,x,.55,z,1.1,1.1,.45);for(let i=0;i<3;i++)box(steel,x,.32+i*.36,z,1.13,.07,.52);hit(x,z,1.12,.5,0,1.1)}
  const archiveLamps={},archiveReward=L.items.find(i=>i[2]==='reward'),rx=archiveReward[0]+.5,rz=archiveReward[1]+.5-.02;
  box(wood,rx,.31,rz,.94,.62,.58);box(brass,rx,.55,rz,.99,.08,.64);
  const lid=new T.Group();lid.position.set(rx,.62,rz+.30);S.add(lid);
  const lidMesh=new T.Mesh(B,wood);lidMesh.scale.set(.98,.13,.64);lidMesh.position.set(0,.065,-.30);lid.add(lidMesh);
  const lock=new T.Mesh(B,brass);lock.scale.set(.20,.15,.07);lock.position.set(0,.01,-.63);lid.add(lock);
  const coil=new T.Group();coil.position.set(rx,.76,rz);S.add(coil);
  const core=new T.Mesh(C,iron);core.scale.set(.12,.22,.12);coil.add(core);
  for(let i=0;i<4;i++){const o=new T.Mesh(Torus,glow('#70e9f2'));o.scale.set(.35,.35,.35);o.rotation.x=Math.PI/2;o.position.y=i*.065;coil.add(o)}coil.visible=false;
  sign('ARCHIVES SECRÈTES',12,2.3,45.55,2.7,.43,'#263b42',Math.PI);hit(rx,rz,.94,.58,0,.8);
  for(const [x,z,k]of L.items.filter(i=>i[2].startsWith('archive_'))){
   const [a,b]=L.wallDir(x,z),X=x+.5+a*.28,Z=z+.5+b*.28,Y=H(X,Z),ry=Math.atan2(-a,-b),clue=k==='archive_clue';
   box(iron,X,Y+.63,Z,.75,1.26,.34,ry);box(steel,X,Y+1.29,Z,.84,.13,.40,ry);
   const screen=new T.Mesh(B,new T.MeshBasicMaterial({color:'#bb5536'}));screen.position.set(X-a*.19,Y+.97,Z-b*.19);screen.scale.set(.48,.24,.055);screen.rotation.y=ry;S.add(screen);archiveLamps[k]=screen;
   sign(clue?'DOSSIER TESLA':L.archiveLabels[k]+' · 500 PTS',X-a*.205,Y+1.47,Z-b*.205,.92,.21,'#263b42',ry).material.side=T.FrontSide;
   // Reels, numbered canisters and a small physical button.
   for(const v of[-.19,.19])cyl(brass,X+b*v-a*.22,Y+1.13,Z-a*v-b*.22,.15,.065,.15,ry,Math.PI/2);
   box(dark,X-a*.20,Y+.65,Z-b*.20,.56,.11,.08,ry);
   if(clue)sign('4 ACTIONS — 500 PTS',X-a*.205,Y+1.73,Z-b*.205,1.1,.23,'#263b42',ry).material.side=T.FrontSide;
   hit(X,Z,a?.17:.38,a?.38:.17,Y,1.33);
  }
  let teslaPreview=null,previewRequested=false;
  function updateArchive(a){if(!a)return;
   if(a.searched&&!a.claimed&&!previewRequested&&typeof ZFWeapons!=='undefined'&&ZFWeapons.catalog.tesla){previewRequested=true;
    ZFWeapons.request('tesla').then(ok=>{if(!ok)return;const g=new T.Group();g.position.set(rx,.82,rz);g.rotation.y=Math.PI/2;if(ZFWeapons.mount('tesla',g)){g.rotation.y=-Math.PI/2;g.scale.setScalar(.85);S.add(g);teslaPreview=g;g.visible=coil.visible;coil.visible=false;}});}
for(const [k,lamp]of Object.entries(archiveLamps)){const active=k==='archive_clue'?a.clue:a.order.slice(0,a.progress).includes(k);lamp.material.color.set(active?'#55e6b5':'#bb5536')}lid.rotation.x=a.searched?1.42:0;coil.visible=a.searched&&!a.claimed&&!teslaPreview;if(teslaPreview)teslaPreview.visible=a.searched&&!a.claimed;}
  // Real trusses crossing the studio yard, visible from every plateau.
  for(const [x,z]of [[26,16],[42,16],[26,30],[42,30]]){for(const a of[-.19,.19])for(const b of[-.19,.19])beam(iron,[x+a,0,z+b],[x+a,6.2,z+b],.075);for(let y=0;y<6;y+=.65){beam(iron,[x-.19,y,z-.19],[x+.19,y+.65,z-.19],.04);beam(iron,[x-.19,y,z+.19],[x+.19,y+.65,z+.19],.04)}}
  for(const z of[16,30]){for(const y of[5.85,6.2])beam(iron,[26,y,z],[42,y,z],.09);for(let x=26;x<42;x+=.8){beam(iron,[x,5.85,z],[x+.8,6.2,z],.045);beam(iron,[x,6.2,z],[x+.8,5.85,z],.045)}}
  // Directional signposts and floor guides keep the multi-zone map readable.
  for(const [t,x,y,z,w,bg,ry]of [['STUDIO ALPHA',34,3.12,4.2,3.6,'#63513c',0],['DUEL AU SOLEIL',24.7,2.85,8.5,2.7,'#6b4326',Math.PI/2],['STATION ZÉRO',43.2,2.85,8.5,2.8,'#315265',-Math.PI/2],['COUR DES CAMÉRAS',34,2.8,14.4,3.5,'#61513e',Math.PI],['PLATEAU WESTERN',23.6,2.9,23.5,2.8,'#6b4326',Math.PI/2],['PLATEAU SCI-FI',44.3,2.9,23.5,2.8,'#315265',-Math.PI/2]])sign(t,x,y,z,w,.44,bg,ry);
  // Small scene dressing: tickets, scraps of scripts, twisted cable runs.
  for(let i=0;i<80;i++){const room=i%2?L.rooms[0]:L.rooms[3],x=room.x+(rand()-.5)*room.rx*1.7,z=room.z+(rand()-.5)*room.rz*1.7;if(L.tile(Math.floor(x),Math.floor(z))!=='.')continue;box(solid(i%3?'#d3c09d':'#ac9575'),x,H(x,z)+.021,z,.16+rand()*.16,.008,.10+rand()*.14,rand()*TAU)}
  for(const [x,z]of [[28,18],[40,24],[31,29],[52,19]]){const pts=[];for(let i=0;i<28;i++){let a=i*.19,r=.15+i*.009;pts.push(new T.Vector3(x+Math.cos(a)*r,H(x,z)+.027,z+Math.sin(a)*r))}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.024,5,false),dark,0,0,0)}
  // Visible floor spikes confined to an optional corner of the archive.
  for(let x=8.9;x<10.1;x+=.27)for(let z=42.5;z<43.35;z+=.27){box(iron,x,.025,z,.22,.05,.22);cone(iron,x,.17,z,.105,.28,.105)}
  // Physical meshes emitted in sector/material batches, including floors and walls.
  for(const[m,a]of data){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));g.setIndex(a.i);g.computeVertexNormals();const o=mesh(g,m,0,0,0);o.castShadow=false;}
  for(const {g,m,a}of batches.values()){const o=new T.InstancedMesh(g,m,a.length);a.forEach((v,i)=>{if(v.isMatrix4)o.setMatrixAt(i,v);else{dummy.position.set(v[0],v[1],v[2]);dummy.rotation.set(v[7],v[6],v[8]);dummy.scale.set(v[3],v[4],v[5]);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}});o.instanceMatrix.needsUpdate=true;o.castShadow=a.some(v=>!v.isMatrix4&&v[4]>1.1&&v[3]>.3)&&!m.isMeshBasicMaterial&&!m.transparent;o.receiveShadow=true;S.add(o);decor.push(o);}
  // Two local lights, not dozens of expensive per-fixture lights.
  const key=new T.PointLight('#ffd29c',1.1,12,2),fill=new T.PointLight('#89b9d1',.5,10,2);S.add(key,fill);
  let current='';return {updateArchive,update(p,dt){const id=L.zone(p.x,p.z);if(id!==current){current=id;key.color.set(id==='scifi'?'#55cffa':id==='secret'?'#7de1d6':id==='cemetery'?'#b4a1db':id==='cafe'?'#ffcd8e':id==='service'?'#deedbd':'#ffd4a2');fill.color.set(id==='scifi'?'#d679fb':'#94adcf')}key.position.set(p.x-1.6,p.y+2.8,p.z-1.4);fill.position.set(p.x+2.0,p.y+2.1,p.z+2.1);},stats:{batches:batches.size,obstacles:OB.length}};
 }
 return {build};
})();
if(typeof module!=='undefined')module.exports=ZFStudioArt;
