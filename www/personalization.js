// Personal study preferences, weighted planner and contextual encouragement.
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const defaults={preferredStart:'09:00',preferredEnd:'19:00',preferredAny:false,sessionMinutes:60,breakMinutes:10,weekends:false,maxHoursPerDay:12,balanceLoad:true,totalLoadHours:8,prioritizeDifficulty:true,deadlinePriority:true,includeReview:false,style:'balanced'};
const legacyWindows={dawn:['00:00','05:00'],earlyMorning:['05:00','09:00'],morning:['09:00','12:00'],afternoon:['12:00','17:00'],evening:['17:00','21:00'],lateNight:['21:00','23:59']};
state.settings??={start:9,end:19};
state.settings.profile={...defaults,...(state.settings.profile||{})};
function profile(){
 const p=state.settings.profile={...defaults,...(state.settings.profile||{})};
 if(p.preferredTime&&(!p.preferredStart||!p.preferredEnd)){
  const range=legacyWindows[p.preferredTime]||['09:00','19:00'];
  p.preferredStart=range[0];p.preferredEnd=range[1];p.preferredAny=p.preferredTime==='any';
  delete p.preferredTime;
 }
 return p;
}
const escText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderProfile(){
 const host=$('#personalStudySettings');if(!host)return;const p=profile();
 host.innerHTML=`<div class="profile-grid">
 <div class="profile-field profile-time-range"><label for="prefTimeStart">선호 공부 시간대</label>
 <div class="row"><input id="prefTimeStart" type="time" value="${p.preferredStart}" aria-label="선호 시작 시간"><span>부터</span><input id="prefTimeEnd" type="time" value="${p.preferredEnd}" aria-label="선호 종료 시간"></div>
 <label class="profile-check"><input id="prefAnyTime" type="checkbox"> 시간대 제한 없이 공부 가능</label>
 <small>종료 시간이 시작 시간보다 빠르면 자정을 넘어가는 시간대로 적용합니다.</small></div>
 <div class="profile-field"><label for="prefSession">한 번에 공부할 시간 (시간)</label><input id="prefSession" type="number" min="0.25" max="4" step="0.25" value="${p.sessionMinutes/60}"><small>0.25~4시간, 15분 단위</small></div>
 <div class="profile-field"><label for="prefBreak">공부 사이 휴식 시간 (분)</label><input id="prefBreak" type="number" min="0" max="180" step="5" value="${p.breakMinutes}"><small>0~180분, 5분 단위</small></div>
 <div class="profile-field"><label for="prefMaxHours">하루 최대 공부량 (시간)</label><input id="prefMaxHours" type="number" min="1" max="12" step="0.5" value="${p.maxHoursPerDay}"><small>1~12시간, 30분 단위</small></div>
 <div class="profile-field"><label for="prefTotalLoad">하루 전체 일정 상한 (시간)</label><select id="prefTotalLoad"><option value="8">8시간</option><option value="9">9시간</option></select><label class="profile-check"><input id="prefBalanceLoad" type="checkbox"> 수업량에 맞춰 공부 부담 분산</label><small>수업이 5시간 이상인 날은 공부를 하루 최대 2시간으로 제한합니다. 수업·시간이 있는 개인 일정·공부 시간을 합산합니다. 부담 분산을 끄면 기존 공부량 제한을 사용합니다.</small></div>
 <div class="profile-field"><label for="prefStyle">전체 학습 스타일</label><select id="prefStyle"><option value="balanced">균형형 · 과목을 골고루</option><option value="focused">집중형 · 중요 과목 우선</option><option value="deadline">마감 우선형 · 급한 일정 우선</option></select></div>
 <div class="profile-field"><label>공부 가능한 요일</label><label class="profile-check"><input id="prefWeekend" type="checkbox"> 토요일·일요일 우선 배치 (부족하면 평일)</label></div></div>
 <h3 class="profile-section-title">나의 학습 성향</h3><div class="profile-checks">
 <label class="profile-check"><input id="prefDifficulty" type="checkbox"> 어려운 과목을 집중이 잘 될 때 먼저 공부하고 싶어요.</label>
 <label class="profile-check"><input id="prefDeadline" type="checkbox"> 마감일이 가까운 시험을 우선하고 싶어요.</label>
 <label class="profile-check"><input id="prefReview" type="checkbox"> 짧은 단위로 나누어 자주 복습하고 싶어요.</label>
 </div><div class="profile-summary" id="profileSummary"></div>`;
 $('#prefAnyTime').checked=!!p.preferredAny;$('#prefBalanceLoad').checked=p.balanceLoad!==false;$('#prefTotalLoad').value=String(Number(p.totalLoadHours)===9?9:8);
 $('#prefSession').value=String(p.sessionMinutes/60);$('#prefBreak').value=String(p.breakMinutes);$('#prefMaxHours').value=String(p.maxHoursPerDay);$('#prefStyle').value=p.style;$('#prefWeekend').checked=!!p.weekends;$('#prefDifficulty').checked=!!p.prioritizeDifficulty;$('#prefDeadline').checked=!!p.deadlinePriority;$('#prefReview').checked=!!p.includeReview;summary();
}
function readProfile(){
 const start=$('#prefTimeStart').value||'09:00',end=$('#prefTimeEnd').value||'19:00';
 const session=Math.max(15,Math.min(240,Math.round(Number($('#prefSession').value)*60)||60));
 const rest=Math.max(0,Math.min(180,Number($('#prefBreak').value)||0));
 const cap=Math.max(1,Math.min(12,Number($('#prefMaxHours').value)||12));
 return {preferredStart:start,preferredEnd:end,preferredAny:$('#prefAnyTime').checked,sessionMinutes:session,breakMinutes:rest,maxHoursPerDay:cap,balanceLoad:$('#prefBalanceLoad').checked,totalLoadHours:Number($('#prefTotalLoad').value)===9?9:8,style:$('#prefStyle').value,weekends:$('#prefWeekend').checked,prioritizeDifficulty:$('#prefDifficulty').checked,deadlinePriority:$('#prefDeadline').checked,includeReview:$('#prefReview').checked};
}
function summary(){
 const p=readProfile(),range=p.preferredAny?'시간대 제한 없음':`${p.preferredStart}~${p.preferredEnd}`;
 $('#profileSummary').textContent=`현재 설정: ${range} · 1회 ${Number((p.sessionMinutes/60).toFixed(2))}시간 · 휴식 ${p.breakMinutes}분 · 하루 최대 ${p.maxHoursPerDay}시간 · ${p.balanceLoad?'전체 일정 최대 '+p.totalLoadHours+'시간 · 부담 분산':'부담 분산 해제'} · ${p.weekends?'주말 우선':'평일만'} · ${{balanced:'균형형',focused:'집중형',deadline:'마감 우선형'}[p.style]}`;
}
async function saveProfile(){
 state.settings.profile=readProfile();
 try{localStorage.setItem('campusflow-demo-v2',JSON.stringify(state));}catch(e){toast('맞춤 설정을 브라우저에 저장하지 못했습니다.');return;}
 $('#priorityResult').innerHTML='';summary();
 try{await window.CampusCloud.flushNow();toast('학습 설정을 계정에 저장했습니다.');}catch(e){toast('기기에 저장했습니다. 클라우드 저장 실패: '+e.message);}
}
window.CampusProfile={refresh:()=>{renderProfile();summary();renderMotivation();}};
$('#savePersonalProfile')?.addEventListener('click',saveProfile);
$('#resetPersonalProfile')?.addEventListener('click',()=>{state.settings.profile={...defaults};renderProfile();saveProfile();});
$('#personalStudySettings')?.addEventListener('input',summary);$('#personalStudySettings')?.addEventListener('change',summary);
renderProfile();
// Keep manual task/event entry available alongside the assistant.
const addTaskButton=$('#addTask');if(addTaskButton){addTaskButton.textContent='＋ 직접 일정 등록';addTaskButton.onclick=()=>taskForm();const aiButton=document.createElement('button');aiButton.type='button';aiButton.className='ghost';aiButton.textContent='AI 도우미에게 요청';aiButton.onclick=()=>{tab('llm');$('#chatInput').focus();};addTaskButton.insertAdjacentElement('afterend',aiButton);}

