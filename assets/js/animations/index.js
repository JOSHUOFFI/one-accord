import {initHero} from './hero.js';
import {initScroll} from './scroll.js';
import {initNavigation} from './navigation.js';
import {initGlobalPage} from './global-page.js';
for(const init of [initNavigation,initHero,initScroll,initGlobalPage]){
 try{init()}catch(error){console.warn('OneAccord motion enhancement was skipped.',error);document.querySelector('.intro-layer')?.remove();if(window.gsap)window.gsap.set('[data-motion-bound],.hero-word,.hero .phone,.hero .hero-grid>div>p,.hero .actions .btn,.hero .store-note,.hero .eyebrow,.page-hero .eyebrow,.page-hero h1,.page-hero p,.page-hero .actions',{clearProps:'all'})}
}
