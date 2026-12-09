(()=>{'use strict';
const foodVideo='4mImS8-rQPY', reduce=matchMedia('(prefers-reduced-motion: reduce)');
const channels={
 food:{brand:'맛집감별사',headline:'맛있게 찍은 한 편,',count:'61만 조회',text:'한국·일본 맛집을 직접 다니며 운영하는 채널입니다. 이 기획·촬영·게시 경험을 맛간다 실습으로 연결합니다.',title:'일본 여행자 필수! 편의점 오뎅 주문법 + 종류별 맛 리뷰',source:'https://www.youtube.com/shorts/'+foodVideo,links:['https://www.instagram.com/matgamsa/','https://www.youtube.com/@matgamsa','https://www.tiktok.com/@matgamsa'],note:'2026.12.09 YouTube Shorts 인기순 첫 영상의 공개 표시값. 반올림 수치이며 운영자 사례입니다. 수강생 조회수·협찬·수익을 보장하지 않습니다.'},
 live:{brand:'쇼핑왕와이비',headline:'직접 보여준 상품에,',count:'37.4만 조회',text:'상품 발견 → 콘텐츠 → 라이브·쇼핑몰. 지금도 직접 운영하는 판매 흐름을 내 상품에 맞게 연습합니다.',title:'이걸 아기 옷으로 만들었다고? 쁘띠마인×몬치치 콜라보 실물',source:'https://www.instagram.com/reel/DeiWv-vT8G8/',links:['https://www.instagram.com/spkingyb/','https://www.youtube.com/channel/UCk2AoVnlQRfnI6xvg8PtlwQ','https://www.tiktok.com/@shoppingyb'],note:'2026.12.09 Instagram 릴스 공개 표시값. 확인한 20개 영상 중 대표 사례이며 전체 채널 최고 기록을 의미하지 않습니다. 상품 소개 영상의 조회수로, 라이브 시청자·매출·수강생 성과가 아닙니다.'}
};
const icons={Instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',YouTube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',TikTok:'<path d="M14 3v12a4 4 0 1 1-4-4M14 3c0 4 3 6 6 6"/>'};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+icons[name]+'</svg>';
function youtube(){return '<iframe class="channel-video" data-channel-youtube title="맛집감별사 실제 영상 · 편의점 오뎅 주문법" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'}
const liveMedia='<video class="channel-video" data-channel-native muted playsinline loop controls preload="metadata" poster="/assets/education-proof/design-preview/media/shopping-monchhichi21.webp" aria-label="쇼핑왕와이비 몬치치 상품 소개 영상"><source src="/assets/education-proof/design-preview/media/shopping-monchhichi21.mp4" type="video/mp4"></video>';
function section(type){const d=channels[type],s=document.createElement('section');s.className='channel-proof channel-proof--'+type;s.id='channel-'+type;s.setAttribute('aria-label',d.brand+' 실제 운영 채널');
s.innerHTML='<div class="channel-proof__layout"><div class="channel-proof__copy"><p class="channel-proof__brand">'+d.brand+' · 실제 운영 채널</p><h2>'+d.headline+'<strong class="channel-proof__count">'+d.count+'</strong></h2><p>'+d.text+'</p><nav class="channel-proof__links" aria-label="'+d.brand+' 공식 SNS">'+['Instagram','YouTube','TikTok'].map((name,i)=>'<a href="'+d.links[i]+'" target="_blank" rel="noopener noreferrer" aria-label="'+d.brand+' '+name+' 새 탭">'+icon(name)+name+'</a>').join('')+'</nav><a class="channel-proof__source" href="'+d.source+'" target="_blank" rel="noopener noreferrer">대표 영상 원본 보기 '+icon('YouTube')+'</a><small class="channel-proof__note">'+d.note+'</small></div><figure class="channel-proof__media">'+(type==='food'?youtube():liveMedia)+'<figcaption><a href="'+d.source+'" target="_blank" rel="noopener noreferrer">'+d.title+'</a></figcaption></figure></div>';return s}
const isHome=document.body.classList.contains('cinematic'),isLive=location.pathname.includes('live-course');
const anchor=document.querySelector('.proof-intro')||document.querySelector('[data-whybe-proof]');
if(anchor){(isHome?['food','live']:[isLive?'live':'food']).forEach(type=>{
 const story=isHome?document.querySelector('.'+type+'-story'):null;
 const disclosure=story?.nextElementSibling;
 if(disclosure?.classList.contains('story-disclosure'))disclosure.after(section(type));
 else anchor.before(section(type));
})}
// Replace unrelated food footage with the verified Matgamsa channel video.
document.querySelectorAll('.food-story video,.course-hero-film video').forEach(v=>{if(!v.querySelector('source[src*="jogane"]'))return;const holder=document.createElement('div');holder.innerHTML=youtube();v.replaceWith(holder.firstElementChild)});
document.querySelectorAll('.food-story .film-label').forEach(e=>e.textContent='맛집감별사 실제 채널 영상 · 운영자 사례');
if(!isLive)document.querySelectorAll('.course-hero-film figcaption').forEach(e=>e.textContent='맛집감별사 실제 영상 · 수강생 결과물 아님');
document.querySelectorAll('.food-story .destination-layer').forEach(e=>{e.innerHTML='<a href="'+channels.food.source+'" target="_blank" rel="noopener noreferrer"><img src="https://i.ytimg.com/vi/'+foodVideo+'/hqdefault.jpg" alt="맛집감별사 편의점 오뎅 영상의 실제 YouTube 썸네일" loading="lazy"></a><figcaption>맛집감별사 실제 게시 영상 · 눌러서 원본 보기</figcaption>'});
// One device language across the story, real-channel proof and course hero.
// Keep native players/links intact; the frame never blocks playback controls.
document.querySelectorAll('.continuous-film,.channel-proof__media,.course-hero-film,.destination-layer').forEach(holder=>{
 const media=[...holder.children].find(el=>el.matches('video,iframe,img,a'));
 if(!media)return;
 const shell=document.createElement('div');shell.className='device-shell';
 const screen=document.createElement('div');screen.className='device-screen';
 const hardware=document.createElement('span');hardware.className='device-hardware';hardware.setAttribute('aria-hidden','true');
 holder.insertBefore(shell,media);shell.append(screen,hardware);screen.append(media);
});
// Keep one full player per course. Channel evidence stays visible without replaying it.
document.querySelectorAll('.channel-proof__media').forEach(el=>el.remove());
document.querySelectorAll('.channel-proof').forEach(el=>el.classList.add('channel-proof--compact'));
const roots=[...document.querySelectorAll('.channel-proof')],frames=[...document.querySelectorAll('[data-channel-youtube]')],videos=[...document.querySelectorAll('[data-channel-native]')];
frames.forEach(f=>{
 const cover=document.createElement('a');cover.className='video-preview';
 cover.href=channels.food.source;cover.target='_blank';cover.rel='noopener noreferrer';
 cover.setAttribute('aria-label','맛집감별사 실제 영상 원본 보기');
 cover.innerHTML='<img src="https://i.ytimg.com/vi/'+foodVideo+'/hqdefault.jpg" alt="맛집감별사 실제 영상 미리보기"><span>실제 영상 · 원본 보기</span>';
 f.parentElement.append(cover);
});
function load(f,autoplay){if(f.src)return;f.src='https://www.youtube-nocookie.com/embed/'+foodVideo+'?enablejsapi=1&playsinline=1&rel=0&mute=1&autoplay='+(autoplay?1:0)+'&origin='+encodeURIComponent(location.origin)}
// The player can become ready after the scroll observer fires. Replay the visible
// state on YouTube's ready signal instead of treating iframe load as video-ready.
const players=new Map(),attaching=new WeakSet();
function syncPlayers(){players.forEach((p,f)=>{const r=f.getBoundingClientRect(),story=f.closest('.food-story');const active=!reduce.matches&&!document.hidden&&r.bottom>innerHeight*.15&&r.top<innerHeight*.85&&(!story||story.dataset.stage!=='2');if(active){p.mute();p.playVideo()}else p.pauseVideo()})}
function attachPlayers(){frames.forEach(f=>{if(f.src&&!attaching.has(f)&&window.YT?.Player){attaching.add(f);new YT.Player(f,{events:{onReady:e=>{players.set(f,e.target);f.parentElement.querySelector('.video-preview')?.remove();syncPlayers()},onStateChange:e=>{if(e.data===1)f.parentElement.querySelector('.video-preview')?.remove()}}})}})}
const previousReady=window.onYouTubeIframeAPIReady;
window.onYouTubeIframeAPIReady=()=>{previousReady?.();attachPlayers()};
const api=document.createElement('script');api.src='https://www.youtube.com/iframe_api';document.head.append(api);
const mediaObserver=new IntersectionObserver(entries=>entries.forEach(e=>{const el=e.target,on=e.isIntersecting&&!document.hidden;if(el.tagName==='IFRAME'){if(on)load(el,!reduce.matches);syncPlayers()}else if(on&&!reduce.matches){el.play().catch(()=>{})}else el.pause()}),{rootMargin:'600px 0px',threshold:0});
[...frames,...videos].forEach(e=>mediaObserver.observe(e));
frames.forEach(f=>f.addEventListener('load',attachPlayers));
let pending=false;addEventListener('scroll',()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;syncPlayers()})},{passive:true});
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');reveal.unobserve(e.target)}}),{threshold:.12});
roots.forEach(r=>r.classList.add('is-visible'));
const deepLink=[...roots,...document.querySelectorAll('[data-story]')].find(r=>'#'+r.id===location.hash);
if(deepLink)requestAnimationFrame(()=>deepLink.scrollIntoView({behavior:'instant',block:'start'}));
document.addEventListener('visibilitychange',()=>{syncPlayers();if(document.hidden)videos.forEach(v=>v.pause())});
// The pinned story already has its own CTA: never stack the fixed signup bar on it.
const applyBar=document.querySelector('.sticky-apply');
function syncApplyBar(){
 if(!applyBar)return;
 const inStory=[...document.querySelectorAll('[data-story]')].some(el=>{
  const r=el.getBoundingClientRect();return r.top<innerHeight*.25&&r.bottom>innerHeight*.5;
 });
 applyBar.classList.toggle('is-story-hidden',inStory);applyBar.inert=inStory;
}
addEventListener('scroll',syncApplyBar,{passive:true});addEventListener('resize',syncApplyBar);
syncApplyBar();
})();
