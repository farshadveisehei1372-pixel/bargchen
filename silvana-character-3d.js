import * as T from './bargchen-three-0.169.0.min.js';
const PI=Math.PI,TAU=PI*2;
const vector=(x,y,z)=>new T.Vector3(x,y,z);
const normal=(x)=>Math.max(0,Math.min(1,x));
const bell=(x,y,sx,sy)=>Math.exp(-((x/sx)**2+(y/sy)**2));
const sign=x=>x<0?-1:1;
const palette=(color,roughness=.66,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const sphere=new T.SphereGeometry(1,28,21), small=new T.SphereGeometry(1,14,10);
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
}
function ell(parent,mat,x,y,z,sx,sy,sz,geo=sphere){
 const o=mesh(parent,geo,mat,x,y,z);o.scale.set(sx,sy,sz);return o;
}
function curve(parent,points,r,mat,sides=7,segments=22){
 const c=new T.CatmullRomCurve3(points.map(v=>Array.isArray(v)?vector(...v):v));
 return mesh(parent,new T.TubeGeometry(c,segments,r,sides,false),mat);
}
function surface(rows,cols,position,color){
 const pos=[],col=[],idx=[];const uv=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const u=j/cols,v=i/rows,xyz=position(u,v);pos.push(...xyz);uv.push(u,v);
  if(color){const p=color(u,v,xyz);col.push(p.r,p.g,p.b);}
 }
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(color)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 const nn=g.attributes.normal;
 for(let i=0;i<=rows;i++){
  const a=i*(cols+1),b=a+cols;
  if((pos[a*3]-pos[b*3])**2+(pos[a*3+1]-pos[b*3+1])**2+(pos[a*3+2]-pos[b*3+2])**2>1e-12)continue;
  const n=vector(nn.getX(a)+nn.getX(b),nn.getY(a)+nn.getY(b),nn.getZ(a)+nn.getZ(b)).normalize();
  nn.setXYZ(a,n.x,n.y,n.z);nn.setXYZ(b,n.x,n.y,n.z);
 }
 return g;
}
function at(rings,v){
 const n=rings.length-1, i=Math.min(n-1,Math.floor(v*n)), sub=v*n-i;
 // Locally smooth interpolation without ballooning the extremes.
 const left=rings[Math.max(0,i-1)],a=rings[i],b=rings[i+1],right=rings[Math.min(n,i+2)];
 return a.map((q,k)=>{
  if(k===0)return q+(b[k]-q)*sub;
  const d0=(b[k]-left[k])*.5,d1=(right[k]-q)*.5,t=sub,t2=t*t,t3=t2*t;
  const val=(2*t3-3*t2+1)*q+(t3-2*t2+t)*d0+(-2*t3+3*t2)*b[k]+(t3-t2)*d1;
  return val;
 });
}
function loft(parent,rings,mat,rows=28,cols=40){
 return mesh(parent,surface(rows,cols,(u,v)=>{
  const [y,rx,rz,zc=0,xc=0]=at(rings,v),a=u*TAU;
  return [xc+Math.sin(a)*rx,y,zc+Math.cos(a)*rz];
 }),mat);
}
function panel3(parent,verts,mat){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));
 const idx=T.ShapeUtils.triangulateShape(verts.map(([x,y])=>new T.Vector2(x,y)),[]).flat();g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,mat);
}
const headR=[
 [0,.001,.005,.028],[.015,.036,.042,.022],[.036,.054,.058,.020],[.068,.067,.071,.015],
 [.102,.076,.078,.009],[.139,.082,.087,.004],[.176,.083,.088,0],
 [.210,.080,.088,-.003],[.238,.073,.080,-.006],[.266,.048,.060,-.008],[.280,.001,.005,-.009]
];
function facePoint(a,h){
 const [y,rx,rz,zc]=at(headR,h),c=Math.cos(a),x=Math.sin(a)*rx;
 let z=zc+c*rz;
 if(c>0){
  z+=c**2*(.015*bell(Math.abs(x)-.048,y-.126,.025,.040)+
   .010*bell(x,y-.064,.040,.036)+.011*bell(x,y-.106,.034,.024)
   -.006*bell(Math.abs(x)-.037,y-.172,.020,.023)+
   .008*bell(x,y-.155,.016,.040)+.017*bell(x,y-.135,.017,.021)+.007*bell(x,y-.117,.013,.010));
 }
 return [x,y,z];
}
const ss=(a,b,t)=>{let f=normal((t-a)/(b-a));return f*f*(3-2*f);};
function anatomyHeight(y){
 for(let i=0;i<headR.length-1;i++){
  const a=headR[i][0],b=headR[i+1][0];if(y<=b)return (i+normal((y-a)/(b-a)))/(headR.length-1);
 }
 return 1;
}
function faceDepth(x,y){const t=anatomyHeight(y),ring=at(headR,t);return facePoint(Math.asin(Math.max(-.99,Math.min(.99,x/Math.max(.001,ring[1])))),t)[2];}
const swept=(a,v)=>{
 const front=Math.max(0,Math.cos(a)), side=Math.sin(a);
 const cutoff=.214+.094*front**4+.025*side*front;
 const angle=.07+(cutoff-.07)*v; // theta directly spans the crown to the hairline below.
 const f=.31+(1-front)**.73*1.41+.32*side*front;
 const polar=.037+(1.01+f-.037-.35*front**2)*v,rx=.098+.004*v,rz=.108+.004*v;
 const taper=1-.065*Math.sin(a*2-.5)*v;
 const x=Math.sin(a)*Math.sin(polar)*rx*taper - .006*(1-v);
 const y=.174+Math.cos(polar)*.128-(1-front)**1.4*.114*v**4;
 const z=-.010+Math.cos(a)*Math.sin(polar)*rz+.005*Math.cos(a*2+.6)*v*v+angle*.008;
 return [x,y,z];
};
function collarCut(center){
 return [
  [center*.014,1.437,.067],[center*.064,1.425,.085],[center*.101,1.386,.096],
  [center*.081,1.358,.125],[center*.104,1.341,.124],[center*.039,1.182,.130],
  [center*.009,1.162,.126],[center*.023,1.294,.126]
 ];
}
let silvanaPhotoData=null;
const pendingSilvanaFaces=[];
function useFacePhoto(geo){
 const paint=({data,width,height})=>{
  const col=geo.getAttribute('color'),pts=geo.getAttribute('position'),sc=new T.Color(),bc=new T.Color();
  for(let i=0;i<pts.count;i++){
   const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i);
   const maxX=(()=>{let j=1;while(j<headR.length-1&&headR[j][0]<y)j++;const a=headR[j-1],b=headR[j];return T.MathUtils.lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]))})(), angle=Math.abs(x)/Math.max(.001,maxX);
   if(z<.025||y<.011||y>.267||angle>.93)continue;
   const nearEye=Math.max(bell(x-.0355,y-.174,.018,.008),bell(x+.0355,y-.174,.018,.008));
   const nearLip=bell(x,y-.089,.025,.010);
   const nearNose=bell(x,y-.119,.015,.006);
   const f=.94*(1-T.MathUtils.smoothstep(angle,.57,.92))*T.MathUtils.smoothstep(y,.018,.047)*(1-T.MathUtils.smoothstep(y,.227,.268))*(1-.98*nearEye)*(1-.20*nearLip)*(1-.51*nearNose);
   if(f<.012)continue;
   const u=Math.min(width-1,Math.max(0,Math.round((x+.090)/.180*(width-1))));
   const v=Math.min(height-1,Math.max(0,Math.round((.28-y)/.28*(height-1))));
   const ix=(v*width+u)*4;sc.setRGB(data[ix]/255,data[ix+1]/255,data[ix+2]/255,T.SRGBColorSpace);
   bc.setRGB(col.getX(i),col.getY(i),col.getZ(i)).lerp(sc,f);
   col.setXYZ(i,bc.r,bc.g,bc.b);
  }
  col.needsUpdate=true;
 };
 if(silvanaPhotoData){paint(silvanaPhotoData);return;}
 pendingSilvanaFaces.push(paint);
 if(pendingSilvanaFaces.length!==1)return;
 const img=new Image();
 img.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  silvanaPhotoData=ctx.getImageData(0,0,canvas.width,canvas.height);
  for(const cb of pendingSilvanaFaces.splice(0))cb(silvanaPhotoData);
 };
 img.onerror=()=>pendingSilvanaFaces.splice(0);
 img.src=new URL('./silvana-photo-albedo.webp?v=1',import.meta.url).href;
}

