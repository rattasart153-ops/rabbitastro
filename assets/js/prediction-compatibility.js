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

    var predictions = runtime && Array.isArray(runtime.Predictions) ? runtime.Predictions : [];
    var byId = Object.create(null);
    predictions.forEach(function (record) { if (record && record.id) byId[record.id] = record; });

    function getMatrixArcana(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 22) return null;
      var record = byId['engine1:prediction:matrix-arcana:' + n];
      var payload = record && record.data && record.data.payload;
      return payload && payload.arcana === n ? payload : null;
    }

    function getDeity(number) {
      var n = Number(number);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine2:deity:' + n];
      if (!record || record.engineId !== 'engine2' || record.parentId !== 'GOD_DATA' || record.status !== 'published') return null;
      var payload = record.data && record.data.payload;
      if (!payload || payload.rabbitNumber !== n || !payload.godInfo || !payload.godRitual) return null;
      return { godInfo: payload.godInfo, godRitual: payload.godRitual };
    }

    function getSpecificPrediction(category, resultNumber) {
      var categories = ['work', 'money', 'health', 'love', 'interest'];
      var n = Number(resultNumber);
      if (categories.indexOf(String(category)) < 0 || !Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine1:prediction:specific:' + category + ':' + n];
      var payload = record && record.data && record.data.payload;
      if (!payload || typeof payload.overview !== 'string') return null;
      return { overview: payload.overview, detail: payload.detail || '', advice: payload.advice || '' };
    }

    function getOreguramQuestion(questionId, adminMode) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 125) return null;
      var record = byId['engine3:question:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGURAM_QUESTIONS' || record.status !== 'published') return null;
      var payload = record.data && record.data.payload;
      if (!payload || payload.id !== n || typeof payload.text !== 'string') return null;
      if (adminMode === true) {
        var adminRecord = byId['engine3:admin-question:' + n];
        var adminPayload = adminRecord && adminRecord.engineId === 'engine3' && adminRecord.parentId === 'OREGURAM_ADMIN_REPLACEMENTS' && isAvailable(adminRecord) && adminRecord.data && adminRecord.data.payload;
        // Use the Admin replacement when available; otherwise keep the centrally managed Main question.
        return adminPayload && adminPayload.id === n ? adminPayload : payload;
      }
      return payload;
    }

    function getOreguramCategory(category) {
      var key = String(category || '');
      if (['work', 'money', 'health', 'love', 'interest', 'other'].indexOf(key) < 0) return null;
      var record = byId['engine3:category:' + key];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'SHORT_CATEGORIES' || record.status !== 'published') return null;
      var payload = record.data && record.data.payload;
      return payload && typeof payload.name === 'string' ? payload : null;
    }

    function getOreguramEasy(questionId) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 32) return null;
      var record = byId['engine3:easy:' + n];
      var payload = record && record.engineId === 'engine3' && record.parentId === 'OREGU_EASY' && isAvailable(record) && record.data && record.data.payload;
      return payload || null;
    }

    function getOreguramDeep(questionId) {
      var n = Number(questionId);
      if (!Number.isInteger(n) || n < 1 || n > 32) return null;
      var record = byId['engine3:deep:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGU_DEEP' || record.status !== 'published') return null;
      return record.data && record.data.payload ? record.data.payload : null;
    }

    function getOreguramArchDeep(resultNumber) {
      var n = Number(resultNumber);
      if (!Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine3:arch-deep:' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'OREGU_ARCH_DEEP' || record.status !== 'published') return null;
      return record.data && record.data.payload ? record.data.payload : null;
    }

    function getOreguramSpecificPrediction(category, resultNumber) {
      var categories = ['work', 'money', 'health', 'love', 'interest'];
      var n = Number(resultNumber);
      if (categories.indexOf(String(category)) < 0 || !Number.isInteger(n) || n < 1 || n > 9) return null;
      var record = byId['engine3:prediction:specific:' + category + ':' + n];
      if (!record || record.engineId !== 'engine3' || record.parentId !== 'SPECIFIC_PREDICTIONS_DETAILED' || record.status !== 'published') return null;
      var payload = record.data && record.data.payload;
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
      var bucket = bucketRecord && bucketRecord.engineId === 'engine3' && bucketRecord.parentId === 'OREGU_BUCKET' && bucketRecord.status === 'published' && bucketRecord.data && bucketRecord.data.payload && bucketRecord.data.payload.bucket;
      var symbol = symbolRecord && symbolRecord.engineId === 'engine3' && symbolRecord.parentId === 'OREGURAM_SYMBOLS' && symbolRecord.status === 'published' && symbolRecord.data && symbolRecord.data.payload && symbolRecord.data.payload.symbol;
      var bucketInfo = bucketLabelRecord && bucketLabelRecord.engineId === 'engine3' && bucketLabelRecord.parentId === 'OREGU_BUCKET_LABEL' && bucketLabelRecord.status === 'published' && bucketLabelRecord.data && bucketLabelRecord.data.payload;
      var archetype = archetypeRecord && archetypeRecord.engineId === 'engine3' && archetypeRecord.parentId === 'OREGU_ARCHETYPE' && archetypeRecord.status === 'published' && archetypeRecord.data && archetypeRecord.data.payload;
      var advice = adviceRecord && adviceRecord.engineId === 'engine3' && adviceRecord.parentId === 'OREGU_ADVICE' && adviceRecord.status === 'published' && adviceRecord.data && adviceRecord.data.payload && adviceRecord.data.payload.advice;
      if (!bucket || !symbol || !bucketInfo || !archetype || !advice) return null;
      return { bucket: bucket, symbol: symbol, bucketInfo: bucketInfo, archetype: archetype, advice: advice };
    }

    return {
      getMatrixArcana: getMatrixArcana,
      getSpecificPrediction: getSpecificPrediction,
      getDeity: getDeity,
      getOreguramQuestion: getOreguramQuestion,
      getOreguramCategory: getOreguramCategory,
      getOreguramEasy: getOreguramEasy,
      getOreguramDeep: getOreguramDeep,
      getOreguramArchDeep: getOreguramArchDeep,
      getOreguramSpecificPrediction: getOreguramSpecificPrediction,
      getOreguramResultData: getOreguramResultData
    };
  }

  var adapter = {
    create: create,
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
    }
  };

  if (typeof window !== 'undefined' && window.RABBITASTRO_ADMIN_MODE !== true && typeof window.fetch === 'function') {
    window.fetch('/api/public-predictions', { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
      .then(function (response) { if (!response.ok) throw new Error('PUBLIC_PREDICTIONS_UNAVAILABLE'); return response.json(); })
      .then(function (data) {
        if (!data || !data.ok || !data.runtime) throw new Error('INVALID_PUBLIC_PREDICTIONS');
        window.RABBITASTRO_PREDICTION_RUNTIME = data.runtime;
        window.dispatchEvent(new CustomEvent('rabbitastro:predictions-ready', { detail: { count: (data.runtime.Predictions || []).length } }));
      })
      .catch(function (error) {
        // Legacy JS data remains the fallback; a missing/unpublished central collection is non-fatal.
        if (window.console && console.info) console.info('Rabbitastro central predictions unavailable; using legacy fallback.', error.message);
      });
  }

  return adapter;
});
