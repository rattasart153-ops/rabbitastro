(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var panel = $("predictionManagerPanel");
  if (!panel) return;
  var selectedId = "";
  var selectedRecord = null;
  var records = [];
  var editing = false;
  var fields = ["predictionEngineField","predictionNameField","predictionTitleField","predictionDescriptionField","predictionContentField","predictionPriorityField","predictionSortOrderField","predictionParentField","predictionDataField"];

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
  function currentEngine() { return $("predictionEngineFilter").value; }
  function displayName(record) { return record.title || record.name || record.id || "รายการไม่มีชื่อ"; }
  function canEdit() { return window.RABBITASTRO_ADMIN_ROLE === "full"; }

  function setEditing(value) {
    editing = Boolean(value) && canEdit();
    fields.forEach(function (id) { $(id).disabled = !editing; });
    renderBlockEditor(renderBlocks);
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
      ? (editing ? "กำลังแก้ไข: " : "รายละเอียด: ") + displayName(selectedRecord)
      : "เลือกคำทำนายจากคลังเดิม";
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
      meta.textContent = record.engineId + " · " + record.status + " · v" + record.version;
      button.appendChild(title);
      button.appendChild(meta);
      button.disabled = editing;
      button.addEventListener("click", function () { selectRecord(record); });
      list.appendChild(button);
    });
  }

  var renderBlocks = [];
  function renderBlockEditor(blocks) {
    renderBlocks = JSON.parse(JSON.stringify(Array.isArray(blocks) ? blocks : []));
    var host = $("predictionRenderBlocks");
    if (!host) return;
    host.textContent = "";
    renderBlocks.forEach(function (block, index) {
      var card = document.createElement("section");
      card.className = "render-block-editor";
      var head = document.createElement("div"); head.className = "render-block-heading";
      var label = document.createElement("strong"); label.textContent = "กล่อง Render " + (index + 1);
      var remove = document.createElement("button"); remove.type = "button"; remove.className = "danger"; remove.textContent = "ลบกล่อง"; remove.disabled = !editing;
      remove.addEventListener("click", function () { renderBlocks.splice(index, 1); renderBlockEditor(renderBlocks); });
      head.append(label, remove); card.appendChild(head);
      function addField(caption, key, multiline) {
        var wrap = document.createElement("label"); wrap.textContent = caption;
        var input = document.createElement(multiline ? "textarea" : "input");
        input.value = block[key] || ""; input.disabled = !editing;
        input.addEventListener("input", function () { block[key] = input.value; updatePreview(); });
        wrap.appendChild(input); card.appendChild(wrap);
      }
      addField("หัวข้อกล่อง", "title", false);
      addField("เนื้อหา", "content", true);
      var colors = document.createElement("div"); colors.className = "render-block-colors";
      [["สีพื้นหลัง","background"],["สีตัวอักษร","textColor"],["สีเส้นขอบ","borderColor"]].forEach(function (item) {
        var wrap = document.createElement("label"); wrap.textContent = item[0];
        var input = document.createElement("input"); input.type = "color";
        input.value = /^#[0-9a-f]{6}$/i.test(block[item[1]] || "") ? block[item[1]] : "#ffffff";
        input.disabled = !editing;
        input.addEventListener("input", function () { block[item[1]] = input.value; updatePreview(); });
        wrap.appendChild(input); colors.appendChild(wrap);
      });
      card.appendChild(colors);
      var preview = document.createElement("div"); preview.className = "render-block-live-preview"; card.appendChild(preview);
      function updatePreview() {
        preview.textContent = ""; preview.style.backgroundColor = block.background || "#fffaf0";
        preview.style.color = block.textColor || "#3b3028"; preview.style.borderColor = block.borderColor || "#ead7bd";
        var title = document.createElement("strong"); title.textContent = block.title || "หัวข้อกล่อง";
        var body = document.createElement("p"); body.textContent = block.content || "ตัวอย่างเนื้อหา";
        preview.append(title, body);
      }
      updatePreview(); host.appendChild(card);
    });
    $("predictionAddRenderBlock").hidden = !editing;
    $("predictionAddRenderBlock").disabled = !editing;
  }
  function readRenderBlocks() {
    return renderBlocks.map(function (block, i) {
      if (!String(block.title || "").trim() && !String(block.content || "").trim()) throw new Error("กล่อง Render ที่ " + (i + 1) + " ต้องมีหัวข้อหรือเนื้อหา");
      function color(value, fallback) { return /^#[0-9a-f]{6}$/i.test(value || "") ? value : fallback; }
      return { id: String(block.id || "render-" + (i + 1)).slice(0, 80), title: String(block.title || "").slice(0, 200), content: String(block.content || "").slice(0, 12000), background: color(block.background, "#fffaf0"), textColor: color(block.textColor, "#3b3028"), borderColor: color(block.borderColor, "#ead7bd") };
    });
  }
  function fillEditor(record) {
    $("predictionRecordId").value = record.id || "";
    $("predictionEngineField").value = record.engineId || "engine1";
    $("predictionNameField").value = record.name || "";
    $("predictionTitleField").value = record.title || "";
    $("predictionDescriptionField").value = record.description || "";
    $("predictionContentField").value = record.content || "";
    $("predictionStatusField").value = ["draft","inactive","active","archived","published"].indexOf(record.status) >= 0 ? record.status : "draft";
    $("predictionPriorityField").value = Number.isFinite(Number(record.priority)) ? record.priority : 100;
    $("predictionSortOrderField").value = Number.isFinite(Number(record.sortOrder)) ? record.sortOrder : 100;
    $("predictionParentField").value = record.parentId || "";
    $("predictionDataField").value = JSON.stringify(record.data || {}, null, 2);
    renderBlockEditor(record.data && Array.isArray(record.data.renderBlocks) ? record.data.renderBlocks : (record.content ? [{id:"legacy-1",title:record.title || "คำทำนาย",content:record.content,background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd"}] : []));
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
    var data;
    try { data = JSON.parse($("predictionDataField").value || "{}"); }
    catch (error) { throw new Error("ข้อมูลเพิ่มเติมไม่ใช่ JSON ที่ถูกต้อง"); }
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("ข้อมูลเพิ่มเติมต้องเป็น JSON Object");
    var record = {
      id: selectedId,
      engineId: $("predictionEngineField").value,
      parentId: $("predictionParentField").value.trim(),
      name: $("predictionNameField").value.trim(),
      title: $("predictionTitleField").value.trim(),
      description: $("predictionDescriptionField").value.trim(),
      content: $("predictionContentField").value,
      data: Object.assign({}, data, { renderBlocks: readRenderBlocks() }),
      priority: Number($("predictionPriorityField").value || 100),
      status: selectedRecord.status,
      sortOrder: Number($("predictionSortOrderField").value || 100)
    };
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
    setMessage("กำลังเชื่อมต่อคลังคำทำนาย JSON บน GitHub…");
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
  $("predictionAddRenderBlock").addEventListener("click", function () { if (!editing) return; renderBlocks.push({id:"render-" + Date.now(),title:"",content:"",background:"#fffaf0",textColor:"#3b3028",borderColor:"#ead7bd"}); renderBlockEditor(renderBlocks); });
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
  setEditing(false);
})();