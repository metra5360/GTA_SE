(()=>{
const $=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstChild};
document.head.append($(`<style>#jb{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:rgba(8,11,15,.82);color:#eef2f6;font:15px system-ui}
#jb>div{width:min(520px,92vw);max-height:92vh;overflow:auto;background:#151c25;border-radius:16px;padding:22px}
#jb button,#jt button{display:block;width:100%;margin-top:8px;padding:12px;border-radius:10px;border:1px solid #3a4a5c;background:#22303f;color:#fff;cursor:pointer;font:inherit}
#jt{position:fixed;z-index:998;top:14px;left:50%;transform:translateX(-50%);background:#151c25;color:#fff;border-radius:12px;padding:10px 16px;font:14px system-ui;text-align:center}
#jb progress{width:100%}</style>`));
let box,timer,trip;
const close=()=>{clearInterval(timer);box&&box.remove();box=null};
function show(html,opts){close();document.exitPointerLock&&document.exitPointerLock();
 box=$(`<div id="jb"><div>${html}</div></div>`);
 for(const [t,f] of opts){const b=$('<button></button>');b.textContent=t;b.onclick=f;box.firstChild.append(b)}
 document.body.append(box)}
// клавіші гри не спрацьовують, поки відкрите вікно
addEventListener('keydown',e=>{if(box)e.stopImmediatePropagation()},true);
const rnd=a=>a[Math.random()*a.length|0], mix=a=>a.sort(()=>Math.random()-.5);
const names=['Оксана','Петро Іванович','Марина','Андрій','Баба Ніна','Сергій','Юля','Тарас'];
// ситуації: репліка|правильна дія|помилка|помилка
const S={
'Вантаж':['Фура під рампою, 30 коробок.|Спершу важкі вниз|Складати як прийдеться|Кидати здалеку','Коробка з написом «скло».|Нести двома руками, ставити зверху|Поставити під низ|Кинути на палету','Накладна не сходиться: бракує ящика.|Повідомити комірника|Підписати мовчки|Забрати ящик з іншої партії'],
'Кур':['Клієнт не відчиняє.|Зателефонувати й почекати|Лишити під дверима|Викинути посилку','Коробка прим’ята.|Показати клієнту й оформити акт|Сховати вм’ятину|Сказати, що так було замовлено','Просять віддати посилку сусіду.|Уточнити в отримувача|Віддати одразу|Забрати собі'],
'Мийник':['Власник просить «щоб блищало».|Спершу змити пісок, потім шампунь|Терти сухою ганчіркою|Мити асфальтовою щіткою','У салоні забутий гаманець.|Віддати власнику|Покласти в кишеню|Викинути','Лишилися розводи на склі.|Протерти чистою мікрофіброю|Віддати так|Залити водою й піти'],
'Садів':['Кущі заросли біля доріжки.|Підрізати секатором|Виламати руками|Спалити','Спека, клумба в’яне.|Полити під корінь увечері|Лити на листя опівдні|Не чіпати','Мешканка просить не чіпати її троянди.|Обійти й спитати, чи допомогти|Скосити|Посперечатися'],
'таксі':['«Запізнююся на поїзд!»|Коротший маршрут за правилами|Летіти на червоне|Їхати колом','Пасажир забув телефон.|Зв’язатися й повернути|Вимкнути й лишити|Продати','«Можна увімкнути тихіше?»|Так, звісно|Зробити гучніше|Висадити'],
'*':['Начальник дає термінове завдання.|Уточнити й виконати|Зробити вигляд, що не чув|Піти додому','Клієнт невдоволений.|Вислухати й запропонувати рішення|Сперечатися|Відвернутися','Помітили свою помилку.|Сказати одразу й виправити|Приховати|Звинуватити колегу']};
const key=n=>Object.keys(S).find(k=>n.includes(k))||'*';
function task(n){
 if(/Касир/.test(n)){const sum=30+Math.random()*160|0,paid=sum<100?100:200,c=paid-sum;
  return{t:`Покупки на ${sum} STK. Даю ${paid}. Яка решта?`,ok:c+' STK',bad:[c+10+' STK',c+1+' STK']}}
 if(/Бариста|Пекар/.test(n)){const bar=/Бариста/.test(n),m=bar?['лате','еспресо','капучино','какао']:['булочку з маком','круасан','житній хліб','пиріжок'],a=mix(m.slice());
  return{t:`Мені, будь ласка, ${a[0]} і ${a[1]}.`,ok:a[0]+' + '+a[1],bad:[a[0]+' + '+a[2],a[3]+' + '+a[1]]}}
 const p=rnd(S[key(n)]).split('|');return{t:p[0],ok:p[1],bad:p.slice(2)}}
function interview(job,done){
 const Q=[['Чому хочете працювати в нас?','Хочу навчитися й працювати чесно','Мені байдуже де','Щоб нічого не робити'],['Зміна з 9:00 до 17:00. Ваші дії?','Прийду за 10 хвилин до початку','Як прокинуся','Прийду на обід'],null];
 let i=0,score=0;const ask=()=>{if(i==3){if(score<2)return show('<h3>Нам треба подумати…</h3>Спробуйте співбесіду ще раз.',[['Зрозуміло',close]]);
   localStorage.setItem('hired:'+job.name,1);return show('<h3>Вас прийнято!</h3>Приходьте на зміну.',[['Дякую',done]])}
  const t=Q[i]?null:task(job.name),q=Q[i]||[t.t,t.ok,...t.bad];
  show(`<small>Співбесіда · ${job.name} · ${i+1}/3</small><h3>${q[0]}</h3>`,mix(q.slice(1).map(a=>[a,()=>{score+=a===q[1];i++;ask()}])))};
 ask()}
function shift(job,api){
 let n=0,good=0,tips=0;const N=16;
 const clock=()=>`${9+(n>>1)}:${n%2?'30':'00'}`;
 function next(){
  if(n==8&&!next.lunch){next.lunch=1;return show('<h3>13:00 · Обід</h3>Коротка перерва.',[['Повернутися до роботи',next]])}
  if(n==N){next.lunch=0;const k=good/N,pay=Math.round(job.pay*(.5+.6*k))+tips;
   return show(`<h3>17:00 · Зміну закінчено</h3>Правильно: ${good} з ${N}<br>Чайові: ${tips} STK<br><b>Зарплата: ${pay} STK</b>`,[['Отримати',()=>{close();api.pay(Object.assign({},job,{pay}))}]])}
  const t=task(job.name);let left=100;
  const answer=ok=>{clearInterval(timer);n++;if(ok){good++;if(left>55)tips+=5}
   show(ok?'<h3>Чудово!</h3>Задоволені вашою роботою.':`<h3>Не так…</h3>Треба було: ${t.ok}`,[['Далі',next]])};
  show(`<small>${job.name} · ${clock()} · правильно ${good}</small><progress max="100" value="100"></progress><p><b>${rnd(names)}:</b> ${t.t}</p>`,
   [...mix([t.ok,...t.bad].map(a=>[a,()=>answer(a===t.ok)])),['Піти зі зміни (без оплати)',()=>{next.lunch=0;close()}]]);
  timer=setInterval(()=>{left-=1;box.querySelector('progress').value=left;if(left<=0)answer(false)},250)}
 next()}
window.JOB={choose(job,api){
 const d=api.dests,i=job.name.length%(d.length||1),p=d.length?d[i]:{x:api.pos.x+50,z:api.pos.z,name:'точка на карті'};
 const go=()=>{close();trip&&trip.end();const el=$('<div id="jt"></div>'),txt=$('<span></span>'),btn=$('<button>Почати зміну</button>'),x=$('<button>Скасувати</button>');el.append(txt,btn,x);document.body.append(el);
  const id=setInterval(()=>{const dx=p.x-api.pos.x,dz=p.z-api.pos.z,m=Math.hypot(dx,dz),a=Math.atan2(-dx,-dz)-api.pos.yaw,ar='↑↖←↙↓↘→↗'[((Math.round(a/(Math.PI/4))%8)+8)%8];
   txt.textContent=`${job.name} → ${p.name}: ${ar} ${m|0} м`;btn.style.display=m<15?'block':'none'},200);
  trip={end(){clearInterval(id);el.remove();trip=null}};btn.onclick=()=>{trip.end();shift(job,api)};x.onclick=()=>trip.end()};
 localStorage.getItem('hired:'+job.name)?go():interview(job,go)}};
})();
