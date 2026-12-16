const root=document.querySelector('#bf-hero');
if(root)boot(root);
function boot(root){
 const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
 const stage=q('#bf-stage'), canvasHost=q('#bf-canvas'), fallback=q('#bf-fallback'), tip=q('#bf-tip');
 const controls=[...qa('[data-bf-color]'),q('#bf-finish'),q('#bf-explode'),q('#bf-rotate')];
 const catalog={headphones:{id:1,title:'هدفون',label:'نمای هدفون استودیویی بارچین',code:'AUDIO / HEADSET'},speaker:{id:7,title:'اسپیکر',label:'نمای اسپیکر بلوتوثی بارچین',code:'AUDIO / SPEAKER'},lamp:{id:3,title:'چراغ',label:'نمای چراغ رومیزی بارچین',code:'LIVING / DESK LAMP'},mug:{id:4,title:'ماگ',label:'نمای ماگ سرامیکی بارچین',code:'EVERYDAY / CERAMIC MUG'}};
 const colorway={green:0x527765,orange:0xe66a38,white:0xd9d3ba};
 let key='headphones', shade='green', metal=false, split=false, initialized=false;
 let visual=null; controls.forEach(b=>b.disabled=true);
 const setPressed=(nodes,attr,val)=>nodes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===val)));
 qa('[data-bf-product]').forEach(b=>b.onclick=()=>{
  key=b.dataset.bfProduct;setPressed(qa('[data-bf-product]'),'bfProduct',key);
  q('#bf-add').textContent='افزودن '+catalog[key].title+' به سبد';
  q('#bf-hud-name').textContent=catalog[key].code;fallback.src='/bargchen-item-'+key+'.webp';fallback.alt=catalog[key].label;
  split=false;q('#bf-explode').setAttribute('aria-pressed','false');q('#bf-explode').textContent='باز کردن قطعات';
  visual?.select(key);
 });
 qa('[data-bf-color]').forEach(b=>b.onclick=()=>{shade=b.dataset.bfColor;setPressed(qa('[data-bf-color]'),'bfColor',shade);visual?.style(colorway[shade],metal)});
 q('#bf-finish').onclick=()=>{metal=!metal;q('#bf-finish').setAttribute('aria-pressed',String(metal));q('#bf-finish').textContent=metal?'پرداخت: براق':'پرداخت: مات';visual?.style(colorway[shade],metal)};
 q('#bf-explode').onclick=()=>{split=!split;q('#bf-explode').setAttribute('aria-pressed',String(split));q('#bf-explode').textContent=split?'جمع کردن قطعات':'باز کردن قطعات';visual?.frame()};
 q('#bf-rotate').onclick=()=>visual?.rotate();
 q('#bf-add').onclick=()=>{if(typeof window.add==='function')window.add(catalog[key].id);else location.hash='products'};
 const showFallback=()=>{stage.classList.remove('bf-ready');controls.forEach(b=>b.disabled=true);tip.textContent='نمای تصویری · نمایش سه‌بعدی روی این مرورگر در دسترس نیست'};
 const start=async()=>{if(initialized)return;initialized=true;
  try{const T=await import('./bargchen-three-0.169.0.min.js');visual=createBargchenViewer(T,{stage,canvasHost,tip,showFallback,color:colorway[shade],getSplit:()=>split}); visual.select(key); stage.classList.add('bf-ready'); controls.forEach(b=>b.disabled=false);}
  catch{showFallback();}
 };
 if('IntersectionObserver' in window){const obs=new IntersectionObserver(([e])=>{if(e.isIntersecting){obs.disconnect();start()}},{rootMargin:'100px'});obs.observe(stage)}else start();
}

