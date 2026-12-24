class DailyEnergyResult {
  const DailyEnergyResult({required this.dayPowerName,required this.dayPower,required this.dateSum,required this.product,required this.number,required this.elementName,required this.symbol,required this.strength,required this.caution,required this.story,required this.crystalNumber,required this.crystalName,required this.crystalMeaning,required this.crystalSupport});
  final String dayPowerName,elementName,symbol,strength,caution,story,crystalName,crystalMeaning,crystalSupport;
  final int dayPower,dateSum,product,number,crystalNumber;
}
class DailyEnergyCalculator {
  static int reduce1(int value) {
    var n=value.abs(); if(n==0)return 9;
    while(n>=10){var sum=0;for(final d in n.toString().split('')){sum+=int.parse(d);}n=sum;}
    return n==0?9:n;
  }
  static DailyEnergyResult calculate(DateTime date) {
    final weekday=date.weekday%7;
    const powers={0:6,1:15,2:8,4:19,5:21,6:10};
    const names={0:'อาทิตย์',1:'จันทร์',2:'อังคาร',3:'พุธ',4:'พฤหัสบดี',5:'ศุกร์',6:'เสาร์'};
    final power=weekday==3?(date.hour<18?17:12):(powers[weekday]??0);
    final dayName=weekday==3?(date.hour<18?'พุธกลางวัน':'พุธกลางคืน'):(names[weekday]??'');
    final sum=date.day+date.month+date.year;
    final product=power*sum, number=reduce1(product), crystalNumber=reduce1(sum*6);
    const elements={
      1:['ไฟ','🔥','ว่องไว ตื่นตัว มีพลังขับเคลื่อน ชัดเจน กล้าลุย','ใจร้อน ไม่อดทน หุนหันพลันแล่นง่าย','ความชัดเจน ข่าวสารด่วน และสัญญาณเตือนสำคัญ'],
      6:['ไฟ','🔥','ว่องไว ตื่นตัว มีพลังขับเคลื่อน ชัดเจน กล้าลุย','ใจร้อน ไม่อดทน หุนหันพลันแล่นง่าย','ความชัดเจน ข่าวสารด่วน และสัญญาณเตือนสำคัญ'],
      2:['ไม้','🌿','เติบโต พุ่งทะยาน แตกแขนงไอเดีย มุ่งมั่นทำจริง','ดื้อรั้น ไม่ค่อยยอมยืดหยุ่นตามสถานการณ์','การเจริญเติบโต ความก้าวหน้า และการขยายตัว'],
      7:['ไม้','🌿','เติบโต พุ่งทะยาน แตกแขนงไอเดีย มุ่งมั่นทำจริง','ดื้อรั้น ไม่ค่อยยอมยืดหยุ่นตามสถานการณ์','การเจริญเติบโต ความก้าวหน้า และการขยายตัว'],
      3:['น้ำ','💧','ยืดหยุ่น ปรับตัวเก่ง มีความคิดสร้างสรรค์ลื่นไหล','ลังเล เปลี่ยนใจง่าย ขาดความแน่นอน','การไหลขยับขยาย การสื่อสาร และโอกาสใหม่ๆ ที่เข้ามา'],
      8:['น้ำ','💧','ยืดหยุ่น ปรับตัวเก่ง มีความคิดสร้างสรรค์ลื่นไหล','ลังเล เปลี่ยนใจง่าย ขาดความแน่นอน','การไหลขยับขยาย การสื่อสาร และโอกาสใหม่ๆ ที่เข้ามา'],
      4:['เหล็ก','⚙️','แกร่ง เข้มงวด หนักแน่น เด็ดขาด ป้องกันความเสี่ยงดี','แข็งกระด้าง จนอาจเกิดการแตกหักได้ง่าย','ความแข็งแกร่ง โครงสร้างที่มั่นคง และการปกป้องคุ้มภัย'],
      5:['ดิน','⛰️','มั่นคง หนักแน่น ซุ่มเก็บพลังงาน ไว้ใจได้สูง','เฉื่อยชา ปรับตัวช้าเกินไปในยามวิกฤต','การพักตัว การเก็บสะสมเสบียง และการรอดูจังหวะ'],
      9:['ทอง','🪙','เฉียบขาด สูงค่า มั่งคั่ง มีโครงสร้างและระบบระเบียบ','ตึงเครียด วิตกกังวลกับรายละเอียดมากเกินไป','คุณค่าแท้ ความมั่งคั่ง และโครงสร้างขั้นสูงที่สมบูรณ์']
    };
    const crystals={
      1:['Rose Quartz','เตือนให้ใจดีกับตัวเอง เปิดรับความรัก และให้ความสำคัญกับความรู้สึกของตัวเอง','ความรัก ความเมตตาต่อตัวเอง ความสัมพันธ์ และการเยียวยาใจ'],
      2:['Citrine','ชวนให้มองเห็นโอกาส เชื่อมั่นในความสามารถ และค่อย ๆ ลงมือทำสิ่งที่ตั้งใจ','ความมั่นใจ การมองโลกในแง่ดี ความสุข และแรงบันดาลใจ'],
      3:['Amethyst','ชวนให้หยุดพักจากความคิดที่วุ่นวาย แล้วกลับมามองสถานการณ์อย่างสงบ','ความสงบ สมาธิ การทบทวนตัวเอง และสัญชาตญาณ'],
      4:['Green Jade','เตือนให้รักษาสมดุล ใส่ใจความสัมพันธ์ และค่อย ๆ สร้างความมั่นคง','ความสมดุล ความกลมเกลียว ความเจริญงอกงาม และความมั่นคง'],
      5:['Black Tourmaline','เตือนให้ตั้งขอบเขตกับสิ่งที่ทำให้เหนื่อยใจ และกลับมาอยู่กับปัจจุบัน','การปกป้องเชิงสัญลักษณ์ การตั้งขอบเขต ความมั่นคง และการปล่อยความกังวล'],
      6:["Tiger's Eye",'ชวนให้กล้าตัดสินใจ เชื่อมั่นในตัวเอง และลงมือทำอย่างมีสติ','ความกล้า ความมั่นใจ สมาธิ และการตัดสินใจ'],
      7:['Smoky Quartz','ชวนให้ค่อย ๆ ปล่อยความกังวลและจัดการเรื่องตรงหน้าไปทีละขั้น','ความมั่นคง การคลายความเครียด การอยู่กับปัจจุบัน และการตั้งหลัก'],
      8:['Lapis Lazuli','เตือนให้ซื่อสัตย์กับความรู้สึก กล้าสื่อสาร และรับฟังเสียงข้างใน','สติปัญญา การสื่อสาร ความจริงใจ และการเข้าใจตัวเอง'],
      9:['Clear Quartz','ชวนให้กลับมามองเป้าหมายให้ชัด และจัดลำดับความคิดก่อนลงมือ','ความชัดเจน การตั้งเจตนา สมาธิ และการทบทวนเป้าหมาย']
    };
    final e=elements[number]??elements[5]!,c=crystals[crystalNumber]??crystals[5]!;
    return DailyEnergyResult(dayPowerName:dayName,dayPower:power,dateSum:sum,product:product,number:number,elementName:e[0],symbol:e[1],strength:e[2],caution:e[3],story:e[4],crystalNumber:crystalNumber,crystalName:c[0],crystalMeaning:c[1],crystalSupport:c[2]);
  }
}