/* Continuous steering over the existing flow fields. Grid cells remain a
   topology fallback only; they are not compulsory movement waypoints. */
const ZFNav=(()=>{
 const R=.22, STEP=.20, LIMIT=6;
 // At most one expensive recovery search per simulation frame on mobile.
 let recoveryBudget=Infinity;
 function beginFrame(){recoveryBudget=1}
 function canRecover(){if(recoveryBudget<=0)return false;recoveryBudget--;return true}
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const turn=(a,b,t)=>a+wrap(b-a)*t;
 function clear(env,x,z,y,tx,tz,ty,r=R,allowWindow=false){
   const distance=Math.hypot(tx-x,tz-z),n=Math.max(1,Math.ceil(distance/STEP));
   let h=y,depth=env.depth(x,z,r,y);
   for(let i=1;i<=n;i++){
     const px=x+(tx-x)*i/n,pz=z+(tz-z)*i/n;
     const next=env.walk(px,pz,h,r,allowWindow,depth);
     if(next===null||!Number.isFinite(next)||Math.abs(next-h)>.41)return false;
     h=next;depth=env.depth(px,pz,r,h);
   }
   return ty===undefined||Math.abs(h-ty)<=.38;
 }
 // Fine local lattice for furniture: unlike tile centres, it can find
 // narrow gaps, temporarily retreat, and route around multi-cell props.
 // Only used when the ordinary flow cannot make progress.
 function detour(z,env,y,p){
   const base=env.cost(env.node(z.x,z.z,y)),py=p?env.playerHeight(p):y;
   const startX=z.x,startZ=z.z,spacing=.38,reach=11;
   const queue=[{x:startX,z:startZ,y,i:0,j:0,g:0,route:[]}],seen=new Map([['0,0',0]]);
   let best=null,score=Infinity;
   const distance=(x,z)=>p?Math.hypot(p.x-x,p.z-z):0;
   const initialDistance=distance(startX,startZ);
   for(let count=0;queue.length&&count<220;count++){
     queue.sort((a,b)=>a.g-b.g);const n=queue.shift();
     if(n.g>seen.get(n.i+','+n.j)+1e-6)continue;
     const c=env.cost(env.node(n.x,n.z,n.y)),d=distance(n.x,n.z);
     if(n.route.length&&Number.isFinite(c)){
       if(p&&d<=6&&Math.abs(n.y-py)<.42&&clear(env,n.x,n.z,n.y,p.x,p.z,py)){
         const rank=n.g+d;
         if(rank<score){score=rank;best=[...n.route,{x:p.x,z:p.z,y:py}];}
       }else if(c<base-.5||c===base&&d<initialDistance-.45){
         const rank=12+c+n.g*.65+d*.1;
         if(rank<score){score=rank;best=n.route;}
       }
     }
     if(n.g>5.7||n.g>score)continue;
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
       const i=n.i+a,j=n.j+b,k=i+','+j;if(Math.abs(i)>reach||Math.abs(j)>reach)continue;
       const x=startX+i*spacing,zz=startZ+j*spacing,g=n.g+spacing*Math.hypot(a,b);
       if(g>=(seen.get(k)??Infinity)-1e-6)continue;
       const depth=env.depth(n.x,n.z,R,n.y),h=env.walk(x,zz,n.y,R,false,depth);
       if(h===null||!Number.isFinite(h)||!clear(env,n.x,n.z,n.y,x,zz,h))continue;
       if(!Number.isFinite(env.cost(env.node(x,zz,h))))continue;
       seen.set(k,g);queue.push({x,z:zz,y:h,i,j,g,route:[...n.route,{x,z:zz,y:h}]});
     }
   }
   return best;
 }
 function choose(z,p,env){
   const y=env.height(z),py=env.playerHeight(p),d=Math.hypot(p.x-z.x,p.z-z.z);
   // Pursue directly across open floor, including diagonals and moving targets.
   if(d<=9&&Math.abs(py-y)<.42&&clear(env,z.x,z.z,y,p.x,p.z,py)){
     if(d>2&&d<7){
       // A little individual approach bias, fading at close attack range.
       const lane=z.navLane??Math.sin(z.x*12.9898+z.z*78.233),offset=lane*.38*Math.min(1,(d-2)/2);
       z.navLane=lane;
       const tx=p.x-(p.z-z.z)/d*offset,tz=p.z+(p.x-z.x)/d*offset;
       if(clear(env,z.x,z.z,y,tx,tz,py))return {x:tx,z:tz,y:py,direct:true};
     }
     return {x:p.x,z:p.z,y:py,direct:true};
   }
   let node=env.node(z.x,z.z,y),first=null,best=null;
   for(let i=0;i<LIMIT;i++){
     const next=env.next(node);
     if(!next)break;
     first??=next;
     if(clear(env,z.x,z.z,y,next.x,next.z,next.y))best=next;
     node=next;
   }
   if(best&&Math.hypot(best.x-z.x,best.z-z.z)>.4)return best;
   if(env.cost&&(z.navRetry||0)<=0&&canRecover()){
     z.navRetry=.85+Math.abs(z.navLane||0)*.35;
     const route=detour(z,env,y,p);
     if(route?.length){z.navDetour=route;return route[0]}
   }
   if(best)return best;
   if(first)return first;
   // Same cell but player may be next to a prop; seek the real position.
   return env.reachable(node)?{x:p.x,z:p.z,y:py}:null;
 }
 function target(z,p,env,dt){
   z.navTime=(z.navTime||0)-dt;z.navRetry=Math.max(0,(z.navRetry||0)-dt);
   const old=z.navGoal;
   // Measure displacement over time, not just individual frames: a zombie
   // oscillating at a corner is stuck even if each tiny movement succeeds.
   if(!z.navAnchor)z.navAnchor={x:z.x,z:z.z,t:0};
   z.navAnchor.t+=dt;
   if(z.navAnchor.t>=.9){
     z.navBlocked=Math.hypot(z.x-z.navAnchor.x,z.z-z.navAnchor.z)<Math.max(.09,z.sp*.22);
     z.navAnchor={x:z.x,z:z.z,t:0};
     if(z.navBlocked){z.navDetour=null;z.navGoal=null;z.navHeading=undefined;}
   }
   if(z.navBlocked&&z.navRetry<=0&&env.cost&&canRecover()){
     z.navRetry=1.1+Math.abs(z.navLane||0)*.4;z.navBlocked=false;
     const route=detour(z,env,env.height(z),p);
     if(route?.length){z.navDetour=route;z.navTime=0;}
   }
   // A changing player tile must not cancel an in-progress escape. Revalidate
   // each segment, but abandon the route if the target has moved far away.
   if(z.navDetour?.length){
     if(!z.navRoutePlayer)z.navRoutePlayer={x:p.x,z:p.z,y:env.playerHeight(p)};
     if(Math.hypot(p.x-z.navRoutePlayer.x,p.z-z.navRoutePlayer.z)>4||
       Math.abs(env.playerHeight(p)-z.navRoutePlayer.y)>.6)z.navDetour=null;
   }
   if(!z.navDetour?.length)z.navRoutePlayer=null;
   if(z.navDetour?.length){
     const y=env.height(z);
     while(z.navDetour.length&&Math.hypot(z.navDetour[0].x-z.x,z.navDetour[0].z-z.z)<.13)z.navDetour.shift();
     if(z.navDetour.length){
       for(let i=z.navDetour.length-1;i>=1;i--)if(clear(env,z.x,z.z,y,z.navDetour[i].x,z.navDetour[i].z,z.navDetour[i].y)){z.navDetour.splice(0,i);break}
       const n=z.navDetour[0];
       if(clear(env,z.x,z.z,y,n.x,n.z,n.y)){z.navGoal=n;return n}
       z.navDetour=null;
     }
   }
   if(!z.navGoal||!old||z.navTime<=0||z.navField!==env.field()||
      Math.hypot(old.x-z.x,old.z-z.z)<.32){
     z.navGoal=choose(z,p,env);z.navField=env.field();
     z.navTime=.14+(Math.abs(z.navLane||0)*.05);
   }
   return z.navGoal;
 }
 function step(z,goal,env,dt,move){
   if(!goal||dt<=0)return false;
   const dx=goal.x-z.x,dz=goal.z-z.z,d=Math.hypot(dx,dz);
   if(d<.025){z.navSpeed=0;return false}
   const y=env.height(z),heading=Math.atan2(dz,dx),prev=Number.isFinite(z.navHeading)?z.navHeading:heading;
   const allowWindow=!!z.justClimbed&&env.inWindow(z.x,z.z),look=Math.min(Math.max(d,.2),.68);
   const clearAngle=(a,l)=>clear(env,z.x,z.z,y,z.x+Math.cos(a)*l,z.z+Math.sin(a)*l,undefined,R,allowWindow);
   if(!allowWindow)z.justClimbed=false;
   let desired=heading;
   if(!clearAngle(heading,look)){
     // Hold one avoidance side until a clear forward route returns.
     let best=-Infinity,found=false;
     const bias=z.navSide||(z.navLane<0?-1:1);
     for(const degrees of [25,50,80,110,150,180])for(const side of [bias,-bias]){
       const a=heading+side*degrees*Math.PI/180;
       if(!clearAngle(a,Math.min(look,.52)))continue;
       const score=Math.cos(wrap(a-heading))*1.5+Math.cos(wrap(a-prev))*.6+(side===bias?.14:0);
       if(score>best){best=score;desired=a;z.navSide=side;found=true}
     }
     if(!found){z.navGoal=null;z.navTime=0;z.navSpeed=0;return false}
   }else z.navSide=0;
   const smooth=turn(prev,desired,1-Math.exp(-dt*9)),
     speed=z.sp*Math.min(1,.70+.30*Math.max(0,Math.cos(wrap(desired-prev))));
   z.navSpeed=(z.navSpeed??speed)+(speed-(z.navSpeed??speed))*(1-Math.exp(-dt*10));
   const distance=Math.min(d,z.navSpeed*dt);
   // Prefer curved motion; never smooth through a corner or prop.
   let a=d<.35?desired:smooth;
   if(!clearAngle(a,distance))a=desired;
   if(!clearAngle(a,distance)){z.navGoal=null;z.navTime=0;z.navSpeed=0;return false}
   const px=z.x,pz=z.z;
   move(z,Math.cos(a)*distance,Math.sin(a)*distance,.2,true);
   const moved=Math.hypot(z.x-px,z.z-pz);
   if(moved>1e-5){z.navHeading=Math.atan2(z.z-pz,z.x-px);z.navStuck=0}
   else{z.navStuck=(z.navStuck||0)+dt;if(z.navStuck>.25){z.navGoal=null;z.navTime=0;z.navHeading=undefined}}
   return moved>1e-5;
 }
 return {clear,choose,target,step,wrap,detour,beginFrame,LIMIT};
})();
if(typeof module!=='undefined')module.exports=ZFNav;
