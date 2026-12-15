// Interface only. No game stats or rules are stored here.
const keys='home search shelter next needs military growth levels prepare compare path buildings full chest have done more excluded'.split(' ');
const messages={
ru:'Главная|Поиск по Хабу|Убежище|Следующий шаг|Что нужно|Военные|Развитие|Все уровни|Подготовка|Сравнить ранги|Путь к T6|Здания|Все требования|До сундука|У меня есть|Получено|Все инструменты|4 дополнительных навыка сохраняются на устройстве и не участвуют в подборе.',
en:'Home|Search the Hub|Shelter|Next step|What you need|Military|Development|All levels|Training|Compare tiers|Path to T6|Buildings|All requirements|To next chest|My stock|Reached|All tools|4 additional skills are saved on this device and excluded from matching.',
es:'Inicio|Buscar en el Hub|Refugio|Siguiente paso|Qué necesitas|Militar|Desarrollo|Todos los niveles|Entrenamiento|Comparar rangos|Camino a T6|Edificios|Todos los requisitos|Para el cofre|Mis reservas|Alcanzado|Todas las herramientas|Las 4 habilidades adicionales se guardan en este dispositivo y no se usan en la selección.',
vi:'Trang chủ|Tìm trong Hub|Nơi trú ẩn|Bước tiếp theo|Cần có|Quân sự|Phát triển|Tất cả cấp|Huấn luyện|So sánh bậc|Lộ trình T6|Công trình|Mọi yêu cầu|Còn thiếu để mở rương|Kho của tôi|Đã đạt|Mọi công cụ|4 kỹ năng bổ sung được lưu trên thiết bị và không dùng để ghép cặp.',
ar:'الرئيسية|البحث في المركز|الملجأ|الخطوة التالية|ما تحتاجه|عسكري|تطوير|كل المستويات|التدريب|مقارنة الرتب|الطريق إلى T6|المباني|كل المتطلبات|المتبقي للصندوق|مخزوني|مكتمل|جميع الأدوات|تُحفظ 4 مهارات إضافية على هذا الجهاز ولا تدخل في اختيار الثنائي.',
zh:'首頁|搜尋中心|避難所|下一步|所需條件|軍事|發展|全部等級|訓練|比較階級|進階至 T6|建築|全部需求|距離下一個寶箱|我的庫存|已達成|所有工具|4 個額外技能會儲存在此裝置上，不納入配對計算。',
'zh-hans':'首页|搜索中心|避难所|下一步|所需条件|军事|发展|全部等级|训练|比较阶级|进阶至 T6|建筑|全部需求|距离下个宝箱|我的库存|已达成|所有工具|4 个额外技能会保存在此设备上，不参与配对计算。',
hr:'Početna|Pretraži Hub|Sklonište|Sljedeći korak|Što trebaš|Vojska|Razvoj|Sve razine|Obuka|Usporedi rangove|Put do T6|Zgrade|Svi uvjeti|Do škrinje|Moje zalihe|Ostvareno|Svi alati|4 dodatne vještine spremaju se na uređaj i ne koriste se pri odabiru para.',
it:'Home|Cerca nel Hub|Rifugio|Prossimo passo|Cosa serve|Militare|Sviluppo|Tutti i livelli|Addestramento|Confronta ranghi|Verso T6|Edifici|Tutti i requisiti|Al forziere|Le mie scorte|Raggiunto|Tutti gli strumenti|4 abilità aggiuntive vengono salvate sul dispositivo e non contano per la selezione.',
pt:'Início|Buscar no Hub|Abrigo|Próximo passo|O que falta|Militar|Desenvolvimento|Todos os níveis|Treinamento|Comparar graus|Caminho até T6|Edifícios|Todos os requisitos|Até o baú|Meu estoque|Concluído|Todas as ferramentas|4 habilidades adicionais são salvas no dispositivo e não entram na seleção.',
de:'Start|Hub durchsuchen|Zuflucht|Nächster Schritt|Was du brauchst|Militär|Entwicklung|Alle Stufen|Ausbildung|Ränge vergleichen|Weg zu T6|Gebäude|Alle Anforderungen|Bis zur Truhe|Mein Vorrat|Erreicht|Alle Werkzeuge|4 zusätzliche Fähigkeiten werden auf diesem Gerät gespeichert und bei der Auswahl nicht berücksichtigt.',
nl:'Start|Zoeken in de Hub|Schuilplaats|Volgende stap|Benodigdheden|Militair|Ontwikkeling|Alle niveaus|Training|Rangen vergelijken|Op weg naar T6|Gebouwen|Alle vereisten|Tot de kist|Mijn voorraad|Behaald|Alle hulpmiddelen|4 extra vaardigheden worden op dit apparaat opgeslagen en tellen niet mee bij de selectie.',
fr:'Accueil|Chercher dans le Hub|Refuge|Étape suivante|Ce qu’il faut|Militaire|Développement|Tous les niveaux|Formation|Comparer les rangs|Vers le T6|Bâtiments|Tous les prérequis|Avant le coffre|Mon stock|Atteint|Tous les outils|4 compétences supplémentaires sont enregistrées sur cet appareil et exclues de la sélection.',
ja:'ホーム|ハブ内を検索|シェルター|次のステップ|必要なもの|軍事|発展|全レベル|訓練|ランク比較|T6への道|建物|すべての条件|次の宝箱まで|所持量|達成|すべてのツール|追加の4つのスキルは端末に保存され、組み合わせの計算には含まれません。',
ko:'홈|허브 검색|대피소|다음 단계|필요 항목|군사|발전|모든 레벨|훈련|등급 비교|T6으로 가는 길|건물|모든 조건|다음 상자까지|보유량|달성|모든 도구|추가 스킬 4개는 기기에 저장되며 조합 계산에는 포함되지 않습니다.',
th:'หน้าหลัก|ค้นหาในฮับ|ที่พักพิง|ขั้นตอนถัดไป|สิ่งที่ต้องใช้|การทหาร|การพัฒนา|ทุกระดับ|ฝึกทหาร|เทียบระดับ|เส้นทางสู่ T6|อาคาร|เงื่อนไขทั้งหมด|อีกกี่แต้มถึงหีบ|ของที่มี|สำเร็จ|เครื่องมือทั้งหมด|ทักษะเพิ่มเติม 4 รายการจะบันทึกในอุปกรณ์นี้และไม่นำมาคำนวณการจับคู่',
tr:'Ana sayfa|Merkezde ara|Sığınak|Sonraki adım|Gerekenler|Askerî|Gelişim|Tüm seviyeler|Eğitim|Rütbeleri karşılaştır|T6 yolu|Binalar|Tüm koşullar|Sandığa kalan|Stoklarım|Tamamlandı|Tüm araçlar|4 ek beceri cihazda kaydedilir ve eşleştirmeye dahil edilmez.',
pl:'Start|Szukaj w Hubie|Schronienie|Następny krok|Czego potrzeba|Wojsko|Rozwój|Wszystkie poziomy|Szkolenie|Porównaj rangi|Droga do T6|Budynki|Wszystkie wymagania|Do skrzyni|Moje zapasy|Osiągnięto|Wszystkie narzędzia|4 dodatkowe umiejętności są zapisywane na urządzeniu i nie wpływa na dobór pary.',
ms:'Utama|Cari dalam Hub|Tempat perlindungan|Langkah seterusnya|Keperluan|Tentera|Pembangunan|Semua tahap|Latihan|Banding pangkat|Laluan ke T6|Bangunan|Semua syarat|Baki ke peti|Stok saya|Dicapai|Semua alat|4 kemahiran tambahan disimpan pada peranti ini dan tidak digunakan dalam pemilihan pasangan.',
id:'Beranda|Cari di Hub|Perlindungan|Langkah berikutnya|Yang dibutuhkan|Militer|Pengembangan|Semua level|Pelatihan|Bandingkan tingkat|Jalur ke T6|Bangunan|Semua syarat|Menuju peti|Persediaan saya|Tercapai|Semua alat|4 keahlian tambahan disimpan di perangkat ini dan tidak disertakan dalam pemilihan pasangan.'
};
const extraKeys='craft radar commander dismantle manualRank extraSaved countHelp stockHelp planStage markStudy unknownTier marked'.split(' ');
const extra={
 "ru": "Мастерская|Радар|Главный командир|Разбор|Уровень для сравнения|Сохранено вне расчёта|Счётчик включает только героев в списке подбора. Дополнительные навыки хранятся отдельно.|Запас задаёт лимит. Чтобы получить очки, укажите расход на этапе.|Заполнить этап|Отметить изученное|Прочерк означает, что текущий ранг не подтверждён.|Отмечено технологий",
 "en": "Workshop|Radar|Top Commander|Dismantle|Comparison level|Saved, excluded from calculations|The count includes only heroes on the selection roster. Extra skills are saved separately.|Stock sets the limit. Enter planned spending for this phase to earn points.|Plan this phase|Mark completed research|A dash means the current tier is unconfirmed.|Technologies marked",
 "es": "Taller|Radar|Mejor comandante|Desmontar|Nivel para comparar|Guardado fuera del cálculo|Solo se cuentan los héroes de la lista de selección. Las habilidades adicionales se guardan por separado.|Las reservas fijan el límite. Indica el gasto de la fase para sumar puntos.|Planificar fase|Marcar lo investigado|El guion indica que el rango actual no está confirmado.|Tecnologías marcadas",
 "vi": "Xưởng|Ra đa|Top Chỉ huy|Tháo dỡ|Cấp so sánh|Đã lưu, không tính|Chỉ đếm anh hùng trong danh sách lựa chọn. Các kỹ năng bổ sung được lưu riêng.|Kho đặt giới hạn. Nhập lượng dự định dùng trong giai đoạn để nhận điểm.|Lập kế hoạch|Đánh dấu đã nghiên cứu|Dấu gạch ngang nghĩa là chưa xác nhận bậc hiện tại.|Công nghệ đã đánh dấu",
 "ar": "الورشة|الرادار|القائد الأعلى|تفكيك|مستوى المقارنة|محفوظ خارج الحساب|يشمل العدد أبطال قائمة الاختيار فقط. تُحفظ المهارات الإضافية بشكل منفصل.|المخزون يحدد الحد الأقصى. أدخل الاستهلاك المخطط للمرحلة لكسب النقاط.|تخطيط المرحلة|تحديد الأبحاث المكتملة|تعني الشرطة أن الرتبة الحالية غير مؤكدة.|التقنيات المحددة",
 "zh": "工坊|雷達|最強指揮官|拆解|比較等級|已儲存，不計入計算|只計算配隊名單中的英雄。額外技能會另行儲存。|庫存決定上限。請填寫本階段的預計消耗量以取得積分。|規劃本階段|標記已研究項目|橫線表示目前階級尚未確認。|已標記科技",
 "zh-hans": "工坊|雷达|最强指挥官|拆解|比较等级|已保存，不计入计算|只统计配队名单中的英雄。额外技能会单独保存。|库存决定上限。请填写本阶段的预计消耗量以获得积分。|规划本阶段|标记已研究项目|横线表示当前阶级尚未确认。|已标记科技",
 "hr": "Radionica|Radar|Glavni zapovjednik|Rastavljanje|Razina za usporedbu|Spremljeno izvan izračuna|Broje se samo junaci na popisu za odabir. Dodatne vještine spremaju se zasebno.|Zalihe određuju granicu. Unesite planiranu potrošnju u fazi za bodove.|Planiraj fazu|Označi istraženo|Crtica znači da trenutni rang nije potvrđen.|Označene tehnologije",
 "it": "Officina|Radar|Miglior Comandante|Smontaggio|Livello di confronto|Salvato, escluso dal calcolo|Il conteggio include solo gli eroi nell’elenco di selezione. Le abilità extra sono salvate a parte.|Le scorte fissano il limite. Indica il consumo previsto nella fase per ottenere punti.|Pianifica fase|Segna ricerche completate|Il trattino indica che il grado attuale non è confermato.|Tecnologie selezionate",
 "pt": "Oficina|Radar|Supremo Comandante|Desmontar|Nível para comparar|Salvo fora do cálculo|A contagem inclui só os heróis na lista de seleção. As habilidades extras são salvas separadamente.|O estoque define o limite. Informe o gasto da etapa para ganhar pontos.|Planejar etapa|Marcar pesquisas concluídas|O traço indica que o grau atual não foi confirmado.|Tecnologias marcadas",
 "de": "Werkstatt|Radar|Oberster Kommandant|Zerlegen|Vergleichsstufe|Gespeichert, nicht eingerechnet|Gezählt werden nur Helden in der Auswahlliste. Zusätzliche Fertigkeiten werden separat gespeichert.|Der Vorrat bestimmt das Limit. Trage den geplanten Verbrauch dieser Phase für Punkte ein.|Phase planen|Erforschtes markieren|Ein Strich bedeutet, dass der aktuelle Rang nicht bestätigt ist.|Markierte Technologien",
 "nl": "Werkplaats|Radar|Hoofdcommandant|Ontmantelen|Vergelijkingsniveau|Opgeslagen, niet meegerekend|Alleen helden in de keuzelijst tellen mee. Extra vaardigheden worden apart opgeslagen.|De voorraad bepaalt de limiet. Vul het geplande verbruik in deze fase in voor punten.|Fase plannen|Onderzoek markeren|Een streepje betekent dat de huidige rang niet is bevestigd.|Gemarkeerde technologieën",
 "fr": "Atelier|Radar|Top Commandant|Démanteler|Niveau de comparaison|Enregistré, hors calcul|Seuls les héros de la liste de sélection sont comptés. Les compétences supplémentaires sont enregistrées à part.|Le stock fixe la limite. Indiquez la dépense prévue pour cette phase afin de gagner des points.|Planifier la phase|Marquer les recherches faites|Le tiret indique que le rang actuel reste à confirmer.|Technologies marquées",
 "ja": "工房|レーダー|トップ司令官|分解|比較用レベル|保存済み・計算対象外|編成リストの英雄だけを数えます。追加スキルは別に保存されます。|在庫が上限です。ポイントを得るには、この段階の消費予定を入力してください。|段階の計画を入力|研究済みの項目を選択|横線は現在のランクが未確認であることを示します。|選択した技術",
 "ko": "작업장|레이더|최고 사령관|분해|비교 레벨|저장됨, 계산에서 제외|편성 목록에 있는 영웅만 집계합니다. 추가 스킬은 별도로 저장됩니다.|보유량이 한도입니다. 점수를 얻으려면 이 단계의 예상 소모량을 입력하세요.|단계 계획 입력|완료한 연구 표시|대시 기호는 현재 등급이 확인되지 않았다는 뜻입니다.|표시한 기술",
 "th": "โรงงาน|เรดาร์|Top Commander|แยกชิ้นส่วน|ระดับเปรียบเทียบ|บันทึกแล้ว ไม่นำมาคำนวณ|นับเฉพาะฮีโร่ในรายชื่อสำหรับจัดทีม สกิลเสริมจะบันทึกแยกไว้|ของที่มีเป็นขีดจำกัด ระบุจำนวนที่จะใช้ในขั้นนี้เพื่อรับคะแนน|วางแผนขั้นนี้|เลือกวิจัยที่เสร็จแล้ว|ขีดหมายถึงยังไม่ยืนยันขั้นปัจจุบัน|เทคโนโลยีที่เลือก",
 "tr": "Atölye|Radar|Üst Düzey Komutan|Parçala|Karşılaştırma seviyesi|Kaydedildi, hesaba katılmadı|Yalnızca seçim listesindeki kahramanlar sayılır. Ek beceriler ayrı kaydedilir.|Stok sınırı belirler. Puan için aşamadaki planlanan harcamayı gir.|Aşamayı planla|Araştırılanları işaretle|Çizgi, mevcut kademenin doğrulanmadığını gösterir.|İşaretli teknolojiler",
 "pl": "Warsztat|Radar|Główny dowódca|Demontaż|Poziom porównania|Zapisano poza obliczeniami|Liczą się tylko bohaterowie z listy doboru. Dodatkowe umiejętności są zapisywane osobno.|Zapasy wyznaczają limit. Wpisz planowane zużycie w etapie, aby zdobyć punkty.|Zaplanuj etap|Zaznacz ukończone badania|Kreska oznacza, że obecna ranga nie została potwierdzona.|Zaznaczone technologie",
 "ms": "Bengkel|Radar|Komander Utama|Leraikan|Tahap perbandingan|Disimpan, tidak dikira|Hanya wira dalam senarai pemilihan dikira. Kemahiran tambahan disimpan berasingan.|Stok menentukan had. Masukkan penggunaan yang dirancang dalam fasa ini untuk mata.|Rancang fasa|Tandakan kajian selesai|Sengkang bermaksud pangkat semasa belum disahkan.|Teknologi ditandakan",
 "id": "Bengkel|Radar|Top Commander|Bongkar|Level perbandingan|Disimpan di luar perhitungan|Hanya hero di daftar pemilihan yang dihitung. Skill tambahan disimpan terpisah.|Stok menentukan batas. Masukkan rencana penggunaan pada fase ini untuk mendapat poin.|Rencanakan fase|Tandai riset selesai|Tanda hubung berarti peringkat saat ini belum dikonfirmasi.|Teknologi ditandai"
};
export const copy=id=>{
 const row=(messages[id]||messages.ru).split('|');
 const notes=(extra[id]||extra.ru).split('|');
 return Object.fromEntries([...keys.map((k,i)=>[k,row[i]]),...extraKeys.map((k,i)=>[k,notes[i]])]);
};

