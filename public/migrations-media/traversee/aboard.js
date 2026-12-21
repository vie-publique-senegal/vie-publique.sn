// Dimensions in metres. All positions remain in the hull frame when the viewer turns.
// The arrangement is illustrative, not a count of the people in any one crossing.
let overview=false;
// La pirogue est reconstruite pour chaque récit : nombre de silhouettes = nombre de personnes à bord publié.
// Les dimensions des pirogues ne sont pas publiées : coques schématiques (voir sources.js).
// Bargny : 23 m, ordre de grandeur des pirogues de la plage (France Info), pas une mesure de cette pirogue.
let HALF=9,BEAM=1.75,PITCH=.66,rows=[],benches=[],passengers=[];
const breadth=y=>BEAM*(1-(abs(y)/HALF)**4);
function buildBoat(b){
 HALF=b.half;BEAM=b.beam;PITCH=b.pitch;rows=b.rows;benches=rows.map((_,i)=>.96+i*PITCH);passengers=[];
 for(const end of [1,-1]) benches.forEach((y,row)=>{
  const count=rows[row],span=Math.min(b.seat*(count-1),breadth(y)*1.66-.34);
  for(let j=0;j<count;j++){
   const id=passengers.length+1,seed=id*2.399;
   passengers.push({x:(count>1?j/(count-1)-.5:0)*span+.021*sin(seed),y:end*(y+.047*cos(seed)),row,seed,id,
    facing:id%11===0?-end:end,
    height:.95+.085*sin(seed*2),lean:.092+.063*sin(seed*1.3),tilt:.043*cos(seed*2.2),
    hood:id%4===1,cap:id%6===2,low:id%7===0||id%17===0,working:false})
  }
 });
 {const id=passengers.length+1,seed=id*2.399;passengers.push({x:0,y:-(.96+rows.length*PITCH),row:rows.length,seed,id,facing:1,height:.99,lean:.09,tilt:0,hood:false,cap:true,low:false,working:false})}
 if(passengers.length!==b.total)throw Error('Échelle de la reconstitution')
}
const fabric=[[22,34,43],[42,40,42],[46,44,37],[20,41,48],[33,36,47],[51,36,32],[27,39,37]];
function boat(h,roll,night,storm,t){
 if(overview)return aerial(t,night,storm);
 const elevated=high,ca=cos(yaw),sa=sin(yaw),eye=elevated?4.55:1.85;
 const extra=elevated?5.8:0, lens=F*(elevated?.88:1);
 const shade=1.03-.37*night-.24*storm, queue=[];
 const depth=(x,y)=>y*ca+x*sa+extra;
 function point(x,y,z){
  const d=depth(x,y);
  if(d<.085)return null;
  return [W/2+lens*(x*ca-y*sa)/d,h+(eye-z)*lens/d]
 }
 function board(vertices,color,bias=0){
  let p=[],d=0;
  for(const v of vertices){const q=point(...v);if(!q)return;p.push(q);d+=depth(v[0],v[1])}
  if(p.every(a=>a[0]<-3)||p.every(a=>a[0]>W+3)||p.every(a=>a[1]>H+5))return;
  queue.push([d/p.length+bias,()=>poly(p,color)])
 }
 const wood=rgb([126,69,38],shade),cream=rgb([255,207,128],shade),red=rgb([181,56,25],shade),teal=rgb([21,122,127],shade),dark=rgb([54,30,22],shade);
 const rise=y=>.9*(abs(y)/HALF)**7;
 function hull(s,y,r,z){return [s*(breadth(y)*r+.014),y,z+rise(y)]}
 // The deck is beneath all seats, even when viewed from a steep angle.
 for(let j=-HALF*10;j<HALF*10;j++){
  let y=j/10,b=y+.102;
  function band(s,r,z,r2,z2,color,bias){board([hull(s,y,r,z),hull(s,b,r,z),hull(s,b,r2,z2),hull(s,y,r2,z2)],color,bias)}
  band(1,-.84,.1,.84,.1,j%5===0?dark:wood,10);
  for(let s of [-1,1]){
   band(s,.84,.08,.96,.72,wood,.075);
   band(s,.88,.32,.89,.35,dark,.01);band(s,.92,.5,.93,.55,teal,.01);
   band(s,.96,.72,.97,.79,cream,0);
   band(s,.97,.79,1.08,.8,abs(j)%12<6?red:teal,-.01);
   band(s,1.08,.8,1.095,.8,cream,-.015);
   if(j%9===1)band(s,.77,.1,.93,.72,dark,.005)
  }
 }
 for(let y of benches)for(let dir of [-1,1]){
  let a=dir*y-.17,b=a+.34;
  board([hull(-1,a,.96,.50),hull(1,a,.96,.50),hull(1,b,.96,.50),hull(-1,b,.96,.50)],rgb([163,91,49],shade),.43);
  for(let u of [a,b])board([hull(-1,u,.96,.43),hull(1,u,.96,.43),hull(1,u,.96,.50),hull(-1,u,.96,.50)],dark,.45)
 }
 for(const p of passengers){
  const d=depth(p.x,p.y);
  if(d<.28||abs(p.x*ca-p.y*sa)>d*W/(2*lens)+.65)continue;
  queue.push([d,()=>person(p,d)])
 }
 queue.sort((a,b)=>b[0]-a[0]);for(const item of queue)item[1]();
 function person(p,d){
  const {x,y,seed,id,facing,low,hood,cap}=p;
  const unit=lens/d,seat=.495+rise(y);
  if(unit<85){
   const lean=slow?0:sin(t*1.45+seed*.016)*.02;
   const q=point(x+lean,y,seat+.39),r=point(x+lean+p.tilt,y,seat+(low?.59:.74)*p.height);
   if(!q||!r)return;
   g.fillStyle=rgb(fabric[id%fabric.length],shade);g.beginPath();g.ellipse(...q,.211*unit,.35*unit,lean,0,2*PI);g.fill();
   g.fillStyle=rgb([19,21,26],shade);g.beginPath();g.ellipse(...r,.114*unit,.144*unit,lean,0,2*PI);g.fill();return
  }
  const front=ca*facing<0,sway=slow?0:(.018+storm*.03)*sin(1.45*t+seed*.017)+.008*sin(.65*t+seed);
  const bailing=p.working&&!slow&&storm>.03?storm*(.5+.5*sin(t*1.9)):0;
  const bend=p.lean+(low?.19:0)+.2*bailing+(slow?0:.009*sin(t*1.3+seed));
  const shoulders=p.height*.575-.44*bend*bend-(low?.085:0);
  const shift=sway+p.tilt+.07*bailing;
  const v=(a,b,z)=>point(x+a,y+facing*b,seat+z);
  const torso=v(shift,bend,shoulders),neck=v(shift,bend+.018,shoulders+.056);
  const skull=v(shift*1.17,bend+.062,shoulders+.162-(low?.047:0)-.046*bailing);
  const waist=v(0,0,.11);if(!torso||!skull||!waist||!neck)return;
  const cloth=fabric[id%fabric.length],body=rgb(cloth,shade),shadow=rgb(cloth,shade*.57),edge=rgb(cloth,shade*1.37);
  const skin=rgb([23,22,25],shade),rim=night?'#66839a80':storm?'#94acb454':'#ffc58772';
  function oval(q,rx,ry,col,ang=0){
   if(!q)return;g.beginPath();g.ellipse(q[0],q[1],unit*rx,unit*ry,ang,0,2*PI);g.fillStyle=col;g.fill()
  }
  function stroke(a,b,r,col){
   if(!a||!b)return;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=unit*r;g.lineCap='round';g.strokeStyle=col;g.stroke()
  }
  const sideView=abs(sa),bw=.193-.058*sideView;
  function leg(s){
   const knee=v(s*.119,.357,.034),ankle=v(s*.118,.295,-.325);
   stroke(ankle,knee,.113,shadow);stroke(knee,v(s*.075,0,.075),.151,shadow);
   oval(v(s*.118,.35,-.345),.072,.049,skin)
  }
  function arm(s){
   const scooping=p.working&&s===1;
   const a=v(shift+s*.155,bend,shoulders-.044),
    b=v(s*.192+shift*.6,bend+.035,.258-.075*bailing),
    hand=v(s*(scooping?.216:.076),.345,.13-(scooping?.34*bailing:0));
   stroke(a,b,.109,shadow);stroke(b,hand,.083,body);oval(hand,.047,.042,skin);
   if(scooping&&hand){oval(hand,.082,.059,'#24363e');oval([hand[0],hand[1]-.041*unit],.084,.023,'#536569')}
  }
  const near=sa>0?-1:1;
  if(!front){leg(-1);leg(1)}arm(-near);
  // Rounded shoulders, slightly gathered fabric, and a low highlight along the back.
  const [u,vv]=torso,[a,b]=waist;
  g.beginPath();g.moveTo(a-unit*bw*.82,b+unit*.09);
  g.bezierCurveTo(a-unit*bw,b-unit*.08,u-unit*bw*1.42,vv+unit*.04,u-unit*bw*.78,vv-unit*.015);
  g.quadraticCurveTo(u,vv-unit*.112,u+unit*bw*.78,vv-unit*.015);
  g.bezierCurveTo(u+unit*bw*1.42,vv+unit*.04,a+unit*bw,b-unit*.1,a+unit*bw*.82,b+unit*.09);
  g.quadraticCurveTo(a,b+unit*.143,a-unit*bw*.82,b+unit*.09);
  const fade=g.createLinearGradient(u-unit*bw,vv,u+unit*bw,vv);
  fade.addColorStop(0,edge);fade.addColorStop(.37,body);fade.addColorStop(1,shadow);g.fillStyle=fade;g.fill();
  if(front){leg(-1);leg(1)}arm(near);
  stroke(torso,neck,.114,skin);oval(torso,.135,.068,shadow);
  const theta=.07*sin(seed)+.23*sa*facing+shift;
  const rx=hood?.121:.096,ry=hood?.157:.131;
  if(hood)oval(neck,.144,.122,body,theta);
  oval(skull,rx,ry,hood?body:skin,theta);
  if(cap)oval([skull[0],skull[1]-unit*.064],.108,.081,body,theta);
  g.beginPath();g.ellipse(...skull,unit*rx,unit*ry,theta,3.38,5.02);
  g.strokeStyle=rim;g.lineWidth=Math.max(.56,unit*.004);g.stroke()
 }
}

