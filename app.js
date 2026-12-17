/* App điện thoại: danh sách khách cần gọi / nhắc (FTTH). Dữ liệu chỉ lưu trên máy này (localStorage). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "goi-ftth:v1", st = load(), tab = "goi", curDlg = null, dvSel = null;
  var KQ = { hen: "Hứa trả", tra: "Đã trả rồi", kn: "Không nghe máy", khac: "Khác" };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { lists: {}, active: null }; } catch (e) { return { lists: {}, active: null }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast("Bộ nhớ đầy, hãy gửi kết quả rồi xoá ngày cũ"); } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(n) { return Math.round(n || 0).toLocaleString("vi-VN"); }
  function dm(iso) { var p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : iso; }
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 1800); }
  function L() { return st.active && st.lists[st.active]; }

  /* ---------- mở file do điều hành gửi ---------- */
  $("bOpen").onclick = function () { $("file").click(); };
  var ROLE = { tvv: "TVV", tdv: "Trưởng đơn vị" };
  $("file").onchange = function () {
    var fs = Array.prototype.slice.call($("file").files); $("file").value = "";
    var ok = 0, last = null;
    function done() { if (ok) { st.active = last; prune(); save(); tab = "goi"; dvSel = null; render(); window.scrollTo(0, 0); toast("Đã mở " + ok + " danh sách"); } else render(); }
    (function next() {
      if (!fs.length) return done();
      var f = fs.shift();
      f.arrayBuffer().then(function (b) {
        var d;
        try {
          var wb = XLSX.read(new Uint8Array(b), { type: "array" });
          var ws = wb.Sheets["_data"]; if (!ws) throw new Error(wb.Sheets["KetQua"] ? "Đây là file kết quả, hãy gửi lại cho điều hành." : "File này không phải danh sách gọi.");
          var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true }), js = rows.map(function (r) { return r[0] || ""; }).join("");
          d = JSON.parse(js); if (d.app !== "goi-ftth") throw new Error("Sai loại file.");
        } catch (e) { alert(f.name + ": " + (e.message || e)); return next(); }
        if (d.v >= 3 && d.users) { // file đã khoá theo mã PIN
          openLocked(d).then(function (id) { if (id) { ok++; last = id; } next(); }, function (e) { alert(f.name + ": " + (e.message || e)); next(); });
          return;
        }
        if (d.lists) { // v2: chưa khoá, mỗi CNKD một danh sách
          var me = st.me && d.lists.filter(function (x) { return x.cn.toLowerCase() === st.me.toLowerCase(); })[0];
          var pickIt = me ? Promise.resolve(me) : pick(d, d.lists.map(function (x) { return { ma: x.cn, ten: "", vt: "tvv", n: (x.items || []).length, x: x }; })).then(function (e) { if (e) st.me = e.ma; return e && e.x; });
          pickIt.then(function (x) { if (x) { put(d, x); ok++; last = x.cn + "|" + d.ngay; } next(); });
          return;
        }
        put(d, d); ok++; last = d.cn + "|" + d.ngay; next();
      }, function () { alert("Không đọc được file " + f.name + ". Hãy lưu file vào máy rồi mở lại."); next(); });
    })();
  };
  function put(d, x) {
    var id = x.cn + "|" + d.ngay, old = st.lists[id];
    st.lists[id] = { cn: x.cn, ten: x.ten || "", kv: d.kv, ngay: d.ngay, items: x.items || [], res: old ? old.res : {}, opened: Date.now() };
    return id;
  }
  function putDv(d, u, o) {
    var id = "dv:" + u.ma + "|" + d.ngay;
    st.lists[id] = { kind: "dv", ma: u.ma, cn: o.dv, kv: o.kv || d.kv, ngay: d.ngay, cns: o.cns || [], items: [], res: {}, opened: Date.now() };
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
  function openLocked(d) {
    var mine = st.me && d.users.filter(function (u) { return u.ma.toLowerCase() === st.me.toLowerCase(); })[0];
    var who = mine ? Promise.resolve(mine) : pick(d, d.users);
    return who.then(function (u) {
      if (!u) return null;
      var first = u === mine && st.pin ? unseal(d, u, st.pin).then(function (o) { return { o: o, pin: st.pin }; }, function () { return null; }) : Promise.resolve(null);
      return first.then(function (r) { return r || askPin(d, u, u === mine && st.pin ? "Mã PIN đã đổi, hãy nhập mã mới." : ""); }).then(function (r) {
        if (!r) return null;
        st.me = u.ma; st.pin = normPin(r.pin); st.role = u.vt; st.myName = u.ten || "";
        return u.vt === "tdv" ? putDv(d, u, r.o) : put(d, { cn: r.o.cn, items: r.o.items, ten: u.ten });
      });
    });
  }
  function askPin(d, u, msg) {
    return new Promise(function (res) {
      var dl = $("dPin"), tries = 0;
      $("pT").textContent = "Mã PIN của " + (u.ten || u.ma);
      $("pS").textContent = (ROLE[u.vt] || "") + " · " + u.ma + " · " + (d.kv || "").replace(/^Kho DVTM\s*/i, "").replace(/\s*-\s*Hồ Chí Minh$/i, "") + " · ngày " + dm(d.ngay);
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
      $("main").innerHTML = '<div class="start"><h2>Bạn là ai?</h2><div>Chọn tên của bạn trong file. ' + (d.users ? "Sau đó nhập mã PIN do quản trị cấp; mỗi người chỉ mở được phần của mình. " : "") + "Lần sau app tự mở đúng danh sách.</div>" +
        '<input id="pickQ" placeholder="Gõ vài chữ trong tên hoặc mã…" style="width:100%;font-size:17px;padding:12px;margin:12px 0;border:1px solid #c9b48a;border-radius:10px;box-sizing:border-box">' +
        '<div class="days" id="pickL" style="margin-top:0"></div><button class="ghost" id="pickNo">Huỷ</button></div>';
      var nz = function (x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); };
      var draw = function () {
        var q = nz($("pickQ").value.trim());
        var xs = ents.filter(function (x) { return !q || nz(x.ma + " " + x.ten).indexOf(q) >= 0; });
        $("pickL").innerHTML = xs.map(function (x, i) { return '<button data-pk="' + ents.indexOf(x) + '"><span>' + esc(x.ten || x.ma) + (x.ten ? '<br><small style="color:var(--muted)">' + esc(x.ma) + "</small>" : "") + "</span><span>" + (x.vt === "tdv" ? "Trưởng đơn vị · " + x.n + " CNKD" : x.n + " khách") + "</span></button>"; }).join("") || '<div class="empty">Không thấy tên này trong file.</div>';
      };
      $("pickQ").oninput = draw; draw();
      $("pickL").onclick = function (e) { var b = e.target.closest("[data-pk]"); if (b) res(ents[+b.getAttribute("data-pk")]); };
      $("pickNo").onclick = function () { res(null); };
    });
  }
  function prune() { // giữ 10 danh sách gần nhất
    var ids = Object.keys(st.lists).sort(function (a, b) { return st.lists[b].ngay.localeCompare(st.lists[a].ngay) || st.lists[b].opened - st.lists[a].opened; });
    ids.slice(10).forEach(function (id) { delete st.lists[id]; });
  }

  /* ---------- hiển thị ---------- */
  document.querySelectorAll("nav button").forEach(function (b) { b.onclick = function () { tab = b.getAttribute("data-t"); render(); window.scrollTo(0, 0); }; });
  function render() {
    var l = L();
    document.documentElement.style.setProperty("--hh", $("hd").offsetHeight + "px");
    if (!l) { $("bSend").style.display = ""; $("nav").style.display = "none"; $("title").textContent = "Danh sách khách cần liên hệ"; $("sub").textContent = "Chưa có danh sách"; $("pg").style.width = "0"; $("main").innerHTML = startHtml(); bindDays(); return; }
    $("bSend").style.display = l.kind === "dv" ? "none" : "";
    if (l.kind === "dv") return renderDv(l);
    $("nav").style.display = "flex";
    var done = 0, ng = 0, nn = 0, nx = 0;
    l.items.forEach(function (it) { var r = l.res[it.tb]; if (r) { done++; nx++; } else if (it.how === "goi") ng++; else nn++; });
    $("title").textContent = l.ten || l.cn;
    $("sub").textContent = (l.ten ? l.cn + " · " : "") + "Ngày " + dm(l.ngay) + " · đã xử lý " + done + "/" + l.items.length;
    $("pg").style.width = (l.items.length ? done / l.items.length * 100 : 0) + "%";
    $("nGoi").textContent = "(" + ng + ")"; $("nNhac").textContent = "(" + nn + ")"; $("nXong").textContent = "(" + nx + ")";
    document.querySelectorAll("nav button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    var list = l.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) {
      var r = l.res[x.it.tb]; return tab === "xong" ? !!r : !r && x.it.how === tab;
    });
    var h = list.map(function (x, k) { return cardHtml(x.it, x.i, k + 1, l.res[x.it.tb]); }).join("");
    if (!list.length) h = '<div class="empty">' + (!l.items.length ? "Hôm nay không có khách đến lịch liên hệ." : tab === "xong" ? "Chưa xử lý khách nào." : "Đã xử lý hết khách trong mục này 👍") + "</div>";
    h += daysHtml();
    $("main").innerHTML = h; bindDays();
  }
  function renderDv(l) {
    $("nav").style.display = "none";
    var tg = 0, tn = 0; l.cns.forEach(function (c) { c.items.forEach(function (it) { if (it.how === "goi") tg++; else tn++; }); });
    $("pg").style.width = "0";
    if (dvSel != null && l.cns[dvSel]) {
      var c = l.cns[dvSel], g = c.items.filter(function (it) { return it.how === "goi"; }).length;
      $("title").textContent = c.ten || c.cn; $("sub").textContent = c.cn + " · ngày " + dm(l.ngay) + " · gọi " + g + " · nhắn " + (c.items.length - g) + " · chỉ xem";
      $("main").innerHTML = '<button class="ghost" id="dvBack" style="margin-top:6px">← Các CNKD của đơn vị</button>' +
        (c.items.length ? c.items.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Hôm nay CNKD này không có khách đến lịch liên hệ.</div>');
      $("dvBack").onclick = function () { dvSel = null; render(); window.scrollTo(0, 0); };
      return;
    }
    $("title").textContent = dvName(l.cn);
    $("sub").textContent = "Ngày " + dm(l.ngay) + " · " + l.cns.length + " CNKD · gọi " + tg + " · nhắn " + tn;
    $("main").innerHTML = '<div class="days"><h3>Danh sách hôm nay của các CNKD (chỉ xem)</h3>' + l.cns.map(function (c, i) {
      var g = c.items.filter(function (it) { return it.how === "goi"; }).length, hi = c.items.filter(function (it) { return it.rr >= 70; }).length;
      return '<button data-cn="' + i + '"><span>' + esc(c.ten || c.cn) + '<br><small style="color:var(--muted)">' + esc(c.cn) + "</small></span><span>Gọi " + g + " · Nhắn " + (c.items.length - g) + (hi ? '<br><small style="color:var(--bad)">' + hi + " rủi ro cao</small>" : "") + "</span></button>";
    }).join("") + "</div>" + '<div class="meta" style="margin-top:10px">Kết quả gọi của từng TVV do TVV gửi về điều hành; trưởng đơn vị xem danh sách để đôn đốc.</div>' + daysHtml();
    document.querySelectorAll("[data-cn]").forEach(function (b) { b.onclick = function () { dvSel = +b.getAttribute("data-cn"); render(); window.scrollTo(0, 0); }; });
    bindDays();
  }
  function cardHtml(it, i, k, r, ro) {
    var hi = it.rr >= 70;
    return '<div class="card' + (r ? " done" : "") + '" data-i="' + i + '">' +
      '<div class="top"><span class="num">#' + k + " · " + esc(it.nhom) + '</span><span class="rr' + (hi ? " h" : "") + '">Rủi ro ' + it.rr + "%</span></div>" +
      '<div class="tb">' + esc(it.tb) + "</div>" +
      '<div class="ly">' + esc(it.ly) + "</div>" +
      (it.tt && !/bình thường/i.test(it.tt) ? '<div class="ls" style="color:#b3261e;font-weight:600">Trạng thái TB: ' + esc(it.tt) + "</div>" : "") +
      '<div class="meta">Cước <b>' + fmt(it.cuoc) + " đ</b> · Chặn <b>" + esc(it.chan) + "</b>" + (it.quen ? " · Hay trả <b>" + esc(it.quen) + "</b>" : "") + "</div>" +
      (it.ls ? '<div class="ls">' + esc(it.ls) + "</div>" : "") +
      '<div class="copy"><button class="chip" data-cp="' + esc(it.tb) + '">📋 Chép thuê bao</button>' + (it.hd ? '<button class="chip" data-cp="' + esc(it.hd) + '">📋 Mã HĐ ' + esc(it.hd) + "</button>" : "") + "</div>" +
      (r ? '<div class="res"><span>' + esc(KQ[r.kq]) + (r.hen ? " " + dm(r.hen) : "") + (r.lydo ? ": " + esc(r.lydo) : "") + (r.note ? " · " + esc(r.note) : "") + '</span><button data-undo="' + i + '">Sửa</button></div>'
        : ro ? "" : '<div class="acts"><button class="b-hen" data-k="hen">Hứa trả</button><button class="b-tra" data-k="tra">Đã trả rồi</button><button class="b-kn" data-k="kn">Không nghe máy</button><button class="b-khac" data-k="khac">Khác…</button></div>') +
      "</div>";
  }
  function startHtml() {
    return '<div class="start"><h2>Hướng dẫn sử dụng</h2><div>Mỗi sáng bạn nhận 1 file danh sách qua Zalo. Mở file đó bằng app này để gọi khách theo thứ tự.</div>' +
      "<ol><li>Trong Zalo, bấm vào file <b>…_dd-mm.xlsx</b> rồi chọn <b>Lưu vào Tệp</b> (iPhone) hoặc <b>Tải về</b> (Android).</li>" +
      "<li>Bấm <b>Mở file</b> bên dưới, chọn file vừa lưu.</li>" +
      "<li>Gọi từ trên xuống. Gọi xong bấm kết quả cho từng khách.</li>" +
      "<li>Cuối ngày bấm <b>Gửi kết quả</b> và gửi file đó lại cho điều hành qua Zalo.</li></ol>" +
      '<button class="big" onclick="document.getElementById(\'file\').click()">📂 Mở danh sách hôm nay</button>' +
      '<div class="meta" style="margin-top:12px">Dữ liệu chỉ lưu trên điện thoại này. App chạy được cả khi không có mạng.</div></div>' + daysHtml();
  }
  function daysHtml() {
    var ids = Object.keys(st.lists).sort(function (a, b) { return st.lists[b].ngay.localeCompare(st.lists[a].ngay); });
    var who = st.me ? '<div class="meta" style="margin:14px 0 4px">Đang dùng tên <b>' + esc(st.myName || st.me) + "</b>" + (st.myName ? " (" + esc(st.me) + ")" : "") + (st.pin ? " · đã lưu mã PIN" : "") + ' · <a href="#" id="chgMe">Đổi người dùng</a></div>' : "";
    if (ids.length < 2 && (ids.length === 0 || ids[0] === st.active)) return who;
    return '<div class="days"><h3>Các danh sách đã mở</h3>' + ids.map(function (id) {
      var l = st.lists[id], d = Object.keys(l.res).length;
      return '<button data-day="' + esc(id) + '"><span>' + (id === st.active ? "▶ " : "") + esc(l.kind === "dv" ? dvName(l.cn) : l.cn) + " · " + dm(l.ngay) + "</span><span>" + (l.kind === "dv" ? l.cns.length + " CNKD" : d + "/" + l.items.length) + "</span></button>";
    }).join("") + "</div>" + who;
  }
  function bindDays() {
    var c = $("chgMe"); if (c) c.onclick = function (e) { e.preventDefault(); if (confirm("Đổi người dùng? App quên tên và mã PIN của " + st.me + ", lần mở file tới sẽ hỏi lại.")) { delete st.me; delete st.pin; delete st.role; delete st.myName; save(); render(); } }; document.querySelectorAll("[data-day]").forEach(function (b) { b.onclick = function () { st.active = b.getAttribute("data-day"); save(); tab = "goi"; dvSel = null; render(); window.scrollTo(0, 0); }; }); }

  $("main").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var cp = b.getAttribute("data-cp");
    if (cp != null) { copy(cp); return; }
    var u = b.getAttribute("data-undo");
    if (u != null) { var l = L(), it = l.items[+u]; delete l.res[it.tb]; save(); render(); return; }
    var k = b.getAttribute("data-k"); if (!k) return;
    var i = +b.closest(".card").getAttribute("data-i"), it2 = L().items[i];
    if (k === "tra" || k === "kn") { setRes(it2, { kq: k }); return; }
    openDlg(it2, k);
  });
  function copy(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function () { toast("Đã chép " + s); }, function () { fallbackCopy(s); });
    else fallbackCopy(s);
  }
  function fallbackCopy(s) { var t = document.createElement("textarea"); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); toast("Đã chép " + s); } catch (e) { prompt("Chép:", s); } t.remove(); }
  function now() { var d = new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); }
  function setRes(it, r) { r.t = now(); L().res[it.tb] = r; save(); render(); toast(it.tb + ": " + KQ[r.kq]); }
  function openDlg(it, k) {
    curDlg = { it: it, k: k };
    $("dT").textContent = it.tb + " · " + KQ[k];
    $("dHen").style.display = k === "hen" ? "block" : "none"; $("dKhac").style.display = k === "khac" ? "block" : "none";
    var t = new Date(); t.setDate(t.getDate() + 1); $("iHen").value = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); $("iNote").value = "";
    $("dlg").showModal();
  }
  $("dNo").onclick = function () { $("dlg").close(); };
  $("dOk").onclick = function () {
    if (!curDlg) return; var r = { kq: curDlg.k, note: $("iNote").value.trim() };
    if (curDlg.k === "hen") r.hen = $("iHen").value; if (curDlg.k === "khac") r.lydo = $("iKhac").value;
    $("dlg").close(); setRes(curDlg.it, r);
  };

  /* ---------- gửi kết quả: tạo file Excel rồi chia sẻ qua Zalo ---------- */
  $("bSend").onclick = function () {
    var l = L(); if (!l) { toast("Chưa có danh sách"); return; }
    if (l.kind === "dv") { toast("Trưởng đơn vị chỉ xem, không gửi kết quả"); return; }
    if (l.items.length && !Object.keys(l.res).length && !confirm("Chưa ghi kết quả khách nào. Vẫn gửi file?")) return;
    var rows = [["CNKD", "Ngày danh sách", "Thuê bao", "Mã HĐ", "Cách", "Kết quả", "Hẹn trả ngày", "Lý do", "Ghi chú", "Thời điểm ghi", "Rủi ro (%)", "Cước (đ)"]];
    l.items.forEach(function (it) {
      var r = l.res[it.tb] || {};
      rows.push([l.cn, l.ngay, it.tb, it.hd, it.how === "goi" ? "Gọi" : "Nhắc tin", r.kq ? KQ[r.kq] : "Chưa xử lý", r.hen || "", r.lydo || "", r.note || "", r.t || "", it.rr, it.cuoc]);
    });
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 20 }, { wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 9 }, { wch: 14 }, { wch: 12 }, { wch: 24 }, { wch: 24 }, { wch: 16 }, { wch: 8 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, ws, "KetQua");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["goi-ftth-ketqua", 1]]), "_kq");
    var out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    var name = "KetQua_" + l.cn + "_" + dm(l.ngay).replace("/", "-") + ".xlsx";
    var file = new File([out], name, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(function (e) { if (e && e.name !== "AbortError") download(file); });
    } else download(file);
  };
  function download(file) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast("Đã lưu " + file.name + ". Gửi file này qua Zalo.");
  }

  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(function () {});
  window.addEventListener("resize", function () { document.documentElement.style.setProperty("--hh", $("hd").offsetHeight + "px"); });
  render();
})();