// Labels of the Hub comparison tool, indexed by its original captions.
// Split the selected locale on demand, without loading another language file.
const controls={
 "ru": "Число|Проценты (%)|Время (ч:мм:сс)|Свой показатель|Изготовление|Разбор снаряжения войск|Уровень транспорта|Порог|Все навыки|Весь опыт|Внутри уровня|Общим количеством опыта|По предметам|Маршрут на # этапов|Бой и отряды|Сбор и экономика|Развитие и лечение",
 "en": "Number|Percentage (%)|Time (h:mm:ss)|Custom stat|Craft|Dismantle troop gear|Vehicle level|Threshold|All skills|Total XP|Within level|Total XP amount|By item|#-stage route|Combat and squads|Gathering and economy|Development and healing",
 "ar": "عدد|نسبة مئوية (%)|الوقت (س:د:ث)|مؤشر مخصص|تصنيع|تفكيك عتاد القوات|مستوى المركبة|الحد المطلوب|كل المهارات|إجمالي الخبرة|ضمن المستوى|إجمالي نقاط الخبرة|حسب العنصر|مسار من # مرحلة|القتال والفرق|الجمع والاقتصاد|التطوير والعلاج",
 "zh": "數值|百分比 (%)|時間 (時:分:秒)|自訂指標|製作|分解部隊裝備|載具等級|門檻|全部技能|總經驗值|目前等級內|按經驗總量|按道具|# 關路線|戰鬥與部隊|採集與經濟|發展與治療",
 "zh-hans": "数值|百分比 (%)|时间 (时:分:秒)|自定义指标|制作|分解部队装备|载具等级|门槛|全部技能|总经验值|当前等级内|按经验总量|按道具|# 关路线|战斗与部队|采集与经济|发展与治疗",
 "es": "Número|Porcentaje (%)|Tiempo (h:mm:ss)|Indicador propio|Fabricar|Desmontar equipo de tropas|Nivel del vehículo|Umbral|Todas las habilidades|EXP total|Dentro del nivel|Cantidad total de EXP|Por objeto|Ruta de # etapas|Combate y escuadras|Recolección y economía|Desarrollo y curación",
 "vi": "Số|Tỷ lệ (%)|Thời gian (g:pp:gg)|Chỉ số tùy chỉnh|Chế tạo|Tháo trang bị quân lính|Cấp xe|Ngưỡng|Tất cả kỹ năng|Tổng EXP|Trong cấp hiện tại|Theo tổng EXP|Theo vật phẩm|Lộ trình # ải|Chiến đấu và đội hình|Thu thập và kinh tế|Phát triển và chữa trị",
 "hr": "Broj|Postotak (%)|Vrijeme (h:mm:ss)|Vlastiti pokazatelj|Izrada|Rastavljanje opreme vojske|Razina vozila|Prag|Sve vještine|Ukupni XP|Unutar razine|Ukupna količina XP-a|Po predmetu|Put s # etapa|Borba i odredi|Skupljanje i gospodarstvo|Razvoj i liječenje",
 "it": "Numero|Percentuale (%)|Tempo (h:mm:ss)|Indicatore personalizzato|Produzione|Smonta equipaggiamento truppe|Livello veicolo|Soglia|Tutte le abilità|PE totali|Nel livello|Totale punti esperienza|Per oggetto|Percorso di # fasi|Battaglia e squadre|Raccolta ed economia|Sviluppo e cura",
 "pt": "Número|Percentual (%)|Tempo (h:mm:ss)|Indicador próprio|Fabricar|Desmontar equipamento das tropas|Nível do veículo|Limite|Todas as habilidades|EXP total|No nível atual|Total de EXP|Por item|Rota de # etapas|Combate e esquadrões|Coleta e economia|Desenvolvimento e cura",
 "de": "Zahl|Prozent (%)|Zeit (h:mm:ss)|Eigener Wert|Herstellen|Truppenausrüstung zerlegen|Fahrzeugstufe|Schwelle|Alle Fähigkeiten|Gesamte EP|Innerhalb der Stufe|EP-Gesamtmenge|Nach Gegenstand|Route mit # Etappen|Kampf und Trupps|Sammeln und Wirtschaft|Entwicklung und Heilung",
 "nl": "Getal|Percentage (%)|Tijd (u:mm:ss)|Eigen waarde|Maken|Troepenuitrusting ontmantelen|Voertuigniveau|Drempel|Alle vaardigheden|Totale XP|Binnen niveau|Totale hoeveelheid XP|Per voorwerp|Route met # fasen|Gevecht en teams|Verzamelen en economie|Ontwikkeling en genezing",
 "fr": "Nombre|Pourcentage (%)|Durée (h:mm:ss)|Indicateur personnel|Fabriquer|Démonter l’équipement des troupes|Niveau du véhicule|Seuil|Toutes les compétences|EXP totale|Dans le niveau|Total des points d’EXP|Par objet|Parcours de # étapes|Combat et escouades|Collecte et économie|Développement et soins",
 "ja": "数値|割合 (%)|時間 (時:分:秒)|カスタム指標|製作|部隊装備を分解|車両レベル|必要値|すべてのスキル|累計経験値|現在のレベル内|経験値の合計で入力|アイテム別|全#ステージのルート|戦闘と部隊|採集と経済|発展と治療",
 "ko": "숫자|백분율 (%)|시간 (시:분:초)|사용자 지정 지표|제작|부대 장비 분해|차량 레벨|기준치|모든 스킬|총 경험치|현재 레벨 내|총 경험치로 입력|아이템별|#단계 경로|전투 및 부대|채집 및 경제|발전 및 치료",
 "th": "จำนวน|เปอร์เซ็นต์ (%)|เวลา (ชม.:นาที:วินาที)|กำหนดค่าเอง|ผลิต|แยกชิ้นส่วนอุปกรณ์ทหาร|ระดับยานพาหนะ|เกณฑ์|สกิลทั้งหมด|ค่าประสบการณ์รวม|ในระดับปัจจุบัน|ตามค่าประสบการณ์รวม|ตามไอเทม|เส้นทาง # ด่าน|การต่อสู้และหน่วยรบ|การเก็บรวบรวมและเศรษฐกิจ|การพัฒนาและการรักษา",
 "tr": "Sayı|Yüzde (%)|Süre (s:dd:ss)|Özel gösterge|Üret|Birlik ekipmanını parçala|Araç seviyesi|Eşik|Tüm beceriler|Toplam TP|Seviye içinde|Toplam TP olarak|Öğeye göre|# aşamalı rota|Savaş ve birlikler|Toplama ve ekonomi|Gelişim ve tedavi",
 "pl": "Liczba|Procent (%)|Czas (g:mm:ss)|Własny wskaźnik|Wytwarzanie|Rozłóż sprzęt wojsk|Poziom pojazdu|Próg|Wszystkie umiejętności|Łączne PD|W obrębie poziomu|Jako łączna liczba PD|Według przedmiotów|Trasa z # etapami|Walka i oddziały|Zbieranie i gospodarka|Rozwój i leczenie",
 "ms": "Nombor|Peratus (%)|Masa (j:mm:ss)|Penunjuk tersuai|Hasilkan|Leraikan kelengkapan tentera|Tahap kenderaan|Ambang|Semua kemahiran|Jumlah XP|Dalam tahap semasa|Jumlah mata XP|Mengikut item|Laluan # peringkat|Pertempuran dan skuad|Pengumpulan dan ekonomi|Pembangunan dan rawatan",
 "id": "Angka|Persentase (%)|Waktu (j:mm:dd)|Indikator khusus|Buat|Bongkar perlengkapan pasukan|Level kendaraan|Ambang|Semua keterampilan|Total EXP|Dalam level saat ini|Jumlah EXP|Per item|Rute # tahap|Pertempuran dan regu|Pengumpulan dan ekonomi|Pengembangan dan perawatan"
};
const metricLabels={
 "ru": "Атака отряда|Защита отряда|Здоровье отряда|Бонус урона|Снижение получаемого урона|Полученный урон|Потери|Нанесённый урон|Мощь|Вместимость отряда|Грузоподъёмность|Скорость марша|Время марша|Скорость сбора|Скорость сбора еды|Скорость сбора дерева|Скорость сбора стали|Скорость сбора нефти|Время сбора|Добыто ресурсов|Производство в час|Стоимость в ресурсах|Скорость строительства|Скорость исследования|Скорость обучения|Скорость лечения|Время строительства|Время исследования|Время обучения|Время лечения|Вместимость госпиталя|Обучено бойцов|Вылечено бойцов|Полученный опыт",
 "en": "Squad attack|Squad defense|Squad health|Damage bonus|Damage reduction|Damage taken|Losses|Damage dealt|Power|Squad capacity|Load capacity|March speed|March time|Gathering speed|Food gathering speed|Wood gathering speed|Steel gathering speed|Oil gathering speed|Gathering time|Resources gathered|Production per hour|Resource cost|Construction speed|Research speed|Training speed|Healing speed|Construction time|Research time|Training time|Healing time|Hospital capacity|Troops trained|Troops healed|XP gained",
 "ar": "هجوم الفرقة|دفاع الفرقة|صحة الفرقة|مكافأة الضرر|تقليل الضرر المتلقّى|الضرر المتلقّى|الخسائر|الضرر الملحق|القوة|سعة الفرقة|الحمولة|سرعة المسير|مدة المسير|سرعة الجمع|سرعة جمع الطعام|سرعة جمع الخشب|سرعة جمع الفولاذ|سرعة جمع النفط|وقت الجمع|الموارد المجمعة|الإنتاج في الساعة|تكلفة الموارد|سرعة البناء|سرعة البحث|سرعة التدريب|سرعة العلاج|وقت البناء|وقت البحث|وقت التدريب|وقت العلاج|سعة المستشفى|الجنود المدرّبون|الجنود المعالَجون|الخبرة المكتسبة",
 "zh": "部隊攻擊|部隊防禦|部隊生命值|傷害加成|受到的傷害減免|受到的傷害|損失|造成的傷害|戰力|部隊容量|負重|行軍速度|行軍時間|採集速度|食物採集速度|木材採集速度|鋼鐵採集速度|石油採集速度|採集時間|已採集資源|每小時產量|資源消耗|建造速度|研究速度|訓練速度|治療速度|建造時間|研究時間|訓練時間|治療時間|醫院容量|已訓練士兵|已治療士兵|獲得經驗值",
 "zh-hans": "部队攻击|部队防御|部队生命值|伤害加成|受到的伤害减免|受到的伤害|损失|造成的伤害|战力|部队容量|负重|行军速度|行军时间|采集速度|食物采集速度|木材采集速度|钢铁采集速度|石油采集速度|采集时间|已采集资源|每小时产量|资源消耗|建造速度|研究速度|训练速度|治疗速度|建造时间|研究时间|训练时间|治疗时间|医院容量|已训练士兵|已治疗士兵|获得经验值",
 "es": "Ataque de la escuadra|Defensa de la escuadra|Salud de la escuadra|Bonificación de daño|Reducción del daño recibido|Daño recibido|Bajas|Daño infligido|Poder|Capacidad de la escuadra|Capacidad de carga|Velocidad de marcha|Tiempo de marcha|Velocidad de recolección|Recolección de comida|Recolección de madera|Recolección de acero|Recolección de petróleo|Tiempo de recolección|Recursos reunidos|Producción por hora|Coste en recursos|Velocidad de construcción|Velocidad de investigación|Velocidad de entrenamiento|Velocidad de curación|Tiempo de construcción|Tiempo de investigación|Tiempo de entrenamiento|Tiempo de curación|Capacidad del hospital|Tropas entrenadas|Tropas curadas|EXP obtenida",
 "vi": "Tấn công của đội|Phòng thủ của đội|Máu của đội|Thưởng sát thương|Giảm sát thương nhận vào|Sát thương nhận vào|Tổn thất|Sát thương gây ra|Sức mạnh|Sức chứa đội|Tải trọng|Tốc độ hành quân|Thời gian hành quân|Tốc độ thu thập|Tốc độ thu lương thực|Tốc độ thu gỗ|Tốc độ thu thép|Tốc độ thu dầu|Thời gian thu thập|Tài nguyên đã thu|Sản lượng mỗi giờ|Chi phí tài nguyên|Tốc độ xây dựng|Tốc độ nghiên cứu|Tốc độ huấn luyện|Tốc độ chữa trị|Thời gian xây dựng|Thời gian nghiên cứu|Thời gian huấn luyện|Thời gian chữa trị|Sức chứa bệnh viện|Quân đã huấn luyện|Quân đã chữa trị|EXP nhận được",
 "hr": "Napad odreda|Obrana odreda|Zdravlje odreda|Dodatna šteta|Smanjenje primljene štete|Primljena šteta|Gubici|Nanesena šteta|Moć|Kapacitet odreda|Nosivost|Brzina marša|Trajanje marša|Brzina skupljanja|Brzina skupljanja hrane|Brzina skupljanja drva|Brzina skupljanja čelika|Brzina skupljanja nafte|Trajanje skupljanja|Prikupljeni resursi|Proizvodnja po satu|Trošak resursa|Brzina gradnje|Brzina istraživanja|Brzina obuke|Brzina liječenja|Vrijeme gradnje|Vrijeme istraživanja|Vrijeme obuke|Vrijeme liječenja|Kapacitet bolnice|Obučeni vojnici|Izliječeni vojnici|Stečeni XP",
 "it": "Attacco squadra|Difesa squadra|Salute squadra|Bonus danni|Riduzione danni subiti|Danni subiti|Perdite|Danni inflitti|Potenza|Capacità squadra|Capacità di carico|Velocità di marcia|Tempo di marcia|Velocità di raccolta|Velocità raccolta cibo|Velocità raccolta legno|Velocità raccolta acciaio|Velocità raccolta petrolio|Tempo di raccolta|Risorse raccolte|Produzione oraria|Costo in risorse|Velocità di costruzione|Velocità di ricerca|Velocità di addestramento|Velocità di cura|Tempo di costruzione|Tempo di ricerca|Tempo di addestramento|Tempo di cura|Capacità ospedale|Soldati addestrati|Soldati curati|PE ottenuti",
 "pt": "Ataque do esquadrão|Defesa do esquadrão|Vida do esquadrão|Bônus de dano|Redução de dano recebido|Dano recebido|Perdas|Dano causado|Poder|Capacidade do esquadrão|Capacidade de carga|Velocidade de marcha|Tempo de marcha|Velocidade de coleta|Velocidade de coleta de comida|Velocidade de coleta de madeira|Velocidade de coleta de aço|Velocidade de coleta de petróleo|Tempo de coleta|Recursos coletados|Produção por hora|Custo em recursos|Velocidade de construção|Velocidade de pesquisa|Velocidade de treinamento|Velocidade de cura|Tempo de construção|Tempo de pesquisa|Tempo de treinamento|Tempo de cura|Capacidade do hospital|Soldados treinados|Soldados curados|EXP obtida",
 "de": "Truppangriff|Truppverteidigung|Truppgesundheit|Schadensbonus|Schadensminderung|Erlittener Schaden|Verluste|Verursachter Schaden|Stärke|Truppkapazität|Traglast|Marschtempo|Marschzeit|Sammeltempo|Sammeltempo für Nahrung|Sammeltempo für Holz|Sammeltempo für Stahl|Sammeltempo für Öl|Sammelzeit|Gesammelte Ressourcen|Produktion pro Stunde|Ressourcenkosten|Bautempo|Forschungstempo|Ausbildungstempo|Heiltempo|Bauzeit|Forschungsdauer|Ausbildungszeit|Heilungszeit|Krankenhauskapazität|Ausgebildete Soldaten|Geheilte Soldaten|Erhaltene EP",
 "nl": "Aanval van het team|Verdediging van het team|Gezondheid van het team|Schadebonus|Schadevermindering|Ontvangen schade|Verliezen|Toegebrachte schade|Kracht|Teamcapaciteit|Draagvermogen|Marssnelheid|Marstijd|Verzamelsnelheid|Voedsel verzamelen|Hout verzamelen|Staal verzamelen|Olie verzamelen|Verzameltijd|Verzamelde grondstoffen|Productie per uur|Grondstofkosten|Bouwsnelheid|Onderzoekssnelheid|Trainingssnelheid|Genezingssnelheid|Bouwtijd|Onderzoekstijd|Trainingstijd|Genezingstijd|Ziekenhuiscapaciteit|Getrainde soldaten|Genezen soldaten|Verdiende XP",
 "fr": "Attaque de l’escouade|Défense de l’escouade|Santé de l’escouade|Bonus de dégâts|Réduction des dégâts subis|Dégâts subis|Pertes|Dégâts infligés|Puissance|Capacité de l’escouade|Capacité de charge|Vitesse de marche|Temps de marche|Vitesse de collecte|Vitesse de collecte de nourriture|Vitesse de collecte de bois|Vitesse de collecte d’acier|Vitesse de collecte de pétrole|Temps de collecte|Ressources collectées|Production par heure|Coût en ressources|Vitesse de construction|Vitesse de recherche|Vitesse d’entraînement|Vitesse de soin|Temps de construction|Temps de recherche|Temps d’entraînement|Temps de soin|Capacité de l’hôpital|Soldats entraînés|Soldats soignés|EXP gagnée",
 "ja": "部隊攻撃力|部隊防御力|部隊HP|ダメージボーナス|被ダメージ軽減|被ダメージ|損失|与ダメージ|戦力|部隊定員|積載量|行軍速度|行軍時間|採集速度|食料採集速度|木材採集速度|鋼材採集速度|石油採集速度|採集時間|採集した資源|毎時生産量|資源コスト|建設速度|研究速度|訓練速度|治療速度|建設時間|研究時間|訓練時間|治療時間|病院の収容人数|訓練した兵士|治療した兵士|獲得経験値",
 "ko": "부대 공격력|부대 방어력|부대 체력|피해 보너스|받는 피해 감소|받은 피해|손실|가한 피해|전투력|부대 수용량|적재량|행군 속도|행군 시간|채집 속도|식량 채집 속도|목재 채집 속도|강철 채집 속도|석유 채집 속도|채집 시간|채집한 자원|시간당 생산량|자원 비용|건설 속도|연구 속도|훈련 속도|치료 속도|건설 시간|연구 시간|훈련 시간|치료 시간|병원 수용량|훈련한 병사|치료한 병사|획득 경험치",
 "th": "พลังโจมตีของหน่วย|พลังป้องกันของหน่วย|พลังชีวิตของหน่วย|โบนัสความเสียหาย|ลดความเสียหายที่ได้รับ|ความเสียหายที่ได้รับ|ความสูญเสีย|ความเสียหายที่ทำได้|พลัง|ความจุหน่วย|น้ำหนักบรรทุก|ความเร็วเดินทัพ|เวลาเดินทัพ|ความเร็วเก็บทรัพยากร|ความเร็วเก็บอาหาร|ความเร็วเก็บไม้|ความเร็วเก็บเหล็ก|ความเร็วเก็บน้ำมัน|เวลาเก็บทรัพยากร|ทรัพยากรที่เก็บได้|ผลผลิตต่อชั่วโมง|ต้นทุนทรัพยากร|ความเร็วก่อสร้าง|ความเร็ววิจัย|ความเร็วฝึก|ความเร็วรักษา|เวลาก่อสร้าง|เวลาวิจัย|เวลาฝึก|เวลารักษา|ความจุโรงพยาบาล|ทหารที่ฝึกแล้ว|ทหารที่รักษาแล้ว|ค่าประสบการณ์ที่ได้รับ",
 "tr": "Birlik saldırısı|Birlik savunması|Birlik sağlığı|Hasar bonusu|Alınan hasar azaltma|Alınan hasar|Kayıplar|Verilen hasar|Güç|Birlik kapasitesi|Taşıma kapasitesi|Yürüyüş hızı|Yürüyüş süresi|Toplama hızı|Yiyecek toplama hızı|Odun toplama hızı|Çelik toplama hızı|Petrol toplama hızı|Toplama süresi|Toplanan kaynaklar|Saatlik üretim|Kaynak maliyeti|İnşaat hızı|Araştırma hızı|Eğitim hızı|Tedavi hızı|İnşaat süresi|Araştırma süresi|Eğitim süresi|Tedavi süresi|Hastane kapasitesi|Eğitilen askerler|Tedavi edilen askerler|Kazanılan TP",
 "pl": "Atak oddziału|Obrona oddziału|Zdrowie oddziału|Premia do obrażeń|Redukcja otrzymanych obrażeń|Otrzymane obrażenia|Straty|Zadane obrażenia|Siła|Pojemność oddziału|Ładowność|Szybkość marszu|Czas marszu|Szybkość zbierania|Szybkość zbierania żywności|Szybkość zbierania drewna|Szybkość zbierania stali|Szybkość zbierania ropy|Czas zbierania|Zebrane zasoby|Produkcja na godzinę|Koszt zasobów|Szybkość budowy|Szybkość badań|Szybkość szkolenia|Szybkość leczenia|Czas budowy|Czas badań|Czas szkolenia|Czas leczenia|Pojemność szpitala|Wyszkoleni żołnierze|Wyleczeni żołnierze|Zdobyte PD",
 "ms": "Serangan skuad|Pertahanan skuad|Kesihatan skuad|Bonus kerosakan|Pengurangan kerosakan diterima|Kerosakan diterima|Kerugian|Kerosakan dikenakan|Kuasa|Kapasiti skuad|Muatan|Kelajuan perarakan|Masa perarakan|Kelajuan pengumpulan|Kelajuan mengumpul makanan|Kelajuan mengumpul kayu|Kelajuan mengumpul keluli|Kelajuan mengumpul minyak|Masa pengumpulan|Sumber dikumpul|Pengeluaran sejam|Kos sumber|Kelajuan pembinaan|Kelajuan penyelidikan|Kelajuan latihan|Kelajuan rawatan|Masa pembinaan|Masa penyelidikan|Masa latihan|Masa rawatan|Kapasiti hospital|Askar dilatih|Askar dirawat|XP diperoleh",
 "id": "Serangan regu|Pertahanan regu|Kesehatan regu|Bonus kerusakan|Pengurangan kerusakan yang diterima|Kerusakan diterima|Kehilangan|Kerusakan yang diberikan|Kekuatan|Kapasitas regu|Daya angkut|Kecepatan berbaris|Waktu berbaris|Kecepatan mengumpulkan|Kecepatan mengumpulkan makanan|Kecepatan mengumpulkan kayu|Kecepatan mengumpulkan baja|Kecepatan mengumpulkan minyak|Waktu pengumpulan|Sumber daya terkumpul|Produksi per jam|Biaya sumber daya|Kecepatan pembangunan|Kecepatan riset|Kecepatan pelatihan|Kecepatan penyembuhan|Waktu pembangunan|Waktu riset|Waktu pelatihan|Waktu penyembuhan|Kapasitas rumah sakit|Prajurit dilatih|Prajurit disembuhkan|EXP diperoleh"
};
export function calculatorLabels(id){
 const [number,percent,time,custom,craft,forge,transport,threshold,skills,total,within,stock,items,route,...groups]=(controls[id]||controls.ru).split('|');
 const local=(metricLabels[id]||metricLabels.ru).split('|');
 const metrics=new Map(metricLabels.ru.split('|').map((key,i)=>[key,local[i]]));
 return {number,percent,time,custom,craft,forge,transport,threshold,skills,total,within,stock,items,route,groups,metrics};
}

