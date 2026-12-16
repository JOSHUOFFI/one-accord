import {gsap,reduceMotion} from './global.js';
export function initHero(){
 const hero=document.querySelector('.hero');if(!hero||!gsap)return;
 const title=hero.querySelector('h1');let words=[];
 if(title&&!title.dataset.split){const label=title.textContent.trim();title.setAttribute('aria-label',label);title.dataset.split='true';title.innerHTML=label.split(/\s+/).map(w=>`<span class="hero-word" aria-hidden="true">${w}</span>`).join(' ');words=title.querySelectorAll('.hero-word')}
 const tl=gsap.timeline({defaults:{ease:'power3.out'}});
 tl.fromTo(hero.querySelector('.eyebrow'),{y:14,opacity:0},{y:0,opacity:1,duration:.55})
  .fromTo(words,{yPercent:105,opacity:0},{yPercent:0,opacity:1,duration:reduceMotion?.35:.82,stagger:reduceMotion?0:.055,clearProps:'all'},'-=.15')
  .fromTo(hero.querySelector('.hero-grid>div:first-child>p'),{y:18,opacity:0},{y:0,opacity:1,duration:.62,clearProps:'all'},'-=.35')
  .fromTo(hero.querySelectorAll('.hero .actions .btn'),{y:12,opacity:0},{y:0,opacity:1,duration:.5,stagger:.09,clearProps:'all'},'-=.36')
  .fromTo(hero.querySelector('.store-note'),{opacity:0},{opacity:1,duration:.4,clearProps:'all'},'-=.25')
  .fromTo(hero.querySelectorAll('.phone'),{y:34,opacity:0,rotation:0,scale:.97},{y:0,opacity:1,rotation:(i)=>i===0?7:-9,scale:1,duration:.9,stagger:.14,clearProps:'opacity'},'-=.7');
 if(reduceMotion)return;
 const phones=hero.querySelector('.phones');if(phones){const mm=gsap.matchMedia();mm.add('(min-width: 900px) and (pointer: fine)',()=>{
  const move=gsap.quickTo(phones,'x',{duration:.8,ease:'power2.out'}),tilt=gsap.quickTo(phones,'rotationY',{duration:.8,ease:'power2.out'});
  const onMove=e=>{const r=phones.getBoundingClientRect();move(((e.clientX-r.left)/r.width-.5)*12);tilt(((e.clientX-r.left)/r.width-.5)*-3)},onLeave=()=>{move(0);tilt(0)};
  phones.addEventListener('pointermove',onMove);phones.addEventListener('pointerleave',onLeave);
  return()=>{phones.removeEventListener('pointermove',onMove);phones.removeEventListener('pointerleave',onLeave)};
 })}
}
