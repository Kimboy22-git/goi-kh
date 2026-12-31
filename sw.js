/* Lưu app vào máy để chạy khi không có mạng. Đổi VERSION mỗi lần cập nhật app. */
var VERSION = "goi-ftth-35";
var FILES = ["./", "index.html", "app.js", "xlsx.full.min.js", "fflate.min.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var u = new URL(e.request.url), same = u.origin === self.location.origin;
  if (/\/data\//.test(u.pathname)) return; // số liệu trên link: luôn lấy mới, không lưu vào bộ nhớ app
  e.respondWith(fetch(same ? new Request(e.request, { cache: "no-cache" }) : e.request).then(function (r) {
    var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
