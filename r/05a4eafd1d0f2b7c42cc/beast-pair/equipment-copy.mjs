// Interface strings only. Beast, chip and ability names come from the Hub.
const keys = ['heading','primary','selected','chip','stars','bonuses','compareSupport','unknown','vacant','apply','incomplete','edit','step'];
const values = {
  ru:['Подбор зверей','Основной','Выбранный чип','Чип','Звёзды','Бонусы от чипов','Сравнить поддержку','Не указан','Пустое гнездо','Готово','Неуказанные чипы не учтены.','Настроить','Ступень'],
  en:['Beast selector','Main','Selected chip','Chip','Stars','Chip bonuses','Compare support','Unspecified','Empty slot','Done','Unspecified chips are excluded.','Edit','Step'],
  es:['Selección de bestias','Principal','Chip elegido','Chip','Estrellas','Bonos de chips','Comparar apoyos','Sin indicar','Ranura vacía','Listo','Se excluyen los chips sin indicar.','Editar','Paso'],
  vi:['Chọn thú','Chính','Chip đã chọn','Chip','Sao','Thưởng từ chip','So sánh hỗ trợ','Chưa xác định','Ô trống','Xong','Không tính chip chưa xác định.','Chỉnh sửa','Bậc'],
  ar:['اختيار الوحوش','الأساسي','الشريحة المختارة','شريحة','النجوم','مكافآت الشرائح','مقارنة الدعم','غير محددة','خانة فارغة','تم','لا تُحتسب الشرائح غير المحددة.','تعديل','المرحلة'],
  zh:['野獸搭配','主力','已選晶片','晶片','星級','晶片加成','比較支援','未指定','空插槽','完成','未指定的晶片不計入加成。','編輯','階段'],
  hr:['Odabir zvijeri','Glavna','Odabrani čip','Čip','Zvjezdice','Bonusi čipova','Usporedi podršku','Nije navedeno','Prazan utor','Gotovo','Nenavedeni čipovi nisu uračunati.','Uredi','Korak'],
  it:['Scelta bestie','Principale','Chip scelto','Chip','Stelle','Bonus dei chip','Confronta supporti','Non indicato','Slot vuoto','Fatto','I chip non indicati sono esclusi.','Modifica','Fase'],
  pt:['Seleção de feras','Principal','Chip selecionado','Chip','Estrelas','Bônus de chips','Comparar suporte','Não informado','Espaço vazio','Pronto','Chips não informados não são contabilizados.','Editar','Etapa'],
  de:['Bestienauswahl','Haupttier','Gewählter Chip','Chip','Sterne','Chipboni','Unterstützung vergleichen','Nicht angegeben','Leerer Platz','Fertig','Nicht angegebene Chips werden nicht berücksichtigt.','Bearbeiten','Schritt'],
  nl:['Beesten kiezen','Hoofdbeest','Gekozen chip','Chip','Sterren','Chipbonussen','Steun vergelijken','Niet opgegeven','Leeg vak','Klaar','Niet opgegeven chips tellen niet mee.','Bewerken','Stap'],
  fr:['Choix des bêtes','Principale','Puce choisie','Puce','Étoiles','Bonus des puces','Comparer les soutiens','Non précisée','Case vide','Terminé','Les puces non précisées sont exclues.','Modifier','Étape'],
  'zh-hans':['野兽搭配','主力','已选芯片','芯片','星级','芯片加成','比较支援','未指定','空插槽','完成','未指定的芯片不计入加成。','编辑','阶段'],
  ja:['ビースト選択','メイン','選択中のチップ','チップ','星の数','チップボーナス','サポートを比較','未指定','空きスロット','完了','未指定のチップは計算に含まれません。','編集','段階'],
  ko:['야수 선택','메인','선택한 칩','칩','별 개수','칩 보너스','지원 비교','미지정','빈 슬롯','완료','지정하지 않은 칩은 계산에 포함되지 않습니다.','편집','단계'],
  th:['เลือกสัตว์','ตัวหลัก','ชิปที่เลือก','ชิป','ดาว','โบนัสจากชิป','เปรียบเทียบตัวสนับสนุน','ไม่ระบุ','ช่องว่าง','เสร็จสิ้น','ไม่รวมชิปที่ไม่ได้ระบุในการคำนวณ','แก้ไข','ขั้น'],
  tr:['Canavar seçimi','Ana','Seçilen çip','Çip','Yıldız','Çip bonusları','Destekleri karşılaştır','Belirtilmedi','Boş yuva','Tamam','Belirtilmeyen çipler hesaba katılmaz.','Düzenle','Adım'],
  pl:['Wybór bestii','Główna','Wybrany chip','Chip','Gwiazdki','Premie z chipów','Porównaj wsparcie','Nie podano','Puste gniazdo','Gotowe','Niepodane chipy nie są uwzględniane.','Edytuj','Etap'],
  ms:['Pilih haiwan','Utama','Cip dipilih','Cip','Bintang','Bonus cip','Bandingkan sokongan','Tidak dinyatakan','Slot kosong','Selesai','Cip yang tidak dinyatakan tidak dikira.','Edit','Tahap'],
  id:['Pilih hewan','Utama','Chip terpilih','Chip','Bintang','Bonus chip','Bandingkan dukungan','Belum ditentukan','Slot kosong','Selesai','Chip yang belum ditentukan tidak dihitung.','Edit','Tahap']
};
export default Object.fromEntries(Object.entries(values).map(([id,row])=>
  [id,Object.fromEntries(keys.map((k,i)=>[k,row[i]]))]));
