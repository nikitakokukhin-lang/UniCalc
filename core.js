// Pure arithmetic and conversion engine. No dynamic code evaluation.
export function calculate(source) {
  const s = String(source).replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s/g, '');
  const tokens = s.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[+*/()%\-]/gi) || [];
  if (!s || tokens.join('') !== s) throw new Error('Проверьте выражение');
  let i = 0;
  const finite = n => { if (!Number.isFinite(n)) throw new Error('Число слишком велико'); return n; };
  function atom() {
    if (tokens[i] === '+' || tokens[i] === '-') { const sign = tokens[i++] === '-' ? -1 : 1; const a = atom(); return {v: sign * a.v, p:a.p}; }
    let v;
    if (tokens[i] === '(') { i++; v = sum().v; if (tokens[i++] !== ')') throw new Error('Закройте скобку'); }
    else { if (!tokens[i] || !/^(?:\d|\.)/.test(tokens[i])) throw new Error('Введите число'); v = Number(tokens[i++]); }
    let p = false;
    if (tokens[i] === '%') { i++; v /= 100; p = true; }
    return {v:finite(v), p};
  }
  function product() {
    let a = atom();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++], b = atom();
      if (op === '/' && b.v === 0) throw new Error('На ноль делить нельзя');
      a = {v:finite(op === '*' ? a.v*b.v : a.v/b.v), p:false};
    }
    return a;
  }
  function sum() {
    let a = product();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++], b = product(), v = b.p ? a.v*b.v : b.v;
      a = {v:finite(op === '+' ? a.v+v : a.v-v), p:false};
    }
    return a;
  }
  const n = sum().v;
  if (i !== tokens.length) throw new Error('Проверьте выражение');
  return Object.is(n, -0) ? 0 : Number(n.toPrecision(15));
}
const u = (id, name, symbol, factor, extra = {}) => ({id, name, symbol, factor, ...extra});
const c = (id, name, icon, units, note = '') => ({id, name, icon, units, note});
export const categories = [
 c('length','Длина','↔',[
 u('m','Метр','м',1),u('km','Километр','км',1000),u('cm','Сантиметр','см',.01),u('mm','Миллиметр','мм',.001),u('um','Микрометр','мкм',1e-6),u('nm','Нанометр','нм',1e-9),u('in','Дюйм','in',.0254),u('ft','Фут','ft',.3048),u('yd','Ярд','yd',.9144),u('mi','Миля','mi',1609.344),u('nmi','Морская миля','nmi',1852)]),
 c('area','Площадь','□',[
 u('m2','Квадратный метр','м²',1),u('km2','Квадратный километр','км²',1e6),u('cm2','Квадратный сантиметр','см²',1e-4),u('mm2','Квадратный миллиметр','мм²',1e-6),u('ha','Гектар','га',1e4),u('ar','Ар (сотка)','а',100),u('in2','Квадратный дюйм','in²',.0254**2),u('ft2','Квадратный фут','ft²',.3048**2),u('yd2','Квадратный ярд','yd²',.9144**2),u('acre','Акр','ac',4046.8564224),u('mi2','Квадратная миля','mi²',1609.344**2)]),
 c('volume','Объём','▱',[
 u('l','Литр','л',1),u('ml','Миллилитр','мл',.001),u('m3','Кубический метр','м³',1000),u('cm3','Кубический сантиметр','см³',.001),u('in3','Кубический дюйм','in³',.016387064),u('ft3','Кубический фут','ft³',28.316846592),u('galUS','Галлон США (жидкостный)','gal US',3.785411784),u('galUK','Галлон британский','gal UK',4.54609),u('qtUS','Кварта США (жидкостная)','qt US',.946352946),u('ptUS','Пинта США (жидкостная)','pt US',.473176473),u('ptUK','Пинта британская','pt UK',.56826125),u('flozUS','Жидкая унция США','fl oz US',.0295735295625),u('flozUK','Жидкая унция британская','fl oz UK',.0284130625),u('cupUS','Чашка США','cup US',.2365882365)]),
 c('mass','Масса','⚖',[
 u('kg','Килограмм','кг',1),u('g','Грамм','г',.001),u('mg','Миллиграмм','мг',1e-6),u('t','Тонна','т',1000),u('lb','Фунт','lb',.45359237),u('oz','Унция','oz',.028349523125),u('st','Стоун','st',6.35029318),u('tonUS','Короткая тонна США','ton US',907.18474),u('tonUK','Длинная тонна британская','ton UK',1016.0469088)]),
 c('temperature','Температура','°',[
 u('C','Градус Цельсия','°C',1,{offset:273.15}),u('F','Градус Фаренгейта','°F',5/9,{offset:255.3722222222222}),u('K','Кельвин','K',1),u('R','Градус Ранкина','°R',5/9)]),
 c('speed','Скорость','↗',[
 u('kmh','Километр в час','км/ч',1/3.6),u('ms','Метр в секунду','м/с',1),u('mph','Миля в час','mph',.44704),u('fts','Фут в секунду','ft/s',.3048),u('knot','Узел','kn',1852/3600)]),
 c('pressure','Давление','◉',[
 u('Pa','Паскаль','Па',1),u('kPa','Килопаскаль','кПа',1000),u('MPa','Мегапаскаль','МПа',1e6),u('bar','Бар','бар',1e5),u('mbar','Миллибар','мбар',100),u('atm','Стандартная атмосфера','атм',101325),u('psi','Фунт-сила на кв. дюйм','psi',4.4482216152605/.0254**2),u('mmHg','Миллиметр ртутного столба','мм рт. ст.',133.322387415),u('torr','Торр','Torr',101325/760)]),
 c('time','Время','◷',[
 u('s','Секунда','с',1),u('ms','Миллисекунда','мс',.001),u('min','Минута','мин',60),u('h','Час','ч',3600),u('day','Сутки','сут',86400),u('week','Неделя','нед',604800),u('year','Юлианский год','год',31557600)],'Год — юлианский: 365,25 суток. Месяцы не используются: их длительность меняется.'),
 c('energy','Энергия','ϟ',[
 u('J','Джоуль','Дж',1),u('kJ','Килоджоуль','кДж',1000),u('MJ','Мегаджоуль','МДж',1e6),u('cal','Калория термохимическая','кал',4.184),u('kcal','Килокалория термохимическая','ккал',4184),u('Wh','Ватт-час','Вт·ч',3600),u('kWh','Киловатт-час','кВт·ч',3.6e6),u('BTU','Британская тепловая единица IT','BTU IT',1055.05585262),u('ftlb','Фут-фунт силы','ft·lbf',1.3558179483314004)]),
 c('power','Мощность','⏻',[
 u('W','Ватт','Вт',1),u('kW','Киловатт','кВт',1000),u('MW','Мегаватт','МВт',1e6),u('hpM','Метрическая лошадиная сила','л.с.',735.49875),u('hp','Механическая лошадиная сила','hp',745.6998715822702),u('BTUh','BTU IT в час','BTU/h',1055.05585262/3600)]),
 c('angle','Углы','∠',[
 u('deg','Градус','°',Math.PI/180),u('rad','Радиан','рад',1),u('grad','Град (гон)','gon',Math.PI/200),u('turn','Оборот','об',2*Math.PI),u('arcmin','Угловая минута','′',Math.PI/10800),u('arcsec','Угловая секунда','″',Math.PI/648000)]),
 c('data','Цифровые данные','⌘',[
 u('B','Байт','B',1),u('bit','Бит','bit',.125),u('kB','Килобайт','kB',1e3),u('MB','Мегабайт','MB',1e6),u('GB','Гигабайт','GB',1e9),u('TB','Терабайт','TB',1e12),u('KiB','Кибибайт','KiB',1024),u('MiB','Мебибайт','MiB',1024**2),u('GiB','Гибибайт','GiB',1024**3),u('TiB','Тебибайт','TiB',1024**4)],'Десятичные единицы: 1 kB = 1000 B. Двоичные: 1 KiB = 1024 B. В байте 8 бит.'),
 c('fuel','Расход топлива','◒',[
 u('l100','Литр на 100 км','л/100 км',1),u('kml','Километр на литр','км/л',100,{inverse:true}),u('mpgUS','Миля на галлон США','mpg US',235.21458333333334,{inverse:true}),u('mpgUK','Миля на галлон UK','mpg UK',282.4809363318222,{inverse:true})],'Расход и экономичность связаны обратно: чем меньше л/100 км, тем больше mpg. Значение должно быть больше нуля.'),
 c('density','Плотность','▦',[
 u('kgm3','Килограмм на кубический метр','кг/м³',1),u('gcm3','Грамм на кубический сантиметр','г/см³',1000),u('kgL','Килограмм на литр','кг/л',1000),u('lbft3','Фунт на кубический фут','lb/ft³',.45359237/.3048**3),u('lbin3','Фунт на кубический дюйм','lb/in³',.45359237/.0254**3),u('lbgalUS','Фунт на галлон США','lb/gal US',.45359237/.003785411784),u('lbgalUK','Фунт на галлон UK','lb/gal UK',.45359237/.00454609)]),
 c('force','Сила','⇥',[
 u('N','Ньютон','Н',1),u('kN','Килоньютон','кН',1000),u('dyn','Дина','дин',1e-5),u('kgf','Килограмм-сила','кгс',9.80665),u('lbf','Фунт-сила','lbf',4.4482216152605),u('ozf','Унция-сила','ozf',.27801385095378125)])
];
export function convert(value, categoryId, fromId, toId) {
  const cat = categories.find(c => c.id === categoryId);
  const from = cat?.units.find(u => u.id === fromId), to = cat?.units.find(u => u.id === toId);
  if (!cat || !from || !to) throw new Error('Единица не найдена');
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Введите корректное число');
  if (cat.id === 'fuel' && value <= 0) throw new Error('Расход должен быть больше нуля');
  const base = from.inverse ? from.factor/value : value*from.factor+(from.offset||0);
  if (cat.id === 'temperature' && base < -1e-10) throw new Error('Температура ниже абсолютного нуля');
  const result = to.inverse ? to.factor/base : (base-(to.offset||0))/to.factor;
  if (!Number.isFinite(result) || (result === 0 && value !== 0 && base !== 0 && cat.id !== 'temperature')) throw new Error('Число вне допустимого диапазона');
  return Math.abs(result) < 1e-12 && cat.id === 'temperature' ? 0 : result;
}
export function format(n) {
 const rounded = Number(n.toPrecision(12)), absolute = Math.abs(rounded);
 if (absolute >= 1e12 || absolute > 0 && absolute < 1e-7) {
  const [mantissa, exponent] = rounded.toExponential().split('e');
  const superscripts = {'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
  return mantissa.replace('.',',').replace('-','−')+' × 10'+String(Number(exponent)).split('').map(c=>superscripts[c]).join('');
 }
 return rounded.toLocaleString('ru-RU',{maximumSignificantDigits:12}).replace('-','−');
}
export function parseInput(text) {
 const s = text.trim().replace(/\s/g,'').replace(',','.').replace('−','-');
 if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Введите корректное число');
 const value=Number(s); if (!Number.isFinite(value)) throw new Error('Число слишком велико'); return value;
}