export function createBargchenViewer(T,{stage,canvasHost,tip=null,showFallback=()=>{},color=0x527765,getSplit=()=>false,showcase=false,onFrame=()=>{}}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,50);camera.position.set(0,.15,8.35);camera.lookAt(0,0,0);
  let renderer;
  const probe=document.createElement('canvas'), gl=probe.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(gl){renderer=new T.WebGLRenderer({canvas:probe,context:gl,antialias:true,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;}
  else {renderer=software(T);if(tip)tip.textContent='نمای سبک سه‌بعدی · با موس یا لمس بچرخان'}
  canvasHost.append(renderer.domElement);
  canvasHost.tabIndex=0;canvasHost.setAttribute('aria-hidden','false');canvasHost.setAttribute('role','group');canvasHost.setAttribute('aria-label','نمای سه‌بعدی تعاملی؛ با کلیدهای جهت چپ و راست بچرخانید');
  renderer.domElement.addEventListener('webglcontextlost',showFallback);
  scene.add(new T.HemisphereLight(0xffefd7,0x40564c,2.4));
  for (const [c,p,i] of [[0xffeed3,[3,4,5],4],[0xc1f2e7,[-4,2,-3],3],[0xf6995f,[2,-3,1],1.2]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l);}
  const object=new T.Group();scene.add(object);
  const outer=new T.MeshStandardMaterial({color,roughness:.72,metalness:.18});
  const dark=new T.MeshStandardMaterial({color:0x1e211c,roughness:.83});
  const pad=new T.MeshStandardMaterial({color:0x303c34,roughness:.85});
  const ring=new T.MeshStandardMaterial({color:0xb29059,metalness:.55,roughness:.35});
  const cone=new T.MeshStandardMaterial({color:0x465b50,roughness:.52});
  const accent=new T.MeshStandardMaterial({color:0xe0ce91,metalness:.3,roughness:.32});
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const mesh=(g,m,p)=>{const a=new T.Mesh(g,m);if(p)a.position.copy(p);return a;};
  const curve=(r,a,b)=>{const points=[];for(let i=0;i<=36;i++){const t=a+(b-a)*i/36;points.push(v(Math.cos(t)*r,.12+Math.sin(t)*r,0))}return new T.CatmullRomCurve3(points)};
  const tube=(r,a,b,w,m)=>mesh(new T.TubeGeometry(curve(r,a,b),44,w,12,false),m);
  function cyl(r1,r2,d,mat,p){const a=mesh(new T.CylinderGeometry(r1,r2,d,36,1),mat,p);a.rotation.x=Math.PI/2;return a}
  const tor=(r,w,m,p)=>mesh(new T.TorusGeometry(r,w,12,52),m,p);
  let pieces=[],yaw=-.4,pitch=.12,flow=0,raf=0,prev=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let motion=false, phase=0, prevPaint=-1000;
  reduced.addEventListener?.('change',()=>frame());
  function part(g,x,y,z,offset){g.position.set(x,y,z);object.add(g);pieces.push({g,base:v(x,y,z),offset});}
  function headset(){
   const arc=new T.Group();arc.add(tube(1.03,-.03,Math.PI+.03,.115,outer),tube(.9,.25,Math.PI-.25,.105,pad),tube(1.095,.20,Math.PI-.20,.022,ring));
   for(const s of [-1,1]){const rod=mesh(new T.CapsuleGeometry(.064,.42,5,12),ring,v(s*1.03,-.04,0));rod.rotation.z=s*.12;arc.add(rod);}
   part(arc,0,.1,0,v(0,.40,0));
   for(const s of [-1,1]){
    const c=new T.Group();
    const base=cyl(.41,.44,.28,outer);base.scale.set(.87,1.08,1);c.add(base);
    const edge=tor(.42,.027,ring,v(0,0,.14));edge.scale.set(.87,1.08,1);c.add(edge);
    const face=cyl(.365,.39,.052,cone,v(0,0,.155));c.add(face);
    const centre=cyl(.115,.12,.026,ring,v(0,0,.19));c.add(centre);
    for(let i=0;i<(showcase?8:20);i++){const a=i/(showcase?8:20)*Math.PI*2;c.add(mesh(new T.SphereGeometry(.014,6,6),dark,v(Math.cos(a)*.27,Math.sin(a)*.29,.19)));}
    c.rotation.y=s*.27;c.rotation.z=s*.1;part(c,s*.83,-.47,0,v(s*.25,-.11,0));
    const cushion=new T.Group();const rim=tor(.335,.092,pad);rim.scale.set(.88,1.12,1);cushion.add(rim);
    const seam=tor(.374,.009,cone,v(0,0,.041));seam.scale.set(.87,1.08,1);cushion.add(seam);
    cushion.rotation.copy(c.rotation);part(cushion,s*.83,-.47,.177,v(s*.59,-.34,.40));
   }
  }
  const rounded=(w,h,r)=>{const x=-w/2,y=-h/2,s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
  const panel=(w,h,r,d,b,m)=>{const g=new T.ExtrudeGeometry(rounded(w,h,r),{depth:d,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:3,steps:1,curveSegments:9});g.translate(0,0,-d/2);return mesh(g,m)};
  function speaker(){
   const box=new T.Group();box.add(panel(1.51,2.19,.25,.59,.08,outer));
   for(const s of [-1,1])box.add(mesh(new T.BoxGeometry(.37,.105,.35),dark,v(s*.42,-1.16,0)));
   for(let i=-1;i<=1;i++)box.add(mesh(new T.CapsuleGeometry(.05,.11,4,9),ring,v(i*.21,1.10,.01)));
   part(box,0,0,-.12,v(-.40,0,-.20));
   const baffle=new T.Group();baffle.add(panel(1.31,1.96,.19,.09,.04,dark));
   for(const [y,r] of [[-.35,.455],[.53,.235]]){baffle.add(tor(r,.039,ring,v(0,y,.10)),cyl(r*.88,r*.93,.07,cone,v(0,y,.10)),cyl(r*.31,r*.37,.09,dark,v(0,y,.14)),tor(r*.66,.011,accent,v(0,y,.146)));}
   part(baffle,0,0,.25,v(.18,0,.22));
   const fascia=new T.Group();fascia.add(tor(.47,.018,outer,v(0,-.35,0)),tor(.25,.017,outer,v(0,.53,0)));
   part(fascia,0,0,.42,v(.70,.06,.36));
  }
  const upright=(r1,r2,h,m,p)=>mesh(new T.CylinderGeometry(r1,r2,h,32),m,p);
  const turned=(profile,m)=>mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),40),m);
  function lamp(){
   const base=new T.Group();
   base.add(upright(.53,.58,.13,outer,v(0,-1.16,0)),upright(.53,.53,.045,ring,v(0,-1.08,0)));
   base.add(upright(.07,.08,1.36,ring,v(0,-.38,0)),upright(.12,.15,.13,outer,v(0,-1.01,0)));
   part(base,0,0,0,v(0,-.37,0));
   const shade=new T.Group();
   shade.add(turned([[.38,1.17],[.4,1.16],[.53,.91],[.78,.41],[.76,.36],[.74,.405],[.49,.89],[.36,1.14]],outer));
   shade.add(upright(.38,.39,.04,ring,v(0,1.17,0)));
   part(shade,0,0,0,v(-.40,.23,.18));
   const light=new T.Group();
   light.add(upright(.10,.10,.20,dark,v(0,.37,0)),mesh(new T.SphereGeometry(.214,20,14),accent,v(0,.22,0)));
   part(light,0,0,0,v(.57,-.13,.14));
  }
  function mug(){
   const vessel=new T.Group();
   vessel.add(turned([[0,-.76],[.55,-.76],[.61,-.72],[.64,-.64],[.72,.59],[.714,.69],[.68,.73],[.635,.70],[.629,.60],[.565,-.53],[.53,-.61],[0,-.61]],outer));
   part(vessel,-.16,0,0,v(-.26,0,0));
   const handle=new T.Group();
   const curve=new T.CatmullRomCurve3([v(.51,.45,0),v(.88,.52,0),v(1.09,.24,0),v(1.01,-.21,0),v(.76,-.38,0),v(.46,-.38,0)]);
   handle.add(mesh(new T.TubeGeometry(curve,24,.10,10,false),outer));
   part(handle,0,0,0,v(.52,.17,.13));
  }
  const material=(c,metalness=.1,roughness=.54)=>new T.MeshStandardMaterial({color:c,metalness,roughness});
  const gold=material(0xb7924d,.46,.32), strap=material(0x926144,.06,.65), cream=material(0xf6e6c6,.08,.51), dialInk=material(0x203a43,.12,.43);
  const pathTube=(pts,r,m)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,r,8,false),m);
  function bag(){
   const g=new T.Group();
   g.add(panel(2.07,1.43,.30,.55,.10,outer),panel(1.81,1.12,.25,.06,.035,outer));
   g.children[1].position.z=.34;
   const flap=panel(1.86,.52,.19,.09,.04,strap);flap.position.set(0,.27,.39);g.add(flap);
   const handles=[-.16,.19];
   for(const z of handles)g.add(pathTube([v(-.40,.62,z),v(-.35,1.05,z),v(0,1.17,z),v(.35,1.05,z),v(.40,.62,z)],.063,strap));
   const clasp=panel(.25,.23,.05,.07,.018,gold);clasp.position.set(0,.02,.46);g.add(clasp);
   for(const x of [-.42,.42]){const tab=panel(.17,.30,.06,.075,.016,strap);tab.position.set(x,.54,.39);g.add(tab)}
   part(g,0,-.12,0,v());
  }
  function glasses(){
   const g=new T.Group(),lens=material(0x344653,.30,.25);
   for(const side of [-1,1]){
    const frame=panel(.86,.61,.23,.085,.045,outer);
    frame.position.set(side*.58,0,.33);frame.rotation.y=side*.16;g.add(frame);
    const glass=panel(.71,.47,.18,.034,.026,lens);glass.position.set(side*.58,-.005,.42);glass.rotation.y=side*.16;g.add(glass);
    const x=side*1.04;
    g.add(pathTube([v(x,.13,.33),v(x,.14,-.27),v(x*.98,.12,-.60),v(x*.81,-.12,-.95)],.049,outer));
    const joint=panel(.12,.15,.035,.075,.008,gold);joint.position.set(x,.12,.355);g.add(joint);
   }
   g.add(pathTube([v(-.18,.03,.35),v(0,.145,.42),v(.18,.03,.35)],.046,gold));
   part(g,0,-.03,.12,v());
  }
  function clock(){
   const g=new T.Group();
   g.add(cyl(1.04,1.06,.24,outer,v(0,.12,-.06)),cyl(.96,.96,.04,cream,v(0,.12,.075)),tor(1,.044,gold,v(0,.12,.095)));
   for(let j=0;j<12;j++){const a=j*Math.PI/6,mark=mesh(new T.BoxGeometry(.035,j%3===0?.12:.079,.024),dialInk,v(Math.sin(a)*.80,.12+Math.cos(a)*.80,.112));mark.rotation.z=-a;g.add(mark);}
   for(const [a,d] of [[-.8,.46],[.82,.64]]){const hand=mesh(new T.BoxGeometry(.034,d,.026),dialInk,v(-Math.sin(a)*d*.34,.12+Math.cos(a)*d*.34,.139));hand.rotation.z=a;g.add(hand);}
   g.add(cyl(.071,.07,.05,gold,v(0,.12,.14)));
   for(const x of [-.53,.53]){const foot=panel(.34,.18,.07,.34,.03,outer);foot.position.set(x,-.95,-.04);g.add(foot);}
   part(g,0,0,0,v());
  }
  function bangle(){
   const g=new T.Group(),metal=material(0xd0a551,.66,.28),gem=material(0xf0f0d7,.42,.23);
   for(const z of [-.058,.056])g.add(tor(.78,.067,metal,v(0,0,z)));
   for(let i=0;i<13;i++){const a=i/13*Math.PI*2;g.add(mesh(new T.SphereGeometry(.104,10,7),i%4?gem:metal,v(Math.cos(a)*.78,Math.sin(a)*.78,.094)));}
   g.rotation.x=-.24;g.rotation.z=-.09;part(g,0,0,0,v());
  }
  function frame(){if(!raf)raf=requestAnimationFrame(draw)}
  function draw(now){
   raf=0;const dt=Math.min(.05,(now-(prev||now))/1000);prev=now;
   const auto=motion&&!reduced.matches&&!pt;
   if(auto&&now-prevPaint<(gl?32:75)){frame();return;}
   prevPaint=now;
   if(auto)phase+=gl?.017:.038;
   const dest=getSplit()?1:0;flow=reduced.matches?dest:flow+(dest-flow)*Math.min(1,dt*11+.014);
   for(const p of pieces)p.g.position.copy(p.base).addScaledVector(p.offset,flow);
   object.position.y=showcase?.025*Math.sin(phase*1.6):0;
   object.rotation.set(pitch, yaw+(showcase?Math.sin(phase)*.43:0),-.035);
   renderer.render(scene,camera);onFrame();
   if(auto||Math.abs(dest-flow)>.004)frame();
  }
  let pt=null,lastW=0,lastH=0;
  const sizing=()=>{const {clientWidth:w,clientHeight:h}=canvasHost;if(!w||!h||(lastW===w&&lastH===h))return;lastW=w;lastH=h;prevPaint=-1000;camera.aspect=w/h;
   camera.position.z=showcase?(camera.aspect<1.10?6.7:5.8):(camera.aspect<1.16?9.65:8.35);
   camera.updateProjectionMatrix();renderer.setSize(showcase&&!gl?Math.min(w,640):w,showcase&&!gl?Math.min(w,640)*h/w:h,false);frame();
  };
  new ResizeObserver(sizing).observe(canvasHost);sizing();
  canvasHost.addEventListener('pointerdown',e=>{if(showcase&&e.pointerType!=='mouse')return;pt={x:e.clientX,y:e.clientY,id:e.pointerId};canvasHost.setPointerCapture(e.pointerId)});
  canvasHost.addEventListener('pointermove',e=>{if(!pt||pt.id!==e.pointerId)return;yaw+=(e.clientX-pt.x)*.011;pitch=Math.max(-.71,Math.min(.72,pitch+(e.clientY-pt.y)*.007));pt.x=e.clientX;pt.y=e.clientY;frame()});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvasHost.addEventListener(name,()=>{pt=null;frame()});
  canvasHost.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();yaw+=e.key==='ArrowRight'?.25:-.25;frame()});
  return {frame,sizing,move(on){motion=on;frame();},rotate(){yaw+=Math.PI/4;frame();},
   style(c,metal){outer.color.setHex(c);outer.roughness=metal?.24:.72;outer.metalness=metal?.57:.18;frame();},
   select(k){object.traverse(e=>e.geometry?.dispose());object.clear();pieces=[];flow=0;phase=0;prevPaint=-1000;
    yaw=showcase?({glasses:.22,clock:-.22,bag:-.37,mug:-.55}[k]??-.34):-.4;
    pitch=showcase?({glasses:.20,clock:.03}[k]??.11):.12;
    object.scale.setScalar(showcase?({headphones:1.04,glasses:1.22,mug:1.08,bangle:1.17}[k]??.97):1);
    ({speaker,headphones:headset,lamp,mug,bag,clock,glasses,bangle}[k]||headset)();frame();
   }
  };
 }

