import * as T from './bargchen-three-0.169.0.min.js';

export function initWalk(canvas,{pick,location,availability,hover=()=>{}}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 const scene=new T.Scene();scene.background=new T.Color('#cabda5');scene.fog=new T.Fog('#cabda5',24,42);
 const camera=new T.PerspectiveCamera(63,1,.055,43);camera.rotation.order='YXZ';
 const room=new T.Group(), inventory=new T.Group();scene.add(room,inventory);
 const PI=Math.PI,TAU=2*PI,R=9.6, N=14,STEP=TAU/N, tiers=[.28,1.06,1.84,2.62];
 const rad=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
 const pigment=(color,roughness=.66,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const glow=color=>new T.MeshBasicMaterial({color});
 const oak=pigment('#b68754'),oakShade=pigment('#61412d'), maple=pigment('#dfb983'),
  cream=pigment('#f4e3c9'), sand=pigment('#c8ac83'), jade=pigment('#205246'), deep=pigment('#102f2a'),
  mint=pigment('#3e745d'), brass=pigment('#c79d58',.31,.53), copper=pigment('#9a6943',.52,.36),
  pebble=pigment('#464744'), jadeInlay=pigment('#234d43'), led=glow('#fff2ce'), ledGold=glow('#ffd793');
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
  ctx.fillStyle=fg;ctx.font='bold 62px Tahoma,Arial,sans-serif';ctx.fillText(title,320,sub?72:96,594);
  if(sub){ctx.direction='ltr';ctx.font='31px Tahoma,Arial,sans-serif';ctx.fillText(sub,320,139,590);}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  tx.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const o=make(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}),x,y,z);
  return tx;
 }
 function batch(root,exclude=new Set()){
  root.updateMatrixWorld(true);const batches=new Map();
  root.traverse(o=>{if(!o.isMesh||o.material.map||exclude.has(o)||o.isInstancedMesh)return;
   const k=o.geometry.uuid+o.material.uuid;
   if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o);
  });
  for(const list of batches.values()){if(list.length<4)continue;
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((o,j)=>m.setMatrixAt(j,o.matrixWorld));m.instanceMatrix.needsUpdate=true;
   list.forEach(o=>o.removeFromParent());root.add(m);
  }
 }
 // The entire floor plan, including the roof ribs, follows the same circular grid.
 const floorCanvas=document.createElement('canvas');floorCanvas.width=floorCanvas.height=768;
 const ctx=floorCanvas.getContext('2d');ctx.fillStyle='#dfceb3';ctx.fillRect(0,0,768,768);
 let seed=81253;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 for(let i=0;i<8000;i++){const a=rand()*768,b=rand()*768,r=.45+rand()*2.2;
  ctx.fillStyle=['#a26e503a','#fbf3dd95','#53624b36','#74583a2e'][i%4];
  ctx.beginPath();ctx.ellipse(a,b,r,r*.49,rand()*TAU,0,TAU);ctx.fill();}
 const floortx=new T.CanvasTexture(floorCanvas);floortx.colorSpace=T.SRGBColorSpace;
 floortx.wrapS=floortx.wrapT=T.RepeatWrapping;floortx.repeat.set(7,7);
 const terrazzo=pigment('#e8dbc1');terrazzo.map=floortx;
 make(room,new T.CircleGeometry(11.45,176),terrazzo,0,-.013,0).rotation.x=-PI/2;
 band(room,jadeInlay,6.35,1.88,.005);
 band(room,brass,5.40,.033,.011);band(room,brass,7.30,.034,.011);
 band(room,copper,9.37,.032,.011);
 band(room,brass,2.23,.035,.01);band(room,brass,3.54,.035,.01);
 for(let i=0;i<72;i++){
  const a=i/72*TAU,[x,z]=rad(a,8.26);
  const marker=box(room,i%6===0?ledGold:brass,x,.016,z,i%6===0?.12:.035,.008,.075);marker.rotation.y=-a;
 }
 const innerwall=new T.MeshStandardMaterial({color:'#dbc8a7',roughness:.88,side:T.BackSide});
 const ceiling=new T.MeshBasicMaterial({color:'#c9ae86',side:T.DoubleSide});
 make(room,new T.CylinderGeometry(11.32,11.32,5.15,112,1,true),innerwall,0,2.52,0);
 make(room,new T.CircleGeometry(11.3,112),ceiling,0,5.07,0).rotation.x=PI/2;
 for(const [r,y,m,t] of [[10.85,4.87,deep,.17],[10.49,4.65,led,.027],[8.1,4.68,oakShade,.10],[7.95,4.60,led,.042],[4.66,4.85,jade,.14],[4.59,4.72,ledGold,.037],[2.12,4.76,brass,.085],[2.03,4.67,led,.028]]){
  crown(room,m,r,t,y);
 }
 for(let i=0;i<56;i++){
  const a=i*TAU/56,[x,z]=rad(a,6.55);
  const o=box(room,i%4===0?oakShade:oak,x,4.91,z,.084,.085,7.8);o.rotation.y=-a;
 }
 for(let i=0;i<28;i++){
  const a=i*TAU/28,[x,z]=rad(a,8.1);disk(room,deep,x,4.66,z,.105,.23);disk(room,led,x,4.53,z,.078,.025);
 }
 // Low central display, so both the arc and the floor stay open for navigation.
 disk(room,deep,0,.088,0,1.82,.17);disk(room,brass,0,.173,0,1.84,.045);
 disk(room,cream,0,.227,0,1.72,.1);disk(room,jade,0,.283,0,1.59,.035);
 crown(room,ledGold,1.70,.022,.28);
 const centerSign=new T.Group();centerSign.position.set(0,.58,-.8);centerSign.rotation.y=0;room.add(centerSign);
 rounded(centerSign,deep,0,0,0,1.13,.37,.09,.055);
 sign(centerSign,'بارچین','ROTUNDA',1,.29,0,0,.055);
 const guides=[
  ['دیجیتال','STUDIO AUDIO',['headphones','speaker']],
  ['خانه و دکور','HOME STUDIO',['lamp','clock','mug']],
  ['مد و اکسسوری','ACCESSORIES',['bag','glasses','bangle']],
  ['منتخب بارچین','BARGCHEN EDIT',['headphones','lamp','bag','mug']],
  ['دکور و روشنایی','LIGHT & FORM',['lamp','clock']],
  ['سبک زندگی','EVERYDAY EDIT',['mug','bangle','glasses']],
  ['تکنولوژی','WIRELESS',['speaker','headphones']]
 ];
 const bays=[];
 for(let i=0;i<N;i++){
  const a=i*STEP,[x,z]=rad(a,R);const g=new T.Group();g.position.set(x,0,z);g.rotation.y=-a;room.add(g);bays.push(g);
  const [title,subtitle]=guides[i%guides.length];
  box(g,deep,0,1.77,-.67,4.22,3.56,.16);
  box(g,jade,0,1.79,-.56,4.04,3.41,.095);
  for(let j=0;j<24;j++)box(g,j%4?oakShade:oak,-1.92+j*.167,1.54,-.473,.034,2.90,.032);
  for(const xx of [-2.08,2.08]){
   box(g,deep,xx,1.82,0,.15,3.65,1.19);box(g,brass,xx,1.87,.612,.028,3.58,.033);
   box(g,led,xx*.95,1.69,.55,.023,2.93,.035);
  }
  for(const y of tiers){
   box(g,oak,0,y,0,4.05,.079,1.12);box(g,brass,0,y,.595,4.03,.026,.034);
   box(g,led,0,y-.046,.36,3.89,.018,.036);
   for(const xb of [-1.25,0,1.25]){
    const gg=rounded(g,deep,xb,y+.005,.619,.65,.089,.045,.02);gg.rotation.x=-.14;
   }
  }
  box(g,oakShade,0,.097,.40,4.08,.18,.35);box(g,brass,0,.135,.585,4.08,.021,.022);
  rounded(g,deep,0,3.47,.22,4.11,.43,.70,.11);
  box(g,ledGold,0,3.23,.54,3.98,.028,.026);
  sign(g,title,subtitle,2.05,.35,0,3.49,.582);
  const [ax,az]=rad(a+STEP/2,10.43),arch=new T.Group();arch.position.set(ax,0,az);arch.rotation.y=-(a+STEP/2);room.add(arch);
  box(arch,oakShade,0,2.15,0,.25,4.3,.46);box(arch,brass,0,2.32,.236,.05,3.42,.033);
  box(arch,led,0,2.26,.265,.022,2.43,.017);
 }
 // Plant leaves, information kiosk and boutique fixtures.
 const leaves=[pigment('#526f3c'),pigment('#3e7145'),pigment('#74935a')];
 const plantGeo=new T.CylinderGeometry(.31,.22,.50,18),soilGeo=new T.CylinderGeometry(.278,.278,.023,18);
 for(const a of [.23,.23+PI/2,.23+PI,.23+3*PI/2]){
  const [x,z]=rad(a,8.36);make(room,plantGeo,cream,x,.26,z);make(room,soilGeo,pebble,x,.515,z);
  for(let i=0;i<16;i++){const b=i*2.39,r=.13+(i%6)*.031;
   const o=ball(room,leaves[i%3],x+Math.cos(b)*r,.63+i*.041,z+Math.sin(b)*r,.076,.24,.036);o.rotation.set(.57*Math.sin(b),b,.61*Math.cos(b));}
 }
 const counter=new T.Group();const [cx,cz]=rad(-2.72,8.2);counter.position.set(cx,0,cz);counter.rotation.y=2.72;room.add(counter);
 rounded(counter,jade,0,.53,0,1.67,1.02,.52,.085);rounded(counter,cream,0,1.04,0,1.76,.10,.64,.04);
 for(let j=0;j<17;j++)box(counter,maple,-.74+j*.093,.48,.276,.022,.82,.022);
 sign(counter,'راهنمای خرید','INFORMATION',1.09,.21,0,.76,.304);box(counter,pebble,.46,1.15,.048,.29,.12,.17);
 batch(room);
 const hemi=new T.HemisphereLight('#fff2d6','#a59681',2.45);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff0d6',2.1);sun.position.set(3,8,5);scene.add(sun);
 const fill=new T.DirectionalLight('#d5fff2',1.03);fill.position.set(-5,5,-5);scene.add(fill);
 // Catalog silhouettes, dimensions and materials follow the existing eight product types.
 // These are interactive 3D representations, not photography or an assertion of exact manufacturing specs.
 const ink=pigment('#29372e',.53), green=pigment('#477863',.54), sewn=pigment('#946344',.81), tan=pigment('#b7835a',.77),
  black=pigment('#182722',.68), walnut=pigment('#6c4938',.72), porcelain=pigment('#c9a48f',.28),
  coffee=pigment('#4a3429'), lightface=pigment('#fff2d8',.55), blue=pigment('#466575',.61),
  lens=new T.MeshStandardMaterial({color:'#524339',roughness:.23,metalness:.18,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide}),
  brassPolished=pigment('#d8aa60',.26,.58);
 const knob=(g,m,x,y,z,r,h)=>{const o=disk(g,m,x,y,z,r,h);o.rotation.x=PI/2;return o;};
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
    disk(g,porcelain,0,.038,0,.109,.029);disk(g,coffee,0,.21,0,.112,.012);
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
    const p=allowed[(t+j)%allowed.length]??products[(b*3+j+t)%products.length];
    const x=(j-1)*1.25,y=tiers[t]+.043,z=.20;
    const product=model(p.model);product.position.set(x,y,z);product.rotation.y=(j-1)*.075;
    product.scale.setScalar(1.13+((b+t+j)%3)*.07);g.add(product);
    const hit=make(g,hitGeo,targetMat,x,y+.235,z);hit.userData.id=p.id;targets.push(hit);
    shelfPick.get(p.id).push({bay:b,tier:t});
    const key=p.id;
    if(!price[key]){
     const can=document.createElement('canvas');can.width=384;can.height=66;const c=can.getContext('2d');
     c.fillStyle='#263e35';c.fillRect(0,0,384,66);c.fillStyle='#fff0cb';c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
     c.font='bold 29px Tahoma,Arial';c.fillText(p.price.toLocaleString('fa-IR')+' تومان',192,33);
     const texture=new T.CanvasTexture(can);texture.colorSpace=T.SRGBColorSpace;price[key]=new T.MeshBasicMaterial({map:texture});priceMaps.push(texture);
    }
    const label=make(g,priceGeo,price[key],x,tiers[t]+.006,.647);label.rotation.x=-.14;
   }
  }
  const plinth=new T.Group();plinth.position.set(0,.315,0);inventory.add(plinth);
  for(let j=0;j<3;j++){const p=products[[0,2,6][j]]??products[j];const x=(j-1)*.69;
   const o=model(p.model);o.position.set(x,.004,0);o.scale.setScalar(1.28);plinth.add(o);
   const hit=make(plinth,hitGeo,targetMat,x,.25,0,.85,1.07,1);hit.userData.id=p.id;targets.push(hit);}
  batch(inventory,new Set(targets));tick();
 }
 const priceGeo=new T.PlaneGeometry(.55,.073);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const stops={entrance:{bay:-1,tier:1},left:{bay:1,tier:1},rear:{bay:0,tier:1},right:{bay:9,tier:1},upper:{bay:2,tier:3}};
 let frame=0,x=0,z=7.6,y=1.93,yaw=0,pitch=-.057,zoom=59,activeBay=0;
 let orbitAngle=0;
 function currentTier(){return y<1.17?0:y<1.96?1:y<2.66?2:3;}
 function nearestHeading(){
  const vx=x-Math.sin(yaw)*4.5,vz=z-Math.cos(yaw)*4.5;
  if(Math.hypot(vx,vz)>1.2)activeBay=(Math.round(Math.atan2(vx,-vz)/STEP)+N)%N;
  return activeBay;
 }
 function observe(label){
  const tier=currentTier();const zone=label??guides[nearestHeading()%guides.length][0];
  location({zone,height:y,tier,angle:yaw,bay:activeBay});
 }
 let w0=0,h0=0;
 function render(){frame=0;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(w!==w0||h!==h0){renderer.setSize(w,h,false);w0=w;h0=h;}
  camera.aspect=w/h;camera.fov=zoom+(w<h?13:0);camera.updateProjectionMatrix();
  camera.position.set(x,y,z);camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);
 }
 function tick(){if(!frame)frame=requestAnimationFrame(render);}
 const resize=new ResizeObserver(tick);resize.observe(canvas);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();availability('نمای زنده قطع شد. می‌تونی به حالت سبک برگردی.',true);});
 canvas.addEventListener('webglcontextrestored',tick);
 function move(dir,amount=1){
  const travel=.53*amount,turn=.20*amount;
  if(dir==='left'||dir==='right')yaw+=(dir==='left'?turn:-turn);
  else if(dir==='up'||dir==='down')y=clamp(y+(dir==='up'?.26:-.26)*amount,.65,3.89);
  else if(dir==='closer'||dir==='wider')zoom=clamp(zoom+(dir==='closer'?-6:6)*amount,31,76);
  else if(dir==='look-up'||dir==='look-down')pitch=clamp(pitch+(dir==='look-up'?.15:-.15)*amount,-1.14,1.16);
  else {
   const d=(dir==='back'||dir==='strafeleft'?-1:1)*travel;
   let nx=x,nz=z;
   if(dir.startsWith('strafe')){nx+=Math.cos(yaw)*d;nz-=Math.sin(yaw)*d;}
   else if(dir==='forward'||dir==='back'){nx-=Math.sin(yaw)*d;nz-=Math.cos(yaw)*d;}
   const r=Math.hypot(nx,nz);
   if(r>8.38){nx*=8.38/r;nz*=8.38/r;}
   if(Math.hypot(nx,nz)>=1.90||y>2.65||Math.hypot(x,z)<1.9){x=nx;z=nz;}
  }
  observe();tick();
 }
 function lookAtBay(n,t=1){
  n=(n+N)%N;t=clamp(Number(t),0,3);activeBay=n;orbitAngle=n*STEP;
  [x,z]=rad(orbitAngle,6.91);yaw=-orbitAngle;
  y=[.79,1.54,2.27,3.04][t];pitch=-.034;zoom=51;observe(guides[n%guides.length][0]);tick();
 }
 function station(n){
  const s=stops[n];if(!s)return;
  if(s.bay<0){x=0;z=7.64;y=1.94;yaw=0;pitch=-.041;zoom=59;activeBay=0;observe('نمای کامل سالن');tick();}
  else lookAtBay(s.bay,s.tier);
 }
 function tier(n){lookAtBay(nearestHeading(),n);}
 function hunt(id){
  const spots=shelfPick.get(id);if(!spots?.length)return;
  const nearest=nearestHeading();
  const score=s=>Math.min((s.bay-nearest+N)%N,(nearest-s.bay+N)%N)*2+Math.abs(s.tier-currentTier());
  const best=spots.reduce((a,b)=>score(a)<=score(b)?a:b);lookAtBay(best.bay,best.tier);
 }
 function circle(d){lookAtBay(nearestHeading()+d,currentTier());}
 const bind={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'strafeleft',d:'straferight',r:'up',f:'down',PageUp:'up',PageDown:'down',q:'look-up',e:'look-down',z:'closer',x:'wider'};
 canvas.addEventListener('keydown',event=>{const key=event.key.length===1?event.key.toLowerCase():event.key;const dir=bind[key];if(!dir)return;event.preventDefault();move(dir,event.repeat?.61:1);});
 canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas)return;e.preventDefault();move(e.deltaY<0?'closer':'wider',.65);},{passive:false});
 const ray=new T.Raycaster();let down=null,pointAt=0,hoverId=null;
 function hitAt(ev){
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height)*2+1),camera);
  const hit=ray.intersectObjects(targets,false)[0];return hit?.distance<19?hit.object.userData.id:null;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0&&e.pointerType==='mouse')return;canvas.focus({preventScroll:true});
  down={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,changed:false};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!down){
   if(e.pointerType!=='mouse'||e.timeStamp-pointAt<55)return;pointAt=e.timeStamp;
   const id=hitAt(e);if(id!==hoverId){hoverId=id;canvas.style.cursor=id?'pointer':'';hover(productsById.get(id)??null);}return;
  }
  if(e.pointerId!==down.id)return;
  if(Math.abs(e.clientX-down.startX)+Math.abs(e.clientY-down.startY)>5)down.changed=true;
  if(down.changed){yaw+=(e.clientX-down.x)*.0045;pitch=clamp(pitch+(e.clientY-down.y)*.0035,-1.14,1.16);tick();}
  down.x=e.clientX;down.y=e.clientY;
 });
 canvas.addEventListener('pointerup',e=>{if(down&&!down.changed){const id=hitAt(e);if(id!=null)pick(id);}if(down?.changed)observe();down=null;});
 canvas.addEventListener('pointerleave',()=>{if(!down){hoverId=null;hover(null);canvas.style.cursor='';}});
 canvas.addEventListener('pointercancel',()=>{down=null;});
 station('entrance');return{setProducts,move,station,tier,circle,hunt,draw:tick};
}
