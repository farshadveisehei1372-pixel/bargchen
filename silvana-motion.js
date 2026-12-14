const VOICE_CURVE={"buy":"0999989999886000057786787750000000488888888968877777640024200057850000057777750000686389886000677677665423045300046640000047777656763454100035663566540000367510565400044000035544310000000000000000059998999618999984244799999987667740000067677765552000006886789875000036676666654430003432321000","digital":"089999964998740144299742067776400058998776200000599900000099999887898777760000026500046777635786211999954788976546788878744467740000478887777776764488778860010489977888745996205887761005773006776410157776510068622000078865100024432330343300000000","found":"0599999999769999899999999500799963037898774005740002799877888877643488777654456650000033344510003763016655445677600006677877888750000588642567677666555555556666566640046640004652000287555677555466653232000","hello":"0000499997777645579965699986000433776400019973230556555444430033100000005899975000058977635876556655334444100004420000000299940899615899888899987897204406766788745988877731377730006787556765544566665666666666400000455444543100","home":"09999999877763000089999988888634875000399980000000000337999999963599956899999887642068887640000019987778850003888787887534676655467642277763467776677887100048898988888750000276642466667656665565200046656556555540035551002443000034432000000000","other":"04899940002789999600106898777777566433655554443555400000000000000005998400047860140799989999840000000689860000003999200000799988888875456777666677650000004799887777630006976400565553135666667600002676667765555400004530005641354000044322000","style":"09999999988787778986599877764000007740000899855665200000787500012579987788876100089752687665000004876656533776324999645665520000079995000677545789985001089855998887689744899630687776500688511799863236899875003885222159954499975566566555300000000"};
const url='/silvana-concierge.webp?v=1';
const clip=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export function makeSilvanaMotion(preview){
 const image=new Image();image.decoding='async';image.src=url;
 const frame=document.createElement('canvas');frame.width=323;frame.height=800;
 const g=frame.getContext('2d',{alpha:true}),portrait=preview?.getContext('2d',{alpha:true});
 const tmp=document.createElement('canvas');tmp.width=54;tmp.height=46;
 const p=tmp.getContext('2d',{alpha:true});
 let audio=null,track='',scene=null,detail=false,inView=false,raf=0,next=0,amount=0,start=0,lastBlink=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const patch=(x,y,w,h,middle,strength)=>{
   p.clearRect(0,0,tmp.width,tmp.height);
   // Feather each local deformation into unchanged skin.
   for(let j=0;j<h;j++){
     const delta=y+j-middle;
     const f=Math.max(0,1-Math.abs(delta)/(h*.49));
     const sy=y+j+delta*strength*f*f;
     p.drawImage(image,x,sy,w,1.22,0,j,w,1.12);
   }
   p.save();p.globalCompositeOperation='destination-in';p.translate(w/2,h/2);p.scale(w/2,h/2);
   const fade=p.createRadialGradient(0,0,.49,0,0,1);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
   p.fillStyle=fade;p.fillRect(-1,-1,2,2);p.restore();
   g.drawImage(tmp,0,0,w,h,x,y,w,h);
 };
 const speak=()=>{
   const curve=VOICE_CURVE[track];
   if(!curve||!audio||audio.paused||audio.ended||audio.readyState<2)return 0;
   const i=audio.currentTime*40,k=Math.floor(i),mix=i-k;
   return ((Number(curve[k])||0)*(1-mix)+(Number(curve[k+1])||0)*mix)/9;
 };
 const paint=(ms=0)=>{
  if(!image.complete||!image.naturalWidth)return;
  if(!start)start=ms||1;
  const t=(ms-start)/1000,animated=!reduced.matches&&ms>0;
  const talking=speak();
  amount=animated?amount*.62+talking*.38:0;
  if(!animated){lastBlink=0;}
  else if(t>lastBlink+4.0+(Math.sin(lastBlink*2.7)+1)*.86){lastBlink=t;}
  const phase=t-lastBlink;
  const blink=animated&&lastBlink>0&&phase>=0&&phase<.18?Math.sin(phase*Math.PI/.18):0;
  const roll=animated?Math.sin(t*1.35)*.008+Math.sin(t*2.2)*.004*amount:0;
  const drift=animated?Math.sin(t*1.27)*1.3:0;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,323,800);
  g.save();g.translate(143+drift,436);g.rotate(roll);g.translate(-143,-436);
  g.drawImage(image,0,0,323,800);
  if(blink>.036){patch(78,52,29,20,61.9,blink*4.4);patch(108,47,24,19,56.2,blink*4.2);}
  if(amount>.028){
    patch(91,74,38,28,86.8,-amount*.94);
    g.save();g.translate(109,86.3);g.rotate(-.16);
    const open=amount*2.35;g.fillStyle='rgba(78,32,31,.85)';
    g.beginPath();g.moveTo(-8.1,-.15);g.quadraticCurveTo(0,-open*.44,8,-.52);g.quadraticCurveTo(.8,open*1.75,-8.1,-.15);g.fill();
    if(amount>.36){g.beginPath();g.moveTo(-4.3,.03);g.quadraticCurveTo(.9,-open*.15,4.3,-.17);g.quadraticCurveTo(.8,open*.22,-4.3,.03);g.fillStyle='#edd8ca';g.fill();}
    g.restore();
  }
  g.restore();
  if(portrait&&inView){
    portrait.clearRect(0,0,256,384);portrait.drawImage(frame,22,0,215,323,0,0,256,384);
    preview.parentElement.classList.add('is-animated');
  }
  if(scene&&detail&&!inView)scene();
 };
 const run=(time)=>{
  raf=0;
  if(document.hidden||reduced.matches||(!detail&&!inView))return;
  if(time>=next){paint(time);next=time+(inView?42:90);}
  raf=requestAnimationFrame(run);
 };
 const wake=()=>{
  if(raf){cancelAnimationFrame(raf);raf=0;}
  if(!document.hidden){paint(performance.now());if(!reduced.matches&&(detail||inView))raf=requestAnimationFrame(run);}
 };
 reduced.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
 const ready=image.decode().catch(()=>{}).then(()=>{paint();return frame;});
 return {canvas:frame,ready,
   onScene(cb){scene=cb;wake();},
   detail(show){if(detail===show)return;detail=show;wake();},
   portrait(show){inView=show;wake();},
   voice(clip,key){audio=clip;track=key;if(!clip)amount=0;}
 };
}
