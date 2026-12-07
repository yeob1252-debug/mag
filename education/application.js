(() => {
const form=document.getElementById('courseApplicationForm'),status=document.getElementById('applicationStatus'),button=form.querySelector('button[type=submit]');
const params=new URLSearchParams(location.search);if(params.get('course')==='live')form.elements.course.value='live';
let id=null,nonce=null,busy=false,done=false;
const video=document.getElementById('applyVideo'),label=document.getElementById('mediaLabel');
function courseChange(){const live=form.elements.course.value==='live';const base='/assets/education-proof/design-preview/media/'+(live?'shopping-monchhichi21':'jogane-story23');video.poster=base+'.webp';video.src=base+'.mp4';label.textContent=live?'상품을 소개하고, 내 판매방송을 시작하는 하루':'직접 찍고, 내 채널에 올리는 첫 콘텐츠';if(!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});else video.pause();}
form.elements.course.forEach(r=>r.addEventListener('change',courseChange));courseChange();
async function getNonce(){const r=await fetch('/api/course-application',{credentials:'same-origin',cache:'no-store'});const j=await r.json();if(!r.ok||!j.nonce)throw Error('connection');nonce=j.nonce;}
form.addEventListener('submit',async e=>{e.preventDefault();if(busy||done||!form.reportValidity())return;busy=true;button.disabled=true;button.setAttribute('aria-busy','true');button.querySelector('span').textContent='시트에 저장 중…';status.className='';status.textContent='접수 확인 중입니다. 화면을 닫지 말아주세요.';
const d=Object.fromEntries(new FormData(form));d.privacy_consent=form.elements.privacy_consent.checked;id ||= (d.name.startsWith('[TEST]')?'TEST-':'')+'EDU-'+crypto.randomUUID().toUpperCase();d.submission_id=id;d.origin_page=location.pathname+'?course='+d.course;
try{await getNonce();const r=await fetch('/api/course-application',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Request-Nonce':nonce},body:JSON.stringify(d)});const j=await r.json();if(!r.ok||!j.ok||!j.stored||j.submissionId!==id)throw Error('save');done=true;status.textContent='시트 저장이 확인되었습니다.';document.getElementById('receiptId').textContent=id;document.getElementById('applicationReceipt').hidden=false;button.querySelector('span').textContent='접수 완료';form.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);}
catch(err){status.className='error';status.textContent='저장 완료를 확인하지 못했습니다. 입력 내용은 유지됩니다. 잠시 후 같은 버튼으로 다시 확인해 주세요.';button.disabled=false;button.querySelector('span').textContent='접수 다시 확인하기';}
finally{busy=false;button.removeAttribute('aria-busy');}});
})();
