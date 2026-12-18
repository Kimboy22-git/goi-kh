/* App điện thoại: danh sách khách cần gọi / nhắc (FTTH). Dữ liệu chỉ lưu trên máy này (localStorage). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "goi-ftth:v1", st = load(), tab = "goi", curDlg = null, dvSel = null;
  var KQ = { hen: "Hứa trả", tra: "Đã trả rồi", kn: "Không nghe máy", khac: "Khác" };

  /* danh sách cả tháng lớn (trưởng đơn vị xem cả khu vực) được nén khi lưu để vừa bộ nhớ của trình duyệt */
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
    function done() { if (ok) { st.active = last; prune(); save(); tab = "goi"; dvSel = null; mPrev = null; render(); window.scrollTo(0, 0); toast("Đã mở " + ok + " danh sách"); } else render(); }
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
        if (d.v >= 4) { // file cả tháng hoặc file cập nhật đã trả
          openV4(d).then(function (id) { if (id) { ok++; last = id; } next(); }, function (e) { alert(f.name + ": " + (e.message || e)); next(); });
          return;
        }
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
  function openLocked(d, onOpen) {
    var mine = st.me && d.users.filter(function (u) { return u.ma.toLowerCase() === st.me.toLowerCase(); })[0];
    var who = mine ? Promise.resolve(mine) : pick(d, d.users);
    return who.then(function (u) {
      if (!u) return null;
      var first = u === mine && st.pin ? unseal(d, u, st.pin).then(function (o) { return { o: o, pin: st.pin }; }, function () { return null; }) : Promise.resolve(null);
      return first.then(function (r) { return r || askPin(d, u, u === mine && st.pin ? "Mã PIN đã đổi, hãy nhập mã mới." : ""); }).then(function (r) {
        if (!r) return null;
        st.me = u.ma; st.pin = normPin(r.pin); st.role = u.vt; st.myName = u.ten || "";
        if (onOpen) return onOpen(d, u, r.o);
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
    var ms = Object.keys(st.lists).filter(function (id) { return st.lists[id].kind === "m" || st.lists[id].kind === "mdv"; }).sort(function (a, b) { return (st.lists[b].ym || 0) - (st.lists[a].ym || 0) || st.lists[b].opened - st.lists[a].opened; });
    ms.slice(3).forEach(function (id) { if (id !== st.active) delete st.lists[id]; });
  }

  /* ================= file cả tháng (v4): app tự lập danh sách từng ngày ================= */
  var DAYMS = 86400000, VIEW = [], mPrev = null, dvTab = "hn", qText = "";
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function todayN() { var n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAYMS); }
  function ds(d) { if (d == null || d < 0) return ""; var x = new Date(d * DAYMS); return p2(x.getUTCDate()) + "/" + p2(x.getUTCMonth() + 1); }
  function isoN(d) { return new Date(d * DAYMS).toISOString().slice(0, 10); }
  function dnIso(s) { var p = String(s || "").split("-"); return p.length === 3 ? Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAYMS) : -1; }
  var WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  function wd(d) { return WD[(d + 4) % 7]; }
  function kOf(c) { return c[0] || ("hd:" + c[1]); }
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
  function histTxt(M, code) {
    if (!code) return ""; var hl = M.hl || [];
    return String(code).split(";").map(function (x, j) {
      var lab = hl[j] || ""; if (!x) return lab + ": không có";
      var p = x.split(","), st = +p[0], off = p.length > 1 ? +p[1] : null;
      return lab + ": " + (st === 2 ? "chưa trả" : st === 1 ? "trễ " + off + " ngày" : off == null ? "đúng hạn" : off === 0 ? "đúng ngày chặn" : "trước chặn " + (-off) + " ngày");
    }).join("; ");
  }
  var STOP = /cắt hủy|lỗi dịch vụ|từ chối/i;
  /* danh sách 1 ngày: cùng quy tắc với công cụ máy tính */
  function dayList(l, rows, day, useRes, catchup) {
    var M = l.meta, out = { call: [], sms: [], wait: 0 }, win0 = catchup ? Math.max(day - 3, l.start || day) : day;
    rows.forEach(function (c, idx) {
      var k = kOf(c); if (paidOf(l, c, k)) return;
      var A = useRes ? (l.res || {})[k] : null, R = lastBefore(A, day);
      if (R && (R.kq === "tra" || (R.kq === "khac" && STOP.test(R.lydo || "")))) return;
      var s = M.seg[c[4]], C = c[3], quen = c[5], hd = R ? R.d : -1, pk = null;
      function add(t, z) { if (t >= 0 && t <= day && t >= win0 && t > hd && (!pk || z < pk.z || (z === pk.z && t > pk.t))) pk = { t: t, z: z }; }
      if (C < M.T4) add(M.T4, 0);
      add(c[9], 1);
      if (s !== "DH" || (quen >= 0 && quen < c[8])) add(c[8], 2);
      add(c[6], 3); add(c[7], 4);
      var how = "goi", ly = "", pri = 0, rr = null;
      if (pk) {
        if (pk.z === 0) ly = "Chốt cuối tháng: chưa trả, đã qua ngày chặn";
        else if (pk.z === 1) ly = "Đã qua ngày chặn 2 ngày, chưa trả";
        else if (pk.z === 2) ly = s === "DH" ? "Sắp chặn (" + ds(C) + "), đã qua ngày trả quen, chưa trả" : "Mai là ngày chặn (" + ds(C) + "), chưa trả";
        else if (pk.z === 3) ly = s === "MOI" ? "Khách mới: hướng dẫn cách trả, nhắc trước hạn" : s === "NO" ? "Tháng trước chưa trả: gọi sớm trước ngày chặn" : "Hay trả chậm: gọi sớm trước ngày chặn";
        else { how = "nhac"; ly = s === "TT" ? "Sắp tới ngày trả quen (" + ds(quen) + "), nhắc trước" : "Đã qua ngày trả quen 2 ngày, chưa trả"; }
        if (pk.t < day) ly += " · lịch ngày " + ds(pk.t);
      }
      if (R && R.kq === "hen" && R.hen) {
        var hn = dnIso(R.hen);
        if (hn >= day) {
          if (pk && !(pk.z === 2 && hn > C)) { out.wait++; pk = null; }
          else if (pk) { ly = "Hẹn trả " + ds(hn) + " là sau ngày chặn, nhắc trả trước chặn"; how = "goi"; pri = 1; }
        } else if (day > hn && day - hn <= 3 && hd <= hn) { pk = { t: day }; ly = "Lỡ hẹn trả ngày " + ds(hn) + ", vẫn chưa trả"; how = "goi"; pri = 1; rr = 92; }
      } else if (R && R.kq === "kn") {
        var nw = nextWork(M, R.d);
        if (!pk && day >= nw && day <= nw + 2 && day - C <= 3) { pk = { t: day }; ly = "Gọi lại: lần trước (" + ds(R.d) + ") không nghe máy"; how = "goi"; pri = 1; }
        else if (pk) ly += " (lần trước không nghe máy)";
      }
      if (!pk) return;
      (how === "goi" ? out.call : out.sms).push({ i: idx, c: c, k: k, how: how, ly: ly, pri: pri, rr: rr != null ? rr : riskOf(M, s, C, quen, Math.max(day, pk.t)) });
    });
    out.call.sort(function (a, b) { return b.pri - a.pri || b.rr - a.rr || b.c[2] - a.c[2]; });
    var K = M.K || 30;
    if (out.call.length > K) out.call.splice(K).forEach(function (it) { it.how = "nhac"; it.ly += " (vượt " + K + " cuộc gọi/ngày)"; out.sms.push(it); });
    out.sms.sort(function (a, b) { return b.pri - a.pri || b.rr - a.rr || b.c[2] - a.c[2]; });
    return out;
  }
  function money(v) { return v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",") + " tr đ" : fmt(v) + " đ"; }
  function adapt(l, it) {
    var M = l.meta, c = it.c;
    return { k: it.k, tb: c[0] || c[1], hd: c[0] ? c[1] : "", how: it.how, ly: it.ly, rr: it.rr, chan: ds(c[3]), quen: ds(c[5]), cuoc: c[2], nhom: M.segName[M.seg[c[4]]] || "", ls: histTxt(M, c[12]), tt: c[11] };
  }
  function nextTouch(l, c, T) {
    var M = l.meta, s = M.seg[c[4]], C = c[3], ts = [c[9], c[6], c[7]];
    if (C < M.T4) ts.push(M.T4);
    if (s !== "DH" || (c[5] >= 0 && c[5] < c[8])) ts.push(c[8]);
    ts = ts.filter(function (t) { return t >= T; }).sort(function (a, b) { return a - b; });
    return ts.length ? ts[0] : -1;
  }
  /* màn Tổng quan: số liệu, nhóm khách, lịch các ngày tới, tìm thuê bao */
  function overviewHtml(l, rows, T, useRes) {
    var M = l.meta, tot = rows.length, pd = 0, owe = 0, seg = {};
    M.seg.forEach(function (s) { seg[s] = { n: 0, u: 0 }; });
    rows.forEach(function (c) {
      var k = kOf(c), p = paidOf(l, c, k) || (useRes && selfPaid((l.res || {})[k])), g = seg[M.seg[c[4]]];
      g.n++; if (p) pd++; else { g.u++; owe += c[2]; }
    });
    var h = '<div class="ov"><div class="kp"><b>' + fmt(tot) + '</b><span>Thuê bao</span></div><div class="kp"><b>' + fmt(pd) + '</b><span>Đã trả · ' + (tot ? Math.round(pd / tot * 100) : 0) + '%</span></div><div class="kp"><b>' + fmt(tot - pd) + '</b><span>Còn nợ · ' + money(owe) + '</span></div></div>';
    h += '<div class="days"><h3>Nhóm khách</h3><table class="tq"><tr><th>Nhóm</th><th>Thuê bao</th><th>Còn nợ</th></tr>' + M.seg.map(function (s) {
      return "<tr><td>" + esc(M.segName[s]) + "</td><td>" + fmt(seg[s].n) + "</td><td>" + fmt(seg[s].u) + "</td></tr>"; }).join("") + "</table></div>";
    var start = Math.max(T + 1, M.first), cal = [];
    for (var d = start; d <= M.last; d++) {
      if (isOff(M, d)) continue;
      var D = dayList(l, rows, d, useRes, false); cal.push('<button data-pv="' + d + '"><span>' + wd(d) + " " + ds(d) + "</span><span>Gọi " + D.call.length + " · Nhắn " + D.sms.length + "</span></button>");
    }
    h += '<div class="days"><h3>Lịch các ngày tới (dự kiến, nếu khách chưa trả)</h3>' + (cal.join("") || '<div class="meta">Đã hết tháng ' + esc(l.thang || "") + ".</div>") + "</div>";
    h += '<div class="days"><h3>Tìm thuê bao</h3><input id="qIn" class="qin" placeholder="Gõ số thuê bao hoặc mã HĐ…" value="' + esc(qText) + '"><div id="qOut"></div></div>';
    h += '<div class="meta" style="margin-top:10px">Số liệu đã trả đến ngày ' + esc(dm(l.ngay)) + (l.upd ? ", cập nhật đã trả ngày " + esc(dm(l.upd)) : "") + (useRes ? ". Khách bạn ghi \"Đã trả rồi\" cũng tính là đã trả." : ".") + "</div>";
    return h;
  }
  function searchHtml(l, rows, T, useRes) {
    var q = qText.trim().toLowerCase().replace(/\s+/g, ""); if (q.length < 3) return '<div class="meta">Gõ ít nhất 3 ký tự.</div>';
    var M = l.meta, hit = rows.filter(function (c) { return (String(c[0]) + " " + String(c[1]).replace(/[,\s]/g, "")).toLowerCase().indexOf(q) >= 0; });
    if (!hit.length) return '<div class="meta">Không thấy thuê bao này trong danh sách của bạn.</div>';
    return hit.slice(0, 30).map(function (c) {
      var k = kOf(c), A = useRes ? (l.res || {})[k] : null, p = paidOf(l, c, k) || selfPaid(A), nt = p ? -1 : nextTouch(l, c, T), last = A && A.length ? A[A.length - 1] : null;
      return '<div class="card' + (p ? " done" : "") + '"><div class="top"><span class="num">' + esc(M.segName[M.seg[c[4]]] || "") + '</span><span class="rr">' + (p ? "Đã trả" : "Còn nợ") + "</span></div>" +
        '<div class="tb">' + esc(c[0] || c[1]) + "</div>" + '<div class="meta">Mã HĐ <b>' + esc(c[1]) + "</b> · Cước <b>" + fmt(c[2]) + " đ</b> · Chặn <b>" + ds(c[3]) + "</b>" + (c[5] >= 0 ? " · Hay trả <b>" + ds(c[5]) + "</b>" : "") + "</div>" +
        (!p ? '<div class="meta">Lần liên hệ tới theo lịch: <b>' + (nt >= 0 ? wd(nt) + " " + ds(nt) : "không còn") + "</b></div>" : "") +
        (c[12] ? '<div class="ls">' + esc(histTxt(M, c[12])) + "</div>" : "") +
        (last ? '<div class="ls">Đã ghi ' + esc(ds(last.d)) + ": " + esc(KQ[last.kq]) + (last.hen ? " " + dm(last.hen) : "") + (last.lydo ? ", " + esc(last.lydo) : "") + "</div>" : "") +
        '<div class="copy"><button class="chip" data-cp="' + esc(c[0] || c[1]) + '">📋 Chép thuê bao</button></div></div>';
    }).join("") + (hit.length > 30 ? '<div class="meta">… còn ' + (hit.length - 30) + " thuê bao, gõ thêm số.</div>" : "");
  }
  function bindOverview(l, rows, T, useRes) {
    var qi = $("qIn"); if (qi) { var go = function () { qText = qi.value; $("qOut").innerHTML = searchHtml(l, rows, T, useRes); }; qi.oninput = go; if (qText) go(); }
    document.querySelectorAll("[data-pv]").forEach(function (b) { b.onclick = function () { mPrev = +b.getAttribute("data-pv"); render(); window.scrollTo(0, 0); }; });
  }
  function previewHtml(l, rows, useRes) {
    var D = dayList(l, rows, mPrev, useRes, false), its = D.call.concat(D.sms).map(function (it) { return adapt(l, it); });
    return '<button class="ghost" id="pvBack" style="margin-top:6px">← Quay lại</button><div class="meta" style="margin:8px 2px">Dự kiến ngày ' + wd(mPrev) + " " + ds(mPrev) + ": gọi " + D.call.length + ", nhắn " + D.sms.length + ". Danh sách thật sẽ bớt đi khách trả trước ngày đó.</div>" +
      (its.length ? its.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Ngày này không có khách đến lịch.</div>');
  }
  function renderMonth(l) {
    var T = todayN(), M = l.meta;
    $("bSend").style.display = ""; $("nav").style.display = "flex"; $("tTq").style.display = "";
    var D = dayList(l, l.c, T, true, true), items = D.call.concat(D.sms).map(function (it) { return adapt(l, it); });
    VIEW = items;
    var done = 0, ng = 0, nn = 0;
    items.forEach(function (it) { if (resOn(l.res[it.k], T)) done++; else if (it.how === "goi") ng++; else nn++; });
    $("title").textContent = l.ten || l.cn;
    $("sub").textContent = (l.ten ? l.cn + " · " : "") + wd(T) + " " + ds(T) + " · đã xử lý " + done + "/" + items.length;
    $("pg").style.width = (items.length ? done / items.length * 100 : 0) + "%";
    $("nGoi").textContent = "(" + ng + ")"; $("nNhac").textContent = "(" + nn + ")"; $("nXong").textContent = "(" + done + ")";
    document.querySelectorAll("nav button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    var h = "";
    if (T < M.first || T > M.last) h += '<div class="warnb">Hôm nay không thuộc tháng ' + esc(l.thang || "") + " của file. " + (T > M.last ? "Hãy mở file của tháng mới." : "") + "</div>";
    else if (isOff(M, T)) h += '<div class="warnb">Hôm nay là ngày nghỉ, không có lịch liên hệ.</div>';
    if (tab === "tq") {
      if (mPrev != null) { $("main").innerHTML = previewHtml(l, l.c, true); $("pvBack").onclick = function () { mPrev = null; render(); }; return; }
      $("main").innerHTML = h + overviewHtml(l, l.c, T, true) + daysHtml(); bindOverview(l, l.c, T, true); bindDays(); return;
    }
    var list = items.map(function (it, i) { return { it: it, i: i, r: resOn(l.res[it.k], T) }; }).filter(function (x) { return tab === "xong" ? !!x.r : !x.r && x.it.how === tab; });
    h += list.map(function (x, k) { return cardHtml(x.it, x.i, k + 1, x.r); }).join("");
    if (!list.length) h += '<div class="empty">' + (!items.length ? "Hôm nay không có khách đến lịch liên hệ." : tab === "xong" ? "Chưa xử lý khách nào hôm nay." : "Đã xử lý hết khách trong mục này 👍") + "</div>";
    if (D.wait && tab !== "xong") h += '<div class="meta" style="margin-top:8px">' + D.wait + " khách đã hẹn trả nên hôm nay không cần liên hệ.</div>";
    $("main").innerHTML = h + daysHtml(); bindDays();
  }
  function renderMdv(l) {
    var T = todayN(); $("nav").style.display = "none"; $("pg").style.width = "0"; $("bSend").style.display = "none";
    if (dvSel != null && l.cns[dvSel]) {
      var c = l.cns[dvSel], D = dayList(l, c.c, T, false, false);
      $("title").textContent = c.ten || c.cn;
      $("sub").textContent = c.cn + " · " + wd(T) + " " + ds(T) + " · gọi " + D.call.length + " · nhắn " + D.sms.length + " · chỉ xem";
      var h = '<button class="ghost" id="dvBack" style="margin-top:6px">← Các CNKD của đơn vị</button><div class="seg2"><button data-dt="hn" class="' + (dvTab === "hn" ? "on" : "") + '">Hôm nay</button><button data-dt="tq" class="' + (dvTab === "tq" ? "on" : "") + '">Tổng quan</button></div>';
      if (dvTab === "tq" && mPrev != null) h = previewHtml(l, c.c, false);
      else if (dvTab === "tq") h += overviewHtml(l, c.c, T, false);
      else { var its = D.call.concat(D.sms).map(function (it) { return adapt(l, it); }); h += its.length ? its.map(function (it, k) { return cardHtml(it, k, k + 1, null, true); }).join("") : '<div class="empty">Hôm nay CNKD này không có khách đến lịch liên hệ.</div>'; }
      $("main").innerHTML = h;
      if ($("pvBack")) $("pvBack").onclick = function () { mPrev = null; render(); };
      if ($("dvBack")) $("dvBack").onclick = function () { dvSel = null; mPrev = null; render(); window.scrollTo(0, 0); };
      document.querySelectorAll("[data-dt]").forEach(function (b) { b.onclick = function () { dvTab = b.getAttribute("data-dt"); mPrev = null; render(); }; });
      if (dvTab === "tq" && mPrev == null) bindOverview(l, c.c, T, false);
      return;
    }
    var all = [], tg = 0, tn = 0, tt = 0, tp = 0;
    var rowsH = l.cns.map(function (c, i) {
      var D = dayList(l, c.c, T, false, false), p = 0; c.c.forEach(function (r) { if (paidOf(l, r, kOf(r))) p++; });
      tg += D.call.length; tn += D.sms.length; tt += c.c.length; tp += p;
      var hi = D.call.filter(function (it) { return it.rr >= 70; }).length;
      return '<button data-cn="' + i + '"><span>' + esc(c.ten || c.cn) + '<br><small style="color:var(--muted)">' + esc(c.cn) + " · đã trả " + (c.c.length ? Math.round(p / c.c.length * 100) : 0) + "%</small></span><span>Gọi " + D.call.length + " · Nhắn " + D.sms.length + (hi ? '<br><small style="color:var(--bad)">' + hi + " rủi ro cao</small>" : "") + "</span></button>";
    });
    $("title").textContent = dvName(l.cn);
    $("sub").textContent = wd(T) + " " + ds(T) + " · " + l.cns.length + " CNKD · gọi " + tg + " · nhắn " + tn;
    $("main").innerHTML = '<div class="ov"><div class="kp"><b>' + fmt(tt) + '</b><span>Thuê bao</span></div><div class="kp"><b>' + (tt ? Math.round(tp / tt * 100) : 0) + '%</b><span>Đã trả</span></div><div class="kp"><b>' + fmt(tt - tp) + '</b><span>Còn nợ</span></div></div>' +
      '<div class="days"><h3>Danh sách hôm nay của các CNKD (chỉ xem)</h3>' + rowsH.join("") + "</div>" +
      '<div class="meta" style="margin-top:10px">Số liệu đã trả đến ngày ' + esc(dm(l.ngay)) + (l.upd ? ", cập nhật ngày " + esc(dm(l.upd)) : "") + ". Trưởng đơn vị không thấy kết quả TVV ghi, nên danh sách là theo lịch.</div>" + daysHtml();
    document.querySelectorAll("[data-cn]").forEach(function (b) { b.onclick = function () { dvSel = +b.getAttribute("data-cn"); dvTab = "hn"; mPrev = null; render(); window.scrollTo(0, 0); }; });
    bindDays();
  }
  function metaOf(d) { return { first: d.first, last: d.last, T4: d.T4, K: d.K, hol: d.hol || [], noSun: d.noSun, risk: d.risk, seg: d.seg, segName: d.segName, hl: d.hl || [] }; }
  function putMonth(d, u, o) {
    if (d.kind === "paid") {
      var id0 = u.vt === "tdv" ? "mdv:" + u.ma + "|" + d.ym : "m:" + o.cn + "|" + d.ym, l = st.lists[id0];
      if (!l) throw new Error("Chưa có danh sách tháng " + (d.thang || "") + " trên máy này. Hãy mở file cả tháng trước, rồi mở lại file cập nhật.");
      var ps = u.vt === "tdv" ? [].concat.apply([], (o.cns || []).map(function (x) { return x.paid || []; })) : (o.paid || []), n0 = 0;
      l.paid = l.paid || {}; ps.forEach(function (k) { k = String(k); if (!l.paid[k]) { l.paid[k] = d.ngay; n0++; } });
      if (!l.upd || d.ngay > l.upd) l.upd = d.ngay;
      toast("Cập nhật " + n0 + " khách đã trả"); return id0;
    }
    if (u.vt === "tdv") {
      var id = "mdv:" + u.ma + "|" + d.ym, old = st.lists[id];
      st.lists[id] = { kind: "mdv", ma: u.ma, cn: o.dv, kv: o.kv || d.kv, ngay: d.ngay, ym: d.ym, thang: d.thang, meta: metaOf(d), cns: o.cns || [], paid: old ? old.paid : {}, upd: old && old.upd, res: {}, items: [], opened: Date.now() };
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
  document.querySelectorAll("nav button").forEach(function (b) { b.onclick = function () { tab = b.getAttribute("data-t"); mPrev = null; render(); window.scrollTo(0, 0); }; });
  function render() {
    var l = L();
    document.documentElement.style.setProperty("--hh", $("hd").offsetHeight + "px");
    if (!l) { $("bSend").style.display = ""; $("nav").style.display = "none"; $("title").textContent = "Danh sách khách cần liên hệ"; $("sub").textContent = "Chưa có danh sách"; $("pg").style.width = "0"; $("main").innerHTML = startHtml(); bindDays(); return; }
    $("tTq").style.display = "none";
    if (l.kind === "m") return renderMonth(l);
    if (l.kind === "mdv") return renderMdv(l);
    if (tab === "tq") tab = "goi";
    VIEW = l.items || [];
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
    return '<div class="start"><h2>Hướng dẫn sử dụng</h2><div>Đầu tháng bạn nhận 1 file cả tháng qua Zalo. Mở 1 lần, mỗi ngày app tự cho biết hôm nay cần gọi, cần nhắn khách nào.</div>' +
      "<ol><li>Trong Zalo, bấm vào file <b>…_Thang…xlsx</b> rồi chọn <b>Lưu vào Tệp</b> (iPhone) hoặc <b>Tải về</b> (Android).</li>" +
      "<li>Bấm <b>Mở file</b> bên dưới, chọn file vừa lưu, chọn tên và nhập mã PIN.</li>" +
      "<li>Mỗi ngày mở app, gọi từ trên xuống, bấm kết quả cho từng khách. Mục <b>Tổng quan</b> cho xem toàn bộ thuê bao và lịch các ngày tới.</li>" +
      "<li>Khi điều hành gửi file <b>…_DaTra_…</b>, mở file đó để app bỏ khách đã trả. Cuối ngày hoặc cuối tuần bấm <b>Gửi kết quả</b>.</li></ol>" +
      '<button class="big" onclick="document.getElementById(\'file\').click()">📂 Mở file danh sách</button>' +
      '<div class="meta" style="margin-top:12px">Dữ liệu chỉ lưu trên điện thoại này. App chạy được cả khi không có mạng.</div></div>' + daysHtml();
  }
  function daysHtml() {
    var ids = Object.keys(st.lists).sort(function (a, b) { return st.lists[b].ngay.localeCompare(st.lists[a].ngay); });
    var who = st.me ? '<div class="meta" style="margin:14px 0 4px">Đang dùng tên <b>' + esc(st.myName || st.me) + "</b>" + (st.myName ? " (" + esc(st.me) + ")" : "") + (st.pin ? " · đã lưu mã PIN" : "") + ' · <a href="#" id="chgMe">Đổi người dùng</a></div>' : "";
    if (ids.length < 2 && (ids.length === 0 || ids[0] === st.active)) return who;
    return '<div class="days"><h3>Các danh sách đã mở</h3>' + ids.map(function (id) {
      var l = st.lists[id], d = Object.keys(l.res).length;
      var lab = l.kind === "m" || l.kind === "mdv" ? "cả tháng " + (l.thang || "") : dm(l.ngay);
      return '<button data-day="' + esc(id) + '"><span>' + (id === st.active ? "▶ " : "") + esc(l.kind === "dv" || l.kind === "mdv" ? dvName(l.cn) : l.cn) + " · " + esc(lab) + "</span><span>" + (l.kind === "dv" || l.kind === "mdv" ? l.cns.length + " CNKD" : l.kind === "m" ? fmt(l.c.length) + " TB" : d + "/" + l.items.length) + "</span></button>";
    }).join("") + "</div>" + who;
  }
  function bindDays() {
    var c = $("chgMe"); if (c) c.onclick = function (e) { e.preventDefault(); if (confirm("Đổi người dùng? App quên tên và mã PIN của " + st.me + ", lần mở file tới sẽ hỏi lại.")) { delete st.me; delete st.pin; delete st.role; delete st.myName; save(); render(); } }; document.querySelectorAll("[data-day]").forEach(function (b) { b.onclick = function () { st.active = b.getAttribute("data-day"); save(); tab = "goi"; dvSel = null; mPrev = null; render(); window.scrollTo(0, 0); }; }); }

  $("main").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var cp = b.getAttribute("data-cp");
    if (cp != null) { copy(cp); return; }
    var u = b.getAttribute("data-undo");
    if (u != null) {
      var l = L(), it = VIEW[+u];
      if (l.kind === "m") { var T0 = todayN(); l.res[it.k] = (l.res[it.k] || []).filter(function (x) { return x.d !== T0; }); if (!l.res[it.k].length) delete l.res[it.k]; }
      else delete l.res[it.tb];
      save(); render(); return;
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
  function setRes(it, r) {
    r.t = now(); var l = L();
    if (l.kind === "m") { var T0 = todayN(); r.d = T0; r.how = it.how; r.rr = it.rr; l.res[it.k] = (l.res[it.k] || []).filter(function (x) { return x.d !== T0; }).concat([r]); }
    else l.res[it.tb] = r;
    save(); render(); toast(it.tb + ": " + KQ[r.kq]);
  }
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
    if (l.kind === "dv" || l.kind === "mdv") { toast("Trưởng đơn vị chỉ xem, không gửi kết quả"); return; }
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
