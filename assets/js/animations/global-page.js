import {gsap,reduceMotion} from './global.js';
export function initGlobalPage(){
 if(!gsap||reduceMotion||performance.now()>1200||!document.body.classList.contains('home-page'))return;
 try{if(sessionStorage.getItem('oa-intro-seen'))return;sessionStorage.setItem('oa-intro-seen','1')}catch{return}
 const layer=document.createElement('div');layer.className='intro-layer';layer.setAttribute('aria-hidden','true');layer.innerHTML='<img class="mark" src="assets/images/brand/emblem-on-dark.svg" alt=""><span class="intro-wordmark">oneaccord</span><span class="intro-line"></span>';document.body.append(layer);
 const tl=gsap.timeline({onComplete:()=>layer.remove()});tl.fromTo(layer,{opacity:0},{opacity:1,duration:.16}).fromTo(layer.querySelectorAll('.mark,.intro-wordmark'),{y:10,opacity:0},{y:0,opacity:1,duration:.28,stagger:.06},'-=.05').fromTo(layer.querySelector('.intro-line'),{scaleX:0},{scaleX:1,duration:.32,ease:'power2.inOut'},'-=.12').to(layer,{opacity:0,duration:.28,delay:.12,onComplete:()=>layer.remove()});
 window.setTimeout(()=>layer.remove(),1150);
}
