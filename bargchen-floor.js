import * as T from './bargchen-three-0.169.0.min.js';
import {createSilvana} from './silvana-character-3d.js?v=studio-1';

export function initWalk(canvas,{pick,location,availability,hover=()=>{},motion,concierge=()=>{},facadeImages={}}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.97;
 const scene=new T.Scene();scene.background=new T.Color('#cbbfb1');scene.fog=new T.Fog('#cbbfb1',34,54);
 const camera=new T.PerspectiveCamera(63,1,.055,76);camera.rotation.order='YXZ';
 const room=new T.Group(), inventory=new T.Group();scene.add(room,inventory);
 const PI=Math.PI,TAU=2*PI,R=12.38, N=18,STEP=TAU/N, tiers=[.28,1.06,1.84,2.62];
 const rad=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
 const pigment=(color,roughness=.66,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const glow=color=>new T.MeshBasicMaterial({color});
 const oak=pigment('#9e744f',.57),oakShade=pigment('#60442f',.64), maple=pigment('#c8a47f',.55),
  cream=pigment('#e6ded1'), sand=pigment('#b8a58d'), jade=pigment('#3d554b',.62), deep=pigment('#2c3b33',.66),
  mint=pigment('#536c5c'), brass=pigment('#bb9a6e',.38,.54), copper=pigment('#937459',.58,.36),
  pebble=pigment('#464744'), jadeInlay=pigment('#6a665b',.86), led=glow('#fff6de'), ledGold=glow('#fae3b4');
 const boxGeo=new T.BoxGeometry(1,1,1), diskGeo=new T.CylinderGeometry(1,1,1,32),
  sphereGeo=new T.SphereGeometry(1,17,12);
 const prismCache=new Map(),productsById=new Map(),priceMaps=[];
 const make=(g,geo,m,x,y,z,sx=1,sy=1,sz=1)=>{
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;
 };
 const box=(g,m,x,y,z,w,h,d)=>make(g,boxGeo,m,x,y,z,w,h,d);
 const disk=(g,m,x,y,z,r,h)=>make(g,diskGeo,m,x,y,z,r,h,r);
 const ball=(g,m,x,y,z,w,h,d)=>make(g,sphereGeo,m,x,y,z,w,h,d);
 function rounded(g,m,x,y,z,w,h,d,r=.04){
  const k=[w,h,d,r].join('/');
  if(!prismCache.has(k)){
   const a=w/2,b=h/2,sh=new T.Shape();
   sh.moveTo(-a+r,-b);sh.lineTo(a-r,-b);sh.quadraticCurveTo(a,-b,a,-b+r);sh.lineTo(a,b-r);
   sh.quadraticCurveTo(a,b,a-r,b);sh.lineTo(-a+r,b);sh.quadraticCurveTo(-a,b,-a,b-r);
   sh.lineTo(-a,-b+r);sh.quadraticCurveTo(-a,-b,-a+r,-b);
   const v=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:4});v.translate(0,0,-d/2);prismCache.set(k,v);
  }return make(g,prismCache.get(k),m,x,y,z);
 }
 const torusCache=new Map();
 function tor(g,m,x,y,z,r,t,arc=TAU,segments=32){
  const k=[r,t,arc,segments].join('/');if(!torusCache.has(k))torusCache.set(k,new T.TorusGeometry(r,t,8,segments,arc));
  return make(g,torusCache.get(k),m,x,y,z);
 }
 function band(g,m,r,wide,y){
  const band=new T.Mesh(new T.RingGeometry(r-wide/2,r+wide/2,176),m);
  band.rotation.x=-PI/2;band.position.y=y;g.add(band);return band;
 }
 function crown(g,m,r,t,y){const o=tor(g,m,0,y,0,r,t,TAU,144);o.rotation.x=PI/2;return o;}
 function sign(g,title,sub,w,h,x,y,z,bg='#193f35',fg='#fff0ce'){
  const c=document.createElement('canvas');c.width=640;c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,640,192);
  ctx.strokeStyle='#c2a370';ctx.lineWidth=4;ctx.strokeRect(7,7,626,178);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction='rtl';
  ctx.fillStyle=fg;ctx.font='800 61px Bargchen Estedad, Tahoma, Arial, sans-serif';ctx.fillText(title,320,sub?72:96,594);
  if(sub){ctx.direction='ltr';ctx.font='31px Tahoma,Arial,sans-serif';ctx.fillText(sub,320,139,590);}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  tx.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const o=make(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}),x,y,z);
  return tx;
 }
 function batch(root,exclude=new Set()){
  root.updateMatrixWorld(true);const batches=new Map();
  root.traverse(o=>{if(!o.isMesh||(o.material.map&&o.material!==aoMaterial&&o.material.map!==mdfFinish)||exclude.has(o)||o.isInstancedMesh)return;
   const k=o.geometry.uuid+o.material.uuid;
   if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o);
  });
  for(const list of batches.values()){if(list.length<4)continue;
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((o,j)=>m.setMatrixAt(j,o.matrixWorld));m.instanceMatrix.needsUpdate=true;
   list.forEach(o=>o.removeFromParent());root.add(m);
  }
 }

 // Procedural finish textures: sRGB surface colour plus a separately sampled relief channel.
 function texture(width,height,draw,srgb=true){
  const c=document.createElement('canvas');c.width=width;c.height=height;draw(c.getContext('2d'),width,height);
  const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
 }
 let ts=64217;const nr=()=>{ts=(Math.imul(ts,1664525)+1013904223)|0;return(ts>>>0)/4294967296;};
 const woodFinish=texture(512,256,(g,w,h)=>{
  g.fillStyle='#d5b999';g.fillRect(0,0,w,h);
  for(let i=0;i<1150;i++){
   const height=nr()*h,heat=nr(),shift=nr()*4.1+1.5,st=nr()*6.28;
   g.strokeStyle=heat>.61?'#fff0d6'+['21','30','3a'][i%3]:'#775137'+['14','1f','2b'][i%3];
   g.lineWidth=.25+nr()*.58;g.beginPath();
   for(let x=0;x<=w;x+=9){const yy=height+Math.sin(x*.021+st)*shift+Math.sin(x*.007+st)*1.3;x?g.lineTo(x,yy):g.moveTo(x,yy);}
   g.stroke();
  }
  for(const [x,y,rx] of [[115,89,29],[395,192,42],[270,33,24]])for(let q=1;q<=4;q++){
   g.strokeStyle='#81563735';g.lineWidth=.75;g.beginPath();g.ellipse(x,y,rx+q*7,1.3+q*1.1,-.027,0,Math.PI*2);g.stroke();
  }
 });
 const fabricFinish=texture(128,128,(g,w,h)=>{
  g.fillStyle='#dfddd4';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
   g.fillStyle=(x+y)%4?'#5c5b523e':'#fffbef7c';g.fillRect(x,y,1,1.4);
  }
 });
 const plaster=texture(512,256,(g,w,h)=>{
  g.fillStyle='#f0e9dd';g.fillRect(0,0,w,h);
  for(let i=0;i<2600;i++){g.fillStyle=i%2?'#a7967940':'#fff9e885';const r=nr()*1.7+.3;g.fillRect(nr()*w,nr()*h,r,r);}
  for(let i=0;i<55;i++){const x=nr()*w,y=nr()*h,r=10+nr()*42;const p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,'#a9956c18');p.addColorStop(1,'#a9956c00');g.fillStyle=p;g.fillRect(x-r,y-r,r*2,r*2);}
 });
 for(const m of [oak,oakShade,maple]){m.map=woodFinish;m.bumpMap=woodFinish;m.bumpScale=.014;}
 // The same matte champagne-oak MDF finish is used across every display bay.
 const mdfFinish=texture(512,256,(g,w,h)=>{
  g.fillStyle='#d9bb96';g.fillRect(0,0,w,h);
  for(let i=0;i<620;i++){
   const y=nr()*h,n=nr()*8,shift=nr()*3;g.strokeStyle=i%4?'#6e4a300a':'#fff4d63a';
   g.lineWidth=.25+nr()*.60;g.beginPath();for(let x=0;x<=w;x+=16){const v=y+Math.sin(x*.012+n)*shift;x?g.lineTo(x,v):g.moveTo(x,v)}g.stroke();
  }
  for(let i=0;i<3200;i++){g.fillStyle=i%2?'#875e3609':'#fff5dc1b';g.fillRect(nr()*w,nr()*h,.9,.55);}
 });
 const mdf=pigment('#ead8bf',.79),mdfInset=pigment('#d4be9e',.86),mdfEdge=pigment('#cfae88',.68),
  mdfLine=pigment('#7b6048',.8),metalPin=pigment('#8f7a5e',.50,.44);
 for(const m of [mdf,mdfInset,mdfEdge]){m.map=mdfFinish;m.bumpMap=mdfFinish;m.bumpScale=.003;}
 // Cache mapped static panels together with their material; retain independent sign and light washes.
 cream.map=plaster;cream.bumpMap=plaster;cream.bumpScale=.007;
 jade.map=fabricFinish;jade.bumpMap=fabricFinish;jade.bumpScale=.007;
 const aoTex=texture(96,96,(g,w,h)=>{
  const grad=g.createRadialGradient(48,48,3,48,48,47);
  grad.addColorStop(0,'rgba(39,29,25,.75)');grad.addColorStop(.38,'rgba(39,29,25,.37)');grad.addColorStop(.68,'rgba(39,29,25,.14)');grad.addColorStop(1,'rgba(39,29,25,0)');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
 });
 const aoGeo=new T.PlaneGeometry(1,1),aoMaterial=new T.MeshBasicMaterial({map:aoTex,transparent:true,opacity:.64,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 function contact(g,x,y,z,w,d){return make(g,aoGeo,aoMaterial,x,y,z,w,d,1).rotateX(-PI/2);}
 // Soft studio-style reflection map: better glazed ceramic and brushed metal, with no external asset.
 const reflection=texture(384,192,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);
  for(const [stop,color] of [[0,'#b7becc'],[.27,'#f1e4d7'],[.50,'#c7c3b6'],[.69,'#6a6255'],[1,'#585048']])gr.addColorStop(stop,color);
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  const spots=[[36,65,41],[144,53,31],[251,77,32],[349,58,27]];
  for(const [x,y,r] of spots){const hi=g.createRadialGradient(x,y,2,x,y,r);hi.addColorStop(0,'#fffdf7');hi.addColorStop(1,'#fffdf700');g.fillStyle=hi;g.fillRect(x-r,y-r,r*2,r*2);}
 });
 reflection.mapping=T.EquirectangularReflectionMapping;
 const pm=new T.PMREMGenerator(renderer);const env=pm.fromEquirectangular(reflection);scene.environment=env.texture;scene.environmentIntensity=.58;pm.dispose();reflection.dispose();

 // The entire floor plan, including the roof ribs, follows the same circular grid.
 const floorCanvas=document.createElement('canvas');floorCanvas.width=floorCanvas.height=768;
 const ctx=floorCanvas.getContext('2d');ctx.fillStyle='#c9beab';ctx.fillRect(0,0,768,768);
 // Four low-contrast porcelain tones, with fine grout rather than a glossy blank floor.
 for(let v=0;v<4;v++)for(let u=0;u<4;u++){
  ctx.fillStyle=['#d9cebb','#d8ccba','#d6cbb9','#dacfbe'][(Math.imul(v+1,19)+u*13+u*v)%4];
  ctx.fillRect(u*192+1.3,v*192+1.3,189.5,189.5);
 }
 let seed=81253;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 for(let i=0;i<8000;i++){const a=rand()*768,b=rand()*768,r=.45+rand()*2.2;
  ctx.fillStyle=['#a26e503a','#fbf3dd95','#53624b36','#74583a2e'][i%4];
  ctx.beginPath();ctx.ellipse(a,b,r,r*.49,rand()*TAU,0,TAU);ctx.fill();}
 const floortx=new T.CanvasTexture(floorCanvas);floortx.colorSpace=T.SRGBColorSpace;
 floortx.wrapS=floortx.wrapT=T.RepeatWrapping;floortx.repeat.set(9,9);
 const terrazzo=pigment('#ede3d2',.73);terrazzo.map=floortx;terrazzo.bumpMap=floortx;terrazzo.bumpScale=.006;
 make(room,new T.CircleGeometry(14.20,176),terrazzo,0,-.013,0).rotation.x=-PI/2;
 band(room,pigment('#9a9384',.83),8.58,.44,.005);
 band(room,copper,8.36,.010,.011);band(room,copper,8.80,.010,.011);
 band(room,copper,12.13,.032,.011);
 band(room,brass,2.23,.035,.01);band(room,brass,3.54,.035,.01);
 for(let i=0;i<72;i++){
  const a=i/72*TAU,[x,z]=rad(a,10.96);
  if(i%6===0){const marker=box(room,copper,x,.013,z,.080,.003,.042);marker.rotation.y=-a;}
 }
 const innerwall=new T.MeshStandardMaterial({color:'#ddd5c5',map:plaster,bumpMap:plaster,bumpScale:.02,roughness:.91,side:T.BackSide});
 const ceiling=new T.MeshStandardMaterial({color:'#dbd0c0',map:plaster,roughness:.9,side:T.DoubleSide});
 make(room,new T.CylinderGeometry(14.05,14.05,6.85,112,1,true),innerwall,0,3.37,0);
 make(room,new T.CircleGeometry(14.02,112),ceiling,0,6.77,0).rotation.x=PI/2;
 // High clerestory, suspended light rails and a sculpted central ceiling medallion.
 for(const [r,y,m,t] of [[13.62,6.51,mdfEdge,.066],[13.31,6.44,led,.026],[10.61,6.50,cream,.079],[10.44,6.45,led,.024],[5.60,6.57,mdfEdge,.077],[5.48,6.48,led,.023],[2.98,6.63,cream,.153],[2.93,6.52,led,.022],[8.46,5.94,deep,.043],[8.46,5.885,led,.017]]){
  crown(room,m,r,t,y);
 }
 const grille=pigment('#aaa08f',.82);
 for(let i=0;i<36;i++){
  const a=i*TAU/36,[x,z]=rad(a,11.72);
  const o=box(room,mdf,x,6.62,z,.112,.103,3.83);o.rotation.y=-a;
  if(i%2===0){
   const [sx,sz]=rad(a,8.46);disk(room,grille,sx,6.27,sz,.017,.74);disk(room,deep,sx,6.64,sz,.072,.036);
   disk(room,deep,sx,5.81,sz,.107,.144);disk(room,led,sx,5.732,sz,.081,.017);
  }
  if(i%6===0){
   const vent=new T.Group();vent.position.set(x,6.56,z);vent.rotation.y=-a;room.add(vent);
   box(vent,cream,0,0,0,.58,.035,.25);
   for(let q=-4;q<=4;q++)box(vent,grille,q*.053,-.021,0,.017,.007,.18);
  }
 }
 // Low central display, so both the arc and the floor stay open for navigation.
 
 
 
 // A timber product table with an open base keeps the middle of the store legible.
 const table=new T.Group();room.add(table);
 const stoneFoot=pigment('#646b5b',.58);stoneFoot.map=plaster;
 for(const xx of [-1.12,1.12]){
  rounded(table,oakShade,xx,.34,0,.105,.68,.85,.042);
  rounded(table,stoneFoot,xx,.032,0,.20,.064,.91,.025);
 }
 rounded(table,oakShade,0,.649,0,3.23,.084,1.25,.224);
 rounded(table,maple,0,.733,0,3.31,.084,1.28,.222);
 rounded(table,cream,0,.786,0,3.04,.018,1.10,.160);
 contact(table,0,.021,0,3.94,1.78);
 const centerSign=new T.Group();centerSign.position.set(0,.955,-.51);centerSign.rotation.y=0;room.add(centerSign);
 rounded(centerSign,deep,0,0,0,.76,.205,.048,.037);
 sign(centerSign,'میز تجربه','',.69,.170,0,0,.028);
 const guides=[
  ['دیجیتال','STUDIO AUDIO',['headphones','speaker']],
  ['خانه و دکور','HOME STUDIO',['lamp','clock','mug']],
  ['مد و اکسسوری','ACCESSORIES',['bag','glasses','bangle']],
  ['منتخب بارچین','BARGCHEN EDIT',['headphones','lamp','bag','mug']],
  ['دکور و روشنایی','LIGHT & FORM',['lamp','clock']],
  ['سبک زندگی','EVERYDAY EDIT',['mug','bangle','glasses']],
  ['تکنولوژی','WIRELESS',['speaker','headphones']]
 ];

 const skyTex=texture(512,96,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#93a9b5');sky.addColorStop(.68,'#c6cbd0');sky.addColorStop(1,'#e1d7c8');g.fillStyle=sky;g.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){const x=nr()*w,y=27+nr()*51,r=12+nr()*28;const h=g.createRadialGradient(x,y,2,x,y,r);h.addColorStop(0,'#e6e3db55');h.addColorStop(1,'#e6e3db00');g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2);}
  for(let i=0;i<33;i++){const x=i*16+nr()*11,roof=64+nr()*25;g.fillStyle=i%3?'#747f7c80':'#7b8072a0';g.fillRect(x,roof,12,100-roof);}
 });
 const highGlass=new T.MeshBasicMaterial({map:skyTex,color:'#f9eee2'});
 const trackCase=pigment('#4b5148',.59),trackRim=pigment('#9a815d',.41,.4);
 const trackBody=new T.CylinderGeometry(.063,.086,.18,12);
 const trackLens=new T.CylinderGeometry(.073,.073,.018,12);
 const trackAim=new T.Vector3(0,1.8,.72),trackUp=new T.Vector3(0,1,0);
 const backwash=texture(128,256,(g,w,h)=>{
  const gradient=g.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'rgba(37,34,27,.56)');gradient.addColorStop(.27,'rgba(37,34,27,.11)');gradient.addColorStop(.65,'rgba(133,116,79,.02)');gradient.addColorStop(1,'rgba(37,34,27,.37)');
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
 });
 const washMat=new T.MeshBasicMaterial({map:backwash,transparent:true,opacity:.83,depthWrite:false});
 const glassGeo=new T.PlaneGeometry(3.82,1.21),washGeo=new T.PlaneGeometry(4.0,.76);
 const felt=pigment('#c3b9a5',.94);felt.bumpMap=fabricFinish;felt.bumpScale=.006;
 const paper=pigment('#e5dfd1',.88),clipMetal=pigment('#79736a',.54,.21);
 const bays=[]; const bayRing=new T.TorusGeometry(1,.018,10,40,Math.PI);
 for(let i=0;i<N;i++){
  const a=i*STEP,[x,z]=rad(a,R);const g=new T.Group();g.position.set(x,0,z);g.rotation.y=-a;room.add(g);bays.push(g);
  const [title,subtitle]=guides[i%guides.length];
  const windowFrame=new T.Group();windowFrame.position.set(0,5.32,-1.22);g.add(windowFrame);
  rounded(windowFrame,mdfEdge,0,0,0,4.02,1.36,.135,.049);
  make(windowFrame,glassGeo,highGlass,0,0,.074);
  for(const xx of [-1.04,0,1.04])box(windowFrame,mdfEdge,xx,0,.081,.044,1.24,.032);
  box(windowFrame,mdf,0,-.622,.095,3.88,.048,.29)
  box(windowFrame,mdfEdge,0,.218,.088,3.87,.043,.041);;
  // Adjustable spot heads and recessed cable track above each window bay.
  box(g,trackCase,0,4.724,.36,3.15,.048,.077);
  for(const xx of [-1.12,1.12]){
   const head=new T.Group();head.position.set(xx,4.563,.35);g.add(head);
   const v=trackAim.clone().multiplyScalar(-1);v.x=-xx*.23;v.y=-1;v.z=-.42;v.normalize();
   head.quaternion.setFromUnitVectors(trackUp,v);
   make(head,trackBody,trackCase,0,0,0);make(head,trackLens,trackRim,0,.097,0);
   make(head,trackLens,led,0,.106,0,.76,1,.76);
   disk(g,trackRim,xx,4.68,.35,.035,.068);
  }
  contact(g,0,.017,.32,4.75,2.1);
  box(g,mdfInset,0,1.77,-.67,4.22,3.56,.16);
  box(g,mdf,0,1.79,-.56,4.04,3.41,.095);
  // Fabric liner inside the bays, timber frame and contact joints remain satin-matte.
  box(g,felt,0,1.84,-.506,3.97,2.88,.014);
  for(let j=0;j<7;j++)box(g,mdfInset,-1.71+j*.57,1.62,-.507,.013,3.16,.009);
  for(const xx of [-2.08,2.08]){
   box(g,mdf,xx,1.82,0,.15,3.65,1.19);box(g,mdfEdge,xx,1.82,.600,.154,3.64,.026);
   box(g,mdfInset,xx*.95,1.69,.55,.009,2.82,.014);
   for(let j=0;j<20;j++)box(g,mdfLine,xx*.963,.44+j*.129,-.30,.009,.011,.012);
  }
  for(const y of tiers){
   box(g,mdf,0,y,0,4.05,.072,1.12);rounded(g,mdfEdge,0,y,.561,4.08,.070,.077,.022);
   box(g,mdfLine,0,y-.043,.365,3.73,.014,.042);
   box(g,led,0,y-.052,.363,3.58,.007,.021);make(g,washGeo,washMat,0,y+.42,-.467);
   for(const xb of [-1.25,0,1.25]){const gg=rounded(g,mdfInset,xb,y+.005,.616,.65,.089,.045,.02);gg.rotation.x=-.14;}
  }
  for(const x of [-1.38,0,1.38]){
   rounded(g,mdf, x,.146,.490,1.32,.19,.28,.018);
   rounded(g,mdfEdge,x,.166,.639,.202,.019,.019,.007);
   for(const q of [-1,1])box(g,metalPin,x+q*.079,.166,.652,.013,.012,.010);
  }
  box(g,mdfInset,0,.044,.365,4.08,.078,.39);
  rounded(g,mdf,0,3.47,.22,4.11,.36,.70,.09);
  rounded(g,mdfEdge,0,3.47,.57,4.075,.302,.044,.072);
  box(g,ledGold,0,3.264,.54,3.82,.013,.017);
  sign(g,title,subtitle,1.73,.239,0,3.48,.600,'#435747','#f7ecd9');
  const bayNo=String(i+1).padStart(2,'0').replace(/[0-9]/g,k=>'۰۱۲۳۴۵۶۷۸۹'[k]);
  sign(g,bayNo,'',.253,.19,-1.69,3.49,.582,'#384b3f','#fff2de');
  {
   const a=make(g,bayRing,mdf,0,3.64,-.69,1.98,.87,1.64);a.rotation.z=0;
   const band=make(g,bayRing,brass,0,3.64,-.709,1.93,.816,1.11);
   box(g,cream,1.982,3.03,-.69,.041,1.23,.074);box(g,cream,-1.982,3.03,-.69,.041,1.23,.074);
   box(g,cream,0,4.11,-.66,.19,.075,.075);
  }
  const [ax,az]=rad(a+STEP/2,13.21),arch=new T.Group();arch.position.set(ax,0,az);arch.rotation.y=-(a+STEP/2);room.add(arch);
  box(arch,mdfInset,0,3.24,0,.25,6.48,.46);box(arch,brass,0,2.32,.236,.05,3.42,.033);
  box(arch,mdfEdge,0,2.26,.265,.022,2.43,.017);
 }
 // Plant leaves, information kiosk and boutique fixtures.
 const leaves=[pigment('#526f3c'),pigment('#3e7145'),pigment('#74935a')];
 const plantGeo=new T.CylinderGeometry(.31,.22,.50,18),soilGeo=new T.CylinderGeometry(.278,.278,.023,18);
 for(const a of [.23,.23+PI/2,.23+PI,.23+3*PI/2]){
  const [x,z]=rad(a,11.13);make(room,plantGeo,cream,x,.26,z);make(room,soilGeo,pebble,x,.515,z);
  for(let i=0;i<16;i++){const b=i*2.39,r=.13+(i%6)*.031;
   const o=ball(room,leaves[i%3],x+Math.cos(b)*r,.63+i*.041,z+Math.sin(b)*r,.076,.24,.036);o.rotation.set(.57*Math.sin(b),b,.61*Math.cos(b));}
 }
 const counter=new T.Group();const deskAngle=-2.72;const [cx,cz]=rad(deskAngle,10.20);counter.position.set(cx,0,cz);counter.rotation.y=2.72;room.add(counter);
 rounded(counter,jade,0,.53,0,1.67,1.02,.52,.085);rounded(counter,cream,0,1.04,0,1.76,.10,.64,.04);
 for(let j=0;j<17;j++)box(counter,maple,-.74+j*.093,.48,.276,.022,.82,.022);
 sign(counter,'میز سیلوانا','SILVANA  /  CONCIERGE',1.37,.26,0,.71,.304);
 box(counter,pebble,.52,1.13,.065,.37,.11,.21);
 rounded(counter,deep,.53,1.28,-.056,.29,.20,.032,.019);
 rounded(counter,led,.53,1.28,-.035,.25,.153,.008,.015);
 box(counter,brass,0,.10,.291,1.46,.015,.017);
 const conciergeTarget=make(counter,new T.BoxGeometry(1.82,1.68,.78),new T.MeshBasicMaterial({visible:false}),0,.99,-.036);
 const actor=createSilvana();const host=actor.root;
 host.position.set(-.265,.004,-.465);host.rotation.y=.095;counter.add(host);
 contact(counter,-.265,.016,-.47,.65,.42);
 const deskBadge=new T.Group();deskBadge.position.set(-.265,1.880,-.49);counter.add(deskBadge);
 rounded(deskBadge,deep,0,0,0,.45,.16,.03,.021);sign(deskBadge,'سیلوانا','',.40,.135,0,0,.017,'#193d30','#fff0c8');
 // Small islands, each with a bench and a backlit wayfinding marker, break up the wider floor.
 for(const a of [.51,2.25,4.61]){
  const island=new T.Group(),[ix,iz]=rad(a,5.25);island.position.set(ix,0,iz);island.rotation.y=-a;room.add(island);
  contact(island,0,.012,0,2.30,1.16);
  rounded(island,oakShade,0,.20,0,1.95,.36,.53,.074);
  rounded(island,jade,0,.42,0,2.07,.15,.65,.075);
  for(const x of [-.66,.66])box(island,brass,x,.121,.254,.052,.23,.033);
  for(let k=0;k<8;k++)box(island,maple,0,.26-k*.023,.278,1.74,.008,.016);
  const marker=new T.Group();marker.position.set(1.37,0,-.43);island.add(marker);
  rounded(marker,deep,0,.59,0,.32,1.18,.15,.04);
  sign(marker,'مسیر سالن','AISLE',.28,.28,0,.79,.092);
  box(marker,ledGold,0,.265,.085,.18,.014,.026);
 }
 
 const movingMeshes=new Set([conciergeTarget]);
 host.traverse(o=>movingMeshes.add(o));
 batch(room,movingMeshes);
  const hemi=new T.HemisphereLight('#ecf0f3','#b2a292',1.28);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff4e5',1.62);sun.position.set(-4.2,4.25,4.6);scene.add(sun);
 const fill=new T.DirectionalLight('#d5e5f1',.58);fill.position.set(4,4,-5.7);scene.add(fill);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.intensity=.60;
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:14,bottom:-14,near:.15,far:32});
 sun.shadow.bias=-.00026;sun.shadow.normalBias=.033;
 room.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.material.isMeshStandardMaterial)o.receiveShadow=true;});
 const lamps=new T.Group();scene.add(lamps);
 for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const [x,z]=rad(a,8);
  const light=new T.PointLight('#ffe8ca',45,13,2);light.position.set(x,4.55,z);lamps.add(light);}
 
 // Catalog silhouettes, dimensions and materials follow the existing eight product types.
 // These are interactive 3D representations, not photography or an assertion of exact manufacturing specs.
 const ink=pigment('#29372e',.53), green=pigment('#477863',.54), sewn=pigment('#946344',.81), tan=pigment('#b7835a',.77),
  black=pigment('#182722',.68), walnut=pigment('#6c4938',.72), porcelain=pigment('#c9a48f',.28),
  coffee=pigment('#4a3429'), lightface=pigment('#fff2d8',.55), blue=pigment('#466575',.61),
  lens=new T.MeshStandardMaterial({color:'#524339',roughness:.23,metalness:.18,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide}),
  brassPolished=pigment('#d8aa60',.26,.58);
 const knob=(g,m,x,y,z,r,h)=>{const o=disk(g,m,x,y,z,r,h);o.rotation.x=PI/2;return o;};
 const textiles=texture(128,128,(g,w,h)=>{
  g.fillStyle='#eee8db';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){
   g.fillStyle=i%2?'#69543c2b':'#fcf3dc6b';g.fillRect(nr()*w,nr()*h,.7+nr()*2,.4+nr());
  }
 });
 for(const m of [ink,black,blue,sewn,tan]){m.bumpMap=textiles;m.bumpScale=.008;}
 walnut.map=woodFinish;walnut.bumpMap=woodFinish;walnut.bumpScale=.008;
 porcelain.roughness=.33;porcelain.envMapIntensity=.8;brassPolished.roughness=.37;brassPolished.envMapIntensity=.87;
 const proto=new Map();
 function model(type){
  if(proto.has(type))return proto.get(type).clone(true);
  const g=new T.Group();let o;
  switch(type){
   case 'headphones':
    tor(g,green,0,.262,0,.190,.032,PI);
    tor(g,ink,0,.258,.007,.176,.020,PI);
    for(const sign of [-1,1]){
     box(g,brassPolished,sign*.166,.229,0,.026,.11,.050);
     o=ball(g,green,sign*.161,.135,.014,.080,.110,.057);o.rotation.z=sign*.15;
     o=ball(g,black,sign*.126,.135,.041,.063,.095,.047);o.rotation.z=sign*.12;
     box(g,brassPolished,sign*.180,.140,.061,.041,.020,.012);
    }break;
   case 'bag':
    rounded(g,walnut,0,.166,0,.53,.31,.217,.067);rounded(g,tan,0,.192,.019,.49,.30,.214,.062);
    rounded(g,sewn,0,.249,.129,.472,.141,.032,.034);
    for(const sign of [-1,1]){
     tor(g,sewn,0,.312,sign*.074,.118,.020,PI);
     for(const i of [-1,1])box(g,brassPolished,i*.121,.309,sign*.078,.033,.050,.024);
    }
    rounded(g,brassPolished,0,.203,.152,.073,.060,.022,.012);box(g,ink,0,.197,.166,.024,.008,.008);
    for(let i=0;i<14;i++)box(g,oakLight(),-.205+i*.031,.144,.139,.014,.006,.003);
    break;
   case 'lamp':
    disk(g,brassPolished,0,.029,0,.133,.05);disk(g,walnut,0,.056,0,.118,.022);disk(g,brassPolished,0,.161,0,.022,.22);
    make(g,new T.CylinderGeometry(.078,.158,.150,30,1,true),new T.MeshStandardMaterial({color:'#f9e4b7',side:T.DoubleSide,roughness:.77}),0,.342,0);
    disk(g,ledGold,0,.269,0,.137,.015);crown(g,brassPolished,.15,.008,.267);
    crown(g,brassPolished,.077,.007,.419);ball(g,brassPolished,0,.421,0,.021,.031,.021);
    break;
   case 'mug':
    make(g,new T.CylinderGeometry(.124,.107,.223,28,1,true),new T.MeshStandardMaterial({color:'#c9a48f',roughness:.3,side:T.DoubleSide}),0,.146,0);
    disk(g,porcelain,0,.038,0,.109,.029);disk(g,porcelain,0,.054,0,.108,.012);
    crown(g,lightface,.122,.009,.256);tor(g,porcelain,.129,.137,0,.085,.023,TAU,26);
    for(let j=0;j<22;j++){const a=j/22*TAU,[x,z]=rad(a,.114);make(g,sphereGeo,porcelain,x,.127,z,.006,.070,.006);}
    break;
   case 'clock':
    knob(g,walnut,0,.229,0,.209,.112);knob(g,brassPolished,0,.229,.064,.197,.026);knob(g,lightface,0,.229,.079,.185,.021);
    for(let i=0;i<12;i++){
     const a=i*TAU/12,o=box(g,ink,Math.sin(a)*.161,.229+Math.cos(a)*.161,.093,i%3===0?.014:.007,i%3===0?.029:.018,.006);o.rotation.z=-a;
    }
    o=box(g,ink,-.035,.25,.102,.018,.09,.008);o.rotation.z=1.01;
    o=box(g,ink,.035,.261,.105,.011,.106,.007);o.rotation.z=-.66;
    knob(g,brassPolished,0,.229,.113,.021,.013);
    for(const j of [-1,1])rounded(g,walnut,j*.108,.028,0,.08,.056,.11,.02);
    break;
   case 'glasses':
    rounded(g,walnut,0,.032,0,.51,.055,.19,.031);
    for(const j of [-1,1]){
     const x=j*.124;
     o=knob(g,lens,x,.150,.049,.097,.015);o.scale.z=.78*.097;
     o=tor(g,brassPolished,x,.149,.061,.097,.013);o.scale.y=.79;
     const arm=box(g,walnut,j*.213,.161,-.047,.017,.022,.213);arm.rotation.y=j*.16;
     box(g,brassPolished,j*.214,.163,.042,.029,.028,.03);
    }
    tor(g,brassPolished,0,.143,.062,.032,.008,PI);break;
   case 'speaker':
    rounded(g,blue,0,.207,0,.296,.414,.198,.065);rounded(g,black,0,.212,.112,.256,.351,.036,.051);
    for(let i=0;i<2;i++){const y=[.145,.269][i],r=[.080,.046][i];
     knob(g,ink,0,y,.139,r,.025);tor(g,blue,0,y,.156,r*.84,.007);
     knob(g,black,0,y,.164,r*.50,.016);knob(g,blue,0,y,.176,r*.23,.007);}
    for(let j=0;j<16;j++)for(const x of [-.105,.105])knob(g,blue,x,.08+j*.017,.140,.0035,.004);
    for(const y of [-.047,0,.047])disk(g,ledGold,y,.421,.012,.011,.006);
    break;
   default:
    rounded(g,ink,0,.048,0,.34,.094,.265,.026);
    o=tor(g,brassPolished,0,.198,.017,.117,.020);o.rotation.x=-.32;
    o=tor(g,brassPolished,.03,.203,.021,.098,.010);o.rotation.x=-.29;
    for(let j=0;j<9;j++){const a=j*.34+.21;ball(g,lightface,Math.cos(a)*.119,.197+Math.sin(a)*.108,.039,.014,.014,.012);}
    box(g,ink,0,.104,0,.088,.117,.069);
  }
  proto.set(type,g);return g.clone(true);
 }
 const oakLight=()=>maple;
 const targetMat=new T.MeshBasicMaterial({visible:false}),hitGeo=new T.BoxGeometry(.78,.58,.61);
 const targets=[],shelfPick=new Map();
 function setProducts(products){
  if(!products.length)return;
  priceMaps.splice(0).forEach(t=>t.dispose());inventory.clear();targets.length=0;productsById.clear();shelfPick.clear();
  products.forEach(p=>{productsById.set(p.id,p);shelfPick.set(p.id,[])});
  const price={};
  for(let b=0;b<N;b++){
   const a=b*STEP,[sx,sz]=rad(a,R),g=new T.Group();g.position.set(sx,0,sz);g.rotation.y=-a;inventory.add(g);
   const allowed=guides[b%guides.length][2].map(n=>products.find(p=>p.model===n)).filter(Boolean);
   for(let t=0;t<tiers.length;t++)for(let j=0;j<3;j++){
    // Negative space, risers and angled display cards break up the repeating retail grid.
    if(j!==1&&t!==3&&((b*3+t*2+j)%7===3||(t===0&&(b+j)%4===0))){
     const px=(j-1)*1.25,py=tiers[t]+.043;
     if((b+j+t)%3===0){
      const vase=new T.Group();vase.position.set(px,py,.19);g.add(vase);
      oDisplay(vase,porcelain,0,.088,0,.073,.088,.073);disk(vase,porcelain,0,.194,0,.038,.06);
      contact(g,px,py+.001,.19,.32,.28);
     } else {
      const placard=rounded(g,cream,px,py+.105,.14,.248,.197,.025,.02);placard.rotation.x=-.19;
      for(let k=0;k<4;k++)box(g,oakShade,px,py+.142-k*.022,.159,k===0?.139:.103,.004,.003);
     }
     continue;
    }
    const p=allowed[(t+j)%allowed.length]??products[(b*3+j+t)%products.length];
    const x=(j-1)*1.25+((b+t+j)%3-1)*.025,y=tiers[t]+.043,z=.15+((b+j*2+t)%4)*.039;
    // Meter-scale models. Width and distance are consistent across a single SKU.
    const realScale={headphones:.48,bag:.79,lamp:.91,mug:.47,clock:.56,glasses:.35,speaker:.54,bangle:.36};
    const scale=realScale[p.model]??.63;
    const product=model(p.model);product.position.set(x,y,z);product.rotation.y=(j-1)*.095+((b+t*3)%5-2)*.036;
    product.scale.setScalar(scale);g.add(product);
    contact(g,x,y+.002,z,.66*scale+.12,.54*scale+.11);
    if(p.model==='bag'||p.model==='headphones'||p.model==='mug'){
      const tag=rounded(g,paper,x+.19,y+.022,z+.16,.088,.035,.008,.004);tag.rotation.set(-1.22,0,-.17);
      box(g,clipMetal,x+.21,y+.012,z+.103,.018,.012,.014);
    }
    const hit=make(g,hitGeo,targetMat,x,y+.14,z,Math.max(.66,scale),Math.max(.53,scale),.78);hit.userData.id=p.id;targets.push(hit);
    shelfPick.get(p.id).push({bay:b,tier:t});
    const key=p.id;
    if(!price[key]){
     const can=document.createElement('canvas');can.width=384;can.height=66;const c=can.getContext('2d');
     c.fillStyle='#263e35';c.fillRect(0,0,384,66);c.fillStyle='#fff0cb';c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
     c.font='700 29px Bargchen Vazirmatn, Tahoma, Arial';c.fillText(p.price.toLocaleString('fa-IR')+' تومان',192,33);
     const texture=new T.CanvasTexture(can);texture.colorSpace=T.SRGBColorSpace;price[key]=new T.MeshBasicMaterial({map:texture});priceMaps.push(texture);
    }
    const label=make(g,priceGeo,price[key],x,tiers[t]+.006,.647);label.rotation.x=-.14;
   }
  }
  // Curated camera / eyewear display. Camera and watch are display-only; glasses retain the existing SKU.
  const plinth=new T.Group();plinth.position.set(0,.795,0);inventory.add(plinth);
  const exhibits=[
   {x:-.56,y:.060,kind:'camera',angle:-.22,name:'دوربین دیجیتال',size:[.43,.30],p:null},
   {x:0,y:.054,kind:'glasses',angle:.13,name:'عینک آفتابی',size:[.34,.25],p:products.find(q=>q.model==='glasses')},
   {x:.49,y:.047,kind:'watch',angle:.28,name:'ساعت مچی',size:[.26,.24],p:null}
  ];
  for(const item of exhibits){
   rounded(plinth,item.kind==='camera'?oakShade:stoneFoot,item.x,item.y/2,.055,item.size[0],item.y,item.size[1],.022);
   contact(plinth,item.x,item.y+.002,.070,item.size[0]*.91,item.size[1]*.90);
   const itemView=item.kind==='camera'?displayCamera():item.kind==='watch'?displayWatch():displayGlasses();
   itemView.position.set(item.x,item.y+.003,.063);itemView.rotation.y=item.angle;plinth.add(itemView);
   const text=item.p?item.p.price.toLocaleString('fa-IR')+' تومان':'نمونهٔ نمایشی';
   const label=new T.Group();label.position.set(item.x,.079,.305);label.rotation.x=-.68;plinth.add(label);
   rounded(label,tablePaper,0,0,0,.257,.117,.013,.012);
   retailLabel(label,item.name,text);
   if(item.p){const hit=make(plinth,hitGeo,targetMat,item.x,.125,.065,.37,.45,.58);hit.userData.id=item.p.id;targets.push(hit);}
  }
  outdoorProducts(products);
  batch(inventory,new Set(targets));inventory.traverse(o=>{
   if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true;}
  });renderer.shadowMap.needsUpdate=true;tick();
 }

 const graphite=pigment('#25282a',.51,.19), polymer=pigment('#1d2123',.78), ringMetal=pigment('#53575a',.44,.55),
  optBlue=pigment('#123743',.18,.40), optCore=pigment('#0d171a',.28,.37), screen=pigment('#182728',.26,.08),
  binding=pigment('#ded7c3',.68), strap=pigment('#62463a',.82), lensSmoke=pigment('#38352e',.27,.20);
 polymer.bumpMap=textiles;polymer.bumpScale=.003;
 function displayCamera(){
  const o=new T.Group();
  rounded(o,graphite,0,.091,-.046,.263,.165,.103,.015);
  rounded(o,polymer,-.095,.084,.013,.082,.149,.063,.020);
  rounded(o,graphite,.001,.169,-.049,.101,.078,.099,.012);
  rounded(o,ringMetal,0,.181,-.081,.055,.011,.036,.006);
  rounded(o,screen,.016,.093,-.098,.131,.079,.005,.006);
  for (const [x,y] of [[.102,.128],[.102,.106],[.102,.084],[.102,.058]])knob(o,ringMetal,x,y,-.101,.006,.007);
  for(const [x,y,r] of [[-.092,.174,.020],[.074,.179,.023]]){
   disk(o,ringMetal,x,y,-.039,r,.012);
   disk(o,graphite,x,y+.007,-.039,r*.79,.008);
  }
  for(const [z,r,h,m] of [[.018,.074,.053,graphite],[.063,.078,.041,polymer],[.090,.078,.013,ringMetal],[.104,.068,.018,graphite],[.115,.057,.006,optBlue],[.120,.045,.004,optCore]]){
   knob(o,m,.020,.096,z,r,h);
  }
  for(let i=0;i<38;i++){
   const a=i/38*TAU;const tooth=box(o,ringMetal,.020+Math.cos(a)*.078,.096+Math.sin(a)*.078,.061,.003,.006,.024);tooth.rotation.z=a-PI/2;
  }
  tor(o,ringMetal,.020,.096,.117,.060,.0024,TAU,40);
  tor(o,brassPolished,.020,.096,.111,.072,.0016,TAU,42);
  ball(o,optBlue,.013,.105,.122,.041,.039,.004);
  ball(o,led,.004,.119,.125,.009,.002,.001).rotation.z=.30;
  for(const x of [-.132,.132])tor(o,ringMetal,x,.126,-.045,.012,.002,TAU,18);
  const dial=texture(192,96,(ctx,w,h)=>{
   ctx.font='700 18px Arial';ctx.fillStyle='#eee8db';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('35 mm',w/2,36);ctx.fillText('1:2.8',w/2,65);
  });
  const lm=new T.MeshBasicMaterial({map:dial,transparent:true,depthWrite:false});
  make(o,new T.PlaneGeometry(.036,.017),lm,.020,.166,.094);
  return o;
 }
 function displayGlasses(){
  const o=new T.Group();const frame=pigment('#8a653d',.29,.48);
  for(const side of [-1,1]){
   const x=side*.040;
   const body=rounded(o,lensSmoke,x,.035,.015,.065,.043,.005,.014);body.rotation.y=side*.05;body.rotation.z=side*-.07;
   const rim=tor(o,frame,x,.036,.018,.032,.0023,TAU,30);rim.scale.y=.68;rim.rotation.z=side*-.07;
   box(o,frame,side*.074,.045,.014,.013,.005,.007);
   const arm=rounded(o,walnut,side*.069,.042,-.030,.006,.007,.109,.0026);arm.rotation.y=side*.14;
   rounded(o,walnut,side*.056,.026,-.075,.008,.009,.030,.003);
   const glint=box(o,ringMetal,x-.008,.045,.019,.023,.0012,.0014);glint.rotation.z=-.48;
  }
  const bridge=tor(o,frame,0,.039,.017,.012,.0017,PI,18);bridge.scale.y=.45;
  for(const x of [-.013,.013])ball(o,porcelain,x,.026,.008,.004,.007,.002);
  return o;
 }
 function displayWatch(){
  const o=new T.Group();
  const pillow=rounded(o,jade,0,.036,0,.078,.071,.104,.019);pillow.rotation.x=.15;
  const g=new T.Group();g.position.set(0,.068,.013);g.rotation.x=-.37;o.add(g);
  rounded(g,strap,0,.000,-.035,.030,.011,.109,.007);
  rounded(g,strap,0,.000,.049,.030,.011,.076,.007);
  disk(g,brassPolished,0,.008,0,.027,.014);disk(g,optCore,0,.017,0,.022,.004);
  tor(g,ringMetal,0,.021,0,.025,.002,TAU,30).rotation.x=PI/2;
  for(let j=0;j<12;j++){const a=j/12*TAU;const tick=box(g,binding,Math.sin(a)*.019,.021,-Math.cos(a)*.019,.0017,.001,.004);tick.rotation.y=-a;}
  box(g,binding,.003,.022,-.005,.0015,.001,.015).rotation.y=-.59;
  box(g,binding,-.004,.022,.002,.0018,.001,.011).rotation.y=.94;
  disk(g,brassPolished,0,.023,0,.002,.002);return o;
 }
 const specsGeo=new T.PlaneGeometry(.237,.103);
 const specsMats=new Map();
 function retailLabel(g,name,sub){
  const k=name+sub;
  if(!specsMats.has(k)){
   const t=texture(448,192,(c,w,h)=>{
    c.fillStyle='#e5dcce';c.fillRect(0,0,w,h);c.fillStyle='#335047';c.fillRect(23,19,w-46,4);
    c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
    c.font='800 52px Bargchen Vazirmatn,Tahoma';c.fillText(name,w/2,79,w-36);
    c.font='500 33px Bargchen Vazirmatn,Tahoma';c.fillText(sub,w/2,145,w-36);
   });specsMats.set(k,new T.MeshBasicMaterial({map:t}));
  }make(g,specsGeo,specsMats.get(k),0,0,.009);
 }
 const priceGeo=new T.PlaneGeometry(.55,.073);
 const oDisplay=ball;
 const tableLoom=pigment('#303c33',.79),tablePaper=pigment('#d9cdb7',.92),tableClip=pigment('#a68b67',.44,.45);
 function demoSign(g,p,x,z){
  const card=new T.Group();card.position.set(x,.023,z);card.rotation.x=-1.05;g.add(card);
  rounded(card,tablePaper,0,0,0,.36,.19,.015,.022);
  const c=document.createElement('canvas');c.width=384;c.height=192;
  const g2=c.getContext('2d');g2.fillStyle='#e2d8ca';g2.fillRect(0,0,384,192);
  g2.fillStyle='#314739';g2.fillRect(27,30,330,3);
  g2.textAlign='center';g2.textBaseline='middle';g2.direction='rtl';
  g2.font='800 44px Bargchen Estedad,Tahoma,sans-serif';g2.fillText(p.name,192,87,334);
  g2.font='650 32px Bargchen Vazirmatn,Tahoma,sans-serif';g2.fillText(p.price.toLocaleString('fa-IR')+' تومان',192,144,332);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;priceMaps.push(tx);
  make(card,demoCardGeo,new T.MeshBasicMaterial({map:tx}),0,0,.010);
 }
 const demoCardGeo=new T.PlaneGeometry(.33,.171);
 // Outdoor retail promenade. The old indoor showroom is a separate, optional camera.
 const avenue=new T.Group(),outGoods=new T.Group();scene.add(avenue,outGoods);
 const facadeMaterials={};
 for(const [id,img] of Object.entries(facadeImages)){
  if(!img)continue;
  const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  // Photographs provide real ornament, masonry and reflections, with separate physical cornices.
  facadeMaterials[id]=new T.MeshBasicMaterial({map:t,color:id==='roshan'?'#ddd7cb':'#dfd9cf',toneMapped:false});
 }
 const photoFace=(g,id,x,y,z,w,h)=>facadeMaterials[id]?make(g,new T.PlaneGeometry(w,h),facadeMaterials[id],x,y,z):null;
 const booths=[
  {id:'street-digital',label:'دیجیتال در خیابان',short:'دیجیتال',en:'01 / DIGITAL',side:-1,z:4.7,col:'#364e50',items:['headphones','speaker']},
  {id:'street-home',label:'خانه و دکور در خیابان',short:'خانه و دکور',en:'02 / HOME',side:1,z:1.55,col:'#535c49',items:['lamp','clock','mug']},
  {id:'street-style',label:'مد و اکسسوری در خیابان',short:'مد و اکسسوری',en:'03 / STYLE',side:-1,z:-2.3,col:'#6c5049',items:['bag','glasses','bangle']},
  {id:'street-display',label:'میز دوربین و عینک در خیابان',short:'میز نمایش بارچین',en:'04 / BARGCHEN',side:1,z:-6.55,col:'#3f5265',items:['camera','glasses','watch']}
 ];
 const outdoorTargets=[],outLookup=new Map();
 const paving=texture(512,512,(c,w,h)=>{
  c.fillStyle='#504a45';c.fillRect(0,0,w,h);
  for(let y=0;y<8;y++)for(let x=-1;x<8;x++){
   const k=['#958a7c','#998f81','#8f8375','#9a8b7b','#8b8074','#a29789'][(x+13+y*13+x*y*3)%6];
   c.fillStyle=k;c.fillRect(x*64+(y%2)*32+1.4,y*64+1.5,61.1,61);
  }
  for(let i=0;i<19500;i++){
   c.fillStyle=i%2?'#e4d7ba32':'#382e2623';c.fillRect(nr()*w,nr()*h,.6+nr()*2,.5+nr()*1.7);
  }
 });
 paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(3.2,9);
 const streetStone=pigment('#b9b1a3',.93),curb=pigment('#a99478',.83),mortar=pigment('#938779'),trim=pigment('#c6af8e',.77),
  bronze=pigment('#3b403b',.67,.24),glassBlue=pigment('#486274',.38,.26),
  plasterAlt=['#aca192','#b2a08a','#947e6a','#b3a496','#88796d'].map(c=>{const m=pigment(c,.91);m.map=plaster;m.bumpMap=plaster;m.bumpScale=.011;return m;}),
  amber=glow('#ffe6b7'),oakWarm=pigment('#ab8d69',.68);
 streetStone.map=streetStone.bumpMap=paving;streetStone.bumpScale=.014;
 oakWarm.map=oakWarm.bumpMap=mdfFinish;oakWarm.bumpScale=.006;
 make(avenue,new T.PlaneGeometry(17,48),streetStone,0,-.012,-6).rotateX(-PI/2);
 for(const side of [-1,1]){
  const front=side*5.82;
  box(avenue,curb,side*3.48,.018,-5,.13,.06,47);
  box(avenue,curb,side*5.58,.075,-5,.22,.15,47);
  for(let n=0;n<9;n++){
   const z=15-n*5.05,h=6.9+(n%3)*.65,g=new T.Group();g.position.set(front,0,z);g.rotation.y=-side*PI/2;avenue.add(g);
   const wall=plasterAlt[(n+(side>0?2:0))%5];
   box(g,wall,0,h*.5,-.87,5.04,h,1.72);
   for(const H of [.26,3.30,h-.17])box(g,trim,0,H,.022,5,.13,.145);
   for(const X of [-2.42,2.42]){
    box(g,trim,X,1.74,.048,.22,3.25,.25);
    for(let i=0;i<10;i++)box(g,mortar,X,.43+i*.25,.181,.22,.012,.014);
   }
   const upper=[['ekbatan','roshan','ekbatan','etehadieh'],['roshan','ekbatan','etehadieh','roshan']][side===1?1:0][n%4];
   if(photoFace(g,upper,0,(3.13+h-.20)/2,.072,4.76,h-3.33)){
    for(const X of [-2.43,2.43])box(g,trim,X,(h+3.13)/2,.072,.118,h-3.13,.19);
    for(const Y of [3.13,h-.20])box(g,trim,0,Y,.112,4.94,.165,.22);
    box(g,mortar,0,3.015,.105,4.69,.035,.16);
   }else{
    for(let j=0;j<2;j++)for(const X of [-1.25,0,1.25]){
     const Y=4.18+j*1.65;
     rounded(g,trim,X,Y,.028,.79,1.20,.10,.08);
     rounded(g,bronze,X,Y+.015,.089,.63,1.02,.04,.06);
     rounded(g,(n+j+Math.round(X*4+5))%4===0?amber:glassBlue,X,Y+.014,.119,.53,.90,.014,.025);
     box(g,bronze,X,Y+.01,.14,.026,.92,.026);box(g,bronze,X,Y+.102,.14,.55,.026,.028);
     box(g,trim,X,Y-.579,.132,.88,.087,.33);
    }
   }
   // Recessed-looking ground floor shop windows, not entrance gates.
   const realShop=(n+Number(side>0))%3!==0;
   const storefront=upper==='roshan'?'arch':'etehadieh';
   const paneX=(n%2===0?-1:1)*1.11;
   if(realShop&&photoFace(g,storefront,paneX,1.60,.26,2.18,2.70)){
    box(g,trim,paneX,.22,.28,2.32,.15,.24);
    box(g,trim,paneX,3.0,.28,2.32,.13,.23);
   }
   for(const X of (realShop&&facadeMaterials[storefront]?[-Math.sign(paneX)*1.16]:[-1.16,1.16])){
    rounded(g,trim,X,1.57,.049,1.91,2.53,.145,.16);
    rounded(g,bronze,X,1.61,.135,1.70,2.32,.08,.14);
    rounded(g,n%2?glassBlue:pigment('#54473d'),X,1.61,.181,1.55,2.14,.017,.09);
    for(const k of [.78,1.59,2.41])box(g,bronze,X,k,.202,1.54,.038,.045);
    for(const k of [-.47,.47])box(g,bronze,X+k,1.60,.203,.034,2.12,.05);
   }
  }
  for(const z of [8.6,1.0,-7.2,-15.7]){
   const x=side*4.85;
   disk(avenue,bronze,x,.06,z,.17,.12);disk(avenue,bronze,x,1.29,z,.047,2.52);
   rounded(avenue,amber,x,2.55,z,.21,.33,.21,.042);
   disk(avenue,bronze,x,2.76,z,.161,.075);disk(avenue,bronze,x,2.37,z,.133,.06);
   const p=new T.PointLight('#ffd395',16,5.2,2);p.position.set(x,2.52,z);avenue.add(p);
  }
 }
 const leafColors=['#364e36','#4f653f','#697451'].map(c=>pigment(c,.96));
 for(const [x,z] of [[4.84,8.0],[-4.82,.38],[4.82,-3.04],[-4.78,-7.8],[-4.81,10.8],[4.83,-12.0]]){
  disk(avenue,curb,x,.24,z,.395,.48);disk(avenue,oakShade,x,.48,z,.32,.034);
  disk(avenue,oakShade,x,.99,z,.061,1.12);
  for(let j=0;j<26;j++){const a=j*2.39,r=.06+nr()*.32;
   ball(avenue,leafColors[j%3],x+Math.sin(a)*r,1.12+nr()*.70,z+Math.cos(a)*r,.13+nr()*.11,.12+nr()*.13,.13+nr()*.11);
  }
  contact(avenue,x,.011,z,.92,.81);
 }
 const shelfHeight=.92;
 function boothGroup(b){const g=new T.Group();g.position.set(b.side*3.92,0,b.z);g.rotation.y=-b.side*PI/2;return g;}
 for(const b of booths){
  const g=boothGroup(b),color=pigment(b.col,.86);avenue.add(g);
  contact(g,0,.01,0,3.43,1.42);
  rounded(g,oakWarm,0,.49,0,2.94,.76,.64,.06);
  rounded(g,maple,0,.884,0,3.02,.071,.80,.028);
  for(const x of [-1.37,1.37]){
   box(g,oakShade,x,.14,0,.117,.26,.56);
   box(g,bronze,x,1.69,-.32,.060,1.55,.058);
  }
  for(let i=0;i<17;i++)box(g,oakShade,(i-8)*.16,.47,.322,.016,.67,.011);
  box(g,brass,0,.158,.332,2.61,.018,.028);
  // Canvas awnings over open display counters.
  const creamCloth=pigment('#d5c7a8',.97);
  for(let i=0;i<13;i++){
   const x=(i-6)*.246;
   box(g,i%2?creamCloth:color,x,2.48,.093,.247,.037,.994).rotation.x=.12;
   rounded(g,i%2?creamCloth:color,x,2.37,.582,.245,.21,.030,.037);
  }
  rounded(g,bronze,0,2.734,.35,1.69,.33,.083,.045);
  sign(g,b.short,b.en,1.60,.292,0,2.736,.401,b.col,'#fff2d6');
  box(g,ledGold,0,2.395,.16,2.74,.018,.028);
 }
 // A small plaza closes the perspective without placing a door in the path.
 // The Roshan photograph is a landmark on a solid facade beyond the walkable plaza, not a clickable gate.
 if(facadeMaterials.arch){
  const landmark=new T.Group();landmark.position.set(.03,0,-24.12);avenue.add(landmark);
  box(landmark,curb,0,3.89,-.58,4.5,7.88,1.08);
  photoFace(landmark,'arch',0,3.88,.006,4.12,7.48);
  box(landmark,trim,0,7.70,.086,4.52,.25,.24);
  for(const x of [-2.15,2.15])box(landmark,trim,x,3.92,.080,.19,7.66,.25);
 }
 const farWall=pigment('#938c7c',.92);farWall.map=plaster;
 for(const x of [-5.0,5.0]){
  box(avenue,farWall,x,3.8,-25.1,7.1,7.6,2.1);
  box(avenue,trim,x,4.7,-23.99,7.0,.13,.16);
  for(const k of [-2,-.68,.64,1.96])for(const y of [2.4,5.6]){
   rounded(avenue,bronze,x+k,y,-23.99,.64,1.03,.095,.07);
   box(avenue,glassBlue,x+k,y,-23.935,.52,.86,.011);
  }
 }
 rounded(avenue,curb,0,.24,-16.04,2.73,.465,1.14,.11);
 rounded(avenue,bronze,0,.777,-16.04,1.50,.66,.17,.055);
 sign(avenue,'بازار بارچین','BARGCHEN / OPEN AIR',1.42,.51,0,.789,-15.945,'#334640','#fff2d6');
 const skyGeo=new T.SphereGeometry(45,28,16);
 const skyMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{top:{value:new T.Color('#5b7d9d')},bottom:{value:new T.Color('#b6b9b1')}},
  vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec3 v; uniform vec3 top; uniform vec3 bottom; void main(){float t=smoothstep(-0.02,.52,normalize(v).y);gl_FragColor=vec4(mix(bottom,top,t),1.0); #include <colorspace_fragment>\n}'.replace('; #include',';\n#include')
 });
 const sky=new T.Mesh(skyGeo,skyMaterial);sky.position.set(0,0,-4);sky.renderOrder=-10;avenue.add(sky);
 batch(avenue);
 const exhibitMats=new Map(),tagGeometry=new T.PlaneGeometry(1,1);
 function outdoorTag(g,name,sub){
  const key=name+'|'+sub;
  if(!exhibitMats.has(key)){
   const t=texture(510,160,(c,w,h)=>{
    c.fillStyle='#eee4d0';c.fillRect(0,0,w,h);c.fillStyle='#344a43';c.fillRect(12,13,w-24,4);
    c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
    c.font='800 44px Bargchen Vazirmatn,Tahoma,sans-serif';c.fillText(name,w/2,65,w-28);
    c.font='700 36px Bargchen Vazirmatn,Tahoma,sans-serif';c.fillText(sub,w/2,117,w-28);
   });
   exhibitMats.set(key,new T.MeshBasicMaterial({map:t}));
  }
  make(g,tagGeometry,exhibitMats.get(key),0,0,.009,.42,.132,1);
 }
 function outdoorProducts(products){
  outGoods.clear();outdoorTargets.length=0;outLookup.clear();
  const scale={headphones:1.02,speaker:1.01,bag:1.04,glasses:.78,lamp:1.04,clock:.99,mug:.86,bangle:.88};
  for(const b of booths){
   const g=boothGroup(b);outGoods.add(g);
   b.items.forEach((kind,i)=>{
    const p=products.find(q=>q.model===kind);if(!p&&!['camera','watch'].includes(kind))return;
    const px=(i-(b.items.length-1)/2)*.88,py=shelfHeight+.036;
    const o=kind==='camera'?displayCamera():kind==='watch'?displayWatch():kind==='glasses'&&b.id==='street-display'?displayGlasses():model(kind);
    rounded(g,i%2?cream:jade,px,shelfHeight+.017,-.015,.58,.035,.43,.037);
    o.position.set(px,py,-.02);o.rotation.y=(i-1)*.10;o.scale.setScalar(scale[kind]??1.19);g.add(o);
    contact(g,px,py+.001,-.04,.55,.44);
    const card=new T.Group();card.position.set(px,shelfHeight+.052,.345);card.rotation.x=-.48;g.add(card);
    rounded(card,brass,0,0,0,.435,.148,.014,.016);
    outdoorTag(card,p?.name??(kind==='camera'?'دوربین دیجیتال':'ساعت مچی'),p?p.price.toLocaleString('fa-IR')+' تومان':'نمونهٔ نمایشی');
    if(p){const hit=make(g,hitGeo,targetMat,px,py+.20,.06,.86,1.11,.96);hit.userData.id=p.id;outdoorTargets.push(hit);if(!outLookup.has(p.id))outLookup.set(p.id,{b,px});}
   });
  }
  batch(outGoods,new Set(outdoorTargets));
 }

 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const stops={entrance:{pose:[0,8.95,1.67,0,.046,59],label:'نمای کامل سالن'},
  panorama:{pose:[0,8.38,3.98,0,-.285,70],label:'پانوراما از بالا'},
  table:{pose:[.02,1.86,1.63,0,-.405,46],label:'میز دوربین و عینک'},
  concierge:{pose:[...rad(deskAngle,7.75),1.48,-deskAngle,-.025,41],label:'میز سیلوانا'},
  left:{bay:1,tier:1,label:'خانه و دکور'},rear:{bay:0,tier:1,label:'دیجیتال'},
  right:{bay:9,tier:1,label:'مد و اکسسوری'},decor:{bay:11,tier:2,label:'روشنایی و دکور'},
  lifestyle:{bay:12,tier:1,label:'سبک زندگی'},featured:{bay:10,tier:1,label:'منتخب بارچین'},
  lower:{bay:3,tier:0,label:'قفسهٔ پایین'},upper:{bay:2,tier:3,label:'قفسهٔ بالا'}};
 let outdoors=false,facingBooth=false;
 const stopsInStreet=[10.45,7.15,3.8,.05,-4.18,-10.65];
 let frame=0,x=0,z=8.95,y=1.67,yaw=0,pitch=.046,zoom=59,activeBay=0;
 let orbitAngle=0;
 function currentTier(){return y<1.17?0:y<1.96?1:y<2.66?2:3;}
 function nearestHeading(){
  const vx=x-Math.sin(yaw)*4.5,vz=z-Math.cos(yaw)*4.5;
  if(Math.hypot(vx,vz)>1.2)activeBay=(Math.round(Math.atan2(vx,-vz)/STEP)+N)%N;
  return activeBay;
 }
 function observe(label){
  const tier=currentTier();const zone=label??(outdoors?'راستهٔ بارچین':guides[nearestHeading()%guides.length][0]);
  location({zone,height:y,tier,angle:yaw,bay:activeBay,outdoors});
 }
 let w0=0,h0=0;
 function render(){frame=0;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(w!==w0||h!==h0){renderer.setSize(w,h,false);w0=w;h0=h;}
  camera.aspect=w/h;camera.fov=zoom+(w<h?13:0);camera.updateProjectionMatrix();
  camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');
  if(motion&&!outdoors){
   const dx=cx-x,dz=cz-z,distance=Math.hypot(dx,dz);
   const facing=distance>0?(dx*-Math.sin(yaw)+dz*-Math.cos(yaw))/distance:0;
   const box=canvas.getBoundingClientRect();
   motion.detail(distance<6.7&&facing>.53&&box.bottom>0&&box.top<window.innerHeight);
  }
  if(outdoors)motion?.detail(false);
  renderer.render(scene,camera);
 }
 function tick(){if(!frame)frame=requestAnimationFrame(render);}
 const resize=new ResizeObserver(tick);resize.observe(canvas);
 const vis=new IntersectionObserver(tick,{threshold:[0,.05]});vis.observe(canvas);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();availability('نمای زنده قطع شد. می‌تونی به حالت سبک برگردی.',true);});
 canvas.addEventListener('webglcontextrestored',tick);
 function move(dir,amount=1){
  const travel=.53*amount,turn=.20*amount;
  if(dir==='left'||dir==='right'){yaw+=(dir==='left'?turn:-turn);facingBooth=false;}
  else if(dir==='up'||dir==='down')y=clamp(y+(dir==='up'?.26:-.26)*amount,.65,outdoors?2.45:3.89);
  else if(dir==='closer'||dir==='wider')zoom=clamp(zoom+(dir==='closer'?-6:6)*amount,31,76);
  else if(dir==='look-up'||dir==='look-down')pitch=clamp(pitch+(dir==='look-up'?.15:-.15)*amount,-1.14,1.16);
  else {
   const d=(dir==='back'||dir==='strafeleft'?-1:1)*travel;
   let nx=x,nz=z;
   if(outdoors&&facingBooth&&(dir==='forward'||dir==='back')){
    yaw=0;pitch=.023;zoom=65;facingBooth=false;nx=clamp(x,-1.7,1.7);nz=z-d;
   }
   else if(dir.startsWith('strafe')){nx+=Math.cos(yaw)*d;nz-=Math.sin(yaw)*d;}
   else if(dir==='forward'||dir==='back'){nx-=Math.sin(yaw)*d;nz-=Math.cos(yaw)*d;}
   if(outdoors){
    nx=clamp(nx,-5.20,5.20);nz=clamp(nz,-16.70,13.2);
    const blocked=(cx,cz)=>booths.some(b=>Math.abs(cx-b.side*3.92)<.66&&Math.abs(cz-b.z)<1.70);
    if(!blocked(nx,z))x=nx;
    if(!blocked(x,nz))z=nz;
    observe();tick();return;
   }
   const r=Math.hypot(nx,nz);
   if(r>11.32){nx*=11.32/r;nz*=11.32/r;}
   const blocked=(a,b)=>Math.hypot(a-cx,b-cz)<.84&&y<2.1 ||
    [.51,2.25,4.61].some(theta=>{const [sx,sz]=rad(theta,5.25);return Math.hypot(a-sx,b-sz)<.67&&y<1.6;});
   if((!blocked(nx,nz)||blocked(x,z))&&(Math.hypot(nx,nz)>=1.90||y>2.65||Math.hypot(x,z)<1.9)){x=nx;z=nz;}
  }
  observe();tick();
 }
 const outdoorSky=new T.Color('#8196a7'),indoorSky=new T.Color('#cbbfb1');
 const outdoorFog=new T.Fog('#8196a7',19,43),indoorFog=scene.fog;
 function world(exterior){
  outdoors=exterior;
  room.visible=inventory.visible=lamps.visible=!exterior;
  avenue.visible=outGoods.visible=exterior;
  scene.background=exterior?outdoorSky:indoorSky;
  scene.fog=exterior?outdoorFog:indoorFog;
  hemi.intensity=exterior?1.18:1.28;sun.intensity=exterior?1.43:1.62;
  renderer.shadowMap.enabled=!exterior;
  if(!exterior)renderer.shadowMap.needsUpdate=true;
 }
 function atBooth(b,px=0,close=false){
  facingBooth=true;x=b.side*(close?2.36:1.72);z=b.z+b.side*px;y=close?1.55:1.66;
  yaw=-b.side*PI/2;pitch=close?-.20:-.045;zoom=close?50:69;observe(b.label);tick();
 }
 function lookAtBay(n,t=1,label){
  if(outdoors)world(false);
  n=(n+N)%N;t=clamp(Number(t),0,3);activeBay=n;orbitAngle=n*STEP;
  [x,z]=rad(orbitAngle,9.52);yaw=-orbitAngle;
  y=[.79,1.54,2.27,3.04][t];pitch=-.034;zoom=51;observe(label??guides[n%guides.length][0]);tick();
 }
 function station(n){
  if(n.startsWith('street')){
   const b=booths.find(b=>b.id===n),step=n==='street'?0:Number(n.replace('street-step',''));
   if(!b&&!Number.isInteger(step))return;
   world(true);
   if(b){atBooth(b);return;}
   facingBooth=false;
   [x,z,y,yaw,pitch,zoom]=[.15,stopsInStreet[step],1.67,-.035,.035,65];
   observe(step===0?'ابتدای راستهٔ بارچین':step===5?'انتهای راستهٔ بارچین':'راستهٔ بارچین');tick();return;
  }
  const s=stops[n];if(!s)return;
  world(false);
  if(s.pose){[x,z,y,yaw,pitch,zoom]=s.pose;nearestHeading();observe(s.label);tick();}
  else lookAtBay(s.bay,s.tier,s.label);
 }
 function tier(n){if(outdoors){y=[.8,1.55,2.05,2.4][n]??1.67;observe();tick();}else lookAtBay(nearestHeading(),n);}
 function hunt(id){
  const spot=outLookup.get(id);if(outdoors&&spot){atBooth(spot.b,spot.px,true);return;}
  const spots=shelfPick.get(id);if(!spots?.length)return;
  const nearest=nearestHeading();
  const score=s=>Math.min((s.bay-nearest+N)%N,(nearest-s.bay+N)%N)*2+Math.abs(s.tier-currentTier());
  const best=spots.reduce((a,b)=>score(a)<=score(b)?a:b);lookAtBay(best.bay,best.tier);
 }
 function circle(d){if(outdoors){let i=booths.reduce((best,b,i)=>Math.abs(z-b.z)<Math.abs(z-booths[best].z)?i:best,0);atBooth(booths[(i+d+booths.length)%booths.length]);}else lookAtBay(nearestHeading()+d,currentTier());}
 const bind={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'strafeleft',d:'straferight',r:'up',f:'down',PageUp:'up',PageDown:'down',q:'look-up',e:'look-down',z:'closer',x:'wider'};
 canvas.addEventListener('keydown',event=>{const key=event.key.length===1?event.key.toLowerCase():event.key;const dir=bind[key];if(!dir)return;event.preventDefault();move(dir,event.repeat?.61:1);});
 canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();move(e.deltaY<0?'closer':'wider',.65);},{passive:false});
 const ray=new T.Raycaster();let down=null,pointAt=0,hoverId=null;
 function hitAt(ev){
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height)*2+1),camera);
  const hit=ray.intersectObjects(outdoors?outdoorTargets:[...targets,conciergeTarget],false)[0];return hit?.distance<25?(hit.object===conciergeTarget?'concierge':hit.object.userData.id):null;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;canvas.focus({preventScroll:true});
  down={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,changed:false};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!down){
   if(e.pointerType!=='mouse'||e.timeStamp-pointAt<55)return;pointAt=e.timeStamp;
   const id=hitAt(e);if(id!==hoverId){hoverId=id;canvas.style.cursor=id?'pointer':'';hover(id==='concierge'?{name:'سیلوانا، راهنمای خرید'}:productsById.get(id)??null);}return;
  }
  if(e.pointerId!==down.id)return;
  if(Math.abs(e.clientX-down.startX)+Math.abs(e.clientY-down.startY)>5)down.changed=true;
  if(down.changed){facingBooth=false;yaw+=(e.clientX-down.x)*.0045;pitch=clamp(pitch+(e.clientY-down.y)*.0035,-1.14,1.16);tick();}
  down.x=e.clientX;down.y=e.clientY;
 });
 canvas.addEventListener('pointerup',e=>{if(down&&!down.changed){const id=hitAt(e);if(id==='concierge')concierge();else if(id!=null)pick(id);}if(down?.changed)observe();down=null;});
 canvas.addEventListener('pointerleave',()=>{if(!down){hoverId=null;hover(null);canvas.style.cursor='';}});
 canvas.addEventListener('pointercancel',()=>{down=null;});
 if(motion)motion.onScene((t,voice,blink,still)=>{actor.pose(t,voice,blink,{still});tick();});
 station('street');return{setProducts,move,station,tier,circle,hunt,bay:idx=>lookAtBay(idx,currentTier()),draw:tick};
}
