// Interface text only. Original game names and effects use the Hub's verified aliases.
const keys = ['section','catalog','pair','train','search','reset','details','forSlot','byClass'];
const strings = {
  ru:['Звери','Каталог зверей','Подобрать пару','Кого качать?','Поиск по имени','Сбросить','Другие расчёты и сведения','Подходящие чипы','Навыки по классу'],
  en:['Beasts','Beast catalog','Find a pair','Who to level up?','Search by name','Reset','More tools and details','Compatible chips','Skills by class'],
  es:['Bestias','Catálogo de bestias','Formar pareja','¿A quién mejorar?','Buscar por nombre','Restablecer','Más cálculos y detalles','Chips compatibles','Habilidades por clase'],
  vi:['Thú','Danh mục thú','Ghép cặp','Nên nâng cấp con nào?','Tìm theo tên','Đặt lại','Công cụ và thông tin khác','Chip tương thích','Kỹ năng theo hạng'],
  ar:['الوحوش','دليل الوحوش','تكوين ثنائي','أي وحش أطوّر؟','البحث بالاسم','إعادة ضبط','المزيد من الحسابات والتفاصيل','الشرائح المتوافقة','المهارات حسب الفئة'],
  zh:['野獸','野獸圖鑑','野獸搭配','該培養哪隻？','依名稱搜尋','重設','更多計算與詳細資訊','相容晶片','各階級技能'],
  hr:['Zvijeri','Katalog zvijeri','Složi par','Koga unaprijediti?','Traži po imenu','Poništi','Dodatni izračuni i podaci','Kompatibilni čipovi','Vještine po klasi'],
  it:['Bestie','Catalogo delle bestie','Forma una coppia','Chi potenziare?','Cerca per nome','Reimposta','Altri calcoli e dettagli','Chip compatibili','Abilità per classe'],
  pt:['Feras','Catálogo de feras','Formar dupla','Quem aprimorar?','Buscar por nome','Limpar','Outros cálculos e detalhes','Chips compatíveis','Habilidades por classe'],
  de:['Bestien','Bestienkatalog','Paar finden','Wen verbessern?','Nach Namen suchen','Zurücksetzen','Weitere Berechnungen und Details','Passende Chips','Fähigkeiten nach Klasse'],
  nl:['Beesten','Beestencatalogus','Vorm een paar','Wie verbeteren?','Zoeken op naam','Wissen','Meer berekeningen en details','Geschikte chips','Vaardigheden per klasse'],
  fr:['Bêtes','Catalogue des bêtes','Former un duo','Qui améliorer ?','Rechercher par nom','Réinitialiser','Autres calculs et détails','Puces compatibles','Compétences par classe'],
  'zh-hans':['野兽','野兽图鉴','野兽搭配','该培养哪只？','按名称搜索','重置','更多计算和详细信息','兼容芯片','各阶级技能'],
  ja:['野獣','野獣図鑑','ペアを組む','どれを育てる？','名前で検索','リセット','その他の計算と詳細','対応チップ','クラス別スキル'],
  ko:['야수','야수 도감','짝 찾기','누구를 키울까?','이름으로 검색','초기화','기타 계산 및 상세 정보','호환 칩','등급별 스킬'],
  th:['สัตว์อสูร','สารบัญสัตว์อสูร','จับคู่','ควรอัปตัวไหน?','ค้นหาตามชื่อ','รีเซ็ต','การคำนวณและรายละเอียดเพิ่มเติม','ชิปที่ใช้ได้','สกิลตามคลาส'],
  tr:['Canavarlar','Canavar kataloğu','Eşleştir','Hangisini geliştirmeli?','Ada göre ara','Sıfırla','Diğer hesaplamalar ve ayrıntılar','Uyumlu çipler','Sınıfa göre beceriler'],
  pl:['Bestie','Katalog bestii','Dobierz parę','Kogo rozwijać?','Szukaj według nazwy','Wyczyść','Inne obliczenia i szczegóły','Pasujące chipy','Umiejętności według klasy'],
  ms:['Makhluk buas','Katalog makhluk buas','Cari pasangan','Mana patut dinaik taraf?','Cari mengikut nama','Tetapkan semula','Pengiraan dan butiran lain','Cip yang sesuai','Kemahiran mengikut kelas'],
  id:['Binatang buas','Katalog binatang buas','Cari pasangan','Mana yang perlu ditingkatkan?','Cari berdasarkan nama','Atur ulang','Perhitungan dan detail lain','Chip yang cocok','Keahlian per kelas']
};
export default Object.fromEntries(Object.entries(strings).map(([id,row])=>[id,Object.fromEntries(keys.map((key,i)=>[key,row[i]]))]));
