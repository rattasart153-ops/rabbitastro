
/* ชั้นการนำเสนอคำทำนายเป็นบทสนทนากับจิตใต้สำนึก: ใช้กับทุก Engine ยกเว้น Engine 2 */
(function () {
  'use strict';
  function startSubconsciousPresentation() {
    var box = document.getElementById('results');
    if (!box || box.__subconsciousObserverInstalled) return;
    box.__subconsciousObserverInstalled = true;
    var lastSource = '';
    var processing = false;

    function isEngineTwo() {
      // ตรวจจากแท็บที่กำลังใช้งานเป็นหลัก เพราะหัวข้อผลลัพธ์ของ Engine 2
      // ไม่ได้ใช้คำว่า "คำทำนายมูเทพ" อย่างสม่ำเสมอในทุกเวอร์ชัน
      var godTab = document.getElementById('tabGod');
      var godPanel = document.getElementById('engineGod');
      var title = box.querySelector('.card-title');
      var titleText = title ? (title.textContent || '') : '';
      return !!(
        (godTab && godTab.classList.contains('active')) ||
        (godPanel && godPanel.style.display === 'block') ||
        /เทพประจำตัว|องค์เทพ/.test(titleText)
      );
    }

    function isEngineOneNonRHD() {
      var title = box.querySelector('.card-title');
      if (!title) return false;
      var t = (title.textContent || '').trim();
      if (/RHD|Rabbit’s Habit Design|Rabbit's Habit Design/i.test(t)) return false;
      return /ผลการวิเคราะห์พื้นดวงตามโหรกระต่าย|ผลการวิเคราะห์ดวงชะตาบุคคล/.test(t);
    }

    function softenTextNodes(root) {
      var replacements = [
        [/เจ้าชะตา/g, 'คุณ'], [/ดวงชะตา/g, 'ภาพรวมชีวิต'], [/ชะตากรรม/g, 'เส้นทางชีวิต'],
        [/พึงระวัง/g, 'ลองใส่ใจเรื่องนี้เป็นพิเศษ'], [/พึงกระทำ/g, 'สิ่งที่ลองทำได้คือ'],
        [/มีเกณฑ์/g, 'มีแนวโน้ม'], [/เกื้อหนุน/g, 'ช่วยส่งเสริม'], [/บั่นทอน/g, 'ทำให้เหนื่อยใจ'],
        [/บริวาร/g, 'คนรอบตัว'], [/มิตรสหาย/g, 'เพื่อนและคนรอบตัว'], [/ศัตรูคู่แข่ง/g, 'คนที่เห็นต่างหรือคู่แข่ง'],
        [/ลาภผลเงินทอง/g, 'รายรับและโอกาสทางการเงิน'], [/อสังหาริมทรัพย์/g, 'บ้านหรือที่ดิน'],
        [/โดยพลัน/g, 'อย่างรวดเร็ว'], [/อันควร/g, 'ที่เหมาะกับคุณ'], [/จงระวัง/g, 'ลองสังเกตให้ดี'],
        [/ศักยภาพ/g, 'ความสามารถที่มี'], [/จงเชื่อมั่นในตนเอง/g, 'ค่อย ๆ เชื่อมั่นในตัวเองนะ'],
        [/อย่าท้อถอย/g, 'อย่าเพิ่งหมดกำลังใจนะ'], [/อดทนอดกลั้น/g, 'ให้เวลาตัวเองได้พักและตั้งหลัก'],
        [/ใช้สติปัญญาไตร่ตรอง/g, 'ค่อย ๆ คิดและดูข้อเท็จจริงให้รอบด้าน'],
        [/ความสำเร็จ/g, 'ความก้าวหน้า'], [/อุปสรรค/g, 'เรื่องที่ต้องค่อย ๆ รับมือ'],
        [/จังหวะชีวิต/g, 'ช่วงชีวิต'], [/พลังงาน/g, 'แรงใจและกำลัง']
      ];
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      var nodes = [], node;
      while ((node = walker.nextNode())) nodes.push(node);
      nodes.forEach(function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return;
        var value = n.nodeValue;
        replacements.forEach(function (pair) { value = value.replace(pair[0], pair[1]); });
        if (value !== n.nodeValue) n.nodeValue = value;
      });
    }


    function apply() {
      if (processing || !box || !box.innerHTML.trim()) return;
      var source = box.innerHTML;
      if (source === lastSource) return;
      lastSource = source;
      if (isEngineTwo()) return;
      processing = true;
      Array.prototype.forEach.call(box.querySelectorAll('.subconscious-prompt'), function (el) { el.remove(); });
      if (isEngineOneNonRHD()) {
        // คงการปรับถ้อยคำเดิมไว้ แต่ไม่เติมกล่องสะท้อนใจสำเร็จรูปซ้ำกับคำทำนายเฉพาะ Engine
        softenTextNodes(box);
      }
      processing = false;
      lastSource = box.innerHTML;
    }

    // ตัดวงจร MutationObserver: หยุดสังเกตระหว่างที่ apply แก้ DOM ของตัวเอง
    var observer = new MutationObserver(function () {
      if (processing) return;
      observer.disconnect();
      try {
        apply();
      } catch (err) {
        console.warn("Subconscious presentation skipped:", err);
      } finally {
        observer.observe(box, { childList: true, subtree: true, characterData: true });
      }
    });
    observer.observe(box, { childList: true, subtree: true, characterData: true });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startSubconsciousPresentation);
  else startSubconsciousPresentation();
})();
