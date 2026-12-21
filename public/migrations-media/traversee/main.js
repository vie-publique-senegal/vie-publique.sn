const $=s=>document.getElementById(s),names=[''],links=[''];
// Carte d'accueil : les quatre routes dessinées par Ousmane Barry (tracés schématiques, décoratifs).
const atlasNames=['Sénégal','Gambie','Mauritanie','Maroc'],atlasLinks=['M551 1236 C455 1139 430 842 619 674','M580 1295 C351 1205 364 821 578 666','M604 1100 C538 1010 539 814 633 675','M858 519 C797 523 758 565 715 610'],atlasPos=[[640,1243],[410,1350],[700,1050],[927,514]];
const svg=$('atlas'),audio=$('music'),dlg=$('about'),trip=$('trip'),menu=$('menu'),story=$('story'),c=$('world'),g=c.getContext('2d'),slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
function reach(d){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',d);svg.append(p);const n=p.getTotalLength();p.remove();return n}
// Position du point sur la carte, d'après les jalons du récit choisi. Tracé schématique.
let marks=[0,0,0,0,0,0,0,1];
function setMarks(){const cum=[0];S.segs.forEach((_,i)=>cum.push(reach(S.segs.slice(0,i+1).join(' '))));const L=cum[cum.length-1];marks=S.jalons.map(([k,f])=>(cum[k]+(cum[k+1]-cum[k])*f)/L)}
function along(v){v=Math.max(0,Math.min(7,v));const j=Math.min(6,Math.floor(v)),f=v-j;return marks[j]+(marks[j+1]-marks[j])*f}
let route=0,stage=0,travel=0,yaw=0,pitch=0,drag=null,play=false,deadline=0,clock=0,steps=[],running=false,anim,old,wind=0;
atlasNames.forEach((name,i)=>{
const el=document.createElementNS(svg.namespaceURI,'g'),[x,y]=atlasPos[i],d=atlasLinks[i],origin=d.slice(1).split(' C')[0].split(' ');
el.innerHTML='<path class="track" d="'+d+'"/><circle cx="'+origin[0]+'" cy="'+origin[1]+'" r="18" fill="#ffdd9325"/><circle cx="'+origin[0]+'" cy="'+origin[1]+'" r="8" fill="#fff1cb"/><text x="'+x+'" y="'+y+'">'+name+'</text><circle fill="#fffddf" r="5"><animateMotion path="'+d+'" dur="'+[7,8,6,4][i]+'s" repeatCount="indefinite"/></circle>';
if(slow)el.lastChild.remove();svg.append(el)
});
function start(i){
route=i;$('line').setAttribute('d',links[i]);$('look').textContent='Glissez pour regarder autour';steps=facts();travel=0;yaw=pitch=clock=0;menu.hidden=true;trip.hidden=false;document.body.style.overflow='hidden';$('rail').querySelectorAll('button').forEach(b=>b.remove());steps.forEach((s,j)=>{let b=document.createElement('button');b.setAttribute('aria-label',pilot()?chapters[j][0]:s[1]);b.onclick=()=>jump(j);$('rail').append(b)});size();running=true;previous=old=performance.now();go(0);anim=requestAnimationFrame(loop);$('next').focus({preventScroll:true})
}
function back(){setOverview(false);high=false;if(!running)return;silence();free();audio.pause();soundState();resumeButton();document.body.classList.remove('pilot');$('look').hidden=false;$('mini').style.visibility='';running=false;cancelAnimationFrame(anim);automatic(false);trip.hidden=true;menu.hidden=false;document.body.style.overflow='';(document.querySelector('.card')||$('home')).focus({preventScroll:true})}
function automatic(on){play=on;$('auto').textContent=on?'Pause':'Auto';$('auto').setAttribute('aria-pressed',on);deadline=clock+10}
function jump(n){free();automatic(false);if(n>=steps.length)return back();go(Math.max(0,n))}
function go(n){stage=n;if(overview)setOverview(false);deadline=clock+11;if(n===steps.length-1)automatic(false);story.children[3].hidden=false;let s=steps[n]||['','','','',''];[...story.children].slice(0,4).forEach((e,j)=>e.textContent=s[j]);story.children[3].href=s[4];$('counter').textContent=names[route]+' · '+(n+1)+' / '+steps.length;$('prev').disabled=!n;$('next').textContent=n===steps.length-1?'Carte':'Avancer';$('auto').disabled=n===steps.length-1;$('fill').style.width=(n*100/(steps.length-1))+'%';$('rail').querySelectorAll('button').forEach((b,i)=>{b.className=i<n?'done':i===n?'done now':'';b.setAttribute('aria-current',i===n?'step':'false')});if(!slow)story.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:750});yaw=pitch=0;update()}
$('auto').onclick=()=>{if(overview)setOverview(false);if(!pilot())return automatic(!play);if(!guide){if(stage===9&&elapsed>=span()){guide=true;paused=false;side=0;go(0);return};elapsed=0;guide=true;paused=false;face(0);refresh()}else guided(paused)};$('next').onclick=()=>jump(stage+1);$('prev').onclick=()=>jump(stage-1);$('home').onclick=$('mapBack').onclick=back;$('sources').onclick=()=>{automatic(false);if(running&&pilot()){if(guide)guided(false);else refresh()};silence();dlg.showModal()};
$('sound').onclick=async()=>{if(audio.paused){audio.volume=.52;await audio.play()}else audio.pause();$('sound').classList.toggle('on',!audio.paused);$('sound').setAttribute('aria-label',audio.paused?'Activer le son':'Couper le son');$('sound').setAttribute('aria-pressed',!audio.paused)};
document.onkeydown=e=>{if(!running||dlg.open||panel.open)return;if(e.key==='Escape')back();if(e.key==='ArrowUp'||e.key==='ArrowRight')jump(stage+1);if(e.key==='ArrowLeft'||e.key==='ArrowDown')jump(stage-1)};
c.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,pitch];c.setPointerCapture(e.pointerId)};
c.onpointermove=e=>{if(!drag)return;yaw=drag[2]+(drag[0]-e.clientX)*5/W;pitch=Math.max(-.16,Math.min(.16,drag[3]+(e.clientY-drag[1])/H));$('look').textContent='Touchez pour recentrer'};
c.onpointerup=e=>{if(drag&&Math.abs(e.clientY-drag[1])>H*.19&&Math.abs(e.clientX-drag[0])<W*.15){jump(stage+(e.clientY<drag[1]?1:-1));drag=null;return}if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){yaw=pitch=0;$('look').textContent='Glissez pour regarder autour'}drag=null};c.onpointercancel=()=>drag=null;
const {sin,cos,PI,abs,floor,pow}=Math,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,f)=>a+(b-a)*f;
const sea=document.createElement('canvas'),ctx=sea.getContext('2d'),tex=new Float32Array(512*512);
let W,H,F,pixels,seed=62,random=()=>((seed=seed*16807%2147483647)/2147483647);
for(let n=4;n<=256;n*=2){let a=Float32Array.from({length:n*n},()=>random()-.5);for(let j=0;j<512;j++)for(let i=0;i<512;i++){let x=i*n/512,y=j*n/512,u=floor(x),v=floor(y),s=smooth(x-u),q=smooth(y-v),k=(u+1)%n,l=(v+1)%n;tex[j*512+i]+=mix(mix(a[v*n+u],a[v*n+k],s),mix(a[l*n+u],a[l*n+k],s),q)*pow(4/n,.55)}}
function noise(x,y){let u=floor(x),v=floor(y),a=u&511,b=(u+1)&511,d=(v&511)<<9,e=((v+1)&511)<<9;return mix(mix(tex[d+a],tex[d+b],x-u),mix(tex[e+a],tex[e+b],x-u),y-v)}
let stars=Array.from({length:520},()=>[random(),random(),random()]);
function size(){W=innerWidth;H=innerHeight;F=Math.min(W*1.02,H*1.25);let d=Math.min(devicePixelRatio,2);c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);sea.width=Math.min(750,Math.ceil(W));sea.height=Math.min(355,Math.ceil(H*.5));pixels=ctx.createImageData(sea.width,sea.height)}
addEventListener('resize',()=>{if(running)size()});
let palette=[[8,53,78,251,175,109,25,116,132],[27,85,115,200,231,233,16,110,145],[11,22,36,106,132,144,19,53,70],[2,7,19,16,39,65,6,26,45],[4,13,33,63,89,126,13,45,71],[57,71,113,255,164,96,37,92,109],[23,95,129,218,223,200,21,125,140],[18,47,70,247,150,84,23,76,94]];
function rgb(a,k=1){return 'rgb('+a.map(n=>Math.round(n*k)).join(',')+')'}
function poly(p,col){g.beginPath();p.forEach(([x,y])=>g.lineTo(x,y));g.fillStyle=col;g.fill()}
function draw(t){
let here=$('line').getPointAtLength($('line').getTotalLength()*along(travel));$('here').setAttribute('cx',here.x);$('here').setAttribute('cy',here.y);
let j=Math.min(6,floor(travel)),f=smooth(travel-j),lin=clamp(travel-j),pal=palette[S.pal[j]].map((v,i)=>mix(v,palette[S.pal[j+1]][i],f)),storm=mix(S.storm[j],S.storm[j+1],lin),night=mix(S.night[j],S.night[j+1],lin),roll=slow?0:(.014*mix(S.swell[j],S.swell[j+1],f)+.035*storm)*sin(t*1.45),h=H*((overview?.105:high?.39:.5)+(overview?0:pitch)+(slow?0:.009*sin(t*1.7))),ca=cos(yaw),sa=sin(yaw),sunA=.18+route*.09-.05*travel,sx=W*.5+F*Math.tan(sunA-yaw),sun=clamp(cos(sunA-yaw)*4)*(1-storm)*(1-night),sy=h-H*(.07+.05*sin(travel*1.5)),R=Math.min(H,W)*.038;
g.save();g.translate(W*.5,h);g.rotate(roll);g.translate(-W*.5,-h);
let grad=g.createLinearGradient(0,-40,0,h);grad.addColorStop(0,rgb(pal.slice(0,3)));grad.addColorStop(1,rgb(pal.slice(3,6)));g.fillStyle=grad;g.fillRect(-W,-H,3*W,H*3);
if(sun>.01&&abs(sx)<3*W){grad=g.createRadialGradient(sx,sy,0,sx,sy,R*10);grad.addColorStop(0,'#fff7cc');grad.addColorStop(.24,'#ffc17a88');grad.addColorStop(1,'#ffc48300');g.globalAlpha=sun;g.fillStyle=grad;g.fillRect(sx-10*R,sy-10*R,20*R,20*R);g.beginPath();g.arc(sx,sy,R,0,7);g.fillStyle='#fffade';g.fill();g.globalAlpha=1}
if(night>0)stars.forEach(([x,y,k])=>{g.fillStyle='rgba(255,229,177,'+night*(.58+.34*sin(t+k*77))+')';g.beginPath();g.arc(((x-yaw/6.283)%1+1)%1*W,y*(h-10),.5+k*1.4,0,7);g.fill()});
for(let i=0;i<3;i++){let arrival=clamp((travel-S.terre)*1.6),departure=clamp(1-travel*.83);let height=(arrival*.05+departure*(.04+.013*route))*H;let axis=(arrival?-.13:1.03-route*.18)+i*.4-.35;let points=[[-W,h+2]];for(let x=-80;x<W+100;x+=3){let ang=yaw+Math.atan((x-W/2)/F);let z=clamp((cos(ang-axis)-.865)*7);points.push([x,h+1-height*z*(.56+.6*noise(ang*440+route*130,31*i+50)+i*.14)])}points.push([W+100,h+2]);poly(points,rgb(pal.slice(3,6),.76-i*.14))}
let w=sea.width,m=sea.height,buf=pixels.data,idx=0,wd=W*1.14,depth=H-h+W*.08;
for(let y=0;y<m;y++){let a=(y+.5)/m,z=1.8*F/(a*depth),u=z*ca,v=z*sa,fade=clamp(a*6),gloss=90+180*a;
for(let x=0;x<w;x++){let lateral=(x/w-.5)*wd/F,X=(v+lateral*u)*32,Z=(u-lateral*v+wind)*32,N=noise(X+t*5,Z+t*14)+.48*noise(X*2.8-t*13,Z*3.5+t*18),M=noise(X+1+t*5,Z+2+t*14)-noise(X+t*5,Z+t*14),q=clamp(.52+N*.66+M*2.55);let beam=(x/w*wd+W*.5-wd*.5-sx)/(gloss*.45+W*.015);let spec=sun*clamp(3.7*q-1.67)/(1+beam*beam)*1.7;let foam=clamp((q-.85)*7)*fade*(.36+storm*.59);
for(let b=0;b<3;b++)buf[idx++]=mix(pal[3+b]*.66,pal[6+b]*(.31+q*.84),.56+.44*fade)+spec*(255-b*40)+foam*(141+b*24);buf[idx++]=255}}
ctx.putImageData(pixels,0,0);g.drawImage(sea,(W-wd)/2,h,wd,depth);
if(!overview&&pilot())scenery(t,h);if(!pilot()&&storm>0)for(let i=0;i<230;i++){let x=stars[i][0]*W,y=((stars[i][1]+t*1.45)%1)*H;g.strokeStyle='rgba(216,239,255,'+.24*storm+')';g.beginPath();g.moveTo(x,y);g.lineTo(x-6,y+17);g.stroke()}
g.restore();
g.save();g.translate(W/2,h);g.rotate(roll*.34);g.translate(-W/2,-h);boat(h,roll,night,storm,t);g.restore()
}
let previous=0;function loop(now){if(!running)return;let dt=Math.min(.08,(now-old)/1000);if(pilot()&&(paused||panel.open||dlg.open)){previous=now;if(dt>.026){old=now;if(!land()&&!panel.open&&!dlg.open)draw(slow?0:clock)}}else if(dt>.026&&!document.hidden&&!dlg.open&&!panel.open){old=now;clock+=dt;let gap=viewIndex(stage)-travel;travel+=gap*(slow?1:1-Math.exp(-dt*1.6));wind+=dt*(pilot()?rate:1)*.33+gap*dt*18;if(play&&clock>deadline)go(stage+1);if(pilot())tick(Math.min(.35,(now-previous)/1000));previous=now;if(!land())draw(slow?0:clock)}anim=requestAnimationFrame(loop)}
