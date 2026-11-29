/* UI-only enhancements; original select controls remain the source of truth. */
(()=>{
 const update=()=>{
 document.querySelectorAll('select[data-importance]').forEach(select=>{
  if(select.nextElementSibling?.classList.contains('importance-buttons'))return;
  const group=document.createElement('div');group.className='importance-buttons';group.setAttribute('role','group');group.setAttribute('aria-label','과목 중요도');
  for(const option of select.options){const button=document.createElement('button');button.type='button';button.textContent=option.value;button.title=option.textContent;button.setAttribute('aria-label',option.textContent);button.setAttribute('aria-pressed',String(option.selected));button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));};group.append(button);}
  select.insertAdjacentElement('afterend',group);
 });
 const status=document.getElementById('focusStatus');if(status)status.classList.toggle('focus-live',status.textContent.includes('집중 측정 중'));
 document.querySelectorAll('.nav button').forEach(button=>{if(button.classList.contains('active'))button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
 };
 const observer=new MutationObserver(update);for(const id of ['priorityRows','focusStatus']){const el=document.getElementById(id);if(el)observer.observe(el,{childList:true,subtree:true,characterData:true});}update();
})();
