(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var panel = $("customDisciplinePanel");
  if (!panel) return;
  var selected = null;
  var selectedCollection = "Engines";
  var engineLabels = {engine1:"Engine 1 · ดวงบุคคล",engine2:"Engine 2 · เทพประจำตัว",engine3:"Engine 3 · โอเรกุรัม",engine4:"Engine 4 · ไพ่ทาโรต์ + รูน"};
  var library = [];
  var inputs = [];
  var rules = [];
  var core = window.RABBITASTRO_CUSTOM_DISCIPLINE;
  var previewPassed = false;
  var lastPreview = null;

  function token() { return sessionStorage.getItem("rabbitastro_admin_token") || ""; }
  function message(text, error) {
    var node = $("customDisciplineMessage");
    node.textContent = text || "";
    node.style.color = error ? "#a33b32" : "#39734d";
  }
  async function request(action, extra) {
    var response = await fetch(typeof window.rabbitastroApiUrl === "function" ? window.rabbitastroApiUrl("/api/admin") : "/api/admin", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ action: action, token: token() }, extra || {}))
    });
    var data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.message || "ไม่สามารถดำเนินการได้");
    return data;
  }
  function canEdit() { return window.RABBITASTRO_ADMIN_ROLE === "full"; }
  function showPanel() {
    if(!canEdit())return;
    ["enginesPanel","predictionManagerPanel","systemControlsPanel"].forEach(function(id){var el=$(id);if(el)el.hidden=true;});
    panel.hidden=false;
    ["showEngines","showPredictions","showSystem"].forEach(function(id){var el=$(id);if(el)el.classList.remove("active");});
    $("showCustomDisciplines").classList.add("active");
    load();
  }
  function slugify(value) {
    return String(value||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48);
  }
  function invalidatePreview(){ previewPassed=false; lastPreview=null; $("customPreviewInputs").textContent=""; $("customPreviewResult").textContent=""; }
  function createInputRow(item) {
    var row=document.createElement("div");row.className="custom-input-row";
    row.innerHTML='<label>ชื่อข้อมูล<input data-field="label" maxlength="80" placeholder="เช่น วันเกิด"></label>'+
      '<label>ชื่อตัวแปร<input data-field="key" maxlength="40" placeholder="birth_day"></label>'+
      '<label>ชนิดข้อมูล<select data-field="type"><option value="number">ตัวเลข</option><option value="select">ตัวเลือก</option><option value="text">ข้อความ</option><option value="date">วันที่</option><option value="boolean">ใช่ / ไม่ใช่</option></select></label>'+
      '<label class="custom-required"><input data-field="required" type="checkbox"> จำเป็น</label>'+
      '<label class="custom-options">ตัวเลือก (คั่นด้วย ,)<input data-field="options" placeholder="1,2,3"></label>'+
      '<button type="button" class="secondary custom-remove">ลบ</button>';
    row.querySelectorAll("[data-field]").forEach(function(el){
      el.addEventListener("input",invalidatePreview);el.addEventListener("change",invalidatePreview);
      var key=el.getAttribute("data-field");
      if(key==="required")el.checked=!!(item&&item.required);
      else if(key==="options")el.value=(item&&item.options||[]).join(",");
      else if(item&&item[key]!=null)el.value=item[key];
    });
    row.querySelector('[data-field="type"]').addEventListener("change",function(){row.querySelector(".custom-options").hidden=this.value!=="select";refreshVariablePicker();});
    row.querySelector('[data-field="type"]').dispatchEvent(new Event("change"));
    row.querySelector(".custom-remove").addEventListener("click",function(){row.remove();refreshVariablePicker();invalidatePreview();});
    row.querySelector('[data-field="key"]').addEventListener("input",refreshVariablePicker);
    $("customInputsList").appendChild(row);
    refreshVariablePicker();invalidatePreview();
  }
  function createRuleRow(item) {
    var row=document.createElement("div");row.className="custom-rule-row";
    row.innerHTML='<div class="custom-rule-top"><label>เงื่อนไข<select data-field="operator"><option value="gte">มากกว่าหรือเท่ากับ</option><option value="gt">มากกว่า</option><option value="lte">น้อยกว่าหรือเท่ากับ</option><option value="lt">น้อยกว่า</option><option value="eq">เท่ากับ</option><option value="between">อยู่ระหว่าง</option></select></label>'+
      '<label>ค่าเริ่มต้น<input data-field="value" type="number" step="any"></label><label class="custom-max">ค่าสิ้นสุด<input data-field="max" type="number" step="any"></label>'+
      '<label>ลำดับความสำคัญ<input data-field="priority" type="number" value="100"></label><button type="button" class="secondary custom-remove">ลบเงื่อนไข</button></div>'+
      '<label>หัวข้อผลลัพธ์<input data-field="title" maxlength="120" placeholder="เช่น พลังแห่งการเริ่มต้น"></label>'+
      '<label>คำทำนาย<textarea data-field="content" rows="3" maxlength="4000" placeholder="เขียนคำทำนายของเงื่อนไขนี้"></textarea></label>';
    row.querySelectorAll("[data-field]").forEach(function(el){el.addEventListener("input",invalidatePreview);el.addEventListener("change",invalidatePreview);var key=el.getAttribute("data-field");if(item&&item[key]!=null)el.value=item[key];});
    row.querySelector('[data-field="operator"]').addEventListener("change",function(){row.querySelector(".custom-max").hidden=this.value!=="between";});
    row.querySelector('[data-field="operator"]').dispatchEvent(new Event("change"));
    row.querySelector(".custom-remove").addEventListener("click",function(){row.remove();invalidatePreview();});
    $("customRulesList").appendChild(row);invalidatePreview();
  }
  function refreshVariablePicker() {
    var picker=$("customVariablePicker"), previous=picker.value;
    picker.textContent="";
    var blank=document.createElement("option");blank.value="";blank.textContent="เลือกตัวแปร";picker.appendChild(blank);
    $("customInputsList").querySelectorAll(".custom-input-row").forEach(function(row){
      var type=row.querySelector('[data-field="type"]').value;
      var key=row.querySelector('[data-field="key"]').value.trim();
      if(!key||["number","select","boolean"].indexOf(type)<0)return;
      var option=document.createElement("option");option.value=key;option.textContent=key;picker.appendChild(option);
    });
    picker.value=previous;
  }
  function collectInputs() {
    return Array.prototype.map.call($("customInputsList").querySelectorAll(".custom-input-row"),function(row){
      var get=function(key){var el=row.querySelector('[data-field="'+key+'"]');return el?el.value.trim():"";};
      var type=get("type"),item={label:get("label"),key:get("key"),type:type,required:row.querySelector('[data-field="required"]').checked};
      if(type==="select")item.options=get("options").split(",").map(function(v){return v.trim();}).filter(Boolean);
      return item;
    });
  }
  function collectRules() {
    return Array.prototype.map.call($("customRulesList").querySelectorAll(".custom-rule-row"),function(row){
      var get=function(key){var el=row.querySelector('[data-field="'+key+'"]');return el?el.value.trim():"";};
      return {operator:get("operator"),value:Number(get("value")),max:get("max")===""?undefined:Number(get("max")),priority:Number(get("priority")||100),title:get("title"),content:get("content")};
    });
  }
  function collectDisplay() {
    return {
      showTitle:$("customShowTitle").checked,
      showScore:$("customShowScore").checked,
      showResultTitle:$("customShowResultTitle").checked,
      showContent:$("customShowContent").checked,
      showIcon:$("customShowIcon").checked,
      showDescription:$("customShowDescription").checked,
      showCategory:$("customShowCategory").checked,
      layout:$("customResultLayout").value
    };
  }
  function applyDisplay(display) {
    display=display||{};
    $("customShowTitle").checked=display.showTitle!==false;
    $("customShowScore").checked=display.showScore!==false;
    $("customShowResultTitle").checked=display.showResultTitle!==false;
    $("customShowContent").checked=display.showContent!==false;
    $("customShowIcon").checked=display.showIcon!==false;
    $("customShowDescription").checked=display.showDescription!==false;
    $("customShowCategory").checked=display.showCategory===true;
    $("customResultLayout").value=["card","compact","minimal"].indexOf(display.layout)>=0?display.layout:"card";
  }
  function definition() {
    return {kind:"custom-discipline",inputs:collectInputs(),formula:$("customFormula").value.trim(),rules:collectRules(),display:collectDisplay()};
  }
  function renderConfiguredResult(host, rec, match, score) {
    host.textContent="";
    var def=rec.data||{}, display=def.display||{};
    host.className="custom-preview-result custom-result-layout-"+(display.layout||"card");
    if(display.showIcon!==false) {
      var icon=document.createElement("span");icon.className="custom-result-icon";icon.textContent=def.icon||"🔮";host.appendChild(icon);
    }
    if(display.showTitle!==false&&rec.title) {
      var disciplineTitle=document.createElement("h3");disciplineTitle.className="custom-discipline-heading";disciplineTitle.textContent=rec.title;host.appendChild(disciplineTitle);
    }
    if(display.showCategory===true&&def.category) {
      var category=document.createElement("div");category.className="custom-result-category";category.textContent=def.category;host.appendChild(category);
    }
    if(display.showDescription!==false&&rec.description) {
      var description=document.createElement("p");description.className="custom-result-description";description.textContent=rec.description;host.appendChild(description);
    }
    if(display.showScore!==false) {
      var scoreNode=document.createElement("p");scoreNode.className="custom-result-score";scoreNode.textContent="คะแนนคำนวณ: "+score;host.appendChild(scoreNode);
    }
    if(match) {
      if(display.showResultTitle!==false) {
        var title=document.createElement("h3");title.className="custom-discipline-result-title";title.textContent=match.title||"คำทำนาย";host.appendChild(title);
      }
      if(display.showContent!==false) {
        var content=document.createElement("p");content.className="custom-discipline-result-content";content.textContent=match.content||"";host.appendChild(content);
      }
    } else {
      var empty=document.createElement("p");empty.textContent="ข้อมูลที่กรอกยังไม่ตรงกับเงื่อนไขคำทำนายที่กำหนดไว้";host.appendChild(empty);
    }
  }
  function record() {
    var slug=slugify($("customSlug").value);
    if(!slug)throw new Error("กรุณากำหนดรหัสศาสตร์ภาษาอังกฤษ");
    var kind=$("customKind").value;
    var id=(kind==="feature"?"feature-":"custom-")+slug;
    if(!selected&&library.some(function(item){return item.id===id;}))throw new Error("รหัสนี้มีอยู่แล้ว กรุณาใช้รหัสอื่น");
    var def=definition();
    def.icon=$("customIcon").value.trim()||"🔮";
    def.category=$("customCategory").value.trim();
    core.validateDefinition(def);
    var collection=kind==="feature"?"Features":"Engines";
    var targetEngine=kind==="feature"?$("customTargetEngine").value:id;
    def.kind="custom-discipline";
    return {collection:collection,id:id,engineId:targetEngine,parentId:kind==="feature"?"CUSTOM_FEATURE":"",name:slug,title:$("customTitle").value.trim(),description:$("customDescription").value.trim(),content:"",data:def,priority:100,status:"draft",sortOrder:100};
  }
  function resetEditor() {
    selected=null;selectedCollection="Engines";inputs=[];rules=[];previewPassed=false;lastPreview=null;$("customHide").hidden=true;$("customKind").disabled=false;
    $("customKind").value="engine";$("customTargetEngineWrap").hidden=true;
    $("customSlug").disabled=false;
    ["customSlug","customTitle","customDescription","customCategory"].forEach(function(id){$(id).value="";});$("customFormula").value="birth_day * 3 + birth_month";$("customIcon").value="🔮";applyDisplay({});
    $("customInputsList").textContent="";$("customRulesList").textContent="";
    $("customEmptyState").hidden=true;$("customEditorForm").hidden=false;
    createInputRow({key:"birth_day",label:"วันเกิด",type:"number",required:true});
    createInputRow({key:"birth_month",label:"เดือนเกิด",type:"number",required:true});
    createRuleRow({operator:"between",value:1,max:20,priority:10,title:"",content:""});
    $("customPreviewInputs").textContent="";$("customPreviewResult").textContent="";
    message("สร้างศาสตร์ใหม่ได้เลย เมื่อพร้อมแล้วให้ทดลอง Preview ก่อนบันทึก");
  }
  function selectRecord(item) {
    selected=item;selectedCollection=item.__collection||selectedCollection||"Engines";previewPassed=false;lastPreview=null;
    $("customKind").value=selectedCollection==="Features"?"feature":"engine";
    $("customKind").disabled=true;
    $("customTargetEngineWrap").hidden=selectedCollection!=="Features";
    $("customTargetEngine").value=item.engineId||"engine1";
    $("customHide").hidden=["published","inactive"].indexOf(item.status)<0;
    $("customHide").textContent=item.status==="inactive"?"แสดงบนหน้า Main อีกครั้ง":"ซ่อนจากหน้า Main";
    var d=item.data||{},editorData=d.draftDefinition||d;
    $("customSlug").value=String(item.id||"").replace(/^(custom-|feature-)/,"");
    $("customSlug").disabled=true;
    $("customTitle").value=item.title||"";
    $("customDescription").value=item.description||"";
    $("customIcon").value=editorData.icon||d.icon||"🔮";
    $("customCategory").value=editorData.category||d.category||"";
    applyDisplay(editorData.display||d.display||{});
    $("customFormula").value=editorData.formula||"";
    $("customInputsList").textContent="";$("customRulesList").textContent="";
    (editorData.inputs||[]).forEach(createInputRow);(editorData.rules||[]).forEach(createRuleRow);
    $("customEmptyState").hidden=true;$("customEditorForm").hidden=false;
    $("customPreviewInputs").textContent="";$("customPreviewResult").textContent="";
    message("กำลังแก้ไข: "+(item.title||item.id)+" · "+(selectedCollection==="Features"?"Feature ของ "+(engineLabels[item.engineId]||item.engineId):"Engine ใหม่")+" · สถานะ "+(item.status==="published"?(d.draftDefinition?"เผยแพร่แล้ว · มีฉบับร่าง":"เผยแพร่แล้ว"):item.status==="inactive"?"ซ่อนอยู่":"ฉบับร่าง"));
  }
  async function load() {
    try {
      var results=await Promise.all([
        request("predictionList",{collection:"Engines"}),
        request("predictionList",{collection:"Features"})
      ]);
      var engines=(results[0].records||[]).filter(function(item){return String(item.id||"").indexOf("custom-")===0&&item.data&&item.data.kind==="custom-discipline";}).map(function(item){item.__collection="Engines";return item;});
      var features=(results[1].records||[]).filter(function(item){return String(item.id||"").indexOf("feature-")===0&&item.data&&item.data.kind==="custom-discipline";}).map(function(item){item.__collection="Features";return item;});
      var list=engines.concat(features);
      library=list;
      var target=$("customDisciplineList");target.textContent="";
      if(!list.length){var empty=document.createElement("p");empty.className="muted";empty.textContent="ยังไม่มี Engine หรือ Feature ใหม่";target.appendChild(empty);}
      list.forEach(function(item){
        var button=document.createElement("button");button.type="button";button.className="custom-library-item";
        var strong=document.createElement("strong");strong.textContent=item.title||item.id;
        var small=document.createElement("small");
        small.textContent=(item.__collection==="Features"?"Feature · "+(engineLabels[item.engineId]||item.engineId)+" · ":"Engine · ")+(item.status==="published"?(item.data&&item.data.draftDefinition?"เผยแพร่แล้ว · มีฉบับร่าง":"เผยแพร่แล้ว"):item.status==="inactive"?"ซ่อนอยู่":"ฉบับร่าง");
        button.appendChild(strong);button.appendChild(small);button.addEventListener("click",function(){selectRecord(item);});
        target.appendChild(button);
      });
      message("โหลดรายการแล้ว "+list.length+" รายการ · Engine "+engines.length+" · Feature "+features.length);
    }catch(error){message(error.message,true);}
  }
  function preview() {
    try {
      var rec=record(), def=rec.data;
      var host=$("customPreviewInputs");
      var existing=host.querySelectorAll("[data-preview-key]");
      var keysMatch=existing.length===def.inputs.length&&Array.prototype.every.call(existing,function(el,index){return el.getAttribute("data-preview-key")===def.inputs[index].key;});
      if(!keysMatch){
        host.textContent="";
        def.inputs.forEach(function(input){
          var label=document.createElement("label");label.textContent=input.label;
          var control;
          if(input.type==="select"){
            control=document.createElement("select");
            (input.options||[]).forEach(function(v){var option=document.createElement("option");option.value=v;option.textContent=v;control.appendChild(option);});
          }else if(input.type==="boolean"){
            control=document.createElement("select");[["1","ใช่"],["0","ไม่ใช่"]].forEach(function(v){var option=document.createElement("option");option.value=v[0];option.textContent=v[1];control.appendChild(option);});
          }else{control=document.createElement("input");control.type=input.type==="number"?"number":input.type==="date"?"date":"text";}
          control.setAttribute("data-preview-key",input.key);control.required=!!input.required;
          control.addEventListener("input",function(){previewPassed=false;});control.addEventListener("change",function(){previewPassed=false;});
          label.appendChild(control);host.appendChild(label);
        });
        $("customPreviewResult").textContent="กรอกข้อมูลตัวอย่างด้านบน แล้วกด “ทดลอง Preview” อีกครั้ง";
        return;
      }
      var values=Object.create(null);
      existing.forEach(function(control){
        var input=def.inputs.find(function(item){return item.key===control.getAttribute("data-preview-key");});
        var value=String(control.value||"").trim();
        if(input.required&&!value)throw new Error("กรุณากรอก"+input.label);
        if(!value)return;
        if(input.type==="boolean")values[input.key]=Number(value);
        else if(input.type==="number"||input.type==="select")values[input.key]=Number(value);
        else {var numeric=Number(value);if(Number.isFinite(numeric))values[input.key]=numeric;}
      });
      var score=core.evaluate(def.formula,values),match=core.interpret(score,def.rules);
      previewPassed=!!match;
      lastPreview={record:rec,match:match,score:score};
      renderConfiguredResult($("customPreviewResult"),rec,match,score);
    }catch(error){$("customPreviewResult").textContent="Preview ไม่สำเร็จ: "+error.message;}
  }
  async function save(publish) {
    try {
      if(publish&&!previewPassed)throw new Error("กรุณาทดลอง Preview ให้ได้ผลลัพธ์ตรงกับเงื่อนไขก่อนเผยแพร่");
      var rec=record(),collection=rec.collection;
      delete rec.collection;
      if(!rec.title)throw new Error("กรุณากรอกชื่อที่จะแสดงบนหน้า Main");
      if(selected&&selected.status==="published"&&!publish){
        rec.data=Object.assign({},selected.data||{},{draftDefinition:rec.data});
        rec.status="published";
      }else if(selected&&selected.status==="published"&&publish){
        rec.status="published";
      }
      var saved=await request("predictionSave",{collection:collection,record:rec});
      selected=saved;selected.__collection=collection;selectedCollection=collection;
      if(publish){
        var result=await request("predictionPublish",{collection:collection,id:saved.id});
        selected=result.record;selected.__collection=collection;
        message((collection==="Features"?"เผยแพร่ Feature สำเร็จ — จะแสดงภายใน Engine ที่เลือก":"เผยแพร่ Engine สำเร็จ — พร้อมให้หน้า Main ใช้งาน"));
      }else message(selected.status==="published"?"บันทึกฉบับร่างแล้ว — หน้า Main ยังคงใช้เวอร์ชันที่เผยแพร่เดิม":"บันทึกแบบร่างสำเร็จ");
      await load();selectRecord(selected);
    }catch(error){message(error.message,true);}
  }

  $("showCustomDisciplines").addEventListener("click",showPanel);
  ["showEngines","showPredictions","showSystem"].forEach(function(id){var el=$(id);if(el)el.addEventListener("click",function(){panel.hidden=true;$("showCustomDisciplines").classList.remove("active");});});
  $("customCreateNew").addEventListener("click",resetEditor);
  $("customKind").addEventListener("change",function(){$("customTargetEngineWrap").hidden=this.value!=="feature";if(selected){selected=null;$("customSlug").disabled=false;}invalidatePreview();});
  $("customAddInput").addEventListener("click",function(){createInputRow({type:"number",required:false});});
  $("customAddRule").addEventListener("click",function(){createRuleRow({operator:"gte",value:0,priority:100});});
  $("customPreview").addEventListener("click",preview);
  $("customSaveDraft").addEventListener("click",function(){save(false);});
  $("customPublish").addEventListener("click",function(){save(true);});
  $("customHide").addEventListener("click",async function(){
    if(!selected||["published","inactive"].indexOf(selected.status)<0)return;
    try{
      var nextStatus=selected.status==="inactive"?"published":"inactive";
      var hiddenRecord=Object.assign({},selected,{status:nextStatus});
      var result=await request("predictionSave",{collection:selectedCollection,record:hiddenRecord});
      selected=result;selected.__collection=selectedCollection;
      await load();selectRecord(result);
      message(nextStatus==="inactive"?"ซ่อนจากหน้า Main แล้ว — ข้อมูลและสูตรยังอยู่ในคลัง Admin":"เปิดแสดงบนหน้า Main อีกครั้งแล้ว");
    }catch(error){message(error.message,true);}
  });
  $("customFormula").addEventListener("input",invalidatePreview);
  ["customShowTitle","customShowScore","customShowResultTitle","customShowContent","customShowIcon","customShowDescription","customShowCategory","customResultLayout"].forEach(function(id){$(id).addEventListener("change",function(){if(lastPreview){lastPreview.record.data.display=collectDisplay();renderConfiguredResult($("customPreviewResult"),lastPreview.record,lastPreview.match,lastPreview.score);}previewPassed=!!(lastPreview&&lastPreview.match);});});
  $("customCancel").addEventListener("click",function(){if(selected){$("customKind").disabled=false;selectRecord(selected);}else{$("customEditorForm").hidden=true;$("customEmptyState").hidden=false;}});
  $("customVariablePicker").addEventListener("change",function(){if(!this.value)return;var field=$("customFormula");var start=field.selectionStart,end=field.selectionEnd;field.value=field.value.slice(0,start)+this.value+field.value.slice(end);field.focus();field.selectionStart=field.selectionEnd=start+this.value.length;this.value="";invalidatePreview();});
  panel.querySelectorAll("[data-formula-token]").forEach(function(button){button.addEventListener("click",function(){var field=$("customFormula"),start=field.selectionStart,end=field.selectionEnd,token=button.getAttribute("data-formula-token");field.value=field.value.slice(0,start)+token+field.value.slice(end);field.focus();field.selectionStart=field.selectionEnd=start+token.length;invalidatePreview();});});
  $("customEditorForm").hidden=true;
})();
