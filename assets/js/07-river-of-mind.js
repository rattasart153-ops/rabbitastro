/* Rabbitastro · The River of Mind
 * A shared reflective layer for every prediction engine.
 * This layer changes presentation only; calculation rules and source codes remain untouched.
 */
(function () {
  'use strict';

  var TARGETS = ['results', 'dailyElementBox'];
  var THEMES = [
    {
      id: 'agency',
      words: ['เลือก','ตัดสินใจ','ทางเลือก','เปลี่ยน','เริ่มต้น','เส้นทาง','อิสระ','ปรับแผน','เดินหน้า','หยุด'],
      drive: 'เรื่องนี้อาจชวนให้สำรวจความต้องการในการกำหนดทิศทางชีวิตด้วยตัวเอง ว่าคุณกำลังเลือกเพราะเห็นคุณค่าของเส้นทางนั้น หรือเพราะรู้สึกว่าจำเป็นต้องเดินต่อ',
      shadow: 'ลองสังเกตว่าความต้องการอิสระกำลังช่วยให้คุณเติบโต หรือบางครั้งทำให้การผูกพันและการทำสิ่งสำคัญให้ต่อเนื่องกลายเป็นเรื่องยาก',
      question: 'ถ้าคุณมีสิทธิ์ทบทวนการเลือกได้โดยไม่ต้องตำหนิตัวเอง คุณอยากรักษาส่วนไหนไว้ และอยากเปลี่ยนส่วนไหน?',
      choice: 'คุณไม่จำเป็นต้องเลือกสุดขั้วระหว่างอยู่ที่เดิมกับเริ่มใหม่ อาจทดลองปรับเพียงหนึ่งส่วน แล้วดูว่าชีวิตตอบสนองอย่างไร'
    },
    {
      id: 'security',
      words: ['เงิน','การเงิน','ทรัพย์','รายรับ','รายจ่าย','หนี้','บ้าน','งาน','มั่นคง','ปลอดภัย','ลงทุน'],
      drive: 'ประเด็นนี้อาจเกี่ยวข้องกับความต้องการมีฐานชีวิตที่มั่นคง ลองสำรวจว่าความมั่นคงสำหรับคุณหมายถึงเงิน เวลา ความสัมพันธ์ อิสระ หรือความสงบ',
      shadow: 'ความระมัดระวังช่วยปกป้องสิ่งสำคัญได้ แต่ถ้าความกลัวการสูญเสียเป็นผู้ตัดสินใจแทนทั้งหมด ก็อาจทำให้คุณไม่เห็นทางเลือกใหม่',
      question: 'สิ่งที่คุณกำลังรักษาไว้นั้นยังทำให้ชีวิตมั่นคงจริงหรือไม่ หรือเพียงช่วยให้คุ้นเคยกับสิ่งที่มีอยู่?',
      choice: 'แยกสิ่งจำเป็นออกจากสิ่งที่ทำเพราะความกลัว แล้วเลือกก้าวที่ดูแลทั้งความปลอดภัยและความต้องการระยะยาว'
    },
    {
      id: 'relationship',
      words: ['ความรัก','คู่รัก','คู่ครอง','ความสัมพันธ์','ครอบครัว','คนรอบตัว','สื่อสาร','เพื่อน','คนใกล้ตัว','ผิดหวัง'],
      drive: 'เรื่องนี้อาจสะท้อนความต้องการเชื่อมโยงกับผู้อื่น พร้อมกับความต้องการได้รับการเข้าใจและมีพื้นที่เป็นตัวเอง',
      shadow: 'ลองสังเกตว่าคุณกำลังดูแลความสัมพันธ์ด้วยความเต็มใจ หรือกำลังลดทอนความต้องการของตัวเองเพื่อหลีกเลี่ยงความขัดแย้งหรือการถูกปฏิเสธ',
      question: 'คุณสามารถพูดความต้องการที่แท้จริงได้มากแค่ไหน โดยไม่ต้องคาดเดาหรือรับผิดชอบความรู้สึกของทุกคน?',
      choice: 'ความสัมพันธ์ที่ดีควรมีพื้นที่ให้ทั้งการรับฟังและการตั้งขอบเขต ลองเริ่มจากการสื่อสารเรื่องเล็ก ๆ อย่างตรงไปตรงมา'
    },
    {
      id: 'expectation',
      words: ['คาดหวัง','พิสูจน์','ยอมรับ','ชื่อเสียง','แข่งขัน','ภาระ','หน้าที่','รับผิดชอบ','ผู้ใหญ่','เจ้านาย'],
      drive: 'ประเด็นนี้อาจชวนให้สำรวจความสัมพันธ์ระหว่างสิ่งที่คุณต้องการจริง ๆ กับภาพที่คุณรู้สึกว่าคนอื่นคาดหวังให้เป็น',
      shadow: 'ความรับผิดชอบเป็นสิ่งมีคุณค่า แต่บางครั้งอาจปะปนกับความกลัวว่าจะทำให้คนอื่นผิดหวัง จนแยกไม่ออกว่าสิ่งใดเป็นพันธะที่คุณเลือกเอง',
      question: 'ถ้าไม่มีใครตัดสินคุณ คุณยังอยากทำสิ่งนี้อยู่หรือไม่ และเพราะเหตุใด?',
      choice: 'รับฟังความคิดเห็นได้โดยไม่จำเป็นต้องให้ทุกความคิดเห็นกลายเป็นคำสั่ง ลองแยกคำแนะนำ ข้อตกลง และความคาดหวังที่ไม่ได้พูดออกจากกัน'
    },
    {
      id: 'uncertainty',
      words: ['ไม่แน่ใจ','รอ','ล่าช้า','ติดขัด','สับสน','ลังเล','ปัญหา','อุปสรรค','ความเสี่ยง','ไม่ชัด'],
      drive: 'ความไม่แน่นอนอาจทำให้คุณต้องการข้อมูลหรือหลักยึดเพิ่มขึ้น ลองสำรวจว่าคุณกำลังรอข้อมูลที่จำเป็น หรือกำลังรอความมั่นใจที่อาจไม่มีวันสมบูรณ์',
      shadow: 'การคิดรอบคอบช่วยลดความเสี่ยง แต่การทบทวนซ้ำโดยไม่มีข้อมูลใหม่อาจกลายเป็นวิธีเลื่อนการเลือกออกไป',
      question: 'ตอนนี้คุณต้องรู้อะไรเพิ่มจริง ๆ และมีส่วนไหนที่สามารถทดลองได้ แม้ยังไม่รู้ผลทั้งหมด?',
      choice: 'กำหนดก้าวเล็ก ๆ ที่ย้อนกลับหรือปรับได้ แล้วใช้ประสบการณ์จริงเป็นข้อมูลแทนการคาดเดาเพียงอย่างเดียว'
    },
    {
      id: 'wellbeing',
      words: ['สุขภาพ','ร่างกาย','พักผ่อน','เหนื่อย','ความเครียด','ดูแลตัวเอง','การนอน','อารมณ์'],
      drive: 'เรื่องนี้อาจชวนให้กลับมาฟังสัญญาณจากร่างกายและความรู้สึก รวมถึงสำรวจว่าคุณต้องการการพัก การสนับสนุน หรือการเปลี่ยนแปลงแบบใด',
      shadow: 'อย่าตีความความเหนื่อยว่าเป็นความล้มเหลว และอย่าใช้คำทำนายแทนการประเมินอาการหรือคำแนะนำจากผู้เชี่ยวชาญเมื่อมีปัญหาสุขภาพ',
      question: 'มีสัญญาณอะไรที่คุณรับรู้มาสักพักแล้ว แต่ยังไม่ได้ให้ความสำคัญอย่างจริงจัง?',
      choice: 'เริ่มจากสิ่งที่ดูแลได้ในชีวิตประจำวัน และขอความช่วยเหลือที่เหมาะสมเมื่อจำเป็น'
    },
    {
      id: 'growth',
      words: ['พัฒนา','เรียนรู้','พรสวรรค์','ความสามารถ','เติบโต','สร้างสรรค์','ผลงาน','ความสำเร็จ','โอกาส'],
      drive: 'ประเด็นนี้อาจเกี่ยวข้องกับความต้องการเติบโต สร้างสิ่งที่มีความหมาย หรือเห็นตัวเองเปลี่ยนแปลงไปจากเดิม',
      shadow: 'การพัฒนาอาจกลายเป็นแรงกดดันได้ หากคุณรู้สึกว่าต้องก้าวหน้าอยู่เสมอจึงจะมีคุณค่า',
      question: 'ถ้าไม่ต้องพิสูจน์อะไรให้ใครเห็น คุณยังอยากเรียนรู้หรือสร้างสิ่งนี้อยู่ไหม และอะไรทำให้มันมีความหมาย?',
      choice: 'ให้พื้นที่ทั้งกับการลงมือทำและการพัก ความก้าวหน้าไม่จำเป็นต้องเกิดขึ้นตลอดเวลา'
    }
  ];

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function detectTheme(text) {
    var normalized = String(text || '').toLowerCase();
    var scored = THEMES.map(function (theme) {
      var score = theme.words.reduce(function (total, word) {
        return total + (normalized.indexOf(word.toLowerCase()) >= 0 ? 1 : 0);
      }, 0);
      return { theme: theme, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    return scored[0].score > 0 ? scored[0].theme : {
      id: 'general',
      drive: 'ลองสังเกตว่าข้อความส่วนใดสะกิดใจคุณมากที่สุด เพราะความรู้สึกนั้นอาจเป็นจุดเริ่มต้นให้เห็นสิ่งที่กำลังให้ความสำคัญ',
      shadow: 'อย่าเพิ่งรับทุกข้อความเป็นข้อเท็จจริงเกี่ยวกับตัวเอง ใช้มันเป็นสมมติฐาน แล้วตรวจสอบกับประสบการณ์จริง',
      question: 'ส่วนไหนของคำอ่านที่ตรงกับประสบการณ์ของคุณ และส่วนไหนที่ไม่ตรงหรือยังไม่ชัด?',
      choice: 'เลือกเก็บเฉพาะมุมมองที่ช่วยให้เข้าใจตัวเองมากขึ้น คุณยังเป็นผู้ตัดสินใจว่าจะทำอะไรต่อ'
    };
  }

  function engineName(target, text) {
    if (target.id === 'dailyElementBox') return 'พลังประจำวัน';
    var title = target.querySelector('.card-title');
    var label = title ? title.textContent.trim() : '';
    if (/มูเทพ|เทพประจำตัว/.test(label + text)) return 'เทพประจำตัว';
    if (/โอเรกุรัม|OREGU/i.test(label + text)) return 'โอเรกุรัม';
    if (/ไพ่|ทาโรต์|รูน|TAROT/i.test(label + text)) return 'ไพ่และรูน';
    if (/RHD|Rabbit.?s Habit Design/i.test(label + text)) return 'Rabbit’s Habit Design';
    return 'โหรกระต่าย';
  }

  function buildPanel(target, theme, engine) {
    var panel = make('section', 'river-of-mind-panel');
    panel.setAttribute('aria-label', 'มุมสะท้อนตัวเองตามแนวทาง The River of Mind');
    panel.style.cssText = 'margin:16px 0 4px;padding:16px;border:1px solid #d8c8ee;border-radius:16px;background:linear-gradient(145deg,#fbf8ff,#fffaf5);color:#342b42;line-height:1.75;';

    var eyebrow = make('div', '', 'THE RIVER OF MIND · ' + engine.toUpperCase());
    eyebrow.style.cssText = 'font-size:11px;font-weight:800;letter-spacing:.08em;color:#76549a;margin-bottom:5px;';
    panel.appendChild(eyebrow);

    var heading = make('h3', '', 'อ่านคำทำนายเป็นกระจกสะท้อนตัวเอง');
    heading.style.cssText = 'font-size:17px;margin:0 0 6px;color:#49335f;';
    panel.appendChild(heading);

    var note = make('p', '', 'ข้อความด้านบนเป็นการตีความเชิงสัญลักษณ์และแนวโน้ม ไม่ใช่ข้อเท็จจริงตายตัวหรือคำตัดสินว่าคุณเป็นใคร ลองเทียบกับประสบการณ์จริงของตัวเอง');
    note.style.cssText = 'font-size:13px;margin:0 0 13px;color:#6c6174;';
    panel.appendChild(note);

    [
      ['สิ่งที่อาจกำลังขับเคลื่อนคุณ', theme.drive],
      ['เงาหรือแรงต้านที่ควรลองสังเกต', theme.shadow],
      ['คำถามกลับไปหาตัวเอง', theme.question],
      ['พื้นที่ที่คุณยังเลือกได้', theme.choice]
    ].forEach(function (item) {
      var block = make('div', 'river-reflection-block');
      block.style.cssText = 'padding:10px 0;border-top:1px solid rgba(118,84,154,.16);';
      var title = make('h4', '', item[0]);
      title.style.cssText = 'font-size:13px;margin:0 0 3px;color:#67468a;';
      var body = make('p', '', item[1]);
      body.style.cssText = 'font-size:13px;margin:0;color:#44394d;';
      block.appendChild(title);
      block.appendChild(body);
      panel.appendChild(block);
    });
    return panel;
  }

  function process(target, observer) {
    if (!target || !target.textContent || target.textContent.trim().length < 40) return;
    observer.disconnect();
    try {
      var old = target.querySelector('.river-of-mind-panel');
      if (old) old.remove();
      var text = target.textContent || '';
      var fingerprint = text.slice(0, 12000);
      if (target.getAttribute('data-river-source') === fingerprint) {
        if (old) target.appendChild(old);
        return;
      }
      var theme = detectTheme(text);
      var panel = buildPanel(target, theme, engineName(target, text));
      target.appendChild(panel);
      target.setAttribute('data-river-source', fingerprint);
    } finally {
      observer.observe(target, { childList: true, subtree: true, characterData: true });
    }
  }

  function init() {
    TARGETS.forEach(function (id) {
      var target = document.getElementById(id);
      if (!target || target.__riverObserver) return;
      var observer = new MutationObserver(function () { process(target, observer); });
      target.__riverObserver = observer;
      observer.observe(target, { childList: true, subtree: true, characterData: true });
      process(target, observer);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
