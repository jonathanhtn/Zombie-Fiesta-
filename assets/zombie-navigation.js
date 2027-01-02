/* Continuous steering over the existing flow fields. Grid cells remain a
   topology fallback only; they are not compulsory movement waypoints. */
const ZFNav=(()=>{
 const R=.22, STEP=.20, LIMIT=6;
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
 // Bounded local search when the topology points through a solid prop.
 // It considers actual clearance rather than changing the global field.
 function detour(z,env,y){
   const start=env.node(z.x,z.z,y),base=env.cost(start);
   if(!Number.isFinite(base))return null;
   const todo=[],seen=new Map(),xi=Math.floor(z.x),zi=Math.floor(z.z);
   const add=(n,cost,route)=>{const k=n.key.join(',');if(cost>=(seen.get(k)??Infinity))return;seen.set(k,cost);todo.push({n,cost,route})};
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
     const n=env.node(xi+a+.5,zi+b+.5,y),d=Math.hypot(n.x-z.x,n.z-z.z);
     if(d>.08&&Number.isFinite(env.cost(n))&&clear(env,z.x,z.z,y,n.x,n.z,n.y))add(n,d,[n]);
   }
   let best=null,score=Infinity;
   for(let count=0;todo.length&&count<65;count++){
     todo.sort((a,b)=>a.cost-b.cost);const t=todo.shift(),n=t.n,c=env.cost(n);
     if(t.cost>seen.get(n.key.join(',')))continue;
     if(c<base-.5&&c+.55*t.cost<score){score=c+.55*t.cost;best=t.route}
     if(t.cost>6)continue;
     for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
       if(!a&&!b)continue;const q=env.node(n.x+a,n.z+b,n.y);
       if(Math.abs(Math.floor(q.x)-xi)>4||Math.abs(Math.floor(q.z)-zi)>4||!Number.isFinite(env.cost(q)))continue;
       if(clear(env,n.x,n.z,n.y,q.x,q.z,q.y))add(q,t.cost+Math.hypot(a,b),[...t.route,q]);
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
   if(env.cost&&first&&(z.navRetry||0)<=0){
     z.navRetry=.5;
     const route=detour(z,env,y);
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
   if(z.navField!==env.field())z.navDetour=null;
   if(z.navDetour?.length){
     const y=env.height(z);
     while(z.navDetour.length&&Math.hypot(z.navDetour[0].x-z.x,z.navDetour[0].z-z.z)<.25)z.navDetour.shift();
     if(z.navDetour.length){
       for(let i=z.navDetour.length-1;i>=1;i--)if(clear(env,z.x,z.z,y,z.navDetour[i].x,z.navDetour[i].z,z.navDetour[i].y)){z.navDetour.splice(0,i);break}
       const n=z.navDetour[0];
       if(clear(env,z.x,z.z,y,n.x,n.z,n.y)){z.navGoal=n;return n}
       z.navDetour=null;
     }
   }
   if(!old||z.navTime<=0||z.navField!==env.field()||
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
   let a=smooth;
   if(!clearAngle(a,distance))a=desired;
   if(!clearAngle(a,distance)){z.navGoal=null;z.navTime=0;z.navSpeed=0;return false}
   const px=z.x,pz=z.z;
   move(z,Math.cos(a)*distance,Math.sin(a)*distance,.2,true);
   const moved=Math.hypot(z.x-px,z.z-pz);
   if(moved>1e-5){z.navHeading=Math.atan2(z.z-pz,z.x-px);z.navStuck=0}
   else{z.navStuck=(z.navStuck||0)+dt;if(z.navStuck>.25){z.navGoal=null;z.navTime=0;z.navHeading=undefined}}
   return moved>1e-5;
 }
 return {clear,choose,target,step,wrap,detour,LIMIT};
})();
if(typeof module!=='undefined')module.exports=ZFNav;