// Encouragement banner reacts to task creation/completion and deadlines.
function renderMotivation(){const banner=$('#motivationBanner');if(!banner)return;const dismissed=localStorage.getItem('cf-motivation-dismissed')===new Date().toISOString().slice(0,10);banner.classList.toggle('hide',dismissed);if(dismissed)return;
 const tasks=Array.isArray(state.tasks)?state.tasks:[],open=tasks.filter(t=>!t.done),done=tasks.filter(t=>t.done),today=new Date();today.setHours(0,0,0,0);const dayString=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const soon=open.filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due))[0];let title='오늘의 작은 목표부터 시작해요.',text='작은 실천이 모여 큰 결과를 만들어요.';
 const added=state.lastAddedSchedule,completedAt=Number(state.lastCompletedAt||0);if(added&&Date.now()-Number(added.at||0)<20000){title='새 일정을 등록했어요!';text=`${added.title} · ${added.type}. 계획한 일을 하나씩 해내도록 응원할게요.`;}
 else if(completedAt&&Date.now()-completedAt<20000){title='한 가지 일을 해냈어요!';text='작은 완료가 쌓여 큰 진전이 됩니다. 정말 잘했어요.';}
 else if(tasks.length&&done.length===tasks.length){title='오늘의 할 일을 모두 마쳤어요!';text='충분히 수고했어요. 잠깐 쉬면서 성취감을 누려 보세요.';}
 else if(soon){const days=Math.ceil((new Date(soon.due+'T00:00:00')-today)/86400000);if(soon.type==='개인 일정'){title='예정된 개인 일정이 있어요.';text=`${soon.title} · ${soon.due}. 오늘의 일정도 여유 있게 준비해 봐요.`;}else if(days<=0){title='오늘 마감 일정이 있어요.';text=`${soon.title}을(를) 조금씩 마무리해 볼까요? 끝까지 응원할게요.`;}else if(days<=2){title='마감일이 가까워지고 있어요.';text=`${soon.title} · ${soon.due} 마감. 지금 시작하면 더 여유롭게 준비할 수 있어요.`;}else if(done.length){title='하나씩 해내고 있어요!';text=`완료한 일정 ${done.length}개. 지금의 꾸준함이 좋은 결과로 이어질 거예요.`;}}
 else if(done.length){title='오늘도 한 걸음 나아갔어요.';text=`완료한 일정 ${done.length}개. 자신만의 속도로 계속해 봐요.`;}
 $('#motivationTitle').textContent=title;$('#motivationText').textContent=text;
}
$('#dismissMotivation')?.addEventListener('click',()=>{localStorage.setItem('cf-motivation-dismissed',new Date().toISOString().slice(0,10));$('#motivationBanner').classList.add('hide');});
const baseSave=save;save=function(){state.settings??={start:9,end:19};state.settings.profile={...defaults,...(state.settings.profile||{})};baseSave();renderProfile();renderMotivation();if(typeof updatePlanControls==='function')updatePlanControls();};
renderMotivation();