// CPU renderer uses the same moving mesh geometry when graphics acceleration is unavailable.
function software(T){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:true});
 if(!ctx)throw new Error('Canvas unavailable');
 const world=new T.Vector3(),vp=new T.Matrix4(),mat=new T.Matrix4(),normalM=new T.Matrix3(),normal=new T.Vector3(),light=new T.Vector3(-.25,.65,.7).normalize();
 let w=1,h=1;
 return {domElement,setSize(x,y){w=Math.max(1,Math.floor(x));h=Math.max(1,Math.floor(y));domElement.width=w;domElement.height=h},
 render(scene,camera){
  ctx.clearRect(0,0,w,h);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const out=[];
  scene.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index,
   cols=m.material.color.getHex(),R=cols>>16&255,G=cols>>8&255,B=cols&255;
   mat.multiplyMatrices(vp,m.matrixWorld);normalM.getNormalMatrix(m.matrixWorld);
   const proj=new Float32Array(p.count*3);
   for(let j=0;j<p.count;j++){world.fromBufferAttribute(p,j).applyMatrix4(mat);proj[j*3]=(world.x*.5+.5)*w;proj[j*3+1]=(.5-world.y*.5)*h;proj[j*3+2]=world.z;}
   const stride=1, len=ix?ix.count:p.count;
   for(let j=0;j+2<len;j+=3*stride){
    const ai=ix?ix.getX(j):j, bi=ix?ix.getX(j+1):j+1, ci=ix?ix.getX(j+2):j+2;
    const a=ai*3,b=bi*3,c=ci*3, ax=proj[a],ay=proj[a+1],bx=proj[b],by=proj[b+1],cx=proj[c],cy=proj[c+1];
    if((bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>=-.014)continue;
    const d=n?Math.max(0,normal.fromBufferAttribute(n,ai).applyNormalMatrix(normalM).dot(light)):0.6;
    const k=.48+d*.65, spec=(m.material.metalness||0)*Math.pow(d,8)*95;
    out.push([ax,ay,bx,by,cx,cy,proj[a+2]+proj[b+2]+proj[c+2],((Math.min(R*k+spec,255)|0)<<16)|((Math.min(G*k+spec,255)|0)<<8)|(Math.min(B*k+spec,255)|0)]);
   }
  });
  out.sort((a,b)=>b[6]-a[6]);
  ctx.lineWidth=.46;
  for(const [a,b,c,d,e,f,,color] of out){
   const code='#'+color.toString(16).padStart(6,'0');
   ctx.fillStyle=ctx.strokeStyle=code;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineTo(e,f);ctx.closePath();ctx.fill();ctx.stroke();
  }
 }};
}
