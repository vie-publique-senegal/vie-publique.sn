// Carte de situation des étapes à terre : au départ, zoom du large vers Fass Boye ; au bilan, vue d'ensemble et tracé.
// Positions approximatives sur un fond schématique (mention à l'écran).
const loc=$('locate');let locAnim=0;
function frame(s,fx,fy,px,py){
 const ui=innerWidth>=2400&&innerHeight>=1300?1.8:1,u=ui/s;
 loc.setAttribute('viewBox',[fx-px/s,fy-py/s,innerWidth/s,innerHeight/s].join(' '));
 loc.querySelectorAll('[data-r]').forEach(e=>e.setAttribute('r',e.dataset.r*u));
 loc.querySelectorAll('[data-f]').forEach(e=>{e.setAttribute('font-size',e.dataset.f*u);e.setAttribute('stroke-width',4*u);e.setAttribute('dx',(e.dataset.dx||0)*u);e.setAttribute('dy',(e.dataset.dy||0)*u)});
 loc.querySelectorAll('[data-w]').forEach(e=>e.setAttribute('stroke-width',e.dataset.w*u))
}
function locate(){
 cancelAnimationFrame(locAnim);const on=running&&land();loc.toggleAttribute('hidden',!on);if(!on)return;
 const Wd=innerWidth,Hd=innerHeight,s0=Math.max(Wd/950,Hd/1100),narrow=Wd<=760||Hd>Wd,end=stage===9;
 loc.classList.toggle('end',end);
 // Bilan : tout le trajet (Canaries, Sal, Fass Boye) à droite du texte ; sur écran étroit, Sal et Fass Boye sous le texte.
 const L=S.fin.large,E=S.fin.etroit,fin=narrow?[s0*E[0],E[1],E[2],Wd/2,Hd*E[3]]:[Hd*L[0],L[1],L[2],Wd*.68,Hd*.47];
 const a=end?fin:[s0,705,900,Wd/2,Hd/2],b=end?fin:[s0*3.1,S.lieu[0],S.lieu[1],narrow?Wd*.5:Wd*.68,narrow?Hd*.72:Hd*.52],t0=performance.now();
 (function step(now){
  const k=slow||end?1:smooth((now-t0-500)/3200);
  frame(a[0]*Math.pow(b[0]/a[0],k),...[1,2,3,4].map(i=>mix(a[i],b[i],k)));
  if(k<1)locAnim=requestAnimationFrame(step)
 })(t0)
}
const baseUpdate=update,baseBack=back;
update=function(){baseUpdate();$('notice').textContent=land()?'Carte schématique · positions approximatives':$('notice').textContent;locate()};
back=function(){baseBack();cancelAnimationFrame(locAnim);loc.setAttribute('hidden','')};
addEventListener('resize',()=>{if(running&&land())locate()});
// Dernière étape : le bouton du milieu ouvre la liste complète des sources.
const srcBtn=$('faces').children[1];srcBtn.textContent='Sources';srcBtn.onclick=()=>$('sources').click();

// Carte de situation du récit choisi : lieu de départ, tracé et repères de fin.
function placeStory(){
 const ns=loc.namespaceURI,[x,y,nom]=S.lieu;
 loc.querySelectorAll('.lieu').forEach(e=>{e.setAttribute(e.tagName==='text'?'x':'cx',x);e.setAttribute(e.tagName==='text'?'y':'cy',y)});
 loc.querySelector('text.lieu').textContent=nom;$('locLine').setAttribute('d',links[0]);
 const box=$('locFin');box.replaceChildren();
 for(const r of S.reperes){
  if(r.dot){const c=document.createElementNS(ns,'circle');c.setAttribute('cx',r.p[0]);c.setAttribute('cy',r.p[1]);c.dataset.r=6;c.setAttribute('fill','#83e2cf');box.append(c)}
  const e=document.createElementNS(ns,'text');e.setAttribute('x',r.p[0]);e.setAttribute('y',r.p[1]);e.dataset.f=r.pays?19:15;e.dataset.dx=r.dx||0;e.dataset.dy=r.dy||0;
  e.setAttribute('text-anchor',r.a||'middle');if(r.pays)e.setAttribute('class','pays');e.textContent=r.t;box.append(e)
 }
}
// Accueil : une carte par récit (photo d'illustration, lieu, date, une ligne de faits).
stories.forEach((s,i)=>{
 const b=document.createElement('button');b.className='card';if(!i)b.id='launch';
 b.innerHTML='<span class="ph" style="background-image:url('+s.photo+')"></span><span class="tx"><span class="quand">'+s.date+'</span><b>'+s.nom+'</b><span class="quoi">'+s.resume+'</span><span class="lire">▶ &nbsp;Récit · 2 min</span></span><span class="cr">'+s.credit+'</span>';
 b.onclick=()=>openStory(i);$('cards').append(b)
});
setStory(0);
