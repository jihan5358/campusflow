// Saved syllabus data + current schedules in one CampusFlow assistant.
(()=>{
let pending=null,busy=false,lastCourse=null;
const namesDay=['월','화','수','목','금','토','일'];
const shortName=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
function allCourses(){
 const map=new Map();
 // Old imported data first; newer library analyses supersede them.
 const records=[...(state.syllabusAI||[]),...[...(state.syllabusLibrary||[])].reverse()];
 for(const r of records){const d=r.data;if(!d?.course?.name)continue;const k=shortName(d.course.name);map.set(k,{name:d.course.name,data:d,live:[],tasks:[],analyzed:true});}
 for(const c of state.courses||[]){const k=shortName(c.name);if(!map.has(k))map.set(k,{name:c.name,data:{course:{},meetings:[],events:[],books:[],facts:[],warnings:[]},live:[],tasks:[],analyzed:false});const row=map.get(k);row.live.push(c);}
 for(const row of map.values()){
  row.tasks=(state.tasks||[]).filter(t=>row.live.some(c=>c.id===t.course));
  // Current manually edited fields take precedence over saved analysis fields.
  row.course={...row.data.course,...(row.live[0]||{}),name:row.name};
 }
 return [...map.values()];
}
function fieldOf(q){
 if(/이메일|메일\s*주소|email|e-mail/i.test(q))return 'email';
 if(/교수|담당\s*(선생|교원)|교원|담당자/.test(q)&&!/평가|과제|교재|시험|중간|기말/.test(q))return 'prof';
 if(/강의실|어디서|어느\s*강의실/.test(q))return 'room';
 if(/학점|몇\s*학점/.test(q))return 'credits';
 if(/중간|기말|시험|고사/.test(q)&&!/범위|평가|비율|준비|방법|문제|공부|대비/.test(q))return 'exam';
 if(/과제|리포트|레포트/.test(q)&&!/작성|써줘|방법|설명|아이디어/.test(q))return 'tasks';
 if(/교재|참고\s*(문헌|도서)|책|도서/.test(q)&&!/추천|비교|요약/.test(q))return 'books';
 if(/시간표|수업\s*시간|강의\s*시간|몇\s*시|무슨\s*요일|언제.*수업|수업.*언제/.test(q))return 'meetings';
 if(/강의명|과목명|과목.*이름|강의.*이름|어떤.*과목/.test(q))return 'name';
 if(/강의.*정보|과목.*정보|정보.*알려/.test(q))return 'summary';
 return null;
}
function proof(item){return item?.evidence?'\n근거: '+item.evidence+' · '+(item.page?'PDF '+item.page+'페이지':'페이지 미확인'):'';}
function directAnswer(q,row,field){
 const c=row.course,d=row.data,head='['+row.name+']\n';
 const facts=Array.isArray(d.facts)?d.facts:[];
 const sourceNote='\n※ 저장된 분석/등록 정보 기준입니다. 원문 대조가 필요할 수 있습니다.';
 if(['name','prof','email','room','credits'].includes(field)){
  const labels={name:'강의명',prof:'교수님',email:'이메일',room:'강의실',credits:'학점'};
  const pattern={name:/국문|과목명|강의명/,prof:/교수|성명/,email:/이메일|email/i,room:/강의실/,credits:/학점/};
  const f=facts.find(x=>pattern[field].test(x.field||''));
  return head+labels[field]+': '+(c[field]||'저장된 자료에 명시되지 않았습니다.')+(row.live.length?'\n출처: 현재 등록된 강의 정보':proof(f))+sourceNote;
 }
 if(field==='meetings'){
  const meetings=row.live.length?row.live.flatMap(x=>(Array.isArray(x.meetings)&&x.meetings.length?x.meetings:(x.days||[]).map(day=>({day,start:x.start,end:x.end}))).map(m=>({...m,room:x.room}))):(d.meetings||[]);
  return head+(meetings.length?meetings.map(m=>`${namesDay[m.day]||'요일 미확인'} ${m.start}~${m.end}${m.room||c.room?' · '+(m.room||c.room):''}${row.live.length?'':proof(m)}`).join('\n'):'저장된 수업 시간이 없습니다.')+(row.live.length?'\n출처: 현재 시간표 (개별 휴강·보강은 오늘 일정으로 확인)':'\n출처: 강의계획서 분석 결과 — 아직 미등록일 수 있음')+sourceNote;
 }
 if(field==='exam'){
  const tasks=row.tasks.filter(t=>t.type==='시험');
  return head+(tasks.length?'직접 등록한 시험 일정:\n'+tasks.map(t=>`${t.title}: ${t.due||'날짜 미정'}${t.done?' (완료)':''}`).join('\n'):'아직 직접 등록한 시험 일정이 없습니다. 과제 · 시험 메뉴에서 날짜를 추가해 주세요.')+sourceNote;
 }
 if(field==='tasks'){
  const tasks=row.tasks.filter(t=>t.type==='과제');
  return head+(tasks.length?'직접 등록한 과제:\n'+tasks.map(t=>`${t.title} · ${t.due||'마감 미정'}${t.done?' (완료)':''}`).join('\n'):'아직 직접 등록한 과제가 없습니다. 과제 · 시험 메뉴에서 직접 추가해 주세요.')+sourceNote;
 }
 if(field==='books')return head+((d.books||[]).length?d.books.map(b=>`${b.kind||'교재'}: ${b.title}${proof(b)}`).join('\n\n'):'교재·참고도서가 저장된 분석 결과에 없습니다.')+sourceNote;
 if(field==='summary')return ['prof','email','room','meetings','exam','books'].map(f=>directAnswer(q,row,f)).join('\n\n');
 return null;
}
window.CampusLookup={allCourses,fieldOf,directAnswer};
})();
