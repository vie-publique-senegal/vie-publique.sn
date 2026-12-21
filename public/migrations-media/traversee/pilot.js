const VOICE_ENABLED=false;
let side=0,rate=1,high=false,voice=false,phase=0,elapsed=0,paused=false,guide=false;
const span=()=>12,pilot=()=>route===0,land=()=>pilot()&&(stage===0||stage===9),viewIndex=n=>pilot()?Math.min(7,Math.max(0,n-1)):n;
function silence(){if(window.speechSynthesis)speechSynthesis.cancel()}
function speak(){
 silence();if(!VOICE_ENABLED||!voice||paused||!running||dlg.open||panel.open||!pilot())return;
 let u=new SpeechSynthesisUtterance((phase===2?'Repère. ':'')+story.children[2].textContent);u.lang='fr-FR';u.rate=1.1*rate;
 const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('fr'));if(voices.length)u.voice=voices[0];speechSynthesis.speak(u)
}
const panel=$('panel');
function face(k){
 if(k===2&&!steps[stage])k=0;
 phase=k;story.scrollTop=0;const row=chapters[stage];side=k===2?side:k;
 if(k===1)k=phase=0;
 const card=k===0?ref(row[3],row[1],row[0],row[2]):steps[stage];
 $('eyebrow').textContent=card[0];
 story.children[1].textContent=card[1];
 story.children[2].textContent=card[2];
 const link=story.children[3];link.hidden=false;link.href=card[4];link.removeAttribute('href');link.textContent='Source : '+card[3].replace(' ↗','');
 $('notice').textContent=land()?'Carte schématique':'Scène reconstituée · mer et ciel simulés · silhouettes illustratives';
  for(let i=0;i<3;i++)$('faces').children[i].setAttribute('aria-pressed',i===k);
 $('faces').children[2].hidden=!steps[stage];$('faces').children[1].hidden=stage!==9;
 speak()
}
function update(){
 document.body.classList.toggle('pilot',running&&pilot());
 if(!pilot()){$('angle').hidden=false;$('angle').textContent=high?'Ensemble':'Vue haute';$('notice').textContent='Reconstitution';return}
 $('still').hidden=!land();$('still').style.backgroundPosition=stage?'30% 8%':'30% 97%';
  $('angle').hidden=land();$('look').hidden=land();$('mini').style.visibility=land()?'hidden':'';
 $('look').textContent='Glissez pour regarder à 360°';
 $('counter').textContent=(stage+1)+' / 10';$('next').textContent=stage===9?'Carte':'Suite';
 $('auto').disabled=false;elapsed=0;face(guide?0:side);
 refresh();if(!KIOSK)try{localStorage.setItem('recit-'+S.id,String(stage))}catch{}
}
function refresh(){
 if(!pilot())return;
 $('auto').textContent=guide?(paused?'Reprendre':'Pause'):'Guidé';
 $('auto').setAttribute('aria-pressed',guide&&!paused);
 $('duration').hidden=!guide;$('duration').max=span();$('duration').value=elapsed;
 $('speed').textContent=String(rate).replace('.',',')+'×';
 $('angle').textContent=overview?'À bord':high?'Ensemble':'Vue haute';
 $('read').setAttribute('aria-pressed',voice);
}
function free(){guide=paused=false;refresh()}
function guided(on=true){guide=true;paused=!on;refresh();if(paused)silence();else speak()}
function setStory(i){S=stories[i];chapters=S.chapters;links[0]=S.segs.join(' ');setMarks();buildBoat(S.boat);$('world').setAttribute('aria-label','À bord de la pirogue, '+S.boat.total+' silhouettes assises côte à côte, sans visages.');$('scaleNote').innerHTML='<b>'+S.note[0]+'</b><span>'+S.note[1]+'</span>';if(window.placeStory)placeStory()}
function begin(auto,n=0){guide=auto;paused=false;side=0;high=false;start(0);if(n)go(n)}
function openStory(i,auto=true){setStory(i);begin(auto)}
function resumeButton(){
 // Reprise désactivée tant qu'il y a deux récits : chaque carte relance le sien depuis le début.
}
resumeButton();
$('faces').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{free();face(k)});
$('speed').onclick=()=>{rate=rate===1?1.25:rate===1.25?.75:1;refresh();if(guide&&!paused)speak()};
$('angle').onclick=()=>{
 if(overview){high=false;setOverview(false)}
 else if(high){if(guide)guided(false);if(play)automatic(false);setOverview(true)}
 else high=true;
 yaw=pitch=0;refresh();$('angle').textContent=overview?'À bord':high?'Ensemble':'Vue haute'
};
$('read').hidden=!VOICE_ENABLED||!window.speechSynthesis;
$('read').onclick=()=>{voice=!voice;refresh();speak()};
$('chapters').onclick=()=>{
 if(guide)guided(false);silence();$('list').replaceChildren();
 chapters.forEach(([title,place],i)=>{let b=document.createElement('button');b.textContent=String(i+1).padStart(2,'0')+'   ·   '+title;b.setAttribute('aria-current',stage===i?'step':'false');b.onclick=()=>{panel.close();jump(i)};$('list').append(b)});
 panel.showModal()
};
function tick(dt){
 if(!guide||paused)return;
 elapsed+=dt*rate;
 if(elapsed>=span()){if(stage===9){free();$('auto').textContent='Rejouer';return}go(stage+1);return}
 if(phase)face(0);$('duration').value=elapsed
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){if(pilot()&&guide)guided(false);silence();audio.pause();soundState()}});
function soundState(){$('sound').classList.toggle('on',!audio.paused);$('sound').setAttribute('aria-label',audio.paused?'Activer le son':'Couper le son');$('sound').setAttribute('aria-pressed',!audio.paused)}
function scenery(t,h){
 const horizon=(a)=>W*.5+F*Math.tan(a-yaw);
 if(travel<.9||travel>S.terre+.1){
 const dusk=false,arrival=travel>S.terre+.1;
 g.save();g.globalAlpha=arrival?clamp((travel-S.terre-.1)*1.8):clamp(1-travel*1.15);
 for(let i=0;i<115;i++){
 let a=(i-57)*.009+(arrival?-.13:.33);if(cos(a-yaw)<.45)continue;
 let x=horizon(a),w=F*.013,k=F*(.004+stars[i][0]*.011)*(1-Math.abs(i-57)/61);
 g.fillStyle=dusk?'#0a1c2e':arrival?'#476877':'#3b4145';g.fillRect(x,h-k,w,k+1);
 if(k>w*.9){g.fillStyle=dusk?'#ffdc94':'#fff0c5a1';g.fillRect(x+w*.25,h-k+2,2,2);if(dusk){g.fillStyle='#feb86660';g.fillRect(x,h+3+4*sin(i+t),1,stars[i][1]*20)}}
 }
 g.restore()
 }
 // Jours de dérive : un cargo passe au loin, sans s'arrêter (AP). Silhouette illustrative.
 if(S.cargo!==null&&abs(travel-S.cargo)<.85){
 const a=-.3+((t*.004)%.55);
 if(cos(a-yaw)>.5){let x=horizon(a),y=h+H*.012;g.save();g.globalAlpha=clamp(1-abs(travel-S.cargo)*1.3)*.9;g.translate(x,y);g.scale(F/1500,F/1500);
 poly([[-150,-16],[120,-16],[150,-26],[138,0],[-140,0]],'#0b151b');g.fillStyle='#15232c';for(let j=-128;j<70;j+=22)g.fillRect(j,-34,19,18);g.fillStyle='#1b2c36';g.fillRect(84,-52,30,36);g.fillStyle='#ffe9b5';g.fillRect(92,-46,4,4);g.fillRect(104,-46,4,4);g.fillRect(-146,-22,4,4);g.restore()}
 }
 if(abs(travel-S.navire)<.85&&cos(.22-yaw)>.6){
 let x=horizon(.22),y=h+H*.038+sin(t*1.4)*2;g.save();g.globalAlpha=clamp(1-abs(travel-S.navire)*1.3);
 g.translate(x,y);g.scale(F/900,F/900);g.rotate(.03*sin(t));poly([[-68,-16],[43,-14],[76,-21],[57,0],[-55,0]],S.coque);g.fillStyle='#eee3cf';g.fillRect(-42,-32,66,16);g.fillRect(-25,-42,42,12);g.fillRect(-6,-62,2,20);
 g.fillStyle='#163950';for(let j=-21;j<=10;j+=10)g.fillRect(j,-40,7,6);
 g.fillStyle='#fff4c2';g.fillRect(-7,-64,5,4);g.restore()
 }
}

story.children[3].onclick=()=>{if(pilot()){if(guide)guided(false);silence()}else automatic(false)};