const equipment={
 "ru": "Снаряжение|Оружие|Головной убор|Броня|Рюкзак|Брюки|Обувь|Устройство|Выберите ячейку для просмотра предметов и затрат на звёзды. Это только справочник.|Предметы героев",
 "en": "Equipment|Weapon|Headgear|Armor|Backpack|Pants|Footwear|Device|Choose a slot to see items and star costs. Nothing is equipped here.|Hero items",
 "es": "Equipo|Arma|Casco|Armadura|Mochila|Pantalones|Calzado|Dispositivo|Elige una ranura para ver los objetos y el coste de las estrellas. Aquí no se equipa nada.|Objetos de héroe",
 "vi": "Trang bị|Vũ khí|Mũ|Giáp|Ba lô|Quần|Giày|Thiết bị|Chọn ô để xem vật phẩm và chi phí nâng sao. Đây chỉ là danh mục.|Vật phẩm anh hùng",
 "ar": "المعدات|السلاح|غطاء الرأس|الدرع|حقيبة الظهر|السروال|الحذاء|الجهاز|اختر خانة لعرض العناصر وتكلفة ترقية النجوم. لا يتم تجهيز أي عنصر هنا.|عناصر الأبطال",
 "zh": "裝備|武器|頭飾|護甲|背包|褲子|鞋子|裝置|選擇欄位查看物品和升星費用。此處僅供查詢，不會穿戴裝備。|英雄物品",
 "zh-hans": "装备|武器|头饰|护甲|背包|裤子|鞋子|装置|选择栏位查看物品和升星费用。此处仅供查询，不会穿戴装备。|英雄物品",
 "hr": "Oprema|Oružje|Pokrivalo za glavu|Oklop|Ruksak|Hlače|Obuća|Uređaj|Odaberi utor za prikaz predmeta i troška zvjezdica. Ovdje se ništa ne oprema.|Predmeti heroja",
 "it": "Equipaggiamento|Arma|Copricapo|Armatura|Zaino|Pantaloni|Calzature|Dispositivo|Scegli uno slot per vedere gli oggetti e i costi delle stelle. Qui non si equipaggia nulla.|Oggetti degli eroi",
 "pt": "Equipamento|Arma|Capacete|Armadura|Mochila|Calças|Calçados|Dispositivo|Escolha um espaço para ver os itens e o custo das estrelas. Nada é equipado aqui.|Itens de herói",
 "de": "Ausrüstung|Waffe|Kopfbedeckung|Rüstung|Rucksack|Hose|Schuhe|Gerät|Wähle einen Platz für Gegenstände und Sternkosten. Hier wird nichts angelegt.|Heldengegenstände",
 "nl": "Uitrusting|Wapen|Hoofddeksel|Pantser|Rugzak|Broek|Schoenen|Apparaat|Kies een vak om voorwerpen en de kosten per ster te bekijken. Je rust hier niets uit.|Heldenvoorwerpen",
 "fr": "Équipement|Arme|Couvre-chef|Armure|Sac à dos|Pantalon|Chaussures|Appareil|Choisissez un emplacement pour voir les objets et le coût des étoiles. Rien n’est équipé ici.|Objets de héros",
 "ja": "装備|武器|頭装備|防具|リュック|ズボン|靴|装置|部位を選んでアイテムと星の強化費用を確認できます。ここでは装備されません。|ヒーローのアイテム",
 "ko": "장비|무기|머리 장비|방어구|배낭|바지|신발|장치|칸을 선택하면 아이템과 별 등급 상승 비용을 확인할 수 있습니다. 여기서는 장착되지 않습니다.|영웅 아이템",
 "th": "อุปกรณ์|อาวุธ|หมวก|เกราะ|กระเป๋าเป้|กางเกง|รองเท้า|อุปกรณ์เสริม|เลือกช่องเพื่อดูไอเทมและค่าใช้จ่ายในการเพิ่มดาว หน้านี้ใช้ดูข้อมูลเท่านั้น|ไอเทมฮีโร่",
 "tr": "Ekipman|Silah|Başlık|Zırh|Sırt çantası|Pantolon|Ayakkabı|Cihaz|Eşyaları ve yıldız maliyetini görmek için bir yuva seç. Burada eşya kuşanılmaz.|Kahraman eşyaları",
 "pl": "Ekwipunek|Broń|Nakrycie głowy|Pancerz|Plecak|Spodnie|Obuwie|Urządzenie|Wybierz miejsce, by zobaczyć przedmioty i koszty gwiazdek. Tutaj niczego nie zakładasz.|Przedmioty bohaterów",
 "ms": "Kelengkapan|Senjata|Penutup kepala|Perisai badan|Beg galas|Seluar|Kasut|Peranti|Pilih slot untuk melihat item dan kos bintang. Tiada item dipakai di sini.|Item wira",
 "id": "Perlengkapan|Senjata|Penutup kepala|Baju zirah|Ransel|Celana|Sepatu|Perangkat|Pilih slot untuk melihat item dan biaya peningkatan bintang. Item tidak dipasang di sini.|Item pahlawan"
};
const equipmentGrades={
 "ru": [
  "Ячейка",
  "Обычное",
  "Необычное",
  "Элитное",
  "Легендарное"
 ],
 "en": [
  "Slot",
  "Common",
  "Uncommon",
  "Elite",
  "Legendary"
 ],
 "es": [
  "Ranura",
  "Común",
  "Poco común",
  "Élite",
  "Legendario"
 ],
 "vi": [
  "Ô trang bị",
  "Thường",
  "Không thường",
  "Tinh anh",
  "Huyền thoại"
 ],
 "ar": [
  "الخانة",
  "عادي",
  "غير شائع",
  "نخبوي",
  "أسطوري"
 ],
 "zh": [
  "欄位",
  "普通",
  "罕見",
  "菁英",
  "傳說"
 ],
 "zh-hans": [
  "栏位",
  "普通",
  "罕见",
  "精英",
  "传说"
 ],
 "hr": [
  "Utor",
  "Obično",
  "Neuobičajeno",
  "Elitno",
  "Legendarno"
 ],
 "it": [
  "Slot",
  "Comune",
  "Non comune",
  "Élite",
  "Leggendario"
 ],
 "pt": [
  "Espaço",
  "Comum",
  "Incomum",
  "Elite",
  "Lendário"
 ],
 "de": [
  "Platz",
  "Gewöhnlich",
  "Ungewöhnlich",
  "Elite",
  "Legendär"
 ],
 "nl": [
  "Vak",
  "Gewoon",
  "Ongewoon",
  "Elite",
  "Legendarisch"
 ],
 "fr": [
  "Emplacement",
  "Commun",
  "Peu commun",
  "Élite",
  "Légendaire"
 ],
 "ja": [
  "部位",
  "ノーマル",
  "アンコモン",
  "エリート",
  "レジェンド"
 ],
 "ko": [
  "슬롯",
  "일반",
  "고급",
  "정예",
  "전설"
 ],
 "th": [
  "ช่อง",
  "ทั่วไป",
  "ไม่ธรรมดา",
  "ชั้นยอด",
  "ตำนาน"
 ],
 "tr": [
  "Yuva",
  "Sıradan",
  "Sıra dışı",
  "Elit",
  "Efsanevi"
 ],
 "pl": [
  "Miejsce",
  "Zwykłe",
  "Niezwykłe",
  "Elitarne",
  "Legendarne"
 ],
 "ms": [
  "Slot",
  "Biasa",
  "Luar biasa",
  "Elit",
  "Legenda"
 ],
 "id": [
  "Slot",
  "Umum",
  "Tidak umum",
  "Elite",
  "Legendaris"
 ]
};
export function gearWords(id){
 const [title,...items]=equipment[id].split('|');
 const heading=items.pop(),note=items.pop();
 const [slot,...grades]=equipmentGrades[id];
 return {title,items,note,heading,slot,grades};
}
