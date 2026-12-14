import * as T from './bargchen-three-0.169.0.min.js';

export function initWalk(canvas,{pick,location,availability}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.36;
 const scene=new T.Scene();scene.background=new T.Color('#dfe8df');scene.fog=new T.Fog('#dfe8df',18,32);
 const camera=new T.PerspectiveCamera(60,1,.08,34);camera.rotation.order='YXZ';
 const staticRoom=new T.Group();scene.add(staticRoom);
 const stock=new T.Group();scene.add(stock);
 const mat=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const floor=mat('#d7c6a9'),wood=mat('#ae865e'), dark=mat('#32453b',.65,.18), rear=mat('#e4ede3'),green=mat('#133f33'), brass=mat('#b38a50',.48,.35),wall=mat('#dbe7db');
 const white=new T.MeshBasicMaterial({color:'#fff4db'});
 const targets=[]; const textures=[]; const materials=[];const boxGeo=new T.BoxGeometry(1,1,1);
 function box(group,m,x,y,z,w,h,d){
  const mesh=new T.Mesh(boxGeo,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);return mesh;
 }
 function textTexture(title,sub='',bg='#174c3e',fg='#f9fff2',brand=false){
  const c=document.createElement('canvas');c.width=640;c.height=192;
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';
  g.font=(brand?'bold 81px':'bold 63px')+' Tahoma,Arial,sans-serif';g.fillText(title,320,sub?72:96,592);
  if(sub){g.font='34px Tahoma,Arial,sans-serif';g.globalAlpha=.88;g.fillText(sub,320,140,592);}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
 }
 function sign(group,title,sub,x,y,z,w,h,brand=false){
  const tx=textTexture(title,sub,brand?'#123e30':'#225344','#f9f4e3',brand);
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));mesh.position.set(x,y,z);group.add(mesh);
 }
 // Architectural details share geometry and material batches to keep the hall responsive.
 const tileJoint=mat('#bfb8a7'), oakLight=mat('#c5a274'), oakShade=mat('#826c54'), teal=mat('#2a5b4b'), ivory=mat('#f3e7d4');
 const glass=mat('#587a6e',.38,.22), shadow=mat('#374136'), led=new T.MeshBasicMaterial({color:'#fff1d2'});
 const stoneCanvas=document.createElement('canvas');stoneCanvas.width=stoneCanvas.height=384;
 const stone=stoneCanvas.getContext('2d');stone.fillStyle='#ded1ba';stone.fillRect(0,0,384,384);
 let seed=1687;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
 for(let i=0;i<1900;i++){const x=rand()*384,y=rand()*384,r=.45+rand()*1.7;
  stone.fillStyle=['#a4665053','#fffaea99','#50605238','#9874494f'][i%4];
  stone.beginPath();stone.ellipse(x,y,r,r*.44,rand()*3,0,Math.PI*2);stone.fill();}
 const stoneTex=new T.CanvasTexture(stoneCanvas);stoneTex.colorSpace=T.SRGBColorSpace;
 stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping;stoneTex.repeat.set(10,14);stoneTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 floor.map=stoneTex;
 box(staticRoom,floor,0,-.055,0,13,.1,18);
 box(staticRoom,wall,0,1.7,-8.6,13,3.55,.18);
 box(staticRoom,rear,-6.45,1.7,0,.18,3.55,17.4);box(staticRoom,rear,6.45,1.7,0,.18,3.55,17.4);
 box(staticRoom,ivory,0,3.45,0,13,.12,18);box(staticRoom,wall,0,1.7,8.5,13,3.55,.18);
 for(let x=-6;x<=6;x+=1.2)box(staticRoom,tileJoint,x,.002,0,.014,.005,16.9);
 for(let z=-8.4;z<8.5;z+=1.2)box(staticRoom,tileJoint,0,.002,z,12.7,.005,.014);
 for(const side of [-1,1]){
  box(staticRoom,green,side*6.31,.1,0,.15,.2,16.6);
  box(staticRoom,oakShade,side*6.22,3.18,0,.19,.39,16.7);
  box(staticRoom,led,side*6.11,3.03,0,.035,.035,16.6);
  for(const z of [-5.3,-1.7,1.9,5.5])box(staticRoom,wood,side*6.23,1.62,z,.2,3.25,.25);
 }
 for(let z=-7.55;z<=7.8;z+=.52)box(staticRoom,wood,0,3.35,z,4.1,.10,.065);
 for(const x of [-4.6,-1.95,1.95,4.6])for(const z of [-5.7,-1.65,2.4,6.45]){
  box(staticRoom,dark,x,3.28,z,1.47,.085,.20);box(staticRoom,white,x,3.228,z,1.32,.031,.13);
 }
 box(staticRoom,green,0,.012,.4,2.04,.015,8.8);
 for(const x of [-1.03,1.03])box(staticRoom,brass,x,.024,.4,.032,.011,8.8);
 for(const z of [-3.6,-1.4,.8,3,4.6]){const marker=box(staticRoom,brass,0,.024,z,.27,.005,.27);marker.rotation.y=Math.PI/4;}
 box(staticRoom,green,0,1.72,-8.46,12.45,3.30,.11);
 for(let x=-6.1;x<6.2;x+=.19)box(staticRoom,oakShade,x,1.72,-8.375,.039,3.26,.051);
 box(staticRoom,brass,0,3.105,-8.315,5.13,.55,.065);
 sign(staticRoom,'بارچین','B A R G C H E N   •   S H O W R O O M',0,3.105,-8.274,5,.46,true);
 for(const x of [-5.72,5.72]){box(staticRoom,brass,x,1.62,-8.30,.03,3.22,.04); box(staticRoom,led,x+.11,2.32,-8.28,.04,1.28,.048);}
 // Concierge, display window frames and sculptural planters.
 for(const side of [-1,1]){
  const x=side*5.5;
  box(staticRoom,glass,x,1.68,7.99,1.7,2.98,.055);
  for(const offset of [-.88,0,.88])box(staticRoom,dark,x+offset,1.68,7.94,.044,3.04,.11);
  for(const y of [.23,1.72,3.16])box(staticRoom,dark,x,y,7.94,1.8,.044,.11);
 }
 box(staticRoom,teal,4.95,.49,5.6,1.72,.92,.79); box(staticRoom,ivory,4.95,.98,5.6,1.83,.11,.90);
 box(staticRoom,brass,4.95,.22,5.182,1.64,.032,.021);
 for(let x=4.18;x<5.74;x+=.083)box(staticRoom,oakLight,x,.55,5.18,.024,.56,.035);
 box(staticRoom,dark,5.25,1.04,5.68,.37,.09,.24); const deskPOS=box(staticRoom,dark,5.25,1.2,5.72,.31,.25,.04);deskPOS.rotation.x=-.19;
 sign(staticRoom,'راهنمای خرید','BARGCHEN',4.95,.81,5.15,.84,.19);
 const leafMats=[mat('#336a49'),mat('#5f8350'),mat('#426b3f')],leafGeo=new T.SphereGeometry(1,7,5);
 const potGeo=new T.CylinderGeometry(.29,.22,.52,16);
 for(const [x,z] of [[-5.67,6.28],[5.75,-7.72],[-5.77,-7.77],[5.8,3.82],[-4.8,-5.17],[4.8,-5.17]]){
  const pot=new T.Mesh(potGeo,ivory);pot.position.set(x,.26,z);staticRoom.add(pot);
  const soil=new T.Mesh(new T.CylinderGeometry(.26,.26,.025,12),shadow);soil.position.set(x,.526,z);staticRoom.add(soil);
  for(let i=0;i<13;i++){const a=i*2.39,y=.69+(i%6)*.105,r=.15+(i%4)*.06;
   const leaf=new T.Mesh(leafGeo,leafMats[i%3]);leaf.position.set(x+Math.cos(a)*r,y,z+Math.sin(a)*r);leaf.scale.set(.12,.28,.062);leaf.rotation.set(.43*Math.cos(a),a,.48*Math.sin(a));staticRoom.add(leaf);}
 }
 const shelfPositions=[[0,-6.35,0],[-5.48,.65,Math.PI/2],[5.48,.65,-Math.PI/2],[-3.83,-6.35,0],[3.83,-6.35,0],[-5.48,-3.35,Math.PI/2],[5.48,-3.35,-Math.PI/2]];
 const shelfTitles=[['منتخب بارچین','CURATED PICKS'],['خانه و دکور','HOME COLLECTION'],['دیجیتال','TECH COLLECTION'],['سبک زندگی','EVERYDAY EDIT'],['طرح‌های منتخب','DESIGN EDIT'],['خانه و دکور','LIVING EDIT'],['مد و اکسسوری','ACCESSORIES']];
 const shelves=shelfPositions.map(([x,z,a],i)=>{
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;staticRoom.add(g);
  box(g,oakShade,0,1.25,-.39,3.22,2.51,.1);
  for(let s=-1.52;s<1.53;s+=.144)box(g,wood,s,1.34,-.325,.044,2.20,.033);
  box(g,dark,-1.6,1.40,0,.10,2.79,.92);box(g,dark,1.6,1.40,0,.10,2.79,.92);
  box(g,dark,0,.19,.385,3.28,.22,.18);box(g,brass,0,.114,.48,3.18,.035,.025);
  for(const y of [.29,.88,1.48,2.08,2.48]){
   box(g,wood,0,y,0,3.2,.075,.94);box(g,brass,0,y,.477,3.19,.038,.025);
   if(y>.4){box(g,led,0,y-.046,.05,3.06,.02,.025);
    for(const x of [-.93,0,.93]){box(g,green,x,y,.500,.23,.062,.025);box(g,ivory,x,y,.515,.18,.022,.003);}}
  }
  box(g,green,0,2.625,.44,3.27,.33,.15);
  sign(g,shelfTitles[i][0],shelfTitles[i][1],0,2.625,.521,1.55,.31);
  return g;
 });
 // Meshes sharing a material in the static architecture render in one draw call.
 staticRoom.updateMatrixWorld(true);
 const batches=new Map();
 staticRoom.traverse(o=>{if(o.isMesh&&(o.geometry===boxGeo||o.geometry===leafGeo)){const key=o.material.uuid+o.geometry.uuid;
  if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);}});
 for(const batch of batches.values()){if(batch.length<3)continue;
  const mesh=new T.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);
  batch.forEach((o,i)=>mesh.setMatrixAt(i,o.matrixWorld));mesh.instanceMatrix.needsUpdate=true;
  batch.forEach(o=>o.removeFromParent());staticRoom.add(mesh);}
 const hemi=new T.HemisphereLight('#fff8e9','#82735f',2.08);scene.add(hemi);
 const key=new T.DirectionalLight('#fff3dd',2.1);key.position.set(1,7,5);scene.add(key);
 const fill=new T.DirectionalLight('#d4edff',.78);fill.position.set(-5,3,-4);scene.add(fill);
 let generation=0,frame=0,x=0,z=5.1,yaw=0,pitch=-.035;
 const clamp=(val,a,b)=>Math.min(b,Math.max(a,val));
 const labels={entrance:'ورودی',left:'قفسه‌های چپ',rear:'قفسه‌های روبه‌رو',right:'قفسه‌های راست'};
 function render(){
  frame=0;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  camera.aspect=w/h;camera.fov=w<h?69:55;
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  camera.position.set(x,1.62,z);camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);
 }
 function tick(){if(!frame)frame=requestAnimationFrame(render);}
 function namePosition(){
  return x<-2.25?'قفسه‌های چپ':x>2.25?'قفسه‌های راست':z<-2?'قفسه‌های روبه‌رو':z>4?'ورودی':'راهروی میانی';
 }
 const observer=new ResizeObserver(tick);observer.observe(canvas);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();availability('نمای سه‌بعدی موقتاً از دسترس خارج شد؛ از فهرست کالاها خرید کن.');});
 canvas.addEventListener('webglcontextrestored',tick);
 function move(dir){
  if(dir==='left'||dir==='right'){
   yaw+=dir==='left'?.24:-.24;
  }else if(dir==='strafeleft'||dir==='straferight'){
   const d=dir==='strafeleft'?-.65:.65;x+=Math.cos(yaw)*d;z-=Math.sin(yaw)*d;
  }else{
   const d=dir==='forward'?.75:-.75;
   x-=Math.sin(yaw)*d;z-=Math.cos(yaw)*d;
  }
  x=clamp(x,-4.55,4.55);z=clamp(z,-5.27,7.1);location(namePosition());tick();
 }
 function station(n){
  const routes={entrance:[0,5.1,0],rear:[0,-2.75,0],left:[-2.6,.65,Math.PI/2],right:[2.6,.65,-Math.PI/2]};
  if(!routes[n])return;[x,z,yaw]=routes[n];pitch=-.035;location(labels[n]);tick();
 }
 function productTexture(p,color){
  const c=document.createElement('canvas');c.width=384;c.height=448;
  const g=c.getContext('2d');const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  function draw(img){
   g.fillStyle=color;g.fillRect(0,0,384,448);g.fillStyle='#f8fcf0';g.fillRect(20,20,344,408);
   if(img){const k=Math.min(300/img.width,274/img.height);g.drawImage(img,(384-img.width*k)/2,26+(278-img.height*k)/2,img.width*k,img.height*k);}
   else{g.fillStyle=color;g.globalAlpha=.26;g.fillRect(52,52,280,234);g.globalAlpha=1;
    g.fillStyle=color;g.strokeStyle=color;g.lineWidth=13;g.lineCap='round';
    g.save();g.translate(192,163);
    const round=(x,y,w,h,r=10)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
    const ellipse=(x,y,rx,ry)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.stroke();};
    switch(p.model){
     case 'headphones':g.beginPath();g.arc(0,0,62,Math.PI,0);g.stroke();round(-78,-4,36,70);round(42,-4,36,70);break;
     case 'bag':round(-75,-32,150,108);g.beginPath();g.arc(0,-29,38,Math.PI,0);g.stroke();break;
     case 'lamp':g.beginPath();g.moveTo(-44,-54);g.lineTo(44,-54);g.lineTo(72,10);g.lineTo(-72,10);g.closePath();g.fill();round(-8,9,16,56,4);round(-60,63,120,14,7);break;
     case 'mug':round(-67,-52,101,123,18);ellipse(38,1,35,38);break;
     case 'clock':ellipse(0,0,67,67);g.beginPath();g.moveTo(0,-41);g.lineTo(0,1);g.lineTo(29,20);g.stroke();break;
     case 'glasses':ellipse(-46,0,34,27);ellipse(46,0,34,27);g.beginPath();g.moveTo(-10,0);g.lineTo(10,0);g.stroke();break;
     case 'speaker':round(-48,-75,96,150,16);g.strokeStyle='#f8fcf0';ellipse(0,26,27,27);ellipse(0,-35,15,15);break;
     case 'bangle':ellipse(0,0,74,40);g.lineWidth=4;ellipse(0,13,71,41);break;
     default:g.strokeRect(-56,-58,112,112);
    }g.restore();}

   g.textAlign='center';g.direction='rtl';g.textBaseline='middle';g.fillStyle='#143d30';
   g.font='bold 34px Tahoma,Arial,sans-serif';g.fillText(p.name,192,338,319);
   g.font='28px Tahoma,Arial,sans-serif';g.fillText(p.price.toLocaleString('fa-IR')+' تومان',192,393,319);
   tx.needsUpdate=true;
  }
  draw(null);if(/^[a-f0-9]{64}\.jpg$/.test(p.image||'')){
   const img=new Image(),epoch=generation;img.onload=()=>{if(epoch===generation){draw(img);tick();}};img.src='/shop/media/'+p.image;
  }
  textures.push(tx);return tx;
 }
 function setProducts(products){
  generation++;stock.clear();targets.length=0;textures.splice(0).forEach(t=>t.dispose());materials.splice(0).forEach(m=>m.dispose());
  const colors=['#217363','#7a5832','#636b8c','#844f5d','#2d658e','#527348'];
  const faces=new Map();
  const featured=[['headphones','bag','mug'],['lamp','clock','mug'],['speaker','headphones','clock'],['clock','mug','lamp'],['bag','bangle','glasses'],['lamp','mug','clock'],['glasses','bangle','bag']];
  if(!products.length){tick();return;}
  const placements=[];
  for(const row of [1,0,2])for(let s=0;s<shelves.length;s++)for(let column=0;column<3;column++)placements.push([s,row,column]);
  for(let i=0;i<placements.length;i++){
   const [s,row,col]=placements[i];const [sx,sz,theta]=shelfPositions[s];
   const p=products.find(it=>it.model===featured[s][(col+row)%3])??products[i%products.length];
   if(!faces.has(p.id)){const c=colors[products.indexOf(p)%colors.length],sides=mat(c,.62);
    const face=new T.MeshBasicMaterial({map:productTexture(p,c)});
    materials.push(sides,face);faces.set(p.id,[sides,sides,sides,sides,face,sides]);}
   const localX=(col-1)*.92, depth=.235, y=[.29,.88,1.48][row],h=.34+((products.indexOf(p)+1)%4)*.043;
   const mesh=new T.Mesh(boxGeo,faces.get(p.id));
   mesh.position.set(sx+localX*Math.cos(theta)+depth*Math.sin(theta),y+.041+h/2,sz-localX*Math.sin(theta)+depth*Math.cos(theta));
   mesh.rotation.y=theta;mesh.scale.set(.53+((row+i)%3)*.033,h,.32);mesh.userData.id=p.id;stock.add(mesh);targets.push(mesh);
  }
  tick();
 }
 const settings={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'strafeleft',d:'straferight'};
 canvas.addEventListener('keydown',event=>{const dir=settings[event.key];if(dir){event.preventDefault();move(dir);}});
 let down=null;
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0&&event.pointerType==='mouse')return;
  canvas.focus({preventScroll:true});down={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,dragged:false,id:event.pointerId};
  canvas.setPointerCapture(event.pointerId);
 });
 canvas.addEventListener('pointermove',event=>{
  if(down?.id!==event.pointerId)return;
  if(Math.abs(event.clientX-down.x)+Math.abs(event.clientY-down.y)>6)down.dragged=true;
  if(down.dragged){yaw+=(event.clientX-down.lastX)*.0046;pitch=clamp(pitch+(event.clientY-down.lastY)*.0038,-.52,.46);tick();}
  down.lastX=event.clientX;down.lastY=event.clientY;
 });
 const ray=new T.Raycaster();
 canvas.addEventListener('pointerup',event=>{
  if(down?.id!==event.pointerId)return;
  if(!down.dragged){
   const b=canvas.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((event.clientX-b.left)/b.width*2-1,-((event.clientY-b.top)/b.height)*2+1),camera);
   const hit=ray.intersectObjects(targets,false)[0];if(hit&&hit.distance<12.5)pick(hit.object.userData.id);
  }
  down=null;
 });
 canvas.addEventListener('pointercancel',()=>{down=null;});
 station('entrance');return{setProducts,move,station,maxPerPage:63,draw:tick};
}