// Weighted planner: respects existing classes/plans, user-allowed days and daily study cap.
function durationMinutes(item){const [sh,sm]=String(item.start||'00:00').split(':').map(Number),[eh,em]=String(item.end||'00:00').split(':').map(Number);return Math.max(0,(eh*60+em)-(sh*60+sm));}
function urgencyScore(due,start){const delta=Math.ceil((date(due)-date(start))/86400000);return delta<=1?100:delta<=3?85:delta<=7?65:delta<=14?45:25;}
function taskPriority(task,start,p){const c=course(task.course)||{},importance=((Number(c.importance)||3)/5)*100,credits=((Number(c.credits)||3)/6)*100,urgency=urgencyScore(task.due,start);let w=p.style==='focused'?[.55,.25,.20]:p.style==='deadline'?[.25,.15,.60]:[.40,.20,.40];if(!p.deadlinePriority){w[0]+=w[2]*.65;w[1]+=w[2]*.35;w[2]=0;}if(!p.prioritizeDifficulty){w[0]*=.75;w[1]+=.10;}const total=w.reduce((a,b)=>a+b,0);w=w.map(x=>x/total);return importance*w[0]+credits*w[1]+urgency*w[2];}
function timePreferenceScore(minute,p){
 if(p.preferredAny)return minute>=540&&minute<1140?100:minute>=1140&&minute<1320?80:minute>=420&&minute<540?60:25;
 const toMin=v=>{const [h,m]=String(v||'09:00').split(':').map(Number);return h*60+m;};
 const start=toMin(p.preferredStart),end=toMin(p.preferredEnd);
 if(start===end)return 25;
 const inside=start<end?(minute>=start&&minute<end):(minute>=start||minute<end);
 return inside?100:25;
}
function isWeekend(d){return d.getDay()===0||d.getDay()===6;}
function candidateDates(start,due,p){
 const weekdays=[],weekends=[];
 for(let n=0;n<180;n++){const d=plus(date(start),n);if(iso(d)>=due)break;(isWeekend(d)?weekends:weekdays).push(d);}
 return p.weekends?[...weekends,...weekdays]:weekdays;
}
function plannerSnapshot(){return JSON.stringify([state.courses,state.tasks,state.changes,state.plans,profile()]);}
function planner(){
 const ds=$('#startDate').value||$('#priorityStart').value,p=profile(),mode=$('#planTask').value;
 if(!validDate(ds)||ds<iso(today))return toast('오늘 이후 시작 날짜를 선택하세요.');
 const openExams=plannerUniqueTasks().filter(t=>t.type==='시험'&&!t.done&&t.due>ds);
 let targets=[];
 if(mode==='__personal__'){
  const title=$('#personalStudyTitle').value.trim();if(!title)return toast('개인 공부 주제를 입력하세요.');
  const courseId=$('#planCourse').value||'';const hours=Number($('#hours').value);if(!Number.isInteger(hours)||hours<1||hours>40)return toast('개인 공부 시간은 1~40시간으로 입력하세요.');
  targets=[{id:null,title,course:courseId,due:iso(plus(date(ds),14)),hours,kind:'personal'}];
 }else{
  targets=(mode==='__all_exams__'?openExams:openExams.filter(t=>t.id===mode)).map(t=>({...t,kind:'exam'}));
  if(!targets.length)return toast('시작일 이후의 미완료 시험이 없습니다. 시험을 직접 등록해 주세요.');
  if(mode!=='__all_exams__'){const override=Number($('#hours').value);if(Number.isInteger(override)&&override>=1&&override<=40)targets[0].hours=override;}
  targets=targets.map(t=>({...t,score:taskPriority(t,ds,p)})).sort((a,b)=>b.score-a.score||a.due.localeCompare(b.due));
 }
 const proposal=[],summary=[],dailyUsed={},generatedFrom=plannerSnapshot();
 const now=new Date(),todayKey=iso(now),nowMinutes=now.getHours()*60+now.getMinutes();
 const replaceExisting=!!$('#replanExisting')?.checked;
 const futurePlan=x=>x.date>=ds&&(x.date>todayKey||(x.date===todayKey&&mins(x.start)>=nowMinutes));
 const matches=(x,t)=>t.kind==='exam'?x.task===t.id:!x.task&&x.planKind==='personal'&&x.title===t.title&&(x.course||'')===(t.course||'');
 // Replanning is preview-only. Never remove classes, personal events, past or ongoing study sessions.
 const oldPlans=state.plans||[],replaceIds=new Set(oldPlans.filter(x=>replaceExisting&&futurePlan(x)&&targets.some(t=>matches(x,t)&&x.date<t.due)).map(x=>x.id));
 const retained=oldPlans.filter(x=>!replaceIds.has(x.id));
 retained.forEach(x=>{dailyUsed[x.date]=(dailyUsed[x.date]||0)+durationMinutes(x);});
 const step=15,block=Math.max(15,Math.min(Number(p.sessionMinutes)||60,240)),dailyCap=Math.round(Number(p.maxHoursPerDay||12)*60);
 const balance=p.balanceLoad!==false,totalCap=(Number(p.totalLoadHours)===9?9:8)*60,rest=Math.max(Number(p.breakMinutes)||0,balance?15:0),fixedCache=new Map();
 function overlaps(a,b,c,d){return a<d&&b>c;}
 function ranges(items){return items.filter(x=>x.start&&x.end).map(x=>[Math.max(0,mins(x.start)),Math.min(1440,mins(x.end))]).filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a);}
 function unionMinutes(intervals){let total=0,end=0;for(const [a,b] of [...intervals].sort((x,y)=>x[0]-y[0])){total+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);}return total;}
 function fixed(day){if(!fixedCache.has(day)){
  const classes=ranges(sessions(date(day)).filter(x=>!x.cancelled)),events=ranges(state.tasks.filter(x=>x.type==='개인 일정'&&x.due===day));
  const classMinutes=unionMinutes(classes),fixedMinutes=unionMinutes([...classes,...events]);
  // Overlapping fixed events are counted only once. Cancelled classes contribute no load.
  const cap=balance?Math.min(dailyCap,Math.max(0,totalCap-fixedMinutes),classMinutes>=300?120:Infinity):dailyCap;
  fixedCache.set(day,{classes,events,classMinutes,fixedMinutes,cap});
 }return fixedCache.get(day);}
 function occupied(day,start,end,buffer=0){const f=fixed(day);return [...f.classes,...f.events].some(([a,b])=>overlaps(start,end,a-buffer,b+buffer));}
 function canUse(day,start,end){if((dailyUsed[day]||0)+(end-start)>fixed(day).cap||occupied(day,start,end,balance?15:0))return false;
  return ![...retained,...proposal].some(x=>x.date===day&&overlaps(start,end,mins(x.start)-rest,mins(x.end)+rest));}
 for(const task of targets){
  const wanted=Number(task.hours||4)*60;
  const already=task.kind==='exam'||replaceExisting?retained.filter(x=>matches(x,task)).reduce((n,x)=>n+durationMinutes(x),0):0;
  let remaining=Math.max(0,wanted-already),allocated=0;const total=remaining;
  const score=task.score??(task.course?((Number(course(task.course)?.importance)||3)*15+(Number(course(task.course)?.credits)||3)*5):50);
  const days=candidateDates(ds,task.due,p);
  function placeOne(cursor){const day=iso(cursor),earliest=day===todayKey?nowMinutes:0;
   const available=fixed(day).cap-(dailyUsed[day]||0);if(available<step)return false;
   const slots=[];for(let m=0;m<1440;m+=step){if(m<earliest)continue;slots.push({start:m,fit:timePreferenceScore(m,p)});}
   const preferredOrigin=p.preferredAny?540:mins(p.preferredStart||'09:00');
   const offset=m=>(m-preferredOrigin+1440)%1440;
   slots.sort((a,b)=>b.fit-a.fit||offset(a.start)-offset(b.start));
   // Prefer a complete block anywhere in the day over many short fragments.
   const maxDuration=Math.floor(Math.min(block,remaining,available)/step)*step;
   for(let duration=maxDuration;duration>=step;duration-=step){
    const ranked=[...slots].sort((a,b)=>Math.min(b.fit,timePreferenceScore(b.start+duration-1,p))-Math.min(a.fit,timePreferenceScore(a.start+duration-1,p))||b.fit-a.fit||offset(a.start)-offset(b.start));
    for(const slot of ranked){
    const end=slot.start+duration;if(end>1440||!canUse(day,slot.start,end))continue;
    proposal.push({id:uid(),task:task.id||null,course:task.course||'',title:task.kind==='exam'?`${task.title} 대비`:task.title,date:day,start:clock(slot.start),end:clock(end),priorityScore:Math.round(score),personalized:true,planKind:task.kind});
    dailyUsed[day]=(dailyUsed[day]||0)+duration;remaining-=duration;allocated+=duration;return true;
   }}return false;
  }
  if(balance){
   // Keep weekend priority, but visit each eligible day once per round before adding another block.
   const groups=p.weekends?[days.filter(isWeekend),days.filter(d=>!isWeekend(d))]:[days];
   for(const group of groups){let progress=true;while(progress&&remaining>=step){progress=false;
    // Less loaded days first within each group; ties go to the earlier date.
    const ordered=[...group].sort((a,b)=>(fixed(iso(a)).fixedMinutes+(dailyUsed[iso(a)]||0))-(fixed(iso(b)).fixedMinutes+(dailyUsed[iso(b)]||0))||a-b);
    for(const cursor of ordered){if(remaining<step)break;if(placeOne(cursor))progress=true;}
   }}
  }else{for(const cursor of days){while(remaining>=step&&placeOne(cursor)){}if(remaining<step)break;}}
  summary.push({task,allocated,remaining,total,score:Math.round(score),hasWeekend:days.some(isWeekend)});
 }
 const weekendMinutes=proposal.filter(x=>isWeekend(date(x.date))).reduce((n,x)=>n+durationMinutes(x),0);
 const weekdayMinutes=proposal.reduce((n,x)=>n+durationMinutes(x),0)-weekendMinutes;
 const formatHours=m=>Number((m/60).toFixed(2))+'시간';
 const loadRows=[...new Set(proposal.map(x=>x.date))].sort().map(day=>{const f=fixed(day),study=dailyUsed[day]||0,added=proposal.filter(x=>x.date===day).reduce((n,x)=>n+durationMinutes(x),0);return `<div class="planitem"><b>${day} · ${['일','월','화','수','목','금','토'][date(day).getDay()]}</b><span>수업 ${formatHours(f.classMinutes)} · 그 외 고정 일정 ${formatHours(f.fixedMinutes-f.classMinutes)} · 공부 ${formatHours(study)} (새로 ${formatHours(added)})</span><br>총 ${formatHours(f.fixedMinutes+study)} · 공부 상한 ${formatHours(f.cap)}</div>`;}).join('');
 const loadNote=balance?`<p><b>부담 분산 적용 · 하루 전체 일정 최대 ${totalCap/60}시간</b><br>수업 5시간 이상이면 공부 최대 2시간 · 공부 사이 최소 ${rest}분 휴식 · 수업/개인 일정 앞뒤 15분 여유</p><h3>날짜별 학습 부담</h3>${loadRows}`:'';
 const weekendNote=p.weekends?(weekdayMinutes?(summary.some(x=>!x.hasWeekend)?'일부 시험 전에는 주말이 없어 평일에 배치했습니다.':'시험 전 주말의 이용 가능한 시간을 먼저 사용하고 남은 시간을 평일에 배치했습니다.'):'주말을 우선 사용했습니다.'):'평일에만 배치했습니다.';
 proposal.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));

 if(!proposal.length){$('#priorityResult').innerHTML='<div class="result"><b>배치할 수 있는 시간이 없어요.</b><p>이미 필요한 공부 시간이 모두 배치되었거나, 시험 전 빈 시간이 부족합니다. 기존 계획을 다시 배치하려면 재배치 옵션을 선택하거나 시작일·공부 시간·전체 일정 상한을 확인하세요. 기존 일정은 변경하지 않았습니다.</p></div>';return;}
 const styleName={balanced:'균형형',focused:'집중형',deadline:'마감 우선형'}[p.style],timeName=p.preferredAny?'시간대 제한 없음':`${p.preferredStart}~${p.preferredEnd}`;
 $('#priorityResult').innerHTML=`<div class="result"><h3>맞춤 학습 계획 제안</h3><p>학습 스타일: ${styleName} · 선호 시간대: ${timeName} · 1회 ${Number((p.sessionMinutes/60).toFixed(2))}시간 · 휴식 ${p.breakMinutes}분 · 하루 최대 ${p.maxHoursPerDay}시간 · ${p.weekends?'주말 우선':'평일만'}</p><p class="planner-weekend-summary"><b>주말 ${formatHours(weekendMinutes)} · 평일 ${formatHours(weekdayMinutes)}</b><br>${weekendNote}${replaceIds.size?`<br>확정하면 기존 미래 공부 계획 ${replaceIds.size}개를 새 계획으로 교체합니다.`:''}</p>${loadNote}${summary.map((x,i)=>`<div class="planitem"><b>${i+1}. ${escText(x.task.title)}${x.task.kind==='exam'?' 대비':''}</b><span>${escText(course(x.task.course)?.name||'개인 공부')} · 우선순위 점수 ${x.score}점${x.task.kind==='exam'?' · 시험 '+x.task.due:''}</span><br>${Math.round(x.allocated/60*10)/10}시간 배치${x.remaining?` · ${Math.ceil(x.remaining/60*10)/10}시간 미배치`:''}</div>`).join('')}<h3 style="margin-top:18px">시간표에 추가될 일정</h3>${proposal.map(x=>`<div class="planitem"><b>${escText(x.date)} · ${x.start}–${x.end}</b><span>${escText(x.title)}${course(x.course)?' · '+escText(course(x.course).name):''}</span></div>`).join('')}<button id="priorityApply" class="primary">계획 확정 · 시간표에 반영</button></div>`;
 $('#priorityApply').onclick=()=>{
  if(plannerSnapshot()!==generatedFrom||proposal.some(x=>occupied(x.date,mins(x.start),mins(x.end))||(x.task&&!state.tasks.some(t=>t.id===x.task&&!t.done&&x.date<t.due))))return toast('일정 또는 학습 설정이 변경되었습니다. 계획을 다시 생성해 주세요.');
  if(replaceIds.size&&!confirm(`기존 미래 공부 계획 ${replaceIds.size}개를 새 계획으로 교체할까요? 수업과 개인 일정은 그대로 유지됩니다.${summary.some(x=>x.remaining)?' 일부 공부 시간은 미배치 상태입니다.':''}`))return;
  state.plans=[...state.plans.filter(x=>!replaceIds.has(x.id)),...proposal];week=monday(date(proposal[0].date));save();$('#priorityResult').innerHTML='';toast('시험·개인 공부 계획을 저장했습니다.');
 };
}
function updatePlanControls(){const mode=$('#planTask').value,personal=mode==='__personal__';$('#personalPlanFields').classList.toggle('hide',!personal);$('#planHoursField').classList.toggle('hide',mode==='__all_exams__');const select=$('#planCourse'),old=select.value;select.innerHTML='<option value="">과목 선택 안 함</option>'+uniqueCourseRecords().map(c=>`<option value="${escText(c.id)}">${escText(c.name)}</option>`).join('');if([...select.options].some(o=>o.value===old))select.value=old;}
$('#planTask').addEventListener('change',updatePlanControls);$('#startDate').value=iso(today);$('#priorityStart').value=iso(today);updatePlanControls();
$('#priorityMake').onclick=planner;
})();
