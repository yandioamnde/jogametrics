/* =====================================================================
   EN / RU / KZ interface labels.
   Exact-match dictionary over visible text nodes: navigation, tabs, headings,
   buttons and the scouting tools. Names, news and long descriptions stay in
   the language of their source.
   ===================================================================== */
const L10N={ /* English: [Russian, Kazakh] */
'Front Page':['Главная','Басты бет'],'Dashboard':['Дашборд','Шолу'],'Live Data':['Live-данные','Тікелей деректер'],'Matches':['Матчи','Матчтар'],'News':['Новости','Жаңалықтар'],'Forum':['Форум','Форум'],'Ratings':['Оценки','Бағалар'],'Tactics':['Тактика','Тактика'],'Scouting':['Скаутинг','Скаутинг'],
'Predictions':['Прогнозы','Болжамдар'],'Players':['Игроки','Ойыншылар'],'Leagues':['Лиги','Лигалар'],'Live':['Live','Тікелей'],'Lab':['Лаборатория','Зертхана'],
'All sports':['Все виды','Барлық спорт'],'All':['Все','Барлығы'],'Football':['Футбол','Футбол'],'Basketball':['Баскетбол','Баскетбол'],'Volleyball':['Волейбол','Волейбол'],'Hockey':['Хоккей','Хоккей'],'Ice Hockey':['Хоккей','Хоккей'],'Tennis':['Теннис','Теннис'],
'TRENDING':['В ТРЕНДЕ','ТРЕНДТЕ'],'Trending':['В тренде','Трендте'],'Yesterday':['Вчера','Кеше'],'Today':['Сегодня','Бүгін'],'Tomorrow':['Завтра','Ертең'],'Matches of the day':['Матчи дня','Күн матчтары'],
'Highlighted transfers':['Главные трансферы','Басты трансферлер'],'Best performers':['Лучшие игроки','Үздік ойыншылар'],'Rankings':['Рейтинги','Рейтингтер'],'Clubs':['Клубы','Клубтар'],'National teams':['Сборные','Құрамалар'],
'Line-ups':['Составы','Құрамдар'],'Match stats':['Статистика','Статистика'],'Table':['Таблица','Кесте'],'Standings':['Таблица','Кесте'],'Fixtures':['Расписание','Кесте бойынша матчтар'],'Results':['Результаты','Нәтижелер'],'Leaders':['Лидеры','Көшбасшылар'],'Teams & squads':['Команды и составы','Командалар мен құрамдар'],'Win chances':['Шансы на победу','Жеңіс мүмкіндігі'],'Head to head':['Личные встречи','Өзара кездесулер'],
'Match centre':['Матч-центр','Матч орталығы'],'Tactics Analysis':['Тактический анализ','Тактикалық талдау'],'Messages':['Сообщения','Хабарламалар'],'Sign in':['Войти','Кіру'],'Create account':['Создать аккаунт','Тіркелгі ашу'],'My account':['Мой аккаунт','Менің тіркелгім'],'Sign out':['Выйти','Шығу'],'Create an account':['Создать аккаунт','Тіркелгі ашу'],'Health':['Здоровье','Денсаулық'],'Video lab':['Видеолаборатория','Бейнезертхана'],'Skills insight':['Навыки','Дағдылар'],'Compare':['Сравнить','Салыстыру'],'My profile':['Мой профиль','Менің профилім'],'Player':['Игрок','Ойыншы'],'Scout':['Скаут','Скаут'],'Coach':['Тренер','Бапкер'],'Momentum':['Инициатива','Басымдық'],'Turning points':['Ключевые моменты','Шешуші сәттер'],
'Feed':['Лента','Таспа'],'Transfer radar':['Трансферный радар','Трансфер радары'],'Coach market':['Рынок тренеров','Бапкерлер нарығы'],'Storylines':['Сюжеты','Оқиға желілері'],'Coaches':['Тренеры','Бапкерлер'],'Lists':['Списки','Тізімдер'],
'Search':['Поиск','Іздеу'],'Save profile':['Сохранить профиль','Профильді сақтау'],'Marketplace':['Маркетплейс','Маркетплейс'],'My player CV':['Моё резюме игрока','Менің ойыншы түйіндемем'],'Offers':['Предложения','Ұсыныстар'],'Benchmark lab':['Сравнение','Салыстыру'],'Injury hub':['Травмы и нагрузка','Жарақат пен жүктеме'],
'Talent marketplace':['Маркетплейс талантов','Таланттар маркетплейсі'],'Send offer':['Отправить предложение','Ұсыныс жіберу'],'View CV':['Открыть резюме','Түйіндемені ашу'],'Accept':['Принять','Қабылдау'],'Decline':['Отклонить','Бас тарту'],'Counter':['Встречное','Қарсы ұсыныс'],
'Sport':['Вид спорта','Спорт түрі'],'Position':['Позиция','Позиция'],'City or region':['Город или регион','Қала не өңір'],'Availability':['Статус','Қолжетімділік'],'Completeness':['Заполненность','Толықтығы'],'Workload':['Нагрузка','Жүктеме'],
'Strengths':['Сильные стороны','Мықты тұстары'],'Train next':['Что тренировать','Не жаттықтыру керек'],'Percentiles':['Процентили','Процентильдер'],'Closest statistical profiles':['Похожие профили','Ұқсас профильдер'],'Weekly load':['Недельная нагрузка','Апталық жүктеме'],'Body map':['Карта тела','Дене картасы'],'Prehab':['Профилактика','Алдын алу жаттығулары'],'Add':['Добавить','Қосу']};
const LANGS={en:'EN',ru:'RU',kz:'KZ'};
let LANG=(function(){try{const s=localStorage.getItem('jm.lang');if(LANGS[s])return s}catch(e){}const n=String(navigator.language||'').toLowerCase();return n.startsWith('ru')?'ru':n.startsWith('kk')?'kz':'en'})();
const l10nWord=en=>LANG==='en'||!Object.prototype.hasOwnProperty.call(L10N,en)?en:L10N[en][LANG==='ru'?0:1];
function l10nNode(n){const orig=n.__en!=null&&n.nodeValue===n.__shown?n.__en:n.nodeValue;const key=orig.trim();if(!Object.prototype.hasOwnProperty.call(L10N,key)){return}
  const out=orig.replace(key,()=>l10nWord(key));n.__en=orig;n.__shown=out;if(n.nodeValue!==out)n.nodeValue=out}
function l10nApply(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let n;while((n=w.nextNode()))l10nNode(n);
  document.documentElement.lang=LANG==='kz'?'kk':LANG}
let _l10nT=null;const l10nSoon=()=>{clearTimeout(_l10nT);_l10nT=setTimeout(l10nApply,60)};
function l10nMount(){const box=document.querySelector('.hdr-acts');if(box&&!document.getElementById('lang')){const s=document.createElement('select');s.id='lang';s.className='lang-sel';s.setAttribute('aria-label','Language');
  s.innerHTML=Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${k===LANG?'selected':''}>${v}</option>`).join('');box.insertBefore(s,box.firstChild)}l10nApply()}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='lang'){LANG=LANGS[e.target.value]?e.target.value:'en';try{localStorage.setItem('jm.lang',LANG)}catch(x){}l10nApply()}});
new MutationObserver(l10nSoon).observe(document.body,{childList:true,subtree:true});
setTimeout(l10nMount,0);
