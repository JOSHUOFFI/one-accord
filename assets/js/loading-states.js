(()=>{
 const status=document.createElement('span');status.className='sr-only';status.id='route-loading-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status);
 const bar=document.createElement('div');bar.className='route-progress';bar.setAttribute('aria-hidden','true');bar.innerHTML='<span></span>';document.body.append(bar);
 let timer;
 const clearNavigation=()=>{clearTimeout(timer);bar.classList.remove('is-active');status.textContent='';document.body.classList.remove('is-navigating')};
 window.addEventListener('pageshow',clearNavigation);window.addEventListener('pagehide',()=>clearTimeout(timer));
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank'||link.hasAttribute('download')||link.hasAttribute('data-store'))return;
  let target;try{target=new URL(link.href,location.href)}catch{return}
  if(target.origin!==location.origin||target.pathname===location.pathname&&target.search===location.search)return;
  bar.classList.add('is-active');document.body.classList.add('is-navigating');status.textContent='Loading page…';
  timer=setTimeout(()=>{bar.classList.remove('is-active');document.body.classList.remove('is-navigating');status.textContent=''},12000);
 });
 document.querySelectorAll('form[data-provider="netlify"]').forEach(form=>form.addEventListener('submit',()=>{
  if(!form.reportValidity())return;const button=form.querySelector('[type="submit"]');if(!button||button.disabled)return;
  form.setAttribute('aria-busy','true');button.setAttribute('aria-busy','true');button.disabled=true;button.dataset.idleLabel=button.textContent.trim();button.textContent='Sending…';
  const message=form.querySelector('.form-status');if(message)message.textContent='Sending your message…';
 }));
 document.addEventListener('submit',event=>{const form=event.target;if(!(form instanceof HTMLFormElement))return;requestAnimationFrame(()=>{const button=form.querySelector('[type="submit"]');if(!button||!button.disabled)return;form.setAttribute('aria-busy','true');button.setAttribute('aria-busy','true');const observer=new MutationObserver(()=>{if(!button.disabled){button.removeAttribute('aria-busy');form.removeAttribute('aria-busy');observer.disconnect()}});observer.observe(button,{attributes:true,attributeFilter:['disabled']})})});
 const watchImage=image=>{
  const card=image.closest('.photo-card,.media-frame')||image.parentElement;if(!card)return;
  const done=()=>{card.classList.remove('is-loading');card.setAttribute('aria-busy','false');if(!image.naturalWidth)card.classList.add('is-error')};
  card.classList.add('is-loading');card.setAttribute('aria-busy','true');
  if(image.complete){done();return}image.addEventListener('load',done,{once:true});image.addEventListener('error',done,{once:true});
 };
 window.OneAccordLoading={watchImage};document.querySelectorAll('.photo-card img,[data-media-loading]').forEach(watchImage);
})();
