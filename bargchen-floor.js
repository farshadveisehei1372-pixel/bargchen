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
 // Room geometry. All dimensions use a single right-handed real 3D space.
 box(staticRoom,floor,0,-.055,0,13,.1,18);
 box(staticRoom,wall,0,1.7,-8.6,13,3.55,.18);
 box(staticRoom,rear,-6.45,1.7,0,.18,3.55,17.4);box(staticRoom,rear,6.45,1.7,0,.18,3.55,17.4);
 box(staticRoom,wall,0,3.45,0,13,.12,18);box(staticRoom,wall,0,1.7,8.5,13,3.55,.18);
 for(let x=-6;x<=6;x+=1.2)box(staticRoom,mat('#beae94'),x,.002,0,.014,.005,16.9);
 for(let z=-8.4;z<8.5;z+=1.2)box(staticRoom,mat('#beae94'),0,.002,z,12.7,.005,.014);
 for(const x of [-4.7,0,4.7])for(const z of [-5.4,-1.2,3,7.2]){
  box(staticRoom,dark,x,3.33,z,1.43,.09,.22);box(staticRoom,white,x,3.27,z,1.27,.045,.14);
 }
 box(staticRoom,green,0,.013,1,2.1,.014,7.5);box(staticRoom,brass,-1.03,.024,1,.028,.012,7.45);box(staticRoom,brass,1.03,.024,1,.028,.012,7.45);
 for(const x of [-5.6,5.6]){box(staticRoom,brass,x,1.6,-8.47,.07,3.2,.09);box(staticRoom,wood,x,0.44,6.8,.72,.86,.72);}
 sign(staticRoom,'بارچین','سالن نمایش کالاها',0,2.94,-8.38,4.9,.87,true);
 const shelfPositions=[[0,-6.35,0],[-5.48,.65,Math.PI/2],[5.48,.65,-Math.PI/2],[-3.83,-6.35,0],[3.83,-6.35,0],[-5.48,-3.35,Math.PI/2],[5.48,-3.35,-Math.PI/2]];
 const shelves=shelfPositions.map(([x,z,a],i)=>{
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;staticRoom.add(g);
  box(g,dark,0,1.29,-.39,3.22,2.53,.1);
  box(g,dark,-1.6,1.31,0,.10,2.62,.92);box(g,dark,1.6,1.31,0,.10,2.62,.92);
  for(const y of [.29,.88,1.48,2.08,2.48]){
   box(g,wood,0,y,0,3.2,.075,.94);box(g,brass,0,y,.477,3.19,.038,.025);
  }
  box(g,green,0,2.51,.44,3.2,.15,.13);
  sign(g,'قفسه '+(i+1).toLocaleString('fa-IR'),'',0,2.54,.525,1.42,.235);
  return g;
 });
 const hemi=new T.HemisphereLight('#fff8e9','#82735f',2.08);scene.add(hemi);
 const key=new T.DirectionalLight('#fff3dd',2.1);key.position.set(1,7,5);scene.add(key);
 const fill=new T.DirectionalLight('#d4edff',.78);fill.position.set(-5,3,-4);scene.add(fill);
 let generation=0,frame=0,x=0,z=5.1,yaw=0,pitch=-.035;
 const clamp=(val,a,b)=>Math.min(b,Math.max(a,val));
 const labels={entrance:'ورودی',left:'قفسه‌های چپ',rear:'قفسه‌های روبه‌رو',right:'قفسه‌های راست'};
 function render(){
  frame=0;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  camera.aspect=w/h;camera.fov=w<h?72:60;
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
  const placements=[];
  for(const row of [1,0,2])for(let s=0;s<shelves.length;s++)for(let column=0;column<3;column++)placements.push([s,row,column]);
  for(let i=0;i<Math.min(placements.length,products.length);i++){
   const p=products[i],[s,row,col]=placements[i];const [sx,sz,theta]=shelfPositions[s];
   const localX=(col-1)*.92, depth=.22, y=[.29,.88,1.48][row],h=.41+(i%3)*.035;
   const c=colors[i%colors.length];const sides=mat(c,.62);
   const texture=productTexture(p,c),face=new T.MeshBasicMaterial({map:texture});
   materials.push(sides,face);
   const mesh=new T.Mesh(boxGeo,[sides,sides,sides,sides,face,sides]);
   mesh.position.set(sx+localX*Math.cos(theta)+depth*Math.sin(theta),y+.052+h/2,sz-localX*Math.sin(theta)+depth*Math.cos(theta));
   mesh.rotation.y=theta;mesh.scale.set(.68,h,.34);mesh.userData.id=p.id;stock.add(mesh);targets.push(mesh);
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
