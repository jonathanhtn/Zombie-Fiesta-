// Run with: node --test tests/regression.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('map and launcher scripts compile',()=>{for(const p of ['index.html','maps/funfair.html','maps/manor.html','maps/carnival.html']){const code=read(p).match(/<script>([\s\S]*)<\/script>/)[1];assert.doesNotThrow(()=>new Function(code),p)}});
function fairPhysics(){const ls=read('maps/funfair.html').split('\n');const grid=ls.slice(ls.findIndex(x=>x.startsWith('const X=')),ls.findIndex(x=>x.startsWith('const $='))).join('\n');const funcs=ls.slice(ls.findIndex(x=>x.startsWith('const tile=')),ls.findIndex(x=>x.startsWith('function spawn('))).join('\n');return new Function(grid+'\nconst DOORS={D:500,F:700,G:900,H:900,K:500,L:700};let P={},Z=[],open={},flow={},flowT=0,crouch=false;\n'+funcs+`
function tick(dx,dz){move(P,dx,dz,.22,false);P.vy-=9*.016;P.y+=P.vy*.016;settleRoofDrop();const gy=P.roof?ROOF_Y:floorFor(P.y,P.x,P.z);if(P.y<=gy){P.y=gy;P.vy=0;if(P.roofDrop)P.roofDrop=false}}
return {exit(x,z,dx,dz,jump){P={x,z,y:ROOF_Y,vy:jump?3:0,roof:true,roofDrop:false};for(let i=0;i<180;i++)tick(i<14?dx:0,i<14?dz:0);return !P.roof&&!P.roofDrop&&groundFits(P.x,P.z)&&P.y<1},stairs(){P={x:30.3,z:13.5,y:0,roof:false,roofDrop:false,vy:0};function walk(dx,dz,n){for(let i=0;i<n;i++){move(P,dx,dz,.22,false);P.y=floorFor(P.y,P.x,P.z)}}walk(.04,0,85);const under=P.x>33.4&&P.y<.2;walk(0,.04,100);walk(-.04,0,52);walk(0,-.04,178);const landing=P.z<11&&P.y>1.7;walk(.04,0,168);const top=P.x>38.4&&P.y>3.9;P={x:32.5,z:11.5,y:1.8,roof:false};path();return under&&landing&&top&&flow['30,13']!==undefined}}
`)()}
test('roof exits land on clear ground',()=>{const p=fairPhysics();for(const [x,z,dx,dz] of [[.12,12,-.07,0],[39.88,14,.07,0],[14,9.12,0,-.07],[15,18.88,0,.07],[9,9.12,0,-.07],[20,18.88,0,.07],[.12,9.12,-.05,-.05]])for(const jump of [true,false])assert.ok(p.exit(x,z,dx,dz,jump),JSON.stringify({x,z,jump}))});
test('ground passage, two stair flights and layered navigation remain accessible',()=>assert.ok(fairPhysics().stairs()));
