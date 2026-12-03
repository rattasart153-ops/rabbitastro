(function (root) {
  "use strict";
  // Website/PWA uses same-origin APIs. No Android/Capacitor API routing remains.
  root.RABBITASTRO_API_BASE_URL = "";
  root.rabbitastroApiUrl = function (path) {
    var value = String(path || "");
    if (/^https:\/\//i.test(value)) return value;
    return value.charAt(0) === "/" ? value : "/" + value;
  };
})(typeof window !== "undefined" ? window : this);
