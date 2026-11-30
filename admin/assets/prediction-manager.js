(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var panel = $("predictionManagerPanel");
  if (!panel) return;
  var selectedId = "";
  var selectedRecord = null;
  var records = [];
  var editing = false;
  var emotionalWeatherDraft = {};
  var weatherModes = [
    {id:"clear_sky",label:"☀️ วันที่ใจโปร่ง",hint:"วันที่ใจเปิดรับโอกาส"},
    {id:"light_rain",label:"🌧️ วันที่ใจเหนื่อย",hint:"วันที่ต้องการพักและความอ่อนโยน"},
    {id:"stormy",label:"⛈️ วันที่ใจวุ่นวาย",hint:"วันที่มีแรงกดดันหรือสับสน"},
    {id:"foggy",label:"🌫️ วันที่ใจไม่ชัดเจน",hint:"วันที่ยังมองทิศทางไม่ออก"}
  ];
  var fields = ["predictionNameField","predictionTitleField","predictionDescriptionField","predictionContentField"];

  function token() { return sessionStorage.getItem("rabbitastro_admin_token") || ""; }
  function setMessage(message, isError) {
    var node = $("predictionMessage");
    node.textContent = message || "";
    node.style.color = isError ? "#a33b32" : "#39734d";
  }
  async function request(action, extra) {
    var response = await fetch("/api/admin", {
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
  function currentCollection() { return $("predictionCollection").value; }
  function currentEngine() {
    var collection=currentCollection();
    // System-definition collections are shared across engines; do not hide records by the Engine filter.
    if (["Engines","Features","Categories","Topics","Variables","Rules","Mappings"].indexOf(collection)>=0) return "";
    return $("predictionEngineFilter").value;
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
    $("predictionCount").textContent = records.length + " รายการ";
    if (!records.length) {
      var empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "ยังไม่มีข้อมูลในคลังนี้";
      list.appendChild(empty);
      return;
    }
    records.forEach(function (record) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "prediction-record-item" + (record.id === selectedId ? " active" : "");
      var title = document.createElement("strong");
      title.textContent = displayName(record);
      var meta = document.createElement("small");
      var hiddenBlockCount = record.data && Array.isArray(record.data.renderBlocks) ? record.data.renderBlocks.filter(function (block) { return block && block.visible === false; }).length : 0;
      meta.textContent = engineLabel(record.engineId) + " · " + statusLabel(record.status) + (hiddenBlockCount ? " · ซ่อนอยู่ " + hiddenBlockCount + " ส่วน" : "");
      button.appendChild(title);
      button.appendChild(meta);
      button.disabled = editing;
      button.addEventListener("click", function () { selectRecord(record); });
      list.appendChild(button);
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
  function labelForPath(path) {
    var parts=String(path||"").split(".");
    var key=parts[parts.length-1];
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
  function flattenPayload(value,path,output) {
    if(value==null)return;
    if(Array.isArray(value)){
      if(value.every(function(item){return item==null || ["string","number","boolean"].indexOf(typeof item)>=0;})){
        output.push({id:"render-"+path,sourcePath:path,sourceType:"array",title:labelForPath(path),content:value.map(function(item){return item==null?"":String(item);}).join("\n"),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",styleCustomized:false});
      } else value.forEach(function(item,index){flattenPayload(item,path+"."+index,output);});
      return;
    }
    if(typeof value==="object"){Object.keys(value).forEach(function(key){
      if(["legacySourceFile","legacySourceObject","legacySourcePath","importBatch","sourceFiles","sourceObjectCount","sourceLiteral","renderBlocks"].indexOf(key)>=0)return;
      flattenPayload(value[key],path?path+"."+key:key,output);
    });return;}
    var leaf=String(path||"").split(".").pop();
    if(["id","_id","recordId","createdAt","updatedAt","createdBy","updatedBy","version","history","renderBlocks"].indexOf(leaf)>=0)return;
    if(["string","number","boolean"].indexOf(typeof value)>=0)output.push({id:"render-"+path,sourcePath:path,sourceType:typeof value,title:labelForPath(path),content:String(value),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",styleCustomized:false});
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
    var parseable=["BASE_DEEP","ASC_DEEP","ASC_INNER","ASC_FACE","NAME_PREDICTIONS","RABBIT_EXTRA_DEEP"];
    if(!data.payload&&record&&record.engineId==="engine1"&&parseable.indexOf(record.parentId)>=0){
      var parsed=parseLegacyObject(record.content);
      if(parsed)data.payload=parsed;
    }
    return data;
  }
  function blocksForRecord(record) {
    var data=editorDataForRecord(record);
    var blocks=[];
    // Always expose all data leaves as plain text fields. Saved render settings only decorate them.
    if(data.payload&&typeof data.payload==="object") {
      flattenPayload(data.payload,"",blocks);
      Object.keys(data).forEach(function(key){
        if(key==="payload"||key==="renderBlocks")return;
        flattenPayload(data[key],"data."+key,blocks);
      });
    } else flattenPayload(data,"data",blocks);
    // Expose additional human-editable record fields without exposing identity or audit metadata.
    if(record&&typeof record==="object"){
      var extras={};
      Object.keys(record).forEach(function(key){
        if(["id","engineId","parentId","name","title","description","content","data","priority","status","sortOrder","version","history","createdAt","updatedAt","createdBy","updatedBy"].indexOf(key)<0)extras[key]=record[key];
      });
      if(Object.keys(extras).length)flattenPayload(extras,"__recordFields",blocks);
    }
    if(!blocks.length&&record&&record.content){
      var legacy=parseLegacyObject(record.content);
      if(legacy&&typeof legacy==="object") flattenPayload(legacy,"__recordContentObject",blocks);
      else if(!/^\\s*[\\[{]/.test(String(record.content))) {
        blocks.push({id:"render-record-content",sourcePath:"__recordContent",sourceType:"string",title:record.title||"ข้อความ",content:String(record.content),background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",visible:true});
      }
    }
    var saved=Array.isArray(data.renderBlocks)?data.renderBlocks:[];
    var savedByPath={};
    saved.forEach(function(block){if(block&&block.sourcePath)savedByPath[block.sourcePath]=block;});
    blocks.forEach(function(block){
      var previous=savedByPath[block.sourcePath]; if(!previous)return;
      ["background","textColor","borderColor","visible"].forEach(function(key){if(previous[key]!=null)block[key]=previous[key];});
      if(previous.title&&/[ก-๙]/.test(previous.title)&&!/^ชื่อ$|^ประเภท$|^พร$|^คำแนะนำ$|^หัวข้อ$|^ความหมาย$/.test(previous.title))block.title=previous.title;
    });
    saved.forEach(function(block){
      if(block&&!block.sourcePath)blocks.push(JSON.parse(JSON.stringify(block)));
    });
    return blocks;
  }
  function renderBlockEditor(blocks) {
    renderBlocks=JSON.parse(JSON.stringify(Array.isArray(blocks)?blocks:[]));
    var host=$("predictionRenderBlocks"); if(!host)return; host.textContent="";
    renderBlocks.forEach(function(block,index){
      var card=document.createElement("section"); card.className="render-block-editor";
      var head=document.createElement("div"); head.className="render-block-heading";
      var label=document.createElement("strong"); label.textContent="ส่วนที่ "+(index+1)+" · "+(block.title||labelForPath(block.sourcePath));
      var remove=document.createElement("button"); remove.type="button"; remove.className="danger"; remove.textContent="ลบส่วนนี้"; remove.disabled=!editing;
      remove.addEventListener("click",function(){renderBlocks.splice(index,1);renderBlockEditor(renderBlocks);});
      head.append(label,remove);card.appendChild(head);
      var purpose=document.createElement("p");purpose.className="render-block-purpose";purpose.textContent=hintForPath(block.sourcePath);card.appendChild(purpose);
      function addField(caption,key,multiline,placeholder){
        var wrap=document.createElement("label");wrap.textContent=caption;
        var input=document.createElement(multiline?"textarea":"input");input.value=block[key]==null?"":String(block[key]);input.disabled=!editing;
        if(placeholder)input.placeholder=placeholder;
        input.addEventListener("input",function(){block[key]=input.value;});
        wrap.appendChild(input);card.appendChild(wrap);return input;
      }
      var titleInput=addField("หัวข้อที่ผู้อ่านจะเห็น","title",false,"เช่น ภาพรวมตัวตน หรือคำแนะนำ");
      var contentInput=addField("ข้อความคำทำนายในส่วนนี้","content",true,"พิมพ์หรือแก้ไขเนื้อหาที่ต้องการให้แสดง");
      var visibilityWrap=document.createElement("label");visibilityWrap.className="render-block-visibility";visibilityWrap.textContent="แสดงส่วนนี้ในผลคำทำนาย";
      var visibilityInput=document.createElement("input");visibilityInput.type="checkbox";visibilityInput.checked=block.visible!==false;visibilityInput.disabled=!editing;
      visibilityInput.addEventListener("change",function(){block.visible=visibilityInput.checked;});
      visibilityWrap.appendChild(visibilityInput);card.appendChild(visibilityWrap);
      titleInput.addEventListener("input",function(){label.textContent="ส่วนที่ "+(index+1)+" · "+(titleInput.value||labelForPath(block.sourcePath));});
      host.appendChild(card);
    });
    $("predictionAddRenderBlock").hidden=!editing;$("predictionAddRenderBlock").disabled=!editing;
  }
  function renderEmotionalWeatherEditor(value) {
    var host=$("predictionEmotionalWeather");
    if(!host)return;
    emotionalWeatherDraft=JSON.parse(JSON.stringify(value&&typeof value==="object"?value:{}));
    host.textContent="";
    weatherModes.forEach(function(mode){
      var card=document.createElement("section");card.className="prediction-weather-card";
      var heading=document.createElement("strong");heading.textContent=mode.label;
      var hint=document.createElement("p");hint.className="muted";hint.textContent=mode.hint+" · ข้อความนี้จะประกอบคำทำนายรายการนี้โดยเฉพาะ";
      var input=document.createElement("textarea");input.rows=3;input.maxLength=5000;input.placeholder="เขียนมุมมองหรือคำแนะนำที่เหมาะกับสภาวะใจนี้ (เว้นว่างได้)";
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
      var clean={id:String(block.id||"render-"+(index+1)).slice(0,120),sourcePath:String(block.sourcePath||""),sourceType:String(block.sourceType||"string"),title:String(block.title||"").slice(0,200),content:String(block.content||"").slice(0,12000),background:color(block.background,"#fffaf0"),textColor:color(block.textColor,"#3b3028"),borderColor:color(block.borderColor,"#ead7bd"),styleCustomized:!!block.styleCustomized,visible:block.visible!==false};
      if(clean.sourcePath==="__recordContent")data.__recordContent=clean.content;
      else if(clean.sourcePath.indexOf("__recordContentObject.")===0)setPayloadPath(data.__recordContentObject,clean.sourcePath.slice("__recordContentObject.".length),clean.content,clean.sourceType);
      else if(clean.sourcePath.indexOf("__recordFields.")===0){
        data.__recordFields=data.__recordFields||{};
        setPayloadPath(data.__recordFields,clean.sourcePath.slice("__recordFields.".length),clean.content,clean.sourceType);
      }
      else if(clean.sourcePath.indexOf("data.")===0)setPayloadPath(data,clean.sourcePath.slice(5),clean.content,clean.sourceType);
      else if(clean.sourcePath&&data.payload)setPayloadPath(data.payload,clean.sourcePath,clean.content,clean.sourceType);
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
    var contentWrap=$("predictionContentField").closest("label");
    if(contentWrap)contentWrap.hidden=structured||blocksForRecord(record).length>0;
    var descriptionWrap=$("predictionDescriptionField").closest("label");
    if(descriptionWrap)descriptionWrap.hidden=!record.description||/นำเข้า|สำเนาข้อมูลต้นฉบับ|Mapping ระหว่าง|ข้อมูลเทพประจำตัวรหัสกระต่าย/.test(record.description);
    var nameWrap=$("predictionNameField").closest("label");
    if(nameWrap)nameWrap.hidden=true;
    $("predictionStatusField").value = ["draft","inactive","active","archived","published"].indexOf(record.status) >= 0 ? record.status : "draft";
    $("predictionPriorityField").value = Number.isFinite(Number(record.priority)) ? record.priority : 100;
    $("predictionSortOrderField").value = Number.isFinite(Number(record.sortOrder)) ? record.sortOrder : 100;
    $("predictionParentField").value = record.parentId || "";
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
    if(legacyContent && typeof legacyContent === "object") data.__recordContentObject = legacyContent;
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
    record.data.renderBlocks = readRenderBlocks(record.data);
    var weatherCopy=readEmotionalWeather();
    if(Object.keys(weatherCopy).length)record.data.emotionalWeather=weatherCopy;
    else delete record.data.emotionalWeather;
    if(record.data.__recordFields&&typeof record.data.__recordFields==="object"){
      Object.keys(record.data.__recordFields).forEach(function(key){record[key]=record.data.__recordFields[key];});
      delete record.data.__recordFields;
    }
    if (record.data.__recordContent != null) { record.content = record.data.__recordContent; delete record.data.__recordContent; }
    if (record.data.__recordContentObject && typeof record.data.__recordContentObject === "object") { record.content = JSON.stringify(record.data.__recordContentObject); delete record.data.__recordContentObject; }
    if (!record.name && !record.title) throw new Error("กรุณากรอกชื่ออ้างอิงหรือชื่อหัวข้อ");
    return record;
  }
  async function loadRecords() {
    setMessage("กำลังโหลดคลังคำทำนาย…");
    try {
      var result = await request("predictionList", { collection: currentCollection(), engineId: currentEngine() });
      records = result.records || [];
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
      var result = await request("predictionSave", { collection: currentCollection(), record: record });
      if (typeof window.RABBITASTRO_RELOAD_PREDICTIONS === "function") await window.RABBITASTRO_RELOAD_PREDICTIONS();
      var resultRecord = result.record || record;
      var fresh = await request("predictionList", { collection: currentCollection(), engineId: currentEngine() });
      records = fresh.records || [];
      selectedRecord = records.find(function (item) { return item.id === resultRecord.id; }) || resultRecord;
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
  $("predictionEdit").addEventListener("click", function () {
    if (!selectedRecord) { setMessage("กรุณาเลือกรายการคำทำนายก่อน", true); return; }
    setEditing(true);
    renderList();
    if (!canEdit()) { setMessage("บัญชี Read-Only ดูข้อมูลได้อย่างเดียว", true); return; }
    setMessage("เข้าสู่โหมดแก้ไขแล้ว");
  });
  $("predictionConfirm").addEventListener("click", confirmEdit);
  $("predictionAddRenderBlock").addEventListener("click", function () { if (!editing) return; renderBlocks.push({id:"render-" + Date.now(),sourcePath:"",sourceType:"string",title:"กล่องคำทำนายใหม่",content:"",background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd",styleCustomized:false}); renderBlockEditor(renderBlocks); });
  $("predictionPublish").addEventListener("click", async function () {
    if (!canEdit() || !editing || !selectedRecord || selectedRecord.status === "archived") return;
    $("predictionPublish").disabled = true;
    $("predictionConfirm").disabled = true;
    try {
      // Publish the current editor contents: first persist them as Draft, then publish.
      var record = readEditor();
      await request("predictionSave", { collection: currentCollection(), record: record });
      var result = await request("predictionPublish", { collection: currentCollection(), id: selectedId });
      var fresh = await request("predictionList", { collection: currentCollection(), engineId: currentEngine() });
      records = fresh.records || [];
      selectedRecord = records.find(function (item) { return item.id === selectedId; }) || result.record;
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
    loadRecords();
  });
  $("predictionCollection").addEventListener("change", function () {
    var shared=["Engines","Features","Categories","Topics","Variables","Rules","Mappings"].indexOf(currentCollection())>=0;
    $("predictionEngineFilter").disabled=shared;
    if(shared)$("predictionEngineFilter").value="";
  });
  $("predictionCollection").dispatchEvent(new Event("change"));
  setEditing(false);
})();