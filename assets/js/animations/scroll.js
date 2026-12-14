import {gsap,ScrollTrigger,reduceMotion,reveal,revealGroup,observeAdded} from './global.js';
export function initScroll(){
 if(!gsap)return;
 document.querySelectorAll('.page-hero').forEach(hero=>{const bits=hero.querySelectorAll('.eyebrow,h1,p,.actions');gsap.from(bits,{y:reduceMotion?0:18,opacity:0,duration:reduceMotion?.3:.62,stagger:reduceMotion?0:.07,ease:'power3.out',clearProps:'all'})});
 document.querySelectorAll('.section-head').forEach(el=>reveal(el,{y:22,duration:.65}));
 document.querySelectorAll('.section .split>div:first-child,.content h2').forEach(el=>reveal(el,{y:20,duration:.62}));
 document.querySelectorAll('.grid-3,.grid-2').forEach(group=>revealGroup(group.children,{stagger:.09,y:22}));
 document.querySelectorAll('.steps .step').forEach((el,i)=>reveal(el,{y:16,duration:.55,delay:(i%6)*.035}));
 document.querySelectorAll('.art-panel,.phones').forEach((el,i)=>{if(el.closest('.hero'))return;reveal(el,{y:28,duration:.85})});
 document.querySelectorAll('.photo-card img').forEach(el=>{if(reduceMotion||!ScrollTrigger)return;gsap.fromTo(el,{clipPath:'inset(10% 0 10% 0)',scale:1.025},{clipPath:'inset(0% 0 0% 0)',scale:1,duration:.85,ease:'power2.out',scrollTrigger:{trigger:el.closest('.photo-card'),start:'top 92%',once:true},clearProps:'clipPath,transform'})});
 document.querySelectorAll('.event-art').forEach(el=>{if(el.dataset.motionBound)return;el.dataset.motionBound='true';if(ScrollTrigger&&!reduceMotion)gsap.fromTo(el,{clipPath:'inset(12% 0 12% 0)',scale:.96},{clipPath:'inset(0% 0 0% 0)',scale:1,duration:.9,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 90%',once:true},clearProps:'clipPath,transform'})});
 const animateDynamic=el=>{if(el.matches('.feature')||el.matches('.ad-slot'))reveal(el,{y:18,duration:.55});const host=el.closest?.('[data-live-ads]');if(host)reveal(host,{y:12,duration:.5});el.querySelectorAll?.('.feature,.ad-slot').forEach(x=>reveal(x,{y:18,duration:.55}))};
 document.querySelectorAll('[data-announcements],[data-testimonials],[data-live-ads]').forEach(root=>observeAdded(root,'.feature, a[data-ad-click]',animateDynamic));
 const pass=document.querySelector('.art-panel .pass');if(pass&&!reduceMotion&&ScrollTrigger){const qr=pass.querySelector('.qr');if(qr){gsap.set(qr,{'--scan-progress':'0%'});gsap.to(qr,{'--scan-progress':'100%',duration:1.8,ease:'none',repeat:-1,repeatDelay:1.8,scrollTrigger:{trigger:pass,start:'top 85%',end:'bottom 15%',toggleActions:'play pause resume pause'}})}}
}
