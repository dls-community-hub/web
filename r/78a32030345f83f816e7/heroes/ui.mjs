import {hints} from './progress-copy.mjs';
// RC3 supplies shared labels, game strings come from the client dictionaries.
import controls from '../beast-pair/messages.mjs';
import labels from '../beast-pair/labels.mjs';
import steps from '../beast-pair/equipment-copy.mjs';
import catalog from '../beast-pair/beasts/copy.mjs';
const keys = 'squad search filters talents tree rage passive awake mine view buddy pick swap show auto field rally garrison speed engineers empty excluded local saved'.split(' ');
const rows = {
 ru:'Подобрать отряд|Поиск героя|Фильтры|Таланты|Ветка талантов|Навык ярости|Пассивный навык|Пробуждение|Мой уровень|Просмотр|Напарник|Выбрать|Поменять местами|Показать пары|Автоподбор|В поле|Ралли|Гарнизон|Скорость марша|Инженерные войска|Нет данных|Не учитывается в подборе|Только на этом устройстве|Сохранено',
 en:'Build a squad|Find a hero|Filters|Talents|Talent branch|Rage skill|Passive skill|Awakening|My level|View|Partner|Choose|Swap heroes|Show pairs|Auto-pick|Field|Rally|Garrison|March speed|Engineering troops|No data|Excluded from matching|On this device only|Saved',
 es:'Formar escuadrón|Buscar héroe|Filtros|Talentos|Rama de talentos|Habilidad de ira|Habilidad pasiva|Despertar|Mi nivel|Ver|Compañero|Elegir|Intercambiar|Ver parejas|Selección automática|Campo|Reunión|Guarnición|Velocidad de marcha|Ingenieros|Sin datos|No se usa en la selección|Solo en este dispositivo|Guardado',
 vi:'Chọn đội hình|Tìm anh hùng|Bộ lọc|Tài năng|Nhánh tài năng|Kỹ năng nộ|Kỹ năng bị động|Thức tỉnh|Cấp của tôi|Xem|Đồng đội|Chọn|Đổi chỗ|Xem các cặp|Tự động chọn|Dã chiến|Tập kết|Đồn trú|Tốc độ hành quân|Công binh|Không có dữ liệu|Không dùng khi ghép cặp|Chỉ trên thiết bị này|Đã lưu',
 ar:'تشكيل الفرقة|بحث عن بطل|تصفية|المواهب|فرع المواهب|مهارة الغضب|مهارة سلبية|الصحوة|مستواي|عرض|الشريك|اختيار|تبديل البطلين|عرض الثنائيات|اختيار تلقائي|الميدان|الحشد|الحامية|سرعة المسير|قوات الهندسة|لا توجد بيانات|لا يدخل في اختيار الثنائي|على هذا الجهاز فقط|تم الحفظ',
 zh:'搭配小隊|搜尋英雄|篩選|天賦|天賦分支|怒氣技能|被動技能|覺醒|我的等級|查看|搭檔|選擇|交換位置|查看配對|自動配對|野戰|集結|駐防|行軍速度|工程兵|暫無資料|不計入配對|僅限此裝置|已儲存',
 'zh-hans':'搭配小队|搜索英雄|筛选|天赋|天赋分支|怒气技能|被动技能|觉醒|我的等级|查看|搭档|选择|交换位置|查看配对|自动配对|野战|集结|驻防|行军速度|工程兵|暂无数据|不计入配对|仅限此设备|已保存',
 hr:'Složi odred|Pronađi heroja|Filtri|Talenti|Grana talenata|Vještina bijesa|Pasivna vještina|Buđenje|Moja razina|Prikaži|Partner|Odaberi|Zamijeni mjesta|Prikaži parove|Automatski odabir|Polje|Okupljanje|Garnizon|Brzina marša|Inženjerija|Nema podataka|Ne utječe na odabir|Samo na ovom uređaju|Spremljeno',
 it:'Crea squadra|Cerca eroe|Filtri|Talenti|Ramo dei talenti|Abilità furia|Abilità passiva|Risveglio|Il mio livello|Vedi|Compagno|Scegli|Scambia|Mostra coppie|Selezione automatica|Campo|Raduno|Guarnigione|Velocità di marcia|Genieri|Dati non disponibili|Escluso dalla selezione|Solo su questo dispositivo|Salvato',
 pt:'Formar esquadrão|Buscar herói|Filtros|Talentos|Ramo de talentos|Habilidade de fúria|Habilidade passiva|Despertar|Meu nível|Ver|Parceiro|Escolher|Trocar posições|Ver duplas|Seleção automática|Campo|Mobilização|Guarnição|Velocidade de marcha|Engenharia|Sem dados|Fora da seleção|Apenas neste dispositivo|Salvo',
 de:'Trupp bilden|Held suchen|Filter|Talente|Talentzweig|Wutfähigkeit|Passive Fähigkeit|Erwachen|Meine Stufe|Ansehen|Partner|Wählen|Plätze tauschen|Paare anzeigen|Automatische Auswahl|Feld|Sammlung|Garnison|Marschtempo|Pioniere|Keine Daten|Bei Auswahl nicht einbezogen|Nur auf diesem Gerät|Gespeichert',
 nl:'Stel team samen|Zoek held|Filters|Talenten|Talenttak|Woedevaardigheid|Passieve vaardigheid|Ontwaken|Mijn niveau|Bekijken|Partner|Kies|Wisselen|Toon duo’s|Automatisch kiezen|Veld|Verzamelen|Garnizoen|Marssnelheid|Genietroepen|Geen gegevens|Telt niet mee voor de selectie|Alleen op dit apparaat|Opgeslagen',
 fr:'Former une escouade|Chercher un héros|Filtres|Talents|Branche de talents|Compétence de rage|Compétence passive|Éveil|Mon niveau|Voir|Partenaire|Choisir|Permuter|Voir les duos|Sélection automatique|Terrain|Ralliement|Garnison|Vitesse de marche|Génie|Aucune donnée|Exclu de la sélection|Sur cet appareil uniquement|Enregistré',
 ja:'部隊を編成|ヒーローを検索|絞り込み|才能|才能の分岐|怒りスキル|パッシブスキル|覚醒|自分のレベル|表示|相棒|選択|入れ替え|ペアを表示|自動選択|野戦|集結|駐屯|行軍速度|工兵|データなし|ペア選択の対象外|この端末のみ|保存済み',
 ko:'부대 편성|영웅 검색|필터|특성|특성 계열|분노 스킬|패시브 스킬|각성|내 레벨|보기|파트너|선택|위치 교환|조합 보기|자동 선택|야전|집결|주둔|행군 속도|공병|데이터 없음|조합 계산에서 제외|이 기기에만 저장|저장됨',
 th:'จัดทีม|ค้นหาฮีโร่|ตัวกรอง|พรสวรรค์|สายพรสวรรค์|สกิลโกรธ|สกิลติดตัว|ปลุกพลัง|เลเวลของฉัน|ดู|คู่หู|เลือก|สลับตำแหน่ง|ดูคู่ฮีโร่|เลือกอัตโนมัติ|สนามรบ|รวมพล|กองรักษาการณ์|ความเร็วเดินทัพ|ทหารช่าง|ไม่มีข้อมูล|ไม่นำมาคำนวณการจับคู่|เฉพาะอุปกรณ์นี้|บันทึกแล้ว',
 tr:'Birlik kur|Kahraman ara|Filtreler|Yetenekler|Yetenek dalı|Öfke becerisi|Pasif beceri|Uyanış|Seviyem|Görüntüle|Ortak|Seç|Yer değiştir|Çiftleri göster|Otomatik seçim|Saha|Toplanma|Garnizon|Yürüyüş hızı|Mühendisler|Veri yok|Eşleştirmeye dahil değil|Yalnızca bu cihazda|Kaydedildi',
 pl:'Dobierz oddział|Szukaj bohatera|Filtry|Talenty|Gałąź talentów|Umiejętność furii|Umiejętność pasywna|Przebudzenie|Mój poziom|Zobacz|Partner|Wybierz|Zamień miejscami|Pokaż pary|Dobór automatyczny|Pole|Zbiórka|Garnizon|Szybkość marszu|Saperzy|Brak danych|Pomijane przy doborze|Tylko na tym urządzeniu|Zapisano',
 ms:'Bentuk skuad|Cari wira|Penapis|Bakat|Cabang bakat|Kemahiran amarah|Kemahiran pasif|Kebangkitan|Tahap saya|Lihat|Rakan|Pilih|Tukar tempat|Lihat pasangan|Pilih automatik|Medan|Perhimpunan|Garison|Kelajuan perarakan|Jurutera|Tiada data|Tidak dikira dalam pemilihan|Pada peranti ini sahaja|Disimpan',
 id:'Susun pasukan|Cari hero|Filter|Bakat|Cabang bakat|Skill amarah|Skill pasif|Kebangkitan|Level saya|Lihat|Rekan|Pilih|Tukar posisi|Lihat pasangan|Pilih otomatis|Lapangan|Reli|Garnisun|Kecepatan gerak|Pasukan zeni|Tidak ada data|Tidak disertakan dalam pemilihan|Hanya di perangkat ini|Tersimpan'
};
const incomplete={
 "ru": "Неполные данные навыка",
 "en": "Incomplete skill data",
 "es": "Datos de habilidad incompletos",
 "vi": "Dữ liệu kỹ năng chưa đầy đủ",
 "ar": "بيانات المهارة غير مكتملة",
 "zh": "技能資料不完整",
 "zh-hans": "技能数据不完整",
 "hr": "Nepotpuni podaci o vještini",
 "it": "Dati abilità incompleti",
 "pt": "Dados da habilidade incompletos",
 "de": "Unvollständige Fertigkeitsdaten",
 "nl": "Onvolledige vaardigheidsgegevens",
 "fr": "Données de compétence incomplètes",
 "ja": "スキルデータが不完全です",
 "ko": "스킬 정보가 불완전합니다",
 "th": "ข้อมูลทักษะไม่ครบถ้วน",
 "tr": "Beceri verileri eksik",
 "pl": "Niepełne dane umiejętności",
 "ms": "Data kemahiran tidak lengkap",
 "id": "Data keterampilan tidak lengkap"
};
export function words(hub) {
  const l=hub.id, line=rows[l].split('|');
  const ui=Object.fromEntries(keys.map((k,i)=>[k,line[i]]));
  const t=word=>hub.text(word);
  return {breaks:hints(l).breaks,...controls[l],...labels[l],...steps[l],...catalog[l],...ui,incomplete:incomplete[l],
    heroes:t('Герои'),skills:t('Навыки'),all:t('Все'),heroLevel:t('Уровень героя'),hero:t('Герой'),back:t('‹ Назад'),
    owned:t('Мои герои'),from:t('Из моих героев'),special:t('Специализация'),save:t('Сохранить'),close:t('Закрыть'),
    combat:t('Режим боя'),troop:t('Тип войск'),metric:t('Что сравнить'),catalog:t('Каталог'),
    ranged:t('Стрелки'),infantry:t('Пехота'),cavalry:t('Всадники'),engineering:ui.engineers,
    hp:t('Здоровье'),attack:t('Атака'),defense:t('Защита'),level:t('Уровень')};
}
