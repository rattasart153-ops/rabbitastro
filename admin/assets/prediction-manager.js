(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var panel = $("predictionManagerPanel");
  if (!panel) return;
  var selectedId = "";
  var selectedRecord = null;
  var records = [];
  var editing = false;
  var fields = ["predictionNameField","predictionTitleField","predictionDescriptionField","predictionContentField","predictionMainVisibleField"];
  var emotionalWeatherDraft = {};
  var removedRenderPaths = [];
  var weatherModes = [
    {id:"clear_sky",label:"☀️ วันที่ใจโปร่ง",hint:"วันที่ใจเปิดรับโอกาส"},
    {id:"light_rain",label:"🌧️ วันที่ใจเหนื่อย",hint:"วันที่ต้องการพักและความอ่อนโยน"},
    {id:"stormy",label:"⛈️ วันที่ใจวุ่นวาย",hint:"วันที่มีแรงกดดันหรือสับสน"},
    {id:"foggy",label:"🌫️ วันที่ใจไม่ชัดเจน",hint:"วันที่ยังมองทิศทางไม่ออก"}
  ];

  function token() { return sessionStorage.getItem("rabbitastro_admin_token") || ""; }
  function setMessage(message, isError) {
    var node = $("predictionMessage");
    node.textContent = message || "";
    node.style.color = isError ? "#a33b32" : "#39734d";
  }
  async function request(action, extra) {
    var response = await fetch(typeof window.rabbitastroApiUrl === "function" ? window.rabbitastroApiUrl("/api/admin") : "/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ action: action, token: token() }, extra || {}))
    });
    var data = await response.json();
    if (response.status === 401) {
      sessionStorage.removeItem("rabbitastro_admin_token");
      throw new Error(data.message || "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่");
    }
    if (!response.ok || !data.ok) throw new Error(data.message || "ไม่สามารถดำเนินการได้");
    return data;
  }
  function defaultCollection(engine) { return ({engine1:"Predictions",engine2:"Predictions",engine3:"Engine3Predictions",engine4:"Engine4Predictions"})[engine] || "Predictions"; }
  function collectionsForEngine(engine) { return engine === "engine3" ? ["Engine3Predictions","Engine3AdminPredictions"] : [defaultCollection(engine)]; }
  function currentCollection() { return selectedRecord && selectedRecord.__sourceCollection || defaultCollection(currentEngine()); }
  function currentEngine() {
    return $("predictionEngineFilter").value || "engine1";
  }
  function syncCollectionOptions() {
    var engine=currentEngine(), select=$("predictionCollection");
    var firstAvailable="";
    Array.prototype.forEach.call(select.options,function(option){
      if(!option.value)return;
      var allowed=String(option.getAttribute("data-engines")||"").split(",");
      var visible=allowed.indexOf(engine)>=0;
      option.hidden=!visible;
      option.disabled=!visible;
      if(visible&&!firstAvailable)firstAvailable=option.value;
    });
    Array.prototype.forEach.call(select.querySelectorAll("optgroup"),function(group){
      var hasVisible=Array.prototype.some.call(group.querySelectorAll("option"),function(option){return !option.hidden;});
      group.hidden=!hasVisible;
    });
    var selected=select.options[select.selectedIndex];
    if(!selected||selected.disabled)select.value=firstAvailable;
  }
  function displayName(record) { return record.title || record.name || "รายการไม่มีชื่อ"; }
  function engineLabel(id) { return ({engine1:"ดวงบุคคล",engine2:"เทพประจำตัว",engine3:"โอเรกุรัม",engine4:"ไพ่ทาโรต์และรูน"})[id]||"ระบบทำนาย"; }
  function statusLabel(status) { return ({draft:"ฉบับร่าง",inactive:"ปิดใช้งาน",active:"เปิดใช้งาน",archived:"เก็บเข้าคลัง",published:"เผยแพร่แล้ว"})[status]||"ยังไม่ระบุสถานะ"; }
  function canEdit() { return window.RABBITASTRO_ADMIN_ROLE === "full"; }

  function setEditing(value) {
    editing = Boolean(value) && canEdit();
    fields.forEach(function (id) { $(id).disabled = !editing; });
    renderBlockEditor(renderBlocks);
    renderEmotionalWeatherEditor(emotionalWeatherDraft);
    $("predictionAddRenderBlock").hidden = !editing;
    $("predictionAddRenderBlock").disabled = !editing;
    $("predictionStatusField").disabled = true;

    // View mode: Library + Edit. Edit mode: Save Draft + Publish + Back only.
    $("predictionBackToLibrary").hidden = editing;
    $("predictionEdit").hidden = editing || !canEdit();
    $("predictionConfirm").hidden = !editing;
    $("predictionPublish").hidden = !editing;
    $("predictionCancel").hidden = !editing;

    $("predictionEdit").disabled = !selectedRecord || !canEdit();
    $("predictionConfirm").disabled = !editing || !canEdit();
    $("predictionPublish").disabled = !editing || !selectedRecord || !canEdit() ||
      selectedRecord.status === "archived";
    $("predictionCancel").disabled = !editing;
    $("predictionBackToLibrary").disabled = editing;
    $("predictionEditorTitle").textContent = selectedRecord
      ? (editing ? "กำลังแก้ไขคำทำนาย: " : "รายละเอียดคำทำนาย: ") + displayName(selectedRecord)
      : "เลือกคำทำนายจากรายการด้านซ้าย";
  }
  function renderList() {
    var list = $("predictionRecordList");
    list.textContent = "";
    var engine=currentEngine();
    var profile=engineEditorProfiles[engine]||engineEditorProfiles.engine1;
    var visibleRecords=records.filter(function(record){return record.engineId===engine;});
    $("predictionCount").textContent = visibleRecords.length + " รายการ";
    if (!visibleRecords.length) {
      var empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "ยังไม่มีคำทำนายในส่วนนี้";
      list.appendChild(empty);
      return;
    }
    var groups=[];
    var groupMap=Object.create(null);
    visibleRecords.forEach(function(record){
      var parent=String(record.parentId||"");
      var key=parent||"__other__";
      if(!groupMap[key]){
        groupMap[key]={key:key,label:profile.parents[parent]||"คำทำนายส่วนอื่น",records:[]};
        groups.push(groupMap[key]);
      }
      groupMap[key].records.push(record);
    });
    var parentOrder=Object.keys(profile.parents||{});
    groups.sort(function(a,b){
      var ai=parentOrder.indexOf(a.key),bi=parentOrder.indexOf(b.key);
      if(ai<0)ai=999;
      if(bi<0)bi=999;
      return ai-bi;
    });
    groups.forEach(function(group){
      var section=document.createElement("section");
      section.className="prediction-record-group";
      var heading=document.createElement("div");
      heading.className="prediction-record-group-heading";
      var label=document.createElement("strong");
      label.textContent=group.label;
      var count=document.createElement("span");
      count.textContent=group.records.length+" รายการ";
      heading.append(label,count);
      section.appendChild(heading);
      group.records.forEach(function(record){
        var button = document.createElement("button");
        button.type = "button";
        button.className = "prediction-record-item" + (record.id === selectedId ? " active" : "");
        var title = document.createElement("strong");
        title.textContent = displayName(record);
        var meta = document.createElement("small");
        var hiddenBlockCount = record.data && Array.isArray(record.data.renderBlocks) ? record.data.renderBlocks.filter(function (block) { return block && block.visible === false; }).length : 0;
        meta.textContent = statusLabel(record.status) + (record.data && record.data.mainVisible === false ? " · ซ่อนจาก Main" : "") + (hiddenBlockCount ? " · ซ่อนอยู่ " + hiddenBlockCount + " ส่วน" : "");
        button.appendChild(title);
        button.appendChild(meta);
        button.disabled = editing;
        button.addEventListener("click", function () { selectRecord(record); });
        section.appendChild(button);
      });
      list.appendChild(section);
    });
  }

  var renderBlocks = [];
  var renderLabels = {
    overview:"ภาพรวมคำทำนาย",detail:"รายละเอียดคำทำนาย",advice:"คำแนะนำ",text:"คำถาม",good:"คำทำนายด้านบวก",mid:"คำทำนายระดับกลาง",warn:"คำทำนายที่ควรระวัง",
    easy:"คำอธิบายแบบเข้าใจง่าย",example:"ตัวอย่างเหตุการณ์",watch:"สัญญาณที่ควรสังเกต",todo:"สิ่งที่ควรลงมือทำ",avoid:"สิ่งที่ควรหลีกเลี่ยง",next3:"แนวทางลงมือ 3 ขั้น",
    focus:"ประเด็นสำคัญ",question:"คำถามที่ใช้ทำนาย",look:"สิ่งที่ควรสังเกต",answer:"คำตอบคำทำนาย",level:"ระดับผลคำทำนาย",timing:"ช่วงเวลาที่เกี่ยวข้อง",action:"แนวทางปฏิบัติ",caution:"ข้อควรระวัง",
    deepen:"คำอ่านเชิงลึก",timeline:"ลำดับช่วงเวลา",boost:"สิ่งที่ช่วยส่งเสริม",meaning:"ความหมาย",reflection:"คำถามชวนทบทวน",healing:"มุมมองด้านการเยียวยา",support:"สิ่งที่ช่วยสนับสนุน",
    name:"ชื่อองค์เทพ",type:"ประเภทขององค์เทพ",bless:"พรและสิ่งที่ช่วยส่งเสริม",mantra:"บทสวดบูชา",offerings:"ของที่ใช้บูชา",ritual:"ขั้นตอนการบูชา",bestDay:"วันที่เหมาะแก่การบูชา",bestTime:"เวลาที่เหมาะแก่การบูชา",
    chantCount:"จำนวนครั้งและระยะเวลาในการสวด",chantMeaning:"ความหมายของบทสวด",why:"เหตุผลที่องค์เทพเชื่อมโยงกับคุณ",after:"สิ่งที่ควรทำหลังการบูชา",luckyColor:"สีที่ช่วยเสริมพลัง",warning:"ข้อควรระวังในการบูชา",
    title:"ชื่อหัวข้อ",core:"แก่นตัวตน",self:"ตัวตนภายใน",gift:"จุดแข็งและพรสวรรค์",blind:"จุดที่อาจมองข้าม",social:"บทบาทต่อคนรอบข้าง",
    work:"การงาน",money:"การเงิน",love:"ความรัก",health:"สุขภาพ",lesson:"บทเรียนสำคัญ",turn:"จุดเปลี่ยน",lucky:"สิ่งส่งเสริม",affirmation:"ข้อความย้ำคุณค่าในตัวเอง",
    questions:"คำถามชวนทบทวน",plan:"แผนลงมือทำ",do:"สิ่งที่ควรทำ",dont:"สิ่งที่ควรหลีกเลี่ยง",theme:"ธีมหลัก",shadow:"เงาด้านใน",strength:"จุดแข็ง",
    firstLook:"ภาพที่คนอื่นมองเห็น",childhood:"รากฐานจากวัยเด็ก",careerFit:"งานที่เหมาะกับคุณ",moneyMethod:"แนวทางจัดการเงิน",loveNeed:"ความต้องการในความรัก",
    healthCare:"แนวทางดูแลสุขภาพ",growth:"การเติบโต",people:"ความสัมพันธ์กับคนรอบตัว",impression:"ภาพลักษณ์",magnet:"เสน่ห์",misread:"สิ่งที่คนอื่นอาจเข้าใจผิด",
    role:"บทบาทของคุณ",meeting:"การพบปะ",drive:"แรงขับภายใน",whisper:"เสียงในใจ",fear:"ความกลัว",need:"ความต้องการลึก ๆ",when:"จังหวะที่แสดงออก",
    arcana:"หมายเลขไพ่/อาร์คานา",arcanaName:"ชื่อไพ่/อาร์คานา",hiddenBelief:"ความเชื่อที่ซ่อนอยู่",hiddenNeed:"ความต้องการที่ซ่อนอยู่",subconsciousPattern:"รูปแบบความคิดใต้จิตสำนึก",
    reflectionPrompt:"คำถามเพื่อสำรวจใจ",integrationGuidance:"แนวทางนำไปใช้ในชีวิต",disclaimer:"หมายเหตุประกอบคำทำนาย",gift:"พรสวรรค์",interpretationStyle:"แนวทางการอ่านคำทำนาย",
    symbol:"สัญลักษณ์",suit:"ชุดไพ่",group:"กลุ่มไพ่",thaiSuit:"ชื่อชุดไพ่ภาษาไทย",thai:"ชื่อไพ่ภาษาไทย",rank:"ลำดับไพ่",number:"หมายเลข",
    sign:"สัญญาณที่เกี่ยวข้อง",selfDepth:"คำอ่านตัวตนเชิงลึก",goodBoost:"สิ่งที่ช่วยเสริมด้านบวก",midBoost:"แนวทางสำหรับสถานการณ์ทั่วไป",warnFix:"วิธีรับมือเมื่อมีเรื่องท้าทาย",
    m1:"แนวโน้มช่วงแรก",m2:"แนวโน้มช่วงกลาง",m3:"แนวโน้มช่วงถัดไป",subtitle:"คำอธิบายหัวข้อ",covers:"เรื่องที่ครอบคลุม",
    questionText:"คำถาม",plus:"จุดเด่น",subs:"รายละเอียดเพิ่มเติม",easy:"คำอธิบายแบบเข้าใจง่าย",cat:"หมวดหมู่คำถาม",topic:"หัวข้อคำถาม",chant:"บทสวดหรือข้อความเสริม",sign:"สัญญาณที่ควรสังเกต",selfDepth:"คำอ่านตัวตนเชิงลึก",goodBoost:"วิธีต่อยอดผลลัพธ์ที่ดี",midBoost:"แนวทางเมื่อสถานการณ์ทั่วไป",warnFix:"วิธีรับมือเมื่อมีเรื่องท้าทาย"
  };
  var renderHints = {
    overview:"ข้อความสรุปภาพรวมที่ผู้อ่านจะเห็นเป็นอันดับแรก",detail:"เนื้อหาอธิบายคำทำนายเพิ่มเติม",advice:"คำแนะนำที่ผู้อ่านนำไปใช้ได้",good:"สิ่งที่มีแนวโน้มเป็นไปในทางที่ดี",mid:"คำทำนายเมื่อสถานการณ์อยู่ในระดับทั่วไป",warn:"สิ่งที่ควรระวังหรือเตรียมรับมือ",
    easy:"อธิบายความหมายด้วยภาษาง่าย",example:"ยกตัวอย่างเหตุการณ์ที่อาจพบ",watch:"บอกสัญญาณหรือเหตุการณ์ที่ควรสังเกต",todo:"รายการสิ่งที่แนะนำให้ลงมือทำ",avoid:"สิ่งที่ควรหลีกเลี่ยง",
    name:"ชื่อองค์เทพที่แสดงในคำทำนาย",type:"บอกสายความเชื่อหรือประเภทขององค์เทพ",bless:"พรหรือด้านชีวิตที่องค์เทพช่วยส่งเสริม",mantra:"บทสวดที่แสดงให้ผู้อ่าน",why:"อธิบายความเชื่อมโยงระหว่างองค์เทพกับคำทำนาย",ritual:"ขั้นตอนการบูชาตามคำแนะนำ",
    offerings:"รายการของที่ใช้ในการบูชา",bestDay:"วันที่แนะนำสำหรับการบูชา",bestTime:"ช่วงเวลาที่แนะนำสำหรับการบูชา",after:"แนวทางปฏิบัติหลังการบูชา",luckyColor:"สีที่เกี่ยวข้องกับคำทำนาย",warning:"ข้อควรระวังที่ผู้อ่านควรรู้",
    hiddenBelief:"ความเชื่อเดิมที่อาจมีอิทธิพลต่อการตัดสินใจ",hiddenNeed:"ความต้องการภายในที่อาจยังไม่ได้รับการตอบสนอง",subconsciousPattern:"รูปแบบความคิดหรือพฤติกรรมที่เกิดซ้ำ",reflectionPrompt:"คำถามให้ผู้อ่านกลับไปสำรวจตัวเอง",integrationGuidance:"แนวทางนำสิ่งที่ค้นพบไปปรับใช้"
  };
  // Engine-specific editor vocabulary: keep the visible fields aligned with the kind of reading.
  var engineEditorProfiles = {
    engine1: {
      name:"ดวงบุคคล", intro:"แก้ไขเนื้อหาพื้นดวง ลัคนา Matrix Destiny และคำอ่านเชิงลึก โดยแยกตามส่วนที่แสดงจริง",
      parents:{
        BASE_DEEP:"พื้นดวงกำเนิด",ASC_DEEP:"คำอ่านลัคนา",ASC_INNER:"โลกภายในของลัคนา",ASC_FACE:"ภาพที่ผู้อื่นมองเห็น",
        NAME_PREDICTIONS:"คำทำนายจากชื่อ",RABBITS:"รหัสกระต่าย",RHD_HABITS:"รูปแบบพฤติกรรม RHD",
        MATRIX_ARCANA:"Matrix Destiny · คำอ่านจิตใต้สำนึก",RABBIT_EXTRA_DEEP:"คำอ่าน RHD เชิงลึก",
        FEATURE_DEEP_GUIDE:"แนวทางอ่านดวงเชิงลึก",SPECIFIC_PREDICTIONS_DETAILED:"คำทำนายแยกตามเรื่อง",
        TOPIC_PRED:"คำทำนายตามหัวข้อ",PRED_DEEP:"รายละเอียดคำทำนายเชิงลึก"
      },
      fields:{core:"แก่นพื้นดวง",theme:"ธีมหลักของลัคนา",drive:"แรงขับภายใน",whisper:"เสียงลึก ๆ ในใจ",fear:"ความกลัวที่ซ่อนอยู่",need:"ความต้องการภายใน",when:"จังหวะที่พลังนี้แสดงออก",impression:"ภาพที่คนอื่นมองเห็น",magnet:"เสน่ห์ที่ดึงดูดผู้คน",misread:"สิ่งที่คนอื่นอาจเข้าใจผิด",hidden:"ศักยภาพที่ซ่อนอยู่",desc:"คำอธิบายตัวตน",rabbitNumber:"รหัสกระต่าย",arcana:"หมายเลขอาร์คานา",arcanaName:"ชื่ออาร์คานา",subconsciousPattern:"รูปแบบจิตใต้สำนึก",hiddenBelief:"ความเชื่อที่ซ่อนอยู่",hiddenNeed:"ความต้องการที่ซ่อนอยู่",gift:"พรสวรรค์ภายใน",reflectionPrompt:"คำถามสำรวจจิตใจ",integrationGuidance:"แนวทางนำไปใช้"}
    },
    engine2: {
      name:"เทพประจำตัว", intro:"แก้ไขข้อมูลองค์เทพ เหตุผลที่เชื่อมโยงกับเจ้าชะตา และแนวทางการบูชา",
      parents:{GOD_DATA:"องค์เทพประจำตัว"},
      fields:{rabbitNumber:"รหัสกระต่ายที่เชื่อมโยง",godInfo:"ข้อมูลองค์เทพ",godRitual:"คำแนะนำการบูชา",name:"ชื่อองค์เทพ",type:"สายความเชื่อขององค์เทพ",bless:"พรและสิ่งที่ช่วยส่งเสริม",mantra:"บทสวดบูชา",why:"เหตุผลที่องค์เทพเชื่อมโยงกับคุณ",bestDay:"วันที่เหมาะแก่การบูชา",bestTime:"เวลาที่เหมาะแก่การบูชา",offerings:"ของที่ใช้ในการบูชา",chantCount:"จำนวนครั้งและระยะเวลาในการสวด",chantMeaning:"ความหมายของบทสวด",ritual:"ขั้นตอนการบูชา",after:"สิ่งที่ควรทำหลังการบูชา",luckyColor:"สีที่ช่วยเสริมพลัง",warning:"ข้อควรระวังในการบูชา"}
    },
    engine3: {
      name:"โอเรกุรัม", intro:"แก้ไขคำถามและคำทำนายแยกตามระดับผลลัพธ์ พร้อมคำอ่านเสริมที่เกี่ยวข้องกับคำถามนี้",
      parents:{OREGURAM_QUESTIONS:"คำถามและคำทำนายโอเรกุรัม",OREGURAM_ADMIN_REPLACEMENTS:"คำถามเชิงลึก",OREGU_DEEP:"คำอ่านโอเรกุรัมเชิงลึก",OREGU_ARCH_DEEP:"คำอ่านเชิงลึกตามรหัส",OREGU_EASY:"คำอธิบายภาษาง่าย",OREGURAM_SYMBOLS:"ความหมายสัญลักษณ์",OREGU_BUCKET:"กลุ่มผลลัพธ์",OREGU_BUCKET_LABEL:"ชื่อระดับผลลัพธ์",OREGU_ARCHETYPE:"ลักษณะพลังของผลลัพธ์",OREGU_ADVICE:"คำแนะนำตามผลลัพธ์",SPECIFIC_PREDICTIONS_DETAILED:"คำทำนายแยกตามเรื่อง",SHORT_CATEGORIES:"หมวดหมู่คำถาม"},
      fields:{text:"ข้อความคำถามที่ผู้ใช้เลือก",topic:"หัวข้อของคำถาม",cat:"หมวดหมู่คำถาม",good:"คำทำนายเมื่อผลออกมาดี",mid:"คำทำนายเมื่อผลอยู่ระดับกลาง",warn:"คำทำนายเมื่อมีเรื่องท้าทาย",specialFeature:"ข้อความเสริมของคำถาม",selfDepth:"คำอ่านเชิงลึกด้านจิตใจ",easy:"คำอธิบายแบบเข้าใจง่าย",next3:"แนวทางลงมือทำ 3 ขั้น",symbol:"ความหมายของสัญลักษณ์",bucket:"กลุ่มของผลลัพธ์",label:"ชื่อระดับผลลัพธ์",title:"หัวข้อคำทำนาย",detail:"รายละเอียดคำทำนาย",advice:"คำแนะนำจากผลลัพธ์",focus:"ประเด็นที่ควรให้ความสำคัญ",timing:"ช่วงเวลาที่เกี่ยวข้อง",action:"สิ่งที่แนะนำให้ลงมือทำ",caution:"ข้อควรระวัง",sign:"สัญญาณที่ควรสังเกต",lucky:"สิ่งที่ช่วยส่งเสริม",chant:"บทสวดหรือข้อความเสริม",deepen:"คำอ่านเพิ่มเติม",timeline:"ลำดับช่วงเวลา",boost:"สิ่งที่ช่วยเสริมพลัง",avoid:"สิ่งที่ควรหลีกเลี่ยง",goodBoost:"วิธีต่อยอดผลลัพธ์ที่ดี",midBoost:"แนวทางเมื่อสถานการณ์ทั่วไป",warnFix:"วิธีรับมือเมื่อมีเรื่องท้าทาย"}
    },
    engine4: {
      name:"ไพ่ทาโรต์และรูน", intro:"แก้ไขความหมายไพ่ คำสะท้อนจากไพ่ ความหมายรูน และคำแนะนำจากคริสตัล",
      parents:{TAROT_MAJOR:"ไพ่ Major Arcana",TAROT_MINOR:"ไพ่ Minor Arcana",TAROT_SELF_REFLECTION:"คำสะท้อนจากไพ่ทาโรต์",TAROT_SUIT_SELF:"คำสะท้อนตามชุดไพ่",TAROT_RANK_SELF:"คำสะท้อนตามลำดับไพ่",RUNE_DATA:"ความหมายรูน",RUNE_SELF_REFLECTION:"คำสะท้อนจากรูน",CRYSTAL_DATA:"คำแนะนำจากคริสตัล"},
      fields:{number:"หมายเลขไพ่หรือสัญลักษณ์",group:"กลุ่มไพ่",name:"ชื่อไพ่หรือรูน",thai:"ชื่อภาษาไทย",suit:"ชุดไพ่",thaiSuit:"ชื่อชุดไพ่ภาษาไทย",rank:"ลำดับไพ่",meaning:"ความหมายของไพ่หรือรูน",reflection:"คำสะท้อนใจจากไพ่หรือรูน",advice:"คำแนะนำจากรูน",symbol:"สัญลักษณ์รูน",healing:"พลังด้านการเยียวยาของคริสตัล",support:"สิ่งที่คริสตัลช่วยสนับสนุน"}
    }
  };
  function activeEditorProfile() {
    var engine=selectedRecord&&selectedRecord.engineId||$("predictionEngineField").value||"engine1";
    return engineEditorProfiles[engine]||engineEditorProfiles.engine1;
  }
  function activeParentLabel() {
    var profile=activeEditorProfile(), parent=selectedRecord&&selectedRecord.parentId||"";
    return profile.parents[parent]||profile.name;
  }
  function labelForPath(path) {
    var parts=String(path||"").split(".");
    var key=parts[parts.length-1];
    var profile=activeEditorProfile();
    if(profile.fields&&profile.fields[key])return profile.fields[key];
    var parent=parts.length>1?parts[parts.length-2]:"";
    var full=String(path||"");
    var specific={
      "godInfo.name":"ชื่อองค์เทพ","godInfo.type":"สายความเชื่อขององค์เทพ","godInfo.bless":"พรและสิ่งที่องค์เทพช่วยส่งเสริม","godInfo.advice":"คำแนะนำเกี่ยวกับองค์เทพ","godInfo.mantra":"บทสวดบูชาองค์เทพ",
      "godRitual.why":"เหตุผลที่องค์เทพเชื่อมโยงกับคุณ","godRitual.bestDay":"วันที่เหมาะแก่การบูชา","godRitual.bestTime":"เวลาที่เหมาะแก่การบูชา","godRitual.offerings":"ของที่ใช้ในการบูชา","godRitual.chantCount":"จำนวนครั้งและระยะเวลาในการสวด","godRitual.chantMeaning":"ความหมายของบทสวด","godRitual.ritual":"ขั้นตอนการบูชา","godRitual.after":"สิ่งที่ควรทำหลังการบูชา","godRitual.luckyColor":"สีที่ช่วยเสริมพลัง","godRitual.warning":"ข้อควรระวังในการบูชา",
      "meaning":"ความหมายของไพ่","reflection":"ข้อคิดจากไพ่","advice":"คำแนะนำจากไพ่","symbol":"สัญลักษณ์บนไพ่","suit":"ชุดไพ่","thaiSuit":"ชื่อชุดไพ่ภาษาไทย","thai":"ชื่อไพ่ภาษาไทย","rank":"ลำดับไพ่","number":"หมายเลขไพ่","group":"กลุ่มไพ่"
    };
    if(specific[full])return specific[full];
    if(/^\d+$/.test(key)){return (renderLabels[parent]||"รายการ")+" ลำดับที่ "+(Number(key)+1);}
    if(key==="name"&&parent==="godInfo")return "ชื่อองค์เทพ";
    if(key==="name")return "ชื่อที่แสดง";
    if(key==="advice"&&parent!=="godInfo")return "คำแนะนำจากคำทำนาย";
    return renderLabels[key] || "ข้อความคำทำนายเพิ่มเติม";
  }
  function hintForPath(path) {
    var full=String(path||"");
    var profile=activeEditorProfile();
    var keyForProfile=full.split(".").pop();
    if(profile.fields&&profile.fields[keyForProfile])return "ข้อความส่วน \""+profile.fields[keyForProfile]+"\" ที่ใช้ใน "+profile.name+" สามารถแก้ไขได้ที่นี่";
    var specific={
      "godInfo.name":"ชื่อองค์เทพที่แสดงในคำทำนาย","godInfo.type":"บอกสายความเชื่อหรือประเภทขององค์เทพ","godInfo.bless":"พรหรือด้านชีวิตที่องค์เทพช่วยส่งเสริม","godInfo.advice":"คำแนะนำเกี่ยวกับการบูชาหรือการขอพร","godInfo.mantra":"บทสวดที่แสดงให้ผู้อ่าน",
      "godRitual.why":"อธิบายความเชื่อมโยงระหว่างองค์เทพกับคำทำนาย","godRitual.offerings":"รายการของที่ใช้ในการบูชา","godRitual.ritual":"ขั้นตอนการบูชาตามคำแนะนำ","godRitual.after":"แนวทางปฏิบัติหลังการบูชา","godRitual.warning":"ข้อควรระวังที่ผู้อ่านควรรู้",
      "meaning":"อธิบายความหมายของไพ่","reflection":"ข้อคิดหรือคำถามชวนทบทวนจากไพ่","advice":"คำแนะนำที่นำไปใช้ได้","text":"คำถามที่ผู้ใช้เลือกตอบในระบบโอเรกุรัม"
    };
    if(specific[full])return specific[full];
    var parts=full.split("."),key=parts[parts.length-1];
    if(/^\d+$/.test(key))key=parts[parts.length-2];
    return renderHints[key]||"แก้ไขข้อความในส่วนนี้ได้โดยตรง ข้อความจะปรากฏในคำทำนายของรายการนี้";
  }
  function isMachineCodeText(value) {
    var text=String(value==null?"":value).trim();
    if(!text)return false;
    // Never present serialized data, source code, file references or implementation snippets as prediction copy.
    if(/^[\[{]/.test(text))return true;
    if(/^(?:function\b|(?:const|let|var)\s+|return\b|import\s|export\s|class\s+[A-Za-z_$]|async\s+function\b)/i.test(text))return true;
    if(/(?:^|\n)\s*(?:function\s+[A-Za-z_$]|(?:const|let|var)\s+[A-Za-z_$]|return\s+|import\s+|export\s+|document\.|window\.|fetch\s*\(|JSON\.(?:parse|stringify)|console\.)/i.test(text))return true;
    if(/(?:=>|<\/?script\b|\b(?:addEventListener|querySelector|getElementById|localStorage|sessionStorage)\s*\()/i.test(text))return true;
    if(/^[A-Za-z_$][\w$]*\s*:\s*(?:[\[{]|["'])/.test(text))return true;
    return false;
  }
  function flattenPayload(value,path,output,allowMachineCode) {
    if(value==null)return;
    if(Array.isArray(value)){
      if(value.every(function(item){return item==null || ["string","number","boolean"].indexOf(typeof item)>=0;})){
        var readable=value.filter(function(item){return item==null || allowMachineCode || !isMachineCodeText(item);});
        if(readable.length)output.push({id:"render-"+path,sourcePath:path,sourceType:"array",title:labelForPath(path),content:readable.map(function(item){return item==null?"":String(item);}).join("\n"),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",styleCustomized:false});
      } else value.forEach(function(item,index){flattenPayload(item,path+"."+index,output,allowMachineCode);});
      return;
    }
    if(typeof value==="object"){Object.keys(value).forEach(function(key){
      if(["legacySourceFile","legacySourceObject","legacySourcePath","importBatch","sourceFiles","sourceObjectCount","sourceLiteral","renderBlocks"].indexOf(key)>=0)return;
      flattenPayload(value[key],path?path+"."+key:key,output,allowMachineCode);
    });return;}
    var leaf=String(path||"").split(".").pop();
    if(["id","_id","recordId","createdAt","updatedAt","createdBy","updatedBy","version","history","renderBlocks"].indexOf(leaf)>=0)return;
    if(["string","number","boolean"].indexOf(typeof value)>=0&&(allowMachineCode||!isMachineCodeText(value)))output.push({id:"render-"+path,sourcePath:path,sourceType:typeof value,title:labelForPath(path),content:String(value),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",styleCustomized:false});
  }
  function parseLegacyObject(source) {
    if(typeof source!=="string")return null;
    var i=0;
    function skip(){
      while(i<source.length){
        if(/\s/.test(source[i])){i++;continue;}
        if(source.slice(i,i+2)==="//"){while(i<source.length&&source[i]!=="\n")i++;continue;}
        if(source.slice(i,i+2)==="/*"){i+=2;while(i<source.length&&source.slice(i,i+2)!=="*/")i++;i+=2;continue;}
        break;
      }
    }
    function stringValue(){
      var quote=source[i++],out="";
      while(i<source.length){
        var ch=source[i++];
        if(ch===quote)return out;
        if(ch==="\\"){
          var next=source[i++];
          if(next==="n")out+="\n";else if(next==="r")out+="\r";else if(next==="t")out+="\t";else if(next==="b")out+="\b";else if(next==="f")out+="\f";else if(next==="u"){var hex=source.slice(i,i+4);if(/^[0-9a-f]{4}$/i.test(hex)){out+=String.fromCharCode(parseInt(hex,16));i+=4;}else return null;}else out+=next;
        }else out+=ch;
      }
      return null;
    }
    function identifier(){
      var start=i;
      while(i<source.length&&/[A-Za-z0-9_$-]/.test(source[i]))i++;
      return source.slice(start,i);
    }
    function value(){
      skip();var ch=source[i];
      if(ch==="{")return objectValue();
      if(ch==="[")return arrayValue();
      if(ch==="'"||ch==='"')return stringValue();
      var start=i;
      while(i<source.length&&/[+\-0-9.eE]/.test(source[i]))i++;
      if(i>start){var num=Number(source.slice(start,i));return Number.isFinite(num)?num:null;}
      var word=identifier();
      if(word==="true")return true;if(word==="false")return false;if(word==="null"||word==="undefined")return null;
      return word||null;
    }
    function objectValue(){
      var out={};i++;skip();
      while(i<source.length&&source[i]!=="}"){
        skip();var key;
        if(source[i]==="'"||source[i]==='"')key=stringValue();else key=identifier();
        if(!key)return null;skip();if(source[i++]!==":")return null;
        var v=value();out[key]=v;skip();
        if(source[i]===","){i++;skip();continue;}
        if(source[i]!=="}")return null;
      }
      if(source[i]!=="}")return null;i++;return out;
    }
    function arrayValue(){
      var out=[];i++;skip();
      while(i<source.length&&source[i]!=="]"){
        out.push(value());skip();
        if(source[i]===","){i++;skip();continue;}
        if(source[i]!=="]")return null;
      }
      if(source[i]!=="]")return null;i++;return out;
    }
    skip();var parsed=value();
    return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:null;
  }
  function editorDataForRecord(record) {
    var data=Object.assign({},record&&record.data||{});
    var parseable=["BASE_DEEP","ASC_DEEP","ASC_INNER","ASC_FACE","NAME_PREDICTIONS","RABBIT_EXTRA_DEEP","RHD_HABITS"];
    if(!data.payload&&record&&record.engineId==="engine1"&&parseable.indexOf(record.parentId)>=0){
      var parsed=parseLegacyObject(record.content);
      if(parsed)data.payload=parsed;
    }
    return data;
  }
  function blocksForRecord(record) {
    var data=editorDataForRecord(record);
    var blocks=[];
    // RHD_HABITS is the one approved exception: its structured behavior definitions
    // are consumed by the Rabbit Habit Design prediction renderer.
    var allowMachineCode=false;
    // Always expose all data leaves as plain text fields. Saved render settings only decorate them.
    if(data.payload&&typeof data.payload==="object") {
      flattenPayload(data.payload,"",blocks,allowMachineCode);
      blocks=blocks.filter(function(block){return removedRenderPaths.indexOf(String(block.sourcePath||""))<0;});
      if(record&&record.engineId==="engine1"&&record.parentId==="RHD_HABITS") blocks=blocks.filter(function(block){return ["code","en"].indexOf(block.sourcePath)<0;});
      Object.keys(data).forEach(function(key){
        if(key==="payload"||key==="renderBlocks")return;
        flattenPayload(data[key],"data."+key,blocks,allowMachineCode);
      });
    } else flattenPayload(data,"data",blocks,allowMachineCode);
    // Expose additional human-editable record fields without exposing identity or audit metadata.
    if(record&&typeof record==="object"){
      var extras={};
      Object.keys(record).forEach(function(key){
        if(["id","engineId","parentId","name","title","description","content","data","priority","status","sortOrder","version","history","createdAt","updatedAt","createdBy","updatedBy"].indexOf(key)<0)extras[key]=record[key];
      });
      if(Object.keys(extras).length)flattenPayload(extras,"__recordFields",blocks,allowMachineCode);
    }
    if(!blocks.length&&record&&record.content){
      var legacy=parseLegacyObject(record.content);
      if(legacy&&typeof legacy==="object") flattenPayload(legacy,"__recordContentObject",blocks,allowMachineCode);
      else if(allowMachineCode||(!/^\s*[\[{]/.test(String(record.content))&&!isMachineCodeText(record.content))) {
        blocks.push({id:"render-record-content",sourcePath:"__recordContent",sourceType:"string",title:record.title||"ข้อความ",content:String(record.content),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",visible:true});
      }
    }
    blocks=blocks.filter(function(block){return removedRenderPaths.indexOf(String(block.sourcePath||""))<0;});
    var saved=Array.isArray(data.renderBlocks)?data.renderBlocks:[];
    var savedByPath={};
    saved.forEach(function(block){if(block&&block.sourcePath)savedByPath[block.sourcePath]=block;});
    blocks.forEach(function(block){
      var previous=savedByPath[block.sourcePath]; if(!previous)return;
      ["background","textColor","borderColor","visible","displayOn","styleCustomized"].forEach(function(key){if(previous[key]!=null)block[key]=previous[key];});
      if(previous.title&&/[ก-๙]/.test(previous.title)&&!/^ชื่อ$|^ประเภท$|^พร$|^คำแนะนำ$|^หัวข้อ$|^ความหมาย$/.test(previous.title))block.title=previous.title;
    });
    saved.forEach(function(block){
      if(block&&!block.sourcePath)blocks.push(JSON.parse(JSON.stringify(block)));
    });
    return blocks;
  }
  function isInternalMetadataBlock(block) {
    if(!block)return false;
    var value=String(block.content==null?"":block.content).trim();
    var title=String(block.title==null?"":block.title).trim();
    var path=String(block.sourcePath==null?"":block.sourcePath).trim();
    function technicalIdentifier(text) {
      if(!text)return false;
      return /^(?:assets[/](?:js|css)[/][A-Za-z0-9_./-]+[.](?:js|css)|(?:engine|render|prediction|matrix)[_-]?[a-z0-9_-]*[.](?:js|css|html))/.test(text) ||
        /^[A-Z][A-Z0-9_]*(?:[.]\d+)?$/.test(text) ||
        /^engine\d+-central-copy-\d{4}-\d{2}-\d{2}$/i.test(text) ||
        /^__record(?:Content|Fields)(?:Object)?(?:[.]|$)/.test(text) ||
        /^(?:code|sourceCode|script|javascript|html|css)$/i.test(text) ||
        /^(?:admin[/]|api[/]|src[/]|public[/])/.test(text);
    }
    // Hide from the editor only; source data remains intact for compatibility and rendering.
    return technicalIdentifier(path) || technicalIdentifier(title) ||
      isMachineCodeText(value) ||
      /^(?:[A-Z][A-Z0-9_]*(?:[.]\d+)?|engine\d+-central-copy-\d{4}-\d{2}-\d{2}|assets[/](?:js|css)[/])/i.test(value);
  }
  function renderBlockEditor(blocks) {
    renderBlocks=JSON.parse(JSON.stringify(Array.isArray(blocks)?blocks:[]));
    var host=$("predictionRenderBlocks"); if(!host)return; host.textContent="";
    if(!renderBlocks.length){
      var empty=document.createElement("p");empty.className="muted prediction-empty-blocks";
      empty.textContent="ยังไม่มีส่วนคำทำนาย กด “เพิ่มส่วนคำทำนาย” เพื่อเริ่มเขียน";
      host.appendChild(empty);
    }
    renderBlocks.forEach(function(block,index){
      if(isInternalMetadataBlock(block))return;
      // Use the same result-card structure as Main, with inline editing for Full Admin.
      var card=document.createElement("section"); card.className="pred-block prediction-main-live-block";
      card.style.backgroundColor=block.styleCustomized===true?block.background:"#fffaf5";
      card.style.color=block.styleCustomized===true?block.textColor:"#30251f";
      card.style.borderColor=block.styleCustomized===true?block.borderColor:"#f0e3d8";
      var heading=document.createElement("h4");
      heading.className="prediction-main-live-title";
      heading.textContent=block.title||labelForPath(block.sourcePath)||"คำทำนาย";
      heading.contentEditable=editing?"true":"false";
      heading.setAttribute("role","textbox");
      heading.setAttribute("aria-label","หัวข้อคำทำนาย");
      heading.setAttribute("aria-multiline","false");
      heading.spellcheck=false;
      heading.addEventListener("input",function(){block.title=heading.innerText||heading.textContent||"";});
      heading.addEventListener("paste",function(event){event.preventDefault();var value=(event.clipboardData||window.clipboardData).getData("text/plain");document.execCommand("insertText",false,value);});
      var body=document.createElement("div");
      body.className="pred-section-item prediction-main-live-content";
      body.textContent=block.content==null?"":String(block.content);
      body.style.whiteSpace="pre-wrap";
      body.contentEditable=editing?"true":"false";
      body.setAttribute("role","textbox");
      body.setAttribute("aria-label","เนื้อหาคำทำนาย "+(block.title||index+1));
      body.setAttribute("aria-multiline","true");
      body.spellcheck=true;
      body.addEventListener("input",function(){block.content=String(body.innerText||body.textContent||"").replace(/\\r\\n?/g,"\\n");});
      body.addEventListener("paste",function(event){event.preventDefault();var value=(event.clipboardData||window.clipboardData).getData("text/plain");document.execCommand("insertText",false,value);});
      var options=document.createElement("details");options.className="render-block-options";
      var summary=document.createElement("summary");summary.textContent="ตั้งค่าการแสดงผลและจัดการส่วนนี้";
      var optionBody=document.createElement("div");optionBody.className="render-block-options-body";
      var target=document.createElement("label");target.className="render-block-target";
      var targetTitle=document.createElement("strong");targetTitle.textContent="แสดงที่ไหน";
      var targetSelect=document.createElement("select");targetSelect.disabled=!editing;
      [["both","แสดงทั้งหน้า Main และ Admin"],["admin","แสดงเฉพาะหน้า Admin"]].forEach(function(option){
        var node=document.createElement("option");node.value=option[0];node.textContent=option[1];targetSelect.appendChild(node);
      });
      targetSelect.value=block.displayOn==="admin"?"admin":"both";
      targetSelect.addEventListener("change",function(){block.displayOn=targetSelect.value;});
      target.append(targetTitle,targetSelect);
      var visibility=document.createElement("label");visibility.className="render-block-visibility";
      var visible=document.createElement("input");visible.type="checkbox";visible.checked=block.visible!==false;visible.disabled=!editing;
      visible.addEventListener("change",function(){block.visible=visible.checked;});
      var visibilityText=document.createElement("span");visibilityText.textContent="แสดงส่วนนี้ในหน้า Main";
      visibility.append(visible,visibilityText);
      var remove=document.createElement("button");remove.type="button";remove.className="danger render-block-delete";
      remove.textContent="ลบส่วนคำทำนายนี้";remove.hidden=!editing;remove.disabled=!editing;
      remove.addEventListener("click",function(){var removed=renderBlocks[index];if(removed&&removed.sourcePath&&removedRenderPaths.indexOf(removed.sourcePath)<0)removedRenderPaths.push(removed.sourcePath);renderBlocks.splice(index,1);renderBlockEditor(renderBlocks);});
      optionBody.append(target,visibility,remove);options.append(summary,optionBody);
      card.append(heading,body,options);host.appendChild(card);
    });
  }
  function renderEmotionalWeatherEditor(value) {
    var host=$("predictionEmotionalWeather"); if(!host)return;
    emotionalWeatherDraft=JSON.parse(JSON.stringify(value&&typeof value==="object"?value:{}));
    host.textContent="";
    weatherModes.forEach(function(mode){
      var card=document.createElement("section");card.className="prediction-weather-card";
      var heading=document.createElement("strong");heading.textContent=mode.label;
      var hint=document.createElement("p");hint.className="muted";hint.textContent=mode.hint+" · ข้อความนี้จะประกอบคำทำนายรายการนี้โดยเฉพาะ";
      var input=document.createElement("textarea");input.rows=3;input.maxLength=5000;
      input.placeholder="เขียนมุมมองหรือคำแนะนำที่เหมาะกับสภาวะใจนี้ (เว้นว่างได้)";
      var current=emotionalWeatherDraft[mode.id];
      input.value=typeof current==="string"?current:(current&&current.content)||"";
      input.disabled=!editing;
      input.addEventListener("input",function(){emotionalWeatherDraft[mode.id]=input.value;});
      card.append(heading,hint,input);host.appendChild(card);
    });
  }
  function readEmotionalWeather() {
    var result={};
    weatherModes.forEach(function(mode){
      var raw=emotionalWeatherDraft[mode.id];
      var item=String(typeof raw==="string"?raw:(raw&&typeof raw.content==="string"?raw.content:"")).trim();
      if(item)result[mode.id]=item;
    });
    return result;
  }
  function setPayloadPath(target,path,value,sourceType) {
    if(!path)return;
    var parts=path.split("."),node=target;
    for(var i=0;i<parts.length-1;i++){var key=parts[i],nextIsIndex=/^\d+$/.test(parts[i+1]);if(node[key]==null||typeof node[key]!=="object")node[key]=nextIsIndex?[]:{};node=node[key];}
    var last=parts[parts.length-1];
    if(sourceType==="array")node[last]=String(value||"").split("\n");
    else if(sourceType==="number"){var number=Number(value);node[last]=Number.isFinite(number)?number:0;}
    else if(sourceType==="boolean")node[last]=String(value).toLowerCase()==="true";
    else node[last]=String(value==null?"":value);
  }
  function readRenderBlocks(data) {
    return renderBlocks.map(function(block,index){
      if(!String(block.title||"").trim()&&!String(block.content||"").trim())throw new Error("กล่อง Render ที่ "+(index+1)+" ต้องมีหัวข้อหรือเนื้อหา");
      function color(value,fallback){return /^#[0-9a-f]{6}$/i.test(value||"")?value:fallback;}
      var displayOn=block.displayOn==="admin"?"admin":"both";
      var clean={id:String(block.id||"render-"+(index+1)).slice(0,120),sourcePath:String(block.sourcePath||""),sourceType:String(block.sourceType||"string"),title:String(block.title||"").slice(0,200),content:String(block.content||"").slice(0,12000),background:color(block.background,"#fffaf0"),textColor:color(block.textColor,"#3b3028"),borderColor:color(block.borderColor,"#ead7bd"),styleCustomized:!!block.styleCustomized,visible:block.visible!==false,displayOn:displayOn};
      // Admin-only edits are stored in their render block and must not overwrite
      // the shared payload consumed by the public Main page.
      if(displayOn!=="admin"){
        if(clean.sourcePath==="__recordContent")data.__recordContent=clean.content;
        else if(clean.sourcePath.indexOf("__recordContentObject.")===0)setPayloadPath(data.__recordContentObject,clean.sourcePath.slice("__recordContentObject.".length),clean.content,clean.sourceType);
        else if(clean.sourcePath.indexOf("__recordFields.")===0){
          data.__recordFields=data.__recordFields||{};
          setPayloadPath(data.__recordFields,clean.sourcePath.slice("__recordFields.".length),clean.content,clean.sourceType);
        }
        else if(clean.sourcePath.indexOf("data.")===0)setPayloadPath(data,clean.sourcePath.slice(5),clean.content,clean.sourceType);
        else if(clean.sourcePath&&data.payload)setPayloadPath(data.payload,clean.sourcePath,clean.content,clean.sourceType);
      }
      return clean;
    });
  }
  function fillEditor(record) {
    $("predictionRecordId").value = record.id || "";
    $("predictionNameField").value = record.name || "";
    $("predictionEngineField").value = record.engineId || "engine1";
    $("predictionTitleField").value = record.title || "";
    $("predictionDescriptionField").value = record.description || "";
    $("predictionContentField").value = record.content && !/^\s*[\[{]/.test(String(record.content)) ? record.content : "";
    var structured=!!(editorDataForRecord(record).payload&&typeof editorDataForRecord(record).payload==="object");
    $("predictionMainVisibleField").checked = !(record.data && record.data.mainVisible === false);
    var contentWrap=$("predictionContentField").closest("label");
    if(contentWrap)contentWrap.hidden=structured||blocksForRecord(record).length>0;
    var descriptionWrap=$("predictionDescriptionField").closest("label");
    if(descriptionWrap)descriptionWrap.hidden=true;
    var titleWrap=$("predictionTitleField").closest("label");
    if(titleWrap)titleWrap.hidden=true;
    var nameWrap=$("predictionNameField").closest("label");
    if(nameWrap)nameWrap.hidden=true;
    $("predictionStatusField").value = ["draft","inactive","active","archived","published"].indexOf(record.status) >= 0 ? record.status : "draft";
    $("predictionPriorityField").value = Number.isFinite(Number(record.priority)) ? record.priority : 100;
    $("predictionSortOrderField").value = Number.isFinite(Number(record.sortOrder)) ? record.sortOrder : 100;
    $("predictionParentField").value = record.parentId || "";
    removedRenderPaths=Array.isArray(record.data&&record.data.renderBlockRemovedPaths)?record.data.renderBlockRemovedPaths.slice():[];
    renderBlockEditor(blocksForRecord(record));
    renderEmotionalWeatherEditor(record.data&&record.data.emotionalWeather||{});
  }
  function selectRecord(record) {
    if (editing) return;
    selectedId = record.id;
    selectedRecord = JSON.parse(JSON.stringify(record));
    fillEditor(selectedRecord);
    setEditing(false);
    renderList();
  }
  function cancelEdit() {
    if (selectedRecord) fillEditor(selectedRecord);
    setEditing(false);
    renderList();
    setMessage("ยกเลิกการแก้ไขแล้ว ข้อมูลกลับเป็นฉบับเดิม");
  }
  function readEditor() {
    // Keep all machine-managed metadata, mappings, conditions and calculation settings unchanged.
    // Full Admin edits only human-readable text and Render blocks.
    var data = editorDataForRecord(selectedRecord);
    var legacyContent = selectedRecord.content ? parseLegacyObject(selectedRecord.content) : null;
    if(legacyContent && typeof legacyContent === "object" && selectedRecord.parentId !== "RHD_HABITS") data.__recordContentObject = data.payload && typeof data.payload === "object" ? data.payload : legacyContent;
    var record = Object.assign({}, selectedRecord, {
      id: selectedId,
      engineId: selectedRecord.engineId,
      parentId: selectedRecord.parentId || "",
      name: $("predictionNameField").value.trim(),
      title: $("predictionTitleField").value.trim(),
      description: $("predictionDescriptionField").value.trim(),
      content: $("predictionContentField").value,
      data: Object.assign({}, data),
      priority: Number(selectedRecord.priority || 100),
      status: selectedRecord.status,
      sortOrder: Number(selectedRecord.sortOrder || 100)
    });
    record.data.mainVisible = $("predictionMainVisibleField").checked;
    record.data.renderBlocks = readRenderBlocks(record.data);
    record.data.renderBlockRemovedPaths = removedRenderPaths.slice();
    record.data.emotionalWeather = readEmotionalWeather();
    if(record.data.__recordFields&&typeof record.data.__recordFields==="object"){
      Object.keys(record.data.__recordFields).forEach(function(key){record[key]=record.data.__recordFields[key];});
      delete record.data.__recordFields;
    }
    if (record.data.__recordContent != null) { record.content = record.data.__recordContent; delete record.data.__recordContent; }
    if (record.data.__recordContentObject && typeof record.data.__recordContentObject === "object") { record.content = JSON.stringify(record.data.__recordContentObject); delete record.data.__recordContentObject; }
    delete record.__sourceCollection;
    if (!record.name && !record.title) throw new Error("กรุณากรอกชื่ออ้างอิงหรือชื่อหัวข้อ");
    return record;
  }
  async function loadRecords() {
    setMessage("กำลังโหลดคลังคำทำนาย…");
    try {
      var sources = collectionsForEngine(currentEngine());
      var results = await Promise.all(sources.map(function(collection){return request("predictionList", { collection: collection, engineId: currentEngine() });}));
      records = results.reduce(function(all,result){
        return all.concat((result.records || []).filter(function(record){return record.engineId===currentEngine();}).map(function(record){return Object.assign({},record,{__sourceCollection:result.collection||sources[results.indexOf(result)]});}));
      },[]);
      selectedId = "";
      selectedRecord = null;
      fillEditor({});
      setEditing(false);
      $("predictionSetup").hidden = true;
      renderList();
      setMessage("โหลดคลังคำทำนายสำเร็จ");
    } catch (error) {
      setMessage(error.message, true);
    }
  }
  async function initialize() {
    var button = $("predictionInitialize");
    button.disabled = true;
    setMessage("กำลังเชื่อมต่อคลังข้อมูลส่วนกลาง…");
    try {
      await request("predictionInitialize");
      $("predictionSetup").hidden = true;
      if (typeof window.RABBITASTRO_RELOAD_PREDICTIONS === "function") await window.RABBITASTRO_RELOAD_PREDICTIONS();
      await loadRecords();
    } catch (error) {
      setMessage(error.message, true);
    } finally {
      button.disabled = false;
    }
  }
  async function confirmEdit() {
    if (!editing || !selectedId || !selectedRecord) return;
    var record;
    try { record = readEditor(); }
    catch (error) { setMessage(error.message, true); return; }
    $("predictionConfirm").disabled = true;
    try {
      var sourceCollection = currentCollection();
      var result = await request("predictionSave", { collection: sourceCollection, record: record });
      if (typeof window.RABBITASTRO_RELOAD_PREDICTIONS === "function") await window.RABBITASTRO_RELOAD_PREDICTIONS();
      var resultRecord = result.record || record;
      var fresh = await request("predictionList", { collection: sourceCollection, engineId: currentEngine() });
      records = records.filter(function(item){return !(item.id===resultRecord.id && item.__sourceCollection===sourceCollection);}).concat((fresh.records||[]).map(function(item){return Object.assign({},item,{__sourceCollection:sourceCollection});}));
      selectedRecord = records.find(function (item) { return item.id === resultRecord.id && item.__sourceCollection===sourceCollection; }) || Object.assign({},resultRecord,{__sourceCollection:sourceCollection});
      selectedId = selectedRecord.id;
      fillEditor(selectedRecord);
      setEditing(false);
      renderList();
      setMessage("บันทึกเป็น Draft บน GitHub แล้ว หน้า Main ยังไม่เปลี่ยนจนกว่าจะเผยแพร่");
    } catch (error) {
      $("predictionConfirm").disabled = false;
      setMessage(error.message, true);
    }
  }

  $("showPredictions").addEventListener("click", function () {
    $("enginesPanel").hidden = true;
    panel.hidden = false;
    $("showPredictions").classList.add("active");
    $("showEngines").classList.remove("active");
    loadRecords();
  });
  $("showEngines").addEventListener("click", function () {
    if (editing) cancelEdit();
    panel.hidden = true;
    $("enginesPanel").hidden = false;
    $("showPredictions").classList.remove("active");
  });
  $("predictionInitialize").addEventListener("click", initialize);
  $("predictionAddRenderBlock").addEventListener("click", function () {
    if (!editing || !canEdit()) return;
    renderBlocks.push({
      id:"custom-render-"+Date.now(),
      sourcePath:"",
      sourceType:"string",
      title:"ส่วนคำทำนายใหม่",
      content:"",
      visible:true,
      displayOn:"both",
      background:"#fffaf0",
      textColor:"#3b3028",
      borderColor:"#ead7bd",
      styleCustomized:false
    });
    renderBlockEditor(renderBlocks);
  });
  $("predictionEdit").addEventListener("click", function () {
    if (!selectedRecord) { setMessage("กรุณาเลือกรายการคำทำนายก่อน", true); return; }
    setEditing(true);
    renderList();
    if (!canEdit()) { setMessage("บัญชี Read-Only ดูข้อมูลได้อย่างเดียว", true); return; }
    setMessage("เข้าสู่โหมดแก้ไขแล้ว");
  });
  $("predictionConfirm").addEventListener("click", confirmEdit);
  $("predictionPublish").addEventListener("click", async function () {
    if (!canEdit() || !editing || !selectedRecord || selectedRecord.status === "archived") return;
    $("predictionPublish").disabled = true;
    $("predictionConfirm").disabled = true;
    try {
      // Publish the current editor contents: first persist them as Draft, then publish.
      var record = readEditor();
      var sourceCollection = currentCollection();
      await request("predictionSave", { collection: sourceCollection, record: record });
      var result = await request("predictionPublish", { collection: sourceCollection, id: selectedId });
      var fresh = await request("predictionList", { collection: sourceCollection, engineId: currentEngine() });
      records = records.filter(function(item){return !(item.id===selectedId && item.__sourceCollection===sourceCollection);}).concat((fresh.records||[]).map(function(item){return Object.assign({},item,{__sourceCollection:sourceCollection});}));
      selectedRecord = records.find(function (item) { return item.id === selectedId && item.__sourceCollection===sourceCollection; }) || Object.assign({},result.record,{__sourceCollection:sourceCollection});
      fillEditor(selectedRecord);
      setEditing(false);
      renderList();
      if (typeof window.RABBITASTRO_RELOAD_PREDICTIONS === "function") {
        await window.RABBITASTRO_RELOAD_PREDICTIONS();
      }
      setMessage("บันทึกและเผยแพร่คำทำนายบน GitHub แล้ว หน้า Main จะอ่านเวอร์ชันนี้");
    } catch (error) {
      $("predictionPublish").disabled = false;
      $("predictionConfirm").disabled = false;
      setMessage(error.message, true);
    }
  });
  $("predictionCancel").addEventListener("click", cancelEdit);
  $("predictionBackToLibrary").addEventListener("click", function () {
    if (editing) return;
    selectedId = "";
    selectedRecord = null;
    fillEditor({});
    setEditing(false);
    renderList();
    setMessage("กลับสู่คลังทำนายเดิมแล้ว");
  });
  $("predictionCollection").addEventListener("change", function () {
    if (editing) cancelEdit();
    loadRecords();
  });
  $("predictionEngineFilter").addEventListener("change", function () {
    if (editing) cancelEdit();
    syncCollectionOptions();
    loadRecords();
  });
  window.addEventListener("rabbitastro:admin-ready", function () {
    if (window.RABBITASTRO_ADMIN_ROLE === "full") $("showPredictions").click();
  });
  if (window.RABBITASTRO_ADMIN_READY && window.RABBITASTRO_ADMIN_ROLE === "full") $("showPredictions").click();
  syncCollectionOptions();
  $("predictionCollection").dispatchEvent(new Event("change"));
  setEditing(false);
})();