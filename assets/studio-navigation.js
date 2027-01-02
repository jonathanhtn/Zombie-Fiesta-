/* Studio Alpha navigation field. Quarter-metre clearance grid built once
   from actual decor, including rotated collision boxes. Gates are bitmasks;
   one shared reverse BFS replaces the old room-tile flow for pursuit. */
const ZFStudioNav=(()=>{
 const CELL=.25,R=.22,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function obstacleDepth(ob,x,z,r,y,head=1.25){
  let depth=0;
  for(const [ox,oz,w,d,base=0,height=1.4,yaw=0] of ob){
   if(y>=base+height||y+head<=base)continue;
   const dx=x-ox,dz=z-oz;
   if(Math.abs(dx)>w+d+r||Math.abs(dz)>w+d+r)continue;
   const co=yaw?Math.cos(yaw):1,si=yaw?Math.sin(yaw):0;
   const a=w+r-Math.abs(dx*co-dz*si),b=d+r-Math.abs(dx*si+dz*co);
   if(a>0&&b>0)depth=Math.max(depth,Math.min(a,b));
  }
  return depth;
 }
 function create(L,ob){
  const Z0=L.Z0||0,W=L.W/CELL,D=L.D/CELL,count=W*D,flags=new Int16Array(count).fill(-1),heights=new Float32Array(count),edges=new Int32Array(count*4).fill(-1);
  const gates=Object.keys(L.DOORS),gateMask=Object.fromEntries(gates.map((k,i)=>[k,1<<i]));
  const pos=i=>({x:(i%W+.5)*CELL,z:Z0+(Math.floor(i/W)+.5)*CELL,y:heights[i],key:i});
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const k=z*W+x,X=(x+.5)*CELL,Z=Z0+(z+.5)*CELL,y=L.height(X,Z);heights[k]=y;
   let mask=0,bad=false;
   for(const a of[-R,R])for(const b of[-R,R]){const t=L.tile(Math.floor(X+a),Math.floor(Z+b));if(t!=='.'&&!gateMask[t])bad=true;else mask|=gateMask[t]||0;}
   if(!bad&&obstacleDepth(ob,X,Z,R,y)<.0001)flags[k]=mask;
  }
  // Cardinal edges preserve clearance; smoothing takes place in the real
  // collision solver, not by cutting diagonally through blocking corners.
  for(let z=0;z<D;z++)for(let x=0;x<W;x++){
   const k=z*W+x;if(flags[k]<0)continue;
   for(let j=0;j<4;j++){const[a,b]=dirs[j],X=x+a,Z=z+b,i=Z*W+X;
    if(X<0||Z<0||X>=W||Z>=D||flags[i]<0||Math.abs(heights[i]-heights[k])>.4)continue;
    edges[k*4+j]=i;
   }
  }
  const queue=new Int32Array(count);
  let field=new Int32Array(count).fill(-1),root=-1,mask=-1,revision=0;
  const allowed=(i,m)=>i>=0&&i<count&&flags[i]>=0&&(flags[i]&~m)===0;
  function nearest(x,z,y,m,reachable=false){
   const X=Math.floor(x/CELL),Z=Math.floor((z-Z0)/CELL);let best=-1,bd=Infinity;
   for(let n=0;n<=5;n++){
    for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){
     if(n&&Math.abs(a)!==n&&Math.abs(b)!==n)continue;
     const xx=X+a,zz=Z+b,i=zz*W+xx;if(xx<0||zz<0||xx>=W||zz>=D||!allowed(i,m)||reachable&&field[i]<0||Math.abs(heights[i]-y)>.45)continue;
     const d=((xx+.5)*CELL-x)**2+(Z0+(zz+.5)*CELL-z)**2;if(d<bd){bd=d;best=i}
    }
    if(best>=0&&(n+.1)*CELL>Math.sqrt(bd)+CELL)break;
   }
   return best;
  }
  function update(p,open){
   let m=0;for(const k of gates)if(open[k])m|=gateMask[k];
   const r=nearest(p.x,p.z,L.height(p.x,p.z),m);
   if(r===root&&m===mask)return false;
   root=r;mask=m;revision++;field.fill(-1);if(r<0)return true;
   let end=1;queue[0]=r;field[r]=0;
   for(let q=0;q<end;q++){const k=queue[q];for(let j=0;j<4;j++){const i=edges[k*4+j];if(!allowed(i,m)||field[i]>=0)continue;field[i]=field[k]+1;queue[end++]=i}}
   return true;
  }
  function node(x,z,y){const i=nearest(x,z,y,mask,true);return i<0?{x,z,y,key:-1}:pos(i)}
  function next(n){if(n.key<0)return null;let best=field[n.key],out=-1;for(let j=0;j<4;j++){const i=edges[n.key*4+j];if(i>=0&&field[i]>=0&&field[i]<best){best=field[i];out=i}}return out<0?null:pos(out)}
  function cost(n){const k=n.key;return k>=0&&field[k]>=0?field[k]*CELL:undefined}
  // Emergency positions are clearance-tested, reachable and nearby. The
  // caller must also prove that both ends are hidden from the player.
  function rescue(x,z,y,accept,min=.6,max=3){let best=null,score=Infinity;
   const X=Math.floor(x/CELL),Z=Math.floor((z-Z0)/CELL);
   const span=Math.ceil(max/CELL);
   for(let b=-span;b<=span;b++)for(let a=-span;a<=span;a++){
    const xx=X+a,zz=Z+b,i=zz*W+xx;if(xx<0||zz<0||xx>=W||zz>=D||field[i]<0||Math.abs(heights[i]-y)>.45)continue;
    const p=pos(i),d=Math.hypot(p.x-x,p.z-z);if(d<min||d>max)continue;
    const rank=d+field[i]*CELL*.12;if(rank<score&&accept(p)){best=p;score=rank}
   }
   return best;
  }
  return {update,node,next,cost,rescue,reachable:n=>cost(n)!==undefined,field:()=>revision,cell:CELL};
 }
 return {create,obstacleDepth};
})();
if(typeof module!=='undefined')module.exports=ZFStudioNav;
