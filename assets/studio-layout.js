/* Studio Alpha: original plan, shared geometry / gameplay coordinates in metres.
   All collision, flow fields, floor art and door positions use this grid. */
const ZFStudioLayout=(()=>{
 const W=68,Z0=-12,Z1=49,D=Z1-Z0,rooms=[
  {id:'lobby',x:34,z:8,rx:7.6,rz:6.4,name:'ENTRÉE & BILLETTERIE'},
  {id:'western',x:13,z:23,rx:9.2,rz:10.1,name:'DUEL AU SOLEIL'},
  {id:'scifi',x:55,z:23,rx:9.7,rz:10.2,name:'STATION ZÉRO'},
  {id:'court',x:34,z:23,rx:8.8,rz:8.6,name:'COUR DES CAMÉRAS'},
  {id:'cemetery',x:34,z:39,rx:9.0,rz:7.3,name:'CIMETIÈRE DE DÉCOR'},
  {id:'edit',x:46,z:39,rx:5.3,rz:5.5,name:'SALLE DE MONTAGE'},
  {id:'secret',x:12,z:42,rx:4.7,rz:3.7,name:'SOUS-SOL SECRET'},
  {id:'cafe',x:34,z:-7,rx:5.1,rz:2.8,name:'SALLE DE PAUSE CAFÉ'}
 ];
 const paths=[
  ['lobby',[[27,8],[23,8],[20,10],[16,13],[13,15]],1.65],
  ['lobby',[[41,8],[45,8],[48,10],[52,13],[55,15]],1.65],
  ['court',[[34,13],[34,17]],1.8],
  ['western',[[21,23],[27,23]],1.7],
  ['scifi',[[41,23],[47,23]],1.7],
  ['court',[[34,30],[34,34]],1.8],
  ['cemetery',[[18,30],[21,33],[25,37],[28,39]],1.65],
  ['edit',[[40,39],[46,39]],1.65],
  ['service',[[8,17],[7,12],[7,7],[10,1],[17,-4],[24,-7],[30,-7]],1.6],
  ['service',[[38,-7],[45,-7],[52,-4],[59,1],[62,7],[62,12],[60,17]],1.6]
 ];
 const seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
 function zone(x,z){const cafe=rooms[rooms.length-1];if(((x-cafe.x)/cafe.rx)**2+((z-cafe.z)/cafe.rz)**2<=1)return cafe.id;
  for(const r of rooms)if(((x-r.x)/r.rx)**2+((z-r.z)/r.rz)**2<=1)return r.id;
  for(const[id,p,w]of paths)for(let i=1;i<p.length;i++)if(seg(x,z,p[i-1],p[i])<=w)return id;return null;}
 const A=Array.from({length:D},(_,z)=>Array.from({length:W},(_,x)=>zone(x+.5,z+Z0+.5)));
 const grid=A.map((row,z)=>row.map((id,x)=>id?'.':[-1,0,1].some(a=>[-1,0,1].some(b=>A[z+a]?.[x+b]))?'#':'X'));
 const DOORS={A:750,B:750,C:1000,D:1000,E:750,F:750,G:750},doorAxis={A:'x',B:'x',C:'x',D:'x',E:'x',F:'z',G:'z'}; // E controls the western shortcut, to preserve purchased access.
 // Door cross sections are the full walkable corridor width.
 for(const [letter,x,z,orientation,radius=4] of [['A',24,8,'x'],['B',43,8,'x'],['C',23,23,'x'],['D',44,23,'x'],['E',22,34,'x',2],['F',7,11,'z',3],['G',62,11,'z',3]]){
  for(let i=-radius;i<=radius;i++){const X=orientation==='x'?x:x+i,Z=orientation==='x'?z+i:z;if(grid[Z-Z0]?.[X]==='.')grid[Z-Z0][X]=letter;}
 }
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],windows=[];
 const raw=(x,z)=>grid[z-Z0]?.[x]||'X';
 function windowNear(x,z,dx,dz){let best=null,score=Infinity;for(let Z=Z0+1;Z<Z1-1;Z++)for(let X=1;X<W-1;X++){
  if(raw(X,Z)!=='#'||raw(X+dx,Z+dz)!=='X'||raw(X+dx*2,Z+dz*2)!=='X'||raw(X-dx,Z-dz)!=='.')continue;
  const id=zone(X+.5-dx,Z+.5-dz);if(id==='service'||id==='cafe'||id==='secret')continue;
  if(windows.some(w=>Math.hypot(w.x-X,w.z-Z)<3))continue;const q=Math.hypot(X-x,Z-z);if(q<score){score=q;best={x:X,z:Z,dx,dz}}}
  if(best){grid[best.z-Z0][best.x]='W';windows.push(best);}}

 for(const v of [[29,3,0,-1],[38,3,0,-1],[25,5,0,-1],[42,5,0,-1],[6,19,-1,0],[8,30,0,1],[13,12,0,-1],[62,19,1,0],[60,30,0,1],[55,12,0,-1],[26,26,-1,0],[40,29,0,1],[30,45,0,1],[37,45,0,1],[49,40,1,0]])windowNear(...v);
 const M=grid.map(r=>r.join(''));
 const tile=(x,z)=>M[z-Z0]?.[x]||'X';
 const wallDir=(x,z)=>dirs.find(([a,b])=>tile(x+a,z+b)==='#'&&tile(x-a,z-b)==='.')||dirs.find(([a,b])=>tile(x+a,z+b)==='#')||[0,-1];
 function fixtureNear(x,z,id){let best=null,d=Infinity;for(let Z=Z0+1;Z<Z1-1;Z++)for(let X=1;X<W-1;X++){if(tile(X,Z)!=='.'||zone(X+.5,Z+.5)!==id||!dirs.some(([a,b])=>tile(X+a,Z+b)==='#'&&tile(X-a,Z-b)==='.'))continue;if(items.some(i=>Math.hypot(i[0]-X,i[1]-Z)<2))continue;const n=Math.hypot(x-X,z-Z);if(n<d){d=n;best=[X,Z]}}return best}
 const items=[];
 for(const [x,z,id,k,c]of [
  [39,5,'lobby','revive',1500],[29,10,'lobby','smg',1000],
  [6,25,'western','tap',2000],[13,14,'western','lev',0],[7,20,'western','trap',1000],[15,30,'western','pompe',1500],
  [60,28,'scifi','stam',2000],[55,31,'scifi','lev',0],[61,18,'scifi','trap',1000],
  [28,27,'court','box',950],[40,27,'court','hp',2500],[28,17,'court','bench',0],
  [35,44,'cemetery','fast',3000],[28,40,'cemetery','lev',0],
  [47,37,'edit','up',3000],[49,41,'edit','trap',1000],
  [12,31,'western','hatch',0],[12,44,'secret','reward',0],
  [10,44,'secret','archive_clue',0],[34,16,'court','archive_sound',500],[10,28,'western','archive_camera',500],[45,37,'edit','archive_cut',500],[59,26,'scifi','archive_project',500]]){const p=fixtureNear(x,z,id);if(p)items.push([...p,k,c,id]);}
 for(const [x,z]of [[31,5],[10,18],[57,17],[36,28],[31,42]])if(tile(x,z)==='.')items.push([x,z,'part',0,zone(x+.5,z+.5)]);
 const spawn={x:34.5,z:3.5,yaw:Math.PI};
 // Ramp leads to a raised editing studio; no stacked navigation surfaces.
 function height(x,z){const id=zone(x,z);if((id==='edit'||id==='cemetery')&&x>40&&z>33)return Math.max(0,Math.min(1.45,(x-40)*.29));if(id==='western'||id==='cemetery')return .045*(1+Math.sin(x*.71)*Math.cos(z*.54))+.025*Math.sin(x*2+z)*Math.cos(z*1.6);return 0}
 function name(x,z){const id=zone(x,z);return id==='service'?'COULOIR DES STUDIOS':rooms.find(r=>r.id===id)?.name||'COULISSES'}
 const trapSpecs={};for(const[x,z,k,,id]of items)if(k==='trap'){let [a,b]=wallDir(x,z);trapSpecs[x+','+z]=[x+.5-a*2-1.25,z+.5-b*2-1.25,x+.5-a*2+1.25,z+.5-b*2+1.25,id];}
 // Shared geometry and bullet tunnel: a barricade never becomes a doorway
 // for the player, but boards are permeable to shots through its opening.
 const backstage={near:-.5,end:2.5,half:.49,bottom:.44,top:1.90,spawn:2.12};
 const windowByTile=new Map(windows.map(w=>[w.x+','+w.z,w]));
 function windowLocal(w,x,z){const a=x-w.x-.5,b=z-w.z-.5;return {depth:a*w.dx+b*w.dz,side:a*w.dz-b*w.dx,base:height(w.x+.5-w.dx,w.z+.5-w.dz)}}
 function traceShot(x,z,dx,dz,h,open={},prop=()=>false,max=20){
  let tunnel=null;
  for(let t=0;t<max;t+=.05){
   const X=x+dx*t,Z=z+dz*t,Y=h(t),tx=Math.floor(X),tz=Math.floor(Z),c=tile(tx,tz);
   if(prop(X,Z,Y))return t;
   if(tunnel){const q=windowLocal(tunnel,X,Z);if(q.depth>backstage.end||Math.abs(q.side)>backstage.half||Y<q.base+(q.depth<=.52?backstage.bottom:0)||Y>q.base+(q.depth<=.52?backstage.top:3.1))return t;continue}
   if(c==='W'){
    const w=windowByTile.get(tx+','+tz),q=w&&windowLocal(w,X,Z);
    if(!w||!q||q.depth>backstage.near+.12||dx*w.dx+dz*w.dz<=0||Math.abs(q.side)>backstage.half||Y<q.base+backstage.bottom||Y>q.base+backstage.top)return t;
    tunnel=w;continue;
   }
   if(c==='#'||c==='X'||(DOORS[c]&&!open[c]))return t;
  }
  return max;
 }
 const archiveLabels={archive_camera:'CAMÉRA',archive_cut:'MONTAGE',archive_project:'PROJECTION',archive_sound:'SON'};
 const archiveLocations={archive_camera:'Western',archive_cut:'Salle de montage',archive_project:'Science-fiction',archive_sound:'Cour des caméras'};
 const partNames=['Plaque de protection','Sangle de fixation','Bobine de câble','Boulons et écrous','Engrenage'];
 const partLabels=Object.fromEntries(items.filter(i=>i[2]==='part').map((i,n)=>[i.slice(0,2).join(','),partNames[n]]));
 function absorbArmor(armor,damage){const absorbed=Math.min(Math.max(0,armor||0),damage*.6);return {armor:Math.max(0,(armor||0)-absorbed),damage:damage-absorbed}}
 function createArchive(random=Math.random){
  const order=Object.keys(archiveLabels);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  let progress=0,clue=false,searched=false,claimed=false,deferred=false;
  return {order,read(){clue=true;return order.map(k=>archiveLabels[k]).join(' → ')},
   press(k){if(!clue)return 'clue';if(progress===order.length)return 'unlocked';if(k!==order[progress]){progress=0;return 'wrong'}progress++;return progress===order.length?'unlocked':'correct'},
   search(){if(progress!==order.length||searched)return false;searched=true;return true},
   take(){if(!searched||claimed||deferred)return false;claimed=true;return true},
   defer(){if(searched&&!claimed)deferred=true},reopen(){deferred=false},
   get progress(){return progress},get clue(){return clue},get unlocked(){return progress===order.length},get searched(){return searched},get claimed(){return claimed},get deferred(){return deferred}};
 }
 return {W,D,Z0,Z1,rooms,paths,M,DOORS,doorAxis,windows,items,zone,tile,wallDir,height,name,spawn,trapSpecs,backstage,windowLocal,traceShot,archiveLabels,archiveLocations,partLabels,absorbArmor,createArchive};
})();
if(typeof module!=='undefined')module.exports=ZFStudioLayout;
