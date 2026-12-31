/* App điện thoại: danh sách khách cần gọi / nhắc (FTTH). Dữ liệu chỉ lưu trên máy này (localStorage). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "goi-ftth:v1", st = load(), tab = "lh", curDlg = null, dvSel = null;
  var KQ = { hen: "Hứa trả", tra: "Đã trả rồi", kn: "Không nghe máy", khac: "Khác" };

  /* danh sách cả tháng lớn (GĐKV xem cả khu vực) được nén khi lưu để vừa bộ nhớ của trình duyệt */
  var ZC = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function zpack(v) {
    var z = ZC && ZC.get(v); if (z) return z;
    var u = fflate.deflateSync(fflate.strToU8(JSON.stringify(v))), b = "", CH = 0x8000;
    for (var i = 0; i < u.length; i += CH) b += String.fromCharCode.apply(null, u.subarray(i, i + CH));
    z = btoa(b); if (ZC) ZC.set(v, z); return z;
  }
  function zunpack(z) { var b = atob(z), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return JSON.parse(fflate.strFromU8(fflate.inflateSync(u))); }
  function load() {
    var o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (!o || !o.lists) o = { lists: {}, active: null };
    Object.keys(o.lists).forEach(function (id) { var l = o.lists[id]; try { if (l.cz) { l.c = zunpack(l.cz); delete l.cz; } if (l.cnsz) { l.cns = zunpack(l.cnsz); delete l.cnsz; } } catch (e) { delete o.lists[id]; } });
    return o;
  }
  function save() {
    try {
      var lists = {};
      Object.keys(st.lists).forEach(function (id) {
        var l = st.lists[id];
        if (l.kind === "m" || l.kind === "mdv") { var x = Object.assign({}, l); if (x.c) { x.cz = zpack(l.c); delete x.c; } if (x.cns) { x.cnsz = zpack(l.cns); delete x.cns; } lists[id] = x; }
        else lists[id] = l;
      });
      localStorage.setItem(KEY, JSON.stringify(Object.assign({}, st, { lists: lists })));
    } catch (e) { toast("Bộ nhớ đầy, hãy gửi kết quả rồi xoá danh sách cũ"); }
  }
  var SV = {"list": "<path d=\"M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01\"/>", "chart": "<path d=\"M3 3v18h18\"/><path d=\"M8 16v-5M13 16V7M18 16v-8\"/>", "send": "<path d=\"M22 2 11 13\"/><path d=\"M22 2 15 22l-4-9-9-4z\"/>", "menu": "<path d=\"M4 6h16M4 12h16M4 18h16\"/>", "copy": "<rect x=\"9\" y=\"9\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1\"/>", "cal": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/>", "okc": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m8 12 3 3 5-6\"/>", "phoneoff": "<path d=\"M10.7 13.3a16 16 0 0 0 3.4 2.6l1.3-1.3a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 4.2 2 2 0 0 1 5.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.9 9.7\"/><path d=\"M22 2 2 22\"/>", "msg": "<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/><path d=\"M8 10h.01M12 10h.01M16 10h.01\"/>", "search": "<circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m21 21-4.3-4.3\"/>", "folder": "<path d=\"M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>", "file": "<path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"/><path d=\"M14 2v6h6\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01\"/>", "user": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>", "alert": "<path d=\"M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z\"/><path d=\"M12 9v4M12 17h.01\"/>", "check": "<path d=\"M20 6 9 17l-5-5\"/>", "back": "<path d=\"m15 18-6-6 6-6\"/>", "down": "<path d=\"m6 9 6 6 6-6\"/>", "phone": "<path d=\"M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 4.2 2 2 0 0 1 5.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.9 9.7a16 16 0 0 0 5.4 5.4l1.3-1.3a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z\"/>", "cur": "<circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"currentColor\"/>", "logout": "<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><path d=\"m16 17 5-5-5-5M21 12H9\"/>", "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4M12 8h.01\"/>", "lock": "<rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>", "right": "<path d=\"m9 18 6-6-6-6\"/>"};
  var APPV = "goi-ftth-35";
  function ic(n, c) { return '<svg class="i' + (c ? " " + c : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + SV[n] + "</svg>"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n) { return Math.round(n || 0).toLocaleString("vi-VN"); }
  function dm(iso) { var p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : iso; }
  function toast(m, undo) {
    var t = $("toast"), b = $("toastB"); $("toastT").textContent = m; b.hidden = !undo; b.onclick = function () { b.hidden = true; t.classList.remove("on"); if (undo) undo(); };
    t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, undo ? 4500 : 1800);
  }
  function L() { return st.active && st.lists[st.active]; }

  /* ---------- mở file do điều hành gửi ---------- */
  var ROLE = { tvv: "TVV", tdv: "GĐKV hoặc NVKDĐB" };
  function roleName(u) { return (u.vt === "tdv" && u.rl) || ROLE[u.vt] || ""; }
  /* mở một file danh sách (xlsx có sheet _data): từ máy hoặc tải từ link nguồn dữ liệu */
  function openBuf(name, b) {
    var d;
    try {
      var wb = XLSX.read(new Uint8Array(b), { type: "array" });
      var ws = wb.Sheets["_data"]; if (!ws) throw new Error(wb.Sheets["KetQua"] ? "Đây là file kết quả, hãy gửi lại cho điều hành." : "File này không phải danh sách gọi.");
      var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true }), js = rows.map(function (r) { return r[0] || ""; }).join("");
      d = JSON.parse(js); if (d.app !== "goi-ftth") throw new Error("Sai loại file.");
    } catch (e) { return Promise.reject(e); }
    if (d.v >= 4) return openV4(d); // file cả tháng hoặc file cập nhật đã trả
    if (d.v >= 3 && d.users) return openLocked(d); // file đã khoá theo mã PIN
    if (d.lists) { // v2: chưa khoá, mỗi CNKD một danh sách
      var me = st.me && d.lists.filter(function (x) { return x.cn.toLowerCase() === st.me.toLowerCase(); })[0];
      var pickIt = me ? Promise.resolve(me) : pick(d, d.lists.map(function (x) { return { ma: x.cn, ten: "", vt: "tvv", n: (x.items || []).length, x: x }; })).then(function (e) { if (e) st.me = e.ma; return e && e.x; });
      return pickIt.then(function (x) { if (!x) return null; put(d, x); return x.cn + "|" + d.ngay; });
    }
    put(d, d); return Promise.resolve(d.cn + "|" + d.ngay);
  }
  function opened(n, last, msg) { if (n) { st.active = last; prune(); save(); tab = "lh"; dvSel = null; mPrev = null; br = null; render(); window.scrollTo(0, 0); toast(msg || "Đã mở " + n + " danh sách"); } else render(); }
  $("file").onchange = function () {
    var fs = Array.prototype.slice.call($("file").files); $("file").value = "";
    var ok = 0, last = null;
    (function next() {
      if (!fs.length) return opened(ok, last);
      var f = fs.shift();
      f.arrayBuffer().then(function (b) {
        openBuf(f.name, b).then(function (id) { if (id) { ok++; last = id; } next(); }, function (e) { alert(f.name + ": " + (e.message || e)); next(); });
      }, function () { alert("Không đọc được file " + f.name + ". Hãy lưu file vào máy rồi mở lại."); next(); });
    })();
  };
  /* ---------- vào bằng link: điều hành đưa dữ liệu lên một nơi cố định (index.json + file từng khu vực) ----------
     Link nguồn đặt bằng ?nguon=<địa chỉ thư mục> trên link app (lưu lại trên máy), hoặc SRC_DEFAULT. */
  var SRC_DEFAULT = "data/", linkOk = false; // thư mục data/ cạnh app: index.json + file từng khu vực
  (function () { var m = /[?&]nguon=([^&#]+)/.exec(location.search); if (m) { st.src = decodeURIComponent(m[1]).replace(/\/?$/, "/"); save(); try { history.replaceState(null, "", location.pathname); } catch (e) {} } })();
  function srcBase() { return st.src || SRC_DEFAULT || ""; }
  function getJson(u) { return fetch(u + (u.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }
  function getBuf(u) { return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }); }
  function linkOpen(kvItem, idx, quiet) {
    var base = srcBase();
    return getBuf(base + kvItem.f).then(function (b) { return openBuf(kvItem.f, b); }).then(function (id) {
      if (id) { st.srcKv = kvItem.kv; st.srcNgay = idx.ngay; }
      opened(id ? 1 : 0, id, quiet ? "Đã cập nhật số liệu ngày " + dm(idx.ngay) : "Đã mở danh sách " + (idx.thang || ""));
      return id;
    });
  }
  /* màn chọn khu vực */
  function linkStart() {
    var base = srcBase(); if (!base) return;
    $("main").innerHTML = '<div class="empty">Đang tải danh sách khu vực…</div>';
    getJson(base + "index.json").then(function (idx) {
      if (!idx || idx.app !== "goi-ftth-index" || !idx.kvs) throw new Error("Link dữ liệu không đúng.");
      $("nav").style.display = "none"; $("title").textContent = "Chọn khu vực"; $("sub").textContent = "Số liệu ngày " + dm(idx.ngay) + (idx.thang ? " · tháng " + idx.thang : "");
      $("main").innerHTML = '<div class="start"><h2>Bạn thuộc khu vực nào?</h2><div class="meta">Chọn khu vực, sau đó chọn tên của bạn. Lần sau app tự mở và tự cập nhật số liệu mới.</div>' +
        '<input id="kvQ" placeholder="Gõ tên khu vực…" style="width:100%;font-size:17px;padding:12px;margin:12px 0;border:1px solid #c9b48a;border-radius:10px;box-sizing:border-box"><div class="days" id="kvL" style="margin-top:0"></div><button class="ghost" id="kvNo">Quay lại</button></div>';
      var nz = function (x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase(); };
      var draw = function () { var q = nz($("kvQ").value); $("kvL").innerHTML = idx.kvs.filter(function (k) { return !q || nz(k.kv).indexOf(q) >= 0; }).map(function (k, i) { return '<button data-kvi="' + idx.kvs.indexOf(k) + '"><span>' + esc(k.kv) + '</span><span class="meta">' + (k.n ? fmt(k.n) + " người" : "") + "</span></button>"; }).join("") || '<div class="meta">Không thấy khu vực này.</div>'; };
      $("kvQ").oninput = draw; draw();
      $("kvL").onclick = function (e) { var b = e.target.closest("[data-kvi]"); if (!b) return; var k = idx.kvs[+b.getAttribute("data-kvi")]; $("kvL").innerHTML = '<div class="meta">Đang tải ' + esc(k.kv) + "…</div>"; linkOpen(k, idx).catch(function (er) { alert("Không tải được dữ liệu: " + (er.message || er)); render(); }); };
      $("kvNo").onclick = function () { render(); };
    }).catch(function (e) { $("main").innerHTML = '<div class="warnb">Không tải được dữ liệu từ link (' + esc(e.message || e) + "). Kiểm tra mạng, hoặc mở bằng file.</div>" + loginHtml(); });
  }
  /* tự cập nhật khi điều hành đưa số liệu mới lên link */
  function linkRefresh(force) {
    var base = srcBase(); if (!base || !st.srcKv || !st.me) return Promise.resolve(false);
    return getJson(base + "index.json").then(function (idx) {
      if (!idx || !idx.kvs) return false;
      if (!force && st.srcNgay && idx.ngay <= st.srcNgay) return false;
      var k = idx.kvs.filter(function (x) { return x.kv === st.srcKv; })[0]; if (!k) return false;
      return linkOpen(k, idx, true).then(function () { return true; });
    }).catch(function () { if (force) toast("Không tải được số liệu mới"); return false; });
  }
  function put(d, x) {
    var id = x.cn + "|" + d.ngay, old = st.lists[id];
    st.lists[id] = { cn: x.cn, ten: x.ten || "", kv: d.kv, ngay: d.ngay, items: x.items || [], res: old ? old.res : {}, opened: Date.now() };
    return id;
  }
  function putDv(d, u, o) {
    var id = "dv:" + u.ma + "|" + d.ngay;
    st.lists[id] = { kind: "dv", ma: u.ma, ten: u.ten || "", rl: roleName(u), cn: o.dv, kv: o.kv || d.kv, ngay: d.ngay, cns: o.cns || [], items: [], res: {}, opened: Date.now() };
    return id;
  }
  /* ---------- mở khoá bằng mã PIN ---------- */
  function normPin(p) { return String(p == null ? "" : p).toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function ub(x) { var b = atob(x), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function unseal(d, u, pin) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("Trình duyệt không hỗ trợ mở khoá. Hãy mở app bằng Safari/Chrome bản mới."));
    var S = crypto.subtle, E = new TextEncoder();
    return S.importKey("raw", E.encode(normPin(pin)), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return S.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: E.encode("goi-ftth|" + String(u.ma).toLowerCase()), iterations: d.lock.it }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    }).then(function (key) { return S.decrypt({ name: "AES-GCM", iv: ub(u.iv) }, key, ub(u.ct)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(fflate.inflateSync(new Uint8Array(pt)))); });
  }
  function openLocked(d, onOpen) {
    var mine = st.me && d.users.filter(function (u) { return u.ma.toLowerCase() === st.me.toLowerCase(); })[0];
    var who = mine ? Promise.resolve(mine) : pick(d, d.users);
    return who.then(function (u) {
      if (!u) return null;
      /* file mở không cần PIN (tạm thời, theo yêu cầu 2026-12-24): khoá bằng mã chung, app tự mở */
      if (d.lock && d.lock.open) return unseal(d, u, d.lock.open).then(function (o) {
        st.me = u.ma; st.role = u.vt; st.myName = u.ten || ""; st.rl = u.rl || "";
        if (onOpen) return onOpen(d, u, o);
        return u.vt === "tdv" ? putDv(d, u, o) : put(d, { cn: o.cn, items: o.items, ten: u.ten });
      });
      var first = u === mine && st.pin ? unseal(d, u, st.pin).then(function (o) { return { o: o, pin: st.pin }; }, function () { return null; }) : Promise.resolve(null);
      return first.then(function (r) { return r || askPin(d, u, u === mine && st.pin ? "Mã PIN đã đổi, hãy nhập mã mới." : ""); }).then(function (r) {
        if (!r) return null;
        st.me = u.ma; st.pin = normPin(r.pin); st.role = u.vt; st.myName = u.ten || ""; st.rl = u.rl || "";
        if (onOpen) return onOpen(d, u, r.o);
        return u.vt === "tdv" ? putDv(d, u, r.o) : put(d, { cn: r.o.cn, items: r.o.items, ten: u.ten });
      });
    });
  }
  function askPin(d, u, msg) {
    return new Promise(function (res) {
      var dl = $("dPin"), tries = 0;
      $("pT").textContent = "Mã PIN của " + (u.ten || u.ma);
      $("pS").textContent = roleName(u) + " · " + u.ma + " · " + (d.kv || "").replace(/^Kho DVTM\s*/i, "").replace(/\s*-\s*Hồ Chí Minh$/i, "") + " · ngày " + dm(d.ngay);
      $("pE").textContent = msg || ""; $("iPin").value = "";
      $("pOk").onclick = function () {
        var pin = $("iPin").value; if (normPin(pin).length < 6) { $("pE").textContent = "Mã PIN có 8 ký tự, ví dụ AB12-CD34."; return; }
        $("pOk").disabled = true; $("pE").textContent = "Đang mở khoá…";
        unseal(d, u, pin).then(function (o) { $("pOk").disabled = false; dl.close(); res({ o: o, pin: pin }); },
          function () { $("pOk").disabled = false; tries++; $("pE").textContent = "Sai mã PIN" + (tries >= 3 ? ". Nếu quên mã, hãy hỏi quản trị (Admin) để được cấp lại." : ", hãy nhập lại."); });
      };
      $("pNo").onclick = function () { dl.close(); res(null); };
      dl.showModal(); setTimeout(function () { $("iPin").focus(); }, 50);
    });
  }
  /* chọn tên trong file có nhiều người */
  function dvName(x) { return /^(nhóm|khu vực|kv|đơn vị|tổ)\s/i.test(String(x || "")) ? x : "Đơn vị " + x; }
  function pick(d, ents) {
    return new Promise(function (res) {
      $("nav").style.display = "none";
      $("title").textContent = "Chọn tên của bạn"; $("sub").textContent = (d.kv || "").replace(/^Kho DVTM\s*/i, "") + " · ngày " + dm(d.ngay); $("pg").style.width = "0";
      $("main").innerHTML = '<div class="start"><h2>Bạn là ai?</h2><div>Chọn tên của bạn trong file. ' + (d.users && !(d.lock && d.lock.open) ? "Sau đó nhập mã PIN do quản trị cấp; mỗi người chỉ mở được phần của mình. " : "") + "Lần sau app tự mở đúng danh sách.</div>" +
        '<input id="pickQ" placeholder="Gõ vài chữ trong tên hoặc mã…" style="width:100%;font-size:17px;padding:12px;margin:12px 0;border:1px solid #c9b48a;border-radius:10px;box-sizing:border-box">' +
        '<div class="days" id="pickL" style="margin-top:0"></div><button class="ghost" id="pickNo">Huỷ</button></div>';
      var nz = function (x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); };
      var draw = function () {
        var q = nz($("pickQ").value.trim());
        var xs = ents.filter(function (x) { return !q || nz(x.ma + " " + x.ten).indexOf(q) >= 0; });
        $("pickL").innerHTML = xs.map(function (x, i) { return '<button data-pk="' + ents.indexOf(x) + '"><span>' + esc(x.ten || x.ma) + (x.ten ? '<br><small style="color:var(--muted)">' + esc(x.ma) + "</small>" : "") + "</span><span>" + (x.vt === "tdv" ? roleName(x) + " · " + x.n + " CNKD" : x.n + " khách") + "</span></button>"; }).join("") || '<div class="empty">Không thấy tên này trong file.</div>';
      };
      $("pickQ").oninput = draw; draw();
      $("pickL").onclick = function (e) { var b = e.target.closest("[data-pk]"); if (b) res(ents[+b.getAttribute("data-pk")]); };
      $("pickNo").onclick = function () { res(null); };
    });
  }
  /* hết tháng 7 ngày: xoá số điện thoại khách khỏi máy, giữ kết quả đã ghi */
  function purgePhones() {
    var T = todayN(), ch = false;
    Object.keys(st.lists).forEach(function (id) {
      var l = st.lists[id]; if (!l.meta || l.noSdt || T <= l.meta.last + 7) return;
      (l.c || []).forEach(function (c) { if (c.length > 13) c.length = 13; });
      (l.cns || []).forEach(function (x) { (x.c || []).forEach(function (c) { if (c.length > 13) c.length = 13; }); });
      l.noSdt = 1; if (ZC) { ZC.delete(l.c || {}); ZC.delete(l.cns || {}); } ch = true;
    });
    if (ch) save();
  }
  function prune() { // giữ 10 danh sách gần nhất
    var ids = Object.keys(st.lists).sort(function (a, b) { return st.lists[b].ngay.localeCompare(st.lists[a].ngay) || st.lists[b].opened - st.lists[a].opened; });
    ids.slice(10).forEach(function (id) { delete st.lists[id]; });
    var ms = Object.keys(st.lists).filter(function (id) { return st.lists[id].kind === "m" || st.lists[id].kind === "mdv"; }).sort(function (a, b) { return (st.lists[b].ym || 0) - (st.lists[a].ym || 0) || st.lists[b].opened - st.lists[a].opened; });
    ms.slice(3).forEach(function (id) { if (id !== st.active) delete st.lists[id]; });
  }

  /* ================= file cả tháng (v4): app tự lập danh sách từng ngày ================= */
  var DAYMS = 86400000, VIEW = [], mPrev = null, dvTab = "hn", qText = "", br = null;
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function todayN() { var n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAYMS); }
  function ds(d) { if (d == null || d < 0) return ""; var x = new Date(d * DAYMS); return p2(x.getUTCDate()) + "/" + p2(x.getUTCMonth() + 1); }
  function isoN(d) { return new Date(d * DAYMS).toISOString().slice(0, 10); }
  function dnIso(s) { var p = String(s || "").split("-"); return p.length === 3 ? Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAYMS) : -1; }
  var WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  function wd(d) { return WD[(d + 4) % 7]; }
  /* thuê bao trùng (c[14] = số dòng trùng) không gộp: mỗi dòng là một khách, khoá = thuê bao + mã HĐ */
  function kOf(c) { return c[14] ? String(c[0]).trim().toLowerCase() + "|" + String(c[1] || "").replace(/[,\s]/g, "") : c[0] || ("hd:" + c[1]); }
  function isOff(M, d) { return (M.noSun && (d + 4) % 7 === 0) || (M.hol || []).indexOf(d) >= 0; }
  function nextWork(M, d) { d++; for (var z = 0; z < 7 && isOff(M, d); z++) d++; return d; }
  function lastBefore(a, d) { var r = null; (a || []).forEach(function (x) { if (x.d < d && (!r || x.d >= r.d)) r = x; }); return r; }
  function resOn(a, d) { var r = null; (a || []).forEach(function (x) { if (x.d === d) r = x; }); return r; }
  function selfPaid(a) { return (a || []).some(function (x) { return x.kq === "tra"; }); }
  function paidOf(l, c, k) { return c[10] === 1 || !!(l.paid && l.paid[k]); }
  function riskOf(M, s, C, quen, t) {
    var R = M.risk;
    if (t <= C) {
      var dd = C - t, b = 0; while (b < R.dtb.length - 1 && dd > R.dtb[b]) b++;
      var qua = quen >= 0 && t > quen + 1, tb = (s === "TT" || s === "DH") && qua ? R.pre[s + "_QUA"] : R.pre[s];
      return tb[b];
    }
    var k = t - C; return R.post[s][k <= 3 ? 0 : k <= 5 ? 1 : 2];
  }
  /* lịch sử từng tháng trước: ngày trả thật và so với ngày chặn của tháng đó */
  function histTxt(M, code) {
    if (!code) return ""; var hl = M.hl || [];
    return String(code).split(";").map(function (x, j) {
      var lab = String(hl[j] || "").replace(/\/\d{4}$/, ""); if (!x) return lab + " không có";
      var p = x.split(","), st = +p[0], off = p.length > 1 ? +p[1] : null, pd = p.length > 2 ? ds(+p[2]) : "";
      if (st === 2) return lab + " chưa trả";
      var rel = st === 1 ? "trễ " + off + " ngày" : off == null ? "đúng hạn" : off === 0 ? "đúng ngày chặn" : "trước chặn " + (-off) + " ngày";
      return lab + (pd ? " trả " + pd + " (" + rel + ")" : ": " + rel);
    }).join(" · ");
  }
  var STOP = /cắt hủy|lỗi dịch vụ|từ chối/i;
  /* lượt sát ngày chặn; file tạo bằng bản cũ (trước 21/12) không có lượt này cho nhóm DH: lấy ngày làm việc trước ngày chặn */
  function bT(M, c) { if (c[8] >= 0) return c[8]; var C = c[3]; if (!(C > M.first)) return -1; var t = C - 1; for (var z = 0; z < 7 && isOff(M, t); z++) t--; return t >= M.first ? t : -1; }
  /* danh sách 1 ngày: cùng quy tắc với công cụ máy tính */
  function dayList(l, rows, day, useRes, catchup) {
    var M = l.meta, out = { list: [], wait: 0 }, win0 = catchup ? Math.max(day - 3, l.start || day) : day;
    rows.forEach(function (c, idx) {
      var k = kOf(c); if (paidOf(l, c, k)) return;
      var A = useRes ? (l.res || {})[k] : null, R = lastBefore(A, day);
      if (R && (R.kq === "tra" || (R.kq === "khac" && STOP.test(R.lydo || "")))) return;
      var s = M.seg[c[4]], C = c[3], quen = c[5], hd = R ? R.d : -1, pk = null;
      /* lượt trước chặn bị lỡ (lập file muộn, chưa mở app, chưa kịp gọi) vẫn ở lại danh sách tới hôm trước ngày chặn, không bỏ sót khách còn nợ */
      function add(t, z) { if (t >= 0 && t <= day && (t >= win0 || (catchup && (z === 2 || z === 3) && day < C && t >= M.first)) && t > hd && (!pk || z < pk.z || (z === pk.z && t > pk.t))) pk = { t: t, z: z }; }
      if (C < M.T4) add(M.T4, 0);
      add(c[9], 1);
      /* đã qua ngày chặn mà chưa liên hệ lần nào trong tháng: vẫn đưa vào danh sách, không để sót khách còn nợ */
      if (catchup && day >= C && !R && !(pk && pk.z === 0)) pk = { t: day, z: 1, miss: 1 };
      if (day < C) { /* lượt trước chặn chỉ còn giá trị khi chưa tới ngày chặn */
        add(bT(M, c), 2); /* mọi khách còn nợ đều có lượt sát ngày chặn (kể cả nhóm DH) */
        add(c[6], 3); add(c[7], 4);
      }
      var how = "goi", ly = "", pri = 0, rr = null;
      if (pk) {
        if (pk.z === 0) { var b0 = bT(M, c); ly = "Liên hệ lại cuối tháng: đã qua ngày chặn mà chưa trả" + (b0 >= 0 ? " (đã có lịch trước chặn " + ds(b0) + ")" : ""); }
        else if (pk.z === 1) ly = pk.miss ? "Đã qua ngày chặn, chưa liên hệ lần nào" : "Đã qua ngày chặn 2 ngày";
        else if (pk.z === 2) ly = (C - day <= 1 ? "Mai là ngày chặn" : "Còn " + (C - day) + " ngày đến ngày chặn") + (s === "DH" ? (quen >= 0 && quen < day ? ", đã qua ngày hay trả" : ", nhắc trả trước chặn") : "");
        else if (pk.z === 3) ly = s === "MOI" ? "Khách mới: hướng dẫn cách trả" : s === "NO" ? "Tháng trước chưa trả: liên hệ sớm" : s === "TT" ? "Có tháng trả chậm: nhắc trước ngày chặn" : "Hay trả chậm: liên hệ sớm";
        else { how = "nhac"; ly = s === "TT" ? "Sắp tới ngày hay trả" : "Đã qua ngày hay trả 2 ngày"; }
        if (pk.t < day) ly += " (lịch " + ds(pk.t) + ")";
      }
      if (R && R.kq === "hen" && R.hen) {
        var hn = dnIso(R.hen);
        if (hn >= day) {
          if (pk && !(pk.z === 2 && hn > C)) { out.wait++; pk = null; }
          else if (pk) { ly = "Hẹn " + ds(hn) + " là sau ngày chặn: nhắc trả trước chặn"; how = "goi"; pri = 1; }
        } else if (day > hn && day - hn <= 3 && hd <= hn) { pk = { t: day }; ly = "Lỡ hẹn trả ngày " + ds(hn); how = "goi"; pri = 1; rr = 92; }
      } else if (R && R.kq === "kn") {
        var nw = nextWork(M, R.d);
        if (!pk && day >= nw && day <= nw + 2 && day < C) { pk = { t: day }; ly = "Gọi lại: " + ds(R.d) + " không nghe máy"; how = "goi"; pri = 1; }
        else if (pk) ly += " · lần trước không nghe máy";
      }
      if (!pk) return;
      out.list.push({ i: idx, c: c, k: k, how: how, ly: ly, pri: pri, rr: rr != null ? rr : riskOf(M, s, C, quen, Math.max(day, pk.t)) });
    });
    /* một danh sách duy nhất: hẹn/lỡ hẹn/gọi lại trước, rồi theo khả năng trả chậm, rồi theo số tiền */
    out.list.sort(function (a, b) { return b.pri - a.pri || b.rr - a.rr || b.c[2] - a.c[2]; });
    out.est = Math.round(out.list.reduce(function (t, it) { return t + it.rr; }, 0) / 100);
    return out;
  }
  /* ---------- 2026-12-22 user: tạm bỏ chia khách theo ngày; TVV thấy tình hình thu cước của mình và được cảnh báo khi đang chậm ----------
     DAYMODE = true để bật lại danh sách theo ngày (code cũ vẫn giữ nguyên). */
  var DAYMODE = false;
  /* KẾ HOẠCH NGÀY (user 2026-12-22): FTTH N1 KPI 99,4% theo thuê bao. Mốc phải đạt đến hết mỗi khung là % của KPI:
     ngày 1-15: 55%, 16-20: 80%, 21-25: 95%, 26-cuối tháng: 100%. Tính mọi ngày, kể cả Chủ nhật và lễ; phần thiếu dồn sang ngày sau.
     KH ngày trước = (ĐK×KPI×mốc − (LK − TN)) ÷ số ngày còn lại tính từ ngày lũy kế; KH hôm nay = (ĐK×KPI×mốc − LK) ÷ số ngày còn lại từ hôm nay.
     Còn thiếu đạt mốc = ĐK×KPI×mốc − LK. Số thuê bao làm tròn LÊN, tiền làm tròn đến đồng. */
  var KPI_KH = 0.994, KHUNG = [[15, 0.55], [20, 0.80], [25, 0.95], [31, 1]];
  function khung(M, t) { var d = t - M.first + 1, end = M.last - M.first + 1; for (var i = 0; i < KHUNG.length; i++) if (d <= KHUNG[i][0] || i === KHUNG.length - 1) { var e = Math.min(KHUNG[i][0], end); if (i === KHUNG.length - 1) e = end; return { moc: KHUNG[i][1], endD: e, end: M.first + e - 1, rem: e - d + 1 }; } }
  /* công thức chung (dùng cả cho thuê bao và tiền); up = làm tròn lên (thuê bao) */
  function khNgay(DK, KPI, moc, LK, TN, rem, up) { var v = (DK * KPI * moc - (LK - TN)) / rem; return up ? Math.ceil(v - 1e-9) : Math.round(v); }
  function khHomNay(DK, KPI, moc, LK, rem, up) { var v = (DK * KPI * moc - LK) / rem; v = up ? Math.ceil(v - 1e-9) : Math.round(v); return Math.max(0, v); }
  function conThieu(DK, KPI, moc, LK, up) { var v = DK * KPI * moc - LK; v = up ? Math.ceil(v - 1e-9) : Math.round(v); return Math.max(0, v); }
  function ymFirst(lab) { var m = /T(\d{1,2})\/(\d{4})/.exec(String(lab || "")); return m ? Math.round(Date.UTC(+m[2], +m[1] - 1, 1) / DAYMS) : -1; }
  /* ngày lũy kế trước đó (để biết TN có đúng là thu trong 1 ngày không) */
  function updDays(l) { var h = {}; (l.updH || []).forEach(function (x) { h[x] = 1; }); if (l.ngay) h[l.ngay] = 1; Object.keys(l.paid || {}).forEach(function (k) { h[l.paid[k]] = 1; }); return Object.keys(h).sort(); }
  /* số liệu thu cước của một danh sách khách ở ngày T (theo số liệu chính thức: file tháng + file cập nhật đã trả) */
  function perf(l, rows, T, useRes) {
    var hdS = {}, M = l.meta, P = { n: 0, lk: 0, tn: 0, self: 0, m: 0, mOwe: 0, soon: 0, soonM: 0, blk: 0, blkM: 0, lo: 0, chua: 0, lmN: 0, lmP: 0 };
    var Dd = dnIso(l.upd || l.ngay); if (!(Dd >= M.first)) Dd = M.first - 1; P.Dd = Dd;
    var ud = updDays(l), up = l.upd || l.ngay, pi = ud.indexOf(up), prev = pi > 0 ? dnIso(ud[pi - 1]) : -1;
    P.tnOk = !!l.upd && prev === Dd - 1; /* TN chỉ đúng khi có số liệu của ngày liền trước */
    var hl = M.hl || [], lj = hl.length - 1, lf = ymFirst(hl[lj]), cut = lf >= 0 ? lf + (Dd - M.first) : -1;
    rows.forEach(function (c) {
      var k = kOf(c), off = paidOf(l, c, k), o = stOf(l, c, T, useRes); P.n++; P.m += c[2]; if (c[1]) hdS[String(c[1]).replace(/[,\s]/g, "")] = 1;
      if (off) { P.lk++; if (l.upd && l.paid && l.paid[k] === l.upd) P.tn++; }
      else {
        if (o.paid) P.self++;
        P.mOwe += c[2];
        if (!o.paid) { if (c[3] >= T && c[3] - T <= 3) { P.soon++; P.soonM += c[2]; } if (c[3] < T) { P.blk++; P.blkM += c[2]; } if (o.st === "lo") P.lo++; if (o.st === "chua") P.chua++; }
      }
      if (cut >= 0 && c[12]) { var x = String(c[12]).split(";")[lj]; if (x) { var q = x.split(","); if (q.length > 2) { P.lmN++; if (+q[0] !== 2 && +q[2] <= cut) P.lmP++; } } }
    });
    P.nHd = Object.keys(hdS).length;
    P.pct = P.n ? P.lk / P.n * 100 : 0; P.lm = P.lmN >= 10 ? P.lmP / P.lmN * 100 : null; P.lmLab = String(hl[lj] || "").replace(/\/\d{4}$/, "");
    /* kế hoạch ngày trước (ngày lũy kế) */
    if (Dd >= M.first && Dd <= M.last) {
      var kd = khung(M, Dd); P.kd = kd;
      if (P.tnOk) { P.khd = khNgay(P.n, KPI_KH, kd.moc, P.lk, P.tn, kd.rem, true); P.kqd = P.khd <= 0 ? "Đạt mốc" : P.tn >= P.khd ? "Đạt" : "Chưa đạt"; P.thd = P.khd > 0 ? P.tn / P.khd * 100 : null; }
    }
    /* kế hoạch hôm nay: chỉ khi hôm nay sau ngày lũy kế và cùng tháng */
    var Tt = T > Dd && T <= M.last ? T : (Dd >= M.first && Dd <= M.last ? Dd : Math.min(Math.max(T, M.first), M.last));
    var kt = khung(M, Tt); P.kt = kt; P.Tt = Tt;
    P.mocN = Math.ceil(P.n * KPI_KH * kt.moc - 1e-9);
    P.thieu = conThieu(P.n, KPI_KH, kt.moc, P.lk, true);
    if (T > Dd && T <= M.last) P.kht = khHomNay(P.n, KPI_KH, kt.moc, P.lk, kt.rem, true);
    else if (Dd >= M.first && Dd < M.last) { var kn = khung(M, Dd + 1); P.khm = khHomNay(P.n, KPI_KH, kn.moc, P.lk, kn.rem, true); P.khmD = Dd + 1; } /* số liệu đã là hôm nay: kế hoạch ngày kế tiếp */
    /* tiến độ theo thang KPI tháng = 100% (KPI 99,4% số thuê bao đầu kỳ) */
    P.kpiN = Math.ceil(P.n * KPI_KH - 1e-9); P.kpi = P.kpiN ? P.lk / P.kpiN * 100 : 0; P.mocP = kt.moc * 100;
    /* mức cảnh báo: đỏ = ngày trước chưa đạt KH (hoặc hôm nay phải thu nhiều hơn số khách còn nợ); xanh = ngày trước đạt / đã đủ mốc; vàng = còn thiếu mốc mà chưa chấm được ngày trước */
    P.lv = P.thieu <= 0 ? "ok" : P.kqd === "Chưa đạt" ? "bad" : P.kqd ? "ok" : "wn";
    if (P.thieu > P.n - P.lk) P.lv = "bad";
    return P;
  }
  function dOf(d) { return String(new Date(d * 864e5).getUTCDate()); }
  function pc(x) { return (Math.round(x * 10) / 10).toLocaleString("vi-VN") + "%"; }
  /* thẻ tóm tắt đầu màn hình: vòng % đã thu + đầu kỳ / đã thu / còn nợ */
  function heroHtml(P, self) {
    var owe = P.n - P.lk - (self ? P.self : 0), pct = P.kpi, col = P.lv === "ok" ? "var(--ok)" : P.lv === "wn" ? "var(--warn)" : "var(--red)";
    return '<div class="hs"><div class="ring" style="--p:' + Math.min(100, pct).toFixed(1) + ";--c:" + col + '"><div><b>' + pc(pct) + '</b><small>KPI tháng</small></div></div><div class="hst">' +
      '<div data-hb="all"><span>Đầu kỳ</span><b>' + fmt(P.n) + '</b><small>thuê bao</small></div><div data-hb="paid"><span>Đã thu</span><b class="g">' + fmt(P.n - owe) + '</b><small>thuê bao</small></div><div data-hb="owe"><span>Còn nợ</span><b class="r">' + fmt(owe) + "</b><small>" + money(P.mOwe) + "</small></div></div></div>";
  }
  function stTitle(P) { return P.thieu <= 0 ? "Đã đạt mốc" : P.lv === "bad" ? "Đang kém, cần đi thu ngay" : P.lv === "wn" ? "Chưa đạt mốc, cần đẩy nhanh" : "Đạt kế hoạch ngày, chưa đủ mốc"; }
  /* thanh tiến độ theo thang KPI tháng = 100%, vạch = mốc của khung ngày (55/80/95/100%) */
  function kpiBar(P) {
    return '<div class="bar2"><i style="width:' + Math.min(100, P.kpi) + '%"></i><em style="left:' + Math.min(100, P.mocP) + '%"></em></div><div class="bl2"><span>Đạt <b>' + pc(P.kpi) + "</b> KPI tháng (" + fmt(P.lk) + "/" + fmt(P.kpiN) + ")</span><span>Mốc đến " + ds(P.kt.end) + ": <b>" + Math.round(P.mocP) + "%</b></span></div>";
  }
  /* thẻ gọn ở đầu danh sách Hôm nay */
  function todayHtml(P, T) {
    var kt = P.kt, big = P.kht != null ? P.kht : Math.max(0, P.thieu);
    var h = '<div class="tdy ' + P.lv + '"><div class="tdt">' + ic(P.lv === "ok" ? "okc" : "alert") + "<span>" + stTitle(P) + "</span></div>";
    h += '<div class="tdn"><b>' + fmt(big) + "</b><span>" + (P.kht != null ? "thuê bao cần thu hôm nay" : P.thieu > 0 ? "thuê bao còn thiếu để đạt mốc" : "đã đủ mốc " + Math.round(kt.moc * 100) + "% KPI") + "</span></div>";
    if (P.thieu > 0) h += '<div class="tdl">Thiếu <b>' + fmt(P.thieu) + "</b> thuê bao để đạt mốc " + Math.round(kt.moc * 100) + "% KPI (" + fmt(P.mocN) + ") đến hết " + ds(kt.end) + (kt.rem > 0 ? " · còn " + kt.rem + " ngày" : "") + "</div>";
    h += kpiBar(P);
    if (P.kqd) h += '<div class="tdl">Ngày ' + ds(P.Dd) + ": " + (P.kqd === "Đạt mốc" ? "đã đủ mốc" : "thu " + fmt(P.tn) + "/" + fmt(P.khd) + " (" + pc(P.thd) + ")") + ' <em class="st ' + (P.kqd === "Chưa đạt" ? "bad" : "ok") + '">' + P.kqd + "</em></div>";
    return h + "</div>";
  }
  /* khung cảnh báo: full = ở Tổng quan, gọn = đầu danh sách */
  function perfHtml(P, T, full, who) {
    var W = who || "Bạn", kt = P.kt, mocTxt = "mốc " + Math.round(kt.moc * 100) + "% KPI đến hết ngày " + ds(kt.end);
    var t = stTitle(P);
    var msg = [];
    if (P.kht != null) msg.push("Hôm nay " + (who ? "cần" : "bạn cần") + " thu <b>" + fmt(P.kht) + " thuê bao</b> (kế hoạch ngày " + ds(T) + ").");
    if (P.thieu > 0) msg.push("Còn thiếu <b>" + fmt(P.thieu) + " thuê bao</b> để đạt " + mocTxt + " (" + fmt(P.mocN) + " thuê bao)" + (kt.rem > 0 ? ", còn " + kt.rem + " ngày." : "."));
    else msg.push(W + " đã đủ " + mocTxt + ".");
    if (P.kqd) msg.push("Ngày " + ds(P.Dd) + ": " + (P.kqd === "Đạt mốc" ? "đã đủ mốc từ trước" : "kế hoạch " + fmt(P.khd) + ", thu " + fmt(P.tn) + " (" + pc(P.thd) + ")") + " → <b>" + P.kqd + "</b>.");
    var h = '<div class="pf ' + P.lv + '"><div class="pft">' + ic(P.lv === "ok" ? "okc" : "alert") + "<b>" + t + "</b></div><div class=\"pfm\">" + msg.join("<br>") + "</div>";
    var al = [];
    if (P.blk) al.push("<b>" + fmt(P.blk) + "</b> khách đã qua ngày chặn vẫn còn nợ (" + money(P.blkM) + "): xử lý trước");
    if (P.lo) al.push("<b>" + fmt(P.lo) + "</b> khách lỡ hẹn trả");
    if (P.soon) al.push("<b>" + fmt(P.soon) + "</b> khách bị chặn trong 3 ngày tới (" + money(P.soonM) + ")");
    if (al.length) h += '<ul class="pfl">' + al.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
    if (full) {
      h += '<div class="pfb"><div><span>Mốc đến ' + ds(kt.end) + "</span><b>" + Math.round(kt.moc * 100) + "%</b><small>" + fmt(P.mocN) + ' thuê bao</small></div><div><span>Còn thiếu</span><b>' + fmt(Math.max(0, P.thieu)) + '</b><small>thuê bao</small></div><div><span>' + (P.kht == null && P.khm != null ? "KH ngày " + ds(P.khmD) : "KH hôm nay") + '</span><b>' + (P.kht != null ? fmt(P.kht) : P.khm != null ? fmt(P.khm) : "-") + "</b><small>thuê bao</small></div></div>";
      h += kpiBar(P) + '<div class="bl2"><span>Đã thu ' + pc(P.pct) + " số thuê bao đầu kỳ. KPI tháng = 99,4% đầu kỳ = " + fmt(P.kpiN) + " thuê bao.</span></div>";
      h += '<div class="pfm" style="margin-top:6px;color:var(--muted)">Số liệu lũy kế đến ngày ' + ds(P.Dd) + "." + (P.tnOk ? " Thu trong ngày " + ds(P.Dd) + ": " + fmt(P.tn) + " thuê bao." : " Chưa chấm được kế hoạch ngày trước vì cần file cập nhật đã trả của 2 ngày liền nhau.") + (P.self ? " Ngoài ra có " + fmt(P.self) + ' khách TVV ghi "Đã trả rồi", chờ số liệu xác nhận.' : "") + "</div>";
      if (P.lm != null) h += '<div class="pfm" style="margin-top:6px">Cùng kỳ ' + esc(P.lmLab) + ": " + pc(P.lm) + " thuê bao đã trả. " + (P.pct >= P.lm ? "Tháng này đang tốt hơn." : "Tháng này đang <b>chậm hơn " + pc(P.lm - P.pct) + "</b>.") + "</div>";
    }
    return h + "</div>";
  }
  /* danh sách chung: mọi khách còn nợ, xếp theo độ gấp */
  function allList(l, rows, T) {
    var M = l.meta, out = [], wait = 0;
    rows.forEach(function (c, idx) {
      var o = stOf(l, c, T, true); if (o.paid || o.st === "kt") return;
      var C = c[3], s = M.seg[c[4]], g, ly, A = (l.res || {})[o.k], today = resOn(A, T);
      var dd = C - T;
      var dl = dd > 1 ? "Còn " + dd + " ngày đến ngày chặn" : dd === 1 ? "Mai là ngày chặn" : dd === 0 ? "Hôm nay là ngày chặn" : "Đã qua ngày chặn " + (-dd) + " ngày";
      /* 2026-12-22 user: khách đã qua ngày chặn mà còn nợ phải được ưu tiên trước nhất */
      if (dd < 0 && !(o.st === "hen" && !today)) { g = 0; ly = dl + ", còn nợ" + (o.st === "lo" ? " · lỡ hẹn " + ds(o.hen) : ""); }
      else if (o.st === "lo") { g = 1; ly = "Lỡ hẹn trả ngày " + ds(o.hen) + " · " + dl; }
      else if (o.st === "hen" && !today) { if (o.hen > C && dd >= 0) { g = 2; ly = "Hẹn " + ds(o.hen) + " là sau ngày chặn: nhắc trả trước chặn"; } else { g = 5; ly = "Đã hẹn trả ngày " + ds(o.hen) + " · " + dl; wait++; } }
      else if (dd >= 0 && dd <= 3) { g = 2; ly = dl + ", còn nợ"; }
      else { g = 3; ly = dl; }
      if (o.st === "kn" && g !== 1) ly += " · lần trước không nghe máy";
      if (o.st === "chua" && g !== 5) ly += " · chưa liên hệ";
      var rr = riskOf(M, s, C, c[5], Math.max(T, M.first));
      out.push({ i: idx, c: c, k: o.k, how: "goi", ly: ly, pri: 0, rr: rr, g: g });
    });
    out.sort(function (a, b) { return a.g - b.g || (a.g === 0 ? a.c[3] - b.c[3] : 0) || (a.g === 3 ? a.c[3] - b.c[3] : 0) || b.rr - a.rr || b.c[2] - a.c[2]; });
    return { list: out, wait: wait };
  }
  function money(v) { return v >= 1e9 ? (v / 1e9).toFixed(2).replace(".", ",") + " tỷ đ" : v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",") + " tr đ" : fmt(v) + " đ"; }
  function adapt(l, it) {
    var M = l.meta, c = it.c;
    return { k: it.k, tb: c[0] || c[1], hd: c[0] ? c[1] : "", how: it.how, ly: it.ly, rr: it.rr, chan: ds(c[3]) + (M.seg[c[4]] === "MOI" ? " (dự kiến)" : ""), chanN: c[3], quen: ds(c[5]), cuoc: c[2], nhom: M.segName[M.seg[c[4]]] || "", ls: histTxt(M, c[12]), tt: c[11], sdt: c[13] || "", dup: c[14] || 0 };
  }
  function nextTouch(l, c, T) {
    var M = l.meta, s = M.seg[c[4]], C = c[3], ts = [c[6], c[7]];
    ts.push(bT(M, c));
    ts = ts.filter(function (t) { return t < C; }).concat([c[9]]);
    if (C < M.T4) ts.push(M.T4);
    ts = ts.filter(function (t) { return t >= T; }).sort(function (a, b) { return a - b; });
    return ts.length ? ts[0] : -1;
  }
  /* màn Tổng quan: số liệu, nhóm khách, lịch các ngày tới, tìm thuê bao */
  function overviewHtml(l, rows, T, useRes) {
    var M = l.meta, tot = rows.length, pd = 0, owe = 0, seg = {}, nb = 0, nbM = 0, ns = 0, nsM = 0, tc = {};
    M.seg.forEach(function (s) { seg[s] = { n: 0, u: 0 }; });
    rows.forEach(function (c) {
      var k = kOf(c), p = paidOf(l, c, k) || (useRes && selfPaid((l.res || {})[k])), g = seg[M.seg[c[4]]];
      var z = tc[c[3]] || (tc[c[3]] = { n: 0, u: 0, m: 0, moi: 0 }); z.n++; if (!p) { z.u++; z.m += c[2]; } if (M.seg[c[4]] === "MOI") z.moi++;
      g.n++; if (p) pd++; else { g.u++; owe += c[2]; if (c[3] < T) { nb++; nbM += c[2]; } else if (c[3] - T <= 3) { ns++; nsM += c[2]; } }
    });
    var h = '<div class="qwrap">' + ic("search") + '<input id="qIn" class="qin" placeholder="Tìm số thuê bao, mã HĐ hoặc số điện thoại" value="' + esc(qText) + '"><div id="qOut"></div></div>';
    h += '<div class="ov"><button class="kp kb" data-br="blk"><b>' + fmt(nb) + '</b><span>Đã qua chặn</span><small>' + money(nbM) + '</small></button><button class="kp ks" data-br="soon"><b>' + fmt(ns) + '</b><span>Sắp chặn</span><small>' + money(nsM) + '</small></button><button class="kp ko" data-br="owe"><b>' + fmt(tot - pd) + '</b><span>Còn nợ</span><small>' + money(owe) + "</small></button></div>";
    h += '<div class="days"><h3>Nhóm khách</h3><div class="meta" style="margin:-2px 0 6px">Bấm vào một nhóm để xem danh sách thuê bao.</div><div class="grp">' + M.seg.filter(function (s) { return seg[s].n; }).map(function (s) {
      return '<button data-seg="' + esc(s) + '"><span><b class="gn">' + esc(M.segName[s]) + '</b><small>' + fmt(seg[s].n) + " thuê bao · đã trả " + (seg[s].n ? Math.round((seg[s].n - seg[s].u) / seg[s].n * 100) : 0) + '%</small></span><span class="gu"><b>' + fmt(seg[s].u) + "</b><small>còn nợ</small></span>" + ic("right", "chv") + "</button>"; }).join("") + "</div></div>";
    var tks = Object.keys(tc).map(Number).sort(function (a, b) { return a - b; });
    if (tks.length) h += '<div class="days"><h3>Tập chặn</h3><div class="meta" style="margin:-2px 0 6px">Khách chia theo ngày chặn. Bấm để xem các thuê bao còn nợ của tập đó.</div><div class="grp">' + tks.map(function (d) { var z = tc[d], past = d < T;
      return '<button data-tc="' + d + '"><span><b class="gn">Chặn ngày ' + dOf(d) + (past ? ' <em class="st bad">đã qua</em>' : d - T <= 3 ? ' <em class="st wn">còn ' + (d - T) + " ngày</em>" : "") + "</b><small>" + fmt(z.n) + " thuê bao · đã trả " + Math.round((z.n - z.u) / z.n * 100) + "%" + (z.moi ? " · " + fmt(z.moi) + " khách mới (dự kiến)" : "") + '</small></span><span class="gu"><b>' + fmt(z.u) + "</b><small>" + money(z.m) + "</small></span>" + ic("right", "chv") + "</button>"; }).join("") + "</div></div>";
    h += followHtml(l, rows, T, useRes);
    if (useRes) h += myResHtml(l, rows, T);
    var start = Math.max(T + 1, M.first), cal = [];
    if (!DAYMODE) start = M.last + 1;
    for (var d = start; d <= M.last; d++) {
      if (isOff(M, d)) continue;
      var D = dayList(l, rows, d, useRes, false);
      cal.push('<button data-pv="' + d + '"' + (D.list.length ? "" : " disabled") + '><span>' + wd(d) + " " + ds(d) + "</span><span>" + (D.list.length ? "khoảng <b>" + D.est + "</b> khách" : "không có lịch") + "</span></button>");
    }
    if (DAYMODE) h += '<div class="days"><h3>Các ngày tới</h3><div class="meta" style="margin:-2px 0 4px">Số khách ước tính cần liên hệ vào ngày đó. Một khách có thể được liên hệ 2 đến 3 lần trong tháng (liên hệ sớm, sát ngày chặn, chốt cuối tháng), nên cộng các ngày sẽ lớn hơn số khách còn nợ. Bấm vào ngày để xem.</div>' + (cal.join("") || '<div class="meta">Đã hết tháng ' + esc(l.thang || "") + ".</div>") + "</div>";
    h += '<div class="meta" style="margin-top:10px">Số liệu đã trả đến ngày ' + esc(dm(l.ngay)) + (l.upd ? ", cập nhật đã trả ngày " + esc(dm(l.upd)) : "") + (useRes ? ". Khách bạn ghi \"Đã trả rồi\" cũng tính là đã trả." : ".") + "</div>";
    return h;
  }
  function searchHtml(l, rows, T, useRes) {
    var q = qText.trim().toLowerCase().replace(/\s+/g, ""); if (q.length < 3) return '<div class="meta">Gõ ít nhất 3 ký tự.</div>';
    var M = l.meta, hit = rows.filter(function (c) { return (String(c[0]) + " " + String(c[1]).replace(/[,\s]/g, "") + " " + String(c[13] || "")).toLowerCase().indexOf(q) >= 0; });
    if (!hit.length) return '<div class="meta">Không thấy thuê bao này trong danh sách của bạn.</div>';
    return hit.slice(0, 30).map(function (c) {
      var k = kOf(c), A = useRes ? (l.res || {})[k] : null, p = paidOf(l, c, k) || selfPaid(A), nt = p ? -1 : nextTouch(l, c, T), last = A && A.length ? A[A.length - 1] : null;
      return '<div class="card' + (p ? " done" : "") + '"><div class="top"><span class="num">' + esc(M.segName[M.seg[c[4]]] || "") + '</span><span class="rr">' + (p ? "Đã trả" : "Còn nợ") + "</span></div>" +
        '<div class="tb">' + esc(c[0] || c[1]) + "</div>" + '<div class="meta">Mã HĐ <b>' + esc(c[1]) + "</b> · Cước <b>" + fmt(c[2]) + " đ</b> · Chặn <b>" + ds(c[3]) + "</b>" + (c[5] >= 0 ? " · Hay trả <b>" + ds(c[5]) + "</b>" : "") + "</div>" +
        (!p && c[13] ? phoneHtml({ sdt: c[13] }, !useRes) : "") +
        (!p ? '<div class="meta">Lần liên hệ tới theo lịch: <b>' + (nt >= 0 ? wd(nt) + " " + ds(nt) : "không còn") + "</b></div>" : "") +
        (c[12] ? '<div class="ls">' + esc(histTxt(M, c[12])) + "</div>" : "") +
        (last ? '<div class="ls">Đã ghi ' + esc(ds(last.d)) + ": " + esc(KQ[last.kq]) + (last.hen ? " " + dm(last.hen) : "") + (last.lydo ? ", " + esc(last.lydo) : "") + "</div>" : "") +
        '<div class="copy"><button class="chip" data-cp="' + esc(c[0] || c[1]) + '">' + ic("copy") + " Chép thuê bao</button></div></div>";
    }).join("") + (hit.length > 30 ? '<div class="meta">… còn ' + (hit.length - 30) + " thuê bao, gõ thêm số.</div>" : "");
  }
  function bindOverview(l, rows, T, useRes) {
    var qi = $("qIn"); if (qi) { var go = function () { qText = qi.value; $("qOut").innerHTML = searchHtml(l, rows, T, useRes); }; qi.oninput = go; if (qText) go(); }
    document.querySelectorAll("[data-pv]").forEach(function (b) { b.onclick = function () { mPrev = +b.getAttribute("data-pv"); render(); window.scrollTo(0, 0); }; });
    document.querySelectorAll("[data-br]").forEach(function (b) { b.onclick = function () { openBr({ f: b.getAttribute("data-br") }); }; });
    document.querySelectorAll("[data-seg]").forEach(function (b) { b.onclick = function () { openBr({ f: "all", seg: b.getAttribute("data-seg") }); }; });
    document.querySelectorAll("[data-tc]").forEach(function (b) { b.onclick = function () { openBr({ f: "owe", ch: b.getAttribute("data-tc") }); }; });
  }
  /* ---------- danh sách thuê bao: lọc theo nhóm, trạng thái, sắp xếp, tìm ---------- */
  var BF = { all: "Tất cả", owe: "Còn nợ", blk: "Đã qua ngày chặn", paid: "Đã trả", soon: "Sắp đến ngày chặn", hen: "Đã hẹn trả", lo: "Lỡ hẹn", kn: "Không nghe máy", chua: "Chưa liên hệ", kt: "Cần kiểm tra" };
  var BF_RES = { hen: 1, lo: 1, kn: 1, chua: 1, kt: 1 };
  var BS = { uu: "Ưu tiên", tien: "Tiền nhiều nhất", chan: "Ngày chặn sớm nhất", tb: "Số thuê bao" };
  function openBr(o) { br = Object.assign({ f: "all", seg: "", ch: "", sort: "uu", q: "", n: 50, op: null }, o); mPrev = null; render(); window.scrollTo(0, 0); }
  /* trạng thái một khách ở ngày T */
  function stOf(l, c, T, useRes) {
    var k = kOf(c), A = useRes ? (l.res || {})[k] : null, last = A && A.length ? A[A.length - 1] : null;
    var p = paidOf(l, c, k) || selfPaid(A), o = { k: k, paid: p, last: last, C: c[3], T0: T, tag: "", cls: "" };
    if (p) { o.tag = (selfPaid(A) && !paidOf(l, c, k)) ? "Báo đã trả" : "Đã trả"; o.cls = "ok"; return o; }
    if (last && last.kq === "hen" && last.hen) { var hn = dnIso(last.hen); o.hen = hn; if (hn >= T) { o.tag = "Hẹn " + ds(hn); o.cls = "bl"; o.st = "hen"; } else { o.tag = "Lỡ hẹn " + ds(hn); o.cls = "bad"; o.st = "lo"; } }
    else if (last && last.kq === "kn") { o.tag = "Không nghe " + ds(last.d); o.cls = "wn"; o.st = "kn"; }
    else if (last && last.kq === "khac") { o.tag = last.lydo || "Khác"; o.cls = STOP.test(last.lydo || "") ? "bad" : "wn"; o.st = STOP.test(last.lydo || "") ? "kt" : "khac"; }
    else if (useRes && !last) { o.tag = "Chưa liên hệ"; o.cls = ""; o.st = "chua"; }
    else { o.tag = "Còn nợ"; o.cls = ""; }
    o.soon = c[3] - T >= 0 && c[3] - T <= 3;
    return o;
  }
  function brMatch(f, o) {
    if (f === "all") return true; if (f === "paid") return o.paid; if (o.paid) return false;
    if (f === "owe") return true; if (f === "soon") return o.soon; if (f === "blk") return o.C < o.T0; return o.st === f;
  }
  /* nhãn CNKD khi GĐKV, NVKDĐB xem cả đơn vị */
  function brRows(l, rows, T, useRes, cnOf) {
    var M = l.meta, q = br.q.trim().toLowerCase().replace(/\s+/g, ""), out = [], cnt = {}, sc = { "": 0 }, chc = { "": 0 }, chm = {};
    Object.keys(BF).forEach(function (f) { cnt[f] = 0; });
    rows.forEach(function (c) {
      if (q && (String(c[0]) + " " + String(c[1]).replace(/[,\s]/g, "") + " " + String(c[13] || "") + " " + (cnOf ? cnOf.get(c) || "" : "")).toLowerCase().indexOf(q) < 0) return;
      var o = stOf(l, c, T, useRes), sg = M.seg[c[4]];
      var mF = brMatch(br.f, o), mS = !br.seg || sg === br.seg, mC = !br.ch || c[3] === +br.ch;
      if (mF && mC) { sc[""]++; sc[sg] = (sc[sg] || 0) + 1; } /* số khách mỗi nhóm theo các bộ lọc còn lại */
      if (mF && mS) { chc[""]++; chc[c[3]] = (chc[c[3]] || 0) + 1; if (sg === "MOI") chm[c[3]] = (chm[c[3]] || 0) + 1; }
      if (!mS || !mC) return;
      Object.keys(BF).forEach(function (f) { if (brMatch(f, o)) cnt[f]++; });
      if (brMatch(br.f, o)) { o.c = c; out.push(o); }
    });
    var srt = {
      uu: function (a, b) { return (a.paid - b.paid) || (b.c[3] < T) - (a.c[3] < T) || (b.st === "lo") - (a.st === "lo") || risk(b) - risk(a) || b.c[2] - a.c[2]; },
      tien: function (a, b) { return (a.paid - b.paid) || b.c[2] - a.c[2]; },
      chan: function (a, b) { return a.c[3] - b.c[3] || b.c[2] - a.c[2]; },
      tb: function (a, b) { var x = String(a.c[0] || a.c[1]), y = String(b.c[0] || b.c[1]); return x < y ? -1 : x > y ? 1 : 0; }
    };
    function risk(o) { if (o.r == null) o.r = o.paid ? -1 : riskOf(M, M.seg[o.c[4]], o.c[3], o.c[5], Math.max(T, M.first)); return o.r; }
    out.sort(srt[br.sort] || srt.uu);
    return { list: out, cnt: cnt, sc: sc, chc: chc, chm: chm };
  }
  function brHtml(l, rows, T, useRes, cnOf) {
    var M = l.meta, R = brRows(l, rows, T, useRes, cnOf), list = R.list, owe = 0;
    list.forEach(function (o) { if (!o.paid) owe += o.c[2]; });
    var segs = M.seg.filter(function (s, j) { return rows.some(function (c) { return c[4] === j; }); });
    var h = '<button class="ghost" id="brBack" style="margin-top:6px">' + ic("back") + " Tổng quan</button>";
    var on = (br.f !== "all" ? 1 : 0) + (br.seg ? 1 : 0) + (br.ch ? 1 : 0);
    h += '<div class="brh"><b>' + esc(br.seg ? M.segName[br.seg] : "Tất cả nhóm") + (br.f !== "all" ? " · " + esc(BF[br.f]) : "") + (br.ch ? " · chặn ngày " + dOf(+br.ch) : "") + '</b><span>' + fmt(list.length) + " thuê bao" + (owe ? " · còn nợ " + money(owe) : "") + "</span></div>";
    h += '<div class="qwrap">' + ic("search") + '<input id="brQ" class="qin" placeholder="Tìm số thuê bao, mã HĐ' + (cnOf ? ", tên CNKD" : "") + '" value="' + esc(br.q) + '"></div>';
    h += '<div class="flt"><div class="flh"><span>Tình trạng</span></div><div class="fch fst">' + Object.keys(BF).filter(function (f) { return (useRes || !BF_RES[f]) && (f === "all" || f === br.f || R.cnt[f]); }).map(function (f) {
      return '<button data-bf="' + f + '" class="' + (br.f === f ? "on" : "") + '">' + esc(BF[f]) + " <small>" + fmt(R.cnt[f]) + "</small></button>"; }).join("") + "</div>";
    h += '<div class="flh"><span>Nhóm khách</span></div><div class="fch fsg">' + ['<button data-bg="" class="' + (!br.seg ? "on" : "") + '">Tất cả nhóm <small>' + fmt(R.sc[""]) + "</small></button>"].concat(segs.map(function (s) { return '<button data-bg="' + esc(s) + '" class="' + (br.seg === s ? "on" : "") + '">' + esc(M.segName[s]) + " <small>" + fmt(R.sc[s] || 0) + "</small></button>"; })).join("") + "</div>";
    var chs = Object.keys(R.chc).filter(function (x) { return x !== "" && (R.chc[x] || String(br.ch) === x); }).map(Number).sort(function (a, b) { return a - b; });
    if (br.ch && chs.indexOf(+br.ch) < 0) chs.push(+br.ch);
    var nMoi = chs.reduce(function (a, d) { return a + (R.chm[d] || 0); }, 0);
    h += '<div class="flh"><span>Tập chặn</span></div><div class="fch fch2">' + ['<button data-bc="" class="' + (!br.ch ? "on" : "") + '">Tất cả <small>' + fmt(R.chc[""]) + "</small></button>"].concat(chs.map(function (d) { return '<button data-bc="' + d + '" class="' + (String(br.ch) === String(d) ? "on" : "") + '">Ngày ' + dOf(d) + " <small>" + fmt(R.chc[d] || 0) + "</small></button>"; })).join("") + "</div>";
    if (nMoi) h += '<div class="flm">Có ' + fmt(nMoi) + " khách mới chưa có ngày chặn thật (không có ở tháng trước), app tạm xếp vào ngày 25, ghi \"dự kiến\".</div>";
    h += '<div class="flf"><div class="srt"><span>Sắp xếp</span><select id="brS">' + Object.keys(BS).map(function (k) { return '<option value="' + k + '"' + (br.sort === k ? " selected" : "") + ">" + BS[k] + "</option>"; }).join("") + "</select></div>" + (on ? '<button class="flx" id="brClr">Bỏ lọc</button>' : "") + "</div></div>";
    VIEW = [];
    if (!list.length) h += '<div class="empty">Không có thuê bao nào phù hợp.</div>';
    else h += '<div class="rl">' + list.slice(0, br.n).map(function (o) {
      var c = o.c, op = br.op === o.k, cn = cnOf ? cnOf.get(c) : "";
      var row = '<button class="rw' + (op ? " op" : "") + '" data-rk="' + esc(o.k) + '"><span class="l"><b>' + esc(c[0] || c[1]) + "</b><small>" + esc(M.segName[M.seg[c[4]]] || "") + " · chặn " + ds(c[3]) + (M.seg[c[4]] === "MOI" ? " (dự kiến)" : "") + (c[14] ? ' · <span class="dupt">trùng TB, HĐ ' + esc(c[1]) + "</span>" : "") + (cn ? " · " + esc(cn) : "") + '</small></span><span class="r"><b>' + money(c[2]) + '</b><em class="st ' + o.cls + '">' + esc(o.tag) + "</em></span></button>";
      if (!op) return row;
      return row + brDetail(l, o, T, useRes);
    }).join("") + "</div>";
    if (list.length > br.n) h += '<button class="ghost" id="brMore">Xem thêm ' + Math.min(50, list.length - br.n) + " thuê bao (còn " + fmt(list.length - br.n) + ")</button>";
    return h;
  }
  function brDetail(l, o, T, useRes) {
    var M = l.meta, c = o.c, A = useRes ? (l.res || {})[o.k] || [] : [], nt = o.paid ? -1 : nextTouch(l, c, T), s = M.seg[c[4]];
    var it = { k: o.k, tb: c[0] || c[1], hd: c[0] ? c[1] : "", how: "goi", ly: "", rr: o.paid ? null : riskOf(M, s, c[3], c[5], Math.max(T, M.first)), chan: ds(c[3]), chanN: c[3], quen: ds(c[5]), cuoc: c[2], nhom: M.segName[s] || "", sdt: c[13] || "" };
    var i = VIEW.length; VIEW.push(it);
    var h = '<div class="card bd" data-i="' + i + '">';
    h += '<div class="meta">Mã HĐ <button class="lk" data-cp="' + esc(c[1]) + '">' + esc(c[1]) + "</button> · Cước <b>" + fmt(c[2]) + " đ</b> · Chặn <b>" + ds(c[3]) + "</b>" + (c[5] >= 0 ? " · Hay trả <b>" + ds(c[5]) + "</b>" : "") + "</div>";
    if (!o.paid && it.rr != null) h += '<div class="meta">Khả năng trả chậm: <b>' + it.rr + "%</b>" + (nt >= 0 ? " · Lần liên hệ tới theo lịch: <b>" + wd(nt) + " " + ds(nt) + "</b>" : "") + "</div>";
    if (c[11] && !/bình thường/i.test(c[11])) h += '<div class="ttb">' + ic("alert") + " " + esc(c[11]) + "</div>";
    if (c[12]) h += '<div class="hist">' + esc(histTxt(M, c[12])) + "</div>";
    if (A.length) h += '<div class="tl"><div class="tlh">Đã liên hệ trong tháng</div>' + A.slice().reverse().map(function (r) { return "<div>" + esc(wd(r.d) + " " + ds(r.d)) + ": <b>" + esc(KQ[r.kq]) + "</b>" + (r.hen ? " " + esc(dm(r.hen)) : "") + (r.lydo ? ", " + esc(r.lydo) : "") + (r.note ? " · " + esc(r.note) : "") + "</div>"; }).join("") + "</div>";
    if (!o.paid) h += phoneHtml(it, !useRes);
    h += '<div class="copy"><button class="chip" data-cp="' + esc(it.tb) + '">' + ic("copy") + " Chép thuê bao</button></div>";
    if (useRes && !o.paid) h += '<div class="acts"><button class="b-hen" data-k="hen">' + ic("cal") + 'Hẹn trả</button><button class="b-tra" data-k="tra">' + ic("okc") + 'Đã trả</button><button class="b-kn" data-k="kn">' + ic("phoneoff") + 'Không nghe</button><button class="b-khac" data-k="khac">' + ic("msg") + "Khác</button></div>";
    return h + "</div>";
  }
  function bindBr(l, rows, T, useRes, cnOf) {
    $("brBack").onclick = function () { br = null; render(); window.scrollTo(0, 0); };
    var qi = $("brQ"), tm = null;
    qi.oninput = function () { clearTimeout(tm); tm = setTimeout(function () { br.q = qi.value; br.n = 50; br.op = null; var y = window.scrollY; render(); window.scrollTo(0, y); var q2 = $("brQ"); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); }, 250); };
    $("brS").onchange = function () { br.sort = $("brS").value; br.op = null; render(); };
    document.querySelectorAll("[data-bf]").forEach(function (b) { b.onclick = function () { br.f = b.getAttribute("data-bf"); br.n = 50; br.op = null; render(); }; });
    document.querySelectorAll("[data-bg]").forEach(function (b) { b.onclick = function () { br.seg = b.getAttribute("data-bg"); br.n = 50; br.op = null; render(); }; });
    document.querySelectorAll("[data-bc]").forEach(function (b) { b.onclick = function () { br.ch = b.getAttribute("data-bc"); br.n = 50; br.op = null; render(); }; });
    if ($("brClr")) $("brClr").onclick = function () { br.ch = ""; br.f = "all"; br.seg = ""; br.q = ""; br.n = 50; br.op = null; render(); };
    document.querySelectorAll("[data-rk]").forEach(function (b) { b.onclick = function () { var k = b.getAttribute("data-rk"); br.op = br.op === k ? null : k; var y = window.scrollY; render(); window.scrollTo(0, y); }; });
    if ($("brMore")) $("brMore").onclick = function () { br.n += 50; var y = window.scrollY; render(); window.scrollTo(0, y); };
  }
  /* các nhóm cần theo dõi: lỡ hẹn, đã hẹn, không nghe máy, chưa liên hệ, sắp chặn */
  function followHtml(l, rows, T, useRes) {
    var n = { blk: 0, lo: 0, hen: 0, kn: 0, chua: 0, soon: 0, kt: 0 };
    rows.forEach(function (c) { var o = stOf(l, c, T, useRes); if (o.paid) return; if (n[o.st] != null) n[o.st]++; if (o.soon) n.soon++; if (c[3] < T) n.blk++; });
    var it = [["blk", "Đã qua ngày chặn, còn nợ: xử lý trước", "bad"], ["lo", "Lỡ hẹn trả, chưa trả", "bad"], ["soon", "Sắp đến ngày chặn (3 ngày tới), còn nợ", "wn"], ["hen", "Đã hẹn trả, đang chờ", "bl"], ["kn", "Không nghe máy, chưa trả", "wn"], ["chua", "Còn nợ, chưa liên hệ lần nào", ""], ["kt", "Cần kiểm tra (cắt hủy, lỗi, từ chối)", "bad"]]
      .filter(function (x) { return (useRes || !BF_RES[x[0]]) && n[x[0]]; });
    if (!it.length) return "";
    return '<div class="days"><h3>Cần theo dõi</h3><div class="grp">' + it.map(function (x) { return '<button data-br="' + x[0] + '"><span><b class="gn">' + esc(x[1]) + '</b></span><span class="gu"><em class="st ' + x[2] + '">' + fmt(n[x[0]]) + "</em></span>" + ic("right", "chv") + "</button>"; }).join("") + "</div></div>";
  }
  /* kết quả TVV đã ghi trong tháng */
  function myResHtml(l, rows, T) {
    var res = l.res || {}, ks = Object.keys(res), tot = 0, byK = { hen: 0, tra: 0, kn: 0, khac: 0 }, henN = 0, henOk = 0, ct = 0, ctPaid = 0, byKey = {};
    rows.forEach(function (c) { byKey[kOf(c)] = c; });
    ks.forEach(function (k) {
      var A = res[k] || []; if (!A.length) return; ct++; tot += A.length; A.forEach(function (r) { byK[r.kq] = (byK[r.kq] || 0) + 1; });
      var c = byKey[k], paid = c && (paidOf(l, c, k) || selfPaid(A)); if (paid) ctPaid++;
      var hs = A.filter(function (r) { return r.kq === "hen" && r.hen; });
      if (hs.length) { var hn = dnIso(hs[hs.length - 1].hen); if (hn < T || paid) { henN++; if (paid) henOk++; } }
    });
    if (!ct) return "";
    return '<div class="days"><h3>Kết quả của bạn trong tháng</h3><div class="ov"><div class="kp"><b>' + fmt(ct) + '</b><span>Khách đã liên hệ</span></div><div class="kp"><b>' + (ct ? Math.round(ctPaid / ct * 100) : 0) + '%</b><span>Trong đó đã trả</span></div><div class="kp"><b>' + (henN ? Math.round(henOk / henN * 100) + "%" : "-") + '</b><span>Giữ đúng hẹn</span></div></div>' +
      '<table class="tq" style="margin-top:10px"><tr><th>Kết quả đã ghi</th><th>Số lần</th></tr>' + Object.keys(KQ).map(function (k) { return "<tr><td>" + esc(KQ[k]) + "</td><td>" + fmt(byK[k] || 0) + "</td></tr>"; }).join("") + "<tr><td><b>Tổng</b></td><td><b>" + fmt(tot) + "</b></td></tr></table></div>";
  }
  function previewHtml(l, rows, useRes) {
    var D = dayList(l, rows, mPrev, useRes, false), its = D.list.map(function (it) { return adapt(l, it); });
    return '<button class="ghost" id="pvBack" style="margin-top:6px">' + ic("back") + ' Quay lại</button><div class="meta" style="margin:8px 2px">Ngày ' + wd(mPrev) + " " + ds(mPrev) + ": " + D.list.length + " khách đến lịch nếu đến lúc đó vẫn chưa trả. Ước tính còn khoảng " + D.est + " khách thật sự phải liên hệ." + (mPrev >= l.meta.T4 ? " Đây là lần liên hệ lại cuối tháng cho khách đã qua ngày chặn mà vẫn chưa trả; mọi khách đều đã có lịch liên hệ trước ngày chặn." : "") + "</div>" +
      (its.length ? its.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Ngày này không có khách đến lịch.</div>');
  }
  function renderMonth(l) {
    if (!DAYMODE) return renderMonth2(l);
    var T = todayN(), M = l.meta;
    bar("tvv");
    var D = dayList(l, l.c, T, true, true), items = D.list.map(function (it) { return adapt(l, it); });
    VIEW = items;
    var done = 0; items.forEach(function (it) { if (resOn(l.res[it.k], T)) done++; });
    var left = items.length - done;
    $("title").textContent = l.ten || l.cn;
    $("sub").innerHTML = wd(T) + " " + ds(T) + " · còn <b>" + left + "</b> khách" + (done ? " · đã xong " + done : "");
    $("pg").style.width = (items.length ? done / items.length * 100 : 0) + "%";
    badge(left);
    var h = "";
    if (T < M.first || T > M.last) h += '<div class="warnb">Hôm nay không thuộc tháng ' + esc(l.thang || "") + " của file. " + (T > M.last ? "Hãy mở file của tháng mới (mục Thêm, chọn Mở file)." : "") + "</div>";
    else if (isOff(M, T)) h += '<div class="warnb">Hôm nay là ngày nghỉ, không có lịch liên hệ.</div>';
    if (tab === "tq") {
      if (mPrev != null) { $("main").innerHTML = previewHtml(l, l.c, true); $("pvBack").onclick = function () { mPrev = null; render(); }; return; }
      if (br) { $("main").innerHTML = brHtml(l, l.c, T, true); bindBr(l, l.c, T, true); return; }
      $("main").innerHTML = h + overviewHtml(l, l.c, T, true); bindOverview(l, l.c, T, true); return;
    }
    var K = M.K || 30, all = items.map(function (it, i) { return { it: it, i: i, r: resOn(l.res[it.k], T) }; });
    var pend = all.filter(function (x) { return !x.r; }), dn = all.filter(function (x) { return x.r; });
    h += listHtml(pend, dn, K, items.length, D.wait, function () {
      if (T >= M.last) return "";
      var n = nextWork(M, T); if (n > M.last) return "";
      var N = dayList(l, l.c, n, true, false); return N.list.length ? "Ngày làm việc tới (" + wd(n) + " " + ds(n) + "): khoảng " + N.est + " khách." : "";
    });
    $("main").innerHTML = h; bindList();
  }
  /* chế độ không chia ngày: một danh sách mọi khách còn nợ + tình hình thu cước */
  function renderMonth2(l) {
    var T = todayN(), M = l.meta; bar("tvv");
    var P = perf(l, l.c, T, true);
    $("title").textContent = l.ten || l.cn;
    $("sub").innerHTML = heroHtml(P, true);
    $("pg").style.width = "0";
    var h = "";
    if (T > M.last) h += '<div class="warnb">Đã hết tháng ' + esc(l.thang || "") + ". Hãy mở file của tháng mới (mục Thêm, chọn Mở file).</div>";
    if (tab === "tq") {
      if (br) { $("main").innerHTML = brHtml(l, l.c, T, true); bindBr(l, l.c, T, true); badge(0); return; }
      $("main").innerHTML = h + perfHtml(P, T, true) + overviewHtml(l, l.c, T, true); bindOverview(l, l.c, T, true); return;
    }
    var D = allList(l, l.c, T), items = D.list.map(function (it) { var a = adapt(l, it); a.g = it.g; return a; });
    VIEW = items;
    var all = items.map(function (it, i) { return { it: it, i: i, r: resOn(l.res[it.k], T) }; });
    var pend = all.filter(function (x) { return !x.r; }), dn = all.filter(function (x) { return x.r; });
    badge(pend.filter(function (x) { return x.it.g < 5; }).length);
    h += todayHtml(P, T);
    var GN = ["Đã qua ngày chặn, còn nợ: xử lý trước", "Lỡ hẹn trả", "Sắp đến ngày chặn (3 ngày tới)", "Còn nợ, chưa đến ngày chặn", "", "Đã hẹn trả, đang chờ"], GS = ["Qua chặn", "Lỡ hẹn", "Sắp chặn", "Chưa đến chặn", "", "Đã hẹn"], lastG = -1, cnt = {};
    pend.forEach(function (x) { cnt[x.it.g] = (cnt[x.it.g] || 0) + 1; });
    if (hnF != null && !cnt[hnF]) hnF = null;
    if (pend.length) h += '<div class="hch" id="hch"><button data-hf=""' + (hnF == null ? ' class="on"' : "") + ">Tất cả <small>" + fmt(pend.length) + "</small></button>" + [0, 1, 2, 3, 5].filter(function (g) { return cnt[g]; }).map(function (g) { return '<button data-hf="' + g + '" class="g' + g + (hnF === g ? " on" : "") + '">' + GS[g] + " <small>" + fmt(cnt[g]) + "</small></button>"; }).join("") + "</div>";
    if (!pend.length) h += '<div class="empty"><div class="eic ok">' + ic("okc") + '</div><b style="color:var(--ink);font-size:17px">Không còn khách nợ cần xử lý</b><button class="big" data-send>Gửi kết quả</button></div>';
    var shown = pend.map(function (x, k) { x.k = k + 1; return x; }).filter(function (x) { return hnF == null || x.it.g === hnF; }), more = shown.length - hnN;
    h += shown.slice(0, hnN).map(function (x) { var hd = ""; if (x.it.g !== lastG) { lastG = x.it.g; hd = '<div class="gh">' + GN[x.it.g] + " · " + fmt(cnt[x.it.g]) + " khách</div>"; } return hd + cardHtml(x.it, x.i, x.k, null); }).join("");
    if (more > 0) h += '<button class="ghost" id="hnMore">Xem thêm ' + Math.min(40, more) + " khách (còn " + fmt(more) + ")</button>";
    if (dn.length) h += '<details class="donebox"' + (doneOpen ? " open" : "") + '><summary><span>' + ic("check") + " Đã liên hệ hôm nay: " + dn.length + " khách</span>" + ic("down", "chev") + "</summary>" + dn.map(function (x, k) { return cardHtml(x.it, x.i, k + 1, x.r); }).join("") + "</details>";
    $("main").innerHTML = h; bindList();
    document.querySelectorAll("[data-hf]").forEach(function (b) { b.onclick = function () { var v = b.getAttribute("data-hf"); hnF = v === "" ? null : +v; hnN = 40; render(); var c = $("hch"); if (c) window.scrollTo(0, c.offsetTop - 8); }; });
    if ($("hnMore")) $("hnMore").onclick = function () { hnN += 40; render(); };
  }
  var hnF = null, hnN = 40;
  /* danh sách hôm nay: khách chưa liên hệ ở trên, khách đã xong gom vào 1 mục bấm để xem */
  var doneOpen = false;
  function listHtml(pend, dn, K, total, wait, nextTxt) {
    var h = "";
    if (pend.length && !dn.length) h += '<div class="hello">Làm lần lượt từ trên xuống: bấm Gọi (hoặc chép số thuê bao), liên hệ khách, rồi bấm kết quả. Khách đã xong tự chuyển xuống cuối danh sách.</div>';
    h += pend.map(function (x, k) { return (k === K && pend.length > K ? '<div class="sep">Trên đây là ' + K + " khách cần liên hệ trước nhất</div>" : "") + cardHtml(x.it, x.i, k + 1, null); }).join("");
    if (!pend.length) {
      var nx = nextTxt ? nextTxt() : "";
      h += total ? '<div class="empty"><div class="eic ok">' + ic("okc") + '</div><b style="color:var(--ink);font-size:17px">Đã liên hệ hết khách hôm nay</b><div style="margin-top:6px">Bấm nút dưới để gửi kết quả cho điều hành.</div>' + (nx ? '<div style="margin-top:6px">' + nx + "</div>" : "") + '<button class="big" data-send>Gửi kết quả</button></div>'
        : '<div class="empty"><div class="eic">' + ic("cal") + '</div><b style="color:var(--ink);font-size:17px">Hôm nay không có khách cần liên hệ</b>' + (nx ? '<div style="margin-top:6px">' + nx + "</div>" : "") + "</div>";
    }
    if (wait && pend.length) h += '<div class="meta" style="margin-top:10px;text-align:center">' + wait + " khách đã hẹn trả nên hôm nay không cần liên hệ.</div>";
    if (dn.length) h += '<details class="donebox"' + (doneOpen ? " open" : "") + '><summary><span>' + ic("check") + " Đã liên hệ hôm nay: " + dn.length + " khách</span>" + ic("down", "chev") + "</summary>" + dn.map(function (x, k) { return cardHtml(x.it, x.i, k + 1, x.r); }).join("") + "</details>";
    return h;
  }
  function bindList() { var d = document.querySelector(".donebox"); if (d) d.addEventListener("toggle", function () { doneOpen = d.open; }); }
  function renderMdv(l) {
    var T = todayN(); bar("view"); $("pg").style.width = "0";
    if (dvSel != null && l.cns[dvSel]) {
      var c = l.cns[dvSel], D = DAYMODE ? dayList(l, c.c, T, false, false) : null;
      if (!DAYMODE) {
        var Pc = perf(l, c.c, T, false);
        $("title").textContent = c.ten || c.cn; $("sub").innerHTML = heroHtml(Pc, false);
        if (br) { $("main").innerHTML = brHtml(l, c.c, T, false); bindBr(l, c.c, T, false); return; }
        $("main").innerHTML = '<button class="ghost" id="dvBack" style="margin-top:6px">' + ic("back") + " Các CNKD của đơn vị</button>" + perfHtml(Pc, T, true, "CNKD này") + overviewHtml(l, c.c, T, false);
        $("dvBack").onclick = function () { dvSel = null; br = null; render(); window.scrollTo(0, 0); };
        bindOverview(l, c.c, T, false); return;
      }
      $("title").textContent = c.ten || c.cn;
      $("sub").textContent = wd(T) + " " + ds(T) + " · " + D.list.length + " khách cần liên hệ · chỉ xem";
      var h = '<button class="ghost" id="dvBack" style="margin-top:6px">' + ic("back") + ' Các CNKD của đơn vị</button><div class="seg2"><button data-dt="hn" class="' + (dvTab === "hn" ? "on" : "") + '">Hôm nay</button><button data-dt="tq" class="' + (dvTab === "tq" ? "on" : "") + '">Tổng quan</button></div>';
      if (dvTab === "tq" && br) { $("main").innerHTML = brHtml(l, c.c, T, false); $("brBack").onclick = null; bindBr(l, c.c, T, false); return; }
      if (dvTab === "tq" && mPrev != null) h = previewHtml(l, c.c, false);
      else if (dvTab === "tq") h += overviewHtml(l, c.c, T, false);
      else { var its = D.list.map(function (it) { return adapt(l, it); }); h += its.length ? its.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Hôm nay CNKD này không có khách đến lịch liên hệ.</div>'; }
      $("main").innerHTML = h;
      if ($("pvBack")) $("pvBack").onclick = function () { mPrev = null; render(); };
      if ($("dvBack")) $("dvBack").onclick = function () { dvSel = null; mPrev = null; br = null; render(); window.scrollTo(0, 0); };
      document.querySelectorAll("[data-dt]").forEach(function (b) { b.onclick = function () { dvTab = b.getAttribute("data-dt"); mPrev = null; br = null; render(); }; });
      if (dvTab === "tq" && mPrev == null) bindOverview(l, c.c, T, false);
      return;
    }
    if (br) {
      var allR = [], cnOf = new Map(); l.cns.forEach(function (c) { c.c.forEach(function (r) { allR.push(r); cnOf.set(r, c.ten || c.cn); }); });
      $("title").textContent = l.ten || dvName(l.cn); $("sub").textContent = "Thuê bao của cả đơn vị · chỉ xem";
      $("main").innerHTML = brHtml(l, allR, T, false, cnOf); bindBr(l, allR, T, false, cnOf); $("brBack").innerHTML = ic("back") + " Các CNKD của đơn vị"; return;
    }
    if (!DAYMODE) {
      var allR = [], PS = l.cns.map(function (c, i) { c.c.forEach(function (r) { allR.push(r); }); var q = perf(l, c.c, T, false); q.i = i; q.c = c; return q; });
      var PU = perf(l, allR, T, false), nb = PS.filter(function (q) { return q.lv !== "ok"; }).length;
      PS.sort(function (a, b) { return b.thieu / Math.max(1, b.n) - a.thieu / Math.max(1, a.n) || b.thieu - a.thieu; });
      $("title").textContent = l.ten || dvName(l.cn);
      $("sub").innerHTML = '<div class="hsr">' + esc((l.rl ? l.rl + " · " : "") + dvName(l.cn) + " · " + l.cns.length + " CNKD") + "</div>" + heroHtml(PU, false);
      $("main").innerHTML = perfHtml(PU, T, true, "Đơn vị") +
        '<button class="ghost" data-br="owe">' + ic("list") + " Xem danh sách thuê bao của đơn vị</button>" +
        '<div class="days"><h3>CNKD theo tiến độ KPI (kém nhất ở trên)</h3><div class="meta" style="margin:-2px 0 6px">' + (nb ? "<b style=\"color:var(--red)\">" + nb + " CNKD</b> chưa đạt (" + Math.round(PU.kt.moc * 100) + "% KPI đến hết ngày " + ds(PU.kt.end) + ")." : "Mọi CNKD đều đạt.") + '</div><div class="grp">' +
        PS.map(function (q, r) { var cl = q.lv === "ok" ? "ok" : q.lv === "wn" ? "wn" : "bad"; return '<button class="cnr ' + cl + '" data-cn="' + q.i + '"><div class="cnt"><span class="rk">' + (r + 1) + "</span><b>" + esc(q.c.ten || q.c.cn) + '</b><em class="st ' + cl + '">' + pc(q.kpi) + ' KPI</em></div><div class="bar2"><i style="width:' + Math.min(100, q.kpi) + '%"></i><em style="left:' + Math.min(100, q.mocP) + '%"></em></div><div class="cnm">Đầu kỳ ' + fmt(q.n) + " · đã thu " + pc(q.pct) + " · còn nợ " + fmt(q.n - q.lk) + (q.blk ? ' · <span class="r">' + fmt(q.blk) + " qua chặn</span>" : "") + (q.soon ? " · " + fmt(q.soon) + " sắp chặn" : "") + '</div><div class="cnm"><b>' + (q.thieu <= 0 ? "Đã đạt mốc" : "Thiếu " + fmt(q.thieu) + " TB" + (q.kht != null ? " · hôm nay cần " + fmt(q.kht) : "")) + "</b>" + (q.kqd ? " · " + ds(q.Dd) + " " + q.kqd.toLowerCase() : "") + "</div></button>"; }).join("") + "</div></div>" +
        '<div class="meta" style="margin-top:10px">Số liệu đã trả đến ngày ' + esc(dm(l.ngay)) + (l.upd ? ", cập nhật ngày " + esc(dm(l.upd)) : "") + ". Kế hoạch ngày: KPI FTTH 99,4% theo thuê bao; mốc đến hết ngày 15 là 55%, ngày 20 là 80%, ngày 25 là 95%, cuối tháng 100% của KPI; phần thiếu dồn sang các ngày sau.</div>";
      document.querySelectorAll("[data-cn]").forEach(function (b) { b.onclick = function () { dvSel = +b.getAttribute("data-cn"); dvTab = "tq"; mPrev = null; br = null; render(); window.scrollTo(0, 0); }; });
      document.querySelectorAll("[data-br]").forEach(function (b) { b.onclick = function () { openBr({ f: b.getAttribute("data-br") }); }; });
      return;
    }
    var tg = 0, tt = 0, tp = 0;
    var rowsH = l.cns.map(function (c, i) {
      var D = dayList(l, c.c, T, false, false), p = 0; c.c.forEach(function (r) { if (paidOf(l, r, kOf(r))) p++; });
      tg += D.list.length; tt += c.c.length; tp += p;
      var hi = D.list.filter(function (it) { return it.rr >= 70; }).length;
      return '<button data-cn="' + i + '"><span>' + esc(c.ten || c.cn) + '<br><small style="color:var(--muted)">Đã trả ' + (c.c.length ? Math.round(p / c.c.length * 100) : 0) + "%</small></span><span><b>" + D.list.length + "</b> khách" + (hi ? '<br><small style="color:var(--bad)">' + hi + " ưu tiên cao</small>" : "") + "</span></button>";
    });
    $("title").textContent = l.ten || dvName(l.cn);
    $("sub").textContent = (l.rl ? l.rl + " · " : "") + dvName(l.cn) + " · " + l.cns.length + " CNKD";
    $("main").innerHTML = '<div class="ov"><button class="kp" data-br="all"><b>' + fmt(tt) + '</b><span>Đầu kỳ (thuê bao)</span></button><button class="kp" data-br="paid"><b>' + (tt ? Math.round(tp / tt * 100) : 0) + '%</b><span>Đã trả</span></button><button class="kp" data-br="owe"><b>' + fmt(tt - tp) + '</b><span>Còn nợ</span></button></div>' +
      '<button class="ghost" data-br="owe">' + ic("list") + " Xem danh sách thuê bao của đơn vị</button>" +
      '<div class="days"><h3>' + wd(T) + " " + ds(T) + ": " + fmt(tg) + " khách cần liên hệ (chỉ xem)</h3>" + rowsH.join("") + "</div>" +
      '<div class="meta" style="margin-top:10px">Số liệu đã trả đến ngày ' + esc(dm(l.ngay)) + (l.upd ? ", cập nhật ngày " + esc(dm(l.upd)) : "") + ". GĐKV và NVKDĐB không thấy kết quả TVV ghi, nên danh sách là theo lịch.</div>";
    document.querySelectorAll("[data-cn]").forEach(function (b) { b.onclick = function () { dvSel = +b.getAttribute("data-cn"); dvTab = "hn"; mPrev = null; br = null; render(); window.scrollTo(0, 0); }; });
    document.querySelectorAll("[data-br]").forEach(function (b) { b.onclick = function () { openBr({ f: b.getAttribute("data-br") }); }; });
  }
  function metaOf(d) { return { first: d.first, last: d.last, T4: d.T4, K: d.K, hol: d.hol || [], noSun: d.noSun, risk: d.risk, seg: d.seg, segName: d.segName, hl: d.hl || [] }; }
  function putMonth(d, u, o) {
    if (d.kind === "paid") {
      var id0 = u.vt === "tdv" ? "mdv:" + u.ma + "|" + d.ym : "m:" + o.cn + "|" + d.ym, l = st.lists[id0];
      if (!l) throw new Error("Chưa có danh sách tháng " + (d.thang || "") + " trên máy này. Hãy mở file cả tháng trước, rồi mở lại file cập nhật.");
      var ps = u.vt === "tdv" ? [].concat.apply([], (o.cns || []).map(function (x) { return x.paid || []; })) : (o.paid || []), n0 = 0;
      l.paid = l.paid || {}; ps.forEach(function (k) { k = String(k); if (!l.paid[k]) { l.paid[k] = d.ngay; n0++; } });
      if (!l.upd || d.ngay > l.upd) l.upd = d.ngay;
      l.updH = l.updH || []; if (l.updH.indexOf(d.ngay) < 0) l.updH.push(d.ngay);
      toast("Cập nhật " + n0 + " khách đã trả"); return id0;
    }
    if (u.vt === "tdv") {
      var id = "mdv:" + u.ma + "|" + d.ym, old = st.lists[id];
      st.lists[id] = { kind: "mdv", ma: u.ma, ten: u.ten || "", rl: roleName(u), cn: o.dv, kv: o.kv || d.kv, ngay: d.ngay, ym: d.ym, thang: d.thang, meta: metaOf(d), cns: o.cns || [], paid: old ? old.paid : {}, upd: old && old.upd, res: {}, items: [], opened: Date.now() };
      return id;
    }
    var id2 = "m:" + o.cn + "|" + d.ym, old2 = st.lists[id2];
    st.lists[id2] = { kind: "m", start: old2 && old2.start || todayN(), cn: o.cn, ten: u.ten || o.ten || "", kv: d.kv, ngay: d.ngay, ym: d.ym, thang: d.thang, meta: metaOf(d), c: o.c || [], res: old2 ? old2.res : {}, paid: old2 ? old2.paid : {}, upd: old2 && old2.upd, items: [], opened: Date.now() };
    return id2;
  }
  function openV4(d) {
    if (d.users) return openLocked(d, function (d2, u, o) { return putMonth(d2, u, o); });
    var lists = d.lists || [];
    var me = st.me && lists.filter(function (x) { return x.cn.toLowerCase() === st.me.toLowerCase(); })[0];
    var who = me ? Promise.resolve(me) : pick(d, lists.map(function (x) { return { ma: x.cn, ten: x.ten || "", vt: "tvv", n: (x.c || x.paid || []).length, x: x }; })).then(function (e) { if (e) st.me = e.ma; return e && e.x; });
    return who.then(function (x) { return x ? putMonth(d, { ma: x.cn, ten: x.ten, vt: "tvv" }, x) : null; });
  }
  function monthRows(l) {
    var rows = [], byK = {}; l.c.forEach(function (c) { byK[kOf(c)] = c; });
    Object.keys(l.res || {}).forEach(function (k) {
      var c = byK[k] || ["", "", 0];
      (l.res[k] || []).forEach(function (r) { rows.push([l.cn, isoN(r.d), c[0] || k, c[1], r.how === "nhac" ? "Nhắc tin" : "Gọi", KQ[r.kq], r.hen || "", r.lydo || "", r.note || "", r.t || "", r.rr == null ? "" : r.rr, c[2]]); });
    });
    rows.sort(function (a, b) { return a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; });
    return rows;
  }

  /* ---------- hiển thị ---------- */
  document.querySelectorAll(".tabbar [data-t]").forEach(function (b) { b.onclick = function () { help = false; tab = b.getAttribute("data-t"); mPrev = null; br = null; hnN = 40; render(); window.scrollTo(0, 0); }; });
  var help = false;
  /* bấm số trên thẻ tóm tắt: mở danh sách thuê bao tương ứng */
  $("sum").addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-hb]"); if (!t) return; var l = L(); if (!l) return; if (l.kind === "mdv" && dvSel != null) dvTab = "tq"; else tab = "tq"; help = false; openBr({ f: t.getAttribute("data-hb") }); });
  /* thanh dưới: tvv = đủ 4 nút; day = danh sách 1 ngày (không có Tổng quan); view = chỉ xem (GĐKV, NVKDĐB, màn bắt đầu) */
  function bar(mode) {
    $("nav").style.display = "flex";
    $("tLh").style.display = mode === "view" ? "none" : "";
    $("tTq").style.display = mode === "tvv" ? "" : "none";
    $("bSend").style.display = mode === "view" ? "none" : "";
    document.querySelectorAll(".tabbar [data-t]").forEach(function (b) { b.classList.toggle("on", !help && b.getAttribute("data-t") === tab); });
    if (mode === "view") badge(0);
  }
  function badge(n) { var b = $("nLh"); b.hidden = !n; b.textContent = n > 99 ? "99+" : n; }
  function render() { var lg = !L() && !help; $("sum").style.display = lg ? "none" : ""; document.body.classList.toggle("lg", lg); render0(); if (lg) $("nav").style.display = "none"; avatar(); var g = $("pg"); g.parentNode.style.display = (g.style.width === "0" || g.style.width === "0px" || !g.style.width) && (!/còn/.test($("sub").textContent) || $("sub").querySelector(".hs")) ? "none" : ""; }
  function avatar() {
    var t = st.me ? initials(st.myName || st.me) : "";
    $("av").innerHTML = t ? esc(t) : ic("user"); $("av").setAttribute("aria-label", st.me ? "Tài khoản" : "Đăng nhập");
  }
  /* 2026-12-22 user: không dùng chữ "Luôn đúng hạn" (TVV dễ chủ quan); file cũ vẫn mang tên cũ nên đổi khi hiển thị */
  var DHN = "Cần nhắc trước chặn";
  function render0() {
    var l = L();
    if (l && l.meta && l.meta.segName) l.meta.segName.DH = DHN;
    if (help || !l) {
      bar("view"); badge(0); $("pg").style.width = "0";
      if (!l && !help) { $("title").textContent = "Đăng nhập"; $("sub").textContent = st.me ? "Xin chào " + (st.myName || st.me) + ", hãy mở file danh sách" : "Chưa đăng nhập"; $("main").innerHTML = loginHtml(); return; }
      $("title").textContent = "Hướng dẫn sử dụng"; $("sub").textContent = l ? "Cách dùng app" : "Chưa đăng nhập";
      $("main").innerHTML = startHtml(true);
      if ($("hBack")) $("hBack").onclick = function () { help = false; render(); window.scrollTo(0, 0); };
      return;
    }
    if (l.kind === "m") return renderMonth(l);
    if (l.kind === "mdv") return renderMdv(l);
    if (tab === "tq") tab = "lh";
    VIEW = l.items || [];
    if (l.kind === "dv") return renderDv(l);
    bar("day");
    var done = 0; l.items.forEach(function (it) { if (l.res[it.tb]) done++; });
    var left = l.items.length - done;
    $("title").textContent = l.ten || l.cn;
    $("sub").innerHTML = "Ngày " + dm(l.ngay) + " · còn <b>" + left + "</b> khách" + (done ? " · đã xong " + done : "");
    $("pg").style.width = (l.items.length ? done / l.items.length * 100 : 0) + "%";
    badge(left);
    var all = l.items.map(function (it, i) { return { it: it, i: i, r: l.res[it.tb] }; });
    $("main").innerHTML = listHtml(all.filter(function (x) { return !x.r; }), all.filter(function (x) { return x.r; }), 1e9, l.items.length, 0, null);
    bindList();
  }
  function renderDv(l) {
    bar("view");
    var tg = 0; l.cns.forEach(function (c) { tg += c.items.length; });
    $("pg").style.width = "0";
    if (dvSel != null && l.cns[dvSel]) {
      var c = l.cns[dvSel];
      $("title").textContent = c.ten || c.cn; $("sub").textContent = "Ngày " + dm(l.ngay) + " · " + c.items.length + " khách · chỉ xem";
      $("main").innerHTML = '<button class="ghost" id="dvBack" style="margin-top:6px">' + ic("back") + " Các CNKD của đơn vị</button>" +
        (c.items.length ? c.items.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Hôm nay CNKD này không có khách đến lịch liên hệ.</div>');
      $("dvBack").onclick = function () { dvSel = null; render(); window.scrollTo(0, 0); };
      return;
    }
    $("title").textContent = l.ten || dvName(l.cn);
    $("sub").textContent = (l.rl ? l.rl + " · " : "") + dvName(l.cn) + " · ngày " + dm(l.ngay) + " · " + tg + " khách";
    $("main").innerHTML = '<div class="days"><h3>Danh sách hôm nay của các CNKD (chỉ xem)</h3>' + l.cns.map(function (c, i) {
      var hi = c.items.filter(function (it) { return it.rr >= 70; }).length;
      return '<button data-cn="' + i + '"><span>' + esc(c.ten || c.cn) + '<br><small style="color:var(--muted)">' + esc(c.cn) + "</small></span><span><b>" + c.items.length + "</b> khách" + (hi ? '<br><small style="color:var(--bad)">' + hi + " ưu tiên cao</small>" : "") + "</span></button>";
    }).join("") + "</div>" + '<div class="meta" style="margin-top:10px">Kết quả gọi của từng TVV do TVV gửi về điều hành; GĐKV và NVKDĐB xem danh sách để đôn đốc.</div>';
    document.querySelectorAll("[data-cn]").forEach(function (b) { b.onclick = function () { dvSel = +b.getAttribute("data-cn"); render(); window.scrollTo(0, 0); }; });
  }
  /* thẻ khách: số thuê bao + nút Chép, lý do, tiền, ngày chặn; phần còn lại ẩn trong "Xem thêm" */
  function mask(p) { p = String(p || ""); return p.length > 6 ? p.slice(0, 3) + "****" + p.slice(-3) : p; }
  function phoneHtml(it, ro) {
    if (!it.sdt) return "";
    var ps = String(it.sdt).split(";");
    if (ro) return '<div class="meta" style="margin-top:4px">' + ic("phone") + " " + ps.map(mask).join(", ") + "</div>";
    return '<div class="calls">' + ps.map(function (p) { return '<a class="callb" href="tel:' + esc(p) + '">' + ic("phone") + "<span>Gọi " + esc(mask(p)) + "</span></a>"; }).join("") + "</div>";
  }
  function cardHtml(it, i, k, r, ro) {
    var lv = it.g === 0 || it.rr >= 70 ? "h" : it.rr >= 40 ? "m" : "";
    var more = [];
    if (it.quen) more.push("Thường trả ngày <b>" + esc(it.quen) + "</b>");
    more.push(esc(it.nhom) + (it.rr != null ? " · khả năng trả chậm " + it.rr + "%" : ""));
    if (it.hd) more.push('Mã HĐ <button class="lk" data-cp="' + esc(it.hd) + '">' + esc(it.hd) + "</button> (bấm để chép)");
    return '<div class="card' + (r ? " done" : "") + (lv && !r ? " lv-" + lv : "") + '" data-i="' + i + '">' +
      '<div class="top"><span class="num">' + k + '</span><span class="tbx">' + esc(it.tb) + '</span><button class="cpb" data-cp="' + esc(it.tb) + '">' + ic("copy") + " Chép</button></div>" +
      '<div class="ly">' + esc(it.ly) + "</div>" +
      (it.dup ? '<div class="dupb">' + ic("alert") + " Trùng thuê bao: " + it.dup + " dòng, đây là dòng mã HĐ <b>" + esc(it.hd) + "</b></div>" : "") +
      '<div class="meta"><b>' + fmt(it.cuoc) + " đ</b> · chặn <b>" + esc(it.chan) + "</b>" + (lv && !r ? ' <span class="tag ' + lv + '">' + (lv === "h" ? "Ưu tiên cao" : "Ưu tiên vừa") + "</span>" : "") + "</div>" +
      (it.ls ? '<div class="hist">' + esc(it.ls) + "</div>" : "") +
      (r ? "" : phoneHtml(it, ro)) +
      (it.tt && !/bình thường/i.test(it.tt) ? '<div class="ttb">' + ic("alert") + " " + esc(it.tt) + "</div>" : "") +
      '<button class="more" data-more>Xem thêm</button><div class="dt" hidden>' + more.join("<br>") + "</div>" +
      (r ? '<div class="res"><span>' + ic("check") + " " + esc(KQ[r.kq]) + (r.hen ? " " + dm(r.hen) : "") + (r.lydo ? ": " + esc(r.lydo) : "") + (r.note ? " · " + esc(r.note) : "") + '</span><button data-undo="' + i + '">Sửa</button></div>'
        : ro ? "" : '<div class="acts"><button class="b-hen" data-k="hen">' + ic("cal") + 'Hẹn trả</button><button class="b-tra" data-k="tra">' + ic("okc") + 'Đã trả</button><button class="b-kn" data-k="kn">' + ic("phoneoff") + 'Không nghe</button><button class="b-khac" data-k="khac">' + ic("msg") + "Khác</button></div>") +
      "</div>";
  }
  function loginHtml() {
    return '<div class="login"><div class="lgico">' + ic("lock") + '</div><h2>Gọi KH</h2><div class="meta">Thu cước FTTH · danh sách khách cần liên hệ</div>' +
      (linkOk ? '<ol class="steps"><li><span>Bấm <b>Vào xem danh sách</b>.</span></li><li><span>Chọn <b>khu vực</b> của bạn.</span></li><li><span>Chọn <b>tên</b> của bạn. Lần sau app tự mở và tự lấy số liệu mới.</span></li></ol>' :
      '<ol class="steps"><li><span>Lưu file <b>…_Thang…xlsx</b> điều hành gửi qua Zalo vào máy.</span></li><li><span>Bấm <b>Đăng nhập bằng file</b>, chọn file đó.</span></li><li><span>Chọn tên của bạn và nhập <b>mã PIN</b> (8 ký tự).</span></li></ol>') +
      (linkOk ? '<button class="big" data-link>Vào xem danh sách</button><button class="ghost" data-open>Mở bằng file</button>' : '<button class="big" data-open>Đăng nhập bằng file</button>') + '<button class="ghost" data-help style="margin:12px auto 0;display:flex">' + ic("help") + " Hướng dẫn chi tiết</button>" +
      '<div class="meta" style="margin-top:14px;text-align:center">Dữ liệu chỉ lưu trên điện thoại này. Đăng xuất ở mục Thêm hoặc bấm vào ảnh đại diện.</div></div>';
  }
  function startHtml(back) {
    return (back ? '<button class="ghost" id="hBack" style="margin-top:8px">' + ic("back") + " Quay lại danh sách</button>" : "") +
      '<div class="start"><h2>Cách dùng</h2><div class="meta">Đầu tháng điều hành gửi bạn <b>1 file cả tháng</b> qua Zalo. Mở 1 lần, mỗi ngày app tự cho biết cần liên hệ khách nào.</div>' +
      '<ol class="steps"><li><span>Trong Zalo, bấm vào file <b>…_Thang…xlsx</b> rồi chọn <b>Lưu vào Tệp</b> (iPhone) hoặc <b>Tải về</b> (Android).</span></li>' +
      "<li><span>Bấm <b>Mở file</b>, chọn file vừa lưu, chọn tên của bạn và nhập mã PIN. Chỉ làm 1 lần.</span></li>" +
      "<li><span>Mỗi ngày mở app ở mục <b>Hôm nay</b>: bấm <b>Chép</b> số thuê bao, liên hệ khách, rồi bấm 1 trong 4 nút kết quả.</span></li>" +
      "<li><span>Cuối ngày bấm <b>Gửi kết quả</b> ở thanh dưới, chọn Zalo, gửi cho điều hành.</span></li></ol>" +
      '<button class="big" data-open>Mở file danh sách</button>' +
      '<div class="meta" style="margin-top:12px">Khi điều hành gửi file <b>…_DaTra_…</b>, mở file đó cũng bằng nút Mở file để app bỏ khách đã trả. Dữ liệu chỉ lưu trên điện thoại này, app chạy được cả khi không có mạng.</div></div>';
  }
  /* menu Thêm: mở file, các danh sách trên máy, đổi người dùng, hướng dẫn */
  function menuHtml() {
    var ids = Object.keys(st.lists).sort(function (a, b) { return st.lists[b].ngay.localeCompare(st.lists[a].ngay); });
    if (!st.me && L()) { var l0 = L(); st.me = l0.cn; st.myName = st.myName || l0.ten || ""; if (l0.kind === "dv" || l0.kind === "mdv") st.role = "tdv"; }
    var h = st.me ? '<button class="mi acc" data-acc>' + '<span class="av2">' + esc(initials(st.myName || st.me)) + '</span><span>' + esc(st.myName || st.me) + "<small>" + esc(st.role === "tdv" ? (st.rl || "GĐKV hoặc NVKDĐB") : "TVV") + " · " + esc(st.me) + "</small></span>" + ic("right", "chev") + "</button>" : "";
    if (linkOk) h += '<button class="mi" data-lref>' + ic("down") + '<span>Lấy số liệu mới nhất<small>Tải lại từ link của điều hành' + (st.srcNgay ? ", đang có số liệu ngày " + dm(st.srcNgay) : "") + "</small></span></button>";
    h += '<button class="mi" data-open>' + ic("folder") + '<span>Mở file<small>File cả tháng, hoặc file cập nhật đã trả do điều hành gửi</small></span></button>';
    if (ids.length > 1) h += '<div class="mh">Danh sách trên máy</div>' + ids.map(function (id) {
      var l = st.lists[id], lab = l.kind === "m" || l.kind === "mdv" ? "cả tháng " + (l.thang || "") : "ngày " + dm(l.ngay);
      var nm = l.kind === "dv" || l.kind === "mdv" ? (l.ten ? l.ten + " · " : "") + dvName(l.cn) : (l.ten || l.cn);
      return '<button class="mi' + (id === st.active ? " cur" : "") + '" data-day="' + esc(id) + '">' + ic(id === st.active ? "cur" : "file") + "<span>" + esc(nm) + "<small>" + esc(lab) + (id === st.active ? " · đang mở" : "") + "</small></span></button>";
    }).join("");
    h += '<div class="mh">Khác</div><button class="mi" data-help>' + ic("help") + '<span>Hướng dẫn sử dụng</span></button>';
    h += '<button class="mi" data-about>' + ic("info") + '<span>Thông tin ứng dụng<small>Phiên bản ' + APPV + "</small></span></button>";
    if (st.me || Object.keys(st.lists).length) h += '<button class="mi out" data-logout>' + ic("logout") + "<span>Đăng xuất</span></button>";
    return h;
  }
  $("bMore").onclick = function () { $("menuBody").innerHTML = menuHtml(); $("dMenu").showModal(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); };
  $("mNo").onclick = function () { $("dMenu").close(); };
  $("dMenu").addEventListener("click", function (e) {
    if (e.target === $("dMenu")) { $("dMenu").close(); return; }
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-open")) { $("dMenu").close(); $("file").click(); return; }
    if (b.hasAttribute("data-lref")) { $("dMenu").close(); if (st.srcKv) linkRefresh(true); else linkStart(); return; }
    if (b.hasAttribute("data-help")) { $("dMenu").close(); help = true; render(); window.scrollTo(0, 0); return; }
    if (b.hasAttribute("data-acc")) { $("dMenu").close(); openAcc(); return; }
    if (b.hasAttribute("data-about")) { $("dMenu").close(); about(); return; }
    if (b.hasAttribute("data-logout")) { $("dMenu").close(); askLogout(); return; }
    var d = b.getAttribute("data-day"); if (d) { st.active = d; save(); tab = "lh"; help = false; dvSel = null; mPrev = null; br = null; $("dMenu").close(); render(); window.scrollTo(0, 0); }
  });

  /* ---------- tài khoản, đăng xuất, thông tin ứng dụng ---------- */
  function initials(name) {
    var w = String(name || "").trim().split(/[\s_]+/).filter(Boolean); if (!w.length) return "";
    var t = w.length > 1 && !/_/.test(name) ? w[w.length - 2][0] + w[w.length - 1][0] : w[0].slice(0, 2);
    return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "D").toUpperCase();
  }
  function unsent() {
    var n = 0, since = st.sentAt || ""; if (!st.dirty) return 0;
    Object.keys(st.lists).forEach(function (id) {
      var l = st.lists[id]; if (!l.res || l.kind === "dv" || l.kind === "mdv") return;
      Object.keys(l.res).forEach(function (k) { var r = l.res[k]; (Array.isArray(r) ? r : [r]).forEach(function (x) { if (x && x.t && x.t >= since) n++; }); });
    });
    return n;
  }
  function openAcc() {
    var l = L(), ro = st.role === "tdv", lists = Object.keys(st.lists).length, n = unsent();
    var unit = l ? (l.kind === "dv" || l.kind === "mdv" ? dvName(l.cn) : (l.kv || "")).replace(/^Kho DVTM\s*/i, "").replace(/\s*-\s*Hồ Chí Minh$/i, "") : "";
    var rows = [["Mã người dùng", st.me], ["Vai trò", ro ? (st.rl || "GĐKV hoặc NVKDĐB") : "TVV (tư vấn viên)"]];
    if (unit) rows.push([ro ? "Đơn vị" : "Khu vực", unit]);
    if (l) rows.push(["Danh sách đang mở", l.kind === "m" || l.kind === "mdv" ? "Cả tháng " + (l.thang || "") : "Ngày " + dm(l.ngay)]);
    rows.push(["Số liệu đến ngày", l ? dm(l.upd || l.ngay) : "Chưa có"]);
    if (!ro) rows.push(["Kết quả chưa gửi", n ? n + " khách" : "Không có"]);
    rows.push(["Mã PIN", st.pin ? "Đã lưu trên máy này" : "Chưa lưu"]);
    $("accBody").innerHTML = '<div class="acchd"><span class="av3">' + esc(initials(st.myName || st.me)) + '</span><b>' + esc(st.myName || st.me) + "</b><small>" + esc(ro ? (st.rl || "GĐKV hoặc NVKDĐB") : "Tư vấn viên") + "</small></div>" +
      '<div class="kv">' + rows.map(function (r) { return "<div><span>" + esc(r[0]) + "</span><b>" + esc(r[1]) + "</b></div>"; }).join("") + "</div>" +
      (!ro ? '<button class="mi" data-asend>' + ic("send") + "<span>Gửi kết quả<small>" + (n ? "Còn " + n + " kết quả chưa gửi" : "Đã gửi hết") + "</small></span></button>" : "") +
      '<button class="mi" data-ahelp>' + ic("help") + "<span>Hướng dẫn sử dụng</span></button>" +
      '<button class="mi out" data-alogout>' + ic("logout") + "<span>Đăng xuất<small>Xoá tên, mã PIN và " + lists + " danh sách khỏi máy này</small></span></button>";
    $("dAcc").showModal();
  }
  $("av").onclick = function () { if (st.me) openAcc(); else $("file").click(); };
  $("aNo").onclick = function () { $("dAcc").close(); };
  $("dAcc").addEventListener("click", function (e) {
    if (e.target === $("dAcc")) { $("dAcc").close(); return; }
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-asend")) { $("dAcc").close(); $("bSend").onclick(); return; }
    if (b.hasAttribute("data-ahelp")) { $("dAcc").close(); help = true; render(); window.scrollTo(0, 0); return; }
    if (b.hasAttribute("data-alogout")) { $("dAcc").close(); askLogout(); }
  });
  function ask(title, text, btns) { // hộp hỏi của app (không dùng hộp thoại của trình duyệt)
    $("cT").textContent = title; $("cS").innerHTML = text;
    $("cBtns").innerHTML = btns.map(function (b, i) { return '<button class="' + (b.cls || "no") + '" data-ci="' + i + '">' + esc(b.t) + "</button>"; }).join("");
    $("cBtns").onclick = function (e) { var x = e.target.closest("[data-ci]"); if (!x) return; $("dAsk").close(); var f = btns[+x.getAttribute("data-ci")].f; if (f) f(); };
    $("dAsk").showModal();
  }
  function askLogout() {
    var n = st.role === "tdv" ? 0 : unsent(), who = esc(st.myName || st.me || "");
    var text = "Đăng xuất <b>" + who + "</b> khỏi máy này? App sẽ xoá tên, mã PIN và các danh sách khách trên máy. Muốn dùng lại: mở file danh sách và nhập mã PIN.";
    if (n) text += '<div class="warn">' + ic("alert") + "<span>Còn <b>" + n + "</b> kết quả chưa gửi. Đăng xuất bây giờ sẽ mất các kết quả này.</span></div>";
    ask("Đăng xuất", text, n ? [{ t: "Gửi kết quả trước", cls: "ok", f: function () { sendThen = askLogout; $("bSend").onclick(); } }, { t: "Vẫn đăng xuất", cls: "danger", f: logout }, { t: "Huỷ" }]
      : [{ t: "Đăng xuất", cls: "danger", f: logout }, { t: "Huỷ" }]);
  }
  function logout() {
    st = { lists: {}, active: null }; save();
    tab = "lh"; help = false; dvSel = null; mPrev = null; qText = ""; br = null;
    render(); window.scrollTo(0, 0); toast("Đã đăng xuất");
  }
  function about() {
    ask("Thông tin ứng dụng", "<b>Gọi KH · Thu cước FTTH</b><br>Phiên bản " + APPV + "<br><br>Danh sách khách chỉ lưu trên điện thoại này, được khoá bằng mã PIN của từng người. App chạy được cả khi không có mạng. Có lỗi hoặc cần hỗ trợ: liên hệ điều hành khu vực.", [{ t: "Đóng", cls: "ok" }]);
  }

  $("main").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-open")) { $("file").click(); return; }
    if (b.hasAttribute("data-link")) { linkStart(); return; }
    if (b.hasAttribute("data-help")) { help = true; render(); window.scrollTo(0, 0); return; }
    if (b.hasAttribute("data-send")) { $("bSend").onclick(); return; }
    if (b.hasAttribute("data-more")) { var dt = b.nextElementSibling; dt.hidden = !dt.hidden; b.textContent = dt.hidden ? "Xem thêm" : "Ẩn bớt"; return; }
    var cp = b.getAttribute("data-cp");
    if (cp != null) { copy(cp); return; }
    var u = b.getAttribute("data-undo");
    if (u != null) {
      var l = L(), it = VIEW[+u];
      if (l.kind === "m") { var T0 = todayN(); l.res[it.k] = (l.res[it.k] || []).filter(function (x) { return x.d !== T0; }); if (!l.res[it.k].length) delete l.res[it.k]; }
      else delete l.res[it.tb];
      save(); render(); toast("Đã đưa " + it.tb + " lên lại danh sách cần liên hệ"); return;
    }
    var k = b.getAttribute("data-k"); if (!k) return;
    var i = +b.closest(".card").getAttribute("data-i"), it2 = VIEW[i];
    if (k === "tra" || k === "kn") { setRes(it2, { kq: k }); return; }
    openDlg(it2, k);
  });
  function copy(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function () { toast("Đã chép " + s); }, function () { fallbackCopy(s); });
    else fallbackCopy(s);
  }
  function fallbackCopy(s) { var t = document.createElement("textarea"); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); toast("Đã chép " + s); } catch (e) { prompt("Chép:", s); } t.remove(); }
  function now() { var d = new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); }
  /* ghi kết quả, có nút Hoàn tác trong vài giây */
  function setRes(it, r) {
    r.t = now(); var l = L(), prev; st.dirty = (st.dirty || 0) + 1;
    if (l.kind === "m") { var T0 = todayN(); prev = (l.res[it.k] || []).slice(); r.d = T0; r.how = it.how; r.rr = it.rr; l.res[it.k] = prev.filter(function (x) { return x.d !== T0; }).concat([r]); }
    else { prev = l.res[it.tb]; l.res[it.tb] = r; }
    save(); render();
    toast("Đã ghi: " + KQ[r.kq] + (r.hen ? " " + dm(r.hen) : "") + " · " + it.tb, function () {
      if (l.kind === "m") { if (prev.length) l.res[it.k] = prev; else delete l.res[it.k]; }
      else if (prev) l.res[it.tb] = prev; else delete l.res[it.tb];
      save(); render();
    });
  }
  var KHAC = ["Sai số / không liên lạc được", "Đã nhắn tin / Zalo, chờ khách trả", "Khách từ chối trả", "Khách báo lỗi dịch vụ", "Khách muốn cắt hủy", "Lý do khác (ghi chú bên trên)"];
  function openDlg(it, k) {
    curDlg = { it: it, k: k };
    $("dT").textContent = k === "hen" ? "Khách hẹn trả ngày nào?" : "Chưa thu được vì sao?";
    $("dS").textContent = it.tb + " · " + fmt(it.cuoc) + " đ · chặn " + it.chan;
    $("dHen").style.display = k === "hen" ? "block" : "none"; $("dKhac").style.display = k === "khac" ? "block" : "none";
    $("iNote").value = "";
    var T = todayN(), C = it.chanN != null ? it.chanN : -1, lab = ["Hôm nay", "Ngày mai", "Ngày kia", "3 ngày nữa"];
    $("henChips").innerHTML = lab.map(function (s, j) { var d = T + j, late = C >= 0 && d > C; return '<button data-hd="' + d + '"' + (late ? ' class="dl"' : "") + ">" + s + "<small>" + wd(d) + " " + ds(d) + (late ? " · sau ngày chặn" : "") + "</small></button>"; }).join("");
    $("iHen").value = isoN(T + 1);
    $("khacOpts").innerHTML = KHAC.map(function (s, j) { return '<button data-kh="' + j + '">' + esc(s) + "</button>"; }).join("");
    $("dlg").showModal(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function saveDlg(r) { r.note = $("iNote").value.trim(); $("dlg").close(); setRes(curDlg.it, r); }
  $("henChips").onclick = function (e) { var b = e.target.closest("[data-hd]"); if (b) saveDlg({ kq: "hen", hen: isoN(+b.getAttribute("data-hd")) }); };
  $("henOk").onclick = function () { if (!$("iHen").value) { toast("Chọn ngày khách hẹn trả"); return; } saveDlg({ kq: "hen", hen: $("iHen").value }); };
  $("khacOpts").onclick = function (e) {
    var b = e.target.closest("[data-kh]"); if (!b) return; var j = +b.getAttribute("data-kh");
    if (j === KHAC.length - 1 && !$("iNote").value.trim()) { toast("Ghi lý do vào ô ghi chú trước"); $("iNote").focus(); return; }
    saveDlg({ kq: "khac", lydo: j === KHAC.length - 1 ? "Khác" : KHAC[j] });
  };
  $("dNo").onclick = function () { $("dlg").close(); };
  $("dlg").addEventListener("click", function (e) { if (e.target === $("dlg")) $("dlg").close(); });

  /* ---------- gửi kết quả: tạo file Excel rồi chia sẻ qua Zalo ---------- */
  var sendThen = null;
  $("bSend").onclick = function () {
    var l = L(); if (!l) { toast("Chưa có danh sách"); return; }
    if (l.kind === "dv" || l.kind === "mdv") { toast((st.rl || "GĐKV, NVKDĐB") + " chỉ xem, không gửi kết quả"); return; }
    if ((l.kind === "m" || l.items.length) && !Object.keys(l.res).length && !confirm("Chưa ghi kết quả khách nào. Vẫn gửi file?")) return;
    var rows = [["CNKD", "Ngày danh sách", "Thuê bao", "Mã HĐ", "Cách", "Kết quả", "Hẹn trả ngày", "Lý do", "Ghi chú", "Thời điểm ghi", "Rủi ro (%)", "Cước (đ)"]];
    if (l.kind === "m") rows = rows.concat(monthRows(l));
    else l.items.forEach(function (it) {
      var r = l.res[it.tb] || {};
      rows.push([l.cn, l.ngay, it.tb, it.hd, it.how === "goi" ? "Gọi" : "Nhắc tin", r.kq ? KQ[r.kq] : "Chưa xử lý", r.hen || "", r.lydo || "", r.note || "", r.t || "", it.rr, it.cuoc]);
    });
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 20 }, { wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 9 }, { wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 24 }, { wch: 16 }, { wch: 8 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws, "KetQua");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["goi-ftth-ketqua", 1]]), "_kq");
    var out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    var name = "KetQua_" + l.cn + "_" + (l.kind === "m" ? ds(todayN()) : dm(l.ngay)).replace("/", "-") + ".xlsx";
    var file = new File([out], name, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    var sent = function () { st.dirty = 0; st.sentAt = now(); save(); if (sendThen) { var f = sendThen; sendThen = null; f(); } };
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).then(sent, function (e) { if (e && e.name !== "AbortError") { download(file); sent(); } else sendThen = null; });
    } else { download(file); sent(); }
  };
  function download(file) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast("Đã lưu " + file.name + ". Gửi file này qua Zalo.");
  }

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    var hadSw = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { r.update(); document.addEventListener("visibilitychange", function () { if (!document.hidden) r.update(); }); }).catch(function () {});
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadSw && !reloaded) { reloaded = true; location.reload(); } }); // có bản mới: tự tải lại
  }
  window.addEventListener("resize", function () { document.documentElement.style.setProperty("--hh", $("hd").offsetHeight + "px"); });
  purgePhones();
  render();
  /* có dữ liệu trên link: hiện nút "Vào xem danh sách"; đã vào bằng link thì tự lấy số liệu mới */
  function linkProbe() {
    if (!srcBase() || location.protocol === "file:") return;
    getJson(srcBase() + "index.json").then(function (idx) {
      if (!idx || idx.app !== "goi-ftth-index") return;
      var was = linkOk; linkOk = true;
      if (st.srcKv && st.me && (!st.srcNgay || idx.ngay > st.srcNgay)) linkRefresh(); else if (!was && !Object.keys(st.lists).length) render();
    }, function () {});
  }
  linkProbe();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) linkProbe(); });
})();
