// A small unfolding sequence, followed by the original leafy entrance.
(() => {
 const wrapper=document.createElement('section');wrapper.className='gift-wrap';wrapper.setAttribute('aria-label','A gift for your garden');
 const bowPart=name=>`<span class="bow-piece ${name}"><img src="/heard-a-birdy/assets/gift-bow-v3.png" alt="" width="1254" height="1254"></span>`;
 wrapper.innerHTML=`<div class="paper top" aria-hidden="true"></div><div class="paper bottom" aria-hidden="true"></div><div class="paper left" aria-hidden="true"></div><div class="paper right" aria-hidden="true"><span class="paper-stamp" data-song="robin"><img src="/heard-a-birdy/assets/kat/robin.webp" alt=""></span></div><button class="parcel-button" type="button" aria-label="Unwrap your gift"><span class="bow" aria-hidden="true">${bowPart('bow-left')}${bowPart('bow-right')}${bowPart('bow-knot')}</span><span class="tag">Unwrap your gift<small>Pull the bow to unwrap</small></span></button>`;
 document.body.append(wrapper);const intro=document.getElementById('intro'),button=wrapper.querySelector('button');intro.inert=true;
 const entrance=document.getElementById('entrance'),openLeaves=entrance.onclick;
 entrance.onclick=async()=>{
  await openLeaves();
  // The Hooke controller focuses the new heading; preserve its top-of-page view.
  if(typeof reviewChapter!=='function')document.getElementById('continue').focus({preventScroll:true});
 };
 // The robin on the stamp starts as the bow is pulled. Each fold lets out another bird, from the side it opens on.
 const chorus=[
  {id:'robin',at:.15,from:2.1,length:4,gain:.8,pan:.35},
  {id:'wren',at:1,from:3.05,length:6,gain:.55,pan:-.15},
  {id:'blackbird',at:1.5,from:1.15,length:8,gain:.75,pan:-.65},
  {id:'song-thrush',at:2.2,from:1.15,length:7.5,gain:.6,pan:.65},
  {id:'goldfinch',at:3.2,from:8.1,length:3.9,gain:.6,pan:-.4},
  {id:'chaffinch',at:4.6,from:.6,length:4,gain:.55,pan:.2}
 ];
 // Have the songs ready, once the page itself has loaded.
 const ready=()=>{if(birdsongOn&&!wrapper.hidden)HookeSongs.fetch(chorus.map(part=>part.id));};
 if(document.readyState==='complete')ready();else addEventListener('load',ready);
 button.onclick=async()=>{
  if(button.disabled)return;button.disabled=true;
  if(birdsongOn)HookeSongs.chorus(chorus);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  wrapper.classList.add('unwrapping');
  if(!reduced){
   // Follow the actual animation completion, including each staggered flap.
   // Cancellation (for example changing motion preferences) also releases entry.
   await Promise.all(wrapper.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
  }
  // Unwrapping reveals the invitation. Opening the forest is a separate gesture.
  wrapper.hidden=true;intro.inert=false;entrance.focus();
 };
 // Direct story review URLs remain useful; ordinary visits always start wrapped.
 const reviewValue=new URLSearchParams(location.search).get('scene');
 const hasReview=typeof reviewChapter==='function'?reviewChapter(reviewValue)!==null:reviewValue!==null;
 if(hasReview){wrapper.hidden=true;intro.inert=false;}
})();
