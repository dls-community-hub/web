(() => {
  'use strict';

  // IDs, BCP 47 tags and decorative flags follow the shipped AOZ Hub profile.
  const locales = [
    ['ru','ru','Русский','🇷🇺'], ['en','en','English','🇺🇸'], ['es','es','Español','🇪🇸'],
    ['vi','vi','Tiếng Việt','🇻🇳'], ['ar','ar','العربية','🇸🇦','rtl'], ['zh','zh-Hant','繁體中文','🇹🇼'],
    ['hr','hr','Hrvatski','🇭🇷'], ['it','it','Italiano','🇮🇹'], ['pt','pt-BR','Português (Brasil)','🇧🇷'],
    ['de','de','Deutsch','🇩🇪'], ['nl','nl','Nederlands','🇳🇱'], ['fr','fr','Français','🇫🇷'],
    ['zh-hans','zh-Hans','简体中文','🇨🇳'], ['ja','ja','日本語','🇯🇵'], ['ko','ko','한국어','🇰🇷'],
    ['th','th','ภาษาไทย','🇹🇭'], ['tr','tr','Türkçe','🇹🇷'], ['pl','pl','Polski','🇵🇱'],
    ['ms','ms','Bahasa Melayu','🇲🇾'], ['id','id','Bahasa Indonesia','🇮🇩'],
  ].map(([id, tag, name, flag, dir = 'ltr']) => Object.freeze({id, tag, name, flag, dir}));
  const byId = new Map(locales.map(locale => [locale.id, locale]));
  const storageKey = 'dls-interface-locale-v1';
  const root = document.documentElement;
  let preference = 'auto';
  try {
    const saved = localStorage.getItem(storageKey);
    if (byId.has(saved)) preference = saved;
  } catch {}

  function identify(value) {
    if (typeof value !== 'string') return '';
    const tag = value.toLowerCase().trim().replaceAll('_', '-');
    const [language, ...parts] = tag.split('-');
    if (language === 'zh') {
      if (parts.includes('hant')) return 'zh';
      if (parts.includes('hans')) return 'zh-hans';
      if (parts.some(region => ['cn','sg','my'].includes(region))) return 'zh-hans';
      if (!parts.length || parts.some(region => ['tw','hk','mo'].includes(region))) return 'zh';
      return '';
    }
    if (language === 'in') return 'id';
    return byId.has(language) ? language : '';
  }

  function resolve() {
    if (preference !== 'auto') return byId.get(preference);
    const telegram = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
    const language = typeof telegram === 'string' && telegram.trim() ? telegram : navigator.language;
    return byId.get(identify(language) || 'en');
  }

  const source = new WeakMap();
  const pending = new Set();
  const word = /[А-Яа-яЁё]/u;
  const numbers = /\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?/gu;
  const translatedAttributes = ['aria-label','aria-description','title','placeholder','alt','label'];
  const ignored = 'script,style,[contenteditable],pre,code,[data-dls-original],[data-dls-language],#preview,#ce-preview:not(.empty),svg';
  const deferred = '[hidden],dialog:not([open])';
  let excluded = ignored + ',' + deferred;
  const gaps = new Set();
  const seatSkin=new Map();
  const catalogs = new Map();
  const gameNames = new Map();
  const gameLabels = new Map();
  const effects = new Map();
  const retainedEffects = new Set([
    'УРН навыков сбора',
    'ЗАЩ отряда всадников',
    'ОЗ Экспедиции',
    'ЗАЩ Экспедиции',
    'Когда активный навык совершает крит. попадание, есть ⟦0⟧% шанс дать +⟦1⟧% к крит. УРН лидера на ⟦2⟧ сек. Этот эффект может сработать на том же носителе только ⟦3⟧ раз(а) в ⟦4⟧ сек.',
    'Уменьшает урон, наносимый до ⟦0⟧ находящихся рядом врагов, на ⟦1⟧% в течение ⟦2⟧ сек. после использования умения.',
  ]);
  let current = resolve();
  let ticket = 0;
  let paintQueued = false;
  let syncPicker;
  let publicView = true;

  function normalized(value) { return value.replace(/\s+/gu, ' ').trim(); }
  function template(value) {
    const values = [];
    const key = value.replace(numbers, digits => {
      const index = values.push(digits) - 1;
      return '⟦' + index + '⟧';
    });
    return {key, values};
  }

  function exact(value, catalogue) {
    const text = normalized(value);
    if (catalogue?.[text]) return catalogue[text];
    const {key, values} = template(text);
    const match = catalogue?.[key] || catalogue?.[key.charAt(0).toUpperCase() + key.slice(1)];
    return match ? match.replace(/⟦(\d+)⟧/gu, (piece, index) => values[Number(index)] ?? piece) : '';
  }

  const timeUnits = {д:'day',ч:'hour',мин:'minute',с:'second'};
  function duration(value) {
    if (!/^(?:\d+ (?:д|ч|мин|с)(?: |$))+$/u.test(value)) return '';
    return [...value.matchAll(/(\d+) (д|ч|мин|с)/gu)].map(([, digits, unit]) => {
      const format = new Intl.NumberFormat(current.tag, {style:'unit', unit:timeUnits[unit], unitDisplay:'short', numberingSystem:'latn'});
      return format.formatToParts(Number(digits)).map(part => part.value).join('');
    }).join(' ');
  }

  function localizedDuration(text, catalogue) {
    const plain = duration(text);
    if (plain) return plain;
    const type = /^(Базовое время|Время|После ускорений|Время без бонусов|После указанных ускорений|Сумма времени|Известные интервалы): (.+)$/u.exec(text);
    if (!type) return '';
    const time = duration(type[2]);
    if (!time) return '';
    const label = exact(type[1] + ':', catalogue);
    return fillTemplate(type[1] + ': ⟦0⟧', [time], catalogue) || (label && label + ' ' + time);
  }

  function fillTemplate(key, values, catalogue) {
    const format = catalogue?.[key];
    return format ? format.replace(/⟦(\d+)⟧/gu, (slot, index) => values[Number(index)] ?? slot) : '';
  }

  function localizedList(text, catalogue) {
    const points = /^([\d ]+(?: · [\d ]+)*) (?:очков|очк\.)$/u.exec(text);
    if (points && !points[1].includes(' · ')) {
      const compact = exact(points[1] + ' очк.', catalogue);
      if (compact) return compact;
    }
    if (points && catalogue?.['Очки']) return catalogue['Очки'] + ': ' + points[1];
    const threshold = /^(ур\. \d+) — ([\d ]+)$/u.exec(text);
    if (!threshold) return '';
    const label = exact('У' + threshold[1].slice(1), catalogue);
    return label ? label + ' — ' + threshold[2] : '';
  }

  function translatedPart(text, catalogue) {
    const verifiedEffect = effects.get(current.id)?.[text];
    if (verifiedEffect) return verifiedEffect;
    if (retainedEffects.has(text) || (text.length > 70 && retainedEffects.has(template(text).key))) return text;
    return localizedDuration(text, catalogue) || localizedList(text, catalogue) ||
      gameLabels.get(current.id)?.[text] || exact(text, catalogue);
  }

  function namedOption(text, catalogue) {
    const cargo = /^(.+) · (T\d+) · (груз [\d ]+)$/u.exec(text);
    const scoredAction = /^(.+) · ([\d ]+ очк\. за [\d ]+)$/u.exec(text);
    const option = cargo || scoredAction;
    if (!option) return '';
    const translated = exact(option.at(-1), catalogue);
    if (!translated) return '';
    const name = gameLabels.get(current.id)?.[option[1]] || option[1];
    return (cargo ? [name, cargo[2], translated] : [name, translated]).join(' · ');
  }

  function buildingRequirements(text, catalogue) {
    const names = gameLabels.get(current.id);
    const parts = text.split(' + ');
    const requirements = parts.map(part => /^(.+) (\d+) ур\.$/u.exec(part));
    if (requirements.some(requirement => !requirement)) return '';
    return requirements.map(([,name,level]) => {
      const title = names?.[name] || name;
      return fillTemplate('⟦0⟧ (ур. ⟦1⟧)', [title, level], catalogue) || title + ' ' + level + ' ур.';
    }).join(' + ');
  }

  function buildingLevelField(text, catalogue) {
    const field = /^(.+) \(нужно (\d+)\)$/u.exec(text);
    if (!field) return '';
    const [,name,level] = field;
    return fillTemplate('⟦0⟧ (нужно ⟦1⟧)', [gameLabels.get(current.id)?.[name] || name, level], catalogue);
  }

  function resourceAmount(text, catalogue, variant = false) {
    const resource = /^([^:]+): ([\d ]+)$/u.exec(text);
    if (!resource) return '';
    const name = resource[1];
    const label = /^(?:Еда|Древесина|Дерево|Сталь|Нефть)$/u.test(name) ? exact(name, catalogue)
      : variant ? gameLabels.get(current.id)?.[name] || name : '';
    return label && fillTemplate('⟦0⟧: ⟦1⟧', [label, resource[2]], catalogue);
  }

  function buildingVariant(text, catalogue) {
    const parts = text.split(' · ');
    if (parts.length < 2 || !/^(?:Ур\. \d+|Без доп\. зданий|Нет данных для этого уровня|.+ \d+ ур\.)$/u.test(parts[0])) return '';
    function field(part) {
      const compare = /^Ур\. (\d+): (.+)$/u.exec(part);
      if (compare) {
        const details = field(compare[2]);
        return details && fillTemplate('Ур. ⟦0⟧: ⟦1⟧', [compare[1], details], catalogue);
      }
      const variant = /^Вариант ([A-Z])$/u.exec(part);
      if (variant) return fillTemplate('Вариант ⟦0⟧', [variant[1]], catalogue);
      if (/^(?:Ур\. \d+|Без доп\. зданий|Без затрат|Нет подтверждённых данных|Нет данных для этого уровня)$/u.test(part)) return exact(part, catalogue);
      return resourceAmount(part, catalogue, true) || buildingRequirements(part, catalogue) || duration(part);
    }
    const fields = parts.map(field);
    return fields.every(Boolean) ? fields.join(' · ') : '';
  }

  let researchNames;
  function knownResearchNames() {
    if (!researchNames && window.DLS?.economy?.research) {
      researchNames = new Set(window.DLS.economy.research.map(row=>row.name));
    }
    return researchNames;
  }

  function technologyLabel(text, catalogue, namedOption = false) {
    const fields = text.split(' · ');
    const names = gameLabels.get(current.id);
    const known = knownResearchNames();
    if (fields.length > 1 && known?.has(text)) return names?.[text] || text;
    if (!namedOption && (fields.length < 2 || !/^(?:(?:до )?ур\. \d+(?:–\d+)?|вне маршрута)$/u.test(fields.at(-1)))) return '';
    let end = fields.length;
    while (end > 1 && !known?.has(fields.slice(0,end).join(' · '))) end--;
    const name = fields.slice(0,end).join(' · ');
    const details = fields.slice(end);
    const unknown = 'Исследование без подтверждённого названия';
    const title = names?.[name] || (name === unknown ? exact(name, catalogue) : '') || name;
    const labels = details.map(part => /^(?:Пехота|Всадники|Стрелки|Инженеры|(?:до )?ур\. \d+(?:–\d+)?|вне маршрута)$/u.test(part)
      ? exact(part, catalogue) || part : part);
    return [title, ...labels].join(' · ');
  }

  function troopBudget(text, catalogue) {
    const training = /^Обучение T(\d+): (.+) \(базовое время\)$/u.exec(text);
    if (training) {
      const time = duration(training[2]);
      return time && fillTemplate('Обучение T⟦0⟧: ⟦1⟧ (базовое время)', [training[1],time], catalogue);
    }
    const goal = /^(Пехота|Всадники|Стрелки|Инженеры) · план до ([\d ]+) T(\d+)$/u.exec(text);
    if (goal) return fillTemplate('⟦0⟧ · план до ⟦1⟧ T⟦2⟧', [exact(goal[1],catalogue) || goal[1],goal[2],goal[3]], catalogue);
    const budget = /^(Еда|Древесина|Дерево|Сталь|Нефть): нужно ([\d ]+) · в запасе ([\d ]+) · не хватает ([\d ]+)$/u.exec(text);
    return budget ? fillTemplate('⟦0⟧: нужно ⟦1⟧ · в запасе ⟦2⟧ · не хватает ⟦3⟧',
      [exact(budget[1],catalogue) || budget[1], ...budget.slice(2)], catalogue) : '';
  }

  function eventInterval(text, catalogue) {
    const range = /^((?:Обычный|Сложный) \d+) · волны (\d+)–(\d+) из (\d+)$/u.exec(text);
    if (range) return fillTemplate('⟦0⟧ · волны ⟦1⟧–⟦2⟧ из ⟦3⟧', [exact(range[1],catalogue) || range[1], ...range.slice(2)], catalogue);
    const wave = /^Волна (\d+) · (.+) · записей групп: ([\d ]+)$/u.exec(text);
    if (wave) {
      const time = duration(wave[2]) || (wave[2] === 'особый интервал' ? exact(wave[2],catalogue) : '');
      return time && fillTemplate('Волна ⟦0⟧ · ⟦1⟧ · записей групп: ⟦2⟧', [wave[1],time,wave[3]], catalogue);
    }
    const phase = /^(\d+\. (?:Ускорения|Развитие героев|Обучение и повышение войск|Мастерская и транспорт|Снаряжение и детали|Финальная фаза)) · (\d+) д\.$/u.exec(text);
    if (!phase) return '';
    const caption = exact(phase[1], catalogue);
    return caption && caption + ' · ' + duration(phase[2] + ' д');
  }

  function leagueDescription(text, catalogue) {
    const arena = gameLabels.get(current.id)?.['Арена судьбы'] || 'Арена судьбы';
    const rating = /^Улучшите рейтинг на Арене судьбы на ([\d ]+)\.$/u.exec(text);
    if (rating) return fillTemplate('Улучшите рейтинг в режиме «⟦0⟧» на ⟦1⟧.', [arena,rating[1]], catalogue);
    const challenge = /^Бросьте вызов на Арене судьбы ([\d ]+) раз\(а\)\.$/u.exec(text);
    if (challenge) return fillTemplate('Бросьте вызов в режиме «⟦0⟧» ⟦1⟧ раз(а).', [arena,challenge[1]], catalogue);
    return exact(text, catalogue);
  }

  function leagueLabel(text, catalogue) {
    const variant = /^([\d ]+) · ([\d ]+) очк\. · (.+)$/u.exec(text);
    if (variant) {
      const time = duration(variant[3]);
      return time && fillTemplate('⟦0⟧ · ⟦1⟧ очк. · ⟦2⟧', [variant[1],variant[2],time], catalogue);
    }
    const detail = /^(.+) (Лимит(?: по заданию)?): (.+)\.$/u.exec(text);
    if (detail) {
      const label = leagueDescription(detail[1], catalogue);
      const time = duration(detail[3]);
      return label && time && fillTemplate('⟦0⟧ '+detail[2]+': ⟦1⟧.', [label,time], catalogue);
    }
    const reward = /^(.+) · ([\d ]+) очк\. после зачёта$/u.exec(text);
    if (reward) {
      const name = gameLabels.get(current.id)?.[reward[1]] || reward[1];
      return fillTemplate('⟦0⟧ · ⟦1⟧ очк. после зачёта', [name,reward[2]], catalogue);
    }
    return leagueDescription(text, catalogue);
  }

  function rewardLabel(text, catalogue) {
    const quality = /^(.+) · (Легендарное|Элитное|Превосходное)$/u.exec(text);
    const name = quality ? quality[1] : text;
    const title = gameLabels.get(current.id)?.[name] || name;
    if (!quality) return title;
    return title + ' · ' + (exact(quality[2],catalogue) || quality[2]);
  }

  function commanderSummary(text, catalogue) {
    const chests = /^(\d+) (?:день|дня) по этому набору · Сундуки: (\d+)\/(\d+)(?: · до следующего ([\d ]+) очк\.)?$/u.exec(text);
    if (chests) {
      const days = duration(chests[1] + ' д');
      const key = '⟦0⟧ по этому набору · Сундуки: ⟦1⟧/⟦2⟧' + (chests[4] ? ' · до следующего ⟦3⟧ очк.' : '');
      return fillTemplate(key, [days, ...chests.slice(2)], catalogue);
    }
    const upgrade = /^(.+?) · (.+?) · ур\. (\d+) → (\d+) · ([\d ]+) личных фрагментов$/u.exec(text);
    if (!upgrade) return '';
    const title = gameLabels.get(current.id)?.[upgrade[1]] || upgrade[1];
    return fillTemplate('⟦0⟧ · ⟦1⟧ · ур. ⟦2⟧ → ⟦3⟧ · ⟦4⟧ личных фрагментов', [title,...upgrade.slice(2)], catalogue);
  }

  // Keep game names literal when only the surrounding planner text is verified.
  const commanderNames = new Set(['Стрелы','Изысканные файлы героя','Карты арсенала','Магические билеты',
    'Элитные чипы отточки','Необычные компоненты отточки','Розыск вооружения']);
  const commanderCaptions = new Map([
    ['Бодрящие эликсиры, шт.', ['⟦0⟧ (шт.)','Бодрящие эликсиры']],
    ['Вращения рулетки удачи', ['Вращения: ⟦0⟧','Рулетка удачи']],
    ['Выносливость Пустошей', ['Выносливость: ⟦0⟧','Пустоши']],
    ['Потратить выносливость в исследовании Пустошей', ['Потратить выносливость в исследовании: ⟦0⟧','Пустоши']],
    ['Очки эмблемы чести сверх личного рекорда', ['Очки сверх личного рекорда: ⟦0⟧','Эмблема чести']],
    ['Использовать изысканные файлы героя', ['Использовать: ⟦0⟧','Изысканные файлы героя']],
    ['Использовать карты арсенала', ['Использовать: ⟦0⟧','Карты арсенала']],
    ['Использовать магические билеты', ['Использовать: ⟦0⟧','Магические билеты']],
    ['Потратить стрелы', ['Потратить: ⟦0⟧','Стрелы']],
  ]);

  function commanderCaption(text, catalogue) {
    const title = name => gameLabels.get(current.id)?.[name] || name;
    if (/^[\d ]+ очков$/u.test(text)) return exact(text,catalogue);
    if (commanderNames.has(text)) return title(text);
    const caption = commanderCaptions.get(text);
    return caption ? fillTemplate(caption[0], [title(caption[1])], catalogue) : '';
  }

  const eventPhases = new Set(['Ускорения','Развитие героев','Обучение и повышение войск','Мастерская и транспорт','Снаряжение и детали','Финальная фаза']);
  const gatheredResources = {еды:'Еда',дерева:'Древесина',стали:'Сталь',нефти:'Нефть',самоцветов:'Самоцветы'};
  const eventGenericActions = /^(?:Используйте любое ускорение|Дает опыт героя|Наибольшая сила транспорта|(?:Тренируйте отряд|Убейте предводителя|Убейте зомби) ур\. \d+(?:-\d+)?)$/u;

  function eventAction(text, catalogue) {
    const title = name => gameLabels.get(current.id)?.[name] || name;
    const commander = commanderCaption(text, catalogue);
    if (commander) return commander;
    if (eventGenericActions.test(text)) return exact(text,catalogue) || text;
    if (text==='Вращайте рулетку удачи') return fillTemplate('Вращения: ⟦0⟧',[title('Рулетка удачи')],catalogue) || text;
    if (text==='Используйте энерго-ядра') return fillTemplate('Использовать: ⟦0⟧',[title('энерго-ядра')],catalogue) || text;
    const item = /^Использовать (.+): ([\d ]+)$/u.exec(text);
    if (item) return fillTemplate('Использовать: ⟦0⟧ × ⟦1⟧', [title(item[1]),item[2]], catalogue) || text;
    const quantity = /^Использ(?:уйте|овать) ([\d ]+) (.+)$/u.exec(text);
    if (quantity) return fillTemplate('Использовать: ⟦0⟧ × ⟦1⟧', [title(quantity[2]),quantity[1]], catalogue) || text;
    const collect = /^Соберите ([\d ]+) (?:ед\. )?(еды|дерева|стали|нефти|самоцветов)$/u.exec(text);
    if (collect) {
      const resource = exact(gatheredResources[collect[2]],catalogue);
      return resource ? fillTemplate('Соберите: ⟦0⟧ × ⟦1⟧', [resource,collect[1]], catalogue) || text : text;
    }
    return title(text);
  }

  function eventScoreLabel(text, catalogue) {
    const rate = /^(.+) · ([\d ]+)(?: очк\.)? за ([\d ]+)$/u.exec(text);
    if (rate) return fillTemplate('⟦0⟧ · ⟦1⟧ очк. за ⟦2⟧', [eventAction(rate[1],catalogue),rate[2],rate[3]], catalogue);
    const preset = /^(Главный командир) · набор (\d+)$/u.exec(text);
    if (preset) {
      const title = gameLabels.get(current.id)?.[preset[1]] || preset[1];
      return fillTemplate('⟦0⟧ · набор ⟦1⟧', [title,preset[2]], catalogue);
    }
    const phase = /^(.+) · (.+)$/u.exec(text);
    if (!phase || !eventPhases.has(phase[1])) return '';
    const title = catalogue?.['⟦0⟧. '+phase[1]]?.replace(/^⟦0⟧\.\s*/u,'') || phase[1];
    const days = /^(\d+) д\.$/u.exec(phase[2]);
    return title + ' · ' + (days ? duration(days[1]+' д') : eventAction(phase[2],catalogue));
  }

  const chestCaptions = new Map([
    ['Открыть план «Главного командира»','Открыть план «⟦0⟧»'],
    ['Сохрани количества действий и общий запас в плане «Главного командира».','Сохрани количества действий и общий запас в плане «⟦0⟧».'],
    ['Укажи уровень штаба в плане «Главного командира».','Укажи уровень штаба в плане «⟦0⟧».'],
  ]);

  function rewardProgressCaption(text, catalogue) {
    const names = gameLabels.get(current.id);
    const commander = names?.['Главный командир'] || 'Главный командир';
    const target = /^Главный командир · набор (\d+) · фаза (\d+) «(.+)» · штаб от (\d+) · сундук (\d+): ([\d ]+) очков$/u.exec(text);
    if (target && eventPhases.has(target[3])) {
      const preset = fillTemplate('⟦0⟧ · набор ⟦1⟧',[commander,target[1]],catalogue);
      const phase = catalogue?.['⟦0⟧. '+target[3]]?.replace(/^⟦0⟧\.\s*/u,'') || target[3];
      return preset && fillTemplate('⟦0⟧ · фаза ⟦1⟧ «⟦2⟧» · штаб от ⟦3⟧ · сундук ⟦4⟧: ⟦5⟧ очков',
        [preset,target[2],phase,...target.slice(4)],catalogue);
    }
    const caption = chestCaptions.get(text);
    if (caption) return fillTemplate(caption,[commander],catalogue);
    if (text==='В плане оставь действия, которые ещё предстоят. Резерв и действия других фаз уменьшают доступный запас. Для Пустошей берётся только выносливость на счётчике.') {
      return fillTemplate('В плане оставь действия, которые ещё предстоят. Резерв и действия других фаз уменьшают доступный запас. Для «⟦0⟧» берётся только выносливость на счётчике.',
        [names?.['Пустоши'] || 'Пустоши'],catalogue);
    }
    return '';
  }

  const beastOrigins = new Set(['Пустынное существо','Водное существо','Лесное существо','Общительное существо']);

  function beastChipLabel(text, catalogue) {
    const parts = text.split(' · ');
    const title = name => gameLabels.get(current.id)?.[name] || name;
    const rarity = /^(?:Редкий|Эпический|Легендарный)$/u;
    if (parts.length === 2 && rarity.test(parts[1])) return title(parts[0]) + ' · ' + (exact(parts[1],catalogue) || parts[1]);
    if (parts.length === 3) {
      const count = /^(\d+) (?:чипа|чипов)$/u.exec(parts[1]);
      const stars = /^от (\d+)★$/u.exec(parts[2]);
      if (count && stars) return fillTemplate('⟦0⟧ · ⟦1⟧ чипа · от ⟦2⟧★', [title(parts[0]),count[1],stars[1]], catalogue);
      if (rarity.test(parts[0])) return [exact(parts[0],catalogue) || parts[0],title(parts[1]),parts[2]==='Без комплекта'?(exact(parts[2],catalogue)||parts[2]):title(parts[2])].join(' · ');
      if (rarity.test(parts[2])) return [title(parts[0]),exact(parts[1],catalogue)||parts[1],exact(parts[2],catalogue)||parts[2]].join(' · ');
    }
    const countLabel = /^(?:Бонус за \d+|\d+★ · \d+) чипов(?= · |$)/u;
    return countLabel.test(text) ? exact(text.replace(' чипов',' чипа'),catalogue) : '';
  }

  const beastItemCaptions = new Map([
    ['В запасе: Шприц легендарного зверя', ['В запасе: ⟦0⟧', 'Шприц легендарного зверя']],
    ['Экстракт потенциала в запасе', ['⟦0⟧ в запасе', 'Экстракт потенциала']],
    ['Экстракт жизни в запасе', ['⟦0⟧ в запасе', 'Экстракт жизни']],
    ['Это отдельная шкала от уровня зверя. Для базового потенциала нужен экстракт потенциала, для особых и основных узлов — экстракт жизни.',
      ['Это отдельная шкала от уровня зверя. Для базового потенциала нужен ⟦0⟧, для особых и основных узлов — ⟦1⟧.', 'Экстракт потенциала', 'Экстракт жизни']],
  ]);

  function beastItemCaption(text, catalogue) {
    const names = gameLabels.get(current.id);
    const label = beastItemCaptions.get(text);
    if (label) return fillTemplate(label[0], label.slice(1).map(name => names?.[name] || name), catalogue);
    const step = /^Экстракт жизни · ступень (\d+)$/u.exec(text);
    return step ? fillTemplate('⟦0⟧ · ступень ⟦1⟧', [names?.['Экстракт жизни'] || 'Экстракт жизни', step[1]], catalogue) : '';
  }

  function heroCalculatorTitle(text, catalogue) {
    const result = /^(.+) · (очки талантов|навыки: (\d+) улучшений)$/u.exec(text);
    if (!result) return '';
    const title = gameLabels.get(current.id)?.[result[1]] || result[1];
    return result[3]
      ? fillTemplate('⟦0⟧ · навыки: ⟦1⟧ улучшений', [title,result[3]], catalogue)
      : fillTemplate('⟦0⟧ · очки талантов', [title], catalogue);
  }

  function heroRoleCaption(text, catalogue) {
    const rule = /^(Состояние|Усиленное) «Граффити» (включается перед применением навыка ярости лидером\. Это условие срабатывания, а не требование поставить )Джанет( лидером\.)$/u.exec(text);
    if (!rule) return '';
    return fillTemplate(rule[1] + ' «⟦0⟧» ' + rule[2] + '⟦1⟧' + rule[3],
      [gameLabels.get(current.id)?.['Граффити'] || 'Граффити', gameLabels.get(current.id)?.['Джанет Лайт'] || 'Джанет'], catalogue);
  }

  function beastBudgetResult(text, catalogue) {
    const caption = beastItemCaption(text, catalogue);
    if (caption) return caption;
    const frequency = /^Срабатывания: ([\d ]+) из ([\d ]+): (\d+(?:,\d+)?)%$/u.exec(text);
    if (frequency) {
      const rate = new Intl.NumberFormat(current.tag, {maximumFractionDigits:2, numberingSystem:'latn'});
      return fillTemplate('Срабатывания: ⟦0⟧ из ⟦1⟧: ⟦2⟧%', [frequency[1],frequency[2],rate.format(Number(frequency[3].replace(',','.')))], catalogue);
    }
    const item = /^(.+) \(\+([\d ]+) опыта\)$/u.exec(text);
    if (!item) return '';
    const title = gameLabels.get(current.id)?.[item[1]] || item[1];
    return fillTemplate('⟦0⟧ (+⟦1⟧ опыта)', [title,item[2]], catalogue);
  }

  function heroDossierCaption(text, catalogue) {
    const names = gameLabels.get(current.id);
    if (text==='Игровое изображение Седрика') return fillTemplate('Игровое изображение: ⟦0⟧', [names?.['Седрик']||'Седрик'], catalogue);
    const skill = /^(\d+ · )(Тень в тумане|Ночь убийства)$/u.exec(text);
    return skill ? skill[1]+(names?.[skill[2]]||skill[2]) : '';
  }

  function heroVariantCaption(text, catalogue) {
    const variant = /^(Нора|Пегги) · (легендарная|эпическая|редкая)$/u.exec(text);
    if (!variant) return '';
    return gameLabels.get(current.id)?.[text] || fillTemplate('⟦0⟧ · '+variant[2], [variant[1]], catalogue);
  }

  function sharedGoalTitle(text) {
    const progress = /^(.+) · (\d+ → \d+)$/u.exec(text);
    if (!progress) return '';
    const name = gameLabels.get(current.id)?.[progress[1]] || progress[1];
    return name+' · '+progress[2];
  }

  function allianceStoreSummary(text, catalogue) {
    const sentences = text.split(/ (?=На остаток после списка|Есть условие доступности|Останется \d|Не хватает \d|Укажи запас личных очков)/u);
    if (sentences.length===1) return '';
    const translated = sentences.map(part=>exact(part,catalogue));
    return translated.every(Boolean) ? translated.join(' ') : '';
  }

  function battleCaption(text, catalogue) {
    const unit = /^(.+) · (T\d+)$/u.exec(text);
    if (unit) return (gameLabels.get(current.id)?.[unit[1]] || unit[1])+' · '+unit[2];
    const percentage = /^Изменение в процентах: ([−-]?[\d ]+(?:,\d+)?)%$/u.exec(text);
    if (!percentage && !text.startsWith('Средний урон за попадание: ')) return '';
    const {key,values} = percentage ? {key:'Изменение в процентах: ⟦0⟧%', values:[percentage[1]]} : template(text);
    const rate = new Intl.NumberFormat(current.tag, {maximumFractionDigits:2,numberingSystem:'latn'});
    const formatted = values.map(number=>rate.format(Number(number.replaceAll(' ','').replace(',','.').replace('−','-'))));
    return fillTemplate(key,formatted,catalogue);
  }

  function heroExperienceResult(text, catalogue, original) {
    const lines = original.split('\n');
    if (lines.length!==3) return '';
    const levels = /^Седрик: (\d+) → (\d+) ур\.$/u.exec(lines[0]);
    if (!levels) return '';
    const hero = gameLabels.get(current.id)?.['Седрик'] || 'Седрик';
    const route = fillTemplate('⟦0⟧: ⟦1⟧ → ⟦2⟧ ур.', [hero,...levels.slice(1)], catalogue);
    return route && [route,...lines.slice(1).map(line=>exact(line,catalogue)||line)].join('\n');
  }

  function workshopLabel(text, catalogue) {
    const engine = /^Устр\. двигателя · T(\d+)$/u.exec(text);
    if (engine) {
      const title = gameLabels.get(current.id)?.['Устр. двигателя'] || 'Устр. двигателя';
      return title + ' · T' + engine[1];
    }
    const parts = /^(.+) · деталей: ([\d ]+)$/u.exec(text);
    const slot = /^(.+) · транспорт (?:ур\. (\d+)|(\d+) ур\.)$/u.exec(text);
    const row = parts || slot;
    if (!row) return '';
    const name = gameLabels.get(current.id)?.[row[1]] || row[1];
    return fillTemplate(parts ? '⟦0⟧ · деталей: ⟦1⟧' : '⟦0⟧ · транспорт ур. ⟦1⟧',
      [name,row[2] || row[3]], catalogue);
  }

  const workshopMaterials = new Set(['Премиальный металл','Высокоуглеродистая сталь','Высокоуглерод. сталь']);
  const workshopStats = new Set(['Огневая мощь отряда','АТК пехотного отряда']);

  function workshopMaterial(name, catalogue) {
    return gameLabels.get(current.id)?.[name] || (/^Чертежи T\d+$/u.test(name) ? exact(name, catalogue) : '') || name;
  }

  function workshopPosition(text, catalogue) {
    if (/^Максимум T\d+$/u.test(text)) return exact(text, catalogue);
    const step = /^(\d+) ур\. · подуровень (\d+)$/u.exec(text);
    return step ? fillTemplate('⟦0⟧ ур. · подуровень ⟦1⟧', step.slice(1), catalogue) : '';
  }

  function workshopComparison(left, right, catalogue) {
    const first = workshopPosition(left, catalogue);
    const last = workshopPosition(right, catalogue);
    return first && last ? fillTemplate('Сравнение: ⟦0⟧ → ⟦1⟧', [first,last], catalogue) : '';
  }

  function workshopResult(text, catalogue) {
    if (workshopMaterials.has(text)) return workshopMaterial(text, catalogue);
    const invalid = /^Выбери уровень и подуровень: (.+)\.$/u.exec(text);
    if (invalid) return fillTemplate('Выбери уровень и подуровень: ⟦0⟧.', [workshopMaterial(invalid[1],catalogue)], catalogue);
    const missing = /^([^:]+): ([\d ]+) · Не хватает: ([\d ]+)$/u.exec(text);
    if (missing && (workshopMaterials.has(missing[1]) || /^Чертежи T\d+$/u.test(missing[1]))) {
      return fillTemplate('⟦0⟧: ⟦1⟧ · Не хватает: ⟦2⟧', [workshopMaterial(missing[1],catalogue), ...missing.slice(2)], catalogue);
    }
    const stat = /^([^:]+): ([\d .,]+%?) → ([\d .,]+%?)( \(\+[\d .,]+\))?$/u.exec(text);
    if (stat && workshopStats.has(stat[1])) {
      const comparison = fillTemplate('Сравнение: ⟦0⟧ → ⟦1⟧', stat.slice(2,4), catalogue);
      return comparison && fillTemplate('⟦0⟧: ⟦1⟧', [workshopMaterial(stat[1],catalogue), comparison+(stat[4]||'')], catalogue);
    }
    const auto = /^(.+) · T(\d+): (.+) → (.+) · \+([\d ]+) мощи\. Расход: (.+)$/u.exec(text);
    if (auto) {
      const comparison = workshopComparison(auto[3],auto[4],catalogue);
      const spent = auto[6].split(' · ').map(part=>part.replace(/^(.+?) ([\d ]+)$/u,(_,name,value)=>
        fillTemplate('⟦0⟧: ⟦1⟧',[workshopMaterial(name,catalogue),value],catalogue)||part)).join(' · ');
      return comparison && fillTemplate('⟦0⟧ · T⟦1⟧: ⟦2⟧ · +⟦3⟧ мощи. Расход: ⟦4⟧',
        [workshopMaterial(auto[1],catalogue),auto[2],comparison,auto[5],spent],catalogue);
    }
    const steps = text.split(' → ');
    return steps.length === 2 ? workshopComparison(...steps, catalogue) : workshopPosition(text, catalogue);
  }

  function composed(text, catalogue) {
    // Calculators put independent values and labels on a common line.
    function field(part) {
      return resourceAmount(part, catalogue) || buildingRequirements(part, catalogue) || translatedPart(part, catalogue) || part.replace(/^([^:]{1,70}:) (.+)$/u, (raw, caption, value) => {
        const verifiedName = gameLabels.get(current.id)?.[caption.slice(0, -1)];
        const shortLabel = exact(caption.slice(0, -1), catalogue);
        const label = verifiedName ? verifiedName + ':' : exact(caption, catalogue) || (shortLabel ? shortLabel + ':' : '');
        return label ? label + ' ' + (translatedPart(value, catalogue) || value) : raw;
      });
    }
    const output = text.split(' · ').map(field).join(' · ');
    return output === text ? '' : output;
  }

  function calendarCaption(text, catalogue) {
    const names = gameLabels.get(current.id);
    if (text==='Например, Затонувшее сокровище') {
      return fillTemplate('Например, ⟦0⟧', [names?.['Затонувшее сокровище'] || 'Затонувшее сокровище'], catalogue);
    }
    if (text==='Цикл All-Star') return exact(text, catalogue);
    const season = /^Помпеи: сезон (\d+)$/u.exec(text);
    return season ? fillTemplate('⟦0⟧: сезон ⟦1⟧', [names?.['Помпеи'] || 'Помпеи', season[1]], catalogue) : '';
  }

  function localized(value, catalogue = catalogs.get(current.id)) {
    if (typeof value !== 'string' || !word.test(value) || current.id === 'ru') return value;
    const text = normalized(value);
    const points = /(?:^| )(\(\+\d+(?:[.,]\d+)? п\. п\.\))$/u.exec(text);
    const stem = points ? text.slice(0, points.index) : text;
    const commander = location.pathname === '/web/top-commander/' && (commanderCaption(stem,catalogue) || commanderSummary(stem,catalogue));
    const hero = location.hash === '#hero' && heroDossierCaption(stem,catalogue);
    const calendar = location.pathname === '/web/event-calendar/' && calendarCaption(stem, catalogue);
    const beastOrigin = location.hash.startsWith('#catalog/beasts') && beastOrigins.has(stem) &&
      (gameLabels.get(current.id)?.[stem] || stem);
    const retainedTitle = (location.hash==='#editor' && stem==='Помпеи' ||
      location.hash.startsWith('#catalog/expedition') && stem==='Кристалл') &&
      (gameLabels.get(current.id)?.[stem] || stem);
    const heroCalculator = location.hash.startsWith('#catalog/heroes') && heroCalculatorTitle(stem, catalogue);
    const base = commander || hero || calendar || beastOrigin || retainedTitle || heroCalculator || heroRoleCaption(stem, catalogue) || heroVariantCaption(stem,catalogue) || namedOption(stem, catalogue) || buildingVariant(stem, catalogue) || buildingLevelField(stem, catalogue) ||
      resourceAmount(stem, catalogue) || technologyLabel(stem, catalogue) || troopBudget(stem, catalogue) ||
      eventInterval(stem, catalogue) || workshopLabel(stem, catalogue) || workshopResult(stem, catalogue) || beastBudgetResult(stem,catalogue) ||
      translatedPart(stem, catalogue) || composed(stem, catalogue) || stem;
    const result = points ? [base, exact(points[1], catalogue) || points[1]].filter(Boolean).join(' ') : base;
    if (catalogue && result && word.test(result)) gaps.add(template(text).key);
    if (result !== text) return value.match(/^\s*/u)[0] + result + value.match(/\s*$/u)[0];
    return value;
  }

  function apply(node, field, raw, write, verified = null, format = null) {
    let previous = source.get(node);
    if (!previous) source.set(node, previous = {});
    const known = previous[field];
    const original = known?.painted === raw ? known.original : raw;
    const catalogue = catalogs.get(current.id);
    const formatted = format && current.id !== 'ru' && format(normalized(original), catalogue, original);
    const painted = formatted || (verified ? verified.get(current.id)?.[normalized(original)] || original : localized(original));
    previous[field] = {original, painted};
    if (painted !== raw) write(painted);
  }

  function paintText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(ignored + ',time[data-dls-time],[data-dls-notice-language]') || parent instanceof HTMLTextAreaElement) return;
    // The displayed text is the submitted value when there is no explicit value.
    const option = parent instanceof HTMLOptionElement;
    if (option && !parent.hasAttribute('value')) return;
    const namedOption = option && parent.value !== '';
    const league = parent.closest('#alliance-league');
    const eventName = namedOption && parent.closest('#event-reward-finder [name="reward-event"],#stage-rewards [name="event"],#alliance-league [data-league-kind],#alliance-league select[name="league"]');
    const leagueRank = league && parent.matches('#league-plan-output p:first-child');
    const itemName = parent.matches('#stage-rewards .calc-loot-row > span, #event-reward-finder .erf-match > span > strong:first-child, #alliance-defense > summary > strong');
    const chipEffect = parent.matches('#chip-bonus-results [data-bonus-set] > span, #beast-set-steps .level-row-body > p.fine, #beast-set-output .chip-readout > p:nth-of-type(2), #beast-set-output .chip-readout > details > p');
    const classEffect = parent.matches('#beast-class-output > ul.calc-loot-grid:not(.beast-class-skills) > li > span');
    const chipStat = parent.matches('#chip-bonus-effect option:not([value=""]), #beast-chip-output .chip-readout ul strong, #beast-chip-steps dt');
    const chipTitle = parent.matches('#chip-bonus-type option:not([value=""]), #beast-chip-type option:not([value=""]), #beast-chip-output h3, #beast-set-output h3, #beast-set-items [data-chip-item], #chip-bonus-results [data-bonus-chip] > strong, #chip-bonus-results [data-bonus-set] > strong');
    const known = source.get(node)?.text;
    const raw = known?.painted === node.data ? known.original : node.data;
    const talentEffect = parent.matches('[data-talent-node] > small') && !raw.trim().startsWith('Связь с предыдущими узлами:');
    const talentTitle = parent.matches('[data-talent-node] > strong');
    const verified = parent.closest('[data-dls-game-effect]') || chipEffect || classEffect || chipStat || talentEffect ? effects
      : parent.closest('[data-dls-game-title]') || eventName || itemName || leagueRank || chipTitle || talentTitle ? gameLabels : null;
    const technology = namedOption && parent.closest('select[data-picker-search="technology"]');
    const reward = namedOption && parent.closest('#event-reward-finder [name="reward-item"]');
    const beastChip = parent.closest('#beast-chip-panel');
    const eventScore = location.hash.startsWith('#catalog/events') &&
      parent.closest('#event-plan,#event-action,#event-phase,#cat-form select[name="preset"],#cat-output');
    const experience = parent.id==='xp-result';
    const goal = parent.matches('#gp-results .gp-result > h3');
    const shop = parent.matches('#alliance-store [data-as-unit],#alliance-store [data-as-summary]');
    const chest = parent.closest('[data-reward-progress-saved]');
    const calendarTitle = location.pathname === '/web/event-calendar/' && parent.matches('.card [data-dls-game-title]');
    const battle = location.hash.startsWith('#catalog/battle') &&
      (parent.closest('#unit-a,#unit-b,#battle-reports-output,.dp-option') ||
        (parent.matches('.picker-selected') && parent.previousElementSibling?.matches('#unit-a,#unit-b')));
    const format = reward ? rewardLabel : technology ? (text,catalogue) => technologyLabel(text,catalogue,true)
      : beastChip ? beastChipLabel : league && !verified ? leagueLabel : eventScore ? eventScoreLabel
      : experience ? heroExperienceResult : goal ? sharedGoalTitle : shop ? allianceStoreSummary : chest ? rewardProgressCaption
      : calendarTitle ? calendarCaption : battle ? battleCaption : null;
    apply(node, 'text', node.data, value => {node.data = value;}, verified, format);
  }

  function paintElement(el) {
    if (!(el instanceof Element) || el.closest(ignored)) return;
    if (el.hasAttribute('data-dls-time') && el instanceof HTMLTimeElement) {
      const stamp = Date.parse(el.dateTime);
      if (Number.isFinite(stamp)) {
        const date = new Intl.DateTimeFormat(current.tag, {
          dateStyle: el.dataset.dlsTime === 'short' ? 'short' : 'medium', timeStyle: 'short',
        }).format(stamp);
        if (el.textContent !== date) el.textContent = date;
      }
    }
    if (el.hasAttribute('data-dls-notice-language')) {
      const code = el.dataset.dlsNoticeLanguage;
      let name = code;
      try { name = new Intl.DisplayNames([current.tag], {type: 'language'}).of(code) ?? code; } catch {}
      if (el.textContent !== name) el.textContent = name;
    }
    for (const key of translatedAttributes) {
      if (key === 'label' && !(el instanceof HTMLOptGroupElement)) continue;
      const value = el.getAttribute(key);
      if (value == null) continue;
      apply(el, key, value, text => el.setAttribute(key, text));
    }
  }

  function inClosedDetails(element) {
    let details = element.parentElement?.closest('details:not([open])');
    while (details) {
      if (!details.querySelector(':scope > summary')?.contains(element)) return true;
      details = details.parentElement?.closest('details:not([open])');
    }
    return false;
  }

  function paint(node) {
    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!(element instanceof Element) || element.closest(excluded) || (publicView && inClosedDetails(element))) return;
    if (node.nodeType === Node.TEXT_NODE) {
      paintText(node);
      return;
    }
    paintElement(element);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(child) {
        if (child instanceof Element && child.matches(excluded)) return NodeFilter.FILTER_REJECT;
        const parent = child.parentElement;
        if (publicView && parent instanceof HTMLDetailsElement && !parent.open && child !== parent.querySelector(':scope > summary')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let child = walker.nextNode(); child; child = walker.nextNode()) {
      if (child.nodeType === Node.TEXT_NODE) paintText(child);
      else paintElement(child);
    }
  }

  function schedule(node) {
    pending.add(node);
    if (paintQueued) return;
    paintQueued = true;
    queueMicrotask(() => {
      paintQueued = false;
      // A full pass also covers routes or content shown in this batch.
      if (publicView && pending.has(document.body)) {
        paint(document.body);
      } else {
        for (const element of pending) {
          if (element.isConnected) paint(element);
        }
      }
      pending.clear();
    });
  }

  function syncDocument() {
    root.lang = current.tag;
    root.dir = current.dir;
    root.dataset.dlsLocale = current.id;
    const title = document.head.querySelector('title');
    if (title) paint(title);
    syncPicker?.();
    if (document.body) schedule(document.body);
  }

  async function change(next) {
    const sequence = ++ticket;
    current = next;
    root.dataset.dlsLocaleState = 'loading';
    if (next.id !== 'ru' && !catalogs.has(next.id)) {
      try {
        const response = await fetch('/web/r/78a32030345f83f816e7/i18n/catalog/' + next.id + '.json', {credentials:'same-origin'});
        if (!response.ok) throw Error('Locale unavailable');
        const catalogue = await response.json();
        if (catalogue.id !== next.id || typeof catalogue.messages !== 'object') throw Error('Invalid locale');
        seatSkin.set(next.id, catalogue.seatSkin);
        catalogs.set(next.id, catalogue.messages);
        gameNames.set(next.id, catalogue.gameNames || {});
        gameLabels.set(next.id, catalogue.gameLabels || {});
        effects.set(next.id, catalogue.effects || {});
      } catch {
        if (sequence !== ticket) return;
        root.dataset.dlsLocaleState = 'error';
        syncDocument();
        return;
      }
    }
    if (sequence !== ticket) return;
    gaps.clear();
    syncDocument();
    root.dataset.dlsLocaleState = 'ready';
    document.dispatchEvent(new CustomEvent('dls:localechange', {detail: next.id}));
  }

  function chooseLanguage(id) {
    preference = byId.has(id) ? id : 'auto';
    try { localStorage.setItem(storageKey, preference); } catch {}
    void change(resolve());
  }

  function addPicker() {
    const languages = [{id:'auto', flag:'🌐'}, ...locales];
    const host = document.querySelector('.app > header') || document.querySelector('main > header') || document.querySelector('header');
    const mount = picker => host ? host.append(picker) : document.body.prepend(picker);
    const dialog = document.createElement('dialog');
    if (!publicView || typeof dialog.showModal !== 'function') {
      const select = document.createElement('select');
      select.dataset.dlsLanguage = '';
      for (const {id, tag, name, flag, dir} of languages) {
        const option = new Option((publicView ? flag + ' ' : '') + (name || 'Авто'), id);
        if (tag) option.lang = tag;
        if (dir) option.dir = dir;
        select.append(option);
      }
      select.addEventListener('change', () => chooseLanguage(select.value));
      syncPicker = () => {
        select.value = preference;
        const label = localized('Язык приложения');
        select.setAttribute('aria-label', label);
        select.title = label;
        select.options[0].text = (publicView ? '🌐 ' : '') + localized('Авто');
      };
      mount(select);
      return;
    }

    function element(tag, className, text) {
      const node = document.createElement(tag);
      node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function decoration(className, text) {
      const node = element('span', className, text);
      node.setAttribute('aria-hidden', 'true');
      return node;
    }

    const trigger = element('button', 'dls-language-trigger');
    trigger.type = 'button';
    trigger.dataset.dlsLanguage = '';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', 'dls-language-dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const selectedFlag = decoration('dls-language-flag');
    const selectedName = element('bdi', 'dls-language-name');
    trigger.append(selectedFlag, selectedName, decoration('dls-language-chevron'));

    dialog.id = 'dls-language-dialog';
    dialog.dataset.dlsLanguage = '';
    dialog.setAttribute('aria-labelledby', 'dls-language-title');
    const panel = element('div', 'dls-language-panel');
    const heading = element('div', 'dls-language-heading');
    const title = element('h2', '');
    title.id = 'dls-language-title';
    const close = element('button', 'dls-language-close', '×');
    close.type = 'button';
    heading.append(title, close);
    const list = element('div', 'dls-language-list');

    const rows = languages.map(locale => {
      const button = element('button', 'dls-language-option');
      button.type = 'button';
      button.dataset.dlsLocaleOption = locale.id;
      const label = element('bdi', 'dls-language-name', locale.name);
      if (locale.tag) label.lang = locale.tag;
      button.append(decoration('dls-language-flag', locale.flag), label, decoration('dls-language-check', '✓'));
      button.addEventListener('click', () => {
        dialog.close();
        chooseLanguage(locale.id);
      });
      list.append(button);
      return {locale, button, label};
    });
    panel.append(heading, list);
    dialog.append(panel);
    document.body.append(dialog);
    mount(trigger);

    function selected() {
      return rows.find(row => row.locale.id === preference) || rows[0];
    }

    syncPicker = () => {
      const {locale} = selected();
      const auto = localized('Авто');
      title.textContent = localized('Язык приложения');
      close.setAttribute('aria-label', localized('Закрыть'));
      selectedFlag.textContent = locale.flag;
      selectedName.textContent = locale.name || auto;
      selectedName.lang = locale.tag || current.tag;
      trigger.setAttribute('aria-label', title.textContent + ' · ' + selectedName.textContent);
      rows[0].label.textContent = auto;
      for (const row of rows) row.button.setAttribute('aria-pressed', String(row.locale === locale));
    };
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus({preventScroll:true});
    });
    trigger.addEventListener('click', () => {
      dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      const {button} = selected();
      button.focus({preventScroll:true});
      button.scrollIntoView({block:'nearest'});
    });
    list.addEventListener('keydown', event => {
      const index = rows.findIndex(row => row.button === event.target);
      if (index < 0) return;
      const target = {ArrowUp:index-1, ArrowDown:index+1, Home:0, End:rows.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      rows[Math.max(0, Math.min(target, rows.length-1))].button.focus();
    });
  }

  function init() {
    publicView = true;
    if (!publicView) excluded = ignored;
    addPicker();
    syncPicker();
    const observer = new MutationObserver(records => {
      for (const record of records) {
        const target = record.target;
        if (record.type === 'childList') {
          for (const node of record.addedNodes) schedule(node);
        } else if (!publicView) {
          schedule(target);
        } else if (record.type === 'characterData') {
          if (source.get(target)?.text?.painted !== target.data) schedule(target);
        } else if (record.attributeName === 'hidden' || record.attributeName === 'open') {
          if (!target.matches(deferred)) schedule(target);
        } else if (source.get(target)?.[record.attributeName]?.painted !== target.getAttribute(record.attributeName)) {
          schedule(target);
        }
      }
    });
    observer.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true,
      attributeFilter:publicView ? [...translatedAttributes,'hidden','open'] : translatedAttributes});
    void change(resolve());
  }
  window.DLSLocale = Object.freeze({
    locales: Object.freeze(locales), identify, text: localized,
    alias: value => typeof value === 'string' ? exact(value, catalogs.get(current.id)) : '',
    gameAlias: value => typeof value === 'string' ? gameNames.get(current.id)?.[normalized(value)] || '' : '',
    effectAlias: value => typeof value === 'string' ? effects.get(current.id)?.[normalized(value)] || '' : '',
    originalOption: option => Array.from(option.childNodes, node => source.get(node)?.text?.original ?? node.textContent).join(''),
    get seatSkin() {return seatSkin.get(current.id)},
    get id() { return current.id; },
    get tag() { return current.tag; },
    audit: () => [...gaps].sort(),
  });
  root.lang = current.tag;
  root.dir = current.dir;
  window.addEventListener('languagechange', () => { if (preference === 'auto') void change(resolve()); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
