export const gsap=window.gsap||null;
export const ScrollTrigger=window.ScrollTrigger||null;
export const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(gsap&&ScrollTrigger){gsap.registerPlugin(ScrollTrigger);document.documentElement.classList.add('motion-ready')}
export const ease={soft:'power3.out',gentle:'power2.out'};
export function reveal(el,{y=24,duration=.72,delay=0,once=true,fromOpacity=0}={}){
 if(!gsap||!el||el.dataset.motionBound)return;el.dataset.motionBound='true';
 const vars={y,opacity:fromOpacity,duration:reduceMotion?.35:duration,delay:reduceMotion?0:delay,ease:ease.soft,clearProps:'transform,opacity'};
 if(ScrollTrigger&&!reduceMotion)vars.scrollTrigger={trigger:el,start:'top 88%',once,toggleActions:'play none none none'};
 else if(!reduceMotion){const io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){gsap.from(el,vars);io.disconnect()}},{threshold:.08});io.observe(el);return}
 gsap.from(el,vars);
}
export function revealGroup(els,{stagger=.1,y=26,useScroll=true}={}){
 const list=Array.from(els||[]).filter(el=>!el.dataset.motionBound);if(!gsap||!list.length)return;
 list.forEach(el=>el.dataset.motionBound='true');const vars={y,opacity:0,duration:reduceMotion?.35:.68,ease:ease.soft,stagger:reduceMotion?0:stagger,clearProps:'transform,opacity'};
 if(useScroll&&ScrollTrigger&&!reduceMotion)vars.scrollTrigger={trigger:list[0].parentElement||list[0],start:'top 88%',once:true};
 else if(useScroll&&!reduceMotion){const io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){gsap.from(list,vars);io.disconnect()}},{threshold:.08});io.observe(list[0]);return}
 gsap.from(list,vars);
}
export function observeAdded(root,selector,handler){
 if(!root||!window.MutationObserver)return()=>{};
 let refreshQueued=false;
 const mo=new MutationObserver(records=>{
  records.forEach(record=>record.addedNodes.forEach(node=>{
   if(node.nodeType!==1)return;if(node.matches?.(selector))handler(node);node.querySelectorAll?.(selector).forEach(handler)
  }));
  if(ScrollTrigger&&!refreshQueued){refreshQueued=true;requestAnimationFrame(()=>{ScrollTrigger.refresh();refreshQueued=false})}
 });
 mo.observe(root,{childList:true,subtree:true});return()=>mo.disconnect();
}
export function bindHover(el,{y=-3,scale=1.015}={}){
 if(!gsap||reduceMotion||el.dataset.hoverBound)return;el.dataset.hoverBound='true';
 const to=gsap.quickTo(el,'y',{duration:.25,ease:'power2.out'});
 el.addEventListener('pointerenter',()=>{to(y);gsap.to(el,{scale,duration:.25,ease:'power2.out',overwrite:true})});
 el.addEventListener('pointerleave',()=>{to(0);gsap.to(el,{scale:1,duration:.25,ease:'power2.out',overwrite:true})});
}
