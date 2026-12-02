(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(typeof globalThis !== 'undefined' ? globalThis : root);
  else root.RABBITASTRO_PREDICTION_ADAPTER = factory(root);
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';

  function create(runtime, adminMode) {
    var allowDrafts = adminMode === true;
    function isAvailable(record) {
      return !!record && (record.status === 'published' || (allowDrafts && record.status === 'draft'));
    }
    function collectRenderFields(value, path, output) {
      if (value == null) return;
      if (Array.isArray(value)) {
        if (value.every(function (item) { return item == null || ["string","number","boolean"].indexOf(typeof item) >= 0; })) {
          output.push({ sourcePath:path, content:value.map(function (item) { return item == null ? "" : String(item); }).join("\n") });
        } else value.forEach(function (item,index) { collectRenderFields(item,path+"."+index,output); });
        return;
      }
      if (typeof value === "object") {
        Object.keys(value).forEach(function (key) { collectRenderFields(value[key],path?path+"."+key:key,output); });
        return;
      }
      var leaf=String(path||"").split(".").pop();
      if (["id","number","rabbitNumber","cat","group","suit","rank"].indexOf(leaf)>=0) return;
      if (["string","number","boolean"].indexOf(typeof value)>=0) output.push({sourcePath:path,content:String(value)});
    }
    function activateRenderBlocks(record) {
      if (!record || !isAvailable(record) || !record.data || !Array.isArray(record.data.renderBlocks)) return;
      var blocks = record.data.renderBlocks;
      var active = Array.isArray(root.RABBITASTRO_ACTIVE_RENDER_BLOCKS) ? root.RABBITASTRO_ACTIVE_RENDER_BLOCKS : [];
      var hidden = Array.isArray(root.RABBITASTRO_HIDDEN_RENDER_BLOCKS) ? root.RABBITASTRO_HIDDEN_RENDER_BLOCKS : [];
      var visiblePaths = {};
      var weatherAttached = false;
      blocks.forEach(function (block,index) {
        function safeColor(value,fallback) { return /^#[0-9a-f]{6}$/i.test(value||"") ? value : fallback; }
        var id=String(block.id||record.id+"-"+index);
        var sourcePath=String(block.sourcePath||"");
        if(sourcePath)visiblePaths[sourcePath]=true;
        var adminView=root.RABBITASTRO_ADMIN_MODE===true;
        var displayOn=["main","admin","both"].indexOf(block.displayOn)>=0?block.displayOn:"both";
        // Legacy "main" blocks are now shared with Admin; only "admin" is private.
        var targetMatches=displayOn==="both"||displayOn==="main"||(adminView&&displayOn==="admin");
        if(!targetMatches||(block.visible===false&&!adminView)){
          if(!hidden.some(function(item){return item.id===id;}))hidden.push({id:id,sourcePath:sourcePath,content:String(block.content||"")});
          return;
        }
        if(active.some(function(item){return item.id===id;}))return;
        var weatherConfig=!weatherAttached&&record.data.emotionalWeather&&typeof record.data.emotionalWeather==="object"?record.data.emotionalWeather:null;
        if(weatherConfig)weatherAttached=true;
        active.push({id:id,sourcePath:sourcePath,title:String(block.title||""),content:String(block.content||""),background:safeColor(block.background,"#fffaf0"),textColor:safeColor(block.textColor,"#3b3028"),borderColor:safeColor(block.borderColor,"#ead7bd"),styleCustomized:block.styleCustomized===true,visible:block.visible!==false,engineId:record.engineId,emotionalWeather:weatherConfig});
      });
      var allFields=[];
      collectRenderFields(record.data.payload,"",allFields);
      allFields.forEach(function(field){
        if(visiblePaths[field.sourcePath])return;
        var id=record.id+"-hidden-"+field.sourcePath;
        if(!hidden.some(function(item){return item.id===id;}))hidden.push({id:id,sourcePath:field.sourcePath,content:field.content});
      });
      root.RABBITASTRO_ACTIVE_RENDER_BLOCKS=active;
      root.RABBITASTRO_HIDDEN_RENDER_BLOCKS=hidden;
    }

    var predictions = runtime && Array.isArray(runtime.Predictions) ? runtime.Predictions : [];
    var byId = Object.create(null);
    predictions.forEach(function (record) { if (record && record.id) byId[record.id] = record; });

    function getEngine1Prediction(parentId, resultNumber) {
      var allowed=["BASE_DEEP","ASC_DEEP","ASC_INNER","ASC_FACE","NAME_PREDICTIONS","RABBIT_EXTRA_DEEP"];
      var parent=String(parentId||"").toUpperCase(),n=Number(resultNumber);
      if(allowed.indexOf(parent)<0||!Number.isInteger(n)||n<1||n>9)return null;
      var record=byId["engine1:prediction:"+parent.toLowerCase()+":"+n];
      if(!record||record.engineId!=="engine1"||record.parentId!==parent||!isAvailable(record))return null;
      var payload=record.data&&record.data.payload;
      if(payload&&typeof payload==="object"){activateRenderBlocks(record);return payload;}
      return null;
    }

    function getRhdHabit(habitNumber) {
      var n = Number(habitNumber);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine1:prediction:rhd-habit:' + n];
      if (!record || record.engineId !== 'engine1' || record.parentId !== 'RHD_HABITS' || !isAvailable(record)) return null;
      var payload = record.data && record.data.payload;
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
      activateRenderBlocks(record);
      return payload;
    }

    function getMatrixArcana(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 22) return null;
      var record = byId['engine1:prediction:matrix-arcana:' + n];
      var payload = record && record.data && record.data.payload;
      if (payload && payload.arcana === n) activateRenderBlocks(record);
      return payload && payload.arcana === n ? payload : null;
    }

    function getDeity(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine2:deity:' + n];
      if (!record || record.engineId !== 'engine2' || record.parentId !== 'GOD_DATA' || record.status !== 'published') return null;
      var payload = record.data && record.data.payload;
      if (!payload || payload.rabbitNumber !== n || !payload.godInfo || !payload.godRitual) return null;
      activateRenderBlocks(record);
      return { godInfo: payload.godInfo, godRitual: payload.godRitual };
    }

    function getSpecificPrediction(category, resultNumber) {
      var categories = ['work', 'money', 'health', 'love', 'interest'];
      var n = Number(resultNumber);
      if (categories.indexOf(String(category)) < 0 || !Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine1:prediction:specific:' + category + ':' + n];
      var payload = record && record.data && record.data.payload;
      if (!payload || typeof payload.overview !== 'string') return null;
      activateRenderBlocks(record);
      return { overview: payload.overview, detail: payload.detail || '', advice: payload.advice || '' };
    }

    function getOreguramQuestion(questionId, adminMode) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 125) return null;
      var record = byId['engine3:question:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGURAM_QUESTIONS' || !isAvailable(record)) return null;
      var payload = record.data && record.data.payload;
      if (!payload || payload.id !== n || typeof payload.text !== 'string') return null;
      activateRenderBlocks(record);
      if (adminMode === true) {
        var adminRecord = byId['engine3:admin-question:' + n];
        var adminPayload = adminRecord && adminRecord.engineId === 'engine3' && adminRecord.parentId === 'OREGURAM_ADMIN_REPLACEMENTS' && isAvailable(adminRecord) && adminRecord.data && adminRecord.data.payload;
        // Use the Admin replacement when available; otherwise keep the centrally managed Main question.
        if (adminPayload && adminPayload.id === n) activateRenderBlocks(adminRecord);
        return adminPayload && adminPayload.id === n ? adminPayload : payload;
      }
      return payload;
    }

    function getOreguramCategory(category) {
      var key = String(category || '');
      if (['work', 'money', 'health', 'love', 'interest', 'other'].indexOf(key) < 0) return null;
      var record = byId['engine3:category:' + key];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'SHORT_CATEGORIES' || !isAvailable(record)) return null;
      var payload = record.data && record.data.payload;
      if (payload && typeof payload.name === 'string') activateRenderBlocks(record);
      return payload && typeof payload.name === 'string' ? payload : null;
    }

    function getOreguramEasy(questionId) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 32) return null;
      var record = byId['engine3:easy:' + n];
      var payload = record && record.engineId === 'engine3' && record.parentId === 'OREGU_EASY' && isAvailable(record) && record.data && record.data.payload;
      if (payload) activateRenderBlocks(record);
      return payload || null;
    }

    function getOreguramDeep(questionId) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 32) return null;
      var record = byId['engine3:deep:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGU_DEEP' || !isAvailable(record)) return null;
      if (record.data && record.data.payload) activateRenderBlocks(record);
      return record.data && record.data.payload ? record.data.payload : null;
    }

    function getOreguramArchDeep(resultNumber) {
      var n = Number(resultNumber);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine3:arch-deep:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGU_ARCH_DEEP' || !isAvailable(record)) return null;
      if (record.data && record.data.payload) activateRenderBlocks(record);
      return record.data && record.data.payload ? record.data.payload : null;
    }

    function getOreguramSpecificPrediction(category, resultNumber) {
      var categories = ['work', 'money', 'health', 'love', 'interest'];
      var n = Number(resultNumber);
      if (categories.indexOf(String(category)) < 0 || !Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine3:prediction:specific:' + category + ':' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'SPECIFIC_PREDICTIONS_DETAILED' || !isAvailable(record)) return null;
      var payload = record.data && record.data.payload;
      if (payload && typeof payload.overview === 'string') activateRenderBlocks(record);
      return payload && typeof payload.overview === 'string' ? payload : null;
    }

    function getOreguramResultData(resultNumber) {
      var n = Number(resultNumber);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var bucketRecord = byId['engine3:bucket:' + n];
      var symbolRecord = byId['engine3:symbol:' + n];
      var archetypeRecord = byId['engine3:archetype:' + n];
      var adviceRecord = byId['engine3:advice:' + n];
      var bucketLabelRecord = bucketRecord && bucketRecord.data && bucketRecord.data.payload && byId['engine3:bucket-label:' + bucketRecord.data.payload.bucket];
      var bucket = bucketRecord && bucketRecord.engineId === 'engine3' && bucketRecord.parentId === 'OREGU_BUCKET' && isAvailable(bucketRecord) && bucketRecord.data && bucketRecord.data.payload && bucketRecord.data.payload.bucket;
      var symbol = symbolRecord && symbolRecord.engineId === 'engine3' && symbolRecord.parentId === 'OREGURAM_SYMBOLS' && isAvailable(symbolRecord) && symbolRecord.data && symbolRecord.data.payload && symbolRecord.data.payload.symbol;
      var bucketInfo = bucketLabelRecord && bucketLabelRecord.engineId === 'engine3' && bucketLabelRecord.parentId === 'OREGU_BUCKET_LABEL' && isAvailable(bucketLabelRecord) && bucketLabelRecord.data && bucketLabelRecord.data.payload;
      var archetype = archetypeRecord && archetypeRecord.engineId === 'engine3' && archetypeRecord.parentId === 'OREGU_ARCHETYPE' && isAvailable(archetypeRecord) && archetypeRecord.data && archetypeRecord.data.payload;
      var advice = adviceRecord && adviceRecord.engineId === 'engine3' && adviceRecord.parentId === 'OREGU_ADVICE' && isAvailable(adviceRecord) && adviceRecord.data && adviceRecord.data.payload && adviceRecord.data.payload.advice;
      if (!bucket || !symbol || !bucketInfo || !archetype || !advice) return null;
      [bucketRecord, symbolRecord, bucketLabelRecord, archetypeRecord, adviceRecord].forEach(activateRenderBlocks);
      return { bucket: bucket, symbol: symbol, bucketInfo: bucketInfo, archetype: archetype, advice: advice };
    }

    function getEngine4Record(id, parentId) {
      var record = byId[id];
      if (!record || record.engineId !== 'engine4' || record.parentId !== parentId || !isAvailable(record)) return null;
      if (record.data && record.data.payload) activateRenderBlocks(record);
      return record.data && record.data.payload ? record.data.payload : null;
    }
    function getTarotMajor(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 21) return null;
      return getEngine4Record('engine4:tarot-major:' + n, 'TAROT_MAJOR');
    }
    function getTarotMinor(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 56) return null;
      return getEngine4Record('engine4:tarot-minor:' + n, 'TAROT_MINOR');
    }
    function getRune(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 24) return null;
      return getEngine4Record('engine4:rune:' + n, 'RUNE_DATA');
    }
    function getCrystal(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      return getEngine4Record('engine4:crystal:' + n, 'CRYSTAL_DATA');
    }
    function getTarotReflection(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 21) return null;
      return getEngine4Record('engine4:tarot-reflection:' + n, 'TAROT_SELF_REFLECTION');
    }
    function getRuneReflection(name) {
      var record = predictions.filter(function (item) { return item && item.engineId === 'engine4' && item.parentId === 'RUNE_SELF_REFLECTION' && item.name === name && isAvailable(item); })[0];
      if (record && record.data && record.data.payload) activateRenderBlocks(record);
      return record && record.data && record.data.payload ? record.data.payload : null;
    }
    function getTarotRankReflection(rank) {
      return getEngine4Record('engine4:tarot-rank-reflection:' + String(rank), 'TAROT_RANK_SELF');
    }
    function getTarotSuitReflection(suit) {
      return getEngine4Record('engine4:tarot-suit-reflection:' + String(suit), 'TAROT_SUIT_SELF');
    }

    return {
      getMatrixArcana: getMatrixArcana,
      getRhdHabit: getRhdHabit,
      getEngine1Prediction: getEngine1Prediction,
      getActiveRenderBlocks: function () { return Array.isArray(root.RABBITASTRO_ACTIVE_RENDER_BLOCKS) ? root.RABBITASTRO_ACTIVE_RENDER_BLOCKS.slice() : []; },
      getHiddenRenderBlocks: function () { return Array.isArray(root.RABBITASTRO_HIDDEN_RENDER_BLOCKS) ? root.RABBITASTRO_HIDDEN_RENDER_BLOCKS.slice() : []; },
      getSpecificPrediction: getSpecificPrediction,
      getDeity: getDeity,
      getOreguramQuestion: getOreguramQuestion,
      getOreguramCategory: getOreguramCategory,
      getOreguramEasy: getOreguramEasy,
      getOreguramDeep: getOreguramDeep,
      getOreguramArchDeep: getOreguramArchDeep,
      getOreguramSpecificPrediction: getOreguramSpecificPrediction,
      getOreguramResultData: getOreguramResultData,
      getTarotMajor: getTarotMajor,
      getTarotMinor: getTarotMinor,
      getRune: getRune,
      getCrystal: getCrystal,
      getTarotReflection: getTarotReflection,
      getRuneReflection: getRuneReflection,
      getTarotRankReflection: getTarotRankReflection,
      getTarotSuitReflection: getTarotSuitReflection
    };
  }

  var adapter = {
    create: create,
    getActiveRenderBlocks: function () { return Array.isArray(root.RABBITASTRO_ACTIVE_RENDER_BLOCKS) ? root.RABBITASTRO_ACTIVE_RENDER_BLOCKS.slice() : []; },
    getRhdHabit: function (habitNumber) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getRhdHabit(habitNumber);
    },
    getMatrixArcana: function (number) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME).getMatrixArcana(number);
    },
    getSpecificPrediction: function (category, resultNumber) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME).getSpecificPrediction(category, resultNumber);
    },
    getDeity: function (number) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME).getDeity(number);
    },
    getOreguramQuestion: function (questionId, adminMode) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true || adminMode === true).getOreguramQuestion(questionId, adminMode);
    },
    getOreguramCategory: function (category) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramCategory(category);
    },
    getOreguramEasy: function (questionId) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramEasy(questionId);
    },
    getOreguramDeep: function (questionId) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramDeep(questionId);
    },
    getOreguramArchDeep: function (resultNumber) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramArchDeep(resultNumber);
    },
    getOreguramSpecificPrediction: function (category, resultNumber) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramSpecificPrediction(category, resultNumber);
    },
    getOreguramResultData: function (resultNumber) {
      return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getOreguramResultData(resultNumber);
    },
    getTarotMajor: function (number) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getTarotMajor(number); },
    getTarotMinor: function (number) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getTarotMinor(number); },
    getRune: function (number) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getRune(number); },
    getCrystal: function (number) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getCrystal(number); },
    getTarotReflection: function (number) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getTarotReflection(number); },
    getRuneReflection: function (name) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getRuneReflection(name); },
    getTarotRankReflection: function (rank) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getTarotRankReflection(rank); },
    getTarotSuitReflection: function (suit) { return create(root.RABBITASTRO_PREDICTION_RUNTIME, root.RABBITASTRO_ADMIN_MODE === true).getTarotSuitReflection(suit); },
  };

  if (typeof window !== 'undefined' && window.RABBITASTRO_ADMIN_MODE !== true && typeof window.fetch === 'function') {
    var publicRuntimeSnapshot = "";
    var publicRuntimeLoaded = false;
    function reloadPublicPredictions() {
      return window.fetch(typeof window.rabbitastroApiUrl === 'function' ? window.rabbitastroApiUrl('/api/public-predictions') : '/api/public-predictions', { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
        .then(function (response) { if (!response.ok) throw new Error('PUBLIC_PREDICTIONS_UNAVAILABLE'); return response.json(); })
        .then(function (data) {
          if (!data || !data.ok || !data.runtime) throw new Error('INVALID_PUBLIC_PREDICTIONS');
          var snapshot = JSON.stringify(data.runtime);
          var changed = publicRuntimeLoaded && snapshot !== publicRuntimeSnapshot;
          publicRuntimeSnapshot = snapshot;
          publicRuntimeLoaded = true;
          window.RABBITASTRO_PREDICTION_RUNTIME = data.runtime;
          if (changed) {
            // Clear memoized render blocks so updated text with the same IDs is reactivated.
            window.RABBITASTRO_ACTIVE_RENDER_BLOCKS = [];
            window.RABBITASTRO_HIDDEN_RENDER_BLOCKS = [];
          }
          window.dispatchEvent(new CustomEvent(changed ? 'rabbitastro:predictions-updated' : 'rabbitastro:predictions-ready', {
            detail: { count: (data.runtime.Predictions || []).length, checkedAt: Date.now() }
          }));
          return data.runtime;
        })
        .catch(function (error) {
          // Keep the last known good runtime; retry on the next scheduled check.
          if (window.console && console.info) console.info('Rabbitastro central predictions unavailable; keeping the last loaded version.', error.message);
          throw error;
        });
    }
    window.RABBITASTRO_RELOAD_PREDICTIONS = reloadPublicPredictions;
    reloadPublicPredictions().catch(function () {});
    // Poll every 30 seconds so a published change reaches an already-open Main page within 60 seconds.
    if (!window.__RABBITASTRO_PUBLIC_PREDICTION_REFRESH__) {
      window.__RABBITASTRO_PUBLIC_PREDICTION_REFRESH__ = window.setInterval(function () {
        if (!document || document.visibilityState !== 'hidden') reloadPublicPredictions().catch(function () {});
      }, 30000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reloadPublicPredictions().catch(function () {});
      });
    }
  }

  return adapter;
});
