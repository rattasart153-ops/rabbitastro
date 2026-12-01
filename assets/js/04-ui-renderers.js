
document.addEventListener("DOMContentLoaded", function () {
  var Engine = window.Horakratai;
  var resultsBox = document.getElementById("results");
  // ตัวแปรพฤติกรรมกระต่ายเป็นตัวแปรกลาง ใช้ร่วมกันได้กับคำทำนายของ Engine 1-4
  // คงสูตรเดิม: {1} ใช้ baseCode จาก calcPerson(feature:'base'), {2} ใช้ calcDailyElement ตามวันที่ไทย
  function applyRabbitBehaviorTokensToResults() {
    if (!resultsBox || !Engine || !Engine.RABBITS || typeof Engine.calcPerson !== 'function' || typeof Engine.calcDailyElement !== 'function') return;
    var birth = {};
    try {
      var shared = typeof readSharedInputs === 'function' ? readSharedInputs() : {};
      birth = Engine.calcPerson({
        feature: 'base',
        fName: shared.fName || '', fLast: shared.fLast || '',
        bDay: shared.bDay, bMonth: shared.bMonth, bYear: shared.bYear,
        bHour: shared.bHour, bMin: shared.bMin,
        noBirthTime: !!shared.noBirthTime
      }) || {};
    } catch (birthError) {
      console.warn('Birth rabbit token calculation unavailable.', birthError);
      return;
    }
    var birthNumber = parseInt(birth.baseCode, 10);
    if (!isFinite(birthNumber) || birthNumber < 1 || birthNumber > 9) birthNumber = 9;
    var now = new Date();
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(now).forEach(function(part) {
        if (part.type !== 'literal') parts[part.type] = part.value;
      });
    } catch (dateError) {}
    var dailyDate = parts.year && parts.month && parts.day
      ? new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day))
      : now;
    var daily = Engine.calcDailyElement(dailyDate) || {};
    var dailyNumber = parseInt(daily.finalNum, 10);
    if (!isFinite(dailyNumber) || dailyNumber < 1 || dailyNumber > 9) dailyNumber = 9;
    var birthRabbit = Engine.RABBITS[birthNumber] || {};
    var dailyRabbit = Engine.RABBITS[dailyNumber] || {};
    var birthText = [birthRabbit.name, birthRabbit.desc].filter(Boolean).join(' — ');
    var dailyText = [dailyRabbit.name, dailyRabbit.desc].filter(Boolean).join(' — ');
    if (!birthText && !dailyText) return;

    function replaceTextNodes(node) {
      Array.prototype.slice.call(node.childNodes || []).forEach(function(child) {
        if (child.nodeType === 3) {
          if (typeof child.__rabbitastroTokenTemplate !== 'string') {
            child.__rabbitastroTokenTemplate = child.nodeValue;
          }
          child.nodeValue = child.__rabbitastroTokenTemplate
            .replace(/\{1\}/g, birthText)
            .replace(/\{2\}/g, dailyText);
        } else if (child.nodeType === 1 && !/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(child.tagName)) {
          replaceTextNodes(child);
        }
      });
    }
    replaceTextNodes(resultsBox);

    // หากเปิดหน้าเว็บค้างข้ามวัน ให้รีเฟรชเฉพาะตัวแปร {2} ตามวันที่ประเทศไทยโดยอัตโนมัติ
    if (!window.__RABBITASTRO_TOKEN_REFRESH_TIMER) {
      window.__RABBITASTRO_TOKEN_REFRESH_TIMER = window.setInterval(function() {
        var check = {};
        try {
          new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
          }).formatToParts(new Date()).forEach(function(part) {
            if (part.type !== 'literal') check[part.type] = part.value;
          });
        } catch (dateError) {}
        var dateKey = check.year && check.month && check.day
          ? check.year + '-' + check.month + '-' + check.day : '';
        if (dateKey && window.__RABBITASTRO_TOKEN_DATE !== dateKey) {
          window.__RABBITASTRO_TOKEN_DATE = dateKey;
          applyRabbitBehaviorTokensToResults();
        }
      }, 60000);
    }
    var todayKey = parts.year && parts.month && parts.day
      ? parts.year + '-' + parts.month + '-' + parts.day : '';
    if (todayKey) window.__RABBITASTRO_TOKEN_DATE = todayKey;
  }

  function applyManagedRenderBlocks() {
    if (!resultsBox) return;
    var adapter=window.RABBITASTRO_PREDICTION_ADAPTER;
    if(adapter && typeof adapter.getActiveRenderBlocks==="function") {
    var blocks=adapter.getActiveRenderBlocks();
    var hidden=typeof adapter.getHiddenRenderBlocks==="function"?adapter.getHiddenRenderBlocks():[];
    var selectors=".pred-section-item,.answer-box,.pred-block,.mth,.role-box,.god-detail-box,.dd-box";
    function findTarget(content) {
      var needle=String(content||"").trim(); if(!needle)return null;
      var candidates=Array.prototype.slice.call(resultsBox.querySelectorAll(selectors)).filter(function(node){return node.textContent&&node.textContent.indexOf(needle)>=0;});
      candidates.sort(function(a,b){return a.textContent.length-b.textContent.length;});
      return candidates[0]||null;
    }
    hidden.forEach(function(block){
      var target=findTarget(block.content);
      if(target){target.style.display="none";target.setAttribute("data-render-hidden",block.sourcePath||"");}
    });
    blocks.forEach(function(block){
      var target=findTarget(block.content);
      if(!target&&(!block.sourcePath||block.sourcePath==="__recordContent")){
        target=document.createElement("section");
        target.className="pred-block managed-render-block";
        var heading=document.createElement("h4");heading.textContent=block.title||"คำทำนาย";
        var body=document.createElement("div");body.className="pred-section-item";body.style.whiteSpace="pre-wrap";body.textContent=block.content||"";
        target.append(heading,body);resultsBox.appendChild(target);
      }
      if(!target)return;
      if(block.styleCustomized===true){
        target.style.backgroundColor=block.background;
        target.style.color=block.textColor;
        target.style.borderColor=block.borderColor;
        target.style.borderStyle="solid";
        target.style.borderLeftWidth="4px";
        target.style.borderRadius="9px";
        target.style.padding="10px 12px";
        target.style.marginTop="8px";
      }
      target.style.whiteSpace="pre-wrap";
      var heading=target.querySelector("b,strong,h4");
      if(heading&&block.title)heading.textContent=block.title;
      target.setAttribute("data-render-block",block.id||block.sourcePath||"custom");
      target.__rabbitastroEmotionalWeather=block.emotionalWeather||null;
    });
    window.RABBITASTRO_ACTIVE_RENDER_BLOCKS=[];
    window.RABBITASTRO_HIDDEN_RENDER_BLOCKS=[];
    applyPredictionEmotionalWeather();
    }
    // ทำหลังจากแทรกคำทำนายจากคลังกลางแล้ว เพื่อให้ครอบคลุมข้อความทุก Engine
    applyRabbitBehaviorTokensToResults();
  }

  function applyPredictionEmotionalWeather() {
    if(!resultsBox)return;
    var mood=window.rabbitastroEmotionalWeather&&window.rabbitastroEmotionalWeather.id;
    Array.prototype.forEach.call(resultsBox.querySelectorAll("[data-render-block]"),function(target){
      var old=target.querySelector("[data-prediction-emotional-weather]");
      if(old)old.remove();
      var config=target.__rabbitastroEmotionalWeather;
      var message=config&&mood?config[mood]:"";
      if(!message)return;
      var note=document.createElement("div");
      note.setAttribute("data-prediction-emotional-weather",mood);
      note.className="prediction-emotional-weather-note";
      var heading=document.createElement("strong");
      heading.textContent="💗 มุมมองคำทำนายตามสภาวะใจ";
      var body=document.createElement("p");
      body.textContent=String(message);
      note.append(heading,body);
      target.appendChild(note);
    });
  }
  window.RABBITASTRO_APPLY_EMOTIONAL_WEATHER_TO_PREDICTIONS=applyPredictionEmotionalWeather;

  // ปรับภาษาคำทำนายของทุก Engine ให้เป็นภาษาคนที่อ่านง่าย อบอุ่น และเข้าใจได้ทันที
  // ทำกับ text node เท่านั้น จึงไม่กระทบโครงสร้าง HTML สูตรคำนวณ หรือรหัสคำทำนาย
  function simplifyPredictionText(text) {
    if (text == null) return '';
    return String(text)
      // ภาษาที่ใช้ร่วมกันทุก Engine ยกเว้น Engine 2: เน้นคำธรรมดา อ่านแล้วเข้าใจทันที
      .replace(/เจ้าชะตา/g, 'คุณ')
      .replace(/ดวงชะตา/g, 'ภาพรวมชีวิต')
      .replace(/ชะตากรรม/g, 'เส้นทางชีวิต')
      .replace(/พึงระวัง/g, 'ลองระวังเรื่องนี้เป็นพิเศษ')
      .replace(/พึงกระทำ/g, 'สิ่งที่ลองทำได้คือ')
      .replace(/มีเกณฑ์/g, 'มีแนวโน้ม')
      .replace(/สมประสงค์/g, 'ได้อย่างที่หวัง')
      .replace(/เกื้อหนุน/g, 'ช่วยสนับสนุน')
      .replace(/บั่นทอน/g, 'ทำให้เหนื่อยใจ')
      .replace(/บริวาร/g, 'คนรอบตัว')
      .replace(/มิตรสหาย/g, 'เพื่อนและคนรอบตัว')
      .replace(/ศัตรูคู่แข่ง/g, 'คู่แข่งหรือคนที่เห็นต่าง')
      .replace(/ลาภผลเงินทอง/g, 'รายรับและโอกาสทางการเงิน')
      .replace(/อสังหาริมทรัพย์/g, 'บ้านหรือที่ดิน')
      .replace(/โดยพลัน/g, 'อย่างรวดเร็ว')
      .replace(/อันควร/g, 'ที่เหมาะสม')
      .replace(/พึงตระหนักว่า/g, 'อยากให้จำไว้ว่านะ')
      .replace(/จงระวัง/g, 'ลองใส่ใจเรื่องนี้เป็นพิเศษ')
      .replace(/จง(?=\s|$)/g, 'ลอง')
      .replace(/ท่าน/g, 'คุณ')
      .replace(/พึง(?=\s|$)/g, 'ควร')
      .replace(/ประสบความสำเร็จ/g, 'ทำสิ่งที่ตั้งใจได้สำเร็จ')
      .replace(/พิจารณาโดยละเอียด/g, 'ลองดูให้ชัดเจน')
      .replace(/ตรวจสอบข้อเท็จจริง/g, 'เช็กข้อมูลจริง')
      .replace(/ดำเนินการ/g, 'ลงมือทำ')
      .replace(/ดำเนินชีวิต/g, 'ใช้ชีวิต')
      .replace(/อย่างหลีกเลี่ยงไม่ได้/g, 'ซึ่งอาจเกิดขึ้นได้')
      .replace(/ในระยะนี้/g, 'ในช่วงนี้')
      .replace(/ในอนาคตอันใกล้/g, 'ในช่วงต่อจากนี้')
      .replace(/โดยสรุป/g, 'สรุปง่าย ๆ คือ')
      .replace(/อย่างไรก็ตาม/g, 'แต่ถึงอย่างนั้น')
      .replace(/ในทางกลับกัน/g, 'ในอีกมุมหนึ่ง')
      .replace(/ควรพิจารณา/g, 'ลองคิดดู')
      .replace(/ควรใช้ความระมัดระวัง/g, 'ค่อย ๆ ทำอย่างรอบคอบนะ')
      .replace(/ไม่ควรละเลย/g, 'อย่ามองข้าม')
      .replace(/หากเกิดปัญหา/g, 'ถ้ามีเรื่องติดขัด')
      .replace(/หากมีข้อสงสัย/g, 'ถ้ายังไม่แน่ใจ')
      .replace(/เจ้าชะตา/g, 'คุณ')
      .replace(/ดวงชะตา/g, 'ภาพรวมชีวิต')
      .replace(/ชะตากรรม/g, 'เส้นทางชีวิต')
      .replace(/มีเกณฑ์/g, 'มีแนวโน้ม')
      .replace(/พึงระวัง/g, 'ควรระวัง')
      .replace(/พึงกระทำ/g, 'ควรทำ')
      .replace(/สมประสงค์/g, 'ได้ตามที่หวัง')
      .replace(/เกื้อหนุน/g, 'ช่วยส่งเสริม')
      .replace(/บั่นทอน/g, 'ทำให้เหนื่อยหรือเสียกำลังใจ')
      .replace(/อุปสรรคขัดขวาง/g, 'สิ่งที่ทำให้ติดขัด')
      .replace(/บริวาร/g, 'คนในทีม')
      .replace(/มิตรสหาย/g, 'เพื่อนและคนรอบตัว')
      .replace(/ศัตรูคู่แข่ง/g, 'คู่แข่งหรือคนที่เห็นต่าง')
      .replace(/ลาภผลเงินทอง/g, 'รายรับและโอกาสทางการเงิน')
      .replace(/ลาภลอย/g, 'เงินหรือโอกาสที่เข้ามาโดยไม่คาดคิด')
      .replace(/อสังหาริมทรัพย์/g, 'บ้านและที่ดิน')
      .replace(/ข้อพิพาท/g, 'ความขัดแย้ง')
      .replace(/การเจรจาต่อรอง/g, 'การพูดคุยตกลงกัน')
      .replace(/โดยพลัน/g, 'อย่างรวดเร็ว')
      .replace(/อันควร/g, 'ที่เหมาะสม')
      .replace(/นอบน้อม/g, 'สุภาพและให้เกียรติ')
      .replace(/คลี่คลายลง/g, 'เริ่มดีขึ้น')
      .replace(/ยืดเยื้อ/g, 'ลากยาว')
      .replace(/พิจารณาโดยละเอียด/g, 'ตรวจดูให้ชัดเจน')
      .replace(/ตรวจสอบให้ละเอียด/g, 'ตรวจดูให้ครบ')
      .replace(/ตรวจสอบข้อเท็จจริง/g, 'เช็กข้อมูลจริง')
      .replace(/วางแผนอย่างรอบคอบ/g, 'วางแผนให้รอบด้าน')
      .replace(/ผูกพันระยะยาว/g, 'ผูกพันกันในระยะยาว')
      .replace(/เก็บเกี่ยวผลลัพธ์/g, 'เห็นผลจากสิ่งที่ทำไว้')
      .replace(/จุดชี้ขาด/g, 'เรื่องสำคัญที่ควรตัดสินใจ')
      .replace(/กรอบเวลา/g, 'ช่วงเวลา')
      .replace(/สัญญาณบอกเหตุ/g, 'สิ่งที่ควรสังเกต')
      .replace(/แก่นของคำทำนาย/g, 'ใจความสำคัญ')
      .replace(/พลังงาน/g, 'แรงใจและกำลัง')
      .replace(/ศักยภาพที่ซ่อนอยู่/g, 'ความสามารถที่ยังไม่ได้ใช้เต็มที่')
      .replace(/ศักยภาพ/g, 'ความสามารถที่มี')
      .replace(/บูรณาการ/g, 'นำมาปรับใช้ร่วมกัน')
      .replace(/สถานการณ์/g, 'สถานการณ์')
      .replace(/ยกระดับ/g, 'พัฒนาให้ดีขึ้น')
      .replace(/ดำเนินการ/g, 'ลงมือทำ')
      .replace(/กะผล/g, 'ดูผลที่เกิดขึ้น')
      .replace(/กำหนดทิศทาง/g, 'เลือกทางที่จะไป')
      .replace(/ความสัมพันธ์เชิงลึก/g, 'ความสัมพันธ์ที่เข้าใจกันมากขึ้น')
      .replace(/อย่าตีความว่า/g, 'อย่าเพิ่งคิดว่า')
      .replace(/จงระวัง/g, 'ลองใส่ใจเป็นพิเศษกับ')
      .replace(/ต้องระวัง/g, 'ควรดูแลเรื่องนี้ให้ดี')
      .replace(/ปัญหาและอุปสรรค/g, 'เรื่องที่อาจทำให้เหนื่อยใจ')
      .replace(/ความล้มเหลว/g, 'สิ่งที่ยังไม่เป็นไปตามหวัง')
      .replace(/พ่ายแพ้/g, 'ยังไม่ได้ผลอย่างที่ตั้งใจ')
      .replace(/สูญเสีย/g, 'อาจต้องปล่อยบางอย่างไป')
      .replace(/เคราะห์กรรม/g, 'ช่วงเวลาที่ท้าทาย')
      .replace(/โชคร้าย/g, 'เรื่องที่ไม่เป็นไปตามแผน')
      .replace(/ห้ามเด็ดขาด/g, 'ควรหลีกเลี่ยงอย่างยิ่ง')
      .replace(/จำเป็นต้อง/g, 'อาจต้อง')
      .replace(/อย่างหลีกเลี่ยงไม่ได้/g, 'ซึ่งอาจเกิดขึ้นได้')
      .replace(/ผลสำเร็จจะเกิดขึ้น/g, 'คุณมีโอกาสเห็นความคืบหน้า')
      .replace(/ความสำเร็จ/g, 'ความก้าวหน้า')
      .replace(/จงเชื่อมั่นในตนเอง/g, 'ค่อย ๆ เชื่อมั่นในตัวเองนะ')
      .replace(/อย่าท้อถอย/g, 'อย่าเพิ่งหมดกำลังใจนะ')
      .replace(/อดทนอดกลั้น/g, 'ค่อย ๆ ตั้งหลักและให้เวลากับตัวเอง')
      .replace(/ใช้สติปัญญาไตร่ตรอง/g, 'ค่อย ๆ คิดและดูข้อมูลให้รอบด้าน')
      .replace(/ตัดสินใจโดยเด็ดขาด/g, 'ตัดสินใจเมื่อคุณพร้อมและเห็นข้อมูลชัดเจน')
      .replace(/จะมีเหตุ/g, 'อาจมีเรื่อง')
      .replace(/เป็นลางบอกเหตุ/g, 'เป็นสิ่งที่ชวนให้สังเกต')
      .replace(/อันตราย/g, 'ความเสี่ยง')
      .replace(/ความขัดแย้ง/g, 'ความเห็นที่ไม่ตรงกัน')
      .replace(/ควบคุมอารมณ์/g, 'ดูแลอารมณ์ของตัวเอง')
      .replace(/เผชิญปัญหา/g, 'ค่อย ๆ รับมือกับเรื่องที่เกิดขึ้น')
      .replace(/อย่าประมาท/g, 'ค่อย ๆ ทำอย่างรอบคอบนะ')
      .replace(/ในระยะนี้/g, 'ในช่วงนี้')
      .replace(/ในอนาคตอันใกล้/g, 'ในช่วงต่อจากนี้')
      .replace(/โดยสรุป/g, 'สรุปง่าย ๆ คือ')
      .replace(/จง/g, 'ลอง')
      .replace(/ท่าน/g, 'คุณ')
      .replace(/พึง/g, 'ควร')
      .replace(/อาจประสบกับ/g, 'อาจพบ')
      .replace(/ประสบความสำเร็จ/g, 'ทำสิ่งที่ตั้งใจได้สำเร็จ')
      .replace(/ควรใช้ความระมัดระวัง/g, 'ค่อย ๆ ทำอย่างรอบคอบนะ')
      .replace(/ควรให้ความสำคัญกับ/g, 'ลองใส่ใจ')
      .replace(/ควรหลีกเลี่ยงการ/g, 'พยายามเลี่ยงการ')
      .replace(/ส่งผลกระทบต่อ/g, 'มีผลกับ')
      .replace(/มีความเป็นไปได้ว่า/g, 'อาจเป็นไปได้ว่า')
      .replace(/ในช่วงเวลาดังกล่าว/g, 'ในช่วงนั้น')
      .replace(/ดังนั้น/g, 'เพราะฉะนั้น')
      .replace(/อย่างไรก็ตาม/g, 'แต่ถึงอย่างนั้น')
      .replace(/ในทางกลับกัน/g, 'ในอีกมุมหนึ่ง')
      .replace(/พึงตระหนักว่า/g, 'อยากให้จำไว้ว่านะ')
      .replace(/อย่าลืมว่า/g, 'อยากให้จำไว้นะว่า')
      .replace(/คุณควร/g, 'คุณอาจลอง')
      .replace(/จำไว้ว่าคุณ/g, 'อยากให้คุณจำไว้นะว่า')
      .replace(/ไม่ควรละเลย/g, 'อย่ามองข้าม')
      .replace(/หากเกิดปัญหา/g, 'ถ้ามีเรื่องติดขัด')
      .replace(/หากมีข้อสงสัย/g, 'ถ้ายังไม่แน่ใจ')
      .replace(/ให้ดำเนินการ/g, 'ลองลงมือทำ')
      .replace(/ควรพิจารณา/g, 'ลองคิดดู')
      .replace(/ควรตระหนัก/g, 'อยากให้ใส่ใจ')
      .replace(/อย่ากดดันตัวเอง/g, 'ไม่ต้องกดดันตัวเองมากนะ')
      .replace(/ให้กำลังใจตนเอง/g, 'ให้กำลังใจตัวเองด้วยนะ')
      .replace(/ค่อยเป็นค่อยไป/g, 'ค่อย ๆ ทำไปทีละขั้นนะ')
      // คำเฉพาะทางโหราศาสตร์และคำที่มักอ่านยาก: แปลเป็นภาษาทั่วไป
      .replace(/ลัคนาสายนี้/g, 'คนที่มีราศีขึ้นแบบนี้')
      .replace(/ลัคนานี้/g, 'ราศีที่ขึ้นตอนเกิดของคุณ')
      .replace(/ลัคนาราศี/g, 'ราศีที่ขึ้นตอนเกิด')
      .replace(/ลัคนา/g, 'ราศีที่ขึ้นตอนเกิด')
      .replace(/เรือนชะตา|ภพชะตา/g, 'ด้านต่าง ๆ ของชีวิต')
      .replace(/กดุมภะ/g, 'เรื่องการเงิน')
      .replace(/สหัชชะ/g, 'การสื่อสารและคนใกล้ตัว')
      .replace(/พันธุ/g, 'บ้านและครอบครัว')
      .replace(/ปุตตะ/g, 'ความคิดสร้างสรรค์และสิ่งที่รัก')
      .replace(/อริ/g, 'ปัญหาและคู่แข่ง')
      .replace(/ปัตนิ/g, 'ความรักและคู่ครอง')
      .replace(/มรณะ/g, 'การเปลี่ยนแปลงครั้งใหญ่')
      .replace(/ศุภะ/g, 'การเรียนรู้และโอกาสใหม่')
      .replace(/กัมมะ/g, 'การงาน')
      .replace(/ลาภะ/g, 'รายได้และผลประโยชน์')
      .replace(/วินาศ/g, 'เรื่องที่ต้องระวังหรือปล่อยวาง')
      .replace(/ตนุ/g, 'ตัวตน')
      .replace(/ธาตุเจ้าเรือน/g, 'ธาตุพื้นฐานประจำตัว')
      .replace(/ดาวเสวยอายุ/g, 'ดาวที่ส่งผลกับช่วงวัยนี้')
      .replace(/ดาวจร/g, 'ตำแหน่งดาวในช่วงนี้')
      .replace(/ดาวเดิม/g, 'ตำแหน่งดาวตอนเกิด')
      .replace(/ตรีโกณ/g, 'มุมที่ส่งเสริมกัน')
      .replace(/เล็งกัน/g, 'อยู่ตรงข้ามกัน')
      .replace(/กุมกัน/g, 'อยู่ร่วมตำแหน่งเดียวกัน')
      .replace(/มหาทักษา|ทักษา/g, 'หลักดูดาวตามวันเกิด')
      .replace(/นวางค์|ตรียางค์/g, 'ส่วนย่อยของดวงกำเนิด')
      .replace(/โยคเกณฑ์/g, 'ความเกี่ยวข้องระหว่างตำแหน่งดาว')
      .replace(/ประเกษตร/g, 'ตำแหน่งที่ดาวต้องใช้ความพยายาม')
      .replace(/เกษตร/g, 'ตำแหน่งที่ดาวมีกำลังดี')
      .replace(/อุจจ์/g, 'ตำแหน่งที่ดาวส่งเสริม')
      .replace(/นิจ/g, 'ตำแหน่งที่ดาวมีกำลังน้อย')
      .replace(/พักร์/g, 'เคลื่อนถอยหลัง')
      .replace(/มุมสัมพันธ์/g, 'ความเกี่ยวข้องระหว่างตำแหน่งดาว')
      .replace(/อุปถัมภ์|อุปการะ/g, 'การช่วยเหลือ')
      .replace(/เกียรติยศชื่อเสียง/g, 'ชื่อเสียงและการยอมรับ')
      .replace(/มหาโชค/g, 'โอกาสดี')
      .replace(/วาสนา/g, 'โอกาสและพื้นฐานชีวิต')
      .replace(/สัมพันธภาพ/g, 'ความสัมพันธ์')
      .replace(/สัมพันธไมตรี/g, 'ความสัมพันธ์ที่ดี')
      .replace(/นัยสำคัญ/g, 'ความหมายสำคัญ')
      .replace(/ภาวะวิกฤต/g, 'ช่วงที่มีปัญหาหนัก')
      .replace(/ประเด็นละเอียดอ่อน/g, 'เรื่องที่ต้องค่อย ๆ พูดคุย')
      .replace(/ปัจจัยเกื้อหนุน/g, 'สิ่งที่ช่วยให้เรื่องต่าง ๆ ดีขึ้น')
      .replace(/ขัดเกลาตนเอง/g, 'ปรับตัวและพัฒนาตัวเอง')
      .replace(/บรรลุเป้าหมาย/g, 'ทำสิ่งที่ตั้งใจให้สำเร็จ')
      .replace(/เผชิญบททดสอบ/g, 'เจอเรื่องที่ต้องเรียนรู้')
      .replace(/เสริมสร้างความมั่นคง/g, 'ทำให้ชีวิตมั่นคงขึ้น')
      .replace(/จิตใต้สำนึก/g, 'ความรู้สึกลึก ๆ ที่อยู่ข้างใน')
      .replace(/จิตสำนึก/g, 'วิธีคิดและความรู้สึก')
      .replace(/อัตลักษณ์/g, 'ตัวตน')
      .replace(/แก่นแท้/g, 'ตัวตนที่ลึกที่สุด')
      .replace(/แรงขับเคลื่อน/g, 'สิ่งที่ผลักดันคุณ')
      .replace(/แรงขับ/g, 'สิ่งที่ผลักดันคุณ')
      .replace(/ความเปราะบาง/g, 'จุดที่ทำให้คุณรู้สึกอ่อนไหว')
      .replace(/กลไกป้องกันตัว/g, 'วิธีที่ใจใช้ปกป้องตัวเอง')
      .replace(/การเยียวยา/g, 'การดูแลใจ')
      .replace(/ปฏิสัมพันธ์/g, 'การตอบโต้กัน')
      .replace(/พลวัต/g, 'การเปลี่ยนแปลง')
      .replace(/สภาวะ/g, 'สภาพ')
      .replace(/บริบท/g, 'สถานการณ์แวดล้อม')
      .replace(/บ่งชี้/g, 'บอกให้เห็น')
      .replace(/สอดคล้อง/g, 'เข้ากัน')
      .replace(/แปรผัน/g, 'เปลี่ยนไป')
      .replace(/บรรเทา/g, 'ช่วยให้เบาลง')
      .replace(/กระทบกระเทือน/g, 'ส่งผล')
      .replace(/เกื้อกูล/g, 'ช่วยเหลือ')
      .replace(/เจ้าตัว/g, 'คุณ')
      .replace(/เจรจาติดต่อประสานงาน/g, 'พูดคุยและประสานงาน')
      .replace(/การขยับขยาย/g, 'การขยายงานหรือโอกาส')
      .replace(/ผลลัพธ์/g, 'ผลที่เกิดขึ้น')
      .replace(/องค์ประกอบ/g, 'ส่วนต่าง ๆ')
      .replace(/ปัจจัย/g, 'สิ่งที่เกี่ยวข้อง')
      .replace(/สังเคราะห์/g, 'นำมารวมกัน')
      .replace(/ประเมิน/g, 'ลองดู')
      .replace(/วิเคราะห์เชิงลึก/g, 'ดูรายละเอียดให้ชัดขึ้น')
      .replace(/ข้อจำกัด/g, 'สิ่งที่ทำได้ไม่เต็มที่')
      .replace(/ข้อได้เปรียบ/g, 'จุดที่ได้เปรียบ')
      .replace(/ความไม่แน่นอน/g, 'เรื่องที่ยังไม่ชัดเจน')
      .replace(/ข้อผูกมัด/g, 'สิ่งที่ผูกพันอยู่')
      .replace(/ภาระผูกพัน/g, 'หน้าที่ที่ต้องรับผิดชอบ')
      .replace(/ดำรงอยู่/g, 'อยู่ต่อไป')
      .replace(/บ่มเพาะ/g, 'ค่อย ๆ สร้าง')
      .replace(/หล่อหลอม/g, 'สร้างให้เป็น')
      .replace(/เปราะบาง/g, 'อ่อนไหว')
      .replace(/ตระหนักรู้/g, 'เข้าใจและสังเกตเห็น')
      .replace(/พื้นดวงกำเนิด/g, 'ภาพรวมพื้นฐานชีวิตจากวันเกิด')
      .replace(/พื้นดวงนี้/g, 'พื้นฐานชีวิตของคุณ')
      .replace(/พื้นดวง/g, 'พื้นฐานชีวิตจากวันเกิด')
      .replace(/เงามืด/g, 'ด้านที่ซ่อนอยู่')
      .replace(/เงาภายใน/g, 'ด้านที่ซ่อนอยู่ในใจ')
      .replace(/จุดเปราะบาง/g, 'จุดที่ทำให้รู้สึกอ่อนไหว')
      .replace(/ปมภายใน/g, 'เรื่องค้างคาในใจ')
      .replace(/ความขัดแย้งภายใน/g, 'ความรู้สึกสองด้านที่ไม่ตรงกัน')
      .replace(/แรงกดดัน/g, 'ความกดดัน')
      .replace(/ความสัมพันธ์เชิงลึก/g, 'ความสัมพันธ์ที่เข้าใจกันมากขึ้น')
      .replace(/ภารกิจชีวิต/g, 'สิ่งสำคัญที่คุณอยากทำในชีวิต')
      .replace(/บททดสอบชีวิต/g, 'เรื่องยากที่ชีวิตชวนให้เรียนรู้')
      .replace(/พรสวรรค์ติดตัว/g, 'ความสามารถที่มีมาตั้งแต่เดิม')
      .replace(/ศักยภาพที่ซ่อนอยู่/g, 'ความสามารถที่ยังไม่ได้ใช้เต็มที่')
      // เปลี่ยนภาษาที่กดทับใจให้เป็นการชวนดูแลตัวเอง โดยไม่ลบสาระของคำเตือน
      .replace(/สิ่งที่ควรระวัง/g, 'เรื่องที่อยากชวนให้ดูแลตัวเอง')
      .replace(/ข้อควรระวัง/g, 'สิ่งที่ใจอยากให้ใส่ใจ')
      .replace(/สิ่งที่ต้องระวัง/g, 'เรื่องที่ควรดูแลอย่างอ่อนโยน')
      .replace(/จุดอ่อนของคุณ/g, 'ด้านที่ต้องการความเข้าใจ')
      .replace(/จุดอ่อน/g, 'ด้านที่ต้องการการดูแล')
      .replace(/ความล้มเหลว/g, 'ผลลัพธ์ที่ยังไม่เป็นอย่างหวัง')
      .replace(/ล้มเหลว/g, 'ยังไม่เป็นอย่างที่หวัง')
      .replace(/พ่ายแพ้/g, 'ยังไม่ได้ผลอย่างที่ตั้งใจ')
      .replace(/ผิดพลาดซ้ำ/g, 'กลับไปใช้วิธีเดิมอีกครั้ง')
      .replace(/คุณไม่มีทางเลือก/g, 'ตอนนี้คุณอาจยังมองไม่เห็นทางเลือก')
      .replace(/หมดหวัง/g, 'กำลังรู้สึกว่าทางออกยังไม่ชัด')
      .replace(/ต้องอดทน/g, 'คุณอาจค่อย ๆ ประคองตัวเอง')
      .replace(/ต้องเข้มแข็ง/g, 'คุณไม่จำเป็นต้องเข้มแข็งตลอดเวลา')
      .replace(/ห้าม/g, 'อยากชวนให้หลีกเลี่ยง')
      .replace(/จงระวัง/g, 'ลองดูแลเรื่องนี้เป็นพิเศษ')
      .replace(/ระวังให้มาก/g, 'ค่อย ๆ ใส่ใจและดูแลตัวเองให้ดี')
      .replace(/เป็นกรรมเก่า/g, 'อาจเป็นรูปแบบเดิมที่คุณกำลังเรียนรู้จะเปลี่ยน')
      .replace(/ถูกกำหนดไว้แล้ว/g, 'ยังมีพื้นที่ให้คุณเลือกและเปลี่ยนแปลงได้')
      .replace(/การบูรณาการ|บูรณาการ/g, 'การนำข้อมูลมาดูร่วมกัน')
      .replace(/การสังเคราะห์|สังเคราะห์/g, 'การนำเรื่องต่าง ๆ มารวมเป็นภาพเดียว')
      .replace(/พลวัต/g, 'รูปแบบการเปลี่ยนแปลง')
      .replace(/อัตลักษณ์/g, 'ตัวตน')
      .replace(/กลไกป้องกันตัว/g, 'วิธีที่ใจใช้ปกป้องตัวเอง')
      .replace(/กลไกภายใน/g, 'วิธีที่ใจทำงานอยู่ข้างใน')
      .replace(/แรงขับเคลื่อน|แรงขับ/g, 'สิ่งที่ผลักดันคุณ')
      .replace(/ศักยภาพที่ซ่อนอยู่/g, 'ความสามารถที่คุณยังไม่ค่อยได้ใช้')
      .replace(/ศักยภาพ/g, 'ความสามารถ')
      .replace(/จิตใต้สำนึก/g, 'ความรู้สึกลึก ๆ ในใจ')
      .replace(/จิตสำนึก/g, 'ความคิดและความรู้สึก')
      .replace(/สภาวะทางอารมณ์|สภาวะจิตใจ/g, 'ความรู้สึกในใจ')
      .replace(/สภาวะ/g, 'สภาพ')
      .replace(/ภาวะกดดัน/g, 'ช่วงที่รู้สึกกดดัน')
      .replace(/ภาวะเปราะบาง/g, 'ช่วงที่รู้สึกอ่อนไหว')
      .replace(/ความเปราะบาง/g, 'จุดที่ทำให้คุณรู้สึกอ่อนไหว')
      .replace(/ปฏิสัมพันธ์/g, 'การพูดคุยและการตอบสนองต่อกัน')
      .replace(/สัมพันธภาพ/g, 'ความสัมพันธ์')
      .replace(/พลวัตความสัมพันธ์/g, 'รูปแบบความสัมพันธ์ที่เปลี่ยนไป')
      .replace(/ความสัมพันธ์เชิงลึก/g, 'ความสัมพันธ์ที่เข้าใจกันมากขึ้น')
      .replace(/เงามืด|เงาภายใน|เงาของตัวเอง/g, 'ด้านที่ซ่อนอยู่ในใจ')
      .replace(/เงา/g, 'ด้านที่ซ่อนอยู่')
      .replace(/แก่นแท้|แก่นกลาง|แก่นของตัวตน/g, 'ตัวตนที่อยู่ลึก ๆ')
      .replace(/แก่นของเรื่อง/g, 'ใจความสำคัญของเรื่อง')
      .replace(/บทเรียนชีวิต/g, 'เรื่องสำคัญที่ชีวิตกำลังสอนให้คุณเข้าใจ')
      .replace(/บทเรียน/g, 'เรื่องที่คุณกำลังเรียนรู้')
      .replace(/จังหวะชีวิต/g, 'ช่วงเวลาของชีวิต')
      .replace(/เส้นทางการเติบโต/g, 'ทางที่คุณค่อย ๆ เปลี่ยนแปลง')
      .replace(/การเติบโตภายใน/g, 'การเปลี่ยนแปลงความคิดและความรู้สึก')
      .replace(/การตระหนักรู้/g, 'การเริ่มเข้าใจตัวเอง')
      .replace(/ตระหนักรู้/g, 'เริ่มเข้าใจ')
      .replace(/สะท้อนให้เห็นถึง/g, 'แสดงให้เห็นว่า')
      .replace(/บ่งบอกถึง/g, 'แสดงให้เห็นว่า')
      .replace(/มีนัยว่า/g, 'อาจหมายถึงว่า')
      .replace(/ในเชิงลึก/g, 'ให้เห็นชัดขึ้น')
      .replace(/เชิงจิตวิทยา/g, 'ในด้านความคิดและความรู้สึก')
      .replace(/เชิงสัญลักษณ์/g, 'ผ่านความหมายของสัญลักษณ์')
      .replace(/องค์ประกอบ/g, 'ส่วนต่าง ๆ')
      .replace(/มิติของชีวิต/g, 'ด้านต่าง ๆ ของชีวิต')
      .replace(/มิติภายใน/g, 'ความรู้สึกข้างใน')
      .replace(/ประเด็นสำคัญ/g, 'เรื่องสำคัญ')
      .replace(/ประเด็นที่ควรพิจารณา/g, 'เรื่องที่อยากชวนให้ลองคิดดู')
      .replace(/แนวโน้มดังกล่าว/g, 'แนวโน้มนี้')
      .replace(/สถานการณ์ดังกล่าว/g, 'เรื่องที่กำลังเกิดขึ้น')
      .replace(/ในบริบทนี้/g, 'เมื่อมองจากเรื่องนี้')
      .replace(/ด้วยเหตุนี้/g, 'เพราะแบบนี้')
      .replace(/อย่างมีนัยสำคัญ/g, 'อย่างเห็นได้ชัด')
      .replace(/ส่งเสริมศักยภาพ/g, 'ช่วยให้ใช้ความสามารถได้เต็มที่')
      .replace(/บ่มเพาะ/g, 'ค่อย ๆ สร้าง')
      .replace(/หล่อหลอม/g, 'ค่อย ๆ สร้างให้เป็น')
      .replace(/ขัดเกลาตนเอง/g, 'ปรับตัวและเรียนรู้จากสิ่งที่เจอ')
      .replace(/คลี่คลาย/g, 'ค่อย ๆ ดีขึ้นหรือหาทางออกได้')
      .replace(/ประคับประคอง/g, 'ดูแลให้ผ่านไป')
      .replace(/เยียวยาบาดแผลในใจ/g, 'ค่อย ๆ ดูแลความรู้สึกที่เคยเจ็บ')
      .replace(/การเยียวยา/g, 'การดูแลใจ')
      .replace(/ปลดล็อก/g, 'เริ่มก้าวข้าม')
      .replace(/ปลดปล่อย/g, 'ค่อย ๆ วางลง')
      .replace(/ยอมรับความเปราะบาง/g, 'ยอมรับว่าตัวเองก็มีวันที่อ่อนไหว')
      .replace(/ความขัดแย้งภายใน/g, 'ความรู้สึกสองด้านที่ยังไม่ลงตัว')
      .replace(/ความต้องการเบื้องลึก/g, 'สิ่งที่คุณต้องการจริง ๆ')
      .replace(/ความกลัวเบื้องลึก/g, 'ความกลัวที่อยู่ข้างใน')
      .replace(/รูปแบบพฤติกรรมที่เกิดซ้ำ/g, 'พฤติกรรมเดิมที่มักเกิดขึ้นซ้ำ ๆ')
      .replace(/รูปแบบการตอบสนอง/g, 'วิธีที่คุณมักตอบสนอง')
      .replace(/รูปแบบความผูกพัน/g, 'วิธีที่คุณสร้างความใกล้ชิดกับคนอื่น')
      .replace(/ความสัมพันธ์ระหว่างบุคคล/g, 'ความสัมพันธ์กับคนอื่น')
      .replace(/ความสมดุลภายใน/g, 'ความพอดีในใจ')
      .replace(/ความมั่นคงภายใน/g, 'ความรู้สึกมั่นคงในใจ')
      .replace(/แรงกดดันจากภายใน/g, 'ความกดดันที่คุณสร้างให้ตัวเอง')
      .replace(/แรงกดดันจากภายนอก/g, 'ความกดดันจากคนหรือสิ่งรอบตัว')
      .replace(/คุณลักษณะเฉพาะ/g, 'ลักษณะเด่น')
      .replace(/คุณลักษณะ/g, 'ลักษณะ')
      .replace(/ความสามารถในการปรับตัว/g, 'การปรับตัว')
      .replace(/ความสามารถในการตระหนักรู้/g, 'การสังเกตและเข้าใจตัวเอง')
      .replace(/ปัจจัยเกื้อหนุน/g, 'สิ่งที่ช่วยให้เรื่องต่าง ๆ ดีขึ้น')
      .replace(/ข้อจำกัดภายใน/g, 'สิ่งที่ทำให้คุณติดขัดจากความคิดหรือความกลัวของตัวเอง')
      .replace(/ข้อจำกัดภายนอก/g, 'สิ่งรอบตัวที่ทำให้คุณทำได้ไม่เต็มที่')
      .replace(/ศักยภาพสูงสุด/g, 'ความสามารถที่คุณใช้ได้เต็มที่');
  }

  function simplifyPredictionOutput(root) {
    if (!root || !document.createTreeWalker) return;
    var title = root.querySelector ? root.querySelector('.card-title') : null;
    var titleText = title ? (title.textContent || '') : '';
    // ใช้ภาษาที่อ่านง่ายและอ่อนโยนร่วมกันทุก Engine รวมถึงข้อความจากองค์เทพ
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (textNode) {
      var updated = simplifyPredictionText(textNode.nodeValue);
      if (updated !== textNode.nodeValue) textNode.nodeValue = updated;
    });
  }

  // ไม่เฝ้าดู DOM ตลอดเวลา เพราะผลคำทำนายมีข้อความจำนวนมาก
  // ปรับภาษาแบบครั้งเดียวตอนสร้างผลลัพธ์ใน improvePredictionReadability()


  var ogSelect = document.getElementById("oreguramQuestion");
  var ogCategory = document.getElementById("oreguramCategory");
  var ogTopic = document.getElementById("oreguramTopic");
  var ogCategorySlider = document.getElementById("oreguramCategorySlider");
  var ogQuestionSlider = document.getElementById("oreguramQuestionSlider");
  if (ogSelect && ogCategory && ogTopic && ogCategorySlider && ogQuestionSlider &&
      Engine && Array.isArray(Engine.OREGURAM_QUESTIONS)) {
    // แถบเลื่อนหมวดและคำถามแยกกัน โดยคำถามจะเปลี่ยนตามหมวดที่เลือก
    var oreguramQuestionBank = window.RABBITASTRO_ADMIN_MODE && Array.isArray(Engine.OREGURAM_ADMIN_QUESTIONS)
      ? Engine.OREGURAM_ADMIN_QUESTIONS : Engine.OREGURAM_QUESTIONS;
    var OREGURAM_UI_GROUPS = [
      { key: "work", label: "💼 การงาน" },
      { key: "money", label: "💰 การเงิน" },
      { key: "love", label: "❤️ ความรัก" },
      { key: "health", label: "🌿 สุขภาพ" },
      { key: "interest", label: "✨ เรื่องที่สนใจและการพัฒนาตัวเอง" },
      { key: "other", label: "🧭 เรื่องอื่น ๆ" }
    ];
    function clearOreguramPreviousResult() {
      if (resultsBox) { resultsBox.style.display = "none"; resultsBox.innerHTML = ""; }
    }
    function addOreguramOption(select, value, label) {
      var option = document.createElement("option");
      option.value = String(value); option.textContent = label; select.appendChild(option);
    }
    function setOreguramSliderActive(container, selectedValue) {
      container.querySelectorAll(".oreguram-slide-option").forEach(function (button) {
        var active = button.getAttribute("data-value") === String(selectedValue);
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    function resetOreguramQuestionSlider(message) {
      ogQuestionSlider.innerHTML = "";
      var placeholder = document.createElement("span");
      placeholder.className = "oreguram-slider-placeholder";
      placeholder.textContent = message || "กรุณาเลือกหมวดคำถามก่อน";
      ogQuestionSlider.appendChild(placeholder);
      ogSelect.innerHTML = ""; addOreguramOption(ogSelect, "", "เลือกคำถาม");
      ogSelect.disabled = true; ogSelect.removeAttribute("data-current-question");
      ogTopic.innerHTML = ""; addOreguramOption(ogTopic, "", "เลือกหัวข้อ"); ogTopic.disabled = true;
    }
    function chooseOreguramQuestion(question) {
      ogSelect.value = String(question.id);
      ogTopic.innerHTML = "";
      addOreguramOption(ogTopic, String(question.topic || "เรื่องทั่วไป"), String(question.topic || "เรื่องทั่วไป"));
      ogTopic.disabled = false;
      ogSelect.setAttribute("data-current-question", String(question.id));
      setOreguramSliderActive(ogQuestionSlider, question.id);
      clearOreguramPreviousResult();
    }
    function populateOreguramQuestions(categoryKey) {
      var questions = oreguramQuestionBank.filter(function (item) { return item.cat === categoryKey; });
      resetOreguramQuestionSlider(questions.length ? "เลือกคำถามจากแถบนี้" : "ยังไม่มีคำถามในหมวดนี้");
      if (!questions.length) return;
      ogQuestionSlider.innerHTML = "";
      questions.forEach(function (question) {
        addOreguramOption(ogSelect, question.id, question.text);
        var button = document.createElement("button");
        button.type = "button"; button.className = "oreguram-slide-option";
        button.setAttribute("data-value", String(question.id)); button.setAttribute("aria-pressed", "false");
        button.textContent = question.text;
        button.addEventListener("click", function () { chooseOreguramQuestion(question); });
        ogQuestionSlider.appendChild(button);
      });
      ogSelect.disabled = false;
    }
    OREGURAM_UI_GROUPS.forEach(function (group) {
      var count = oreguramQuestionBank.filter(function (item) { return item.cat === group.key; }).length;
      if (!count) return;
      addOreguramOption(ogCategory, group.key, group.label);
      var button = document.createElement("button");
      button.type = "button"; button.className = "oreguram-slide-option";
      button.setAttribute("data-value", group.key); button.setAttribute("aria-pressed", "false");
      button.textContent = group.label;
      button.addEventListener("click", function () {
        ogCategory.value = group.key; setOreguramSliderActive(ogCategorySlider, group.key);
        populateOreguramQuestions(group.key); clearOreguramPreviousResult();
      });
      ogCategorySlider.appendChild(button);
    });
    resetOreguramQuestionSlider();
  }

  function renderDailyElement() {
    var box = document.getElementById("dailyElementBox");
    if (!box) return;
    try {
      var dailyRes = Engine.calcDailyElement(new Date());
      var elem = dailyRes.element || Engine.getElement(5);
      var rabbit = dailyRes.rabbit || {name:"-"};
      document.getElementById("dailyDateText").innerText = dailyRes.dateText || "-";
      document.getElementById("dailyElementVal").innerText = "ธาตุ" + (elem.name || "ดิน") + " (" + (elem.symbol || "⛰️") + ")";
      document.getElementById("dailyElementIcon").innerText = elem.symbol || "⛰️";
      document.getElementById("dailyElementDesc").innerText = "🐇 " + rabbit.name + "   " + (elem.story || "") + " · จุดเด่น: " + (elem.good || "");
      document.getElementById("dailyElementWarn").innerText = "⚠️ ดูแลเรื่องนี้อย่างอ่อนโยน: " + (elem.bad || "");
      document.getElementById("dailyElementSuggest").innerText = elem.good || "";
      box.classList.remove("card-elem-น้ำ", "card-elem-ไฟ", "card-elem-ไม้", "card-elem-เหล็ก", "card-elem-ดิน", "card-elem-ทอง");
      box.classList.add("card-elem-" + (elem.name || "ดิน"));
      box.style.display = "";
    } catch (e) {
      console.error("renderDailyElement:", e);
      document.getElementById("dailyElementVal").innerText = "ไม่สามารถคำนวณธาตุประจำวันได้";
      document.getElementById("dailyElementDesc").innerText = "กรุณาลองโหลดหน้าใหม่อีกครั้ง";
    }
  }
  renderDailyElement();

  var tabs = {
    tabPerson: document.getElementById("enginePerson"),
    tabGod: document.getElementById("engineGod"),
    tabOreguram: document.getElementById("engineOreguram"),
    tabTarotRune: document.getElementById("engineTarotRune")
  };
  var tabBtns = {
    tabPerson: document.getElementById("tabPerson"),
    tabGod: document.getElementById("tabGod"),
    tabOreguram: document.getElementById("tabOreguram"),
    tabTarotRune: document.getElementById("tabTarotRune")
  };

  // ---------- ฟอร์มข้อมูลร่วม: กรอกครั้งเดียว ใช้ได้ทุกแท็บ ----------
  function readSharedInputs() {
    function val(id){ var el=document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
    var noTimeEl=document.getElementById("noBirthTime");
    return {
      fName: val("fName"), fLast: val("fLast"), bDay: val("bDay"), bMonth: val("bMonth"),
      bYear: val("bYear"), bHour: val("bHour"), bMin: val("bMin"),
      noBirthTime: !!(noTimeEl && noTimeEl.checked),
      habitNumber: val("rhdHabitNumber") || "1"
    };
  }

  function isSharedComplete(d) {
    return !!(d.fName && d.fLast && d.bDay && d.bMonth && d.bYear);
  }

  // แสดงผลของแท็บที่กำลังเปิดอยู่ โดยดึงข้อมูลจากฟอร์มร่วม (ไม่ต้องกรอกซ้ำ)
  function activeTabId() {
    if (tabs.tabGod && tabs.tabGod.style.display === "block") return "tabGod";
    if (tabs.tabOreguram && tabs.tabOreguram.style.display === "block") return "tabOreguram";
    if (tabs.tabTarotRune && tabs.tabTarotRune.style.display === "block") return "tabTarotRune";
    return "tabPerson";
  }


  function showResultFor(activeId, fromButton) {
    var data = readSharedInputs();
    if (!isSharedComplete(data)) {
      if (fromButton) alert("กรุณากรอกชื่อ-นามสกุล และวัน เดือน ปีเกิด ให้ครบก่อนคำนวณค่ะ");
      return false;
    }
    if (activeId === "tabPerson") return renderPersonResult(data, fromButton);
    if (activeId === "tabGod") return renderGodResult(data, fromButton);
    if (activeId === "tabTarotRune") return renderTarotRuneStandaloneResult(data, fromButton);
    return renderOreguramResult(data, fromButton);
  }

  function switchTab(activeId) {
    var sharedForm = document.getElementById("sharedForm");
    var dailyElement = document.getElementById("dailyElementBox");
    var references = document.querySelector(".refs");
    Object.keys(tabs).forEach(function (key) {
      if (key === activeId) {
        tabs[key].style.display = "block";
        tabBtns[key].classList.add("active");
      } else {
        tabs[key].style.display = "none";
        tabBtns[key].classList.remove("active");
      }
    });
    // เมื่อเปลี่ยน Engine ให้ย้อนกลับไปด้านบนทุกครั้ง
    // ฟอร์มข้อมูลร่วมจะไม่ถูกล้างหรือเปลี่ยนแปลง ยังคงข้อมูลเดิมตามที่ผู้ใช้กรอกไว้
    if (resultsBox) {
      resultsBox.style.display = "none";
      resultsBox.innerHTML = "";
    }
  }

  if (tabBtns.tabPerson) tabBtns.tabPerson.addEventListener("click", function () { switchTab("tabPerson"); });
  if (tabBtns.tabGod) tabBtns.tabGod.addEventListener("click", function () { switchTab("tabGod"); });
  if (tabBtns.tabOreguram) tabBtns.tabOreguram.addEventListener("click", function () { switchTab("tabOreguram"); });
  if (tabBtns.tabTarotRune) tabBtns.tabTarotRune.addEventListener("click", function () { switchTab("tabTarotRune"); });

  // แต่ละแถบเลือกได้ทีละส่วน และแสดงผลเฉพาะส่วนนั้นเพียงอย่างเดียว
  var currentBaseView = "natal";
  var currentTopicView = "short";
  function bindViewGroup(sel, assign) {
    document.querySelectorAll(sel + " .chip-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var noTimeInput = document.getElementById('noBirthTime');
        if (sel === '#baseViewGroup' && btn.getAttribute('data-view') === 'asc' && noTimeInput && noTimeInput.checked) return;
        document.querySelectorAll(sel + " .chip-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        assign(btn.getAttribute("data-view"));
        if (resultsBox) { resultsBox.style.display = "none"; resultsBox.innerHTML = ""; }
          });
    });
  }
  bindViewGroup("#baseViewGroup", function (v) { currentBaseView = v; });
  bindViewGroup("#topicViewGroup", function (v) { currentTopicView = v; });

  // เมื่อเลือกไม่ทราบเวลาเกิด ให้ปิดช่องเวลาเกิดทันที และไม่ให้เลือกคำนวณลัคนา
  function updateBirthTimeAvailability() {
    var noTime = document.getElementById('noBirthTime');
    var hourInput = document.getElementById('bHour');
    var minInput = document.getElementById('bMin');
    var ascButton = document.querySelector('#baseViewGroup [data-view="asc"]');
    var disabled = !!(noTime && noTime.checked);
    [hourInput, minInput].forEach(function (el) {
      if (!el) return;
      el.disabled = disabled;
      el.setAttribute('aria-disabled', disabled ? 'true' : 'false');
      if (disabled) el.value = '';
    });
    if (ascButton) {
      ascButton.style.opacity = disabled ? '0.45' : '';
      ascButton.style.cursor = disabled ? 'not-allowed' : '';
      ascButton.setAttribute('aria-disabled', disabled ? 'true' : 'false');
      if (disabled && currentBaseView === 'asc') {
        currentBaseView = 'natal';
        document.querySelectorAll('#baseViewGroup .chip-btn').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-view') === 'natal');
        });
      }
    }
    if (disabled && resultsBox && resultsBox.style.display === 'block') {
      showResultFor(activeTabId(), false);
    }
  }
  var noBirthTimeCheckbox = document.getElementById('noBirthTime');
  if (noBirthTimeCheckbox) {
    noBirthTimeCheckbox.addEventListener('change', updateBirthTimeAvailability);
    updateBirthTimeAvailability();
  }

  // โหมดการทำนาย: แถบฟีเจอร์ของ "พื้นดวง" กับ "เรื่องที่ต้องการ" แยกกันคนละชุด
  var currentMode = "base";
  function applyMode(mode) {
    currentMode = mode;
    var baseBar = document.getElementById("baseBar");
    var topicBar = document.getElementById("topicBar");
    if (baseBar) baseBar.style.display = (mode === "base") ? "block" : "none";
    if (topicBar) topicBar.style.display = (mode === "topic") ? "block" : "none";
    // ถ้ามีผลคำทำนายค้างอยู่แล้ว ให้คำนวณใหม่ทันทีตามโหมดที่เลือก
    if (resultsBox && resultsBox.style.display === "block") {
      showResultFor(activeTabId(), false);
    }
  }
  document.querySelectorAll("#modeGroup .chip-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#modeGroup .chip-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      applyMode(btn.getAttribute("data-mode"));
      if (resultsBox) { resultsBox.style.display = "none"; resultsBox.innerHTML = ""; }
      });
  });
  // ตั้งค่า UI เริ่มต้นโดยยังไม่คำนวณผลล่วงหน้า
  // ป้องกันการเรียก renderer ก่อนชุดคำทำนายเชิงลึกด้านล่างจะถูกประกาศครบ
  (function () {
    var baseBar = document.getElementById("baseBar");
    var topicBar = document.getElementById("topicBar");
    if (baseBar) baseBar.style.display = "block";
    if (topicBar) topicBar.style.display = "none";
  })();

  var currentCategory = "work";
  var currentSubKey = 1;

  // เลือกเรื่องย่อยเริ่มต้นของแต่ละหมวด: ใช้เรื่องยอดฮิตก่อน ถ้าไม่มีจึงใช้คีย์แรก
  function firstSubKey(cat) {
    var obj = Engine.SHORT_CATEGORIES[cat];
    if (!obj) return 1;
    var hot = Engine.HOT_TOPICS[cat];
    if (hot && obj.subs[hot.num]) return hot.num;
    var keys = Object.keys(obj.subs).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    return keys.length ? keys[0] : 1;
  }

  function renderSubTopics(cat) {
    var subWrap = document.getElementById("subTopicGroup");
    subWrap.innerHTML = "";
    var catObj = Engine.SHORT_CATEGORIES[cat];
    if (!catObj) return;

    Object.keys(catObj.subs).forEach(function (k) {
      var sub = catObj.subs[k];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn-sub" + (parseInt(k, 10) === currentSubKey ? " active" : "");
      if (sub.hot) {
        btn.innerText = sub.n;
      } else {
        btn.innerText = sub.n;
      }
      btn.addEventListener("click", function () {
        document.querySelectorAll(".chip-btn-sub").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        currentSubKey = parseInt(k, 10);
        if (resultsBox) {
          resultsBox.style.display = "none";
          resultsBox.innerHTML = "";
        }
        // เปลี่ยนหัวข้อย่อยโดยคงตำแหน่งหน้าจอเดิมไว้
        });
      subWrap.appendChild(btn);
    });
  }
  currentSubKey = firstSubKey(currentCategory);
  renderSubTopics(currentCategory);

  document.querySelectorAll("#catGroup .chip-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#catGroup .chip-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      currentCategory = btn.getAttribute("data-cat");
      currentSubKey = firstSubKey(currentCategory);
      renderSubTopics(currentCategory);
      if (resultsBox) {
        resultsBox.style.display = "none";
        resultsBox.innerHTML = "";
      }
      // เปลี่ยนหมวดเรื่องที่ต้องการดูโดยไม่เลื่อนหน้าจอกลับด้านบน
    });
  });


  // Escape ข้อความทุกชนิดก่อนนำไปประกอบ HTML; ไม่ใช้แทน HTML sanitizer สำหรับ markup ทั้งก้อน
  // Sanitizer สำหรับ markup ที่ประกอบจาก datasets/ผลคำนวณ: allowlist tags, attributes และ CSS properties เท่านั้น
  function sanitizeHTML(markup) {
    var source = String(markup == null ? '' : markup);
    if (typeof DOMParser === 'undefined') return escapeHTML(source);
    var parsed = new DOMParser().parseFromString(source, 'text/html');
    var allowedTags = 'A B BLOCKQUOTE BR CODE DIV EM H3 H4 H5 I LI OL P SECTION SMALL SPAN STRONG SUB SUP TABLE TBODY TD TH THEAD TR U UL'.split(' ');
    var blockedTags = ['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','FORM','INPUT','BUTTON','META','LINK','BASE'];
    var allowedStyles = 'background background-color border border-color border-left border-left-color border-left-style border-left-width border-radius border-style border-width color display flex flex-direction font-size font-style font-weight gap grid-template-columns justify-content align-items line-height margin margin-top margin-bottom margin-left margin-right max-width min-width overflow-wrap padding padding-left padding-right padding-top padding-bottom text-align vertical-align white-space'.split(' ');
    function clean(parent) {
      Array.prototype.slice.call(parent.childNodes).forEach(function(node) {
        if (node.nodeType === 8) { parent.removeChild(node); return; }
        if (node.nodeType !== 1) return;
        var tag = node.tagName;
        if (blockedTags.indexOf(tag) !== -1) { parent.removeChild(node); return; }
        if (allowedTags.indexOf(tag) === -1) {
          clean(node);
          while (node.firstChild) parent.insertBefore(node.firstChild, node);
          parent.removeChild(node);
          return;
        }
        Array.prototype.slice.call(node.attributes).forEach(function(attr) {
          var name = attr.name.toLowerCase(), value = attr.value;
          if (name === 'class') {
            var safeClass = value.replace(/[^a-zA-Z0-9ก-๙_ -]/g, '').trim();
            if (safeClass) node.setAttribute('class', safeClass); else node.removeAttribute('class');
          } else if (name === 'style') {
            var declarations = [];
            value.split(';').forEach(function(part) {
              var splitAt = part.indexOf(':');
              if (splitAt < 1) return;
              var prop = part.slice(0, splitAt).trim().toLowerCase();
              var val = part.slice(splitAt + 1).trim();
              if (allowedStyles.indexOf(prop) === -1 || !val || /url\s*\(|expression|javascript:|@import|behavior|binding|[<>\\]/i.test(val)) return;
              declarations.push(prop + ':' + val);
            });
            if (declarations.length) node.setAttribute('style', declarations.join(';')); else node.removeAttribute('style');
          } else if (name === 'href' && tag === 'A') {
            var trimmed = value.trim();
            if (!/^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(trimmed)) node.removeAttribute(name);
          } else if (name === 'target' && tag === 'A') {
            if (value !== '_blank' && value !== '_self') node.removeAttribute(name);
          } else if (name === 'rel' && tag === 'A') {
            node.setAttribute('rel', 'noopener noreferrer');
          } else if (['title','role','aria-label','colspan','rowspan','scope'].indexOf(name) !== -1) {
            if ((name === 'colspan' || name === 'rowspan') && !/^\d{1,2}$/.test(value)) node.removeAttribute(name);
          } else {
            node.removeAttribute(name);
          }
        });
        if (tag === 'A' && node.getAttribute('target') === '_blank') node.setAttribute('rel', 'noopener noreferrer');
        clean(node);
      });
    }
    clean(parsed.body);
    return parsed.body.innerHTML;
  }

  function setSafeHTML(target, markup) {
    if (target) target.innerHTML = sanitizeHTML(markup);
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ---------- ส่วนประกอบ HTML ที่ใช้ร่วมกันทุก engine ----------
  function tileHtml(k, v, desc, hl) {
    return '<div class="num-tile' + (hl ? ' hl' : '') + '">' +
      '<div class="k">' + sanitizeHTML(k) + '</div>' +
      '<div class="v">' + sanitizeHTML(v) + '</div>' +
      (desc ? '<div class="desc">' + sanitizeHTML(desc) + '</div>' : '') +
      '</div>';
  }

  function elementTag(element) {
    element = element || {};
    var name = String(element.name == null ? '' : element.name);
    var safeClass = name.replace(/[^a-zA-Z0-9ก-๙_-]/g, '');
    return '<span class="element-tag elem-' + safeClass + '">ธาตุ' + escapeHTML(name) + ' ' + escapeHTML(element.symbol) + '</span>';
  }

  function rabbitTileHtml(num, rabbit, element, label) {
    return tileHtml(label || '🐇 ลักษณะเด่นของกระต่าย', rabbit.name + ' ' + elementTag(element),
      '<b>' + rabbit.short + '</b>   ' + rabbit.desc, true);
  }

  function nameTileHtml(nameRes) {
    if (!nameRes) return '';
    return tileHtml('พลังของชื่อ-นามสกุล ' + elementTag(nameRes.element),
      nameRes.prediction.title, nameRes.prediction.desc, false);
  }

  // compact = true เมื่อมีบล็อกรายละเอียดของธาตุอยู่ที่อื่นแล้ว (กันข้อความซ้ำสองที่)
  function relationTileHtml(relation, compact) {
    if (!relation) return '';
    if (compact) {
      return tileHtml('↔️ ความสัมพันธ์ธาตุดวงชะตา', '<span style="font-size:13.5px;">' + relation.type + '</span>', '', false);
    }
    return tileHtml('↔️ ความสัมพันธ์ธาตุดวงชะตา', '<span style="font-size:13.5px;">' + relation.type + '</span>',
      '<b>ผลกระทบ:</b> ' + relation.effect + '<br/>' + relation.desc, false);
  }

  function listHtml(items) {
    if (!Array.isArray(items) || !items.length) return '';
    var h = '<ul>';
    items.forEach(function (it) { h += '<li>' + sanitizeHTML(it) + '</li>'; });
    return h + '</ul>';
  }

  function stepsHtml(steps, color) {
    if (!Array.isArray(steps) || !steps.length) return '';
    // Validate the optional accent before using it; an uninitialized safeColor
    // caused a ReferenceError whenever Engine 2 rendered a non-empty ritual list.
    var safeColor = String(color || '');
    if (!/^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([0-9.,% ]+\)|var\(--[a-zA-Z0-9_-]+\))$/i.test(safeColor)) safeColor = '';
    var h = '<ul class="step-list">';
    steps.forEach(function (s) {
      h += '<li>' + (safeColor ? '<b style="color:' + safeColor + ';">◆</b> ' : '◆ ') + sanitizeHTML(s) + '</li>';
    });
    return h + '</ul>';
  }

  function doDontHtml(doList, dontList) {
    if ((!doList || !doList.length) && (!dontList || !dontList.length)) return '';
    var h = '<div class="dd-grid">';
    if (doList && doList.length) h += '<div class="dd-box dd-do"><b>✅ สิ่งที่ควรทำ</b>' + listHtml(doList) + '</div>';
    if (dontList && dontList.length) h += '<div class="dd-box dd-dont"><b>⛔ สิ่งที่ควรเลี่ยง</b>' + listHtml(dontList) + '</div>';
    return h + '</div>';
  }

  function luckyChipsHtml(lucky) {
    if (!lucky) return '';
    var chips = [];
    if (lucky.color) chips.push('🎨 สีมงคล: ' + lucky.color);
    if (lucky.direction) chips.push('🧭 ทิศ: ' + lucky.direction);
    if (lucky.day) chips.push('📅 วัน: ' + lucky.day);
    if (!chips.length) return '';
    var h = '<div class="lucky-grid">';
    chips.forEach(function (c) { h += '<span class="lucky-chip">' + sanitizeHTML(c) + '</span>'; });
    return h + '</div>';
  }

  function chantBoxHtml(chant, title) {
    if (!chant) return '';
    return '<div class="chant-box"><b>🕉️ ' + (title || 'คาถา/คำบริกรรมเสริมดวง') + ':</b>' +
      '<span class="mantra">' + chant + '</span></div>';
  }

  function predDeepHtml(deep, accent) {
    if (!deep) return '';
    var ac = accent || 'var(--primary-orange)';
    var h = '<div class="pred-block" style="background:#ffffff; border-color:#e2e8f0;">';
    h += '<h4 style="color:' + ac + ';">🧭 มองเรื่องนี้ให้ชัดขึ้น · ' + (deep.keyword || '') + '</h4>';
    if (deep.opportunity) h += '<div class="pred-section-item"><b>🌟 โอกาสที่คุณอาจใช้ให้เป็นประโยชน์:</b><br/>' + deep.opportunity + '</div>';
    if (deep.risk) h += '<div class="pred-section-item"><b>⚠️ เรื่องที่อยากชวนให้ใส่ใจ:</b><br/>' + deep.risk + '</div>';
    if (deep.plan) h += '<div class="pred-section-item"><b>🗺️ ลองเริ่มจาก 3 ขั้นตอนนี้:</b>' + stepsHtml(deep.plan, ac) + '</div>';
    h += doDontHtml(deep.doList, deep.dontList);
    return h + '</div>';
  }

  function godRitualHtml(g) {
    if (!g) return '';
    var h = '<div class="pred-block" style="background:#fff7ed; border-color:#fed7aa;">';
    h += '<h4 style="color:#9a3412;">🛕 วิธีบูชาและข้อควรรู้</h4>';
    if (g.why) h += '<div class="pred-section-item"><b>❓ เหตุใดจึงเป็นองค์นี้:</b><br/>' + g.why + '</div>';
    if (g.bestTime) h += '<div class="pred-section-item"><b>🕐 เวลาที่เหมาะสม:</b><br/>' + g.bestTime + '</div>';
    if (g.chantCount) h += '<div class="pred-section-item"><b>🔁 จำนวนสวดและความต่อเนื่อง:</b><br/>' + g.chantCount + '</div>';
    if (g.chantMeaning) h += '<div class="pred-section-item"><b>📖 ความหมายของคาถา:</b><br/>' + g.chantMeaning + '</div>';
    if (g.ritual) h += '<div class="pred-section-item"><b>🧾 ลำดับขั้นตอนการไหว้:</b>' + stepsHtml(g.ritual, '#9a3412') + '</div>';
    if (g.after) h += '<div class="pred-section-item"><b>🙏 การแก้บน/สิ่งที่ต้องทำต่อ:</b><br/>' + g.after + '</div>';
    if (g.luckyColor) h += '<div class="pred-section-item"><b>🎨 สีมงคลขององค์นี้:</b><br/>' + g.luckyColor + '</div>';
    if (g.warning) h += '<div class="role-box"><b>🚫 ข้อห้ามสำคัญ:</b> ' + g.warning + '</div>';
    return h + '</div>';
  }

  function oreguDeepHtml(d, skipChant) {
    if (!d) return '';
    var h = '<div class="pred-block" style="background:#f0f9ff; border-color:#bae6fd;">';
    h += '<h4 style="color:#075985;">🔎 ค่อย ๆ ทำความเข้าใจคำถามนี้</h4>';
    if (d.focus) h += '<div class="pred-section-item"><b>🎯 เรื่องสำคัญที่ควรใส่ใจ:</b><br/>' + modernOreguText(d.focus) + '</div>';
    if (d.action) h += '<div class="pred-section-item"><b>🚀 ก้าวเล็ก ๆ ที่คุณเริ่มทำได้:</b><br/>' + modernOreguText(d.action) + '</div>';
    if (d.caution) h += '<div class="role-box"><b>⚠️ ดูแลเรื่องนี้อย่างอ่อนโยน:</b> ' + modernOreguText(d.caution) + '</div>';
    if (d.lucky) h += '<div class="lucky-grid"><span class="lucky-chip">🍀 ' + modernOreguText(d.lucky) + '</span></div>';
    if (!skipChant) h += chantBoxHtml(d.chant, 'คาถาประจำคำถามข้อนี้');
    return h + '</div>';
  }

  function archDeepHtml(a, bucket) {
    if (!a) return '';
    var h = '<div class="pred-block" style="background:#f3e8ff; border-color:#d8b4fe;">';
    h += '<h4 style="color:#581c87;">📖 ความหมายที่อ่านเข้าใจง่าย</h4>';
    if (a.deepen) h += '<div class="pred-section-item"><b>🧠 ใจความสำคัญ:</b><br/>' + modernOreguText(a.deepen) + '</div>';
    if (a.boost) h += '<div class="pred-section-item"><b>🚀 วิธีช่วยให้คืบหน้า:</b><br/>' + modernOreguText(a.boost) + '</div>';
    var extra = a[bucket === 'good' ? 'goodBoost' : (bucket === 'warn' ? 'warnFix' : 'midBoost')];
    if (extra) h += '<div class="role-box"><b class="thai-keep">🎯 คำแนะนำเฉพาะผลลัพธ์ระดับนี้:</b> ' + modernOreguText(extra) + '</div>';
    return h + '</div>';
  }

  // ---------- บล็อกสรุปอ่านง่าย + คำทำนายเฉพาะเรื่อง ----------
  function levelColor(level) {
    if (level >= 4) return '#2f855a';
    if (level === 3) return '#b7791f';
    return '#c53030';
  }

  function levelDotsHtml(level, color) {
    var h = '<div class="level-dots">';
    for (var i = 1; i <= 5; i++) {
      h += '<span class="dot"' + (i <= level ? ' style="background:' + color + ';"' : '') + '></span>';
    }
    return h + '</div>';
  }

  // สรุปสั้นอ่านเข้าใจได้ทันที (ใช้กับ engine ที่เลือกหมวดเรื่อง)
  function quickSummaryHtml(tp, catName, icon, reading) {
    if (!tp) return '';
    var lv = Engine.LEVEL_SCALE[tp.level] || Engine.LEVEL_SCALE[3];
    var color = levelColor(tp.level);
    var h = '<div class="pred-block" style="background:linear-gradient(135deg,#f7fafc 0%,#ffffff 100%); border-color:#e2e8f0; border-left:5px solid ' + color + ';">';
    h += '<h4 style="color:' + color + '; border-bottom:none; padding-bottom:0;">' + lv.emoji + ' สรุปคำตอบเรื่อง' + catName + ' · ระดับ: ' + lv.text + '</h4>';
    if (reading) {
      h += '<div class="topic-line">🎯 หัวข้อที่เลือก: <b>' + reading.catName + '</b>' +
        ' <span class="muted">(' + reading.rabbit.name + ')</span></div>';
    }
    h += levelDotsHtml(tp.level, color);
    h += '<div style="font-size:13.5px; font-weight:700; color:#1a202c; margin-top:8px; line-height:1.55;">' + tp.answer + '</div>';
    h += '<div style="font-size:12.5px; color:#4a5568; margin-top:6px; line-height:1.65;">' + tp.easy + '</div>';
    if (tp.todo) h += '<div class="dd-box dd-do" style="margin-top:10px;"><b>✅ เริ่มทำ 4 อย่างนี้ก่อน</b>' + listHtml(tp.todo) + '</div>';
    return h + '</div>';
  }

  // คำทำนายเฉพาะเรื่อง (ตัวอย่างเหตุการณ์ · สัญญาณ · ทำ/เลี่ยง · แนวโน้มรายเดือน)
  function topicDetailHtml(tp, catInfo, catName) {
    // ลดรายละเอียดซ้ำที่เป็นเพียงตัวอย่างและสัญญาณประกอบ โดยคงคำทำนายหลักไว้ในส่วนสรุป
    return '';
  }

  // แนวโน้มเฉพาะเรื่องแบบย่อรายเดือน (ใช้เฉพาะส่วน "รายเดือน" เท่านั้น)
  function topicMonthlyMiniHtml(tp) {
    if (!tp) return '';
    return '<span class="mini-h">📅 แนวโน้มเฉพาะเรื่องนี้รายเดือน</span>' +
      '<div class="mth3">' +
      '<div class="mth"><b>เดือนที่ 1</b>' + (tp.m1 || '-') + '</div>' +
      '<div class="mth"><b>เดือนที่ 2</b>' + (tp.m2 || '-') + '</div>' +
      '<div class="mth"><b>เดือนที่ 3</b>' + (tp.m3 || '-') + '</div>' +
      '</div>';
  }

  // แสดงคำตอบระดับอื่นเพื่อเทียบเคียง โดยไม่พิมพ์ซ้ำระดับที่ดวงนี้ได้ไปแล้ว
  function levelCompareHtml(res, key, label) {
    if (res.bucket === key) {
      return '<div class="pred-section-item"><b>' + label + ':</b><br/>' +
        '<span class="muted">ตรงกับระดับที่คำนวณได้สำหรับคำถามข้อนี้ (แสดงไว้ด้านบนแล้ว)</span></div>';
    }
    return '<div class="pred-section-item"><b>' + label + ':</b><br/>' + modernOreguText(res.qLevels[key]) + '</div>';
  }

  // สรุปอ่านง่ายสำหรับคำถามโอเรกุรัม (เฉพาะข้อที่ถาม)
  function oreguEasyHtml(res) {
    if (!res || !res.easy) return '';
    var h = '<div class="pred-block" style="background:#ffffff; border-color:#ddd6fe; border-left:5px solid #7c3aed;">';
    h += '<h4 style="color:#5b21b6; border-bottom:none; padding-bottom:0;">💬 พูดง่าย ๆ ว่า</h4>';
    h += '<div style="font-size:12.5px; color:#4a5568; margin-top:6px; line-height:1.65;">' + modernOreguText(res.easy.easy) + '</div>';
    if (res.easy.next3) h += '<div class="dd-box dd-do" style="margin-top:10px;"><b>✅ 3 อย่างที่ทำได้เลย</b>' + listHtml(res.easy.next3.map(function(x){ return modernOreguText(x); })) + '</div>';
    return h + '</div>';
  }

  // ---------- บล็อกหัวข้อที่เลือก (ไม่มีตาราง) ----------
  // คำนวณเลขของ "หัวข้อที่เลือก" ตามศาสตร์โหรกระต่าย (ใช้สูตรเดียวกับดวงบุคคลทั้งหมด)
  // ใช้ผลที่คำนวณมาแล้วจากส่วน "ระยะสั้น" โดยตรง   ไม่เรียก calcPerson ซ้ำ
  // เดิมฟังก์ชันนี้เรียก calcPerson โดยไม่ระบุ feature ทำให้ต้องรวมผลทุกฟีเจอร์โดยไม่จำเป็น
  function calcTopicReading(res) {
    if (!res) return null;
    var catKey = res.category, subKey = res.subTopicKey;
    var info = Engine.SHORT_CATEGORIES[catKey];
    if (!info) return null;
    var key = parseInt(subKey, 10);
    if (!info.subs[key]) key = parseInt(Object.keys(info.subs)[0], 10);
    var r = res;
    return {
      catKey: catKey, catName: r.categoryName, subKey: key,
      name: info.subs[key].n,
      isHot: !!(info.subs[key].hot),
      num: r.R4, rabbit: r.rabbit, element: r.element,
      frame: Engine.getSubFrame(catKey, key),
    };
  }

  // บล็อกหัวข้อที่เลือก   เลขทั้งหมดมาจากการคำนวณตามศาสตร์โหรกระต่าย และตรงกับหัวข้อที่เลือก
  function selectedTopicHtml(reading) {
    if (!reading) return '';
    var num = reading.num;
    var rabbit = reading.rabbit || Engine.RABBITS[num];
    var elem = reading.element || Engine.getElement(num);
    var h = '<div class="pred-block" style="background:#fff7ed; border-color:#fed7aa;">';
    h += '<h4 style="color:#9a3412;">' + ('📌 หัวข้อที่เลือก · ') +
      reading.catName + ' → ' + reading.name + '</h4>';
    var f = reading.frame;
    if (f) {
      h += '<div class="pred-section-item"><b>🎯 หัวข้อนี้ว่าด้วยเรื่อง:</b><br/>' + f.focus + '</div>';
      h += '<div class="pred-section-item"><b>❓ คำถามที่หัวข้อนี้ตอบ:</b><br/>' + f.question + '</div>';
      h += '<div class="pred-section-item"><b>🔔 สัญญาณที่ควรจับตาในหัวข้อนี้:</b><br/>' + f.look + '</div>';
    }
    if (reading.catKey === 'love' && reading.name === 'ลักษณะคนที่เข้ามา') {
      var ent = Engine.LOVE_ENTRANT[num];
      if (ent) {
        h += '<div class="pred-section-item"><b>👤 ลักษณะคนที่มีแนวโน้มเข้ามา:</b><br/>' +
          '<b>' + ent.type + '</b><br/>' + ent.detail +
          '<div class="dd-grid" style="margin-top:8px;">' +
          '<div class="dd-box dd-do"><b>✔ จุดเด่นของคนที่เข้ามา</b><ul><li>' + ent.good + '</li></ul></div>' +
          '<div class="dd-box dd-dont"><b>⚠ ข้อควรระวัง</b><ul><li>' + ent.watch + '</li></ul></div>' +
          '</div></div>';
      }
    }
    return h + '</div>';
  }

  function pad2(n) {
    n = parseInt(n, 10);
    if (isNaN(n) || n < 0) n = 0;
    return (n < 10 ? '0' : '') + n;
  }

  // ---------- ส่วนหัว/ท้ายที่แต่ละส่วนคำนวณและแสดงของตัวเอง ----------
  // บัตรข้อมูล 3 ใบ (รหัสของส่วนนั้น · เลขศาสตร์ชื่อ · ความสัมพันธ์ธาตุ)
  function sectionTilesHtml(res, num, rabbit, element, rel, tileLabel) {
    // ทั้ง Main และ Admin แสดงเฉพาะคำทำนายที่เรียบเรียงแล้ว ไม่แสดงเลขหรือข้อมูลดิบจากการคำนวณ
    return '';
  }

  // บล็อกข้อมูลดวงโดยรวม พร้อมที่มาของเลขของส่วนนั้น ๆ
  function sectionFactsHtml(res, traceHtml) {
    // ข้อมูลดิบและที่มาของค่าคำนวณใช้ภายในเท่านั้น ทั้ง Main และ Admin
    return '';
  }

  // ---------- ตัวประกอบผลลัพธ์ของแต่ละส่วน (บัตรข้อมูล + เนื้อหา + ข้อมูลดวงโดยรวม) ----------
  // ---------- ตัวประกอบผลลัพธ์แบบกระชับ ----------
  // ---------- คำทำนายเชิงลึกเพิ่มเติมของรหัสกระต่าย 1–9 ----------
  // ชั้นนี้เป็นคำทำนายเพิ่มเติมจากข้อมูลเดิม เพื่อให้แต่ละผลมีมุมมองเชิงพฤติกรรม
  // รูปแบบการตัดสินใจ จุดเปลี่ยน สัญญาณเตือน และแผนปฏิบัติที่ละเอียดขึ้น
  var RABBIT_EXTRA_DEEP = {
    1: { hidden:'ศักยภาพที่ยังใช้ไม่เต็มที่คือการเปลี่ยนความคิดใหม่ให้กลายเป็นระบบที่ทำซ้ำได้ ไม่ใช่เพียงการเป็นคนเริ่มต้น เมื่อคุณสร้างวิธีทำงานที่คนอื่นทำตามได้ จุดเด่นนี้จะพัฒนาไปเป็น “ผู้เปิดทาง” เป็น “ผู้สร้างเส้นทาง”', pattern:'รูปแบบที่เกิดซ้ำคือเริ่มเร็ว ตื่นเต้นเร็ว และอยากเปลี่ยนเร็ว เมื่อเจอช่วงที่งานเริ่มละเอียดหรือช้า คุณอาจรู้สึกว่าหมดแรงทั้งที่เรื่องนั้นยังมีโอกาสไปต่อ', decision:'ก่อนเริ่มเรื่องใหม่ ให้ถามตัวเองว่าเรื่องเดิมปิดแล้วหรือยัง และกำหนด “จุดจบที่วัดได้” ให้ชัดเจนก่อนเริ่มเรื่องถัดไป', relation:'ความสัมพันธ์จะดีเมื่ออีกฝ่ายเข้าใจความต้องการเติบโตของคุณ แต่ต้องระวังการมองว่าความนิ่งเท่ากับความเบื่อ', money:'เงินมีโอกาสไหลออกกับการทดลอง โครงการใหม่ และของที่ช่วยให้เริ่มเร็ว จึงควรแยกเงินทดลองออกจากเงินใช้จ่ายประจำอย่างชัดเจน', turning:'จุดเปลี่ยนมักเกิดเมื่อคุณเลือกทำสิ่งหนึ่งให้จบแทนการเปิดทางใหม่หลายทางพร้อมกัน', plan:['เลือกเป้าหมายหลักเพียง 1 เรื่อง','แบ่งงานเป็นช่วงสั้นและกำหนดวันปิดงาน','เมื่อปิดงานแล้วจึงเปิดโครงการใหม่'], sign:'ถ้าคุณเริ่มพูดว่า “เดี๋ยวค่อยกลับมาทำ” หลายครั้ง นั่นคือสัญญาณว่าควรหยุดเปิดเรื่องใหม่และกลับมาปิดเรื่องเดิม' },
    2: { hidden:'ศักยภาพสำคัญคือความสามารถในการประคองคนและสถานการณ์ให้เดินต่อโดยไม่ต้องแย่งพื้นที่กับใคร คุณอ่านอารมณ์และจังหวะของคนอื่นได้ดี แต่พลังนี้จะเด่นที่สุดเมื่อคุณกล้าบอกความต้องการของตัวเองด้วย', pattern:'มักรับความรู้สึกของคนอื่นเข้ามาเป็นภาระของตัวเอง และใช้เวลานานกว่าจะยอมรับว่าตัวเองเหนื่อย', decision:'อย่าตัดสินใจจากความกลัวว่าจะทำให้ใครไม่พอใจ ให้แยก “ความรับผิดชอบของเรา” ออกจาก “ความรู้สึกของคนอื่น”', relation:'ความรักและมิตรภาพต้องมีขอบเขตที่ชัด ไม่เช่นนั้นคุณจะกลายเป็นคนแก้ปัญหาให้ทุกคนจนความต้องการของตัวเองถูกเลื่อนออกไป', money:'การเงินเหมาะกับการสะสมแบบค่อยเป็นค่อยไปและรายได้จากงานที่ต้องใช้ความละเอียด ความไว้ใจ หรือการดูแลลูกค้า', turning:'จุดเปลี่ยนเกิดเมื่อคุณพูดคำว่า “ไม่” ได้โดยไม่รู้สึกว่าตัวเองเป็นคนใจร้าย', plan:['กำหนดขอบเขตที่รับได้','สื่อสารความต้องการก่อนสะสมความอึดอัด','เก็บเงินหรือเวลาส่วนตัวไว้เป็นสัดส่วนที่ห้ามแตะ'], sign:'ถ้าคุณเริ่มรู้สึกเหนื่อยแต่ยังตอบรับทุกคำขอ นั่นคือสัญญาณให้ทบทวนขอบเขตทันที' },
    3: { hidden:'ศักยภาพเด่นคือการทำให้เรื่องยากกลายเป็นเรื่องที่คนเข้าใจง่าย คุณมีพลังจากภาษา ความคิดสร้างสรรค์ และการเชื่อมคนเข้าหากัน', pattern:'เมื่อได้รับความสนใจคุณจะทำงานได้เร็วมาก แต่ถ้าผลงานไม่มีคนตอบรับอาจเปลี่ยนใจหรือเปลี่ยนทิศเร็วเกินไป', decision:'ให้คุณค่ากับคุณภาพและความสม่ำเสมอมากกว่าคำชมระยะสั้น และเก็บผลงานไว้เป็นหลักฐานของความก้าวหน้า', relation:'ต้องการความสัมพันธ์ที่พูดคุยกันได้จริงและมีพื้นที่ให้เป็นตัวเอง ระวังการใช้มุกหรือการเงียบเพื่อเลี่ยงบทสนทนาที่ยาก', money:'รายได้เด่นจากการสื่อสาร การขาย การสร้างคอนเทนต์ งานสร้างสรรค์ และสิ่งที่ต้องใช้บุคลิกเฉพาะตัว', turning:'จุดเปลี่ยนเกิดเมื่อคุณเปลี่ยนความสามารถในการพูดให้กลายเป็นทรัพย์สินหรือผลงานที่สะสมได้', plan:['เลือกช่องทางหลักหนึ่งช่อง','ผลิตผลงานตามตารางที่ทำซ้ำได้','เก็บสถิติและปรับจากข้อมูลแทนอารมณ์'], sign:'ถ้าคุณเริ่มเปรียบเทียบตัวเองกับคนอื่นมากกว่าดูพัฒนาการของตัวเอง ให้กลับมาวัดจากผลงานย้อนหลังของคุณเอง' },
    4: { hidden:'พลังที่ยังใช้ไม่เต็มที่คือความสามารถในการสร้างระบบที่มั่นคงและทำให้คนอื่นพึ่งพาได้ คุณอาจไม่ได้เร็วที่สุด แต่มีโอกาสสร้างสิ่งที่อยู่ได้นาน', pattern:'มักคิดรอบคอบจนเริ่มช้ากว่าที่ควร และบางครั้งแบกมาตรฐานสูงจนกลายเป็นกดดันตัวเอง', decision:'กำหนดเส้นแบ่งระหว่าง “ต้องละเอียด” กับ “ดีพอสำหรับการเดินหน้าต่อ” เพื่อไม่ให้ความสมบูรณ์แบบกลายเป็นตัวขวาง', relation:'ความรักต้องการความชัดเจนและความสม่ำเสมอ ระวังการแสดงความรักด้วยการรับผิดชอบทุกอย่างแทนอีกฝ่าย', money:'เหมาะกับการวางงบประมาณ ทรัพย์สินระยะยาว งานระบบ และรายได้ที่เติบโตจากความเชี่ยวชาญสะสม', turning:'จุดเปลี่ยนเกิดเมื่อระบบที่คุณสร้างเริ่มทำงานได้แม้วันที่คุณไม่ได้ควบคุมทุกขั้นตอน', plan:['วางระบบก่อนเร่งผล','กำหนดมาตรฐานขั้นต่ำที่ทำได้ทุกวัน','มอบหมายงานที่ไม่จำเป็นต้องทำเอง'], sign:'ถ้าคุณรู้สึกว่าทุกอย่างต้องผ่านมือคุณจึงจะเรียบร้อย ให้เริ่มสร้างระบบหรือคู่มือแทนการเพิ่มภาระตัวเอง' },
    5: { hidden:'ศักยภาพคือการเป็นตัวเชื่อมโอกาส เพราะคุณปรับตัวเร็วและมองเห็นทางเลือกมากกว่าหนึ่งทาง แต่ต้องเปลี่ยนความหลากหลายให้มีทิศทาง', pattern:'มักเบื่อง่ายเมื่อไม่มีความท้าทาย และอาจตัดสินใจจากความรู้สึกอยากเปลี่ยนก่อนกะผลกระทบครบ', decision:'ก่อนเปลี่ยน ให้เขียนต้นทุนของการอยู่ต่อและต้นทุนของการเปลี่ยน แล้วเลือกจากข้อมูล ไม่ใช่ความเบื่อ', relation:'ต้องการพื้นที่ส่วนตัวและความสัมพันธ์ที่ไม่ควบคุมกันมากเกินไป แต่ควรสื่อสารให้ชัดเพื่อไม่ให้อีกฝ่ายตีความความต้องการอิสระเป็นความไม่แน่นอน', money:'เงินมักมาจากหลายช่องทางหรือโอกาสใหม่ เหมาะกับการมีบัญชีสำรองและกติกาการใช้เงินเพื่อกันความผันผวน', turning:'จุดเปลี่ยนเกิดเมื่อคุณเลือก “หนึ่งทิศทางหลัก + ทางเลือกสำรอง” แทนการเปิดทุกทางพร้อมกัน', plan:['เลือกเป้าหมายหลักหนึ่งข้อ','กันงบสำหรับการทดลองโดยเฉพาะ','ทบทวนทางเลือกตามรอบเวลาแทนการเปลี่ยนตามอารมณ์'], sign:'ถ้าคุณเปิดหลายงานใหม่จนจำไม่ได้ว่าอะไรสำคัญที่สุด ให้หยุดและจัดลำดับใหม่ทันที' },
    6: { hidden:'ศักยภาพคือการสร้างความมั่นคงให้คนรอบตัวโดยไม่ต้องเสียสละตัวเองทั้งหมด คุณมีพลังดูแลและรับผิดชอบสูง แต่ต้องแบ่งภาระอย่างยุติธรรม', pattern:'มักรู้สึกว่าถ้าไม่ทำเองเรื่องจะไม่เรียบร้อย จึงรับภาระเกินส่วนและสะสมความน้อยใจ', decision:'ถามก่อนรับผิดชอบว่าเรื่องนี้เป็นหน้าที่ของเราจริงหรือเป็นเพียงสิ่งที่เราทำได้', relation:'ต้องการความสัมพันธ์ที่ไว้ใจกันและช่วยกันดูแลชีวิตจริง ระวังการดูแลจนกลายเป็นการควบคุมหรือคาดหวังให้อีกฝ่ายตอบแทน', money:'เหมาะกับการวางแผนรายจ่ายครอบครัว ทรัพย์สิน และเงินสำรอง แต่ควรมีงบสำหรับตัวเองโดยไม่รู้สึกผิด', turning:'จุดเปลี่ยนเกิดเมื่อคุณดูแลคนอื่นโดยยังเหลือพลังสำหรับชีวิตของตัวเอง', plan:['แยกหน้าที่ของแต่ละคน','กำหนดงบช่วยเหลือที่ชัดเจน','จัดเวลาพักเป็นภารกิจที่ต้องทำ'], sign:'ถ้าคุณเริ่มพูดว่า “ไม่เป็นไร เดี๋ยวฉันทำเอง” บ่อยเกินไป ให้หยุดและแบ่งงานใหม่' },
    7: { hidden:'ศักยภาพคือการมองทะลุข้อมูลและค้นหาความหมายที่คนอื่นมองข้าม คุณเหมาะกับการเรียนรู้ วิเคราะห์ วิจัย และสร้างความเชี่ยวชาญเฉพาะทาง', pattern:'เมื่อไม่มั่นใจ คุณมีแนวโน้มเก็บตัวและคิดซ้ำจนพลาดจังหวะลงมือ', decision:'กำหนดเส้นตายให้การค้นข้อมูลทุกครั้ง และเมื่อข้อมูลถึงระดับเพียงพอให้ทดลองจริง', relation:'ต้องการพื้นที่ส่วนตัวสูงและอาจแสดงความรักด้วยการอยู่เคียงข้างมากกว่าคำพูด ควรสื่อสารเมื่อมีเรื่องค้างใจแทนการเงียบ', money:'เด่นจากความรู้เฉพาะทาง งานวิเคราะห์ เทคโนโลยี งานวิจัย หรือบริการที่ลูกค้าจ่ายเพราะความเชี่ยวชาญ', turning:'จุดเปลี่ยนเกิดเมื่อความรู้ที่สะสมถูกแปลงเป็นผลงานหรือบริการที่คนอื่นใช้ได้จริง', plan:['เลือกเรื่องที่ต้องเชี่ยวชาญ','จำกัดเวลาค้นข้อมูล','สร้างผลงานจากความรู้ทุกสัปดาห์'], sign:'ถ้าคุณหาข้อมูลเพิ่มทั้งที่มีข้อมูลเพียงพอแล้ว นั่นคือสัญญาณให้เปลี่ยนจากการคิดเป็นการทดลอง' },
    8: { hidden:'ศักยภาพสูงสุดคือการบริหารทรัพยากร อำนาจต่อรอง และผลลัพธ์ให้เกิดขึ้นจริง คุณมีพลังกับเป้าหมายใหญ่ แต่ต้องไม่ให้เป้าหมายกลายเป็นภาระที่ควบคุมทุกอย่าง', pattern:'มักรับภาระมากและวัดคุณค่าตัวเองจากผลลัพธ์ เมื่อสิ่งต่าง ๆ ไม่เป็นไปตามแผนอาจเครียดหรือพยายามควบคุมมากขึ้น', decision:'แยกสิ่งที่ควบคุมได้ สิ่งที่ต่อรองได้ และสิ่งที่ต้องปล่อย แล้วใช้พลังกับสองกลุ่มแรก', relation:'ต้องการคู่ที่มีเป้าหมายของตัวเองและเคารพความสามารถกัน ระวังการสื่อสารแบบสั่งการเมื่อเครียด', money:'เด่นกับการบริหารเงิน ธุรกิจ การต่อรอง ทรัพย์สิน และงานที่มีเป้าหมายชัด แต่ควรกำหนดเพดานความเสี่ยงทุกครั้ง', turning:'จุดเปลี่ยนเกิดเมื่อคุณสร้างระบบที่ทำให้ผลลัพธ์เติบโตโดยไม่ต้องเพิ่มแรงของตัวเองทุกครั้ง', plan:['กำหนดเป้าหมายและตัวชี้วัด','กำหนดเพดานความเสี่ยง','สร้างระบบที่คนอื่นช่วยขยายผลได้'], sign:'ถ้าคุณเริ่มควบคุมรายละเอียดทุกเรื่องเพราะกลัวผลลัพธ์ไม่เป็นไปตามแผน ให้กลับไปดูตัวชี้วัดหลักแทน' },
    9: { hidden:'ศักยภาพคือการมองภาพใหญ่และเชื่อมประสบการณ์ให้กลายเป็นบทเรียนที่มีคุณค่าต่อคนอื่น คุณมีพลังกับงานที่มีความหมายและการปิดวงจรของสิ่งที่ค้าง', pattern:'มักแบกเรื่องเก่า ความผิดหวัง หรือความคาดหวังของคนอื่นไว้นานจนพลังสำหรับเรื่องใหม่ลดลง', decision:'ก่อนเดินต่อให้ยอมรับสิ่งที่จบแล้วอย่างชัดเจน แล้วเลือกว่าจะเก็บบทเรียนอะไรไว้และปล่อยอะไรไป', relation:'มีความรู้สึกที่เข้มข้นและต้องการความจริงใจ ระวังการให้อภัยเร็วเกินไปจนข้ามขอบเขตที่ควรมี', money:'เหมาะกับงานที่สร้างคุณค่าให้คนจำนวนมาก งานสังคม ศิลปะ การสอน หรือสิ่งที่ใช้ประสบการณ์มาสร้างรายได้ แต่ควรมีระบบเงินที่เป็นรูปธรรม', turning:'จุดเปลี่ยนเกิดเมื่อคุณปิดสิ่งที่ค้างและนำประสบการณ์เดิมไปสร้างสิ่งใหม่ที่มีความหมายกว่า', plan:['ปิดเรื่องค้างทีละเรื่อง','เก็บบทเรียนเป็นข้อ ๆ','เลือกโครงการใหม่ที่สอดคล้องกับคุณค่าหลัก'], sign:'ถ้าคุณย้อนกลับไปคิดเรื่องเดิมซ้ำโดยไม่มีการลงมือแก้หรือปิดมัน นั่นคือสัญญาณให้กำหนดบทสรุปให้ตัวเอง' }
  };

  // ---------- คำทำนายเชิงลึกเฉพาะฟีเจอร์ ----------
  // ไม่ใช้ข้อความชุดเดียวกันทุกฟีเจอร์อีกต่อไป แต่เปลี่ยนแกนการตีความตามหน้าที่ของผลลัพธ์
  var FEATURE_DEEP_GUIDE = {
    base: {
      title:'🔬 เจาะลึกพื้นดวงกำเนิด',
      intro:'ชั้นนี้อ่าน “โครงสร้างชีวิตเดิม” จากรหัสพื้นดวง จึงเน้นนิสัยแกนหลัก ศักยภาพระยะยาว งาน เงิน ความรัก สุขภาพ และบทเรียนชีวิต ไม่ตีความเป็นเหตุการณ์ระยะสั้น',
      labels:['🧬 แกนชีวิตและศักยภาพ','💼 รูปแบบการงานระยะยาว','💰 โครงสร้างการเงิน','❤️ รูปแบบความรัก','🧱 จุดที่ต้องพัฒนา','🔀 จุดเปลี่ยนของเส้นทางชีวิต']
    },
    asc: {
      title:'🔬 เจาะลึกลัคนาราศีและจิตสำนึก',
      intro:'ชั้นนี้อ่าน “วิธีที่คุณรับโลกและแสดงตัวตน” จากลัคนา จิตสำนึก และภาพลักษณ์ภายนอก จึงเน้นบุคลิกที่คนเห็น แรงขับภายใน ปฏิกิริยาเมื่อกดดัน และวิธีใช้ลัคนาให้สมดุลกับพื้นดวง',
      labels:['🌅 ภาพที่คนอื่นรับรู้','🧠 แรงขับภายใน','🎭 พฤติกรรมเมื่อกดดัน','🤝 วิธีสัมพันธ์กับคน','🧭 วิธีตัดสินใจ','🔑 วิธีใช้ลัคนาให้เกิดประโยชน์']
    },
    topicShort: {
      title:'🔬 เจาะลึกภาพรวมของเรื่องที่เลือก',
      intro:'ชั้นนี้อ่านแนวโน้มหลักของเรื่องที่เลือก พร้อมประเด็นสำคัญ จุดที่ควรระวัง และแนวทางที่นำไปใช้ได้ โดยไม่แบ่งคำทำนายเป็นรายวัน',
      labels:['🎯 แนวโน้มหลัก','📌 ประเด็นสำคัญของเรื่อง','🔔 สัญญาณที่ควรสังเกต','⚠️ จุดที่ควรระวัง','🛠️ วิธีรับมือ','✅ แนวทางที่ควรทำ']
    },
    topicMonth: {
      title:'🔬 เจาะลึกแนวโน้มรายเดือน 3 เดือน',
      intro:'ชั้นนี้อ่าน “การเคลื่อนตัวของเรื่องที่เลือกใน 3 เดือน” จึงเน้นเดือนเริ่มต้น เดือนเปลี่ยนจังหวะ เดือนเก็บผล และความแตกต่างของแต่ละช่วง ไม่ใช้คำทำนายระยะสั้นมาแทนกัน',
      labels:['📅 เดือนที่ 1 · ตั้งต้น','📈 เดือนที่ 2 · เปลี่ยนจังหวะ','🏁 เดือนที่ 3 · เห็นผล','🔄 สิ่งที่ควรปรับระหว่างทาง','⚠️ จุดเสี่ยงตลอด 3 เดือน','🎯 เป้าหมายที่ควรรักษา']
    },
    god: {
      title:'🔬 เจาะลึกการมูเทพเฉพาะองค์',
      intro:'ชั้นนี้อ่าน “ความสอดคล้องระหว่างพื้นดวงกับองค์เทพที่ได้” จึงเน้นเรื่องที่องค์นั้นเหมาะจะหนุน วิธีตั้งเจตนา สิ่งที่ควรทำควบคู่ และสัญญาณว่าควรปรับวิธีบูชา',
      labels:['🙏 เหตุผลที่องค์นี้สอดคล้องกับดวง','🎯 เรื่องที่เหมาะแก่การขอพร','🕯️ วิธีตั้งเจตนา','🌟 สิ่งที่ควรทำควบคู่','⚠️ สิ่งที่ไม่ควรคาดหวัง','🔔 สัญญาณการเปลี่ยนแปลง']
    }
  };

  function featureDeepTexts(feature, code, category, subTopicName) {
    var r = Engine.RABBITS[code] || Engine.RABBITS[9];
    var catObj = Engine.SHORT_CATEGORIES && Engine.SHORT_CATEGORIES[category];
    var cat = (catObj && catObj.name) || category || 'เรื่องที่เลือก';
    var sub = subTopicName ? ' (' + subTopicName + ')' : '';
    var name = r.name || 'พื้นดวงกระต่าย';
    var short = r.short || '';
    var common = {
      1:{base:'พลังของผู้เปิดทาง',asc:'มักแสดงออกก่อนคิดครบเมื่อรู้สึกว่าควรเริ่ม',short:'เหตุการณ์ใหม่มีน้ำหนักสูงและต้องอาศัยการลงมือ',month:'เดือนแรกเหมาะกับการเปิดเรื่อง เดือนถัดไปต้องรักษาแรงส่ง',god:'เหมาะกับการตั้งเจตนาเรื่องการเปิดทางและการเริ่มต้น',oregu:'คำตอบชี้ไปที่การเปิดประตูหรือทางเลือกใหม่'},
      2:{base:'พลังของผู้ประคองและรับฟัง',asc:'รับบรรยากาศและความรู้สึกของคนรอบตัวได้ไว',short:'ข้อมูลยังไม่ครบและปัจจัยจากคนอื่นมีผลมาก',month:'ช่วงแรกเหมาะกับการเก็บข้อมูล ก่อนค่อยขยับในเดือนถัดไป',god:'เหมาะกับเจตนาเรื่องความราบรื่น ความสัมพันธ์ และการขอคำแนะนำ',oregu:'คำตอบชี้ให้ฟังข้อมูลและรอจังหวะที่ชัดกว่าเดิม'},
      3:{base:'พลังของการสื่อสารและการผลักดัน',asc:'มีแนวโน้มแสดงความคิดและความมั่นใจให้คนเห็น',short:'เรื่องมีแรงส่งและตอบสนองเร็วเมื่อสื่อสารชัด',month:'เดือนแรกสร้างแรงส่ง เดือนสองขยาย เดือนสามเก็บผล',god:'เหมาะกับเจตนาเรื่องชื่อเสียง การสื่อสาร โอกาส และความสำเร็จ',oregu:'คำตอบมีแรงผลักให้เรื่องเดินหน้าเร็ว'},
      4:{base:'พลังของระบบและความมั่นคง',asc:'มักระวังรายละเอียดและต้องการความชัดเจน',short:'รายละเอียดเล็ก ๆ มีผลต่อผลลัพธ์มากกว่าที่เห็น',month:'แต่ละเดือนต้องเน้นตรวจระบบและลดจุดรั่วก่อนขยาย',god:'เหมาะกับเจตนาเรื่องความมั่นคง การคุ้มครอง และการจัดระเบียบ',oregu:'คำตอบเตือนให้ตรวจเงื่อนไขก่อนตัดสินใจ'},
      5:{base:'พลังของการปรับตัวและทางเลือก',asc:'ต้องการพื้นที่และอิสระในการเลือกวิธีของตัวเอง',short:'สถานการณ์เปลี่ยนได้เร็วและมีทางเลือกมากกว่าหนึ่งทาง',month:'สามเดือนนี้ควรทดลองอย่างมีกรอบ ไม่เปลี่ยนตามอารมณ์',god:'เหมาะกับเจตนาเรื่องการเดินทาง การเปลี่ยนแปลง และโอกาสใหม่',oregu:'คำตอบบอกให้ยืดหยุ่นและเตรียมทางเลือกสำรอง'},
      6:{base:'พลังของความรับผิดชอบและการดูแล',asc:'มักรับบทคนแก้ปัญหาหรือคนที่คนอื่นพึ่งพา',short:'คนรอบตัวและภาระร่วมมีผลต่อเรื่องที่ถามอย่างชัดเจน',month:'ควรจัดสมดุลภาระในแต่ละเดือน ไม่รับทุกอย่างไว้คนเดียว',god:'เหมาะกับเจตนาเรื่องครอบครัว ความมั่นคง และการดูแลผู้คน',oregu:'คำตอบชี้ให้ดูภาระ ความรับผิดชอบ และความสัมพันธ์ประกอบ'},
      7:{base:'พลังของการวิเคราะห์และความเชี่ยวชาญ',asc:'มีความคิดและความรู้สึกส่วนตัวมาก และไม่รีบเปิดเผยทุกอย่าง',short:'ข้อมูลเบื้องหลังหรือสิ่งที่ยังไม่เปิดเผยมีความสำคัญ',month:'เดือนแรกค้นข้อมูล เดือนสองทดลอง เดือนสามกะผล',god:'เหมาะกับเจตนาเรื่องปัญญา การเรียนรู้ การค้นหาความจริง',oregu:'คำตอบยังมีชั้นข้อมูลที่ควรตรวจสอบก่อนสรุป'},
      8:{base:'พลังของการบริหารทรัพยากรและผลลัพธ์',asc:'มักแสดงความจริงจังและมุ่งผลลัพธ์เมื่อมีเป้าหมาย',short:'เรื่องมีผลต่อเงิน อำนาจต่อรอง หรือความรับผิดชอบโดยตรง',month:'ควรวัดผลเป็นตัวเลขและกำหนดเพดานความเสี่ยงตลอด 3 เดือน',god:'เหมาะกับเจตนาเรื่องทรัพย์สิน งาน ธุรกิจ และอำนาจต่อรอง',oregu:'คำตอบให้ความสำคัญกับผลลัพธ์และเงื่อนไขที่วัดได้'},
      9:{base:'พลังของการปิดวงจรและเริ่มบทใหม่',asc:'มีความรู้สึกที่เข้มข้นและมองภาพรวมของประสบการณ์',short:'เรื่องค้างมีแนวโน้มคลี่คลายเมื่อยอมรับบทสรุป',month:'เดือนแรกปิดสิ่งเก่า เดือนสองเปลี่ยนผ่าน เดือนสามเริ่มเห็นภาพใหม่',god:'เหมาะกับเจตนาเรื่องการช่วยให้เดินหน้าต่อได้ ปิดสิ่งค้าง และเริ่มต้นบทใหม่',oregu:'คำตอบชี้ไปยังการคลี่คลายหรือทางออกหลังจากจบวงจรเดิม'}
    };
    var c=common[code]||common[9];
    if(feature==='base') return {
      core:c.base+' ทำให้พื้นดวงเน้นสิ่งที่ต้องสร้างให้ต่อเนื่องมากกว่าผลสำเร็จชั่วครั้ง',
      detail:'ในระยะยาว จุดแข็งจะทำงานเต็มที่เมื่อคุณจัดชีวิตให้สอดคล้องกับจุดเด่นนี้ และไม่ใช้จุดเด่นของตัวเองเกินขอบเขตจนกลายเป็นจุดอ่อน',
      action:'เลือก 1 โครงสร้างชีวิตที่ต้องการทำให้มั่นคง เช่น งาน เงิน ความสัมพันธ์ หรือการดูแลตัวเอง แล้วสร้างกติกาที่ทำซ้ำได้',
      sign:'เมื่อชีวิตเริ่มสวนทางกับลักษณะเด่นนี้ เช่น ฝืนมากเกินไปหรือรับบทที่ไม่ใช่ตัวเอง ให้ถือเป็นสัญญาณทบทวนทิศทาง'
    };
    if(feature==='asc') return {
      core:c.asc+' ดังนั้นลัคนาไม่ได้บอกเพียงว่าคนอื่นเห็นคุณอย่างไร แต่ยังบอกวิธีที่คุณตอบสนองต่อสถานการณ์ก่อนที่ตัวตนชั้นในจะได้คิด',
      detail:'เมื่อมีแรงกดดัน ให้สังเกตปฏิกิริยาแรกของตัวเอง เพราะตรงนั้นคือจุดที่ลัคนาแสดงชัดที่สุด จากนั้นค่อยใช้เหตุผลและพื้นดวงมาปรับการตอบสนอง',
      action:'ก่อนตอบเรื่องสำคัญ ให้เว้นจังหวะสั้น ๆ แล้วถามว่า “นี่คือความต้องการจริงของฉัน หรือเป็นปฏิกิริยาอัตโนมัติของลัคนา”',
      sign:'ถ้าคนรอบตัวสะท้อนภาพคุณแบบเดิมซ้ำ ๆ ทั้งที่คุณรู้สึกว่าตัวเองไม่ใช่แบบนั้น นั่นคือข้อมูลสำคัญของลัคนา'
    };
    if(feature==='topicShort') return {
      core:'สำหรับ'+cat+sub+' ภาพรวมของเรื่องนี้เน้น '+c.short,
      detail:'ให้อ่านเป็นแนวโน้มโดยรวมของเรื่องที่เลือก แล้วเทียบกับสถานการณ์จริง จุดแข็ง และข้อจำกัดที่กำลังเผชิญอยู่',
      action:'เลือกประเด็นสำคัญหนึ่งข้อจากคำทำนาย แล้วกำหนดการกระทำที่เหมาะสมและตรวจสอบผลได้จริง',
      sign:'หากเหตุการณ์จริงเริ่มแสดงรูปแบบตรงกับคำเตือนหรือสัญญาณของข้อคำถาม ให้ชะลอ/เร่งตามระดับนั้นแทนการตัดสินใจจากความรู้สึกอย่างเดียว'
    };
    if(feature==='topicMonth') return {
      core:'สำหรับ'+cat+sub+' การอ่าน 3 เดือนเน้น '+c.month,
      detail:'อย่าอ่านทั้งสามเดือนเป็นเหตุการณ์เดียวกัน แต่ให้มองเป็นกระบวนการต่อเนื่อง: เดือนแรกสร้างเงื่อนไข เดือนสองเห็นการเปลี่ยน และเดือนสามกะผล',
      action:'ตั้งเป้าหมายรายเดือน 1 ข้อ พร้อมตัวชี้วัดที่ตรวจได้ เพื่อให้รู้ว่าควรเดินหน้าหรือปรับแผน',
      sign:'ถ้าผลเดือนหนึ่งไม่เป็นไปตามคาด ให้ใช้เป็นข้อมูลปรับเดือนถัดไป ไม่ควรตีความว่าทั้งสามเดือนต้องเหมือนกัน'
    };
    if(feature==='god') return {
      core:c.god+' จึงใช้เป็นแนวทางประกอบการตั้งเจตนา โดยไม่ใช่สิ่งที่เปลี่ยนเหตุการณ์แทนการลงมือของคุณ',
      detail:'การมูในชั้นนี้จึงควรตั้งเจตนาให้ตรงกับเรื่องที่ต้องการหนุน และทำการกระทำในโลกจริงควบคู่กัน เช่น วางแผน เจรจา แก้เอกสาร หรือสร้างวินัย',
      action:'ตั้งเจตนาให้ชัด 1 เรื่อง แล้วกำหนดการกระทำจริง 1 อย่างที่ทำได้ทันทีหลังการสักการะ',
      sign:'สัญญาณที่มีประโยชน์ที่สุดคือความชัดเจนของตัวเองและการเปลี่ยนแปลงของการกระทำ ไม่ควรใช้เหตุบังเอิญเพียงอย่างเดียวเป็นหลักตัดสิน'
    };
    return {
      core:'สำหรับคำถามโอเรกุรัมข้อนี้ '+c.oregu,
      detail:'ให้ใช้คำตอบเป็นกรอบสะท้อนสถานการณ์ ไม่ใช่คำรับประกันผลลัพธ์ โดยเทียบกับข้อมูลจริงของเรื่องที่กำลังถาม',
      action:'เขียนคำถามต่อยอด 1 ข้อจากคำตอบ แล้วเลือกการกระทำที่ตรวจสอบผลได้ภายในกรอบเวลาที่เหมาะกับเรื่องนั้น',
      sign:'หากสถานการณ์จริงให้ข้อมูลใหม่ที่ขัดกับคำตอบเดิม ให้ถือข้อมูลจริงเป็นสิ่งที่ต้องนำมาพิจารณาและคำนวณใหม่'
    };
  }

  function rabbitExtraDeepHtml(res, feature, title) {
    feature = feature || (res && res.feature) || 'oregu';
    if (feature === 'identity' || feature === 'all') return '';
    var code = feature==='base' ? res.baseCode : (feature==='asc' ? res.ascNum : res.R4);
    var d = featureDeepTexts(feature, code, res && res.category, res && res.subTopicName);
    var guide = FEATURE_DEEP_GUIDE[feature] || FEATURE_DEEP_GUIDE.oregu;
    if (!d) return '';
    var h='<div class="pred-block" style="background:#fff7ed;border-color:#fed7aa;border-left:5px solid #ea580c;">';
    h+='<h4 style="color:#9a3412;">'+guide.title+' · '+((Engine.RABBITS[code] && Engine.RABBITS[code].name) || 'พื้นดวงกระต่าย')+'</h4>';
    h+='<div class="pred-section-item"><b>📖 ขอบเขตการอ่าน:</b><br/>'+guide.intro+'</div>';
    h+='<div class="pred-section-item"><b>'+guide.labels[0]+':</b><br/>'+d.core+'</div>';
    h+='<div class="pred-section-item"><b>'+guide.labels[1]+':</b><br/>'+d.detail+'</div>';
    h+='<div class="pred-section-item"><b>'+guide.labels[2]+':</b><br/>'+d.action+'</div>';
    h+='<div class="pred-section-item"><b>'+guide.labels[3]+':</b><br/>'+d.sign+'</div>';
    h+='</div>';
    return h;
  }

  // แสดงผลการ “หลอมรหัส” ระหว่างสูตรเฉพาะฟีเจอร์กับรหัสโหรกระต่ายร่วม
  function rabbitFusionHtml(res, featureName) {
    if (!res || !res.rabbitFusionRabbit) return '';
    var r = res.rabbitFusionRabbit;
    var feature = featureName || 'เรื่องนี้';
    return '<div class="pred-block" style="background:#fffaf0;border-color:#fbd38d;border-left:5px solid #d97706;">' +
      '<h4 style="color:#92400e;">🔗 คำทำนายเชื่อมโยงสำหรับ'+feature+'</h4>' +
      '<div class="pred-section-item"><b>🌟 สิ่งที่กำลังเด่น:</b><br/>'+(r.desc||r.short||'สถานการณ์กำลังผลักให้คุณใช้จุดแข็งของตัวเองให้เหมาะกับสิ่งที่เกิดขึ้น')+'</div>' +
      '<div class="pred-section-item"><b>🧭 เมื่อเจอสถานการณ์จริง:</b><br/>ให้สังเกตว่าประเด็นใดกำลังเกิดขึ้นซ้ำ คนใดหรือโอกาสใดกำลังเข้ามา และสิ่งใดทำให้คุณรู้สึกว่าต้องตัดสินใจ จากนั้นเลือกการกระทำที่ทำให้เห็นผลจริงทีละขั้น</div>' +
      '<div class="pred-section-item"><b>💡 แก่นของคำทำนาย:</b><br/>อย่าอ่านเหตุการณ์แยกจากตัวคุณเอง จุดสำคัญคือการนำความสามารถที่มีไปใช้ให้ถูกจังหวะ แล้วปล่อยให้ผลลัพธ์จริงเป็นตัวบอกว่าควรเดินหน้าต่อหรือปรับแผน</div>' +
      '</div>';
  }

  // คำทำนายวันเกิดใช้ประกอบเฉพาะพื้นดวงและลัคนา ไม่ส่งผลต่อสูตรคำนวณ
  function weekdayInfluenceHtml(profile, context) {
    if (!profile || !profile.name) return '';
    var isAsc = context === 'asc';
    var heading = isAsc ? '☀️ วันเกิดกับลัคนา' : '📅 วันเกิดกับพื้นดวง';
    var reading = isAsc
      ? 'ลัคนาบอกวิธีที่คนอื่นมองเห็นคุณ ส่วนวันเกิดช่วยอธิบายแรงขับข้างใน'
      : 'พื้นดวงบอกแนวทางชีวิต ส่วนวันเกิดช่วยเสริมภาพนิสัยและตัวตน';
    return '<div class="pred-block weekday-influence-block" style="background:#fffbeb;border-color:#fde68a;border-left:5px solid #d97706;">' +
      '<h4 style="color:#92400e;">' + heading + '</h4>' +
      '<div class="pred-section-item"><b>🗓️ เกิดวัน:</b><br/>วัน' + profile.name + ' · ดาว' + profile.planet + '</div>' +
      '<div class="pred-section-item"><b>🔮 คำทำนาย:</b><br/>' + reading + ' คนเกิดวัน' + profile.name + ' ' + profile.core + '</div>' +
      '<div class="pred-section-item"><b>💪 จุดแข็ง:</b><br/>' + profile.strength + '</div>' +
      '<div class="pred-section-item"><b>🌘 จุดที่ควรระวัง:</b><br/>' + profile.shadow + '</div>' +
      '<div class="pred-section-item"><b>🧭 คำแนะนำ:</b><br/>' + profile.advice + '</div>' +
      '</div>';
  }


  // สังเคราะห์คำอ่านเฉพาะบุคคลจากผลคำนวณจริงของแต่ละศาสตร์ โดยไม่เปลี่ยนสูตร
  function predictionSafeText(value) {
    var raw = String(value == null ? '' : value);
    if (typeof escapeHTML === 'function') return escapeHTML(raw);
    return raw.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function personalizedBlendBlock(title, synthesis, evidence) {
    // ไม่แสดงชุดข้อมูลดิบ/หลักฐานตัวเลขที่ใช้ผสมผลคำนวณใน UI ทั้ง Main และ Admin
    return '';
  }

  function renderBaseSection(res) {
    var b = res.baseDeep || {};
    var weekday = res.birthWeekday || {};
    var compactMain = window.RABBITASTRO_ADMIN_MODE !== true;
    var rel = Engine.calcElementRelation(res.ownerElement && res.ownerElement.name, res.baseElement && res.baseElement.name);
    var h = sectionTilesHtml(res, res.baseCode, res.baseRabbit, res.baseElement, rel, '🐇 ภาพรวมพื้นดวง');

    if (compactMain) {
      // หน้า Main แยกคำทำนายเป็นหัวข้ออิสระ อ่านทีละส่วน ไม่รวมไว้ในกล่องใหญ่ใบเดียว
      h += '<div class="pred-block"><h4>🧬 ตัวตนและแกนชีวิต</h4><div class="pred-section-item">' +
        (b.core || b.title || '-') +
        (weekday.core ? ' พลังของคนเกิดวัน' + weekday.name + ' ช่วยเสริมให้คุณ' + weekday.core : '') +
        '</div></div>';
      h += '<div class="pred-block"><h4>👤 ตัวตนที่เด่น</h4><div class="pred-section-item">' +
        (b.self || '-') +
        (weekday.strength ? ' จุดแข็งจากวันเกิดคือ' + weekday.strength : '') +
        '</div></div>';
      if (res.nameRes && res.nameRes.prediction) {
        h += '<div class="pred-block"><h4>🔢 คำทำนายชื่อ-นามสกุล</h4>' +
          '<div class="pred-section-item"><b>✨ พลังของชื่อ:</b><br/>' + (res.nameRes.prediction.title || '-') + '</div>' +
          '<div class="pred-section-item"><b>🔮 คำทำนาย:</b><br/>' + (res.nameRes.prediction.desc || '-') + '</div></div>';
      }
      h += '<div class="pred-block"><h4>⚠️ จุดที่ควรระวัง</h4><div class="pred-section-item">' +
        (b.blind || '-') +
        (weekday.shadow ? ' อีกด้านที่ควรระวังคือ' + weekday.shadow : '') +
        '</div></div>';
      h += '<div class="pred-block"><h4>🧱 บทเรียนสำคัญ</h4><div class="pred-section-item">' +
        (b.lesson || '-') +
        (weekday.advice ? ' ลองนำคำแนะนำของวันเกิดไปใช้ด้วย คือ' + weekday.advice : '') +
        '</div></div>';
      h += '<div class="pred-block"><h4>🔀 จุดเปลี่ยนของชีวิต</h4><div class="pred-section-item">' +
        (b.turn || '-') + '</div></div>';
      h += '<div class="pred-block"><h4>⏳ จังหวะชีวิต</h4><div class="pred-section-item">' +
        (b.timing || '-') + '</div></div>';
    } else {
      // คงรูปแบบรายละเอียดเดิมของหน้า Admin ไว้
      h += '<div class="pred-block" style="background:#f0fdf4;border-color:#bbf7d0;border-left:5px solid #15803d;">';
      h += '<div class="answer-box good"><b>🧬 ตัวตนและแกนชีวิต</b><br/>' + (b.core || b.title || '-') + (weekday.core ? ' พลังของคนเกิดวัน' + weekday.name + ' ช่วยเสริมให้คุณ' + weekday.core : '') + '</div>';
      h += '<div class="pred-section-item"><b>👤 ตัวตนที่เด่น:</b><br/>' + (b.self || '-') + (weekday.strength ? ' จุดแข็งจากวันเกิดคือ' + weekday.strength : '') + '</div>';
      if (res.nameRes && res.nameRes.prediction) { h += '<div class="pred-block"><h4>🔢 คำทำนายจากชื่อ-นามสกุล</h4><div class="pred-section-item"><b>✨ พลังของชื่อ:</b><br/>' + (res.nameRes.prediction.title || '-') + '</div><div class="pred-section-item"><b>🔮 คำทำนาย:</b><br/>' + (res.nameRes.prediction.desc || '-') + '</div></div>'; }
      h += '<div class="pred-section-item"><b>⚠️ จุดที่ควรระวัง:</b><br/>' + (b.blind || '-') + (weekday.shadow ? ' อีกด้านที่ควรระวังคือ' + weekday.shadow : '') + '</div>';
      h += '<div class="pred-section-item"><b>🧱 บทเรียนสำคัญ:</b><br/>' + (b.lesson || '-') + (weekday.advice ? ' ลองนำคำแนะนำของวันเกิดไปใช้ด้วย คือ' + weekday.advice : '') + '</div>';
      h += '<div class="pred-section-item"><b>🔀 จุดเปลี่ยนของชีวิต:</b><br/>' + (b.turn || '-') + '</div>';
      h += '<div class="pred-section-item"><b>⏳ จังหวะชีวิต:</b><br/>' + (b.timing || '-') + '</div>';
      h += '</div>';
    }
    var nameCode = res.nameRes && res.nameRes.num;
    var baseCode = parseInt(res.baseCode, 10) || 9;
    var baseName = (res.baseRabbit && res.baseRabbit.name) || (Engine.RABBITS[baseCode] && Engine.RABBITS[baseCode].name) || 'พื้นดวงกระต่าย';
    return h;
  }
  function renderAscSection(res) {
    return ascendantHtml(res, { noLucky: true, noChant: true });
  }

  // เสียงสะท้อนเชิงใคร่ครวญจากเลขกระต่าย ใช้ถ้อยคำอบอุ่น ไม่ตัดสิน และไม่อ้างว่าอ่านใจได้แน่นอน
  function rabbitSubconsciousVoice(num) {
    var voices = {
      1: { core:'ลึก ๆ คุณอาจอยากเริ่มต้นหรือพิสูจน์ตัวเองในบางเรื่อง แต่ก็อาจกลัวว่าจะยังไม่พร้อม', worry:'ฉันกำลังรอความพร้อมที่สมบูรณ์แบบอยู่หรือเปล่า', need:'คุณมีสิทธิ์เริ่มจากก้าวเล็ก ๆ โดยไม่ต้องทำทุกอย่างให้สำเร็จในครั้งเดียว', step:'เลือกสิ่งหนึ่งที่ทำได้วันนี้ แล้วอนุญาตให้ตัวเองเรียนรู้ระหว่างทาง' },
      2: { core:'คุณอาจต้องการความมั่นใจและพื้นที่ปลอดภัยก่อนตัดสินใจ เพราะไม่อยากพลาดหรือทำให้ใครผิดหวัง', worry:'ข้อมูลอะไรที่ฉันยังต้องรู้ และอะไรคือความกลัวที่กำลังทำให้ฉันลังเล', need:'ความรู้สึกของคุณมีความหมาย แต่คุณไม่จำเป็นต้องรอให้ทุกอย่างแน่นอนทั้งหมด', step:'ค่อย ๆ ตรวจสอบข้อเท็จจริง รับฟังตัวเอง และกำหนดเวลาที่จะกลับมาตัดสินใจ' },
      3: { core:'คุณอาจมีแรงอยากเดินหน้าและอยากเห็นผล แต่บางครั้งก็แบกหลายอย่างไว้พร้อมกันจนเหนื่อย', worry:'เรื่องไหนสำคัญกับฉันจริง ๆ และเรื่องไหนที่ฉันรับไว้เพราะเกรงใจ', need:'คุณไม่จำเป็นต้องทำทุกอย่างเพื่อพิสูจน์คุณค่าของตัวเอง', step:'เลือกเรื่องสำคัญที่สุดหนึ่งเรื่อง แล้วค่อย ๆ ทำให้เห็นความคืบหน้า' },
      4: { core:'คุณอาจกำลังมองหาความมั่นคงและอยากให้ทุกอย่างอยู่ในแบบที่พอคาดเดาได้', worry:'ฉันกำลังจัดระเบียบเพื่อช่วยตัวเอง หรือกำลังพยายามควบคุมทุกอย่างเพราะไม่สบายใจ', need:'ความมั่นคงสร้างได้ทีละส่วน และไม่จำเป็นต้องแบกทุกอย่างไว้คนเดียว', step:'จัดการสิ่งที่ควบคุมได้ก่อน แล้วเผื่อพื้นที่ให้สิ่งที่ยังไม่แน่นอน' },
      5: { core:'คุณอาจพยายามดูแลหลายด้านให้สมดุล จนบางครั้งลืมถามว่าตัวเองไหวแค่ไหน', worry:'ฉันกำลังฝืนต่อเพราะคิดว่าต้องเข้มแข็งอยู่ตลอดหรือเปล่า', need:'การพักและขอความช่วยเหลือไม่ได้ทำให้คุณอ่อนแอลง', step:'หยุดเช็กความรู้สึกและความต้องการของตัวเองสักนิด แล้วเลือกสิ่งที่ช่วยให้ใจและกายเบาลง' },
      6: { core:'ส่วนหนึ่งของคุณอาจพร้อมเปลี่ยนแปลง แต่อีกส่วนยังผูกพันกับวิธีเดิมที่เคยทำให้รู้สึกปลอดภัย', worry:'อะไรที่ฉันยังทำแบบเดิมเพียงเพราะคุ้นเคย แม้มันไม่เหมาะกับฉันแล้ว', need:'คุณเปลี่ยนใจหรือปรับวิธีได้ โดยไม่จำเป็นต้องตำหนิตัวเองในอดีต', step:'ลองวิธีใหม่ในขนาดเล็ก แล้วดูจากผลจริงว่ามันเหมาะกับคุณแค่ไหน' },
      7: { core:'คุณอาจมีเรื่องค้างใจหรือภาระบางอย่างที่ใช้พลังไปมากกว่าที่คนอื่นมองเห็น', worry:'มีเรื่องไหนที่ฉันควรวางขอบเขต ปิดให้จบ หรือยอมปล่อยลงบ้าง', need:'คุณไม่จำเป็นต้องแก้ทุกเรื่องด้วยตัวเอง และไม่จำเป็นต้องย้อนกลับไปแบกสิ่งเดิมเสมอ', step:'เลือกจัดการเรื่องค้างคาทีละเรื่อง พร้อมให้สิทธิ์ตัวเองพักระหว่างทาง' },
      8: { core:'คุณอาจให้ความสำคัญกับความมั่นคงและผลลัพธ์ จนกดดันตัวเองให้ต้องทำได้ดีอย่างต่อเนื่อง', worry:'ฉันกำลังวัดคุณค่าของตัวเองจากผลงานหรือความสำเร็จมากเกินไปหรือไม่', need:'คุณมีคุณค่าแม้ในวันที่ผลลัพธ์ยังไม่เป็นอย่างหวัง', step:'วางแผนให้พอดีกับกำลังของตัวเอง และมองความคืบหน้าเล็ก ๆ ว่าเป็นความก้าวหน้าเช่นกัน' },
      9: { core:'คุณอาจอยากให้เรื่องต่าง ๆ ดีขึ้นทั้งสำหรับตัวเองและคนรอบข้าง จนเผลอรับความรู้สึกของคนอื่นมาไว้กับตัว', worry:'อะไรคือสิ่งที่ฉันอยากทำจากใจ และอะไรที่ฉันทำเพราะรู้สึกว่าต้องช่วยทุกคน', need:'คุณดูแลคนอื่นได้โดยไม่ต้องละเลยความต้องการของตัวเอง', step:'เลือกสิ่งที่มีความหมายกับคุณจริง ๆ และแบ่งแรงไว้ให้ตัวเองด้วย' }
    };
    return voices[parseInt(num, 10)] || voices[9];
  }

  function renderTopicShortSection(res, reading) {
    var pred = res.topicPred || {};
    var frame = reading && reading.frame ? reading.frame : null;
    var rabbitNum = parseInt(res.R4, 10) || 9;
    var voice = rabbitSubconsciousVoice(rabbitNum);
    var topic = (res.categoryName || 'เรื่องที่เลือก') + (res.subTopicName ? ' · ' + res.subTopicName : '');
    var nameSignal = res.nameRes && res.nameRes.prediction ? res.nameRes.prediction.desc : '';
    var weekdaySignal = res.birthWeekday && (res.birthWeekday.core || res.birthWeekday.strength) || '';
    var elementSignal = res.element && (res.element.story || res.element.good) || '';
    var focusText = frame && frame.focus ? frame.focus : (pred.answer || pred.easy || 'ค่อย ๆ มองสถานการณ์จริงและสิ่งที่สำคัญกับคุณ');
    var questionText = frame && frame.question ? frame.question : 'อะไรคือสิ่งที่คุณต้องการและให้ความสำคัญที่สุดในเรื่องนี้';
    var lookText = frame && frame.look ? frame.look : 'สังเกตข้อมูลจริง การกระทำของคนที่เกี่ยวข้อง และความรู้สึกของตัวเอง';
    var h = sectionTilesHtml(res, res.R4, res.rabbit, res.element, res.relation, '🐇 ภาพรวมคำทำนาย');
    h += '<div class="pred-block subconscious-shared-voice" style="background:#fff7ed;border-color:#fed7aa;border-left:5px solid #ea580c;">';
    h += '<h4 style="color:#9a3412;">🎯 ภาพรวมเรื่อง' + topic + ' · เสียงสะท้อนจากใจคุณ</h4>';
    h += '<div class="pred-section-item"><b>💗 ภาพที่ใจอาจกำลังสะท้อน:</b><br/>' + voice.core + ' เมื่อมองเรื่อง' + topic + ' ลองใช้สิ่งนี้เป็นมุมหนึ่งในการทำความเข้าใจตัวเอง ไม่ใช่ข้อสรุปตายตัว</div>';
    h += '<div class="pred-section-item"><b>🔮 แนวโน้มของเรื่องที่เลือก:</b><br/>' + focusText + '</div>';
    h += '<div class="pred-section-item"><b>🫶 สิ่งที่ใจอาจกำลังกังวลหรือถามหา:</b><br/>' + voice.worry + ' ลองเชื่อมโยงกับคำถามนี้อย่างอ่อนโยน: ' + questionText + '</div>';
    h += '<div class="pred-section-item"><b>🔔 สิ่งที่อยากชวนให้สังเกต:</b><br/>' + lookText + ' ลองสังเกตทั้งเหตุการณ์จริงและความรู้สึกของคุณ โดยไม่ต้องรีบตัดสินตัวเอง</div>';
    h += '<div class="pred-section-item"><b>🧭 ก้าวเล็ก ๆ ที่ดูแลใจตัวเองได้:</b><br/>' + voice.need + ' ' + voice.step + '</div>';
    h += '</div>';
    return h;
  }

  function renderTopicMonthSection(res) {
    var topicLabel = 'เรื่อง' + res.categoryName + (res.subTopicName ? ' (' + res.subTopicName + ')' : '');
    var h = sectionTilesHtml(res, res.R4, res.rabbit, res.element, res.relation, '🐇 ภาพรวมคำทำนาย');
    h += monthTrendHtml(res.monthPredictions, '#eef2ff', '#c7d2fe', '#3730a3', '📅 ' + topicLabel + ' · 3 เดือน', '');
    return h;
  }

  // ---------- บล็อกพื้นดวงตามโหรกระต่าย ----------
  function baseChartHtml(res, expanded) {
    if (!res || !res.baseDeep) return '';
    var b = res.baseDeep;
    var code = res.baseCode;
    var rabbit = res.baseRabbit || Engine.RABBITS[code];
    var elem = res.baseElement || Engine.getElement(code);
    var h = '<div class="pred-block" style="background:#f0fdf4; border-color:#bbf7d0; border-left:5px solid #15803d;">';
    h += '<h4 style="color:#166534;">\u{1F407} พื้นดวงตามโหรกระต่าย</h4>';


    h += '<div class="pred-section-item"><b>' + b.title + ':</b><br/>' + b.core + '</div>';
    h += '<div class="pred-section-item"><b>\u{1FA9E} ตัวตนที่แท้จริง:</b><br/>' + b.self + '</div>';

    h += '<div class="dd-grid" style="margin-top:8px;">' +
      kvBox('\u{1F381} พรสวรรค์ติดตัว', 'dd-do', b.gift) +
      kvBox('\u{1F573}\u{FE0F} สิ่งที่อาจมองข้ามที่เจ้าตัวมองไม่เห็น', 'dd-dont', b.blind) +
      '</div>';

    h += '<div class="pred-section-item"><b>\u{1F465} บทบาทต่อคนรอบข้าง:</b><br/>' + b.social + '</div>';

    h += '<span class="mini-h">\u{1F50E} พื้นดวงนี้ส่งผลกับ 4 ด้านของชีวิตอย่างไร</span>';
    h += '<div class="mth3">' +
      '<div class="mth"><b>\u{1F4BC} ด้านการงาน</b>' + b.work + '</div>' +
      '<div class="mth"><b>\u{1F4B0} ด้านการเงิน</b>' + b.money + '</div>' +
      '<div class="mth"><b>\u{2764}\u{FE0F} ด้านความรัก</b>' + b.love + '</div>' +
      '<div class="mth"><b>\u{1FA7A} ด้านสุขภาพ</b>' + b.health + '</div>' +
      '</div>';

    h += '<span class="mini-h">\u{1F9ED} บทเรียน · จุดเปลี่ยน · จังหวะชีวิต</span>';
    h += '<div class="pred-section-item"><b>\u{1FA9C} บทเรียนหลักของพื้นดวงนี้:</b><br/>' + b.lesson + '</div>';
    h += '<div class="pred-section-item"><b>\u{1F500} จุดเปลี่ยนสำคัญของชีวิต:</b><br/>' + b.turn + '</div>';
    h += '<div class="pred-section-item"><b>\u{23F3} จังหวะชีวิต:</b><br/>' + b.timing + '</div>';

    h += '<span class="mini-h">\u{1F9ED} แนวทางใช้พื้นดวงให้เป็นประโยชน์</span>' + doDontHtml(b.do, b.dont);
    h += '<span class="mini-h">\u{1F5FA}\u{FE0F} แผนลงมือ 3 ขั้นตามพื้นดวง</span>' + stepsHtml(b.plan, '#15803d');
    h += luckyChipsHtml(b.lucky);
    h += chantBoxHtml(b.chant, 'คาถาประจำพื้นดวง');
    h += '<div class="role-box" style="background:#f0fdf4; border-color:#bbf7d0; color:#166534;"><b>\u{1F4AC} คำยืนยันของพื้นดวงนี้:</b> ' + b.affirmation + '</div>';
    if (b.questions && b.questions.length) {
      h += '<span class="mini-h">\u{2753} คำถามสำรวจพื้นดวงของตัวเอง</span>';
      h += '<div class="pred-section-item">' + listHtml(b.questions) + '</div>';
    }
    return h + '</div>';
  }

  function kvBox(title, cls, text) {
    return '<div class="dd-box ' + cls + '"><b>' + title + '</b><ul><li>' + text + '</li></ul></div>';
  }

  function ascendantHtml(res, opts) {
    if (res && res.unavailableNoBirthTime) return '<div class="pred-block"><b>🌅 ไม่สามารถคำนวณลัคนาราศีได้</b><br/>ต้องระบุเวลาเกิดก่อน จึงจะคำนวณส่วนที่ใช้เวลาเกิดได้</div>';
    var noChant = !!(opts && opts.noChant);
    var noLucky = !!(opts && opts.noLucky);
    if (!res || !res.ascendant) return '';
    var a = res.ascendant;
    var s = a.sign;
    var num = res.ascNum;
    var rabbit = res.ascRabbit || Engine.RABBITS[num];
    var elem = res.ascElement || Engine.getElement(num);
    var d = res.ascDeep;
    var inn = res.ascInnerDeep;
    var face = res.ascFaceDeep;
    var weekday = res.birthWeekday || {};
    var compactMain = window.RABBITASTRO_ADMIN_MODE !== true;
    var weekdayCore = weekday.core ? ' พลังของคนเกิดวัน' + weekday.name + ' ช่วยเสริมให้คุณ' + weekday.core : '';
    var weekdayStrength = weekday.strength ? ' จุดแข็งจากวันเกิดคือ' + weekday.strength : '';
    var weekdayShadow = weekday.shadow ? ' อีกด้านที่ควรระวังคือ' + weekday.shadow : '';

    var h = '<div class="pred-block" style="background:#f0f9ff; border-color:#bae6fd; border-left:5px solid #0369a1;">';
    h += '<div class="pred-section-item"><b>✨ ลัคนาราศี:</b><br/>' +
      '<b style="font-size:14px;">ราศี' + s.name + ' ' + s.symbol + '</b></div>';
    h += '<div class="pred-section-item"><b>🪞 ลัคนาราศีนี้เป็นอย่างไร:</b><br/>' + s.trait + weekdayCore + '</div>';
    if (d) {
      // ผสมพลังวันเกิดเข้ากับจุดแข็งและจุดที่ควรระวังของลัคนา
      h += '<div class="dd-grid">' +
        kvBox('💪 จุดแข็งที่ลัคนานี้มอบให้', 'dd-do', d.strength + weekdayStrength) +
        kvBox('⚠️ จุดที่ต้องระวัง', 'dd-dont', d.watch + weekdayShadow) +
        '</div>';

      // คงไว้เฉพาะสังคมและจังหวะเวลา ตามที่ผู้ใช้ต้องการ
      h += '<span class="mini-h">👥 สังคมและคนรอบข้าง · ⏳ จังหวะเวลาที่ลัคนานี้เด่น</span>';
      h += '<div class="mth3">' +
        '<div class="mth"><b>👥 สังคมและคนรอบข้าง</b>' + d.people + '</div>' +
        '<div class="mth"><b>⏳ จังหวะเวลาที่ลัคนานี้เด่น</b>' + d.timing + '</div>' +
        '</div>';
    }

    if (compactMain) {
    // สรุปเสียงในใจให้เหลือใจความเดียว ลดข้อความซ้ำและอ่านได้เร็วขึ้น
    if (inn) {
      h += '<div class="pred-section-item"><b>🎭 สิ่งที่ใจต้องการ:</b><br/>' +
        (inn.need || inn.drive || 'ลองสังเกตความต้องการของตัวเองในช่วงนี้') + '</div>';
    }
    } else {
    // ── เสียงในใจ
    if (inn) {
      h += '<span class="mini-h">🎭 เสียงในใจของลัคนา · ' + (res.ascInnerRabbit ? res.ascInnerRabbit.name : '') + '</span>';
      h += '<div class="pred-section-item"><b>🚀 แรงขับลึก:</b><br/>' + inn.drive + '</div>';
      h += '<div class="pred-section-item"><b>🤫 เสียงที่พูดกับตัวเองบ่อยที่สุด:</b><br/>' + inn.whisper + '</div>';
      h += '<div class="pred-section-item"><b>😰 สิ่งที่กลัวที่สุดในใจ:</b><br/>' + inn.fear + '</div>';
      h += '<div class="pred-section-item"><b>🫶 สิ่งที่ต้องการจริง ๆ:</b><br/>' + inn.need + '</div>';
      h += '<div class="pred-section-item"><b>📣 เสียงนี้จะดังที่สุดเมื่อ:</b><br/>' + inn.when + '</div>';
    }
    }

    if (d) {
      // ── สิ่งที่ควรทำ / สิ่งที่ควรเลี่ยง
      // แสดงเฉพาะคำแนะนำที่ไม่ซ้ำกับคำทำนายส่วนอื่นของลัคนา
      var ascDoList = (d.do || []).slice();
      var ascDontList = (d.dont || []).slice();
      if (weekday.advice) ascDoList.push('คำแนะนำเพิ่มเติม: ' + weekday.advice);
      var ascOtherPredictionText = [
        d.strength, d.watch, d.people, d.timing,
        inn && inn.drive, inn && inn.whisper, inn && inn.fear, inn && inn.need, inn && inn.when
      ].filter(Boolean).map(function(v) { return String(v).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); });
      function ascAdviceNorm(value) {
        return String(value || '').toLowerCase()
          .replace(/<[^>]*>/g, ' ')
          .replace(/[\sๆ.,!?;:()“”‘’"'“”ฯ๚–-]/g, '')
          .trim();
      }
      function ascAdviceIsDuplicate(value, priorValues) {
        var norm = ascAdviceNorm(value);
        if (!norm) return true;
        return priorValues.some(function(prior) {
          var other = ascAdviceNorm(prior);
          if (!other) return false;
          if (norm === other) return true;
          // ตรวจข้อความที่แทบเหมือนกัน โดยไม่ตัดคำแนะนำสั้น ๆ ที่มีความหมายต่างกัน
          return Math.min(norm.length, other.length) >= 24 &&
            (norm.indexOf(other) >= 0 || other.indexOf(norm) >= 0);
        });
      }
      var usedAscAdvice = ascOtherPredictionText.slice();
      ascDoList = ascDoList.filter(function(item) {
        if (ascAdviceIsDuplicate(item, usedAscAdvice)) return false;
        usedAscAdvice.push(item);
        return true;
      }).slice(0, 5);
      ascDontList = ascDontList.filter(function(item) {
        if (ascAdviceIsDuplicate(item, usedAscAdvice)) return false;
        usedAscAdvice.push(item);
        return true;
      }).slice(0, 5);
      if (compactMain) {
      h += '<span class="mini-h">🧭 คำแนะนำสั้น ๆ</span>' +
        '<div class="pred-section-item"><b>ควรทำ:</b> ' + (ascDoList.slice(0, 2).join(' · ') || 'ค่อย ๆ ทำตามเป้าหมาย') +
        '<br/><b>ควรเลี่ยง:</b> ' + (ascDontList.slice(0, 2).join(' · ') || 'อย่ารีบตัดสินใจ') + '</div>';

      // แสดงเฉพาะสัญลักษณ์มงคลที่จำเป็น ลดส่วนข้อความที่ซ้ำกับคำทำนายหลัก
      if (!noLucky) h += luckyChipsHtml(d.lucky);
      if (!noChant) h += chantBoxHtml(d.chant, 'คาถาประจำลัคนา');
      } else {
      h += '<span class="mini-h">🧭 สิ่งที่ควรทำและสิ่งที่ควรเลี่ยงตามลัคนานี้</span>' +
        (ascDoList.length || ascDontList.length ? doDontHtml(ascDoList, ascDontList) : '<div class="pred-section-item">คำแนะนำของลัคนานี้มีเนื้อหาซ้ำกับคำทำนายส่วนอื่น จึงไม่แสดงซ้ำ</div>');

      // ── มงคล
      if (!noLucky) h += luckyChipsHtml(d.lucky);
      if (!noChant) h += chantBoxHtml(d.chant, 'คาถาประจำลัคนา');
      h += '<div class="role-box" style="background:#ecfeff; border-color:#a5f3fc; color:#155e75;"><b>💬 คำยืนยันของลัคนานี้:</b> ' + d.affirmation + '</div>';

      // ── คำถามสำรวจตัวเอง
      if (d.questions && d.questions.length) {
        h += '<span class="mini-h">❓ คำถามสำรวจจิตสำนึกของตัวเอง (ตอบกับตัวเองตามจริง)</span>';
        h += '<div class="pred-section-item">' + listHtml(d.questions) + '</div>';
      }
      }
    }

    var ascRabbitName = rabbit && rabbit.name ? rabbit.name : 'พื้นดวงกระต่าย';
    return h + '</div>';
  }

  function monthTrendHtml(list, bg, border, hcolor, title, note) {
    if (!list || !list.length) return '';
    var html = '<div class="pred-block" style="background:' + (bg || '#f0fff4') + '; border-color:' + (border || '#c6f6d5') + '; margin-top:16px;">' +
      '<h4 style="color:' + (hcolor || '#22543d') + ';">' + (title || '📅 แนวโน้มดวงชะตารายเดือน (3 เดือนถัดไป)') + '</h4>' +
      (note ? '<div class="pred-section-item" style="margin-top:2px;">' + note + '</div>' : '') +
      '<div class="month-grid">';
    list.forEach(function (m, idx) {
      html += '<div class="month-card">' +
        '<div class="month-header"><span class="month-name">เดือนที่ ' + (idx + 1) + ': ' + m.monthName + '</span>' +
        '</div>' +
        '<div style="font-size:13px; font-weight:700; color:#2d3748; margin-bottom:4px;">🐇 พฤติกรรม: ' + m.rabbit.name + ' ' + elementTag(m.element) + '</div>' +
        (m.keyword ? '<div style="font-size:12px; font-weight:700; color:#5b21b6; margin-bottom:4px;">🔑 ' + m.keyword + ' (' + m.rabbitShort + ')</div>' : '') +
        '<div style="font-size:12.5px; color:#4a5568;"><b>ภาพรวม:</b> ' + m.prediction + '</div>' +
        (m.advice ? '<div style="font-size:12.5px; color:#22543d; margin-top:4px;"><b>แนวทาง:</b> ' + m.advice + '</div>' : '') +
        (m.rabbitTiming ? '<div style="font-size:12px; color:#718096; margin-top:4px;"><b>จังหวะเวลา:</b> ' + m.rabbitTiming + '</div>' : '') +
        '</div>';
    });
    html += '</div></div>';
    return html;
  }

  // อ่านชั้นจิตใจจาก Matrix Destiny เพื่อเปิดคำทำนายด้วยความเข้าใจตัวตนภายใน
  // เป็นการตีความเชิงสัญลักษณ์ ไม่ใช่การวินิจฉัยหรือการยืนยันสภาพจิตใจ
  function getMatrixNarrative(inputData, context) {
    try {
      var engine = window.RABBITASTRO_MATRIX_OF_DESTINY;
      if (!engine || !inputData || typeof engine.calculate !== 'function' || typeof engine.getArcana !== 'function') return '';
      var chart = engine.calculate(inputData.bDay, inputData.bMonth, inputData.bYear);
      var p = chart.points || {}, get = engine.getArcana;
      var arc = {
        self:get(p.A), gift:get(p.B), expression:get(p.C), lesson:get(p.D),
        center:get(p.E), path:get(p.personalPurpose), love:get(p.love), money:get(p.money)
      };
      var pick = function (x, key, fallback) { return x && x[key] || fallback || ''; };
      var outer = 'ภาพที่คนอื่นอาจสัมผัสได้: คุณมีแนวโน้มแสดงออกผ่านพลังของ ' +
        pick(arc.expression, 'gift', 'การปรับตัวและตอบสนองต่อสิ่งรอบตัว') +
        ' แต่ภาพที่คนอื่นเห็นอาจไม่ใช่ทั้งหมดของโลกภายใน';
      var aware = 'ภาพที่คุณอาจรับรู้เกี่ยวกับตัวเอง: พื้นฐานภายในมีด้านของ ' +
        pick(arc.self, 'theme', 'การเรียนรู้และค้นหาความหมาย') +
        ' พร้อมศักยภาพอย่าง ' + pick(arc.gift, 'gift', 'ความสามารถในการเติบโตจากประสบการณ์') +
        ' ซึ่งคุณอาจมองข้ามไปในวันที่เหนื่อยล้า';
      var center = arc.center || {};
      var inner = 'ความเชื่อและแรงขับที่ซ่อนอยู่: ' +
        pick(center, 'hiddenBelief', pick(center, 'shadow', 'ความกลัวหรือความคาดหวังที่แบกไว้')) +
        ' รูปแบบที่อาจเกิดขึ้นเมื่อเผชิญความไม่มั่นคงคือ ' +
        pick(center, 'subconsciousPattern', 'การใช้วิธีปกป้องตัวเองแบบเดิมโดยไม่ทันสังเกต') +
        ' ขณะที่ความต้องการลึก ๆ อาจเป็น ' +
        pick(center, 'hiddenNeed', 'การได้รับความเข้าใจและพื้นที่ปลอดภัย');
      var reflection = 'ลองถามตัวเองว่า “' +
        pick(center, 'reflectionPrompt', 'ฉันกำลังต้องการอะไรจริง ๆ และมีความกลัวใดกำลังมีอิทธิพลต่อการเลือกของฉัน?') +
        '” จากนั้นค่อย ๆ ' +
        pick(center, 'integrationGuidance', 'รับฟังความรู้สึกและเลือกสิ่งที่สอดคล้องกับคุณค่าของตัวเอง') +
        ' ทั้งหมดนี้เป็นกรอบสะท้อนตนเองจากสัญลักษณ์ ไม่ใช่ข้อสรุปหรือการวินิจฉัยสภาพจิตใจ';
      var coreText = 'ตัวตนที่คนอื่นมองเห็น — ' + outer + ' | ' +
        'ตัวตนที่คุณรับรู้ — ' + aware + ' | ' +
        'โลกภายในและจิตใต้สำนึก — ' + inner + ' | ' + reflection;
      if (context === 'person') {
        coreText += ' บทเรียนที่อาจช่วยให้เข้าใจตัวเองมากขึ้นคือ ' +
          pick(arc.lesson, 'guidance', 'ให้พื้นที่กับความต้องการของตัวเอง') +
          ' และทิศทางชีวิตอาจชวนให้คุณ ' +
          pick(arc.path, 'gift', 'เลือกสิ่งที่สอดคล้องกับคุณค่าภายใน') +
          ' คุณไม่จำเป็นต้องเปลี่ยนทุกอย่างในครั้งเดียว';
        return coreText;
      }
      if (context === 'oreguram') {
        return coreText + ' เมื่อนำมาเชื่อมกับคำถามครั้งนี้ ลองแยกความต้องการจริงออกจากความกลัวและแรงกดดันรอบตัวก่อนเลือกทางเดิน';
      }
      if (context === 'tarotRune') {
        return coreText + ' ไพ่และรูนเป็นอีกมุมหนึ่งที่ช่วยสะท้อนสถานการณ์ ไม่ได้มีไว้ตัดสินคุณ แต่ช่วยให้เห็นความรู้สึกและทางเลือกชัดขึ้น';
      }
      return '';
    } catch (e) {
      console.warn('Matrix narrative skipped:', e);
      return '';
    }
  }

  // คำนวณอายุเต็มจากวันเกิดเทียบกับวันที่ใช้งานจริง แล้วอ่านวงจร Matrix ทีละช่วง 10 ปี
  function renderMatrixAgeDecades(inputData) {
    try {
      var engine = window.RABBITASTRO_MATRIX_OF_DESTINY;
      if (!engine || typeof engine.calculate !== 'function' || typeof engine.getAgeDecadeHighlights !== 'function') return '';
      var day = Number(inputData && inputData.bDay), month = Number(inputData && inputData.bMonth), year = Number(inputData && inputData.bYear);
      var birth = new Date(year, month - 1, day);
      if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year) ||
          birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day) return '';
      var today = new Date();
      var age = today.getFullYear() - year;
      if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age--;
      if (age < 0) return '';
      var chart = engine.calculate(day, month, year);
      var startDecade = age >= 80 ? 70 : Math.floor(age / 10) * 10;
      var rows = [];
      function fmt(n) { return Number(n.toFixed(2)).toString(); }
      function periodLabel(period) { return fmt(period.ageStart) + '–' + fmt(period.ageEnd) + ' ปี'; }
      for (var decade = startDecade; decade < 80; decade += 10) {
        var result = engine.getAgeDecadeHighlights(chart.ageCycle, decade);
        if (!result || !result.best || !result.worst) continue;
        var bestArc = engine.getArcana(result.best.value) || {};
        var cautionArc = engine.getArcana(result.worst.value) || {};
        rows.push(
          '<div class="matrix-age-decade" style="margin-top:10px;padding:10px;border:1px solid var(--border-color,#e5e7eb);border-radius:10px;">' +
            '<b>ช่วงอายุ ' + decade + '–' + (decade + 10) + ' ปี</b>' +
            '<div style="margin-top:6px;"><b>☀️ ช่วงที่เกื้อหนุน:</b> ' + periodLabel(result.best) + ' — ' +
              escapeHTML(bestArc.gift || bestArc.theme || 'เป็นจังหวะที่เหมาะกับการต่อยอดศักยภาพของตัวเอง') + '</div>' +
            '<div style="margin-top:5px;"><b>🌿 ช่วงที่ควรใส่ใจ:</b> ' + periodLabel(result.worst) + ' — ' +
              escapeHTML(cautionArc.shadow || cautionArc.guidance || 'เป็นจังหวะที่ควรดูแลความกดดันและทบทวนทางเลือก') + '</div>' +
          '</div>'
        );
      }
      if (!rows.length) return '';
      return '<div class="matrix-age-cycle" style="margin-top:12px;"><b>จังหวะชีวิตในแต่ละ 10 ปี</b>' +
        '<div style="font-size:12px;color:var(--text-muted);margin-top:3px;">คำนวณจากวันเกิดและอายุปัจจุบัน โดยเลือกช่วงย่อยที่เด่นและช่วงที่ควรใส่ใจจากวงจร Matrix Destiny</div>' +
        rows.join('') +
        '<div style="font-size:11px;color:var(--text-muted);margin-top:8px;">เป็นการตีความเชิงสัญลักษณ์เพื่อทบทวนตัวเอง ไม่ใช่การรับประกันเหตุการณ์หรือคำทำนายว่าช่วงใดจะดีหรือร้ายแน่นอน</div></div>';
    } catch (e) {
      console.warn('Matrix age decades skipped:', e);
      return '';
    }
  }

  // แยก Matrix ตามหัวข้อความหมาย แล้วแทรกเป็นส่วนย่อยในคำทำนายเดิม
  // ไม่ตัดข้อความตามจำนวนคำ และไม่สร้างแผง Matrix แยกจากศาสตร์หลัก
  function matrixNarrativeCards(inputData, context) {
    var insight = getMatrixNarrative(inputData, context);
    if (!insight) return '';
    var labels = ['ตัวตนที่คนอื่นมองเห็น','ตัวตนที่คุณรับรู้','โลกภายในและจิตใต้สำนึก','สิ่งที่ชวนให้กลับมาดูอีกครั้ง'];
    var parts = insight.split(/\s\|\s/).map(function(part) { return part.trim(); }).filter(Boolean);
    return parts.map(function(part, index) {
      var label = labels[index] || 'มุมที่อยากชวนให้สังเกต';
      var colon = part.indexOf(':');
      var body = colon >= 0 ? part.slice(colon + 1).trim() : part;
      var ageMarkup = index === 3 && context === 'person' ? renderMatrixAgeDecades(inputData) : '';
      return '<div class="pred-section-item matrix-inline-insight"><b>' + label + '</b><div>' + escapeHTML(body) + '</div>' + ageMarkup + '</div>';
    }).join('');
  }

  function renderTarotRuneSection(res, inputData) {
    var birth=res.birthCard||{}, dailyCard=res.dailyCard||res.eventCard||{};
    var rune=res.rune||[], dailyRune=res.dailyRune||[];
    var element=res.element||{}, dailyElement=res.dailyElement||{};
    var personalRabbit=res.rabbitFusionRabbit||{}, dailyRabbit=res.dailyRabbitFusionRabbit||{};
    var birthName=birth.name||'-', dailyCardName=dailyCard.name||'-';
    var birthMeaning=(Engine&&typeof Engine.tarotSelfMeaning==='function'?Engine.tarotSelfMeaning(birth,'personal'):'')||birth.meaning||'';
    var dailyCardMeaning=(Engine&&typeof Engine.tarotSelfMeaning==='function'?Engine.tarotSelfMeaning(dailyCard,'daily'):'')||dailyCard.meaning||'';
    var runeMeaning=(Engine&&typeof Engine.runeSelfMeaning==='function'?Engine.runeSelfMeaning(rune):'')||(rune[2]||'');
    var dailyMeaning=(Engine&&typeof Engine.runeSelfMeaning==='function'?Engine.runeSelfMeaning(dailyRune):'')||(dailyRune[2]||'');
    var personalCrystal=res.personalCrystal||{}, dailyCrystal=res.dailyCrystalDate||{};
    var personalPrediction=personalRabbit.desc||personalRabbit.short||'พื้นฐานของคุณมีทั้งจุดแข็งและจังหวะที่ควรค่อย ๆ เรียนรู้ ใช้ประสบการณ์ที่ผ่านมาเป็นแนวทางและเลือกสิ่งที่เหมาะกับตัวเอง';
    var dailyPrediction=dailyRabbit.desc||dailyRabbit.short||'สถานการณ์ในช่วงนี้ยังเปลี่ยนแปลงได้ ลองดูข้อเท็จจริงและค่อย ๆ เลือกก้าวที่เหมาะสม';
    var personalStrength=element.good||'คุณมีความสามารถในการเรียนรู้และปรับตัวจากประสบการณ์';
    var personalCaution=element.bad||'ระวังการกดดันตัวเองหรือรีบตัดสินใจในช่วงที่ข้อมูลยังไม่ครบ';
    var todayStrength=dailyElement.element&&dailyElement.element.good||'ค่อย ๆ จัดลำดับเรื่องสำคัญและใช้จุดแข็งของตัวเองให้เหมาะกับสถานการณ์';
    var todayCaution=dailyElement.element&&dailyElement.element.bad||'อย่ารับภาระมากเกินไป และตรวจสอบรายละเอียดก่อนตัดสินใจ';
    var esc=typeof escapeHTML==='function'?escapeHTML:function(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
    var h='';
    h+='<div class="pred-block" style="background:#fff7ed;border-color:#fed7aa;border-left:5px solid #ea580c;">';
    h+='<h4 style="color:#9a3412;">🪞 คำทำนายประจำตัว · ไพ่ + '+(res.rune?'รูน + ':'')+'คริสตัล</h4>';
    h+='<div class="pred-section-item"><b>🃏 ไพ่ประจำตัว: '+esc(birthName)+'</b><br/>'+esc(birthMeaning)+'</div>';
    if(res.rune) h+='<div class="pred-section-item"><b>ᚠ รูนประจำตัว: '+esc(rune[0]||'')+' '+esc(rune[1]||'')+'</b><br/>'+esc(runeMeaning)+'</div>';
    h+='<div class="pred-section-item"><b>💎 คริสตัลประจำตัว: '+esc(personalCrystal.name||'-')+'</b><br/>'+esc(personalCrystal.healing||'')+'</div>';
    h+='<div class="pred-section-item"><b>🐇 พื้นฐานของคุณ</b><br/>'+esc(personalPrediction)+'</div>';
    h+='<div class="pred-section-item"><b>✨ จุดแข็งที่ส่งเสริมคุณ</b><br/>'+esc(personalStrength)+'</div>';
    h+='<div class="pred-section-item"><b>🌱 สิ่งที่ควรใส่ใจ</b><br/>'+esc(personalCaution)+'</div>';
    h+='</div>';

    h+='<div class="pred-block" style="background:#ecfeff;border-color:#a5f3fc;border-left:5px solid #0891b2;">';
    h+='<h4 style="color:#0e7490;">☀️ คำทำนายประจำวัน · ไพ่ + รูน + คริสตัล</h4>';
    h+='<div class="pred-section-item"><b>🃏 ไพ่ประจำวัน: '+esc(dailyCardName)+'</b><br/>'+esc(dailyCardMeaning)+'</div>';
    h+='<div class="pred-section-item"><b>ᚠ รูนประจำวัน: '+esc(dailyRune[0]||'-')+' '+esc(dailyRune[1]||'')+'</b><br/>'+esc(dailyMeaning)+'</div>';
    h+='<div class="pred-section-item"><b>💎 คริสตัลประจำวัน: '+esc(dailyCrystal.name||'-')+'</b><br/>'+esc(dailyCrystal.healing||'')+'</div>';
    h+='<div class="pred-section-item"><b>🌤️ จังหวะของวันนี้</b><br/>'+esc(dailyPrediction)+'</div>';
    h+='<div class="pred-section-item"><b>💪 สิ่งที่ช่วยให้วันนี้เดินหน้า</b><br/>'+esc(todayStrength)+'</div>';
    h+='<div class="pred-section-item"><b>🍃 เรื่องที่ควรดูแลเป็นพิเศษ</b><br/>'+esc(todayCaution)+'</div>';
    h+='</div>';

    // Render คำแนะนำภาพรวมในรูปแบบชวนสำรวจตัวเองอย่างอ่อนโยน
    h+='<div class="pred-block" style="background:#faf5ff;border-color:#ddd6fe;border-left:5px solid #8b5cf6;">';
    h+='<h4 style="color:#6d28d9;">🔮 คำแนะนำภาพรวม</h4>';
    h+='<div class="pred-section-item"><b>🌙 สิ่งที่ชวนให้ลองสังเกต</b><br/>'+(res.rune?'ไพ่ รูน และคริสตัลประจำตัว':'ไพ่และคริสตัลประจำตัว')+'สะท้อนมุมหนึ่งของตัวคุณ ส่วนสัญลักษณ์ประจำวันชวนให้กลับมามองสิ่งที่กำลังเกิดขึ้น ลองดูว่าความหมายใดตรงกับประสบการณ์ของคุณในช่วงนี้ โดยไม่จำเป็นต้องรู้สึกหรือเป็นไปตามคำทำนายทุกข้อ</div>';
    h+='<div class="pred-section-item"><b>🤍 ลองถามใจตัวเอง</b><br/>ตอนนี้อะไรสำคัญกับฉันที่สุด? มีความต้องการอะไรที่ฉันยังไม่ได้รับฟัง? และมีเรื่องไหนที่ฉันอยากให้เวลากับตัวเองมากขึ้น?</div>';
    h+='<div class="pred-section-item"><b>🍃 ก้าวเล็ก ๆ ที่อยากชวนให้ลอง</b><br/>เลือกดูแลตัวเองสักหนึ่งเรื่องในวันนี้ อาจเป็นการพัก การพูดความต้องการอย่างตรงไปตรงมา หรือค่อย ๆ จัดการสิ่งที่อยู่ตรงหน้า ในแบบที่ไม่กดดันตัวเองเกินไป</div>';
    h+='<div class="pred-section-item" style="font-size:12px;color:var(--text-muted);">ใช้คำแนะนำนี้เป็นพื้นที่ทบทวนใจ เลือกเก็บเฉพาะสิ่งที่สอดคล้องกับความรู้สึกและประสบการณ์จริงของคุณ</div>';
    h+='</div>';

    if (window.RABBITASTRO_ADMIN_MODE === true) {
      h+='<div class="pred-block" style="background:#fdf4ff;border-color:#e9d5ff;border-left:5px solid #a855f7;">';
      h+='<h4 style="color:#7e22ce;">🔮 คำทำนายเชื่อมโยงไพ่ รูน และคริสตัล · รายละเอียดสำหรับ Admin</h4>';
      h+='<div class="pred-section-item"><b>1. พื้นฐานและแนวโน้มส่วนตัว</b><br/>ไพ่ประจำตัว '+esc(birthName)+' สะท้อนประเด็นหลักของพื้นฐานชีวิตผ่านความหมายว่า '+esc(birthMeaning||'ยังไม่มีคำอธิบายไพ่ประจำตัว')+(res.rune?' ส่วนรูนประจำตัว '+esc(rune[0]||'')+' '+esc(rune[1]||'')+' เพิ่มมุมมองเรื่อง '+esc(runeMeaning||'ไม่มีข้อมูลรูนประจำตัว'): '')+'. เมื่อนำมาอ่านร่วมกับคริสตัลประจำตัว ให้ใช้เป็นแนวทางพิจารณาว่าจุดแข็งและประสบการณ์เดิมจะช่วยรับมือเรื่องที่กำลังเกิดขึ้นอย่างไร</div>';
      h+='<div class="pred-section-item"><b>2. แนวโน้มของสถานการณ์ปัจจุบัน</b><br/>ไพ่ประจำวัน '+esc(dailyCardName)+' ให้ภาพของสถานการณ์ผ่านความหมายว่า '+esc(dailyCardMeaning||'ยังไม่มีคำอธิบายไพ่ประจำวัน')+' ขณะที่รูนประจำวัน '+esc(dailyRune[0]||'')+' สะท้อนประเด็นว่า '+esc(dailyMeaning||'ยังไม่มีคำอธิบายรูนประจำวัน')+'. จึงควรพิจารณาทั้งโอกาสและเงื่อนไขที่ต้องจัดการก่อนสรุปผล</div>';
      h+='<div class="pred-section-item"><b>3. สิ่งสนับสนุนและจุดที่ควรระวัง</b><br/>จุดแข็งจากธาตุประจำตัวคือ '+esc(personalStrength)+'. ส่วนข้อควรระวังคือ '+esc(personalCaution)+'. สำหรับจังหวะวันนี้ สิ่งที่ช่วยสนับสนุนคือ '+esc(todayStrength)+' และเรื่องที่ควรระวังคือ '+esc(todayCaution)+'. ใช้ข้อมูลเหล่านี้ประกอบการตัดสินใจ ไม่จำเป็นต้องเร่งทุกเรื่องพร้อมกัน</div>';
      h+='<div class="pred-section-item"><b>4. คริสตัลกับแนวทางรับมือ</b><br/>คริสตัลประจำตัว '+esc(personalCrystal.name||'-')+' มีคำแนะนำว่า '+esc(personalCrystal.healing||'')+'. คริสตัลประจำวัน '+esc(dailyCrystal.name||'-')+' มีคำแนะนำว่า '+esc(dailyCrystal.healing||'')+'. เลือกนำคำแนะนำที่เหมาะกับสถานการณ์จริงมาใช้เป็นเครื่องเตือนใจ และตรวจสอบข้อเท็จจริงควบคู่กัน</div>';
      h+='<div class="pred-section-item"><b>5. บทสรุปคำทำนาย</b><br/>'+esc(personalPrediction)+' ในระยะใกล้ '+esc(dailyPrediction)+' แนวทางที่เหมาะสมคือใช้จุดแข็งที่มี วางแผนจากข้อมูลตรงหน้า และเผื่อพื้นที่ให้สถานการณ์เปลี่ยนแปลงได้</div>';
      h+='<div class="pred-section-item" style="font-size:12px;color:var(--text-muted);">คำอ่านนี้เป็นการเชื่อมความหมายเชิงสัญลักษณ์จากไพ่ รูน ธาตุ และคริสตัล ไม่ใช่การยืนยันเหตุการณ์ล่วงหน้า</div>';
      h+='</div>';
    }
    // Admin-only Deep Talk: แยกแต่ละคำถามเป็น Render ของตัวเอง
    // ข้อความทั้งหมดมาจากผลคำนวณใน Engine โดยใช้รหัสโหรกระต่ายเดิม
    if (window.RABBITASTRO_ADMIN_MODE === true) {
      var deepTalkReadings = Array.isArray(res.deepTalkReadings) ? res.deepTalkReadings : [];
      var deepTalkTitles = {
        shadow: '🌑 ด้านมืดและความกลัวที่ซ่อนอยู่',
        mirror: '🪞 สิ่งที่คนอื่นสะท้อนกลับมา',
        values: '💎 คุณค่าที่ทำให้ชีวิตมีความหมาย',
        potential: '🔥 ศักยภาพที่ถูกความกลัวกดทับ',
        comfortZone: '🎭 เรื่องที่ฉันอาจกำลังหลอกตัวเอง'
      };
      h += '<div class="pred-block" style="background:#f5f3ff;border-color:#c4b5fd;border-left:5px solid #7c3aed;">';
      h += '<h4 style="color:#6d28d9;">🧠 Deep Talk · สำรวจตัวตนในระดับลึก</h4>';
      h += '<div class="pred-section-item">คำอ่านชุดนี้ใช้รหัสพื้นดวงและองค์ประกอบที่คำนวณได้จากโหรกระต่าย เพื่อสะท้อนมุมที่อาจมองข้าม ไม่ใช่การตัดสินตัวตนหรือฟันธงว่าคุณต้องเป็นเช่นนั้น</div>';
      h += '</div>';
      deepTalkReadings.forEach(function(item, index) {
        if (!item) return;
        var title = deepTalkTitles[item.key] || ('คำถามสำรวจตัวเองข้อที่ ' + (index + 1));
        h += '<div class="pred-block" style="background:#fff;border-color:#ddd6fe;border-left:4px solid #8b5cf6;">';
        h += '<h4 style="color:#6d28d9;">' + esc(title) + '</h4>';
        h += '<div class="pred-section-item"><b>❓ คำถาม</b><br/>' + esc(item.question || '') + '</div>';
        h += '<div class="pred-section-item"><b>🔮 คำทำนายเฉพาะบุคคลจากโหรกระต่าย</b><br/>' + esc(item.prediction || 'ยังไม่มีคำอ่านสำหรับข้อมูลชุดนี้') + '</div>';
        h += '<div class="pred-section-item" style="background:#faf5ff;border-radius:10px;padding:10px;"><b>🤍 ลองถามใจตัวเองต่อ</b><br/>' + (
          item.key === 'shadow' ? 'ความกลัวนี้มักปรากฏขึ้นในสถานการณ์แบบไหน และมีหลักฐานอะไรในปัจจุบันที่ช่วยให้คุณรับมือกับมันได้อย่างปลอดภัย?' :
          item.key === 'mirror' ? 'พฤติกรรมที่คุณเห็นในคนอื่นมีส่วนไหนที่คุณเคยทำเช่นกัน และคุณอยากเลือกตอบสนองต่อมันต่างจากเดิมอย่างไร?' :
          item.key === 'values' ? 'คุณกำลังใช้เวลาและพลังไปกับสิ่งที่สอดคล้องกับคุณค่านั้นอยู่หรือไม่ และมีอะไรที่อยากให้พื้นที่มากขึ้น?' :
          item.key === 'potential' ? 'ถ้าไม่ต้องทำให้สมบูรณ์แบบในครั้งแรก ก้าวเล็กที่สุดที่คุณกล้าลองทำในสัปดาห์นี้คืออะไร?' :
          'ความเชื่อนี้ช่วยปกป้องคุณจากอะไร และตอนนี้มันกำลังทำให้คุณพลาดโอกาสหรือความสุขแบบไหน?'
        ) + '</div>';
        h += '</div>';
      });
    }

    return h;
  }

  function renderLoveEntrantSection(res) {
    var h='<span class="card-title">👤 ลักษณะคนที่จะเข้ามา · วิเคราะห์ตามโหรกระต่าย</span>';
    if (window.RABBITASTRO_ADMIN_MODE === true) {
      h+='<div class="pred-block"><h4>🎯 สรุปให้เข้าใจทันที</h4><div class="pred-section-item">'+res.highlight+'</div></div>';
    } else {
      h+='<div class="pred-block"><h4>🎯 สรุปให้เข้าใจทันที</h4><div class="pred-section-item"><b>'+res.rabbit.name+'</b> · '+res.rabbit.short+'<br/>'+res.highlight+'</div></div>';
    }
    h+='<div class="pred-block"><h4>👤 ลักษณะคนที่จะเข้ามา</h4><div class="mth3">';
    h+='<div class="mth"><b>🎂 อายุ</b><br/>'+res.age+'</div>';
    h+='<div class="mth"><b>🧠 ลักษณะนิสัย</b><br/>'+res.personality+'</div>';
    h+='<div class="mth"><b>💼 การงาน / ฐานชีวิต</b><br/>'+res.work+'</div>';
    h+='<div class="mth"><b>👔 บุคลิก / ภาพลักษณ์</b><br/>'+res.image+'</div>';
    h+='<div class="mth"><b>📍 ช่องทางหรือจังหวะที่พบ</b><br/>'+res.meeting+'</div>';
    h+='<div class="mth"><b>❤️ รูปแบบความสัมพันธ์</b><br/>'+res.relationship+'</div>';
    h+='</div></div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) {
      h+='<div class="pred-block" style="background:#fff7ed;border-color:#fed7aa;"><h4>⚠️ ดูแลเรื่องนี้อย่างอ่อนโยน</h4><div class="pred-section-item">'+res.caution+'</div></div>';
    } else {
      h+='<div class="pred-block" style="background:#fff7ed;border-color:#fed7aa;"><h4>🐇 โหรกระต่ายเป็นแกนกลาง</h4><div class="pred-section-item">ใช้พฤติกรรมของกระต่าย '+((res.rabbitJoint.rabbit && res.rabbitJoint.rabbit.name) || 'ตามพื้นดวง')+' เป็นแกนอ่านบุคลิกและจังหวะของคนที่มีแนวโน้มเข้ามา โดยควรนำพฤติกรรมจริงและการสื่อสารมาเทียบร่วมด้วย</div><div class="pred-section-item"><b>⚠️ ดูแลเรื่องนี้อย่างอ่อนโยน:</b><br/>'+res.caution+'</div></div>';
    }
    return h;
  }

  // แปลงภาษาคำทำนายโอเรกุรัมให้อ่านง่ายในส่วนแสดงผล โดยไม่แตะสูตรคำนวณ
  function modernOreguText(text) {
    if (text == null) return '';
    return String(text)
      .replace(/เจ้าชะตา/g, 'ตัวคุณ')
      .replace(/ดวงชะตา/g, 'ภาพรวมดวง')
      .replace(/ชะตา/g, 'ดวง')
      .replace(/มีเกณฑ์/g, 'มีแนวโน้ม')
      .replace(/สมประสงค์/g, 'ได้ตามที่หวัง')
      .replace(/ลาภผลเงินทอง/g, 'เงินพิเศษและรายรับ')
      .replace(/ลาภใหญ่/g, 'เงินก้อนใหญ่')
      .replace(/บริวาร/g, 'คนในทีม')
      .replace(/มิตรและบริวาร/g, 'เพื่อนและคนรอบตัว')
      .replace(/ศัตรูคู่แข่ง/g, 'คู่แข่งหรือคนที่ไม่หวังดี')
      .replace(/นิมิตความฝัน/g, 'ความฝันและสัญญาณใจ')
      .replace(/นิมิตหมายดี/g, 'สัญญาณที่เป็นบวก')
      .replace(/อสังหาริมทรัพย์/g, 'บ้านและที่ดิน');
  }

  // แสดงคำอธิบายรหัสโหรกระต่ายร่วมของแต่ละฟีเจอร์ (renderer ใช้ภายในหน้า ไม่ผูกกับ API ของ Engine)
  function rabbitJointText(joint, featureName) {
    if (!joint || !joint.rabbit) return '';
    var r = joint.rabbit, code = joint.R4, feature = featureName || 'เรื่องที่กำลังดู';
    var map = {
      1:'ช่วงนี้เหมาะกับการเปิดทางใหม่และลงมือกับเรื่องที่สำคัญที่สุดก่อน อย่ารอให้ทุกอย่างพร้อม เพราะการเริ่มต้นเล็ก ๆ จะทำให้สถานการณ์เปิดเร็วขึ้น',
      2:'ช่วงนี้ควรฟังและสังเกตให้มากกว่าการรีบตอบ คนหรือข้อมูลที่เข้ามาจะช่วยให้คุณเห็นความจริงของสถานการณ์ชัดขึ้น',
      3:'ช่วงนี้พลังเด่นอยู่ที่การพูด การติดต่อ และการผลักดัน เรื่องที่ค้างจะมีโอกาสเดินเมื่อคุณสื่อสารความต้องการให้ชัด',
      4:'ช่วงนี้ชีวิตต้องการความเป็นระบบ เรื่องที่วางแผนและจัดลำดับไว้ดีจะค่อย ๆ มั่นคง ส่วนสิ่งที่ไม่มีโครงสร้างควรจัดใหม่ก่อนขยับต่อ',
      5:'ช่วงนี้มีโอกาสเปลี่ยนแผนหรือมีทางเลือกมากกว่าหนึ่งทาง ยิ่งยืดหยุ่นและทดลองอย่างมีสติ ยิ่งเปิดโอกาสให้ได้ทางที่เหมาะกว่าเดิม',
      6:'ช่วงนี้มีเรื่องให้รับผิดชอบหลายด้าน ต้องระวังการดูแลทุกคนจนลืมความต้องการของตัวเอง การแบ่งเวลาและตั้งขอบเขตจะทำให้เรื่องต่าง ๆ ดีขึ้น',
      7:'ช่วงนี้เหมาะกับการตรวจสอบข้อมูล คิดให้ลึก และตัดสิ่งที่ไม่ชัดออกก่อนตัดสินใจ สิ่งที่ดูดีภายนอกควรตรวจรายละเอียดให้ครบ',
      8:'ช่วงนี้เด่นเรื่องผลลัพธ์ งาน เงิน อำนาจต่อรอง และการจัดการทรัพยากร หากบริหารสิ่งที่มีอยู่เป็นระบบ มีโอกาสเห็นผลชัดขึ้น',
      9:'ช่วงนี้เป็นจังหวะสะสางเรื่องเก่า ปิดสิ่งที่หมดหน้าที่ และเตรียมพื้นที่สำหรับรอบใหม่ ยิ่งปล่อยสิ่งที่ไม่จำเป็นได้เร็ว ยิ่งเห็นทางใหม่ชัดขึ้น'
    };
    var caution = {1:'อย่ารีบจนข้ามรายละเอียดสำคัญ',2:'อย่าเก็บทุกอย่างไว้ในใจจนพลาดโอกาสพูดความจริง',3:'อย่ารับปากมากกว่าที่ทำได้',4:'อย่าพยายามควบคุมทุกอย่างจนตัวเองเหนื่อย',5:'อย่าเปลี่ยนทางเพียงเพราะกลัวความไม่แน่นอน',6:'อย่ารับภาระของคนอื่นจนกระทบชีวิตตัวเอง',7:'อย่าคิดนานจนพลาดจังหวะที่เหมาะสม',8:'อย่าให้เป้าหมายหรือเงินกลบความต้องการที่แท้จริง',9:'อย่ายึดติดกับเรื่องที่จบไปแล้วเพียงเพราะเสียดาย'};
    return '<div class="pred-block" style="background:#fff7ed;border-color:#fed7aa;border-left:5px solid #ea580c;">' +
      '<h4 style="color:#9a3412;">🐇 คำทำนายโหรกระต่ายที่เชื่อมกับ'+feature+'</h4>' +
      '<div class="pred-section-item"><b>🔮 แนวโน้มหลัก:</b><br/>'+(map[code]||r.desc||r.short||'ช่วงนี้ควรอ่านสถานการณ์จากสิ่งที่เกิดขึ้นจริงและค่อย ๆ เลือกจังหวะที่เหมาะกับตัวเอง')+'</div>' +
      '<div class="pred-section-item"><b>🌟 จุดแข็งที่ใช้ให้เต็มที่:</b><br/>'+(r.desc||r.short||'ใช้จุดแข็งของตัวเองให้สอดคล้องกับสถานการณ์และไม่ฝืนจังหวะ')+'</div>' +
      '<div class="pred-section-item"><b>⚠️ สิ่งที่ต้องระวัง:</b><br/>'+(caution[code]||'อย่าให้ความกังวลทำให้คุณมองข้ามข้อมูลจริง')+'</div>' +
      '</div>';
  }


  // ---------- CTA แอดไลน์: ชวนดูดวงต่ออย่างเป็นธรรมชาติ ----------
  function featureCtaHtml(featureKey) {
    if (window.RABBITASTRO_ADMIN_MODE === true) return "";
    var cta = {
      base: { title: '🐇 อยากรู้จักตัวเองให้ลึกกว่าคำทำนายนี้ไหม?', text: 'ถ้าอยากสำรวจพื้นดวง จุดแข็ง การงาน การเงิน ความรัก และจังหวะชีวิตแบบละเอียดขึ้น แวะมาคุยกันใน LINE ได้เลย เราช่วยอ่านต่อจากประเด็นที่คุณสนใจได้' },
      asc: { title: '🌅 อยากเห็นอีกมุมของตัวตนตัวเองไหม?', text: 'มาคุยต่อเพื่อสำรวจบุคลิก วิธีแสดงออก จุดเด่น และความสัมพันธ์กับคนรอบตัวได้ เผื่อจะช่วยให้เข้าใจตัวเองและคนอื่นชัดขึ้นอีกนิด' },
      rhd: { title: '🪞 อยากเข้าใจรูปแบบความคิดและวิธีรับมือของตัวเองไหม?', text: 'หากอยากเจาะลึกพฤติกรรมที่เกิดซ้ำ ความรู้สึกเบื้องหลัง และแนวทางรับมือที่เหมาะกับตัวเอง สามารถทักมาคุยต่อได้ตามจังหวะที่คุณพร้อม' },
      matrix: { title: '🔮 อยากสำรวจตัวตนและจังหวะชีวิตให้ลึกขึ้นไหม?', text: 'มาคุยต่อเพื่อเชื่อมมุมมอง Matrix Destiny กับรูปแบบการใช้ชีวิตตามโหรกระต่าย ทั้งตัวตนภายใน บทเรียน และช่วงวัยสำคัญได้' },
      loveEntrant: { title: '❤️ อยากดูเรื่องความรักครั้งต่อไปให้ชัดขึ้นไหม?', text: 'มาคุยต่อเรื่องคนที่มีโอกาสเข้ามา จังหวะความสัมพันธ์ และสิ่งที่ควรสังเกตได้ โดยยังให้ความสำคัญกับความรู้สึกและขอบเขตของคุณ' },
      topicShort: { title: '🎯 มีเรื่องไหนที่อยากถามต่อเป็นพิเศษไหม?', text: 'ไม่ว่าจะเป็นงาน เงิน ความรัก หรือเรื่องที่กำลังตัดสินใจ ทักมาบอกประเด็นที่ค้างใจได้ เราจะช่วยอ่านและมองรายละเอียดเพิ่มเติมไปด้วยกัน' },
      topicMonth: { title: '📅 อยากวางแผนรับมือช่วง 3 เดือนข้างหน้าไหม?', text: 'มาคุยต่อเกี่ยวกับจังหวะที่เหมาะ โอกาสที่ควรคว้า และเรื่องที่ควรเตรียมตัวในแต่ละเดือนได้ เพื่อให้คุณวางแผนได้อย่างมั่นใจขึ้น' },
      engine2: { title: '⛩️ อยากทำความรู้จักองค์เทพประจำตัวให้มากขึ้นไหม?', text: 'หากอยากรู้ความหมายขององค์เทพ สิ่งที่เชื่อมโยงกับพื้นดวง และแนวทางสักการะเพิ่มเติม แวะมาพูดคุยกันได้เลย' },
      god: { title: '⛩️ อยากทำความรู้จักองค์เทพประจำตัวให้มากขึ้นไหม?', text: 'หากอยากรู้ความหมายขององค์เทพ สิ่งที่เชื่อมโยงกับพื้นดวง และแนวทางสักการะเพิ่มเติม แวะมาพูดคุยกันได้เลย' },
      oregu: { title: '🔮 ยังมีคำถามที่อยากได้คำตอบชัดขึ้นอีกไหม?', text: 'ทักมาคุยต่อเกี่ยวกับทางเลือก โอกาส จังหวะเวลา และสิ่งที่ควรระวังได้ เผื่อจะช่วยให้คุณเห็นภาพของเรื่องนี้รอบด้านขึ้น' },
      oreguWork: { title: '💼 อยากดูทิศทางการงานต่อไหม?', text: 'มาคุยเพิ่มเติมเรื่องโอกาสเติบโต การเปลี่ยนงาน ความสัมพันธ์ในที่ทำงาน และจังหวะที่เหมาะกับการลงมือได้' },
      oreguMoney: { title: '💰 อยากดูจังหวะการเงินให้ละเอียดขึ้นไหม?', text: 'หากมีเรื่องรายรับ รายจ่าย หนี้สิน หรือการตัดสินใจทางการเงินที่กำลังกังวล สามารถทักมาสำรวจแนวโน้มและทางเลือกเพิ่มเติมได้' },
      oreguLove: { title: '❤️ อยากดูความสัมพันธ์นี้ให้ลึกขึ้นไหม?', text: 'มาคุยต่อเรื่องความรู้สึกของคนที่เกี่ยวข้อง แนวโน้มความสัมพันธ์ โอกาสพัฒนา และสิ่งที่คุณควรดูแลหัวใจตัวเองได้' },
      tarotRune: { title: '🃏 อยากเปิดไพ่และรูนเพื่อถามเรื่องที่อยู่ในใจไหม?', text: 'หากอยากถามเรื่องเฉพาะตัวหรือเปิดมุมมองเพิ่มเติมจากไพ่ รูน และสัญลักษณ์ที่เกี่ยวข้อง แวะมาคุยกันได้เลย' }
    };
    var x = cta[featureKey] || cta.topicShort;
    return '<section class="line-cta prediction-cta">' +
      '<div class="line-cta-title">' + x.title + '</div>' +
      '<div class="line-cta-text">' + x.text + '</div>' +
      '<a class="line-cta-btn" href="https://lin.ee/6Jwz5RD" target="_blank" rel="noopener noreferrer">💚 แอด LINE แล้วดูดวงต่อทันที</a>' +
      '<div class="line-cta-text" style="margin-top:7px;font-size:12px;">ไม่มีข้อผูกมัดนะคะ แวะมาคุยหรือถามรายละเอียดก่อนได้ตามสบาย</div>' +
      '</section>';
  }

  // ---------- Rabbit’s Habit Design renderer ----------
  // Renderer แยกผลคำนวณ RHD ออกจาก Rabbit Astrology และสลับบทบาทเลขสถานการณ์/วิธีรับมือตามที่กำหนด

  // กระจายบทสะท้อนจิตใต้สำนึกเข้าไปใน Engine ที่เกี่ยวข้อง โดยไม่สร้างแถบ Deep Self แยก
  function renderAdminInnerReflection(inputData, engineKey) {
    if (!window.RABBITASTRO_ADMIN_MODE || !Engine || !inputData) return '';
    var base = Engine.calcPerson(Object.assign({}, inputData, {feature:'base'})) || {};
    var asc = inputData.noBirthTime ? null : (Engine.calcPerson(Object.assign({}, inputData, {feature:'asc'})) || {});
    var d = base.baseDeep || {};
    var inner = asc && Engine.ASC_INNER ? (Engine.ASC_INNER[asc.ascInner] || {}) : {};
    var face = asc && Engine.ASC_FACE ? (Engine.ASC_FACE[asc.ascFace] || {}) : {};
    var shadow = asc && Engine.ASC_DEEP ? (Engine.ASC_DEEP[asc.ascNum] || {}) : {};
    var esc = typeof escapeHTML === 'function' ? escapeHTML : function(v) {
      return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    };
    var sections = {
      person: {
        title: '🪞 ตัวตน ความสัมพันธ์ และคุณค่าในใจ',
        items: [
          ['หน้ากากที่ใช้เพื่อให้คนอื่นยอมรับ', face.role || face.impression, 'ฉันแสดงด้านไหนให้คนอื่นเห็นเพื่อให้ได้รับการยอมรับ และมีด้านไหนที่ซ่อนไว้เพราะกลัวว่าจะไม่เป็นที่รัก?'],
          ['ความเชื่อเกี่ยวกับคุณค่าของตัวเอง', d.self || d.core, 'ฉันเผลอเชื่อหรือไม่ว่าต้องเก่ง ต้องมีประโยชน์ หรือต้องทำให้ทุกคนพอใจ จึงจะคู่ควรกับความรักและการยอมรับ?'],
          ['รูปแบบความผูกพันและความใกล้ชิด', d.love || inner.need, 'เมื่อฉันรักหรือผูกพัน ฉันกล้าเป็นตัวเองแค่ไหน ฉันสื่อสารความต้องการตรง ๆ ได้หรือยัง?']
        ],
        prompts: [
          'ฉันกำลังพยายามเป็นคนแบบไหน เพื่อให้รู้สึกว่าตัวเองมีคุณค่า?',
          'มีความต้องการอะไรที่ฉันลดทอนหรือซ่อนไว้ เพราะกลัวว่าจะเป็นภาระของคนอื่น?'
        ]
      }
    };
    var section = sections[engineKey];
    if (!section) return '';
    var out = '<div class="pred-section-item admin-inner-reflection" style="margin-top:12px;">' +
      '<b>' + section.title + '</b>' +
      '<p style="font-size:12px;color:var(--text-muted);margin:4px 0 9px;">คำถามเหล่านี้เป็นพื้นที่ให้สำรวจตัวเอง ไม่ใช่ข้อสรุปตายตัวหรือการวินิจฉัย เลือกเก็บเฉพาะสิ่งที่ตรงกับประสบการณ์จริง</p>';
    section.items.forEach(function(item) {
      out += '<div style="margin:9px 0;padding:10px;background:rgba(148,163,184,.07);border-radius:9px;">' +
        '<b>' + esc(item[0]) + '</b>' +
        (item[1] && String(item[1]).trim() ? '<p style="margin:5px 0;"><b>ภาพสะท้อนจากพื้นดวง:</b> ' + esc(item[1]) + '</p>' : '') +
        '<p style="margin:5px 0 0;"><b>ลองถามใจตัวเอง:</b> ' + esc(item[2]) + '</p></div>';
    });
    if (section.prompts.length) {
      out += '<p style="margin:9px 0 4px;"><b>คำถามชวนทบทวน</b></p><ul style="padding-left:21px;margin:4px 0;">';
      section.prompts.forEach(function(q) { out += '<li style="margin:5px 0;">' + esc(q) + '</li>'; });
      out += '</ul>';
    }
    out += '<p style="font-size:12px;color:var(--text-muted);margin:8px 0 0;">คุณไม่จำเป็นต้องเปิดแผลทุกเรื่องในคราวเดียว และไม่จำเป็นต้องให้อภัยหรือเปลี่ยนแปลงก่อนที่ตัวเองจะพร้อม</p>';
    if (inputData.noBirthTime) out += '<p style="font-size:12px;color:var(--text-muted);margin:5px 0 0;">ส่วนนี้อิงข้อมูลพื้นดวงที่คำนวณได้ โดยไม่ใช้ข้อมูลลัคนาหรือส่วนที่ต้องอาศัยเวลาเกิด</p>';
    return out + '</div>';
  }

  function renderRHDSection(res, featureKey, inputData) {
    if (!Engine || !Engine.RHD || !res || featureKey !== 'rhd') return '';
    // ใช้วันที่ปัจจุบันตามเขตเวลาไทย เพื่อให้พฤติกรรมรายวันเปลี่ยนตามวันของประเทศไทย
    var now = new Date();
    var bangkokParts = {};
    try {
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(now).forEach(function(part) {
        if (part.type !== 'literal') bangkokParts[part.type] = part.value;
      });
    } catch (dateError) {}
    var rhdQueryTime = bangkokParts.year && bangkokParts.month && bangkokParts.day
      ? new Date(Number(bangkokParts.year), Number(bangkokParts.month) - 1, Number(bangkokParts.day))
      : now;

    // (1) พฤติกรรมกระต่ายพื้นฐาน: ใช้รหัสพื้นดวงเดิมจากวันเดือนปีเกิด
    var birthRabbitNumber = parseInt(res.baseCode, 10);
    if (!isFinite(birthRabbitNumber) || birthRabbitNumber < 1 || birthRabbitNumber > 9) birthRabbitNumber = 9;
    var habit = birthRabbitNumber;
    var birthRabbit = (Engine.RABBITS && Engine.RABBITS[birthRabbitNumber]) || {};

    // (2) พฤติกรรมกระต่ายประจำวัน: ใช้ผลคำนวณรายวันเดิมจากวันที่ปัจจุบัน
    var dailyRabbit = Engine.calcDailyElement(rhdQueryTime);
    var rabbitNumber = parseInt(dailyRabbit && dailyRabbit.finalNum, 10);
    if (!isFinite(rabbitNumber) || rabbitNumber < 1 || rabbitNumber > 9) rabbitNumber = 9;
    var rabbit = (Engine.RABBITS && Engine.RABBITS[rabbitNumber]) || {};
    var data = {};
    try {
      data = Engine.RHD.getCombined(rabbitNumber, habit) || {};
    } catch (e) {
      data = {};
    }

    if (!data.rabbit && typeof Engine.RHD.synthesize === 'function') {
      try { data = Engine.RHD.synthesize(rabbitNumber, habit) || data; } catch (e) {}
    }
    var legacyHabit = data.habit || (Engine.RHD.HABITS && Engine.RHD.HABITS[habit]) || {};
    var centralHabit = null;
    try {
      var predictionAdapter = window.RABBITASTRO_PREDICTION_ADAPTER;
      if (predictionAdapter && typeof predictionAdapter.getRhdHabit === 'function') centralHabit = predictionAdapter.getRhdHabit(habit);
    } catch (rhdPredictionError) {
      console.warn('Central RHD prediction unavailable; using built-in habit text.', rhdPredictionError);
    }
    var hd = Object.assign({}, legacyHabit, centralHabit || {});
    var centralDeepReading = centralHabit && centralHabit.deepReading && typeof centralHabit.deepReading === 'object'
      ? Object.assign({}, centralHabit.deepReading) : {};
    // เก็บ {1}/{2} ไว้จนถึงชั้นแสดงผลกลาง เพื่อให้ทุก Engine ใช้ตัวแปรเดียวกัน
    // และสามารถอัปเดต {2} ได้เมื่อวันที่ในประเทศไทยเปลี่ยน โดยไม่แตะสูตรหรือข้อความล็อก
    function blendRhdSentence(base, insight, kind) {
      base = String(base || '').trim().replace(/[.!?。！？…]+$/g, '');
      insight = String(insight || '').trim();
      if (!insight) return base;
      // Matrix เป็นความหมายประกอบในประโยคเดียว ไม่แสดงเป็นคำทำนายอีกชุด
      var additions = {
        self: ' โดยจุดแข็งที่ช่วยให้คุณผ่านเรื่องนี้คือ ' + insight,
        resource: ' และคุณยังมีความสามารถในการ ' + insight,
        expression: ' ซึ่งมักเห็นได้จากวิธีที่คุณ ' + insight,
        center: ' อีกด้านที่ควรสังเกตคือ คุณอาจ ' + insight,
        relationships: ' โดยเฉพาะเวลาอยู่กับคนอื่น คุณอาจ ' + insight,
        lifePath: ' ดังนั้นสิ่งสำคัญที่ควรให้พื้นที่ในช่วงนี้คือ ' + insight,
        realization: ' คุณสามารถนำความสามารถในการ ' + insight + ' ไปใช้กับสิ่งที่กำลังลงมือทำ',
        lesson: ' และวิธีที่อาจช่วยให้เรื่องนี้ดีขึ้นคือ ' + insight
      };
      var addition = additions[kind] || (' โดยมีอีกมุมที่เกี่ยวข้องคือ ' + insight);
      return (base ? base : 'ในช่วงนี้') + addition;
    }

    var h = '<div class="pred-block rhd-combined" style="margin-top:14px;">';
    h += '<h4>🐇 บทสนทนากับจิตใต้สำนึกของคุณ (RHD)</h4>';
    // Matrix of Destiny เป็นชั้นข้อมูลเบื้องหลังที่ช่วยขยายคำอ่าน RHD
    // ไม่แสดงเลขอาร์คานา/การ์ด Matrix แยกชุด เพื่อให้ผู้ใช้ได้รับคำทำนายเพียงชุดเดียว
    var matrixSynthesis = '';
    var matrixSignals = {};
    var matrixInsights = {
      self: '', resource: '', expression: '', center: '',
      relationships: '', lifePath: '', realization: '', lesson: ''
    };
    try {
      var matrixEngine = window.RABBITASTRO_MATRIX_OF_DESTINY;
      if (matrixEngine && inputData && typeof matrixEngine.calculate === 'function') {
        var matrix = matrixEngine.calculate(inputData.bDay, inputData.bMonth, inputData.bYear);
        (matrix.energies || []).forEach(function(item) {
          matrixSignals[item.key] = matrixEngine.getArcana(item.value) || {};
        });
        var selfSignal = matrixSignals.self || {};
        var resourceSignal = matrixSignals.resource || {};
        var expressionSignal = matrixSignals.expression || {};
        var pathSignal = matrixSignals.lifePath || {};
        var centerSignal = matrixSignals.center || {};
        var relationSignal = matrixSignals.relationships || {};
        var realizationSignal = matrixSignals.realization || {};
        var lessonSignal = matrixSignals.lesson || {};

        // เก็บความหมาย Matrix เป็นวลีสั้น ๆ เพื่อนำไปหลอมรวมในประโยค RHD
        matrixInsights.self = selfSignal.gift || '';
        matrixInsights.resource = resourceSignal.gift || '';
        matrixInsights.expression = expressionSignal.gift || '';
        matrixInsights.center = centerSignal.shadow || '';
        matrixInsights.relationships = relationSignal.shadow || '';
        matrixInsights.lifePath = pathSignal.theme || '';
        matrixInsights.realization = realizationSignal.gift || '';
        matrixInsights.lesson = lessonSignal.guidance || '';
      }
    } catch (matrixError) {
      console.warn('Matrix synthesis unavailable; continuing with RHD reading only:', matrixError);
      matrixSynthesis = '';
    }
    // ไม่แสดงกล่องอ่านจากข้อมูลเฉพาะตัวใน UI
    // ซ่อนรายละเอียดสูตรและข้อมูลที่ใช้คำนวณจากหน้าคำทำนาย แต่คงการคำนวณเบื้องหลังไว้
    // พฤติกรรมกระต่ายทั้งสองส่วนอ่านจากตาราง RABBITS ใน Engine โดยตรง
    // จึงไม่เปิดให้แก้ข้อความผ่าน Admin และไม่เขียนทับข้อมูลจากคลังคำทำนาย
    var currentDateLabel = dailyRabbit && dailyRabbit.dateText
      ? dailyRabbit.dateText
      : rhdQueryTime.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
    // (1) และ (2) จะแสดงเฉพาะตำแหน่งที่ผู้ดูแลใส่ token ไว้ในคำทำนาย ไม่สร้างกล่องแยกอัตโนมัติ


    // รูปแบบการรับมือ RHD จากพื้นดวงยังคงแสดงแยกจากพฤติกรรมกระต่าย
    h += '<section class="rhd-section rhd-core-reading" style="margin:10px 0;padding:13px;border:1px solid #e8e1d7;border-left:4px solid #b69b7b;border-radius:12px;background:#fffdf9;">';
    h += '<b>🧭 รูปแบบการรับมือพื้นฐาน (RHD)</b>';
    h += '<h4 style="margin:7px 0 5px;">' + escapeHTML(hd.name || 'รูปแบบการรับมือของคุณ') + '</h4>';
    if (hd.description) h += '<p>' + escapeHTML(hd.description) + '</p>';
    if (hd.response) h += '<p><b>รูปแบบการตอบสนอง:</b> ' + escapeHTML(hd.response) + '</p>';
    h += '</section>';
    // ชั้นที่ 2: ใช้ผลสังเคราะห์คู่ Rabbit + Habit จากสูตรเดิมโดยตรง
    h += '<section class="rhd-section rhd-synthesis-reading" style="margin:10px 0;padding:13px;border:1px solid #dbe5f5;border-left:4px solid #7b9bc8;border-radius:12px;background:#fbfcff;">';
    h += '<b>🧭 การผสมผสานระหว่างตัวตนและสถานการณ์</b>';
    if (data.description) h += '<p>' + escapeHTML(data.description) + '</p>';
    if (data.decision) h += '<p><b>มุมมองต่อการตัดสินใจ:</b> ' + escapeHTML(data.decision) + '</p>';
    if (data.caution || hd.caution) h += '<p><b>จุดที่ควรสังเกต:</b> ' + escapeHTML(data.caution || hd.caution) + '</p>';
    h += '</section>';

    // คำสะท้อนใจเฉพาะบุคคลจะแสดงด้านล่างในหัวข้อที่อ่านตรงและไม่ซ้ำกัน
    h += '<div class="rhd-section"><b>🌿 สิ่งที่ใจฉันอยากให้เข้าใจ</b><br/><span style="font-style:italic;">“'+escapeHTML(blendRhdSentence((data.mind||'ฉันอยากให้คุณค่อย ๆ สังเกตความรู้สึกของตัวเอง โดยไม่ต้องตัดสินตัวเอง'),matrixInsights.self,'self'))+'”</span>'+'</div>';
    h += '<div class="rhd-section rhd-corrections" style="background:#fffaf5;border:1px solid #f3d7bf;border-left:4px solid #d6a77a;border-radius:12px;padding:13px;margin:10px 0;"><b>🌱 ก้าวเล็ก ๆ ที่อาจช่วยให้ใจเบาขึ้น</b><br/>ไม่จำเป็นต้องเปลี่ยนทุกอย่างในครั้งเดียว ลองเริ่มจากสิ่งที่พอทำไหว:<ul style="margin:7px 0 0;padding-left:20px;"><li>เขียนแยกสิ่งที่รู้แน่ชัดกับสิ่งที่ยังกังวล เพื่อไม่ให้ความคิดปนกัน</li><li>บอกความต้องการหรือขอบเขตของตัวเองให้ชัด โดยไม่ต้องขอโทษที่มีความต้องการ</li><li>เลือกทำเพียงหนึ่งอย่างที่อยู่ในอำนาจของคุณ แล้วค่อยประเมินผล</li></ul><div style="margin-top:8px;">ลองถามตัวเองว่า: <i>ก้าวไหนที่ทำได้จริงในวันนี้ โดยไม่ต้องฝืนตัวเอง?</i></div></div>';
    // คำทำนายเพิ่มเติมสำหรับ RHD สังเคราะห์จากเลขสถานการณ์โหรกระต่าย
    // ร่วมกับเลขพฤติกรรม เพื่อให้ทุกหัวข้อพูดกับจิตใต้สำนึกด้วยน้ำเสียงอ่อนโยน
    var rhdReflection = {
      1: {
        goal:'คุณเริ่มลงมือทำได้ดี แต่ไม่จำเป็นต้องรับผิดชอบทุกอย่างคนเดียว เลือกทำเรื่องสำคัญก่อนและขอความช่วยเหลือได้',
        overlook:'คุณไม่จำเป็นต้องสนใจทุกคำวิจารณ์ โดยเฉพาะคำพูดที่ไม่ได้ช่วยให้คุณเข้าใจสถานการณ์ตรงหน้า',
        outside:'บางคนอาจมองว่าคุณมั่นใจและพร้อมลุย แม้ข้างในคุณอาจกำลังคิดให้รอบคอบกว่าที่ใครเห็น',
        gift:'คุณมีพลังในการเริ่มต้น มองเห็นทางเลือก และช่วยให้สิ่งที่ค้างอยู่เริ่มขยับได้',
        shadow:'บางครั้งคุณอาจเร่งตัวเองหรืออยากควบคุมทิศทางทั้งหมด ลองให้พื้นที่กับคนอื่นและตัวเองบ้าง',
        accept:'ยอมรับได้ว่าคุณอยากเป็นคนเริ่ม และในบางวันคุณก็ต้องการแรงสนับสนุนเหมือนกัน',
        deny:'คุณมีสิทธิ์ยอมรับว่าตัวเองเหนื่อย และขอแรงช่วยเหลือได้ แม้จะเป็นคนที่คุ้นกับการดูแลทุกอย่างด้วยตัวเองก็ตาม',
        people:'ชีวิตอาจพาคนที่มีไอเดียหรือรอให้คุณเปิดทางเข้ามา ฝึกแยกให้ออกว่าใครร่วมมือและใครฝากภาระไว้กับคุณ',
        child:'ฉันอยากบอกเธอว่า เธอไม่ต้องเก่งหรือกล้าตลอดเวลาก็ได้ แค่ค่อย ๆ เริ่มในแบบของเธอก็พอ'
      },
      2: {
        goal:'คุณไม่จำเป็นต้องรีบตัดสินใจเพื่อเอาใจใคร ให้เวลาตัวเองคิดว่าอยากได้อะไร แล้วค่อยตอบตกลงหรือปฏิเสธ',
        overlook:'คุณไม่จำเป็นต้องรอให้ทุกคนเห็นด้วยหรือให้ทุกอย่างชัดร้อยเปอร์เซ็นต์ก่อนจึงจะขยับได้',
        outside:'คนอื่นอาจเห็นว่าคุณสุขุมและสังเกตเก่ง แต่อาจไม่รู้ว่าคุณกำลังชั่งใจอยู่มากแค่ไหน',
        gift:'คุณมีความสามารถในการฟัง จับรายละเอียด และตอบสนองต่อสิ่งที่เกิดขึ้นจริงได้ดี',
        shadow:'การรอความมั่นใจนานเกินไปอาจทำให้คุณพลาดโอกาส ลองกำหนดเวลาทบทวนให้ตัวเอง',
        accept:'ยอมรับได้ว่าคุณต้องการเวลาและข้อมูลก่อนตัดสินใจ นั่นไม่ได้แปลว่าคุณอ่อนแอ',
        deny:'ความต้องการของคุณมีความหมายเช่นกัน คุณค่อย ๆ บอกสิ่งที่ต้องการได้ โดยไม่จำเป็นต้องทำให้ทุกคนเห็นตรงกันเสมอ',
        people:'คุณอาจพบคนที่เข้ามาพร้อมคำขอหรือทางเลือกหลายแบบ ฝึกถามตัวเองก่อนว่าเรื่องไหนตรงกับใจคุณจริง ๆ',
        child:'ฉันอยากบอกเธอว่า เธอมีสิทธิ์ใช้เวลาคิด และไม่จำเป็นต้องตอบตกลงเพื่อให้ใครรักเธอ'
      },
      3: {
        goal:'คุณมีไอเดียและเรียนรู้ได้ดีจากการลงมือทำ เลือกทำทีละเรื่องให้เห็นผลก่อน แล้วค่อยเริ่มเรื่องใหม่',
        overlook:'ไม่ต้องเสียพลังกับการเปรียบเทียบเส้นทางของตัวเองกับคนอื่น ทุกคนมีจังหวะและบทเรียนต่างกัน',
        outside:'คนอื่นอาจมองว่าคุณคล่องตัว กล้าลอง และปรับตัวไว แม้บางครั้งคุณเองก็ยังค้นหาทางที่ใช่',
        gift:'คุณเรียนรู้จากประสบการณ์จริงได้ดี และมักมองเห็นทางเลือกเมื่อวิธีเดิมใช้ไม่ได้ผล',
        shadow:'การเปลี่ยนใจบ่อยอาจทำให้คุณเหนื่อยและไปไม่สุดสักทาง ลองให้เวลาสิ่งสำคัญได้เติบโต',
        accept:'ยอมรับได้ว่าคุณกำลังเรียนรู้และยังไม่ต้องมีคำตอบทุกอย่างตั้งแต่แรก',
        deny:'เมื่อเลือกเริ่มสิ่งใดแล้ว คุณค่อย ๆ รับผิดชอบในส่วนที่ไหวได้ และปรับแผนได้เมื่อพบว่าวิธีเดิมไม่เหมาะแล้ว',
        people:'ชีวิตอาจพาคนที่ชวนคุณลองสิ่งใหม่เข้ามา เลือกทดลองในแบบที่ไม่ทำให้ละเลยสิ่งสำคัญของตัวเอง',
        child:'ฉันอยากบอกเธอว่า การลองผิดไม่ได้ทำให้เธอล้มเหลว เธอกำลังเรียนรู้และเริ่มใหม่ได้เสมอ'
      },
      4: {
        goal:'คุณมองปัญหาได้รอบด้าน แต่ไม่จำเป็นต้องแก้ทุกเรื่องแทนคนอื่น เลือกจัดการเฉพาะส่วนที่เป็นหน้าที่ของคุณ',
        overlook:'คุณไม่ต้องรับผิดชอบความรู้สึกหรือปัญหาของทุกคน บางเรื่องเป็นหน้าที่ของเจ้าของเรื่องเอง',
        outside:'คนอื่นอาจเห็นว่าคุณคิดเป็นระบบและมองภาพรวมได้ดี แต่อาจไม่เห็นว่าคุณก็ต้องการคนรับฟังเช่นกัน',
        gift:'คุณมองเห็นความเชื่อมโยง วิเคราะห์สถานการณ์ และช่วยชี้ทางเลือกที่คนอื่นอาจมองข้าม',
        shadow:'การคิดแทนหรือช่วยจัดการให้ทุกคนอาจทำให้คุณเหนื่อย ลองถามก่อนว่าอีกฝ่ายต้องการความช่วยเหลือแบบไหน',
        accept:'ยอมรับได้ว่าคุณไม่จำเป็นต้องมีคำตอบให้ทุกเรื่อง และคุณเองก็เรียนรู้จากคนอื่นได้',
        deny:'ความรู้สึกของคุณมีพื้นที่อยู่ร่วมกับเหตุผลได้ ลองรับฟังทั้งสองด้านโดยไม่ต้องรีบตัดสินตัวเอง',
        people:'คุณอาจพบคนที่มาขอคำแนะนำหรือพึ่งพาการตัดสินใจของคุณ ตั้งขอบเขตให้ชัดเพื่อช่วยโดยไม่แบกแทน',
        child:'ฉันอยากบอกเธอว่า เธอไม่ต้องคอยแก้ปัญหาให้ทุกคนถึงจะมีคุณค่า เธอเองก็สมควรได้รับการดูแล'
      },
      5: {
        goal:'คุณใส่ใจความรู้สึกของคนอื่นมาก อย่าลืมถามตัวเองด้วยว่าคุณรู้สึกอย่างไร และอะไรที่คุณไม่สะดวกรับไว้',
        overlook:'อย่าเก็บทุกสีหน้า คำพูด หรืออารมณ์ของคนอื่นมาตีความว่าเป็นความผิดของตัวเอง',
        outside:'คนอื่นอาจรู้สึกว่าคุณเข้าใจบรรยากาศและความรู้สึกคนได้ไว แต่ไม่รู้ว่าคุณต้องใช้พลังมากแค่ไหน',
        gift:'คุณรับรู้ความเปลี่ยนแปลงรอบตัวและเข้าใจมุมมองของคนอื่นได้ดี',
        shadow:'การพยายามกลมกลืนกับทุกคนอาจทำให้คุณหลงลืมความต้องการของตัวเอง',
        accept:'ยอมรับได้ว่าคุณอ่อนไหวต่อบรรยากาศ และต้องมีเวลาสงบใจเพื่อกลับมาเป็นตัวเอง',
        deny:'คุณมีสิทธิ์มีขอบเขตและบอกว่าอะไรสะดวกหรือไม่สะดวก โดยยังคงอ่อนโยนกับคนรอบข้างได้',
        people:'ชีวิตอาจพาคนที่มีอารมณ์หรือความต้องการชัดเจนเข้ามา ฝึกอยู่ข้างเขาโดยไม่ต้องรับทุกอย่างมาเป็นของตัวเอง',
        child:'ฉันอยากบอกเธอว่า ความรู้สึกของเธอก็สำคัญ ไม่จำเป็นต้องดูแลใจทุกคนก่อนใจตัวเอง'
      },
      6: {
        goal:'คุณรับรู้ความรู้สึกได้ไว แต่ก่อนตัดสินใจเรื่องสำคัญ ให้ตรวจสอบข้อมูลจริงประกอบด้วย',
        overlook:'ไม่ต้องหาความหมายจากทุกเรื่องเล็ก ๆ บางอย่างเกิดขึ้นได้โดยไม่ใช่สัญญาณเตือนอะไร',
        outside:'คนอื่นอาจเห็นว่าคุณจับความผิดปกติได้ไว แม้อธิบายเหตุผลออกมาเป็นคำพูดได้ไม่ทันที',
        gift:'คุณสังเกตรายละเอียดเล็ก ๆ และรับรู้ความเปลี่ยนแปลงได้รวดเร็ว',
        shadow:'ความกังวลอาจทำให้สัญชาตญาณกับความกลัวปนกัน ลองถามว่ามีหลักฐานอะไรสนับสนุนความรู้สึกนี้',
        accept:'ยอมรับได้ว่าคุณมีความรู้สึกแรกต่อเรื่องต่าง ๆ และคุณสามารถตรวจสอบมันอย่างใจเย็นได้',
        deny:'ความรู้สึกแรกของคุณมีคุณค่า และคุณก็เปิดรับข้อมูลใหม่เพิ่มเติมได้ เพื่อให้การตัดสินใจรอบด้านขึ้น',
        people:'คุณอาจพบคนที่ทำให้รู้สึกบางอย่างอย่างรวดเร็ว ให้เวลาสังเกตการกระทำจริงก่อนตัดสินใจ',
        child:'ฉันอยากบอกเธอว่า เธอเชื่อความรู้สึกตัวเองได้ แต่ไม่ต้องกลัวทุกอย่างที่ยังไม่เข้าใจ'
      },
      7: {
        goal:'คุณไม่จำเป็นต้องรีบตอบในตอนที่ยังไม่สบายใจ พักให้ใจสงบก่อน แล้วค่อยตัดสินใจ',
        overlook:'ไม่จำเป็นต้องแก้ทุกอย่างในวันที่อารมณ์หนัก บางเรื่องรอให้ใจสงบก่อนค่อยกลับมาดูก็ได้',
        outside:'คนอื่นอาจเห็นว่าคุณมีอารมณ์ละเอียดและใส่ใจมาก แม้บางครั้งคุณเลือกเงียบเพื่อจัดการความรู้สึก',
        gift:'คุณเข้าใจความรู้สึกที่ซับซ้อนและมองเห็นผลกระทบทางใจที่คนอื่นอาจมองข้าม',
        shadow:'การเก็บความรู้สึกไว้นานหรือรีบตอบตอนอารมณ์แรงอาจทำให้เหนื่อย ลองเว้นจังหวะก่อนพูดหรือตัดสินใจ',
        accept:'ยอมรับได้ว่าอารมณ์ขึ้นลงเป็นเรื่องมนุษย์ และคุณไม่จำเป็นต้องเข้มแข็งตลอดเวลา',
        deny:'คุณรับรู้ความรู้สึกของตัวเองได้ โดยไม่ต้องรีบทำตามหรือผลักไสมันทิ้ง ให้เวลาตัวเองเลือกวิธีตอบสนองที่สบายใจ',
        people:'ชีวิตอาจพาคนที่กระตุ้นความรู้สึกหลายแบบเข้ามา ฝึกบอกความรู้สึกตรง ๆ เมื่อใจพร้อม',
        child:'ฉันอยากบอกเธอว่า เธอไม่ใช่ภาระเพราะมีความรู้สึกมากมาย เธอสมควรได้รับความเข้าใจและความอ่อนโยน'
      },
      8: {
        goal:'คุณชอบหาข้อมูลให้มั่นใจก่อนลงมือ แต่ไม่จำเป็นต้องรู้ทุกอย่าง ตั้งเวลาหาข้อมูลแล้วเลือกจากสิ่งที่รู้ในตอนนี้',
        overlook:'ไม่ต้องวิเคราะห์ทุกความเป็นไปได้จนหมดแรง บางคำตอบจะชัดขึ้นเมื่อได้ลงมือทำอย่างระมัดระวัง',
        outside:'คนอื่นอาจเห็นว่าคุณรอบคอบและชอบคิดให้ครบ แต่อาจไม่รู้ว่าคุณกำลังชั่งน้ำหนักหลายทางเลือกอยู่',
        gift:'คุณค้นคว้า ตั้งคำถาม และตรวจสอบรายละเอียดก่อนเชื่อสิ่งใดได้ดี',
        shadow:'การคิดวนหรือหาข้อมูลเพิ่มไม่สิ้นสุดอาจกลายเป็นวิธีเลื่อนสิ่งที่กลัวจะตัดสินใจ',
        accept:'ยอมรับได้ว่าคุณต้องการเหตุผลและข้อมูลเพื่อรู้สึกมั่นใจ นั่นเป็นส่วนหนึ่งของวิธีคิดคุณ',
        deny:'คุณไม่จำเป็นต้องตรวจสอบทุกอย่างเพียงลำพัง การรับฟังมุมมองหรือขอความช่วยเหลือจากคนที่ไว้ใจได้ก็เป็นทางเลือกที่ดี',
        people:'คุณอาจพบคนที่มีข้อมูลหรือความเห็นต่างกันมาก ใช้คำถามช่วยแยกข้อเท็จจริงออกจากการคาดเดา',
        child:'ฉันอยากบอกเธอว่า เธอไม่จำเป็นต้องรู้ทุกคำตอบเพื่อเริ่มต้น บางเรื่องเรียนรู้ระหว่างทางได้'
      },
      9: {
        goal:'คุณมองเห็นหลายด้านและเข้าใจคนอื่นได้ดี แต่ไม่จำเป็นต้องแก้ปัญหาให้ทุกคน เลือกสิ่งสำคัญกับตัวเองก่อน',
        overlook:'อย่ารอให้ทุกคนเข้าใจตรงกันหรือให้ภาพทั้งหมดสมบูรณ์ก่อนค่อยเดินต่อ',
        outside:'คนอื่นอาจเห็นว่าคุณมองหลายด้านและเชื่อมโยงเรื่องต่าง ๆ ได้ แม้ในใจคุณยังพยายามหาข้อสรุปที่ลงตัว',
        gift:'คุณรวบรวมประสบการณ์และมุมมองที่ต่างกันให้กลายเป็นภาพรวมที่มีความหมายได้',
        shadow:'การพยายามทำความเข้าใจทุกฝ่ายอาจทำให้คุณลังเลหรือแบกรับมากเกินไป',
        accept:'ยอมรับได้ว่าคุณมองเรื่องหนึ่งได้หลายมุม และยังเลือกทางที่เหมาะกับตัวเองได้',
        deny:'แม้คุณจะเข้าใจคนอื่นได้หลายมุม ความต้องการของตัวเองก็สำคัญและควรได้รับการรับฟังเช่นกัน',
        people:'ชีวิตอาจพาคนที่มีมุมมองต่างกันเข้ามา คุณไม่จำเป็นต้องเป็นคนกลางหรือหาคำตอบให้ทุกฝ่ายเสมอ',
        child:'ฉันอยากบอกเธอว่า เธอไม่ต้องเข้าใจทุกอย่างในวันนี้ แค่รู้ว่าเธอมีคุณค่าและสมควรได้รับความรักก็พอ'
      }
    };
    var reflection = rhdReflection[habit] || rhdReflection[1];
    // ชั้นที่ 3: ช่องคำอ่านจิตใต้สำนึกที่แก้ไขได้จาก Admin ต่อ Habit Number แต่ละรูปแบบ
    var deepFields = [
      ['innerPattern', 'รูปแบบที่ซ่อนอยู่ภายใต้พฤติกรรม'],
      ['hiddenBelief', 'ความเชื่อที่อาจกำลังขับเคลื่อนคุณ'],
      ['hiddenNeed', 'ความต้องการที่อาจยังไม่ได้รับการตอบสนอง'],
      ['shadow', 'ด้านที่ควรทำความเข้าใจอย่างอ่อนโยน'],
      ['gift', 'ศักยภาพที่ซ่อนอยู่ในตัวคุณ'],
      ['reflectionPrompt', 'คำถามชวนสำรวจจิตใจ'],
      ['integrationGuidance', 'แนวทางนำความเข้าใจไปใช้ในชีวิต']
    ];
    var hasDeepFields = deepFields.some(function(field) { return String(centralDeepReading[field[0]] || '').trim().length > 0; });
    if (hasDeepFields) {
      h += '<section class="rhd-section rhd-deep-library" style="margin:12px 0;padding:14px;border:1px solid #ddd6fe;border-left:4px solid #9b87c5;border-radius:12px;background:#fcfaff;">';
      h += '<b>🪞 คำอ่านจิตใต้สำนึก</b>';
      deepFields.forEach(function(field) {
        var value = String(centralDeepReading[field[0]] || '').trim();
        if (!value) return;
        h += '<div style="margin-top:10px;"><b>' + escapeHTML(field[1]) + '</b><p>' + escapeHTML(value) + '</p></div>';
      });
      h += '</section>';
    }
    // เติมมุม Matrix ให้แต่ละหัวข้ออย่างพอดี โดยไม่ใช้ประโยคเดียวซ้ำทุกกล่อง
    var reflectionMatrix = {
      goal: matrixInsights.self,
      overlook: matrixInsights.center,
      outside: matrixInsights.expression,
      gift: matrixInsights.resource,
      shadow: matrixInsights.center,
      accept: matrixInsights.lesson,
      deny: matrixInsights.relationships,
      child: matrixInsights.self
    };
    if (window.RABBITASTRO_ADMIN_MODE === true) h += '<div style="margin:16px 0 9px;padding:9px 12px;border-radius:11px;background:#f8f4ff;color:#5b4b7a;font-weight:700;">💜 มุมต่าง ๆ ที่อยากชวนให้คุณรู้จักตัวเอง</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:9px 0;padding:13px;border:1px solid #eee5f5;border-left:4px solid #b9a2d2;border-radius:12px;background:#fff;"><b>🧩 สิ่งที่ใจคุณกำลังบอก</b><br/>“'+escapeHTML(blendRhdSentence(reflection.goal,reflectionMatrix.goal,'self'))+'”'+'</div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) h += '<div class="rhd-admin-reflection-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:9px;">';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>🍃 เรื่องที่ไม่จำเป็นต้องแบกไว้</b><br/>“'+escapeHTML(blendRhdSentence(reflection.overlook,reflectionMatrix.overlook,'center'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>👀 คนรอบข้างอาจมองเห็นคุณอย่างไร</b><br/>“'+escapeHTML(blendRhdSentence(reflection.outside,reflectionMatrix.outside,'expression'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>✨ จุดแข็งที่คุณมีอยู่</b><br/>“'+escapeHTML(blendRhdSentence(reflection.gift,reflectionMatrix.gift,'resource'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>🌙 มุมที่อยากชวนให้เข้าใจตัวเอง</b><br/>“'+escapeHTML(blendRhdSentence(reflection.shadow,reflectionMatrix.shadow,'center'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>🤍 สิ่งที่อนุญาตให้ตัวเองเป็นได้</b><br/>“'+escapeHTML(blendRhdSentence(reflection.accept,reflectionMatrix.accept,'lesson'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>🪞 ความรู้สึกที่ไม่ต้องเก็บไว้คนเดียว</b><br/>“'+escapeHTML(blendRhdSentence(reflection.deny,reflectionMatrix.deny,'relationships'))+'”'+'</div>';
    h += '<div class="rhd-section rhd-reflection" style="margin:0;padding:12px;border:1px solid #eee5f5;border-radius:12px;background:#fff;"><b>🧸 ถ้าได้เจอตัวเองในวัยเด็ก อยากบอกอะไรเด็กคนนั้น</b><br/>“'+escapeHTML(blendRhdSentence(reflection.child,reflectionMatrix.child,'self'))+'”'+'</div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) h += '</div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) h += '<div style="margin:16px 0 9px;padding:9px 12px;border-radius:11px;background:#fff5eb;color:#8a5b36;font-weight:700;">🤍 พื้นที่พักใจและคำปลอบโยน</div>';
    var rhdComfort = {
      1:'คุณไม่จำเป็นต้องเป็นคนที่เข้มแข็งหรือเริ่มต้นทุกอย่างด้วยตัวเองเสมอไป การเหนื่อยไม่ได้ทำให้คุณมีค่าน้อยลง คุณพัก ขอความช่วยเหลือ และค่อย ๆ ไปต่อในจังหวะของตัวเองได้',
      2:'คุณไม่จำเป็นต้องทำให้ทุกคนพอใจเพื่อให้ตัวเองเป็นคนที่มีความหมาย ความรู้สึกและขอบเขตของคุณสำคัญเหมือนกัน คุณสามารถใจดีกับคนอื่น พร้อมกับใจดีกับตัวเองไปด้วยได้',
      3:'คุณไม่ต้องทำทุกอย่างให้สำเร็จในครั้งเดียว ความคืบหน้าเล็ก ๆ ก็มีความหมาย และการพักระหว่างทางไม่ได้ลบสิ่งที่คุณพยายามทำมาเลย',
      4:'คุณไม่จำเป็นต้องควบคุมทุกอย่างเพื่อให้ปลอดภัย บางเรื่องค่อย ๆ เรียนรู้ระหว่างทางได้ และคุณไม่ต้องมีคำตอบครบทุกข้อก่อนจึงจะสมควรได้รับความสบายใจ',
      5:'คุณมีสิทธิ์พักโดยไม่ต้องรู้สึกผิด ไม่ต้องรอให้ทุกคนพอใจหรือให้งานทุกอย่างเสร็จก่อนจึงจะดูแลตัวเองได้ ความต้องการของคุณก็สมควรได้รับพื้นที่เช่นกัน',
      6:'การเปลี่ยนแปลงไม่ได้ทำให้สิ่งที่คุณเคยพยายามสูญเปล่า คุณมีสิทธิ์เติบโต เปลี่ยนใจ และเลือกวิธีที่เหมาะกับตัวเองในวันนี้ โดยไม่ต้องตำหนิตัวเองในอดีต',
      7:'คุณไม่จำเป็นต้องรีบจัดการทุกความรู้สึกให้เรียบร้อยในวันนี้ ค่อย ๆ พัก ค่อย ๆ ทำความเข้าใจ และขอความช่วยเหลือได้ คุณไม่จำเป็นต้องผ่านช่วงยาก ๆ เพียงลำพัง',
      8:'คุณไม่จำเป็นต้องรู้ทุกคำตอบก่อนจะเริ่ม และไม่ต้องคิดจนหมดแรงเพื่อให้แน่ใจทุกอย่าง ลองเชื่อใจตัวเองทีละนิด พร้อมเปิดรับความช่วยเหลือและข้อมูลใหม่ ๆ ได้',
      9:'คุณไม่จำเป็นต้องเป็นคนแก้ปัญหาหรือเข้าใจทุกฝ่ายเสมอไป เลือกดูแลสิ่งที่สำคัญกับคุณก่อนก็ได้ คุณมีสิทธิ์วางภาระบางอย่างลงและใช้ชีวิตที่เบาขึ้น'
    };
    h += '<div class="rhd-section rhd-comfort" style="background:#fff7ed;border:1px solid #fed7aa;border-left:4px solid #ea580c;border-radius:10px;padding:11px;margin-top:10px;"><b>🤍 ประโยคปลอบใจที่อยากฝากไว้กับคุณ</b><br/><span style="font-style:italic;">“'+escapeHTML(blendRhdSentence((rhdComfort[habit] || rhdComfort[1]),matrixInsights.lesson,'lesson'))+'”</span>'+'<div style="font-size:12px;color:#7c5b4b;margin-top:6px;">อ่านเท่าที่ตรงกับใจคุณก็พอ คุณไม่จำเป็นต้องเชื่อทุกคำหรือเร่งเปลี่ยนแปลงตัวเองในทันที</div></div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) h += '<div style="margin:16px 0 9px;padding:9px 12px;border-radius:11px;background:#eff8f2;color:#41664d;font-weight:700;">🌱 ชวนตัวเองสำรวจและทำความเข้าใจต่อ</div>';
    var questionBank = (window.RHD_SELF_QUESTIONS && typeof window.RHD_SELF_QUESTIONS === 'object' && !Array.isArray(window.RHD_SELF_QUESTIONS)) ? window.RHD_SELF_QUESTIONS : {};
    var candidateQuestions = Object.prototype.hasOwnProperty.call(questionBank, habit) ? questionBank[habit] : questionBank[1];
    var selfQuestions = Array.isArray(candidateQuestions)
      ? candidateQuestions.filter(function(question) { return typeof question === 'string'; }).slice(0, 2).map(function(question) { return question.slice(0, 300); })
      : [];
    h += '<div class="rhd-section rhd-self-questions"><b>❓ คำถามสำรวจแนวทางของตัวเอง</b><ol style="margin:6px 0 0;padding-left:22px;">';
    for (var qi = 0; qi < selfQuestions.length; qi++) { h += '<li style="margin:4px 0;">' + escapeHTML(selfQuestions[qi]) + '</li>'; }
    if (matrixInsights.lifePath) h += '<li style="margin:4px 0;">' + escapeHTML('ฉันอยากเลือกสิ่งสำคัญอะไรให้ตัวเองในช่วงนี้ โดยคำนึงถึง' + matrixInsights.lifePath + '?') + '</li>';
    h += '</ol></div>';
    // สังเคราะห์ทุกคำตอบจากคู่ RHD จริงในรอบนี้: เลขสถานการณ์ + วิธีรับมือ
    // น้ำเสียงเป็นการชวนสำรวจ ไม่ฟันธง ไม่วินิจฉัย และไม่ตัดสินผู้ใช้
    var rhdSituationText = (rabbit.name || 'สถานการณ์ตรงหน้า') + ': ' + (rabbit.short || rabbit.desc || 'เรื่องที่กำลังเกิดขึ้น');
    var rhdCopingText = hd.response || 'ค่อย ๆ เลือกวิธีที่เหมาะกับตัวเอง';
    var rhdDecisionText = data.decision || hd.decision || 'ลองให้เวลาตัวเองทบทวนก่อนเลือกก้าวต่อไป';
    var rhdCautionText = data.caution || hd.caution || 'ค่อย ๆ สังเกตสิ่งที่เกิดขึ้นโดยไม่ตำหนิตัวเอง';
    var rhdOverallText = data.overall || data.description || 'คุณยังมีทางเลือกและค่อย ๆ ปรับวิธีรับมือได้';
    // ใช้ข้อความ RHD เป็นแกน และให้ Matrix ขยายเฉพาะประเด็นที่เกี่ยวข้อง
    var rhdGentleAnswers = [
      blendRhdSentence('ถ้าคุณยังไม่พร้อมเผชิญบางเรื่อง ไม่ได้แปลว่าคุณกำลังหนีเสมอไป บางครั้งคุณแค่ต้องการเวลาให้รู้สึกปลอดภัยก่อน ลองเริ่มจากยอมรับว่าเรื่องไหนยังไม่พร้อม แล้วเลือกก้าวเล็ก ๆ ที่ไม่ฝืนใจ',matrixInsights.self,'self'),
      blendRhdSentence('ความกังวลอาจเพิ่มขึ้นเมื่อคุณพยายามเตรียมรับทุกอย่าง วิธีรับมือที่คุ้นเคยอาจช่วยได้ในบางเวลา แต่ถ้าคุณเริ่มคิดวน ลองแยกข้อเท็จจริงออกจากสิ่งที่ยังคาดเดา แล้วจัดการเฉพาะเรื่องที่ควบคุมได้',matrixInsights.center,'center'),
      blendRhdSentence('บางครั้งคุณอาจทำตามความเคยชินจนลืมถามตัวเองว่าต้องการอะไร ลองสังเกตช่วงที่คุณตอบตกลง เงียบ หรือรับภาระแทนคนอื่นทั้งที่ไม่สะดวก แล้วฝึกบอกความต้องการให้ชัดขึ้น',matrixInsights.relationships,'relationships'),
      blendRhdSentence('สิ่งที่ควรวางลงอาจไม่ใช่ใครบางคน แต่อาจเป็นความคิดว่าคุณต้องจัดการทุกอย่างด้วยตัวเอง ลองแยกหน้าที่ของคุณออกจากหน้าที่ของคนอื่น แล้วเลือกว่าจะดูแลเรื่องไหนต่อและเรื่องไหนควรปล่อยให้เจ้าของเรื่องรับผิดชอบ',matrixInsights.lesson,'lesson'),
      blendRhdSentence('ตัวคุณในวัยเด็กอาจต้องการใครสักคนที่รับฟังโดยไม่รีบตำหนิ วันนี้คุณเริ่มทำสิ่งนั้นให้ตัวเองได้ด้วยการยอมรับความรู้สึกก่อนหาทางแก้ และไม่บังคับตัวเองให้ย้อนกลับไปเจอเรื่องที่ยังไม่พร้อม',matrixInsights.self,'self'),
      blendRhdSentence('ถ้าไม่ต้องทำให้ใครพอใจ คุณอาจเลือกใช้ชีวิตที่มีพื้นที่ให้ความต้องการของตัวเองมากขึ้น ลองถามว่าอะไรสำคัญกับคุณจริง ๆ และอะไรที่ทำเพียงเพราะกลัวคนอื่นผิดหวัง แล้วค่อยเปลี่ยนทีละเรื่อง',matrixInsights.lifePath,'lifePath'),
      blendRhdSentence('สิ่งที่ทำให้คุณหมดแรงอาจไม่ใช่แค่ปัญหา แต่รวมถึงการต้องคิดหรือรับผิดชอบกับมันซ้ำ ๆ ลองแยกสิ่งที่จัดการได้ สิ่งที่ต้องขอความช่วยเหลือ และสิ่งที่อยู่นอกเหนือการควบคุม เพื่อแบ่งแรงไว้ดูแลชีวิตด้านอื่นด้วย',matrixInsights.realization,'realization')
    ];
    if (window.RABBITASTRO_ADMIN_MODE) {
      var adminRhdPrompts=[
        'ฉันกำลังหลีกเลี่ยงอะไรบางอย่างอยู่หรือเปล่า',
        'ความกลัวหรือความกังวลที่ใหญ่ที่สุดที่เรากำลังแบกไว้อยู่ตอนนี้ คือเรื่องอะไรกันแน่',
        'สิ่งใดที่ฉันกำลังทำอยู่ในชีวิตประจำวัน ที่ขัดแย้งกับความต้องการที่แท้จริงของเธอ',
        'ฉันต้องปล่อยวางเรื่องอะไร เพื่อให้เราสองคนเป็นหนึ่งเดียวกันและเดินหน้าต่อได้',
        'ตัวฉันในวัยเด็กกำลังรู้สึกอย่างไรกับชีวิตของฉันในตอนนี้ และเขาอยากบอกอะไรฉันมากที่สุด',
        'ถ้าฉันไม่ต้องพยายามทำให้ใครยอมรับหรือประทับใจเลย ชีวิตที่ฉันต้องการจริงๆ จะมีหน้าตาอย่างไร',
        'เรื่องอะไรในตอนนี้ที่สูบพลังงานชีวิตของฉันไปมากที่สุด และทำไมฉันถึงยังปล่อยมันไปไม่ได้'
      ];
      h+='<div class="rhd-section rhd-admin-reflections"><b>🪞 7 คำถามเจาะลึกและคำทำนายจาก RHD</b><p style="margin:6px 0 10px;">คำตอบทั้ง 7 ข้ออ่านจากสถานการณ์ปัจจุบันร่วมกับวิธีรับมือของคุณ จึงอาจเปลี่ยนไปเมื่อวันเวลาและรูปแบบการรับมือเปลี่ยนแปลง</p>';
      for (var ai=0;ai<adminRhdPrompts.length;ai++) {
        h+='<div class="rhd-reflection-answer" style="margin:10px 0;padding:10px;background:#fff;border:1px solid #f3d7bf;border-radius:9px;"><b>'+(ai+1)+'. '+escapeHTML(adminRhdPrompts[ai])+'</b><p style="margin:6px 0 0;line-height:1.85;">'+escapeHTML(rhdGentleAnswers[ai])+'</p></div>';
      }
      var rhdDeepPrompts=[
        ['บทบาทที่ฉันคุ้นเคย','ฉันกำลังแสดงบทบาทแบบไหนเพื่อให้คนอื่นยอมรับ และฉันกลัวอะไรหากเลิกแสดงบทบาทนั้น?','วิธีรับมือที่คุณคุ้นเคยคือ “'+rhdCopingText+'” ลองสังเกตว่าคุณเลือกทำเช่นนี้เพราะตรงกับตัวเอง หรือเพราะกลัวว่าจะไม่ได้รับการยอมรับ คุณไม่จำเป็นต้องรักษาบทบาทเดิมไว้ตลอดเวลา'],
        ['ความเชื่อเรื่องคุณค่าในตัวเอง','ฉันเชื่อว่าต้องทำอะไรจึงจะคู่ควรกับความรัก ความสนใจ หรือการพักผ่อน?','ลองสังเกตว่าคุณรู้สึกมีคุณค่าเฉพาะวันที่ทำงานสำเร็จหรือดูแลคนอื่นได้ดีหรือไม่ คุณยังมีคุณค่าในวันที่พัก วันที่ผิดพลาด และวันที่ยังไม่มีคำตอบให้ใคร'],
        ['ความกังวลที่อยู่เบื้องหลัง','ถ้าฉันไม่ใช้วิธีรับมือแบบเดิม ฉันกลัวว่าจะเกิดอะไรขึ้น?','วิธี “'+rhdCopingText+'” อาจเคยช่วยให้คุณรู้สึกปลอดภัย ลองตรวจดูว่าตอนนี้ยังจำเป็นต้องใช้วิธีเดิมมากเท่าเดิมหรือไม่ และมีทางเลือกอื่นที่ไม่ทำให้คุณเหนื่อยเกินไปหรือเปล่า'],
        ['ความต้องการที่ไม่กล้าพูด','มีอะไรที่ฉันอยากขอ แต่กลัวว่าจะถูกมองว่าเห็นแก่ตัว อ่อนแอ หรือเรียกร้องมากเกินไป?','ลองเลือกความต้องการหนึ่งอย่างที่สำคัญกับคุณ เช่น การได้รับคำตอบที่ชัดเจน การมีเวลาส่วนตัว หรือการแบ่งเบาภาระ แล้วสื่อสารให้คนที่เกี่ยวข้องเข้าใจอย่างตรงไปตรงมา'],
        ['ความทรงจำและความต้องการในวัยเด็ก','ในวันที่ฉันรู้สึกไม่ปลอดภัย ฉันอยากให้ใครสักคนทำอะไรให้ และวันนี้ฉันทำสิ่งนั้นให้ตัวเองได้อย่างไร?','คุณไม่จำเป็นต้องขุดคุ้ยความทรงจำที่ยังไม่พร้อม แค่ถามตัวเองว่าในวันนี้อะไรทำให้รู้สึกปลอดภัยขึ้น แล้วลองมอบสิ่งนั้นให้ตัวเอง เช่น การพัก การขอความช่วยเหลือ หรือการอยู่กับคนที่ไว้ใจ'],
        ['ความจริงที่อยากยอมรับและก้าวใหม่','ถ้าฉันไม่ต้องรักษาภาพเดิมหรือทำให้ใครพอใจ ฉันอยากยอมรับความจริงข้อไหนกับตัวเอง?','คุณอาจเริ่มจากยอมรับความจริงหนึ่งข้อกับตัวเองก่อน โดยยังไม่ต้องตัดสินใจเปลี่ยนทุกอย่างทันที จากนั้นเลือกก้าวเล็ก ๆ ที่สอดคล้องกับสิ่งสำคัญของคุณ: '+rhdDecisionText]
      ];
      h+='<div class="rhd-deep-layer" style="margin-top:14px;padding:12px;background:#faf7ff;border:1px solid #ddd6fe;border-radius:10px;"><b>🪞 คำถามชวนสำรวจความคิดและความรู้สึกในระดับลึก</b><p>คำถามเหล่านี้ชวนสำรวจบทบาท ความเชื่อ ความกลัว และความต้องการที่อาจซ่อนอยู่ใต้รูปแบบการรับมือ ไม่ใช่ข้อสรุปตายตัวเกี่ยวกับตัวคุณ</p>';
      for(var di=0;di<rhdDeepPrompts.length;di++){
        h+='<div style="margin:10px 0;padding:10px;background:#fff;border:1px solid #e9d5ff;border-radius:9px;"><b>'+(di+8)+'. '+escapeHTML(rhdDeepPrompts[di][0])+'</b><p><b>คำถามถึงตัวเอง:</b> '+escapeHTML(rhdDeepPrompts[di][1])+'</p><p><b>เสียงสะท้อนจากสถานการณ์นี้:</b> '+escapeHTML(rhdDeepPrompts[di][2])+'</p></div>';
      }
      h+='</div>';
      h+='</div>';
      h+='<div class="rhd-section rhd-situation-guidance" style="background:#fffaf5;border:1px solid #f3d7bf;border-radius:10px;padding:11px;"><b>🌱 วิธีดูแลตัวเองให้สอดคล้องกับสถานการณ์นี้</b><p>'+escapeHTML(blendRhdSentence(rhdOverallText,matrixInsights.lifePath,'lifePath'))+'</p><p><b>แนวทางที่เข้ากับวิธีรับมือของคุณ:</b> '+escapeHTML(blendRhdSentence(rhdCopingText,matrixInsights.resource,'resource'))+'</p><p><b>จุดที่อยากชวนให้ระวังอย่างอ่อนโยน:</b> '+escapeHTML(blendRhdSentence(rhdCautionText,matrixInsights.center,'center'))+'</p><p><b>ก้าวถัดไปที่พอทำได้:</b> '+escapeHTML(blendRhdSentence(rhdDecisionText,matrixInsights.lesson,'lesson'))+'</p></div>';
    }
    h += '<div class="rhd-note">ข้อความเหล่านี้เป็นเพียงกระจกสะท้อนให้คุณสำรวจใจ ไม่ใช่การอ่านใจหรือคำตัดสินตายตัว คุณเป็นคนที่รู้จักตัวเองได้ลึกที่สุด และเลือกตอบกลับเสียงข้างในในแบบของคุณได้เสมอ</div>';
    h += '</div>';
    return h;
  }

  // ปรับถ้อยคำคำทำนายทุก Engine ให้ตรงไปตรงมาและอ่านง่ายขึ้น โดยไม่แตะสูตรหรือข้อมูลคำนวณ
  function hideCalculationDisclosure(root) {
    if (!root || !root.querySelectorAll) return;
    // ซ่อนเฉพาะองค์ประกอบที่เป็นข้อมูลคำนวณดิบโดยตรง ไม่ลบคำทำนายทั้งกล่อง
    var rawSelectors = '.num-grid,.num-tile,.god-code-row,.rhd-grid,.rhd-tile,.calculation-trace,.formula-details,[data-calculation-raw="true"]';
    root.querySelectorAll(rawSelectors).forEach(function(node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });

    // ตัดเฉพาะข้อความที่เปิดเผยรหัสหรือตัวเลขเบื้องหลัง โดยรักษาคำทำนายรอบข้างไว้
    var rawPatterns = [
      /รหัส(?:คำทำนาย(?:พื้นฐาน|เฉพาะหัวข้อนี้)?|พื้นดวง|โหรกระต่าย|กระต่าย)(?:เลข)?\s*[:：]?\s*[0-9๐-๙]+/g,
      /เลข(?:โหรกระต่าย|กระต่าย|เทพประจำตัว)(?:เลข)?\s*[:：]?\s*[0-9๐-๙]+/g,
      /เลขชื่อ-สกุลของคุณอยู่ที่\s*[0-9๐-๙]+/g,
      /พลังวันเกิด\s*[^()·,;]*?\s*กำลัง\s*[0-9๐-๙]+/g,
      /(?:R[1-4]|ผลรวม(?:สุดท้าย)?|ตัวคูณ)\s*[:=]\s*[0-9๐-๙]+/gi
    ];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var textNodes = [];
    var current;
    while ((current = walker.nextNode())) textNodes.push(current);
    textNodes.forEach(function(node) {
      var value = node.nodeValue || '';
      rawPatterns.forEach(function(pattern) {
        pattern.lastIndex = 0;
        value = value.replace(pattern, '');
      });
      if (value !== node.nodeValue) node.nodeValue = value;
    });

    // เอากล่อง metadata ที่เหลือเพียงป้ายกำกับเปล่าออก โดยไม่แตะกล่องคำทำนายที่มีเนื้อหา
    root.querySelectorAll('.pred-section-item,.topic-line,.mini-h').forEach(function(node) {
      var text = (node.textContent || '').replace(/[\s\u200b\u200c\u200d·:：🐇🔢📌]/g, '');
      if (!text && node.parentNode) node.parentNode.removeChild(node);
    });
  }

  function improvePredictionReadability(root, rabbitNum, featureKey, inputData) {
    if (!root) return;
    // ทุกผลลัพธ์ถูกระบุ Engine และฟีเจอร์อย่างชัดเจนก่อนจัดรูปแบบ
    // การตรวจข้อความซ้ำจะทำภายในผลลัพธ์ของฟีเจอร์นี้เท่านั้น
    var engineScope = featureKey === 'god' ? 'engine2' :
      (featureKey === 'oreguram' ? 'engine3' :
      (featureKey === 'tarotRune' ? 'engine4' : 'engine1'));
    root.setAttribute('data-rabbitastro-engine', engineScope);
    root.setAttribute('data-rabbitastro-feature', String(featureKey || 'unknown'));
    var resultTitle = root.querySelector ? root.querySelector('.card-title') : null;
    var resultTitleText = resultTitle ? (resultTitle.textContent || '') : '';
    // ใช้แนวทางการสื่อสารที่อ่อนโยนกับทุก Engine โดยคงเนื้อหาหลักและผลคำนวณเดิม
    var isEngineOne = /ผลการวิเคราะห์พื้นดวงตามโหรกระต่าย|ผลการวิเคราะห์ดวงชะตาบุคคล/.test(resultTitleText);
    var replacements = [
      [/พลังงานขับเคลื่อนเปิดกว้าง/g, 'มีโอกาสเริ่มต้นสิ่งใหม่'],
      [/พลังบวกหนุนนำ/g, 'มีปัจจัยช่วยสนับสนุน'],
      [/ดวงชะตา/g, 'ภาพรวมดวง'],
      [/เจ้าชะตา/g, 'ตัวคุณ'],
      [/มีเกณฑ์/g, 'มีโอกาส'],
      [/จังหวะชีวิต/g, 'ช่วงชีวิต'],
      [/จังหวะทอง/g, 'ช่วงที่โอกาสดี'],
      [/พุ่งทะยาน/g, 'ก้าวหน้าเร็ว'],
      [/ทะยาน/g, 'ก้าวหน้า'],
      [/เก็บเกี่ยวผลลัพธ์/g, 'ได้รับผลจากสิ่งที่ทำไว้'],
      [/เก็บเกี่ยว/g, 'ได้รับผลจากสิ่งที่ทำไว้'],
      [/คลี่คลายลง/g, 'เริ่มดีขึ้น'],
      [/คลี่คลาย/g, 'เริ่มดีขึ้น'],
      [/ภาวะทรงตัว/g, 'สถานการณ์ค่อนข้างคงที่'],
      [/สภาวะทางการเงินทรงตัว/g, 'รายรับรายจ่ายค่อนข้างคงที่'],
      [/สภาพคล่อง/g, 'เงินที่พร้อมใช้'],
      [/บริหารเงิน/g, 'จัดการเงิน'],
      [/รัดเข็มขัด/g, 'ลดค่าใช้จ่าย'],
      [/รากฐาน/g, 'พื้นฐาน'],
      [/ต่อยอด/g, 'นำไปพัฒนาต่อ'],
      [/สะสาง/g, 'จัดการให้เรียบร้อย'],
      [/คาราคาซัง/g, 'ค้างคา'],
      [/ยืดเยื้อ/g, 'ยืดเยื้อ'],
      [/เผชิญกับ/g, 'ต้องรับมือกับ'],
      [/ประคองตัว/g, 'รักษาสถานการณ์ให้มั่นคง'],
      [/ทุ่มเท/g, 'ลงแรงและเวลา'],
      [/พลิกแพลง/g, 'ปรับวิธี'],
      [/วิจารณญาณ/g, 'การคิดไตร่ตรอง'],
      [/อุปสรรค/g, 'ปัญหา'],
      [/ข้อพิพาท/g, 'ความขัดแย้ง'],
      [/บริวาร/g, 'คนรอบตัว'],
      [/นอบน้อม/g, 'สุภาพและให้เกียรติ'],
      [/ปิดดีล/g, 'ปิดข้อตกลง'],
      [/ดีล/g, 'ข้อตกลง'],
      [/แพสชัน/g, 'สิ่งที่สนใจ'],
      [/ออฟฟิศซินโดรม/g, 'อาการปวดเมื่อยจากการทำงาน'],
      [/สัญญาณเตือน/g, 'สิ่งที่ควรระวัง'],
      [/พิจารณา/g, 'ลองดู'],
      [/ดำเนินชีวิต/g, 'ใช้ชีวิต'],
      [/อย่างมีโครงสร้าง/g, 'อย่างเป็นขั้นตอน'],
      [/สม่ำเสมอ/g, 'ต่อเนื่อง'],
      [/โดยสังเขป/g, 'แบบสั้น ๆ'],
      [/ให้ถือเป็นสัญญาณ/g, 'ให้มองว่าเป็นสัญญาณ'],
      [/สิ่งที่ต้องระวัง/g, 'เรื่องที่อยากชวนให้ดูแลตัวเอง'],
      [/สิ่งที่ควรระวัง/g, 'เรื่องที่อยากชวนให้ดูแลตัวเอง'],
      [/ข้อควรระวัง/g, 'สิ่งที่ใจอยากให้ใส่ใจ'],
      [/จุดอ่อน/g, 'ด้านที่ต้องการความเข้าใจ'],
      [/คำเตือน/g, 'สิ่งที่อยากชวนให้สังเกต'],
      [/คุณจะต้อง/g, 'คุณอาจค่อย ๆ'],
      [/ไม่มีทางออก/g, 'ยังมองไม่เห็นทางออกในตอนนี้'],
      [/เป็นไปไม่ได้/g, 'อาจยังไม่ใช่จังหวะที่เหมาะ'],
      [/อย่าตำหนิตัวเอง/g, 'ลองพูดกับตัวเองอย่างเข้าใจแทนการตำหนิ'],
      [/ต้องแบกรับ/g, 'อาจกำลังแบกรับ'],
      [/ฝืนทน/g, 'ฝืนตัวเองต่อไป']
    ];
    // ปรับคำที่ฟังเหมือนตำราให้เป็นภาษาพูดที่อ่อนโยน เฉพาะ Engine 1 และไม่แตะ RHD
    if (isEngineOne) {
      replacements = replacements.concat([
        [/พื้นดวงนี้เป็นโครงของคนที่/g, 'ถ้ามองจากพื้นดวง คุณอาจเป็นคนที่'],
        [/ตัวตนที่แท้จริงของคุณคือ/g, 'ลึก ๆ แล้ว คุณอาจเป็นคนที่'],
        [/พรสวรรค์ติดตัวคือ/g, 'สิ่งที่คุณทำได้ดีโดยธรรมชาติคือ'],
        [/สิ่งที่อาจมองข้ามที่เจ้าตัวมองไม่เห็น/g, 'มุมที่คุณอาจยังไม่ทันสังเกต'],
        [/บทบาทต่อคนรอบข้างคือ/g, 'คนรอบตัวอาจมองคุณเป็นคนที่'],
        [/บทเรียนหลักของพื้นดวงนี้คือ/g, 'เรื่องสำคัญที่ชีวิตอาจกำลังชวนให้คุณเรียนรู้คือ'],
        [/จุดเปลี่ยนสำคัญของชีวิตมักมาในรูปของ/g, 'การเปลี่ยนแปลงครั้งสำคัญอาจเริ่มจาก'],
        [/จุดอ่อนของพื้นดวงนี้คือ/g, 'เรื่องที่คุณควรดูแลตัวเองเป็นพิเศษคือ'],
        [/พื้นดวงนี้เหมาะกับงานที่/g, 'คุณอาจรู้สึกเป็นตัวเองมากขึ้นกับงานที่'],
        [/ความรักของคุณจะยั่งยืนเมื่อ/g, 'ความรักน่าจะไปได้ดีเมื่อ'],
        [/คุณจะมีความสุขที่สุดเมื่อ/g, 'คุณอาจรู้สึกอิ่มใจมากขึ้นเมื่อ'],
        [/ต้องกำหนดวันพักล่วงหน้าเป็นวินัย ไม่ใช่รอให้เหนื่อยก่อน/g, 'ลองเผื่อเวลาพักไว้ก่อนที่จะหมดแรง ไม่ต้องรอให้ร่างกายประท้วง'],
        [/ชีวิตจะเปลี่ยนระดับทันที/g, 'คุณอาจเห็นความเปลี่ยนแปลงชัดขึ้นทีละน้อย'],
        [/โอกาสจะย้ายไปหาคนอื่น/g, 'โอกาสบางอย่างอาจผ่านไป จึงลองเริ่มจากก้าวเล็ก ๆ ที่ทำได้ตอนนี้'],
        [/คุณไม่ทนต่อความซ้ำเดิม/g, 'คุณอาจรู้สึกอึดอัดเมื่อทุกอย่างวนอยู่แบบเดิมนานเกินไป'],
        [/คุณมักไม่รู้ตัวว่า/g, 'บางครั้งคุณอาจไม่ทันสังเกตว่า'],
        [/ดวงนี้เกิดมาเพื่อ/g, 'คุณอาจมีจุดแข็งในการ'],
        [/บทบาทต่อคนรอบข้าง/g, 'สิ่งที่คนรอบตัวได้รับจากคุณ']
      ]);
    }
    // ใช้ภาษาที่ไม่ตัดสินและไม่กดดันกับทุก Engine รวมถึง Engine 2 ตามมาตรฐานใหม่
    replacements = replacements.concat([
      [/คุณต้องเข้มแข็ง/g, 'คุณไม่จำเป็นต้องเข้มแข็งตลอดเวลา'],
      [/ต้องอดทนอดกลั้น/g, 'ค่อย ๆ ให้เวลากับตัวเอง'],
      [/คุณไม่มีทางเลือก/g, 'ตอนนี้คุณอาจยังมองไม่เห็นทางเลือก'],
      [/คุณล้มเหลว/g, 'สิ่งที่เกิดขึ้นยังไม่เป็นอย่างที่หวัง'],
      [/เป็นความผิดของคุณ/g, 'ไม่จำเป็นต้องรีบโทษตัวเองกับสิ่งที่เกิดขึ้น'],
      [/คุณควบคุมอารมณ์ไม่ได้/g, 'ตอนนี้ความรู้สึกอาจหนักจนจัดการได้ยาก'],
      [/คุณอ่อนแอ/g, 'คุณกำลังเผชิญเรื่องที่ใช้พลังใจมาก'],
      [/จุดอ่อนของคุณ/g, 'ด้านที่ต้องการความเข้าใจและการดูแล'],
      [/คุณมักทำผิดพลาด/g, 'บางครั้งคุณอาจยังหาวิธีที่เหมาะกับตัวเองไม่เจอ'],
      [/ชีวิตจะต้อง/g, 'ชีวิตอาจ'],
      [/แน่นอนว่า/g, 'มีโอกาสว่า']
    ]);

    function walk(node) {
      if (node.nodeType === 3) {
        var value = node.nodeValue;
        for (var i = 0; i < replacements.length; i++) value = value.replace(replacements[i][0], replacements[i][1]);
        // เปลี่ยน text node เฉพาะเมื่อข้อความต่างจากเดิมจริง ๆ เพื่อลด DOM mutation จำนวนมาก
        if (value !== node.nodeValue) node.nodeValue = value;
        return;
      }
      if (node.nodeType !== 1 || /^(SCRIPT|STYLE|INPUT|TEXTAREA|SELECT|OPTION)$/i.test(node.tagName)) return;
      for (var child = node.firstChild; child; child = child.nextSibling) walk(child);
    }
    walk(root);
    // แปลงถ้อยคำที่เหลือในรอบเดียวกับการสร้างผล ไม่ใช้ MutationObserver แยกอีกตัว
    if (typeof simplifyPredictionOutput === 'function') simplifyPredictionOutput(root);

    // ปรับประโยคที่ยังเป็นภาษาเขียนหรือศัพท์กว้าง ๆ ให้เป็นภาษาพูดที่เข้าใจง่าย
    // ใช้เฉพาะข้อความที่แสดงผล ทั้งหน้า index และ Admin ไม่เปลี่ยนข้อมูลหรือสูตรคำนวณ
    var plainLanguageReplacements = [
      [/มีแนวโน้มที่จะ/g, 'มีโอกาสที่จะ'],
      [/มีความจำเป็นต้อง/g, 'อาจต้อง'],
      [/โดยเฉพาะอย่างยิ่ง/g, 'โดยเฉพาะ'],
      [/ในช่วงเวลาดังกล่าว/g, 'ในช่วงนั้น'],
      [/ในขณะเดียวกัน/g, 'ขณะเดียวกัน'],
      [/อย่างมีนัยสำคัญ/g, 'อย่างเห็นได้ชัด'],
      [/การสื่อสารอย่างตรงไปตรงมา/g, 'การพูดคุยกันให้ชัดเจน'],
      [/จัดลำดับความสำคัญ/g, 'เลือกทำเรื่องสำคัญก่อน'],
      [/ประเมินสถานการณ์/g, 'ดูสิ่งที่กำลังเกิดขึ้น'],
      [/ใช้วิจารณญาณ/g, 'คิดให้รอบคอบ'],
      [/เผชิญหน้ากับ/g, 'รับมือกับ'],
      [/ความสัมพันธ์ระหว่างบุคคล/g, 'ความสัมพันธ์กับคนอื่น'],
      [/ปัจจัยภายนอก/g, 'เรื่องจากคนหรือสถานการณ์รอบตัว'],
      [/ปัจจัยภายใน/g, 'ความคิดและความรู้สึกของตัวเอง'],
      [/แนวทางที่เหมาะสม/g, 'วิธีที่เหมาะกับคุณ'],
      [/กำหนดขอบเขต/g, 'บอกให้ชัดว่าอะไรที่คุณรับได้หรือไม่ได้'],
      [/ความคาดหวัง/g, 'สิ่งที่หวังไว้'],
      [/ความไม่แน่นอน/g, 'สิ่งที่ยังไม่ชัดเจน'],
      [/ภาระหน้าที่/g, 'หน้าที่ที่ต้องรับผิดชอบ'],
      [/ความรับผิดชอบ/g, 'สิ่งที่ต้องรับผิดชอบ'],
      [/การดำเนินการ/g, 'การลงมือทำ'],
      [/ดำเนินการ/g, 'ลงมือทำ'],
      [/ส่งผลกระทบต่อ/g, 'มีผลต่อ'],
      [/ส่งผลให้/g, 'ทำให้'],
      [/ส่งผลต่อ/g, 'มีผลต่อ'],
      [/ควรหลีกเลี่ยง/g, 'ลองเลี่ยง'],
      [/ความท้าทาย/g, 'เรื่องที่ต้องใช้ความพยายาม'],
      [/ข้อจำกัด/g, 'สิ่งที่ทำได้ไม่เต็มที่'],
      [/ทรัพยากรที่มีอยู่/g, 'เงิน เวลา และสิ่งที่คุณมี'],
      [/ทรัพยากร/g, 'สิ่งที่คุณมี'],
      [/บริหารจัดการ/g, 'จัดการ'],
      [/ไตร่ตรอง/g, 'คิดให้รอบคอบ'],
      [/พิจารณา/g, 'ลองคิดดู'],
      [/ทบทวน/g, 'กลับมาดูอีกครั้ง'],
      [/ประเด็น/g, 'เรื่อง'],
      [/ภาวะ/g, 'สภาพ'],
      [/เงื่อนไข/g, 'ข้อตกลง'],
      [/อุปสรรคขัดขวาง/g, 'สิ่งที่ทำให้ติดขัด'],
      [/อุปสรรค/g, 'เรื่องที่ทำให้ติดขัด'],
      [/เกื้อหนุน/g, 'ช่วยสนับสนุน'],
      [/สมประสงค์/g, 'ได้อย่างที่หวัง']
    ];
    var plainWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var plainNodes = [], plainNode;
    while ((plainNode = plainWalker.nextNode())) plainNodes.push(plainNode);
    plainNodes.forEach(function (textNode) {
      if (!textNode.nodeValue || !textNode.nodeValue.trim()) return;
      var value = textNode.nodeValue;
      plainLanguageReplacements.forEach(function (pair) {
        value = value.replace(pair[0], pair[1]);
      });
      if (value !== textNode.nodeValue) textNode.nodeValue = value;
    });

    // ปิดท้ายด้วยข้อความที่ช่วยให้คนอ่านไม่ใช้คำทำนายมาตัดสินคุณค่าของตัวเอง
    // หากกำลังเปราะบาง ให้ความปลอดภัยและการขอความช่วยเหลือมาก่อนการตีความคำทำนาย
    if (!root.querySelector('.rabbitastro-gentle-note')) {
      var gentleNote = document.createElement('div');
      gentleNote.className = 'pred-block rabbitastro-gentle-note';
      gentleNote.style.marginTop = '12px';
      gentleNote.style.background = '#f8fafc';
      gentleNote.style.borderColor = '#cbd5e1';
      gentleNote.style.borderLeft = '4px solid #94a3b8';
      gentleNote.style.lineHeight = '1.8';
      var gentleTitle = document.createElement('b');
      gentleTitle.textContent = '🤍 อยากให้คุณจำไว้อย่างหนึ่ง';
      var gentleText = document.createElement('div');
      gentleText.className = 'pred-section-item';
      gentleText.textContent = 'คำทำนายเป็นเพียงมุมมองหนึ่ง ไม่ใช่คำตัดสินหรือสิ่งที่กำหนดอนาคต คุณมีคุณค่าโดยไม่ต้องพิสูจน์ตัวเองด้วยความสำเร็จ การยอมรับ หรือการทำให้ทุกคนพอใจ หากกำลังเหนื่อย ให้พักและขอแรงจากคนที่ไว้ใจได้ หากมีความคิดไม่อยากมีชีวิตอยู่หรือทำร้ายตัวเอง อย่าอยู่ลำพัง และรีบติดต่อคนใกล้ชิด ผู้เชี่ยวชาญ หรือบริการฉุกเฉิน';
      gentleNote.appendChild(gentleTitle);
      gentleNote.appendChild(gentleText);
      root.appendChild(gentleNote);
    }

    // Render UI แยกตามหัวข้อคำทำนายที่ renderer สร้างไว้แล้ว
    // ไม่ตัดข้อความกลางประโยค/กลางหัวข้อ และไม่สร้างการ์ดจากการแบ่งจำนวนคำ
    // Engine 2 (god) คงรูปแบบเดิมทั้งหมด
    if (featureKey !== 'god') {
      var predictionGroups = Array.prototype.slice.call(root.querySelectorAll(
        '.pred-block:not(.god-conversation-block):not(.god-comfort-block):not(.rabbitastro-gentle-note)'
      ));
      predictionGroups.forEach(function(group) {
        group.classList.add('prediction-card-container');
        group.style.background = 'transparent';
        group.style.border = '0';
        group.style.boxShadow = 'none';
        group.style.padding = '0';
        group.style.marginTop = '12px';
      });

      var sectionSelector = [
        '.pred-section-item', '.rhd-section', '.rhd-tile', '.mth',
        '.dd-box', '.month-card', '.answer-box', '.role-box',
        '.matrix-subsection-label'
      ].join(',');
      var sectionItems = Array.prototype.slice.call(root.querySelectorAll(sectionSelector));
      sectionItems.forEach(function(item) {
        if (!item || !item.parentNode || item.classList.contains('prediction-subcard')) return;
        var nestedCard = item.parentElement && item.parentElement.closest
          ? item.parentElement.closest('.prediction-subcard')
          : null;
        if (nestedCard) return;

        item.classList.add('prediction-subcard');
        item.style.display = 'block';
        item.style.boxSizing = 'border-box';
        item.style.width = '100%';
        item.style.maxWidth = '100%';
        item.style.margin = '8px 0';
        item.style.padding = '11px 12px';
        item.style.border = '1px solid var(--border-color, #e5e7eb)';
        item.style.borderRadius = '12px';
        item.style.background = 'var(--card-bg, rgba(148,163,184,.06))';
        item.style.boxShadow = '0 1px 3px rgba(15,23,42,.04)';
        item.style.lineHeight = '1.75';
        item.style.overflowWrap = 'anywhere';
      });

      root.querySelectorAll('.prediction-card-container > h4').forEach(function(heading) {
        heading.style.display = 'block';
        heading.style.margin = '12px 0 7px';
        heading.style.padding = '0 2px';
        heading.style.fontSize = '15px';
        heading.style.lineHeight = '1.45';
      });


    }

    // ตรวจคำทำนายซ้ำเฉพาะภายใน Engine/ฟีเจอร์ที่กำลังแสดง
    // เปรียบเทียบเฉพาะบล็อกชนิดเดียวกันที่อยู่ในกลุ่มเนื้อหาเดียวกัน
    // ไม่ลบข้อความต่างบริบท เช่น คนละช่วงอายุ คนละศาสตร์ หรือหัวข้อคนละประเภท
    (function removeRepeatedPredictionOutput(engineKey, currentFeature) {
      var selector = [
        '.pred-section-item', '.rhd-section', '.rhd-tile', '.mth',
        '.dd-box', '.month-card', '.answer-box', '.role-box',
        '.matrix-inline-insight'
      ].join(',');
      function normalize(node) {
        return (node.textContent || '')
          .replace(/[\s\u200b\u200c\u200d]+/g, ' ')
          .replace(/[🔮🪞🤍🐇☀️🌿📌✨]/g, '')
          .replace(/[.!?。！？…,:：;；]+/g, '')
          .trim().toLowerCase();
      }
      function nodeKind(node) {
        return node.tagName + ':' + Array.prototype.slice.call(node.classList || []).sort().join('.');
      }
      var seen = Object.create(null);
      var blocks = Array.prototype.slice.call(root.querySelectorAll(selector));
      blocks.forEach(function(node) {
        if (!node || !node.parentNode || node.closest('.rabbitastro-gentle-note')) return;
        // ไม่ตรวจ parent ที่มีบล็อกคำทำนายอยู่ภายใน เพราะจะทำให้คนละหัวข้อถูกรวมเป็นก้อนเดียว
        if (node.querySelector && node.querySelector(selector)) return;
        var text = normalize(node);
        if (text.length < 65) return;
        var parent = node.parentElement;
        var groupKey = engineKey + '|' + currentFeature + '|' +
          (parent && parent.tagName ? parent.tagName : 'root') + '|' + nodeKind(node);
        var key = groupKey + '|' + text;
        if (seen[key]) node.parentNode.removeChild(node);
        else seen[key] = true;
      });
      // ย่อหน้าซ้ำจะถูกตรวจภายใน parent เดียวกันเท่านั้น เพื่อรักษาบริบทของแต่ละการ์ด
      var paragraphSeen = Object.create(null);
      Array.prototype.slice.call(root.querySelectorAll('p')).forEach(function(node) {
        if (!node || !node.parentNode || node.closest('.rabbitastro-gentle-note')) return;
        var text = normalize(node);
        if (text.length < 85) return;
        var key = engineKey + '|' + currentFeature + '|p|' +
          (node.parentElement ? node.parentElement.tagName + ':' + node.parentElement.className : '') + '|' + text;
        if (paragraphSeen[key]) node.parentNode.removeChild(node);
        else paragraphSeen[key] = true;
      });
    })(engineScope, featureKey);

    hideCalculationDisclosure(root);
    // แต่ละ Engine มีคำอ่านสังเคราะห์จากผลคำนวณของศาสตร์ประจำตัวเองแล้ว จึงไม่เติมข้อความกลางซ้ำทุกหน้า
  }

  // ---------- Engine 1: ดวงบุคคล ----------
  function renderPersonResult(data, fromButton) {
    var isBase = (currentMode === "base");
    var view = isBase ? currentBaseView : currentTopicView;

    // แต่ละส่วนมีฟังก์ชันคำนวณของตัวเอง   คำนวณเฉพาะตัวเลขที่ส่วนนั้นต้องใช้
    var featureKey = 'topicShort';
    if (view === 'natal') featureKey = 'base';
    else if (view === 'rhd') featureKey = 'rhd';
    else if (view === 'matrix') featureKey = 'matrix';
    else if (view === 'asc') featureKey = 'asc';
    else if (view === 'month') featureKey = 'topicMonth';

    if (!Engine || typeof Engine.calcPerson !== 'function') throw new Error('PERSON_ENGINE_MISSING');
    var calcFeature = (featureKey === 'rhd' || featureKey === 'matrix') ? 'base' : featureKey;
    var res = Engine.calcPerson({
      feature: calcFeature,
      fName: data.fName, fLast: data.fLast,
      bDay: data.bDay, bMonth: data.bMonth, bYear: data.bYear,
      bHour: data.bHour, bMin: data.bMin,
      noBirthTime: data.noBirthTime,
      category: currentCategory,
      subTopicKey: currentSubKey
    });

    // ใช้คำทำนาย Engine 1 ที่เผยแพร่จากคลังกลางแทนเฉพาะเนื้อหา ไม่เปลี่ยนสูตรคำนวณหรือรหัสผลลัพธ์
    var predictionAdapter = window.RABBITASTRO_PREDICTION_ADAPTER;
    if (predictionAdapter && typeof predictionAdapter.getEngine1Prediction === "function") {
      var managedBase = predictionAdapter.getEngine1Prediction("BASE_DEEP", res.baseCode);
      if (managedBase) res.baseDeep = managedBase;
      if (featureKey === "asc") {
        var managedAsc = predictionAdapter.getEngine1Prediction("ASC_DEEP", res.ascNum);
        var managedInner = predictionAdapter.getEngine1Prediction("ASC_INNER", res.ascInner);
        var managedFace = predictionAdapter.getEngine1Prediction("ASC_FACE", res.ascFace);
        if (managedAsc) res.ascDeep = managedAsc;
        if (managedInner) res.ascInnerDeep = managedInner;
        if (managedFace) res.ascFaceDeep = managedFace;
      }
    }

    var titleText;
    if (featureKey === 'base') {
      titleText = 'ผลการวิเคราะห์พื้นดวงตามโหรกระต่าย · พื้นดวงกำเนิด';
    } else if (featureKey === 'rhd') {
      titleText = 'ผลการวิเคราะห์พื้นดวงตามโหรกระต่าย · Rabbit’s Habit Design (RHD)';
    } else if (featureKey === 'matrix') {
      titleText = 'ผลการวิเคราะห์ตัวตนและจังหวะชีวิต · Matrix Destiny ร่วมกับโหรกระต่าย';
    } else if (featureKey === 'asc') {
      titleText = 'ผลการวิเคราะห์พื้นดวงตามโหรกระต่าย · ลัคนาราศี';
    } else if (featureKey === 'loveEntrant') {
      titleText = 'ผลการวิเคราะห์ดวงชะตาบุคคล · คนที่จะเข้ามา';
    } else {
      titleText = 'ผลการวิเคราะห์ดวงชะตาบุคคล · เรื่อง' + res.categoryName +
        (featureKey === 'topicMonth' ? ' · แนวโน้มรายเดือน 3 เดือน' : ' · ภาพรวมของเรื่องที่เลือก');
    }

    var body;
    if (featureKey === 'base') {
      body = renderBaseSection(res);
      body += renderAdminInnerReflection(data, 'person');
    } else if (featureKey === 'rhd') {
      body = renderRHDSection(res, featureKey, data);
    } else if (featureKey === 'matrix') {
      var matrixCards = matrixNarrativeCards(data, 'person');
      body = '<div class="pred-block matrix-feature-block" style="margin-top:16px;">' +
          '<h4>🔮 Matrix Destiny · อ่านตัวตนและจังหวะชีวิต</h4>' +
          '<div class="pred-section-item">ส่วนนี้แสดงคำอ่าน Matrix Destiny แยกจากคำทำนาย RHD โดยใช้ข้อมูลวันเกิดชุดเดียวกับโหรกระต่าย</div>' +
          (matrixCards || '<div class="pred-section-item">ยังไม่สามารถอ่าน Matrix Destiny ได้ กรุณาตรวจสอบวันเดือนปีเกิด</div>') +
        '</div>';
    } else if (featureKey === 'asc') {
      body = renderAscSection(res);
    } else if (featureKey === 'loveEntrant') {
      body = window.RABBITASTRO_ADMIN_MODE === true
        ? '<div class="pred-block"><h4>👤 คำทำนายเรื่องคนที่จะเข้ามา</h4><div class="pred-section-item">ย้ายคำทำนายส่วนนี้ไปแสดงรวมอยู่ใน Engine 1 · RHD แล้ว</div></div>'
        : renderLoveEntrantSection(res);
    } else if (featureKey === 'topicMonth') {
      body = renderTopicMonthSection(res);
    } else {
      body = renderTopicShortSection(res, calcTopicReading(res));
    }
    resultsBox.style.display = "block";
    var rhdBody = '';
    var resultTitleHtml = featureKey === 'base'
      ? '<span class="card-title result-heading">ผลการวิเคราะห์พื้นฐานชีวิตจากวันเกิดตามโหรกระต่าย<br>ภาพรวมพื้นฐานชีวิตจากวันเกิด</span>'
      : '<span class="card-title result-heading">' + titleText + '</span>';
    setSafeHTML(resultsBox, resultTitleHtml + body + rhdBody + featureCtaHtml(featureKey));
    improvePredictionReadability(resultsBox, (featureKey === 'topicShort' || featureKey === 'topicMonth') ? res.R4 : (res.baseCode || res.R4), featureKey, data);
    applyManagedRenderBlocks();
    if (fromButton) resultsBox.scrollIntoView({ behavior: 'smooth' });
    return true;
  }

  function renderTarotRuneStandaloneResult(data, fromButton) {
    var stage = 'เตรียมระบบ';
    if (!Engine || typeof Engine.calcPerson !== 'function') throw new Error('TAROT_RUNE_ENGINE_MISSING: ไม่พบฟังก์ชันคำนวณของ Engine 4');
    // ตรวจวันที่จริงด้วย ไม่ใช่ตรวจเพียงช่วงตัวเลข เพื่อกันวันอย่าง 31 ก.พ. ที่ทำให้สูตรรับค่าผิด
    stage = 'ตรวจสอบข้อมูลวันเกิด';
    var day = parseInt(data.bDay, 10), month = parseInt(data.bMonth, 10), year = parseInt(data.bYear, 10);
    if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year) || year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
      throw new Error('INVALID_BIRTH_DATE: กรุณาตรวจสอบวัน เดือน และปีเกิด (ปี ค.ศ.)');
    }
    var dateCheck = new Date(year, month - 1, day);
    if (dateCheck.getFullYear() !== year || dateCheck.getMonth() !== month - 1 || dateCheck.getDate() !== day) {
      throw new Error('INVALID_BIRTH_DATE: วันที่นี้ไม่มีอยู่จริง กรุณาตรวจสอบวันและเดือนเกิด');
    }
    stage = 'คำนวณไพ่ รูน และคริสตัล';
    var hour = data.noBirthTime ? 0 : parseInt(data.bHour || 0, 10);
    var minute = data.noBirthTime ? 0 : parseInt(data.bMin || 0, 10);
    if (!Number.isFinite(hour) || hour < 0 || hour > 23 || !Number.isFinite(minute) || minute < 0 || minute > 59) {
      throw new Error('INVALID_BIRTH_TIME: เวลาเกิดต้องอยู่ระหว่าง 00:00 ถึง 23:59 หรือเลือกไม่ทราบเวลาเกิด');
    }
    var res;
    try {
      res = Engine.calcPerson({
        feature: 'tarotRune', fName: data.fName || '', fLast: data.fLast || '',
        bDay: day, bMonth: month, bYear: year, bHour: hour, bMin: minute,
        noBirthTime: !!data.noBirthTime
      });
    } catch (calculationError) {
      calculationError.message = 'ขั้นตอน ' + stage + ' ล้มเหลว: ' + (calculationError.message || String(calculationError));
      throw calculationError;
    }
    stage = 'ตรวจสอบผลคำนวณ';
    if (!res || !res.birthCard || !res.eventCard || !res.dailyCrystalDate || !res.personalCrystal) {
      throw new Error('TAROT_RUNE_RESULT_INCOMPLETE: Engine 4 ส่งข้อมูลไพ่/คริสตัลกลับมาไม่ครบ');
    }
    stage = 'แสดงผลคำทำนาย';
    resultsBox.style.display = 'block';
    var body = '';
    try {
      body = renderTarotRuneSection(res, data);
    } catch (renderError) {
      // ป้องกันข้อผิดพลาดในส่วนตกแต่ง/คำอธิบายทำให้ผลคำนวณทั้งหมดหายไป
      console.error('Tarot/Rune detailed renderer failed; using safe fallback:', renderError);
      var bc = res.birthCard || {}, ec = res.eventCard || {}, pr = res.personalCrystal || {}, dc = res.dailyCrystalDate || {};
      var esc = function(v){return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
      body = '<div class="pred-block"><h4>🌙 ผลประจำตัว</h4><p><b>ไพ่ประจำตัว:</b> '+esc(bc.name || 'Not specified')+'</p>'+(res.rune ? '<p><b>รูนประจำตัว:</b> '+esc(res.rune[0]+' '+(res.rune[1]||''))+'</p>' : '')+'<p><b>คริสตัลประจำตัว:</b> '+esc(pr.name || 'ยังไม่ระบุ')+'</p></div>'+
        '<div class="pred-block"><h4>☀️ ผลประจำวัน</h4><p><b>ไพ่ประจำวัน:</b> '+esc(ec.name || 'Not specified')+'</p><p><b>รูนประจำวัน:</b> '+esc(res.dailyRune ? (res.dailyRune[0]+' '+(res.dailyRune[1]||'')) : 'ยังไม่ระบุ')+'</p><p><b>คริสตัลประจำวัน</b><br/><b>'+esc(dc.name || 'ยังไม่ระบุ')+'</b></p><p>แสดงข้อมูลที่มีอยู่ก่อน</p></div>';
    }
    setSafeHTML(resultsBox, '<span class="card-title result-heading">ผลการวิเคราะห์ไพ่ทาโรต์ + อักษรรูน · ร่วมกับโหรกระต่าย</span>' + body + featureCtaHtml('tarotRune'));
    try { improvePredictionReadability(resultsBox, res.R4 || res.baseCode, 'tarotRune', data); applyManagedRenderBlocks(); }
    catch (readabilityError) { console.warn('Tarot/Rune readability enhancement skipped:', readabilityError); }
    // การเลื่อนหน้าจอเป็นเพียงส่วนเสริม ต้องไม่ทำให้ผลคำนวณที่แสดงแล้วถูกแทนด้วย Error
    if (fromButton && resultsBox.scrollIntoView) { try { resultsBox.scrollIntoView({behavior:'smooth'}); } catch (scrollError) { console.warn('Tarot/Rune auto-scroll skipped:', scrollError); } }
    return true;
  }

  // ===== ตัวควบคุมปุ่มคำนวณแบบปลอดภัย =====
  // ใช้ event delegation เพื่อให้ปุ่มคำนวณยังทำงานได้ แม้มีส่วน UI อื่นเกิด error ระหว่างเริ่มต้น
  document.addEventListener("click", function (e) {
    var target = e.target && e.target.closest ? e.target.closest("#btnCalc") : null;
    if (!target || target.__horakHandled) return;
    target.__horakHandled = true;
    if (e) { e.preventDefault(); e.stopPropagation(); }
    try {
      var data = readSharedInputs();
      if (!isSharedComplete(data)) {
        if (resultsBox) {
          resultsBox.style.display = "block";
          setSafeHTML(resultsBox, '<div class="god-detail-box warn"><b>⚠️ กรุณากรอกข้อมูลให้ครบ</b><br/>กรอกชื่อ นามสกุล วัน เดือน และปีเกิด ก่อนกดคำนวณ</div>');
          resultsBox.scrollIntoView({behavior:"smooth"});
        }
        return;
      }
      var active = activeTabId();
      var ok = showResultFor(active || "tabPerson", true);
      if (!ok && resultsBox) {
        resultsBox.style.display = "block";
        setSafeHTML(resultsBox, '<div class="god-detail-box warn"><b>⚠️ ยังไม่สามารถแสดงคำทำนายได้</b><br/>กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง</div>');
      }
    } catch (err) {
      console.error("Horakratai main calculation error:", err);
      if (resultsBox) {
        resultsBox.style.display = "block";
        setSafeHTML(resultsBox, '<div class="god-detail-box warn"><b>⚠️ ระบบคำนวณขัดข้อง</b><br/>ไม่สามารถแสดงผลได้ในขณะนี้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง</div>');
      }
    } finally {
      setTimeout(function(){ target.__horakHandled = false; }, 0);
    }
  }, true);

  var btnCalcTarotRune = document.getElementById("btnCalcTarotRune");
  window.addEventListener("rabbitastro:predictions-updated", function () {
    if (!resultsBox || resultsBox.style.display !== "block") return;
    var active = activeTabId();
    if (!active) return;
    try { showResultFor(active, false); }
    catch (error) { console.warn("Published prediction refresh skipped:", error); }
  });

  if (btnCalcTarotRune) btnCalcTarotRune.addEventListener("click", function(e){
    if(e) e.preventDefault();
    if(resultsBox){ resultsBox.style.display='none'; resultsBox.innerHTML=''; }
    try { showResultFor('tabTarotRune', true); } catch(err) {
      console.error('Horakratai Tarot/Rune calculation error:',err);
      var tarotRuneError = (err && err.message) ? String(err.message) : String(err || 'ไม่ทราบสาเหตุ'); if (err && err.stack) console.error('Engine 4 Tarot/Rune error stack:', err.stack);
      if(resultsBox){
        var safeError = tarotRuneError.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
        resultsBox.style.display='block';
        setSafeHTML(resultsBox,'<div class="god-detail-box warn"><b>⚠️ ระบบไพ่ทาโรต์ + รูนขัดข้อง</b><br/>ไม่สามารถแสดงผลได้ในขณะนี้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง</div>');
      }
    }
  });

  // สร้างบทนำคำทำนายที่อ้างอิงข้อมูลจริงของแต่ละบุคคล ใช้ร่วมกันทั้ง Front และ Admin
  function personalizedReadingLead(data, rabbitNumber, contextLabel) {
    data = data || {};
    var firstName = String(data.fName || '').trim();
    var date = new Date(parseInt(data.bYear,10), parseInt(data.bMonth,10)-1, parseInt(data.bDay,10));
    var weekdayNames = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
    var weekday = weekdayNames[date.getDay()] || '';
    var dayPower = Engine && typeof Engine.getDayPower === 'function' ? Engine.getDayPower(new Date(date.getFullYear(),date.getMonth(),date.getDate())) : null;
    var nameData = Engine && typeof Engine.calcNameNumber === 'function' ? Engine.calcNameNumber(data.fName || '',data.fLast || '') : null;
    var safeName = typeof escapeHTML === 'function' ? escapeHTML(firstName) : firstName.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});
    var identity = nameData && nameData.prediction ? 'ความหมายจากชื่อและนามสกุลของคุณ' : 'ข้อมูลชื่อของคุณ';
    var power = dayPower ? 'แนวโน้มจากวันเกิด ' + dayPower.name : 'วันเกิด ' + weekday;
    return '<div class="pred-section-item personal-reading-lead" style="margin:10px 0;padding:11px 13px;border-left:4px solid #b77945;background:#fffaf5;border-radius:9px;line-height:1.85;">' +
      '<b>✦ อ่านจากข้อมูลเฉพาะตัว' + (safeName ? 'ของคุณ ' + safeName : '') + '</b><br/>' +
      'คำอ่าน' + (contextLabel ? 'เรื่อง' + contextLabel : 'ครั้งนี้') + ' เชื่อมโยงความหมายจากวันเกิด' + weekday + ' (' + power + ') ร่วมกับ' + identity + ' ตามแนวทางโหรกระต่าย จึงสะท้อนทั้งพื้นนิสัย จุดแข็ง และวิธีรับมือของคุณ ไม่ใช่คำทำนายกลางที่ใช้แทนกันได้ทุกคน' +
      '<br/><span style="display:block;margin-top:6px;color:#765b4b;">ลองอ่านสิ่งที่ตามมาเหมือนบทสนทนากับจิตใต้สำนึกของตัวเองนะ ประโยคไหนตรงกับใจค่อยเก็บไว้ ส่วนไหนไม่ตรงก็ไม่จำเป็นต้องฝืนเชื่อ คุณมีสิทธิ์รู้สึก ตั้งคำถาม และเลือกเส้นทางของตัวเองเสมอ</span>' +
      '</div>';
  }

  // ---------- Engine 2: องค์เทพประจำตัว ----------
  function renderGodResult(data, fromButton) {
    var params = {
      fName:data.fName, fLast:data.fLast,
      bDay:data.bDay, bMonth:data.bMonth, bYear:data.bYear,
      bHour:data.bHour, bMin:data.bMin, noBirthTime:data.noBirthTime
    };
    var godRes = Engine.calcGod(params);
    var god = godRes.godInfo || {}, ritual = godRes.godRitual || {};
    var deityNum = parseInt(godRes.godNum, 10) || 1;
    // ใช้เลขกระต่ายจากพื้นดวงตาม Engine โหรกระต่าย ไม่ใช้เลขเทพเป็นตัวเขียนคำทำนาย
    var rabbitRes = Engine.calcPerson(Object.assign({}, params, {feature:'base'})) || {};
    var rabbitNum = parseInt(rabbitRes.baseCode, 10) || 9;
    var rabbitInfo = (Engine.RABBITS && Engine.RABBITS[rabbitNum]) || {name:'พบทางออก',desc:'ค่อย ๆ มองหาทางเลือกที่เหมาะกับตัวเอง'};

    var rabbitMessages = {
      1: {message:'ถึงเวลาลองเริ่มสิ่งที่คุณคิดไว้มานานแล้ว ไม่จำเป็นต้องรอให้ทุกอย่างพร้อม 100% เลือกก้าวเล็ก ๆ ที่ทำได้วันนี้ แล้วค่อยปรับระหว่างทาง แต่อย่าลืมบอกคนที่เกี่ยวข้องให้เข้าใจตรงกัน', action:'เลือกเป้าหมายหนึ่งอย่าง แล้วลงมือทำขั้นแรกภายในวันนี้ อย่าแบกทุกอย่างไว้คนเดียว'},
      2: {message:'ตอนนี้คุณไม่จำเป็นต้องรีบตัดสินใจ ฟังข้อมูลให้ครบ สังเกตการกระทำมากกว่าคำพูด แล้วค่อยเลือกทางที่เหมาะกับตัวเอง การรออย่างมีสติไม่ใช่ความล่าช้า แต่ต้องรู้ด้วยว่ากำลังรออะไร', action:'รวบรวมข้อมูลที่ยังขาด ถามในสิ่งที่สงสัย และกำหนดเวลาทบทวนเพื่อตัดสินใจให้ชัด'},
      3: {message:'ถ้าคุณเห็นโอกาสและอยากเดินหน้า ให้ใช้พลังนั้นลงมือทำได้เลย คุณไม่จำเป็นต้องทำทุกอย่างพร้อมกัน เลือกเรื่องที่สำคัญที่สุดก่อน แล้วพาตัวเองไปทีละขั้น ระวังอย่ารับหลายเรื่องจนหมดแรง', action:'จัดลำดับความสำคัญ เลือกหนึ่งเรื่องที่อยากให้คืบหน้า แล้วทำให้เห็นผลเป็นรูปธรรม'},
      4: {message:'ก่อนจะเดินหน้าต่อ ขอให้ตรวจรายละเอียดให้รอบคอบอีกครั้ง โดยเฉพาะเรื่องเงิน ข้อตกลง และคำสัญญา การชะลอเพื่อตรวจสอบไม่ได้แปลว่าคุณพลาดโอกาส แต่ช่วยลดปัญหาที่แก้ทีหลังได้ยาก', action:'ตรวจข้อเท็จจริงและเงื่อนไขสำคัญ หากยังไม่แน่ใจให้ถามเพิ่มก่อนตกลงหรือลงทุน'},
      5: {message:'ช่วงนี้คุณอาจต้องถอยออกมาพักและเก็บแรงก่อน ไม่จำเป็นต้องอธิบายทุกอย่างให้ทุกคนเข้าใจทันที ดูแลพื้นฐานของตัวเองให้ดี แล้วค่อยกลับไปจัดการเรื่องสำคัญเมื่อพร้อม อย่าปล่อยให้ความเงียบกลายเป็นการหลบปัญหานานเกินไป', action:'กันเวลาพัก จัดการเรื่องจำเป็นทีละอย่าง และเลือกคนที่ไว้ใจได้สักคนเพื่อพูดคุยเมื่อรู้สึกหนักใจ'},
      6: {message:'ถ้าวิธีเดิมทำให้คุณติดอยู่ที่เดิม ลองเปลี่ยนวิธีหรือมุมมองดูได้ คุณไม่จำเป็นต้องฝืนเส้นทางเดิมเพียงเพราะเริ่มมาแล้ว แต่ก่อนเปลี่ยนแผน ควรดูผลกระทบและเลือกทางใหม่ที่ทำได้จริง', action:'ทบทวนว่าอะไรไม่ได้ผล แล้วปรับเพียงหนึ่งอย่างก่อนประเมินผล ไม่ต้องเปลี่ยนทุกอย่างพร้อมกัน'},
      7: {message:'บางคำตอบอาจอยู่ในเรื่องที่คุณเคยผ่านมาก่อน ลองกลับไปดูว่าอะไรเคยได้ผล อะไรทำให้สะดุด และมีสิ่งไหนที่ยังแก้ไขได้ คุณไม่จำเป็นต้องโทษตัวเองกับอดีต ใช้ประสบการณ์เป็นข้อมูลเพื่อเลือกครั้งต่อไปให้ดีขึ้น', action:'ทบทวนบทเรียนจากเรื่องเดิมหนึ่งเรื่อง แล้วกำหนดว่าจะทำต่างจากเดิมอย่างไร'},
      8: {message:'คุณไม่จำเป็นต้องเร่งให้ทุกอย่างเดินหน้าในทันที บางช่วงการรักษาสิ่งที่มีอยู่และดูแลใจตัวเองก็สำคัญพอ ๆ กับการเติบโต ใช้เวลานี้จัดระเบียบชีวิตและรักษาพลัง แต่ยังคงขยับเรื่องเล็ก ๆ ที่จำเป็นต่อไป', action:'ลดสิ่งที่ไม่จำเป็น จัดเวลาพัก และรักษากิจวัตรที่ช่วยให้ชีวิตมั่นคง'},
      9: {message:'เรื่องที่ค้างคาอาจเริ่มเห็นทางออก หากคุณแยกปัญหาออกเป็นส่วน ๆ และจัดการทีละเรื่อง ไม่จำเป็นต้องแก้ทุกอย่างในวันเดียว ขอให้มองหาทางเลือกที่เป็นไปได้และกล้าขอความช่วยเหลือเมื่อจำเป็น', action:'เขียนปัญหาที่กังวลออกมา เลือกข้อที่จัดการได้ก่อนหนึ่งข้อ แล้วเริ่มลงมืออย่างเป็นขั้นตอน'}
    };
    var rabbitMessage = rabbitMessages[rabbitNum] || rabbitMessages[9];
    // บทสนทนาจากองค์เทพประจำตัว เขียนเป็นภาษาพูดโดยอิงความหมายเลขโหรกระต่าย
    // บทสนทนาในน้ำเสียงขององค์เทพที่คำนวณได้ โดยผูกกับเลขเทพ ไม่ใช่เลขกระต่าย
    var godConversation = {
      1: 'ลูกเอ๋ย… มีความฝันบางอย่างที่เจ้าเก็บเงียบ ๆ ไว้ในใจมานานหรือไม่ บางทีสิ่งที่ทำให้เจ้ายังไม่เริ่ม อาจไม่ใช่เพราะเจ้าไม่เก่งพอ แต่เป็นเพราะกลัวว่าจะผิดหวังอีกครั้ง ข้าอยากให้เจ้ารู้ว่า เจ้าไม่ต้องมั่นใจเต็มร้อยจึงจะเริ่มได้ แค่ซื่อตรงกับสิ่งที่หัวใจต้องการ แล้วค่อย ๆ ก้าวไปทีละก้าวก็พอ วันนี้ขอเพียงอย่าทอดทิ้งความหวังของตัวเองนะ',
      2: 'ลูกเอ๋ย… เจ้าไม่จำเป็นต้องรีบหาคำตอบเพื่อทำให้ทุกคนพอใจ บางครั้งเสียงรอบตัวก็ดังจนเราแทบไม่ได้ยินใจตัวเอง ลองให้เวลาตัวเองได้สงบลง แล้วถามอย่างอ่อนโยนว่า “จริง ๆ แล้ว ฉันต้องการอะไร และอะไรคือสิ่งที่ดีต่อฉัน” เจ้าไม่จำเป็นต้องตัดสินใจในวันที่ใจยังวุ่นวาย ค่อย ๆ ดูให้ชัด แล้วเลือกด้วยความเข้าใจ ไม่ใช่ด้วยความกลัวนะ',
      3: 'ข้าอยากให้เจ้ามองตัวเองด้วยสายตาที่เมตตากว่านี้หน่อย เจ้ามักเห็นสิ่งที่ยังทำไม่สำเร็จ จนลืมมองว่าตัวเองเดินมาไกลแค่ไหนแล้ว เจ้าไม่จำเป็นต้องเก่งทุกเรื่อง หรือทำให้ทุกคนพอใจในวันเดียว เลือกสิ่งสำคัญสักอย่าง แล้วลงมือด้วยแรงที่มี หากวันนี้ทำได้เพียงนิดเดียว นั่นก็ยังเป็นความก้าวหน้า จงอย่าลืมดูแลคนที่พาเจ้ามาถึงตรงนี้ด้วย… ก็คือตัวเจ้าเอง',
      4: 'ลูกเอ๋ย… ความใจดีของเจ้าเป็นสิ่งงดงาม แต่ไม่จำเป็นต้องแลกด้วยการยอมทุกอย่าง หากมีเรื่องใดทำให้ใจเจ้าไม่สบายใจ เจ้าสามารถหยุดถามให้ชัด และขอเวลาคิดได้ การตั้งขอบเขตไม่ได้แปลว่าเจ้าใจร้าย มันคือการดูแลตัวเองอย่างที่เจ้าสมควรได้รับ ก่อนฝากความหวังไว้กับคำพูดของใคร ขอให้ดูการกระทำและข้อเท็จจริงด้วยนะ',
      5: 'มานี่ก่อนลูก… หากช่วงนี้เจ้าเหนื่อย ก็ไม่ต้องฝืนยิ้มให้ใครเห็นตลอดเวลาก็ได้ เจ้าไม่จำเป็นต้องเป็นคนเข้มแข็งอยู่ฝ่ายเดียว และไม่ต้องแก้ทุกปัญหาให้เสร็จในวันนี้ ลองหายใจช้า ๆ ให้ตัวเองได้พัก โดยไม่ต้องรู้สึกผิด แล้วค่อยเริ่มจากสิ่งเล็กที่สุดที่ไหว หากความหนักในใจมากเกินกว่าจะรับไว้คนเดียว ขอให้เอื้อมมือหาคนที่เจ้าไว้ใจ เจ้าเองก็สมควรได้รับการดูแลเช่นกัน',
      6: 'ลูกเอ๋ย… การที่บางอย่างไม่เป็นไปตามที่หวัง ไม่ได้หมายความว่าเจ้าล้มเหลวเสมอไป บางครั้งมันกำลังบอกว่าวิธีเดิมอาจไม่เหมาะกับเจ้าอีกแล้ว เจ้าไม่จำเป็นต้องฝืนเพียงเพราะลงทุนลงแรงมาเยอะ ลองถามตัวเองว่า “ถ้าไม่ต้องกลัวคำตัดสินของใคร ฉันอยากปรับอะไรให้ชีวิตดีขึ้น” ไม่ต้องเปลี่ยนทุกอย่างในคราวเดียว เลือกก้าวใหม่ที่เป็นไปได้ แล้วอนุญาตให้ตัวเองเรียนรู้ระหว่างทางนะ',
      7: 'ข้าอยากให้เจ้าหยุดตำหนิตัวเองกับเรื่องที่ผ่านไปแล้วสักครู่ สิ่งที่เกิดขึ้นอาจมีทั้งความเสียใจและบทเรียน แต่ไม่ได้เป็นคำตัดสินว่าตัวเจ้าไม่มีค่า ลองมองอดีตด้วยความเข้าใจแบบที่เจ้าจะมอบให้คนที่รัก แล้วถามว่า “จากนี้ฉันอยากดูแลตัวเองให้ดีขึ้นอย่างไร” เจ้าเปลี่ยนสิ่งที่ผ่านมาไม่ได้ แต่ยังเลือกได้ว่าจะพาตัวเองเดินต่อไปแบบไหน ขอให้ใช้บทเรียนเป็นแสงนำทาง ไม่ใช่โซ่ที่ล่ามตัวเองไว้นะ',
      8: 'ลูกเอ๋ย… เจ้าไม่จำเป็นต้องพิสูจน์คุณค่าของตัวเองด้วยการทำงานไม่หยุด หรือรับทุกเรื่องไว้บนบ่า คุณมีคุณค่าแม้ในวันที่พัก แม้ในวันที่ยังไม่มีคำตอบ และแม้ในวันที่ทำได้ไม่เท่าที่ตั้งใจ ลองวางสิ่งที่ไม่จำเป็นลงบ้าง แล้วกลับมาดูแลสิ่งพื้นฐานในชีวิตทีละอย่าง การค่อย ๆ ประคองตัวเองให้มั่นคงไม่ใช่การถอยหลัง แต่เป็นการให้ใจมีแรงเดินต่อเมื่อถึงเวลา',
      9: 'ลูกเอ๋ย… หากตอนนี้ทุกอย่างดูพันกันยุ่งไปหมด อย่าเพิ่งตัดสินว่าตัวเองไม่มีทางออกนะ เมื่อใจเหนื่อย ปัญหาทุกเรื่องอาจดูใหญ่กว่าที่เป็นจริง ลองหยุดพัก แล้วแยกสิ่งที่กังวลออกมาทีละข้อ เลือกจัดการเพียงเรื่องเดียวที่พอเริ่มได้ก่อน เจ้าสามารถขอความช่วยเหลือได้ ไม่จำเป็นต้องผ่านทุกอย่างลำพัง แม้วันนี้ยังมองไม่เห็นทางทั้งหมด ก็ไม่เป็นไร ขอเพียงอย่าลืมว่าตัวเองยังมีสิทธิ์เริ่มต้นใหม่ทีละนิด'
    };
    var adminGodConversation = {
      1: 'ลูกเอ๋ย… ข้าคือท้าวเวสสุวรรณ ผู้ยืนเฝ้าประตูและคุ้มครองสิ่งที่เจ้าหวงแหน ข้าอยากให้เจ้าลองมองว่า บางครั้งกำแพงที่เจ้าสร้างขึ้นเพื่อป้องกันตัวเอง อาจสูงจนแม้แต่คนที่รักเจ้าก็เข้าไม่ถึง เจ้าไม่จำเป็นต้องระแวงทุกคนเพื่อให้ปลอดภัย จงเรียนรู้ที่จะดูการกระทำ วางขอบเขตให้ชัด และเปิดใจเท่าที่ใจเจ้าพร้อม ความเข้มแข็งที่แท้จริงไม่ใช่การไม่กลัว แต่คือการรู้ว่าอะไรควรปกป้อง และอะไรไม่จำเป็นต้องแบกอีกต่อไป',
      2: 'ลูกเอ๋ย… ข้าคือพระศิวะ ผู้ทำลายสิ่งเก่าที่หมดหน้าที่ เพื่อเปิดทางให้การเปลี่ยนแปลง ข้าอยากถามว่า เจ้ายังยึดตัวตนแบบเดิมไว้เพราะมันยังใช่ หรือเพราะกลัวว่าหากปล่อยไปแล้วจะไม่รู้ว่าตัวเองเป็นใคร? ความผิดพลาดในอดีตไม่ใช่ตัวตนทั้งหมดของเจ้า และการเปลี่ยนใจไม่ใช่ความพ่ายแพ้ จงกล้ามองความจริงที่ไม่สบายใจ แล้วเลือกวางสิ่งที่ทำให้เจ้าต้องฝืนเป็นคนอื่น เพื่อให้ตัวตนที่แท้จริงได้เติบโต',
      3: 'ลูกเอ๋ย… ข้าคือพระแม่ลักษมี ผู้เตือนให้เจ้ารู้จักคุณค่าและการรับสิ่งดีงาม ข้าอยากให้เจ้าถามตัวเองว่า เหตุใดเจ้าจึงต้องพยายามทำให้ตัวเองคู่ควรอยู่ตลอดเวลา? เจ้าไม่จำเป็นต้องสวยงาม สมบูรณ์แบบ ประสบความสำเร็จ หรือเป็นที่ต้องการของใครก่อน จึงจะมีคุณค่า ความรักที่ดีไม่ควรทำให้เจ้าต้องลดตัวเองลงเพื่อรักษามัน จงฝึกยอมรับความช่วยเหลือ คำชม และความรัก โดยไม่รีบคิดว่าต้องตอบแทนด้วยการเสียสละตัวเอง',
      4: 'ลูกเอ๋ย… ข้าคือพระพิฆเนศวร ผู้เปิดทางเมื่อเจ้ากล้าเรียนรู้จากอุปสรรค ข้าเห็นว่าเจ้าบางครั้งรอให้ทุกอย่างพร้อม หรือกลัวว่าหากเริ่มแล้วจะทำได้ไม่ดีพอ ข้าอยากให้เจ้ารู้ว่า ความไม่สมบูรณ์แบบไม่ใช่เหตุผลที่ต้องหยุดชีวิตไว้ เจ้าอาจกำลังใช้การคิดให้รอบคอบเป็นเกราะป้องกันความกลัวที่จะถูกตัดสิน ลองเริ่มจากก้าวเล็ก ๆ ยอมให้ตัวเองเรียนรู้ และอย่าใช้ความผิดพลาดเพียงครั้งเดียวมาตัดสินคุณค่าทั้งชีวิต',
      5: 'ลูกเอ๋ย… ข้าคือพระพรหม ผู้มองเห็นหลายบทบาทและหลายด้านในชีวิตเจ้า ข้าอยากถามว่า เจ้ากำลังใช้ชีวิตตามสิ่งที่หัวใจต้องการ หรือกำลังทำหน้าที่จนลืมไปว่าตัวเองก็เป็นคนคนหนึ่งที่ต้องการการดูแล? เจ้าไม่จำเป็นต้องเป็นลูกที่ดี คนรักที่ดี ผู้ทำงานที่ดี และที่พึ่งของทุกคนตลอดเวลา จนไม่มีพื้นที่ให้ความต้องการของตัวเอง จงอนุญาตให้ชีวิตมีสมดุล และยอมรับว่าเจ้ามีสิทธิ์เลือกเส้นทางที่เหมาะกับตัวเองด้วย',
      6: 'ลูกเอ๋ย… ข้าคือไฉ่ซิงเอี้ย ผู้เป็นสัญลักษณ์แห่งทรัพย์และความมั่นคง ข้าอยากให้เจ้ามองลึกลงไปว่า ความกังวลเรื่องเงินกำลังบอกอะไรเกี่ยวกับความรู้สึกปลอดภัยของเจ้า เจ้ากลัวการขาดแคลน กลัวเป็นภาระ หรือกลัวว่าหากไม่มีผลงานแล้วจะไม่มีใครเห็นคุณค่า? ทรัพย์สินช่วยให้ชีวิตมั่นคงได้ แต่ไม่ควรเป็นเครื่องตัดสินว่าเจ้ามีค่ามากน้อยเพียงใด จงวางแผนอย่างมีสติ พร้อมดูแลหัวใจที่อาจเหนื่อยจากการต้องมั่นคงให้ทุกคนเห็นอยู่เสมอ',
      7: 'ลูกเอ๋ย… ข้าคือพระแม่สุรัสวดี ผู้ดูแลปัญญา ความรู้ และเสียงที่เปล่งออกมาจากตัวตน ข้าอยากให้เจ้าฟังเสียงของตัวเองให้ชัด เจ้าเงียบเพราะกำลังเลือกคำอย่างรอบคอบ หรือเงียบเพราะกลัวว่าความคิดของตัวเองจะไม่ดีพอ? ความรู้ไม่จำเป็นต้องสมบูรณ์ก่อนจึงจะแบ่งปันได้ และเจ้าไม่จำเป็นต้องรู้ทุกอย่างเพื่อมีสิทธิ์พูด จงให้พื้นที่กับความคิดสร้างสรรค์ ความสงสัย และความผิดพลาด เพราะสิ่งเหล่านี้เป็นส่วนหนึ่งของการเติบโต',
      8: 'ลูกเอ๋ย… ข้าคือพระแม่กวนอิม ผู้เตือนให้เมตตาต่อความทุกข์ของสรรพชีวิต รวมถึงตัวเจ้าเองด้วย ข้าอยากให้เจ้าหยุดมองความอ่อนไหวเป็นข้อบกพร่อง บางทีเจ้าฝึกเข้าใจคนอื่นจนเก่ง แต่กลับไม่ยอมรับฟังความเจ็บปวดของตัวเอง เจ้าไม่จำเป็นต้องให้อภัยใครก่อนพร้อม ไม่จำเป็นต้องอยู่ในความสัมพันธ์ที่ทำร้ายใจเพื่อพิสูจน์ว่าเป็นคนดี เมตตาไม่ได้แปลว่าไร้ขอบเขต จงเริ่มจากการไม่ทอดทิ้งตัวเองในวันที่ใจเหนื่อย',
      9: 'ลูกเอ๋ย… ข้าคือพระแม่กาลี ผู้กล้าสบตาความจริงและตัดสิ่งที่กดทับชีวิต ข้าอยากให้เจ้ามองด้านที่เคยซ่อนไว้ ทั้งความโกรธ ความเจ็บ ความอิจฉา หรือความต้องการที่จะพูดว่าไม่ สิ่งเหล่านี้ไม่ได้ทำให้เจ้าเป็นคนเลวเสมอไป บางครั้งมันกำลังชี้ให้เห็นว่าขอบเขตของเจ้าถูกล้ำ หรือความต้องการสำคัญถูกมองข้าม จงใช้พลังนั้นเพื่อปกป้องตัวเองอย่างมีสติ ไม่ใช่ทำร้ายตัวเองหรือผู้อื่น และอย่ากลัวที่จะยอมรับความจริงที่ทำให้เจ้าเป็นอิสระ'
    };
    var godConversationText = window.RABBITASTRO_ADMIN_MODE ? (adminGodConversation[deityNum] || adminGodConversation[1]) : (godConversation[rabbitNum] || godConversation[9]);
    var h = '<span class="card-title">💌 เทพองค์นี้อยากจะบอกอะไรกับคุณ</span>';
    // ไม่แสดงกล่องอ่านจากข้อมูลเฉพาะตัวใน UI
    h += '<div class="god-card god-card-main">';
    h += '<div class="god-title">⛩️ ' + (god.name || '-') + ' <span class="god-type">' + (god.type || '') + '</span></div>';
    // ไม่แสดงรหัสหรือตัวเลขเบื้องหลังในหน้า UI
    h += '<div class="answer-box good god-message-box"><b>💌 ข้อความที่อยากให้คุณรับรู้</b><br/>' + rabbitMessage.message + '</div>';
    h += '<div class="god-lead"><b>🌿 ลองทำสิ่งนี้ต่อจากนี้</b><br/>' + rabbitMessage.action + '</div>';
    h += '<div class="god-detail-box" style="margin-top:10px;"><div class="god-detail-title">✨ ความหมายขององค์เทพในความเชื่อ</div>' + (god.bless || 'ใช้สติและความตั้งใจเป็นแนวทางในการดำเนินชีวิต') + '</div>';
    h += '</div>';
    // Keep worship instructions available in Admin, but hide them from the public Main page.
    if (window.RABBITASTRO_ADMIN_MODE) h += godRitualHtml(ritual);
    h += '<div class="pred-block god-conversation-block"><h4 style="color:#92400e;">' + (window.RABBITASTRO_ADMIN_MODE ? '🗣️ ถ้อยคำจาก ' + (god.name || 'องค์เทพประจำตัว') + ' ถึงหัวใจของคุณ' : '🗣️ ข้อความจากองค์เทพถึงหัวใจของคุณ') + '</h4>';
    h += '<div class="answer-box good god-message-box"><b>⛩️ ' + (god.name || 'เทพประจำตัว') + ' พูดกับคุณว่า...</b><br/>' + godConversationText + '</div>';
    if (window.RABBITASTRO_ADMIN_MODE) h += '<div class="pred-section-item" style="margin-top:8px;"><b>🌱 แก่นที่องค์เทพชวนให้สำรวจ:</b> ความกลัวที่ซ่อนอยู่ ความต้องการที่ไม่กล้าพูด และความเชื่อที่ใช้ตัดสินคุณค่าตัวเอง ลองเลือกเพียงประเด็นที่ตรงกับชีวิตจริง ไม่จำเป็นต้องยอมรับทุกข้อความในครั้งเดียว</div>';
    h += '<div class="pred-section-item" style="margin-top:10px;">ลองอ่านช้า ๆ แล้วสังเกตว่าประโยคไหนทำให้คุณหยุดคิดหรือรู้สึกบางอย่าง ไม่จำเป็นต้องเชื่อทุกคำ เลือกเก็บไว้เฉพาะสิ่งที่ช่วยให้เข้าใจตัวเองและดูแลชีวิตได้ดีขึ้น</div>';
    var godComfort = {
      1:'ถึงคุณคนที่พยายามเริ่มต้นอยู่เสมอ… คุณไม่จำเป็นต้องพิสูจน์ว่าตัวเองเก่งพอในทุกวัน แค่ยังไม่ทอดทิ้งสิ่งที่สำคัญกับใจ และยอมให้ตัวเองเริ่มจากก้าวเล็ก ๆ ก็มีความหมายมากแล้ว',
      2:'ถึงคุณที่คอยคิดถึงความรู้สึกของทุกคน… ความต้องการของคุณก็สำคัญไม่แพ้ใคร คุณไม่จำเป็นต้องตอบตกลงเพื่อรักษาความสัมพันธ์ทุกครั้ง คนที่เห็นคุณค่าของคุณควรมีพื้นที่ให้คุณเป็นตัวเองด้วย',
      3:'ถึงคุณที่พยายามทำให้หลายอย่างดีขึ้น… ขอให้คุณเห็นความพยายามของตัวเองบ้าง แม้วันนี้จะไปได้ไม่ไกลเท่าที่หวัง คุณก็ยังมีคุณค่า ไม่จำเป็นต้องเหนื่อยจนหมดแรงเพื่อให้สมควรได้รับคำชื่นชม',
      4:'ถึงคุณที่พยายามระวังไม่ให้ผิดพลาด… คุณมีสิทธิ์หยุดพักและค่อย ๆ ตัดสินใจ ไม่ต้องแบกหน้าที่ดูแลทุกอย่างไว้คนเดียว ความผิดพลาดไม่ได้ลบคุณค่าของคุณ และการขอความชัดเจนก็ไม่ใช่เรื่องน่าอาย',
      5:'ถึงคุณที่เหนื่อยมานาน… คุณไม่จำเป็นต้องยิ้มหรือเข้มแข็งให้ใครสบายใจตลอดเวลา วันนี้ถ้าทำได้แค่พัก หายใจ และดูแลตัวเองให้ผ่านไปอย่างอ่อนโยน นั่นก็เพียงพอแล้ว คุณเองก็สมควรได้รับการดูแล',
      6:'ถึงคุณที่กำลังลังเลว่าจะเปลี่ยนทางดีไหม… การเปลี่ยนใจไม่ได้แปลว่าที่ผ่านมาคุณเลือกผิดเสมอไป บางครั้งคุณแค่เติบโตและต้องการสิ่งที่เหมาะกับตัวเองมากขึ้น คุณค่อย ๆ ปรับได้ โดยไม่ต้องตำหนิตัวเอง',
      7:'ถึงคุณที่ยังนึกถึงเรื่องเก่า ๆ… คุณไม่จำเป็นต้องลงโทษตัวเองซ้ำเพื่อพิสูจน์ว่าได้เรียนรู้แล้ว คุณสามารถยอมรับสิ่งที่เกิดขึ้น เก็บบทเรียนไว้ และอนุญาตให้ตัวเองมีวันที่เบาสบายกว่านั้นได้',
      8:'ถึงคุณที่ผูกคุณค่าของตัวเองไว้กับความสำเร็จ… คุณมีความหมายแม้ในวันที่ยังทำอะไรไม่สำเร็จตามแผน การพักไม่ใช่ความล้มเหลว และคุณไม่จำเป็นต้องทำให้ทุกคนพอใจจึงจะคู่ควรกับความรักและความเข้าใจ',
      9:'ถึงคุณที่กำลังพยายามหาทางออก… คุณไม่จำเป็นต้องมองเห็นคำตอบทั้งหมดในวันนี้ ค่อย ๆ แก้ทีละเรื่อง และขอแรงช่วยเมื่อจำเป็นได้ การเดินช้าลงไม่ได้แปลว่าคุณแพ้ คุณยังมีโอกาสเริ่มใหม่ในจังหวะของตัวเอง'
    };
    h += '<div class="pred-block god-comfort-block" style="margin-top:12px;background:#fff7ed;border:1px solid #fed7aa;border-left:5px solid #ea580c;border-radius:12px;padding:13px;line-height:1.8;"><h4 style="margin:0 0 7px;color:#9a3412;">🤍 ประโยคที่อยากให้หัวใจของคุณได้ยิน</h4><div>' + (godComfort[rabbitNum] || godComfort[9]) + '</div><div style="margin-top:7px;font-size:12px;color:#7c5b4b;">ไม่จำเป็นต้องฝืนให้ตัวเองรู้สึกดีทันที แค่ค่อย ๆ รับฟังใจตัวเองก็พอ</div></div>';
    h += '</div>';
    h += '<p style="font-size:12px;color:var(--text-muted);margin-top:12px;">องค์เทพเป็นสัญลักษณ์ประกอบคำอ่าน โดยยึดพื้นดวงตามโหรกระต่ายเป็นหลัก</p>';
    h += featureCtaHtml('engine2');
    resultsBox.style.display = 'block';
    setSafeHTML(resultsBox, h);
    improvePredictionReadability(resultsBox, rabbitNum, 'god', data);
    applyManagedRenderBlocks();
    if (fromButton && typeof resultsBox.scrollIntoView === 'function') resultsBox.scrollIntoView({behavior:'smooth'});
    return true;
  }

  var btnCalcGod = document.getElementById("btnCalcGod");
  if (btnCalcGod) btnCalcGod.addEventListener("click", function(e){
    if(e)e.preventDefault(); if(resultsBox){resultsBox.style.display='none';resultsBox.innerHTML='';}
    try{showResultFor("tabGod",true);}catch(err){console.error("Horakratai personal deity calculation error:",err);if(resultsBox){resultsBox.style.display='block';setSafeHTML(resultsBox,'<div class="god-detail-box warn"><b>⚠️ ระบบค้นหาองค์เทพประจำตัวขัดข้อง</b><br/>กรุณาตรวจสอบข้อมูลที่กรอกแล้วลองกดคำนวณใหม่อีกครั้ง</div>');}}
  });

  // ---------- Engine 3: ตำราโอเรกุรัม คำทำนายที่อบอุ่นและชวนเข้าใจตัวเอง ----------
  // ปรับเฉพาะภาษาที่แสดงใน Engine 3 โดยไม่เปลี่ยนสูตรคำนวณหรือข้อมูลของ Engine อื่น
  function warmOreguramText(text) {
    if (text == null) return '';
    // ใช้ภาษาพูดที่บอกความหมายตรง ๆ แทนสำนวนทำนายแบบเก่า
    // ทำงานเฉพาะข้อความที่แสดงใน Engine 3 ทั้งหน้า Main และ Admin
    var value = modernOreguText(String(text));
    var plainReplacements = [
      [/มีแนวโน้มที่จะได้รับ/g, 'มีโอกาสได้รับ'],
      [/มีแนวโน้มจะได้รับ/g, 'มีโอกาสได้รับ'],
      [/มีเกณฑ์ได้รับ/g, 'มีโอกาสได้รับ'],
      [/มีเกณฑ์/g, 'มีโอกาส'],
      [/จะสมประสงค์/g, 'มีโอกาสได้ตามที่หวัง'],
      [/สมประสงค์/g, 'ได้ตามที่หวัง'],
      [/จะจบลงด้วยดี/g, 'มีโอกาสคลี่คลายไปในทางที่ดี'],
      [/จะเป็นจุดเปลี่ยนที่ดีของชีวิต/g, 'อาจเป็นจุดเริ่มต้นของการเปลี่ยนแปลงที่ดี'],
      [/ลาภผล/g, 'โชคหรือผลตอบแทน'],
      [/ลาภใหญ่/g, 'เงินก้อนหรือโอกาสพิเศษ'],
      [/เก็บเกี่ยว/g, 'รับผลจากสิ่งที่ลงมือทำ'],
      [/สภาพคล่อง/g, 'เงินที่หมุนเวียนใช้จ่าย'],
      [/กระแสเงินสด/g, 'เงินเข้าและเงินออก'],
      [/ระบายสต็อก/g, 'ขายสินค้าที่ค้างอยู่'],
      [/ต้นทุนบานปลาย/g, 'ค่าใช้จ่ายเพิ่มขึ้น'],
      [/ปิดดีล/g, 'ตกลงงานหรือปิดการเจรจา'],
      [/ปิดจ๊อบ/g, 'ทำงานให้เสร็จ'],
      [/โยกย้าย/g, 'ย้ายตำแหน่งหรือเปลี่ยนที่ทำงาน'],
      [/สะสาง/g, 'จัดการให้เรียบร้อย'],
      [/ค้างคาใจ/g, 'เรื่องที่ยังติดอยู่ในใจ'],
      [/ข้อพิพาท/g, 'ข้อขัดแย้ง'],
      [/ผู้มีอำนาจ/g, 'ผู้มีอำนาจตัดสินใจ'],
      [/ผู้ใหญ่/g, 'หัวหน้าหรือคนที่มีประสบการณ์'],
      [/บริวาร/g, 'คนรอบตัว'],
      [/คู่แข่ง/g, 'คนที่แข่งขันกับคุณ'],
      [/ศัตรู/g, 'คนที่ไม่ลงรอยกับคุณ'],
      [/เปิดทางดี/g, 'มีโอกาสที่ดีเข้ามา'],
      [/จังหวะดวงเปิด/g, 'ช่วงเวลาที่เหมาะสม'],
      [/ดวงเปิด/g, 'มีโอกาสที่เหมาะสม'],
      [/ตั้งรับ/g, 'รอดูสถานการณ์'],
      [/ออกตัวเด่นเกินไป/g, 'แสดงตัวหรือพูดมากเกินไป'],
      [/ใช้ความสงบสยบความเคลื่อนไหว/g, 'ใจเย็นและรอดูข้อมูลให้ชัดก่อน'],
      [/ยึดติดกับวิธีเดิมๆ?/g, 'ใช้วิธีเดิมต่อไปทั้งที่อาจไม่เหมาะแล้ว'],
      [/ยึดติดกับวิธีเดิม/g, 'ใช้วิธีเดิมต่อไปทั้งที่อาจไม่เหมาะแล้ว'],
      [/รัดเข็มขัด/g, 'ลดค่าใช้จ่ายที่ไม่จำเป็น'],
      [/มลายไป/g, 'ค่อย ๆ หมดไป'],
      [/คาราคาซัง/g, 'ยืดเยื้อ'],
      [/อย่างชัดเจน/g, 'ให้เห็นได้ชัด'],
      [/อย่าเพิ่ง/g, 'ยังไม่จำเป็นต้องรีบ'],
      [/ระวัง/g, 'ควรระมัดระวัง']
    ];
    plainReplacements.forEach(function (item) {
      value = value.replace(item[0], item[1]);
    });
    return value;
  }

  function oreguramSelfReflection(category) {
    var prompts = {
      work: 'เรื่องงานอาจแตะทั้งความมั่นคง ความสามารถ และความรู้สึกว่าตัวเองมีคุณค่า ลองถามใจตัวเองว่า งานแบบไหนที่ทำให้คุณเติบโต โดยไม่ต้องฝืนจนหมดแรง?',
      money: 'เรื่องเงินอาจทำให้ใจไม่มั่นคงได้ง่ายนะ ลองมองตัวเลขตามจริงโดยไม่ตำหนิตัวเอง แล้วถามว่า ตอนนี้สิ่งไหนจะช่วยให้คุณรู้สึกปลอดภัยขึ้นได้ทีละนิด?',
      love: 'ความรักไม่จำเป็นต้องให้คุณเดาใจอีกฝ่ายอยู่คนเดียว ลองสังเกตทั้งคำพูดและการกระทำ พร้อมถามตัวเองว่า ความสัมพันธ์แบบไหนที่ทำให้คุณรู้สึกได้รับความใส่ใจและเป็นตัวเองได้?',
      health: 'ขอให้คุณใจดีกับตัวเองเป็นพิเศษนะ ลองฟังสัญญาณจากร่างกายและให้ความสำคัญกับการดูแลที่เหมาะสม คุณไม่จำเป็นต้องเข้มแข็งหรือรับมือทุกอย่างเพียงลำพัง',
      interest: 'สิ่งที่คุณหวังอาจบอกอะไรบางอย่างเกี่ยวกับความต้องการในใจ ลองถามตัวเองว่า หากไม่ต้องกลัวว่าจะทำให้ใครผิดหวัง คุณอยากเลือกอะไรให้ตัวเองมากที่สุด?',
      other: 'ไม่ว่าเรื่องนี้จะลงเอยอย่างไร ความรู้สึกและความต้องการของคุณก็มีความหมาย ลองแยกสิ่งที่ควบคุมได้ออกจากสิ่งที่ควบคุมไม่ได้ แล้วเลือกดูแลส่วนที่อยู่ในมือของคุณก่อนนะ'
    };
    return prompts[category] || prompts.other;
  }

  function renderOreguramResult(data, fromButton, calculationTime) {
    if (!data) data = {};
    var q = document.getElementById('oreguramQuestion');
    var qId = q ? parseInt(q.value, 10) : 1;
    var activeQuestionBank = window.RABBITASTRO_ADMIN_MODE && Array.isArray(Engine.OREGURAM_ADMIN_QUESTIONS) ? Engine.OREGURAM_ADMIN_QUESTIONS : Engine.OREGURAM_QUESTIONS;
    if (!qId || !activeQuestionBank.some(function (x) { return x.id === qId; })) qId = 1;
    var res = Engine.calcOreguram({ questionId: qId, adminMode: !!window.RABBITASTRO_ADMIN_MODE, bDay: data.bDay, bMonth: data.bMonth, bYear: data.bYear, bHour: data.bHour, bMin: data.bMin, noBirthTime: !!data.noBirthTime, fName: data.fName || '', fLast: data.fLast || '', nowDate: calculationTime instanceof Date ? calculationTime : new Date() });
    var bi = res.bucketInfo || { chip: '', cls: '', emoji: '', label: 'ผลการอ่าน' };
    var h = '<span class="card-title">🔮 คำทำนายโอเรกุรัม</span>';
    // ไม่แสดงกล่องอ่านจากข้อมูลเฉพาะตัวใน UI
    h += '<div class="topic-line" style="margin-top:0;">❓ <b>คำถาม:</b> ' + warmOreguramText(res.questionText || '-') + '</div>';
    if (res.loveEntrant) {
      h += '<div class="pred-block" style="background:#fffaf5;border-color:#f3d7bf;border-left:5px solid #ea580c;">' + renderLoveEntrantSection(res.loveEntrant) + '</div>';
      h += featureCtaHtml('oreguLove');
      resultsBox.style.display = 'block';
      setSafeHTML(resultsBox, h);
      improvePredictionReadability(resultsBox, res.R4, 'oreguram', data);
      applyManagedRenderBlocks();
      if (fromButton && typeof resultsBox.scrollIntoView === 'function') resultsBox.scrollIntoView({ behavior: 'smooth' });
      return true;
    }
    h += '<div class="answer-box ' + (bi.cls || '') + '"><b>🎯 ผลคำทำนาย</b><br/>' + warmOreguramText(res.directAnswer || '-') + '</div>';
    h += '<div class="pred-block" style="background:#fffaf0;border-color:#fed7aa;border-left:5px solid #ea580c;"><h4 style="color:#9a3412;">🔮 รายละเอียดเพิ่มเติมของผลนี้</h4>';
    // ใช้ข้อความสั้นแบบภาษาพูดเหมือน Engine อื่น โดยยังอิงเลขพฤติกรรมกระต่าย
    var detail = res.detail || {};
    detail.summary = detail.summary || '';
    h += '<div class="pred-section-item" style="line-height:1.8;">' + warmOreguramText(detail.summary || '') + '</div>';
    if (window.RABBITASTRO_ADMIN_MODE === true) {
      var categoryDetail = res.catPrediction || {};
      var deepDetail = res.deep || {};
      var archDeep = res.archDeep || {};
      h += '<div class="pred-block" style="background:#f0f9ff;border-color:#bae6fd;border-left:5px solid #0284c7;">';
      h += '<h4 style="color:#075985;">📚 วิเคราะห์แนวโน้มและแนวทางปฏิบัติ · รายละเอียดสำหรับ Admin</h4>';
      h += '<div class="pred-section-item"><b>1. ภาพรวมแนวโน้มของเรื่องนี้</b><br/>' + warmOreguramText(categoryDetail.overview || res.directAnswer || '-') + '</div>';
      h += '<div class="pred-section-item"><b>2. รายละเอียดสถานการณ์</b><br/>' + warmOreguramText(categoryDetail.detail || detail.summary || res.directAnswer || '-') + '</div>';
      h += '<div class="pred-section-item"><b>3. ประเด็นหลักที่ควรให้น้ำหนัก</b><br/>' + warmOreguramText(deepDetail.focus || res.advice || 'พิจารณาข้อมูลและเงื่อนไขที่เกี่ยวข้องให้ครบก่อนตัดสินใจ') + '</div>';
      h += '<div class="pred-section-item"><b>4. จังหวะเวลาและสัญญาณที่ควรติดตาม</b><br/>' + warmOreguramText(deepDetail.timing || 'ติดตามความคืบหน้าจากเหตุการณ์จริง และประเมินสถานการณ์เป็นระยะ') + (deepDetail.sign ? '<br/><b>สัญญาณประกอบ:</b> ' + warmOreguramText(deepDetail.sign) : '') + '</div>';
      h += '<div class="pred-section-item"><b>5. สิ่งที่ควรลงมือทำ</b><br/>' + warmOreguramText(categoryDetail.advice || deepDetail.action || res.advice || 'แบ่งเรื่องที่ต้องจัดการเป็นขั้นตอน และเริ่มจากสิ่งที่ควบคุมได้') + '</div>';
      h += '<div class="pred-section-item"><b>6. ข้อควรระวัง</b><br/>' + warmOreguramText(deepDetail.caution || 'อย่าด่วนสรุปจากข้อมูลเพียงด้านเดียว ควรตรวจสอบรายละเอียดก่อนลงมือ') + '</div>';
      if (archDeep.deepen) h += '<div class="pred-section-item"><b>7. มุมมองเชิงลึกจากรหัสกระต่าย</b><br/>' + warmOreguramText(archDeep.deepen) + '</div>';
      if (archDeep.timeline) h += '<div class="pred-section-item"><b>จังหวะที่ควรติดตาม</b><br/>' + warmOreguramText(archDeep.timeline) + '</div>';
      var archAction = res.bucket === 'good' ? archDeep.goodBoost : (res.bucket === 'warn' ? archDeep.warnFix : archDeep.midBoost);
      if (archAction || archDeep.boost) h += '<div class="pred-section-item"><b>แนวทางต่อยอด</b><br/>' + warmOreguramText(archAction || archDeep.boost) + '</div>';
      if (archDeep.avoid) h += '<div class="pred-section-item"><b>สิ่งที่ควรหลีกเลี่ยง</b><br/>' + warmOreguramText(archDeep.avoid) + '</div>';
      h += '<div class="pred-section-item" style="font-size:12px;color:var(--text-muted);">รายละเอียดนี้อ้างอิงจากหมวดคำถาม รหัสคำทำนาย และข้อมูลประกอบที่ระบบคำนวณได้ ควรใช้เป็นแนวทางพิจารณาร่วมกับข้อเท็จจริง โดยเฉพาะเรื่องสุขภาพ กฎหมาย และการเงิน</div>';
      h += '</div>';
    }
    h += '</div>';
    h += '<div class="pred-block" style="background:#fff7fb;border-color:#fbcfe8;border-left:5px solid #ec4899;"><h4 style="color:#9d174d;">💗 ลองฟังใจตัวเองสักนิด</h4><div class="pred-section-item" style="line-height:1.85;">' + oreguramSelfReflection(res.category) + '</div><div class="pred-section-item" style="font-size:13px;color:#6b5360;">คำทำนายนี้เป็นเพียงมุมมองหนึ่ง ไม่ใช่คำตัดสินว่าชีวิตต้องเป็นแบบใด คุณยังมีสิทธิ์เลือก ตั้งขอบเขต และเปลี่ยนแปลงสิ่งต่าง ๆ ตามข้อมูลจริงและความต้องการของตัวเองนะ</div></div>';
    var ctaKey = res.category === 'work' ? 'oreguWork' : (res.category === 'money' ? 'oreguMoney' : (res.category === 'love' ? 'oreguLove' : 'oregu')); 
    h += featureCtaHtml(ctaKey);
    resultsBox.style.display = 'block';
    setSafeHTML(resultsBox, h);
    improvePredictionReadability(resultsBox, res.R4, 'oreguram', data);
    applyManagedRenderBlocks();
    if (fromButton && typeof resultsBox.scrollIntoView === 'function') resultsBox.scrollIntoView({ behavior: 'smooth' });
    return true;
  }

  var btnOregu = document.getElementById("btnCalcOreguram");
  if (btnOregu) btnOregu.addEventListener("click", function (e) {
    if (e) e.preventDefault();
    // จับเวลาท้องถิ่นทันทีเมื่อผู้ใช้กดปุ่ม เพื่อใช้เป็นส่วนหนึ่งของสูตรคำนวณ
    var calculationTime = new Date();
    try {
      var data = readSharedInputs();
      if (!isSharedComplete(data)) {
        alert("กรุณากรอกชื่อ-นามสกุล และวัน เดือน ปีเกิด ให้ครบก่อนคำนวณค่ะ");
        return;
      }
      var selectedOreguramQuestion = document.getElementById("oreguramQuestion");
      if (!selectedOreguramQuestion || !parseInt(selectedOreguramQuestion.value, 10)) {
        alert("กรุณาเลือกหมวดเรื่องและคำถามก่อนคำนวณค่ะ");
        return;
      }
      if (resultsBox) {
        resultsBox.style.display = "none";
        resultsBox.innerHTML = "";
      }
      renderOreguramResult(data, true, calculationTime);
    } catch (err) {
      console.error("Horakratai Oreguram calculation error:", err);
      if (resultsBox) {
        resultsBox.style.display = "block";
        setSafeHTML(resultsBox, '<div class="god-detail-box warn"><b>⚠️ ระบบคำนวณโอเรกุรัมขัดข้อง</b><br/>ไม่สามารถแสดงผลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง</div>');
      }
    }
  });
});
  