function setOverview(on){
 overview=on;document.body.classList.toggle('wideBoat',on);$('scaleNote').hidden=!on;
 $('angle').textContent=on?'À bord':high?'Ensemble':'Vue haute'
}
function aerial(t,night,storm){
 const portrait=W<H*.9,theta=(portrait?.18:1.28)+yaw;
 const stretchX=abs(sin(theta))*2*HALF+abs(cos(theta))*4.6;
 const stretchY=abs(cos(theta))*2*HALF+abs(sin(theta))*4.6;
 const k=Math.min(.87*W/stretchX,Math.max(H*.36,H-390)/stretchY,Math.max(W,H)/(2*HALF-2));
 const light=1-.38*night-.23*storm;
 g.save();g.translate(W/2,H*.53);g.rotate(theta);g.scale(k,k);
 function hullPath(size,colour){
  g.beginPath();
  for(let sign of [-1,1])for(let j=-HALF*5;j<=HALF*5;j++){
   const y=sign*j/5;g.lineTo(sign*breadth(y)*size,y)
  }
  g.closePath();g.fillStyle=colour;g.fill()
 }
 for(let i=0;i<165;i++){
  let y=((i*.23+t*1.9)%(2*HALF))-HALF,x=(i%2?1:-1)*(breadth(y)*1.14+.1+.6*stars[i][0]);
  g.fillStyle='rgba(199,239,237,'+(.16+.3*stars[i][2])*light+')';
  g.beginPath();g.ellipse(x,y,.022+.027*stars[i][1],.12+.32*stars[i][2],0,0,2*PI);g.fill()
 }
 hullPath(1.14,'#06151ecc');hullPath(1.10,rgb([243,188,110],light));hullPath(1.055,rgb([146,53,35],light));hullPath(1,rgb([44,112,116],light));hullPath(.95,rgb([171,106,61],light));hullPath(.91,rgb([76,47,33],light));
 for(let y of benches)for(let s of [-1,1]){
  const a=breadth(y)*.935;g.fillStyle=rgb([159,96,53],light);g.fillRect(-a,y*s-.155,2*a,.31)
 }
 for(const p of passengers){
  const x=p.x+.026*sin(t*1.45+p.seed*.023),y=p.y;
  const cloth=fabric[p.id%fabric.length];
  g.beginPath();g.ellipse(x,y,.213,.247,p.tilt*4,0,PI*2);g.fillStyle=rgb(cloth,light*1.43);g.fill();
  g.beginPath();g.ellipse(x+p.tilt,y+p.lean*p.facing,p.hood?.148:.118,.144,0,0,PI*2);
  g.fillStyle=rgb(p.cap?[65,71,72]:[14,18,22],light);g.fill();
  g.strokeStyle='#ffe9b548';g.lineWidth=.014;g.stroke()
 }
 g.restore()
}
