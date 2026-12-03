// ---------- Main local-only user data: Local Storage + Cache Storage + Cookie ---------- 
(function () {
  'use strict';

  var STORAGE_KEY = 'rabbitastro_main_form_v2';
  var CACHE_NAME = 'rabbitastro-main-local-v1';
  var CACHE_URL = '/__rabbitastro_local__/main-form-v2';
  var COOKIE_NAME = 'rabbitastro_main_storage';
  var FIELD_SELECTOR = '#sharedForm input, #sharedForm select, #sharedForm textarea, #oreguramQuestion';

  // This store belongs to Main only; Admin's central prediction library is separate.
  if (window.location.pathname.indexOf('/admin/') === 0 || window.location.pathname === '/admin') return;

  function getFields() {
    return Array.prototype.slice.call(document.querySelectorAll(FIELD_SELECTOR));
  }

  function readFormState() {
    var state = { version: 2, savedAt: new Date().toISOString(), fields: {} };
    getFields().forEach(function (field) {
      if (!field.id) return;
      if (field.type === 'checkbox' || field.type === 'radio') {
        state.fields[field.id] = { type: field.type, checked: field.checked };
      } else {
        state.fields[field.id] = { type: field.tagName.toLowerCase(), value: field.value };
      }
    });
    return state;
  }

  function setLocalCookie() {
    // Cookie stores only a local-storage schema marker, never names or birth details.
    document.cookie = COOKIE_NAME + '=v2; Path=/; Max-Age=31536000; SameSite=Lax' +
      (window.location.protocol === 'https:' ? '; Secure' : '');
  }

  function saveCache(state) {
    if (!('caches' in window) || typeof Response === 'undefined') return Promise.resolve();
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.put(CACHE_URL, new Response(JSON.stringify(state), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      }));
    }).catch(function (error) {
      console.warn('ไม่สามารถบันทึกสำเนาข้อมูลลง Cache Storage ได้', error);
    });
  }

  function saveFormState() {
    try {
      var state = readFormState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLocalCookie();
      saveCache(state);
    } catch (error) {
      console.warn('ไม่สามารถบันทึกข้อมูลลง Local Storage ได้', error);
    }
  }

  function applyFormState(state) {
    if (!state || typeof state !== 'object') return false;
    var fields = state.fields && typeof state.fields === 'object' ? state.fields : state;
    getFields().forEach(function (field) {
      if (!field.id || !Object.prototype.hasOwnProperty.call(fields, field.id)) return;
      var saved = fields[field.id];
      if (!saved) return;
      if (field.type === 'checkbox' || field.type === 'radio') {
        if (saved.type === field.type) field.checked = !!saved.checked;
      } else if (typeof saved.value === 'string') {
        if (field.tagName !== 'SELECT' || Array.prototype.some.call(field.options, function (option) {
          return option.value === saved.value;
        })) field.value = saved.value;
      }
    });
    return true;
  }

  function restoreFromCache() {
    if (!('caches' in window)) return Promise.resolve(false);
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(CACHE_URL);
    }).then(function (response) {
      if (!response) return false;
      return response.json().then(applyFormState);
    }).catch(function () { return false; });
  }

  function restoreFormState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        applyFormState(JSON.parse(raw));
        setLocalCookie();
        return;
      }
    } catch (error) {
      console.warn('ไม่สามารถกู้คืนข้อมูลจาก Local Storage ได้', error);
    }
    restoreFromCache().then(function (restored) {
      if (restored) saveFormState();
    });
  }

  function initLocalStorage() {
    restoreFormState();
    document.addEventListener('input', function (event) {
      if (event.target && event.target.matches(FIELD_SELECTOR)) saveFormState();
    });
    document.addEventListener('change', function (event) {
      if (event.target && event.target.matches(FIELD_SELECTOR)) saveFormState();
    });
    saveFormState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLocalStorage);
  } else {
    initLocalStorage();
  }
})();
