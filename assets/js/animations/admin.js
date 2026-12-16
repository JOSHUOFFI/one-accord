import {gsap,reduceMotion,revealGroup,observeAdded} from './global.js';
try{if(gsap){
 const login=document.querySelector('.auth-card');if(login)gsap.from(login,{y:reduceMotion?0:18,opacity:0,duration:reduceMotion?.25:.58,ease:'power3.out',clearProps:'all'});
 const content=document.querySelector('#view-content');
 if(content){
  const animateNew=()=>{
   const stats=content.querySelectorAll('.stat:not([data-motion-bound])');
   if(stats.length){revealGroup(stats,{stagger:.055,y:12,useScroll:false});stats.forEach(card=>{const n=card.querySelector('strong'),value=Number(n?.textContent);if(n&&Number.isFinite(value)&&!reduceMotion){const proxy={v:0};gsap.to(proxy,{v:value,duration:.48,ease:'power2.out',onUpdate:()=>n.textContent=Math.round(proxy.v)})}})}
   const rows=content.querySelectorAll('tbody tr:not([data-motion-bound])');if(rows.length)revealGroup(rows,{stagger:.018,y:6,useScroll:false});
   const panel=content.querySelector('.panel-grid:not([data-motion-bound])');if(panel){panel.dataset.motionBound='true';gsap.from(panel,{y:10,opacity:0,duration:.4,ease:'power2.out',clearProps:'all'})}
  };
  const mo=new MutationObserver(animateNew);mo.observe(content,{childList:true,subtree:true});animateNew();
 }
 const nav=document.querySelector('#side-nav');nav?.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!reduceMotion)gsap.fromTo(b,{x:-5},{x:0,duration:.25,ease:'power2.out',clearProps:'transform'})});
 const d=document.querySelector('#record-dialog');if(d){d.addEventListener('close',()=>gsap.set(d,{clearProps:'transform,opacity'}));const mo=observeAdded(document.querySelector('#record-content'),'h2',()=>gsap.from(d,{scale:.985,y:8,opacity:0,duration:reduceMotion?.2:.25,ease:'power2.out',clearProps:'all'}))}
}}catch(error){console.warn('Admin motion enhancement was skipped.',error);gsap?.set('[data-motion-bound],.auth-card,#record-dialog',{clearProps:'all'})}