export function createSilvana(){
 const root=new T.Group();root.name='Silvana / full 3D character';
 const body=new T.Group();body.name='Tailored blazer and limbs';root.add(body);
 const jacket=palette('#204936',.84,0,{side:T.DoubleSide}),lapel=palette('#2f5246',.81,0,{side:T.DoubleSide}),
  edge=palette('#426151',.85),seam=palette('#173329',.90),cloth=palette('#283934',.89,0,{side:T.DoubleSide}),
  chiffon=palette('#ece0c8',.8,0,{side:T.DoubleSide}),gold=palette('#c9a369',.39,.42),darkGold=palette('#6f5234',.43,.3),
  skin=palette('#d9a287',.78,0,{side:T.DoubleSide}),ear=palette('#cea085',.84),innerEar=palette('#bb8474',.87),
  nail=palette('#e4b7a3',.52),shoes=palette('#222826',.39),sole=palette('#30312a',.91);
 const clothColor=new T.Color('#204936');
 // Fine warp and weft are painted into the WebGL material rather than loaded from a remote service.
 const clothCanvas=document.createElement('canvas');clothCanvas.width=clothCanvas.height=128;
 const g=clothCanvas.getContext('2d');g.fillStyle='#959595';g.fillRect(0,0,128,128);
 for(let i=0;i<128;i++){g.fillStyle=i%4===0?'#abaaaa':i%4===2?'#808282':'#969795';g.fillRect(i,0,1,128);}
 for(let i=0;i<128;i+=3){g.fillStyle=i%2?'#ddd2':'#1717172e';g.fillRect(0,i,128,1);}
 const weave=new T.CanvasTexture(clothCanvas);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(10,8);
 for(const m of [jacket,lapel,cloth]){m.bumpMap=weave;m.bumpScale=.0037;}
 loft(body,[[.840,.139,.091,-.025],[.895,.157,.102,-.017],[.990,.144,.103,-.012],[1.087,.130,.092,-.005],
  [1.207,.144,.115,.004],[1.294,.164,.113,.002],[1.364,.165,.099,-.003],[1.430,.086,.068,-.013],[1.458,.050,.052,-.015]],jacket,39,52);
 mesh(body,surface(18,18,(u,v)=>{
   const q=u*2-1,w=.013+.040*v;
   return [q*w,1.179+.254*v+.015*q*q*v, .135-.041*v**3-.007*q*q*v];
  }),chiffon);
 loft(body,[[1.387,.052,.044,-.008],[1.429,.043,.039,-.005],[1.499,.035,.034,.004],[1.548,.037,.036,.009]],skin,24,36);
 for(const side of [-1,1]){
  const pts=collarCut(side);panel3(body,pts,lapel);
  curve(body,[pts[1],pts[2],pts[3],pts[4],pts[5]],.0019,edge,5);
  curve(body,[[side*.14,.949,.019],[side*.139,1.070,.033],[side*.126,1.204,.081],[side*.137,1.314,.069]],.0017,seam);
  curve(body,[[side*.058,.967,.090],[side*.087,.962,.087],[side*.132,.962,.057]],.0047,lapel,5);
  curve(body,[[side*.066,.965,.094],[side*.093,.963,.086],[side*.132,.962,.060]],.0012,edge,5);
  curve(body,[[side*.130,1.349,-.046],[side*.089,1.320,-.084],[side*.052,1.270,-.103]],.0019,seam,5);
 }
 curve(body,[[0,.864,-.109],[0,.961,-.123],[0,1.105,-.099],[0,1.273,-.114],[0,1.388,-.098]],.0017,seam);

 for(let i=0;i<3;i++){const y=1.135-i*.064;ell(body,gold,.013,y,.103-(i===1?.005:0),.0062,.0062,.0038,small);
  ell(body,darkGold,.013,y,.107-(i===1?.005:0),.0033,.0033,.0013,small);}
 const pin=new T.Group();pin.position.set(-.081,1.308,.115);pin.rotation.set(-.08,-.28,-.056);body.add(pin);
 mesh(pin,new T.BoxGeometry(.046,.015,.003),gold);
 const c=document.createElement('canvas');c.width=256;c.height=96;const cg=c.getContext('2d');
 cg.fillStyle='#b5945d';cg.fillRect(0,0,256,96);cg.strokeStyle='#e3c18c';cg.lineWidth=5;cg.strokeRect(4,4,248,88);
 cg.fillStyle='#332923';cg.font='bold 43px Tahoma';cg.textAlign='center';cg.textBaseline='middle';cg.fillText('سیلوانا',128,46);
 const pinTex=new T.CanvasTexture(c);pinTex.colorSpace=T.SRGBColorSpace;
 mesh(pin,new T.PlaneGeometry(.044,.014),new T.MeshStandardMaterial({map:pinTex,roughness:.65}),0,0,.0018);
 const armRigs=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.name=side===1?'Right arm and fingers':'Left arm and fingers';
  arm.position.set(side*.139,1.348,-.002);body.add(arm);armRigs.push(arm);
  const x=side*.035;
  loft(arm,[[-.319,.032,.030,.037,x+side*.027],[-.280,.041,.038,.023,x+side*.009],[-.204,.040,.043,.008,x],[-.111,.048,.048,0,x*.6],
   [-.042,.057,.055,-.004,0],[.011,.052,.054,-.006,-side*.009],[.044,.023,.032,-.009,-side*.014],[.054,.001,.001,-.010,-side*.016]],jacket,28,33);
  curve(arm,[[x+side*.027,-.316,.064],[x+side*.026,-.275,.062],[x+side*.005,-.197,.057],[x*.5,-.106,.054]],.0014,edge,5);
  for(let i=0;i<3;i++)ell(arm,gold,x+side*.052,-.304+i*.015,.056,.0037,.0037,.0025,small);
  const hand=new T.Group();hand.position.set(x+side*.026,-.343,.045);hand.rotation.x=-.19;arm.add(hand);
  ell(hand,skin,0,-.018,.002,.024,.035,.015);
  ell(hand,skin,side*.018,-.015,.006,.010,.023,.012,small).rotation.z=side*-.3;
  for(let j=0;j<4;j++){
   const k=(j-1.5)*.010,L=[.029,.038,.034,.025][j];
   curve(hand,[[k,-.038,.003],[k*1.13,-.048,.008],[k*1.22,-.051-L*.50,.016],[k*1.20,-.041-L,.024]],.0054-j*.00024,skin,7,9);
   ell(hand,nail,k*1.20,-.039-L,.0258,.0032,.005,.0019,small).rotation.x=.48;
  }
 }
 for(const side of [-1,1]){
  const hip=side*.079;
  loft(body,[[.065,.038,.043,-.020,hip],[.144,.041,.048,-.018,hip],[.343,.048,.050,-.007,hip],[.537,.054,.056,-.004,hip],
   [.696,.068,.068,-.010,hip],[.866,.077,.076,-.013,hip],[.928,.071,.074,-.014,hip]],cloth,35,34);
  curve(body,[[hip,.088,.027],[hip,.303,.045],[hip,.541,.052],[hip,.724,.054]],.0015,edge);
  const heel=ell(body,sole,hip,.037,.033,.049,.023,.101);
  ell(body,shoes,hip,.064,.044,.048,.040,.099);ell(body,shoes,hip,.081,-.022,.038,.043,.052);
  curve(body,[[hip-.038,.067,.067],[hip-.030,.065,.114],[hip,.061,.132],[hip+.029,.065,.114],[hip+.038,.067,.067]],.0013,sole,5);
 }
 const head=new T.Group();head.name='Face, jewelry, and layered hair';head.position.set(0,1.476,.010);head.scale.set(1.055,.955,1.012);body.add(head);
 const skinBase=new T.Color('#dfaa8d'),rose=new T.Color('#d78b81'),skinShade=new T.Color('#ca9683'),creamSkin=new T.Color('#e9b69a');
 const headMat=new T.MeshPhysicalMaterial({color:'#fff8f1',roughness:.79,specularIntensity:.21,vertexColors:true,side:T.DoubleSide});
 const faceGeo=surface(148,170,(u,v)=>facePoint((u+.5)*TAU,v),(u,v,[x,y,z])=>{
  const c=Math.max(0,Math.cos((u+.5)*TAU)),blush=.63*bell(Math.abs(x)-.055,y-.120,.022,.023)*c+.10*bell(x,y-.134,.018,.020)*c;
  return skinBase.clone().lerp(skinShade,.12*(1-c)+.16*bell(Math.abs(x)-.049,y-.184,.029,.017)*c).lerp(creamSkin,.24*bell(x,y-.163,.048,.095)*c).lerp(rose,blush);
 });mesh(head,faceGeo,headMat);useFacePhoto(faceGeo);
 for(const side of [-1,1]){
  const outer=ell(head,ear,side*.076,.120,-.002,.015,.034,.016);
  outer.rotation.y=side*.19;
  ell(head,innerEar,side*.083,.119,.011,.0077,.018,.0057);
  const rim=[[side*.079,.093,.003],[side*.089,.113,.007],[side*.091,.136,.004],[side*.081,.147,-.005]];
  curve(head,rim,.0034,skin,7);
  const jewel=ell(head,gold,side*.082,.089,.009,.006,.007,.0048,small);
  const hoop=mesh(head,new T.TorusGeometry(.010,.0019,7,24),gold,side*.084,.077,.010);
  hoop.rotation.y=side*.40;
 }
 const warmHair=palette('#241b17',.57,0,{side:T.DoubleSide}),hairBase=new T.Color('#28201c'),auburn=new T.Color('#71492e');
 const hairShade=palette('#ffffff',.57,0,{vertexColors:true,side:T.DoubleSide});
 const hairShell=surface(32,100,(u,v)=>swept(u*TAU,v),(u,v)=>{
  const band=(.08+.20*Math.sin(u*11+v*.9)**2+.09*Math.sin(u*107+v*1.4)**2)*(1-.45*v);
  return hairBase.clone().lerp(auburn,band);
 });mesh(head,hairShell,hairShade);
 const hairRamps=['#382821','#50392d','#34251c','#34251f','#573c2b'].map(c=>palette(c,.60));
 const strands=new Map();
 function addStrand(points,r,mt){
  const cc=new T.CatmullRomCurve3(points.map(v=>vector(...v)));
  const geo=new T.TubeGeometry(cc,14,r,4,false);
  const arr=strands.get(mt)??[];arr.push(geo);strands.set(mt,arr);
 }
 for(let j=0;j<76;j++){
  const angle=j/76*TAU;const pts=[];
  for(let k=0;k<=7;k++){
   let v=.18+k*.113;const XYZ=swept(angle+(.11-.21*v)*Math.sin(angle)+.032*Math.sin(j*25+k/7*PI)+.030*v*Math.sin(angle*2),v);
   XYZ[0]*=1.008;XYZ[2]+=.0009*Math.cos(angle);XYZ[1]+=.0009;
   pts.push(XYZ);
  }
  addStrand(pts,.00058+(j%5)*.000045,hairRamps[j%hairRamps.length]);
 }
 // A side-swept crest and the lower waves are closed 3D forms, not layers of flat cards.
 for(const side of [-1,1]){
  const A=side===1?.076:.075;
  mesh(head,surface(31,35,(u,v)=>{
   const a=u*TAU,sw=Math.sin(PI*v)**.75,x=side*(A+.012*Math.sin(v*PI*1.24))+.015*Math.cos(a)*sw,
    y=.216-v*.220+.006*Math.cos(a)*sw,z=-.016+.012*Math.sin(v*PI*2+.5)+.028*Math.sin(a)*sw;
   return [x,y,z];
  }),warmHair);
  for(let j=0;j<9;j++){
   const pts=Array.from({length:8},(_,k)=>{
    const v=k/7,jj=j-4;return [side*(A+.012*Math.sin(v*PI*1.24))+jj*.003,.214-.221*v,
     .008+.010*Math.sin(v*PI*2+.5)-.002*Math.abs(jj)];
   });addStrand(pts,.0009,hairRamps[(j+1)%hairRamps.length]);
  }
 }
 for(const [mt,geos] of strands){
  const mergedPos=[],mergedNormals=[],mergedIdx=[];let off=0;
  for(const geo of geos){const a=geo.attributes.position,n=geo.attributes.normal;mergedPos.push(...a.array);mergedNormals.push(...n.array);for(const index of geo.index.array)mergedIdx.push(off+index);off+=a.count;geo.dispose();}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(mergedPos,3));
  G.setAttribute('normal',new T.Float32BufferAttribute(mergedNormals,3));G.setIndex(mergedIdx);mesh(head,G,mt);
 }
 const eyes=[];
 const ivory=palette('#d2bcb3',.66),iris=palette('#795738',.55),iris2=palette('#9b804a',.51),
  irisRing=palette('#533829',.49),pupil=palette('#221b19',.45),lid=palette('#855748',.89),brow=palette('#65463a',.91),
  eyelid=palette('#d2a08c',.85),catchlight=new T.MeshBasicMaterial({color:'#fff8e4'});
 for(const side of [-1,1]){
  const eyex=side*.0355,y=.174,z=faceDepth(eyex,y);
  const eye=new T.Group();eye.position.set(eyex,y,z+.0053);eye.rotation.y=side*.265;head.add(eye);eyes.push(eye);eye.scale.x=1.01;
  const shape=new T.Shape();shape.moveTo(-.016,0);shape.quadraticCurveTo(-.005,.0085,.004,.0065);
  shape.quadraticCurveTo(.011,.005,.016,0);shape.quadraticCurveTo(.005,-.009,-.007,-.0047);shape.quadraticCurveTo(-.012,-.003,-.016,0);
  mesh(eye,new T.ExtrudeGeometry(shape,{depth:.0025,bevelEnabled:true,bevelSize:.0009,bevelThickness:.001,bevelSegments:2,steps:1,curveSegments:12}),ivory,0,0,0);
  ell(eye,irisRing,-.00075,.00035,.004,.00735,.00645,.0022,small);
  ell(eye,iris,-.00075,.00035,.0054,.00645,.00570,.00175,small);
  ell(eye,iris2,-.00075,.00035,.0068,.0050,.0050,.00115,small);
  ell(eye,pupil,-.00075,.00062,.0078,.0032,.00355,.00105,small);
  ell(eye,catchlight,-.00240,.00258,.0089,.00103,.00112,.00040,small);
  ell(eye,catchlight,.0028,-.0021,.0088,.00054,.00053,.00022,small);
  curve(eye,[[-.017,-.001,.001],[-.009,.0054,.004],[0,.0073,.005],[.009,.0054,.004],[.017,-.001,.001]],.0013,lid,6,16);
  curve(eye,[[-.015,-.001,.002],[-.007,-.0047,.003],[.004,-.0051,.003],[.013,-.0027,.001]],.0011,eyelid,6,16);
  const eb=[[-.017,.015],[-.010,.0186],[.001,.020],[.012,.018],[.018,.0155]];
  curve(head,eb.map(([xpos,yy])=>[eyex+xpos,y+yy,faceDepth(eyex+xpos,y+yy)+.0016]),.0020,brow,7,18);
  for(let j=0;j<9;j++){
   const px=eyex-.014+.0031*j,py=y+.0185+.0027*Math.sin(PI*j/9);
   curve(head,[[px,py-.0013,faceDepth(px,py)+.0016],[px+.0028,py+.0014,faceDepth(px+.0028,py)+.0018]],.00039,brow,3,2);
  }
 }
 const nostril=palette('#a26d61',.92),lipsTop=palette('#b86463',.68,0,{side:T.DoubleSide}),
  lipsLower=palette('#cd7e77',.58,0,{side:T.DoubleSide}),mouthDark=palette('#784444',.91),
  enamel=palette('#efe1d7',.62);
 for(const side of [-1,1]){
  const x=side*.012,y=.120;
  ell(head,nostril,x,y,faceDepth(x,y)-.0008,.0036,.00125,.00145,small).rotation.z=side*.22;
 }
 const yM=.089,zM=faceDepth(0,yM)+.003;
 const mouth=new T.Group();mouth.position.set(0,yM,zM);head.add(mouth);
 const lipProfile=(x)=>.0059*(Math.abs(x)/.0245)**2.1-.00065*bell(x,0,.010,1);
 const makeLip=(isTop)=>mesh(mouth,surface(14,48,(u,v)=>{
   const x=(u-.5)*.049,w=Math.sin(PI*u)**.91;
   const arch=bell(x-.0062,0,.0048,1)+bell(x+.0062,0,.0048,1);
   const inner=(isTop?.00042:-.00053)*w;
   const outer=isTop?(.0033+.0021*arch)*w:-.0057*w;
   const y=lipProfile(x)+inner*(1-v)+outer*v;
   return [x,y,faceDepth(x,yM+y)-zM+.0024+.0044*w*Math.sin(PI*(v*.90+.10))];
  }),isTop?lipsTop:lipsLower);
 const upperLip=makeLip(true),lowerLip=makeLip(false);
 const inner=mesh(mouth,surface(10,44,(u,v)=>{
   const x=(u-.5)*.047,w=Math.sin(PI*u)**.82,y=lipProfile(x)+(v-.5)*.0042*w-.0005;
   return [x,y,faceDepth(x,yM+y)-zM+.0031];
 }),mouthDark);inner.material.side=T.DoubleSide;
 const teeth=ell(mouth,enamel,0,.00035,.0027,.0132,.00137,.0017,small);
 let smile=0;
 function pose(time,voice=0,blink=0,{still=false}={}){
  const t=still?0:time,voiceAmt=still?0:normal(voice);
  const n=still?0:Math.sin(t*1.22),b=still?0:Math.sin(t*1.72);
  smile=voiceAmt;
  body.rotation.y=still?0:n*.025;
  body.rotation.z=still?0:b*.007;
  head.rotation.x=-.028+(still?0:Math.sin(t*1.55)*.016)+voiceAmt*.018;
  head.rotation.y=(still?0:Math.sin(t*.89)*.047);
  head.rotation.z=-.046+(still?0:Math.sin(t*.96)*.017);
  for(const eye of eyes)eye.scale.y=1-(still?0:blink)*.97;
  const texturedMouth=Boolean(silvanaPhotoData);
  const opening=!texturedMouth||smile>.17;upperLip.visible=lowerLip.visible=inner.visible=opening;
  upperLip.position.y=smile*.0015;
  lowerLip.position.y=-smile*.0075;
  inner.scale.y=.70+smile*2.9;inner.position.y=-smile*.0015;
  teeth.visible=smile>.43;
  armRigs[0].rotation.set(-.04,-.10,.15);
  armRigs[1].rotation.set(-.47-voiceAmt*.09, -.12, -.46+(still?0:Math.sin(t*1.1)*.025));
 }
 pose(0,0,0,{still:true});
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 return {root,pose};
}

