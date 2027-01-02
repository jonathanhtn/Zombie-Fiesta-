/* Shared visual combat feedback and boss attack timing. No physics or damage
   multipliers are changed here; the maps retain their own damage values. */
const ZFCombat=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const profiles={mascotte:{windup:.50,label:'COUP DE MAILLET'},directeur:{windup:.38,label:'ATTAQUE IMMINENTE'}};
 function bossProfile(z){return profiles[z.modelKind]||{windup:.44,label:'ATTAQUE IMMINENTE'}}
 // A boss commits to an attack, then resolves it only if the player is still
 // within reach. Ordinary enemy attacks retain their original timing.
 function attack(z,dt,inReach,hit){
   if(z.attackPending>0){
     z.attackPending=Math.max(0,z.attackPending-dt);
     if(z.attackPending===0){if(inReach){hit();return 'hit'}return 'miss'}
     return 'windup';
   }
   if(!inReach||z.a>0)return 'idle';
   z.a=1.1;
   if(z.boss){z.attackPending=bossProfile(z).windup;return 'windup'}
   hit();return 'hit';
 }
 function impact(z,source,head=false){
   const f=z.heading??0,dx=z.x-source.x,dz=z.z-source.z,length=Math.hypot(dx,dz)||1;
   z.hitPitch=clamp((dx*Math.sin(f)+dz*Math.cos(f))/length,-1,1);
   z.hitRoll=clamp(-(dx*Math.cos(f)-dz*Math.sin(f))/length,-1,1);
   z.hitPower=head?1.2:1;
   z.flinch=.18;
 }
 function recoil(z){
   const t=clamp((z.flinch||0)/.18,0,1),p=(z.hitPower||1)*t;
   return {pitch:(z.hitPitch??-1)*.33*p,roll:(z.hitRoll??.7)*.25*p};
 }
 function indicator(p,source){
   const dx=source.x-p.x,dz=source.z-p.z,si=Math.sin(p.yaw),co=Math.cos(p.yaw);
   return Math.atan2(dx*co-dz*si,-dx*si-dz*co)*180/Math.PI;
 }
 function startFall(z,y){
   const m=z.m,side=Math.abs(z.hitRoll||0)>.16?Math.sign(z.hitRoll):(z.variant===1?-1:1);
   const backwards=(z.hitPitch??-1)<=0?-1:1;
   return {m,y:Number.isFinite(m.position?.y)?m.position.y:y,t:0,side,backwards,boss:!!z.boss,kind:z.modelKind||'',startX:m.rotation.x||0,startZ:m.rotation.z||0,scale:m.scale.x};
 }
 function fallPose(f){
   const duration=f.boss?1.65:1.28,fall=f.boss?.53:.37,
     t=clamp(f.t/fall,0,1),ease=t*t*(3-2*t),
     sink=clamp((f.t-(duration-.32))/.32,0,1);
   // No shrinking doll effect: the corpse keeps its proportions as it slides
   // below the ground at the end of the short, bounded death animation.
   const tilt=f.kind==='clown'?.45:f.kind==='pizza'?.28:.20;
   return {x:f.startX*(1-ease)+f.backwards*Math.PI*.48*ease,z:f.startZ*(1-ease)+f.side*tilt*ease,
    y:f.y+(f.boss?.23:.12)*ease-sink*(f.boss?.8:.52),done:f.t>=duration};
 }
 function marker(head,dead,boss){return dead?{color:boss?'#ffbf3e':'#ff537c',time:.25}:head?{color:'#ffe06b',time:.18}:{color:'#fff',time:.12}}
 return {attack,impact,recoil,indicator,startFall,fallPose,marker,bossProfile};
})();
if(typeof module!=='undefined')module.exports=ZFCombat;
