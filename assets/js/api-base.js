(function (root) {
  "use strict";
  var nativePlatform = false;
  try {
    nativePlatform = root.location.protocol === "capacitor:" ||
      root.location.protocol === "ionic:" ||
      root.location.hostname === "localhost" ||
      !!(root.Capacitor && typeof root.Capacitor.isNativePlatform === "function" && root.Capacitor.isNativePlatform());
  } catch (_) {}
  var configuredOrigin = String(root.RABBITASTRO_API_ORIGIN || "").trim();
  var apiOrigin = nativePlatform
    ? (configuredOrigin || "https://rabbitastro.vercel.app").replace(/\/$/, "")
    : "";
  root.RABBITASTRO_API_BASE_URL = apiOrigin;
  root.rabbitastroApiUrl = function (path) {
    var value = String(path || "");
    if (/^https:\/\//i.test(value)) return value;
    var normalized = value.charAt(0) === "/" ? value : "/" + value;
    return apiOrigin ? apiOrigin + normalized : normalized;
  };
})(typeof window !== "undefined" ? window : this);
