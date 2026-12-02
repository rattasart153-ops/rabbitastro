(function () {
  "use strict";
  var core=window.RABBITASTRO_CUSTOM_DISCIPLINE;
  var mounted={};
  var legacyTabs=["tabPerson","tabGod","tabOreguram","tabTarotRune"];
  var legacyPanels=["enginePerson","engineGod","engineOreguram","engineTarotRune"];
  var enginePanels={engine1:"enginePerson",engine2:"engineGod",engine3:"engineOreguram",engine4:"engineTarotRune"};
  var labels={};
  function node(tag,className,text){
    var el=document.createElement(tag);
    if(className)el.className=className;
    if(text!=null)el.textContent=text;
    return el;
  }
  function clearCustomActive(){
    document.querySelectorAll("#customEngineTabs .tab-btn").forEach(function(el){el.classList.remove("active");});
    document.querySelectorAll(".custom-discipline-main-panel").forEach(function(el){el.hidden=true;});
    document.querySelectorAll(".custom-mobile-nav").forEach(function(el){el.classList.remove("active");el.removeAttribute("aria-current");});
  }
  function hideCustomForLegacy(){
    clearCustomActive();
    var tabs=document.getElementById("customEngineTabs");
    if(tabs)tabs.hidden=false;
  }
  legacyTabs.forEach(function(id){
    var btn=document.getElementById(id);
    if(btn)btn.addEventListener("click",function(){
      hideCustomForLegacy();
      document.querySelectorAll(".custom-feature-panel").forEach(function(el){el.hidden=true;});
      document.querySelectorAll(".custom-feature-launcher").forEach(function(el){el.classList.remove("active");el.setAttribute("aria-expanded","false");});
    });
  });
  function buildInput(input,host){
    var label=node("label","custom-discipline-field",input.label||input.key);
    var control;
    if(input.type==="select"){
      control=node("select");
      (input.options||[]).forEach(function(value){var option=node("option","",value);option.value=value;control.appendChild(option);});
    }else if(input.type==="boolean"){
      control=node("select");
      [["1","ใช่"],["0","ไม่ใช่"]].forEach(function(pair){var option=node("option","",pair[1]);option.value=pair[0];control.appendChild(option);});
    }else{
      control=node("input");
      control.type=input.type==="number"?"number":input.type==="date"?"date":"text";
      if(input.type==="number")control.step="any";
      control.placeholder=input.label||"กรอกข้อมูล";
    }
    control.dataset.customKey=input.key;
    control.required=input.required===true;
    label.appendChild(control);host.appendChild(label);
  }
  function collectValues(def,panel){
    var values=Object.create(null);
    var controls=panel.querySelectorAll("[data-custom-key]");
    controls.forEach(function(control){
      var key=control.dataset.customKey,input=def.inputs.find(function(item){return item.key===key;});
      var raw=String(control.value||"").trim();
      if(input&&input.required&&!raw)throw new Error("กรุณากรอก"+input.label);
      if(!raw)return;
      if(input.type==="boolean")values[key]=Number(raw);
      else{
        var numeric=Number(raw);
        if(Number.isFinite(numeric))values[key]=numeric;
      }
    });
    return values;
  }
  function calculate(def,record,panel,resultBox){
    try{
      var values=collectValues(def,panel);
      var score=core.evaluate(def.formula,values);
      var rule=core.interpret(score,def.rules||[]);
      var display=def.display||{};
      resultBox.textContent="";
      resultBox.className="custom-discipline-result custom-result-layout-"+(display.layout||"card");
      resultBox.hidden=false;
      if(display.showIcon!==false&&def.icon)resultBox.appendChild(node("span","custom-result-icon",def.icon));
      if(display.showTitle!==false&&record.title)resultBox.appendChild(node("h3","custom-discipline-heading",record.title));
      if(display.showCategory===true&&def.category)resultBox.appendChild(node("div","custom-result-category",def.category));
      if(display.showDescription!==false&&record.description)resultBox.appendChild(node("p","custom-result-description",record.description));
      if(display.showScore!==false)resultBox.appendChild(node("p","custom-result-score","คะแนนคำนวณ: "+score));
      if(!rule){
        resultBox.appendChild(node("p","","ข้อมูลที่กรอกยังไม่ตรงกับเงื่อนไขคำทำนายที่กำหนดไว้"));
        return;
      }
      if(display.showResultTitle!==false)resultBox.appendChild(node("h3","custom-discipline-result-title",rule.title||"คำทำนาย"));
      if(display.showContent!==false)resultBox.appendChild(node("p","custom-discipline-result-content",rule.content||""));
      resultBox.hidden=false;
      resultBox.scrollIntoView({behavior:"smooth",block:"nearest"});
    }catch(error){
      resultBox.textContent="ยังคำนวณไม่ได้: "+error.message;
      resultBox.hidden=false;
    }
  }
  function mountOne(def){
    if(!def||!def.id||mounted[def.id])return;
    var data=def.data||{};
    if(data.kind!=="custom-discipline")return;
    var tabs=document.getElementById("customEngineTabs");
    var panelHost=document.getElementById("customEnginePanels");
    var mobile=document.querySelector(".mobile-bottom-nav[data-engine-nav=\"true\"]");
    if(!tabs||!panelHost)return;
    var tabId="customTab-"+def.id,panelId="customPanel-"+def.id;
    var icon=String(data.icon||"🔮"),title=String(def.title||"ศาสตร์ใหม่");
    var tab=node("button","tab-btn",icon+" "+title);tab.type="button";tab.id=tabId;
    tabs.appendChild(tab);
    var section=node("section","card custom-discipline-main-panel");section.id=panelId;section.hidden=true;
    var form=node("div","custom-discipline-form");
    (data.inputs||[]).forEach(function(input){buildInput(input,form);});
    var button=node("button","btn-submit","คำนวณคำทำนาย");button.type="button";
    var result=node("div","custom-discipline-result");result.hidden=true;
    button.addEventListener("click",function(){calculate(data,def,form,result);});
    form.appendChild(button);section.appendChild(form);section.appendChild(result);panelHost.appendChild(section);
    tab.addEventListener("click",function(){
      legacyPanels.forEach(function(id){var el=document.getElementById(id);if(el)el.style.display="none";});
      legacyTabs.forEach(function(id){var el=document.getElementById(id);if(el)el.classList.remove("active");});
      clearCustomActive();
      tab.classList.add("active");section.hidden=false;
      var oldResults=document.getElementById("results");if(oldResults){oldResults.style.display="none";oldResults.innerHTML="";}
      if(mobile)mobile.querySelectorAll(".mobile-nav-item").forEach(function(el){el.classList.remove("active");el.removeAttribute("aria-current");});
      var mobileButton=document.getElementById("customMobile-"+def.id);
      if(mobileButton){mobileButton.classList.add("active");mobileButton.setAttribute("aria-current","page");}
    });
    if(mobile){
      mobile.classList.add("has-custom-disciplines");
      var nav=node("button","mobile-nav-item custom-mobile-nav");
      nav.type="button";nav.id="customMobile-"+def.id;
      nav.appendChild(node("span","mobile-nav-icon",icon));
      nav.appendChild(node("span","",title));
      nav.addEventListener("click",function(){tab.click();});
      mobile.appendChild(nav);
    }
    mounted[def.id]=true;
  }
  function mountFeature(def){
    if(!def||!def.id||mounted[def.id])return;
    var data=def.data||{},engineId=String(def.engineId||"");
    if(data.kind!=="custom-discipline"||!enginePanels[engineId])return;
    var enginePanel=document.getElementById(enginePanels[engineId]);
    if(!enginePanel)return;
    var launchers=enginePanel.querySelector(".custom-feature-launchers");
    if(!launchers){
      launchers=node("section","custom-feature-launchers");
      launchers.appendChild(node("h3","custom-feature-launcher-heading","ฟีเจอร์เพิ่มเติม"));
      enginePanel.appendChild(launchers);
    }
    var title=String(def.title||"ฟีเจอร์ใหม่"),icon=String(data.icon||"✨");
    var button=node("button","secondary custom-feature-launcher",icon+" "+title);
    button.type="button";
    button.setAttribute("aria-expanded","false");
    var section=node("section","card custom-feature-panel");
    section.hidden=true;
    section.appendChild(node("h3","custom-discipline-heading",title));
    if(def.description)section.appendChild(node("p","custom-discipline-description",def.description));
    var form=node("div","custom-discipline-form");
    (data.inputs||[]).forEach(function(input){buildInput(input,form);});
    var calculateButton=node("button","btn-submit","คำนวณคำทำนาย");
    calculateButton.type="button";
    var result=node("div","custom-discipline-result");
    result.hidden=true;
    calculateButton.addEventListener("click",function(){calculate(data,def,form,result);});
    form.appendChild(calculateButton);
    section.appendChild(form);
    section.appendChild(result);
    button.addEventListener("click",function(){
      var willOpen=section.hidden;
      enginePanel.querySelectorAll(".custom-feature-panel").forEach(function(el){el.hidden=true;});
      enginePanel.querySelectorAll(".custom-feature-launcher").forEach(function(el){el.classList.remove("active");el.setAttribute("aria-expanded","false");});
      section.hidden=!willOpen;
      if(willOpen){button.classList.add("active");button.setAttribute("aria-expanded","true");}
    });
    launchers.appendChild(button);
    enginePanel.appendChild(section);
    mounted[def.id]=true;
  }
  function mount(runtime){
    if(!runtime)return;
    (runtime.CustomDisciplines||[]).forEach(mountOne);
    (runtime.CustomFeatures||[]).forEach(mountFeature);
  }
  window.addEventListener("rabbitastro:predictions-ready",function(event){mount(event.detail&&event.detail.runtime||window.RABBITASTRO_PREDICTION_RUNTIME);});
  if(window.RABBITASTRO_PREDICTION_RUNTIME)mount(window.RABBITASTRO_PREDICTION_RUNTIME);
})();
