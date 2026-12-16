import {gsap,reduceMotion,bindHover} from './global.js';
export function initNavigation(){
 document.querySelectorAll('.menu').forEach(button=>button.addEventListener('click',()=>{
  const nav=button.nextElementSibling;if(!nav?.classList.contains('open')||!gsap)return;
  gsap.fromTo(nav,{opacity:0,y:-8},{opacity:1,y:0,duration:reduceMotion?.2:.3,ease:'power2.out',clearProps:'transform,opacity'});
  gsap.fromTo(nav.querySelectorAll('a'),{y:-5,opacity:0},{y:0,opacity:1,duration:reduceMotion?.2:.3,stagger:reduceMotion?0:.035,clearProps:'all'});
 }));
 document.querySelectorAll('.btn,.nav a,.tag,.faq-q').forEach(el=>bindHover(el,{y:el.classList.contains('btn')?-2:-1,scale:1.005}));
 document.querySelectorAll('.faq-q').forEach(button=>button.addEventListener('click',()=>{
  const panel=button.nextElementSibling;if(!panel||!gsap)return;const opening=button.getAttribute('aria-expanded')==='true';
  if(opening){panel.style.display='block';gsap.fromTo(panel,{height:0,opacity:0},{height:'auto',opacity:1,duration:reduceMotion?.18:.32,ease:'power2.out',onComplete:()=>gsap.set(panel,{clearProps:'height,opacity'})})}
  else gsap.to(panel,{height:0,opacity:0,duration:reduceMotion?.18:.25,ease:'power2.in',onComplete:()=>{panel.style.display='';gsap.set(panel,{clearProps:'height,opacity'})}});
 }));
}