export function mountSilvanaViewer(canvas){
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null;}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.04,10);
 const actor=createSilvana();scene.add(actor.root);
 const ambient=new T.HemisphereLight('#fff5eb','#c4a99e',1.90);scene.add(ambient);
 const key=new T.DirectionalLight('#fff3e7',1.64);key.position.set(-1.4,2.1,4);scene.add(key);
 const soft=new T.DirectionalLight('#ffe9da',.84);soft.position.set(2.6,1.62,3.9);scene.add(soft);
 const fill=new T.DirectionalLight('#d8e6e1',1.4);fill.position.set(2,2,-3);scene.add(fill);
 let active=false,theta=.23,yaw=.23,elevation=.040,zoom=1.00,w=0,h=0,down=null;
 const orbit=(delta)=>{theta+=delta;canvas.dataset.azimuth=String(theta);if(active)draw(0,0,0,true);};
 const presets={front:.20,profile:PI*.5,back:PI};
 const go=(s)=>{if(Object.hasOwn(presets,s)){theta=presets[s];orbit(0);}};
 const hit=(e)=>{if(e.pointerType==='mouse'&&e.button!==0)return;down={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
 canvas.addEventListener('pointerdown',hit);
 canvas.addEventListener('pointermove',e=>{if(down?.id!==e.pointerId)return;theta-=(e.clientX-down.x)*.023;elevation=Math.max(-.27,Math.min(.28,elevation+(e.clientY-down.y)*.007));canvas.dataset.azimuth=String(theta);down.x=e.clientX;down.y=e.clientY;draw(0,0,0,true);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>down=null);
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();orbit(e.key==='ArrowLeft'?-.30:.30);}else if(e.key==='Home'){e.preventDefault();go('front');}else if(e.key==='+'||e.key==='='){e.preventDefault();zoom=Math.max(.60,zoom-.07);draw(0,0,0,true);}else if(e.key==='-'){e.preventDefault();zoom=Math.min(1.47,zoom+.07);draw(0,0,0,true);}});
 new ResizeObserver(()=>draw(0,0,0,true)).observe(canvas);
 function draw(time,voice,blink,still=false){
  if(!active)return;
  const ww=canvas.clientWidth,hh=canvas.clientHeight;if(!ww||!hh)return;
  if(ww!==w||hh!==h){w=ww;h=hh;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  yaw=theta;
  camera.position.set(Math.sin(yaw)*zoom,1.535+elevation,Math.cos(yaw)*zoom);
  camera.lookAt(0,1.448,0);
  actor.pose(time,voice,blink,{still});renderer.render(scene,camera);
 }
 function show(flag){active=flag;if(active){canvas.parentElement.classList.add('is-model');draw(0,0,0,true);}}
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();active=false;canvas.parentElement.classList.remove('is-model');});
 canvas.addEventListener('webglcontextrestored',()=>{active=true;canvas.parentElement.classList.add('is-model');draw(0,0,0,true);});
 return {show,draw,orbit,go};
}
