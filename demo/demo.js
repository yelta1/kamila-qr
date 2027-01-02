/* Kamila — демо новой системы. Без сервера: всё хранится в localStorage этого браузера. */
(() => {
  "use strict";

  const LS = "kamila-demo-v1";
  const LS_LANG = "kamila-demo-lang";
  const SS_TABLE = "kamila-demo-table";
  const SS_CART = "kamila-demo-cart";
  const FEE = 12;

  const T = {
    ru: {
      table: "Укажите номер стола", tableSub: "Он написан на табличке на вашем столе", open: "Открыть меню", notFound: "Такого стола нет",
      send: "Отправить заказ", order: "Ваш заказ", sum: "Сумма", fee: "Обслуживание", total: "Итого", myOrder: "Мой заказ",
      sent: "Заказ отправлен", sentSub: "Официант уже видит ваш заказ", acceptedT: "Заказ принят", acceptedSub: "Официант принял заказ, блюда готовятся",
      servedT: "Приятного аппетита!", servedSub: "Всё выдано. Можно дозаказать или попросить счёт",
      stSent: "Отправлен", stAcc: "Официант принял", stSrv: "Выдано",
      callW: "Позвать официанта", bill: "Попросить счёт", more: "Дозаказать", addTo: "Добавить в заказ", soldOut: "Нет в наличии", qty: "Количество",
      thanks: "Спасибо, что были у нас!", closed: "Официант закрыл стол. Ждём вас снова", pay: "Оплата: Kaspi QR · карта · наличные",
      calledW: "Официант скоро подойдёт", calledB: "Официант принесёт счёт", tbl: "Стол", greetNY: "С Новым годом!", greetNZ: "Наурыз құтты болсын!",
      empty: "Корзина пуста", orders: "Заказы стола", newOrder: "Новый заказ"
    },
    kz: {
      table: "Үстел нөмірін көрсетіңіз", tableSub: "Ол үстеліңіздегі тақтайшада жазылған", open: "Мәзірді ашу", notFound: "Мұндай үстел жоқ",
      send: "Тапсырысты жіберу", order: "Сіздің тапсырысыңыз", sum: "Сома", fee: "Қызмет көрсету ақысы", total: "Барлығы", myOrder: "Менің тапсырысым",
      sent: "Тапсырыс жіберілді", sentSub: "Даяшы тапсырысыңызды көріп тұр", acceptedT: "Тапсырыс қабылданды", acceptedSub: "Даяшы қабылдады, тағамдар дайындалуда",
      servedT: "Ас болсын!", servedSub: "Барлығы берілді. Тағы тапсырыс беруге немесе есепшот сұрауға болады",
      stSent: "Жіберілді", stAcc: "Даяшы қабылдады", stSrv: "Берілді",
      callW: "Даяшыны шақыру", bill: "Есепшот сұрау", more: "Тағы тапсырыс", addTo: "Тапсырысқа қосу", soldOut: "Қазір жоқ", qty: "Саны",
      thanks: "Келгеніңізге рахмет!", closed: "Даяшы үстелді жапты. Тағы күтеміз", pay: "Төлем: Kaspi QR · карта · қолма-қол",
      calledW: "Даяшы жақында келеді", calledB: "Даяшы есепшотты әкеледі", tbl: "Үстел", greetNY: "Жаңа жылыңызбен!", greetNZ: "Наурыз құтты болсын!",
      empty: "Себет бос", orders: "Үстел тапсырыстары", newOrder: "Жаңа тапсырыс"
    }
  };

  const DEFAULT_HALLS = [
    { id: "hall", name: "Зал", tables: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
    { id: "terrace", name: "Терраса", tables: ["Т1", "Т2", "Т3", "Т4"] },
    { id: "vip", name: "VIP", tables: ["VIP-1", "VIP-2"] }
  ];

  let BASE = null;   // menu.json
  let S = null;      // state
  let IDX = new Map();
  let lang = localStorage.getItem(LS_LANG) === "kz" ? "kz" : "ru";
  const ui = { section: "kitchen", view: "menu", kp: "", kpErr: "", dish: null, dishVar: 0, dishQty: 1, wHall: "hall", wTable: null, wAdd: false, wDraft: [], wQuery: "", admCat: null, period: 30, day: 1, onlyMine: false, lastNew: -1 };
  let cart = readCart();

  /* ---------- utils ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => Math.round(n).toLocaleString("ru-RU").replace(/\u00a0/g, "\u202f") + "\u00a0₸";
  const t = (k) => (T[lang] && T[lang][k]) || T.ru[k] || k;
  const L = (o) => (o ? o[lang] || o.ru || "" : "");
  const Lru = (o) => (o ? o.ru || "" : "");
  const hm = (ts) => new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const uid = () => Math.random().toString(36).slice(2, 9);

  function readCart() { try { return JSON.parse(sessionStorage.getItem(SS_CART) || "{}"); } catch (e) { return {}; } }
  function saveCart() { try { sessionStorage.setItem(SS_CART, JSON.stringify(cart)); } catch (e) {} }
  function getTable() { try { return sessionStorage.getItem(SS_TABLE); } catch (e) { return null; } }
  function setTable(v) { try { v ? sessionStorage.setItem(SS_TABLE, v) : sessionStorage.removeItem(SS_TABLE); } catch (e) {} }

  function fresh() {
    return { v: 1, menu: JSON.parse(JSON.stringify(BASE)), halls: JSON.parse(JSON.stringify(DEFAULT_HALLS)), theme: "base", orders: [], calls: [], bills: [], closedAt: {}, seq: 0 };
  }
  function load() {
    try { S = JSON.parse(localStorage.getItem(LS)); } catch (e) { S = null; }
    if (!S || !S.menu) S = fresh();
    buildIndex();
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function buildIndex() {
    IDX = new Map();
    for (const s of S.menu.sections) for (const c of s.categories) for (const it of c.items) {
      if (it.variants) it.variants.forEach((v, i) => IDX.set(it.id + "|" + i, { it, v, c, s }));
      else IDX.set(it.id + "|0", { it, v: null, c, s });
    }
  }
  const priceOf = (k) => { const e = IDX.get(k); return e ? (e.v ? e.v.price : e.it.price) : 0; };
  const nameOf = (k, ru) => { const e = IDX.get(k); if (!e) return "?"; const f = ru ? Lru : L; return f(e.it.name) + (e.v ? " · " + f(e.v.label) : ""); };
  const availOf = (k) => { const e = IDX.get(k); return e && e.it.available !== false; };
  const allTables = () => S.halls.flatMap((h) => h.tables.map((tb) => ({ tb, hall: h })));
  const hallOf = (tb) => { const f = allTables().find((x) => x.tb === tb); return f ? f.hall : null; };
  const activeOrders = (tb) => S.orders.filter((o) => o.table === tb && o.status !== "closed");
  const linesSum = (lines) => lines.reduce((a, l) => a + l.price * l.qty, 0);
  const feeOf = (sum) => Math.round(sum * FEE / 100);
  function tableStatus(tb) {
    const os = activeOrders(tb);
    if (!os.length) return "free";
    if (os.some((o) => o.status === "new")) return "new";
    if (os.some((o) => o.status === "accepted")) return "accepted";
    return "served";
  }
  function toast(msg) {
    const d = document.createElement("div"); d.className = "toast"; d.textContent = msg; document.body.append(d);
    setTimeout(() => d.remove(), 2200);
  }
  let actx = null;
  function beep() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine"; o.frequency.value = 880; g.gain.value = 0.12;
      o.connect(g); g.connect(actx.destination); o.start(); o.frequency.setValueAtTime(1175, actx.currentTime + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.35); o.stop(actx.currentTime + 0.36);
    } catch (e) {}
  }

  /* ---------- routing ---------- */
  function parseHash() {
    const h = location.hash.replace(/^#/, "") || "home";
    const [path, query] = h.split("?");
    const parts = path.split("/").map(decodeURIComponent);
    const q = new URLSearchParams(query || "");
    return { parts, q };
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }

  function render() {
    const { parts, q } = parseHash();
    const page = parts[0];
    if (page === "guest" && q.get("t")) {
      const tb = q.get("t");
      if (hallOf(tb)) { setTable(tb); ui.view = "menu"; }
      history.replaceState(null, "", "#guest");
    }
    renderBar(page);
    stopSnow();
    if (page === "guest") renderGuest();
    else if (page === "waiter") { ui.wTable = parts[1] || null; renderWaiter(); }
    else if (page === "admin") renderAdmin(parts[1] || "menu");
    else if (page === "stats") renderStats();
    else renderHome();
  }

  function renderBar(page) {
    const newCnt = S.orders.filter((o) => o.status === "new").length + S.calls.filter((c) => !c.done).length;
    const a = (h, label, on, extra = "") => `<a href="${h}" class="${on ? "on" : ""}">${label}${extra}</a>`;
    $("#demobar").innerHTML = `<div class="demobar__in"><span class="tag">ДЕМО</span>
      ${a("#home", "Начало", page === "home")}
      ${a("#guest", "Гость", page === "guest")}
      ${a("#waiter", "Официант", page === "waiter", newCnt ? `<span class="dot">${newCnt}</span>` : "")}
      ${a("#admin/menu", "Админ", page === "admin")}
      ${a("#stats", "Аналитика", page === "stats")}</div>`;
  }

  /* ---------- home ---------- */
  function renderHome() {
    $("#app").innerHTML = `<section class="home"><div class="home__in">
      <img class="logo" src="img/logo.png" alt="Kamila resto bar">
      <h1>Меню <i>2.0</i> — демо</h1>
      <p class="lead">Попробуйте новую систему за гостя, официанта, администратора и владельца. Все экраны переключаются в чёрной полосе сверху.</p>
      <div class="roles">
        <a class="role" href="#guest"><b>Гость</b><span>Выбрать стол, собрать заказ и отправить его официанту</span></a>
        <a class="role" href="#waiter"><b>Официант</b><span>Увидеть новый заказ, принять, выдать и закрыть стол</span></a>
        <a class="role" href="#admin/menu"><b>Администратор</b><span>Цены, стоп-лист, столы и QR-коды, праздничное оформление</span></a>
        <a class="role" href="#stats"><b>Владелец</b><span>Выручка, популярные блюда по дням недели, доход столов</span></a>
      </div>
      <div class="steps"><h3>Попробуйте так</h3><ol>
        <li>Откройте «Гость», выберите стол 12 и отправьте заказ.</li>
        <li>Перейдите в «Официант»: заказ уже на столе 12. Примите его, отметьте «Выдано».</li>
        <li>Вернитесь в «Гость»: статус заказа изменился. Нажмите «Попросить счёт».</li>
        <li>У официанта закройте стол, затем откройте «Аналитика»: продажа уже в отчётах.</li>
        <li>В «Админ» выключите блюдо или включите тему Наурыза и посмотрите меню гостя.</li>
      </ol></div>
      <p class="note">Это демо без сервера: все данные хранятся только в этом браузере. Гостя и официанта удобно открыть в двух вкладках на одном устройстве, и они синхронизируются между собой. В рабочей версии заказы будут приходить официанту на его телефон.</p>
      <p class="note"><button class="linkbtn" data-act="reset">Сбросить демо</button></p>
    </div></section>`;
  }

  /* ---------- guest ---------- */
  function guestTheme() { return S.theme === "nauryz" ? "theme-nauryz" : S.theme === "ny" ? "theme-ny" : ""; }
  function renderGuest() {
    const tb = getTable();
    const theme = guestTheme();
    let body = "";
    if (!tb || !hallOf(tb)) body = guestTablePick();
    else if (ui.view === "status") body = guestStatus(tb);
    else body = guestMenu(tb);
    $("#app").innerHTML = `<section class="guest ${theme}">${S.theme === "ny" ? '<canvas id="snow"></canvas>' : ""}<div class="g-in">${body}</div></section>`;
    if (S.theme === "ny") startSnow();
  }
  function gTop(tb) {
    return `<div class="g-top"><img src="img/logo.png" alt="Kamila">
      <div class="right"><div class="lang"><button class="${lang === "ru" ? "on" : ""}" data-act="lang" data-v="ru">RU</button><button class="${lang === "kz" ? "on" : ""}" data-act="lang" data-v="kz">KZ</button></div>
      ${tb ? `<button class="pill" data-act="tchange">${esc(t("tbl"))} ${esc(tb)}</button>` : ""}</div></div>`;
  }
  function guestTablePick() {
    const nonNum = S.halls.filter((h) => h.tables.some((x) => !/^\d+$/.test(x)));
    return `${gTop(null)}<div class="tablepick">
      <h1>${esc(t("table"))}</h1><p>${esc(t("tableSub"))}</p>
      <div class="display">${esc(ui.kp || "—")}</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-act="kp" data-v="${n}">${n}</button>`).join("")}
        <button data-act="kp" data-v="back" aria-label="Стереть">⌫</button><button data-act="kp" data-v="0">0</button><button data-act="kp" data-v="ok" aria-label="Готово">✓</button></div>
      ${nonNum.length ? `<div class="hallpick">${nonNum.flatMap((h) => h.tables.filter((x) => !/^\d+$/.test(x))).map((x) => `<button data-act="kpset" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}
      <div class="err">${esc(ui.kpErr)}</div>
      <button class="bigbtn" data-act="kp" data-v="ok">${esc(t("open"))}</button>
    </div>`;
  }
  function guestMenu(tb) {
    const sec = S.menu.sections.find((s) => s.id === ui.section) || S.menu.sections[0];
    const greet = S.theme === "ny" ? t("greetNY") : S.theme === "nauryz" ? t("greetNZ") : "";
    const cnt = Object.values(cart).reduce((a, b) => a + b, 0);
    const sum = Object.entries(cart).reduce((a, [k, q]) => a + priceOf(k) * q, 0);
    const act = activeOrders(tb).length;
    const cats = sec.categories.map((c) => {
      const head = c.img ? `<div class="banner"><img src="${esc(c.img)}" alt="" loading="lazy"><h2>${esc(L(c.title))}</h2></div>` : `<div class="plain"><h2>${esc(L(c.title))}</h2></div>`;
      const items = c.items.map((it) => {
        const off = it.available === false;
        const pr = it.variants ? it.variants.map((v) => money(v.price)).join(" / ") : money(it.price);
        let ctl;
        if (off) ctl = `<span class="soldout">${esc(t("soldOut"))}</span>`;
        else if (it.variants) ctl = `<button class="add" data-act="dish" data-v="${esc(it.id)}" aria-label="${esc(t("addTo"))}">+</button>`;
        else ctl = stepper(it.id + "|0");
        return `<li class="item ${off ? "off" : ""}"><div class="txt" data-act="dish" data-v="${esc(it.id)}"><div class="nm">${esc(L(it.name))}</div>${it.desc ? `<div class="ds">${esc(L(it.desc))}</div>` : ""}</div><span class="pr">${pr}</span>${ctl}</li>`;
      }).join("");
      return `<section class="cat" id="c-${esc(c.id)}">${head}<ul class="items">${items}</ul></section>`;
    }).join("");
    const bar = cnt ? `<button class="cartbar" data-act="cart"><span class="c">${cnt}</span><span class="l">${esc(t("send"))}</span><span>${money(sum)}</span></button>`
      : act ? `<button class="cartbar alt" data-act="status"><span class="l">${esc(t("myOrder"))}</span><span>→</span></button>` : "";
    return `${gTop(tb)}${greet ? `<div class="greet">${esc(greet)}</div>` : ""}
      <div class="g-bar"><div class="tabs">${S.menu.sections.map((s) => `<button class="${s.id === sec.id ? "on" : ""}" data-act="sec" data-v="${s.id}">${esc(L(s.title))}</button>`).join("")}</div>
      <div class="chips">${sec.categories.map((c) => `<button class="chip" data-act="chip" data-v="${esc(c.id)}">${esc(L(c.title))}</button>`).join("")}</div></div>
      ${cats}${bar}`;
  }
  function stepper(k) {
    const q = cart[k] || 0;
    if (!q) return `<button class="add" data-act="inc" data-v="${esc(k)}" aria-label="${esc(t("addTo"))}">+</button>`;
    return `<span class="stp"><button data-act="dec" data-v="${esc(k)}" aria-label="−1">−</button><output>${q}</output><button data-act="inc" data-v="${esc(k)}" aria-label="+1">+</button></span>`;
  }
  function guestStatus(tb) {
    const os = activeOrders(tb);
    if (!os.length) {
      const closed = S.closedAt[tb];
      return `${gTop(tb)}<div class="status-wrap"><div class="okc">✓</div><h1>${esc(closed ? t("thanks") : t("empty"))}</h1><p class="sub">${closed ? esc(t("closed")) : ""}</p>
        <button class="bigbtn" data-act="menu">${esc(t("open"))}</button></div>`;
    }
    const st = tableStatus(tb);
    const title = st === "new" ? t("sent") : st === "accepted" ? t("acceptedT") : t("servedT");
    const sub = st === "new" ? t("sentSub") : st === "accepted" ? t("acceptedSub") : t("servedSub");
    const blocks = os.map((o, i) => {
      const d = (ok, label, time) => `<div class="${ok ? "done" : ""}"><i></i>${esc(label)}${time ? " · " + hm(time) : ""}</div>`;
      return `<div class="card-d"><h4>${esc(t("order"))} №${o.no} · ${hm(o.createdAt)}</h4>
        <div class="trk">${d(true, t("stSent"), o.createdAt)}${d(o.status !== "new", t("stAcc"), o.acceptedAt)}${d(o.status === "served", t("stSrv"), o.servedAt)}</div>
        <div class="ol" style="margin-top:10px">${o.lines.map((l) => `<div><span>${esc(nameOf(l.key))} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join("")}</div></div>`;
    }).join("");
    const sum = os.reduce((a, o) => a + linesSum(o.lines), 0);
    const callW = S.calls.some((c) => c.table === tb && !c.done && c.type === "waiter");
    const callB = S.calls.some((c) => c.table === tb && !c.done && c.type === "bill");
    return `${gTop(tb)}<div class="status-wrap"><div class="okc">✓</div><h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p>${blocks}
      <div class="card-d"><div class="tot" style="padding:0"><div><span>${esc(t("sum"))}</span><span>${money(sum)}</span></div><div><span>${esc(t("fee"))} ${FEE}%</span><span>${money(feeOf(sum))}</span></div><div class="g"><span>${esc(t("total"))}</span><span>${money(sum + feeOf(sum))}</span></div></div></div>
      <div class="svc"><button class="${callW ? "sent" : ""}" data-act="call" data-v="waiter">${esc(callW ? t("calledW") : t("callW"))}</button><button class="${callB ? "sent" : ""}" data-act="call" data-v="bill">${esc(callB ? t("calledB") : t("bill"))}</button></div>
      <p class="sub" style="font-size:12.5px;margin-top:10px;text-align:center">${esc(t("pay"))}</p>
      <button class="bigbtn" data-act="menu">${esc(t("more"))}</button></div>`;
  }
  function openCart() {
    const keys = Object.keys(cart).filter((k) => cart[k] > 0);
    const sum = keys.reduce((a, k) => a + priceOf(k) * cart[k], 0);
    layer(`<div class="sheet ${S.theme === "nauryz" ? "nz" : ""}"><div class="sheet__bg" data-act="close"></div><div class="sheet__panel"><div class="grip"></div>
      <button class="x" data-act="close" aria-label="Закрыть">✕</button><h3>${esc(t("order"))} · ${esc(t("tbl"))} ${esc(getTable())}</h3>
      ${keys.length ? `<ul class="lines">${keys.map((k) => `<li><span class="t">${esc(nameOf(k))}<small>${money(priceOf(k))} × ${cart[k]}</small></span>${stepper(k)}</li>`).join("")}</ul>
      <div class="tot"><div><span>${esc(t("sum"))}</span><span>${money(sum)}</span></div><div><span>${esc(t("fee"))} ${FEE}%</span><span>${money(feeOf(sum))}</span></div><div class="g"><span>${esc(t("total"))}</span><span>${money(sum + feeOf(sum))}</span></div></div>
      <button class="bigbtn" data-act="send">${esc(t("send"))}</button>` : `<p style="color:var(--muted);padding:20px 0">${esc(t("empty"))}</p>`}
    </div></div>`);
  }
  function openDish(id) {
    const e = [...IDX.values()].find((x) => x.it.id === id); if (!e) return;
    const it = e.it, off = it.available === false;
    ui.dish = id;
    if (ui.dishVar >= (it.variants ? it.variants.length : 1)) ui.dishVar = 0;
    const img = e.c.img ? `<div class="dish-img"><img src="${esc(e.c.img)}" alt=""></div>` : "";
    const price = it.variants ? it.variants[ui.dishVar].price : it.price;
    layer(`<div class="sheet ${S.theme === "nauryz" ? "nz" : ""}"><div class="sheet__bg" data-act="close"></div><div class="sheet__panel dish">${img}
      <button class="x" data-act="close" aria-label="Закрыть" style="position:relative;z-index:2">✕</button>
      <h3>${esc(L(it.name))}</h3><div class="kz">${esc(lang === "ru" ? it.name.kz : it.name.ru)}</div>
      ${it.desc ? `<p class="ds">${esc(L(it.desc))}</p>` : ""}
      ${it.variants ? `<div class="sizes">${it.variants.map((v, i) => `<button class="${i === ui.dishVar ? "on" : ""}" data-act="dvar" data-v="${i}">${esc(L(v.label))}<b>${money(v.price)}</b></button>`).join("")}</div>` : ""}
      ${off ? `<p class="soldout" style="display:inline-block;margin-top:14px">${esc(t("soldOut"))}</p>` : `
      <div class="qty"><span>${esc(t("qty"))}</span><span class="stp"><button data-act="dq" data-v="-1">−</button><output>${ui.dishQty}</output><button data-act="dq" data-v="1">+</button></span></div>
      <button class="bigbtn" data-act="dadd">${esc(t("addTo"))} · ${money(price * ui.dishQty)}</button>`}
    </div></div>`);
  }
  function layer(html) { const first = !$("#layer").innerHTML; $("#layer").innerHTML = html; if (first) { const sh = $("#layer .sheet"); if (sh) sh.classList.add("anim"); } }
  function closeLayer() { $("#layer").innerHTML = ""; ui.dish = null; }

  /* ---------- waiter ---------- */
  function renderWaiter() {
    const calls = S.calls.filter((c) => !c.done);
    const newCnt = S.orders.filter((o) => o.status === "new").length + calls.length;
    if (ui.lastNew >= 0 && newCnt > ui.lastNew) beep();
    ui.lastNew = newCnt;
    if (ui.wTable) return renderWaiterTable(ui.wTable, calls);
    const hall = S.halls.find((h) => h.id === ui.wHall) || S.halls[0];
    const callsHtml = calls.length ? `<div class="calls">${calls.map((c) => `<div class="call"><span>Стол ${esc(c.table)}: ${c.type === "bill" ? "просит счёт" : "зовёт официанта"} · ${hm(c.at)}</span><button data-act="calldone" data-v="${c.id}">Иду</button></div>`).join("")}</div>` : "";
    const cards = hall.tables.map((tb) => {
      const st = tableStatus(tb), os = activeOrders(tb);
      const sum = os.reduce((a, o) => a + linesSum(o.lines), 0);
      const label = { new: "Новый заказ", accepted: "Ждёт блюда", served: "Гости едят", free: "Свободен" }[st];
      const nb = os.filter((o) => o.status === "new").length + calls.filter((c) => c.table === tb).length;
      return `<button class="tb ${st}" data-act="wt" data-v="${esc(tb)}"><b>${esc(tb)}</b><span class="st">${label}</span>${sum ? `<div class="mt">${money(sum)}</div>` : ""}${nb ? `<span class="bd">${nb}</span>` : ""}</button>`;
    }).join("");
    $("#app").innerHTML = `<section class="staff"><div class="s-in">
      <div class="s-head"><h1>Мои столы</h1><div class="who">Официант: Айдана<br>смена с 16:00</div></div>
      <div class="seg">${S.halls.map((h) => { const n = h.tables.filter((tb) => tableStatus(tb) === "new").length; return `<button class="${h.id === hall.id ? "on" : ""}" data-act="whall" data-v="${h.id}">${esc(h.name)}${n ? " · " + n : ""}</button>`; }).join("")}</div>
      ${callsHtml}<div class="tgrid">${cards}</div>
      ${S.orders.length ? "" : `<p class="empty">Заказов пока нет. Откройте «Гость» в чёрной полосе сверху и отправьте заказ, он появится здесь.</p>`}
    </div></section>`;
  }
  function renderWaiterTable(tb, calls) {
    const os = activeOrders(tb);
    const sum = os.reduce((a, o) => a + linesSum(o.lines), 0);
    const tcalls = calls.filter((c) => c.table === tb);
    const ordHtml = os.map((o) => {
      const editable = o.status === "new";
      const lines = o.lines.map((l) => `<div class="l"><span>${esc(nameOf(l.key, true))}</span>${editable ? `<span class="stp"><button data-act="odec" data-o="${o.id}" data-v="${esc(l.key)}">−</button><output>${l.qty}</output><button data-act="oinc" data-o="${o.id}" data-v="${esc(l.key)}">+</button></span>` : `<span>× ${l.qty}</span>`}<span style="min-width:74px;text-align:right">${money(l.price * l.qty)}</span></div>`).join("");
      const tag = { new: ["new", "Новый"], accepted: ["accepted", "Принят"], served: ["served", "Выдано"] }[o.status];
      const btn = o.status === "new" ? `<div class="btns"><button class="btn navy grow" data-act="acc" data-v="${o.id}">Принять</button></div>` : o.status === "accepted" ? `<div class="btns"><button class="btn line grow" data-act="srv" data-v="${o.id}">Отметить «Выдано»</button></div>` : "";
      return `<div class="ord"><div class="h"><b>Заказ №${o.no} · ${hm(o.createdAt)}</b><span class="tag ${tag[0]}">${tag[1]}</span></div><div style="font-size:12px;color:var(--ink-muted);margin-bottom:4px">${o.by === "waiter" ? "добавил официант" : "отправил гость"}</div>${lines}${btn}</div>`;
    }).join("");
    const picks = ui.wAdd ? (() => {
      const qy = ui.wQuery.trim().toLowerCase();
      const list = [...IDX.entries()].filter(([k, e]) => e.it.available !== false && (!qy || nameOf(k, true).toLowerCase().includes(qy))).slice(0, 40);
      const draft = ui.wDraft.length ? `<div class="ord"><div class="h"><b>Новый заказ от официанта</b></div>${ui.wDraft.map((l) => `<div class="l"><span>${esc(nameOf(l.key, true))}</span><span>× ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join("")}<div class="btns"><button class="btn line" data-act="wcancel">Отмена</button><button class="btn navy grow" data-act="wsave">Добавить на стол</button></div></div>` : "";
      return `<input class="addsearch" id="wq" placeholder="Найти блюдо: лагман, чай, пицца…" value="${esc(ui.wQuery)}">
        <div class="picklist">${list.map(([k]) => `<button data-act="wpick" data-v="${esc(k)}"><span>${esc(nameOf(k, true))}</span><span>${money(priceOf(k))}</span></button>`).join("")}</div>${draft}`;
    })() : `<div class="btns"><button class="btn line grow" data-act="wadd">+ Добавить заказ за гостя</button></div>`;
    $("#app").innerHTML = `<section class="staff"><div class="s-in" style="max-width:640px">
      <button class="back" data-act="wback">← Все столы</button>
      <div class="s-head"><h1>Стол ${esc(tb)}</h1><div class="who">${esc((hallOf(tb) || {}).name || "")}${os.length ? "<br>открыт " + hm(os[os.length - 1].createdAt) : ""}</div></div>
      ${tcalls.map((c) => `<div class="call" style="margin-top:12px"><span>${c.type === "bill" ? "Гость просит счёт" : "Гость зовёт официанта"} · ${hm(c.at)}</span><button data-act="calldone" data-v="${c.id}">Иду</button></div>`).join("")}
      ${ordHtml || `<p class="empty">Стол свободен</p>`}
      ${picks}
      ${os.length ? `<div class="wsum"><div><span>Сумма</span><span>${money(sum)}</span></div><div><span>Обслуживание ${FEE}%</span><span>${money(feeOf(sum))}</span></div><div class="g"><span>К оплате</span><span>${money(sum + feeOf(sum))}</span></div>
        <div class="btns"><button class="btn gold grow" data-act="tclose" data-v="${esc(tb)}">Гость рассчитался — закрыть стол</button></div></div>` : ""}
    </div></section>`;
    const q = $("#wq");
    if (q) { q.addEventListener("input", () => { ui.wQuery = q.value; const pos = q.selectionStart; renderWaiter(); const n = $("#wq"); n.focus(); n.setSelectionRange(pos, pos); }); }
  }

  /* ---------- admin ---------- */
  function renderAdmin(tab) {
    const nav = [["menu", "Меню и стоп-лист"], ["tables", "Столы и QR"], ["theme", "Оформление"], ["orders", "Заказы"]];
    let panel = "";
    if (tab === "tables") panel = admTables();
    else if (tab === "theme") panel = admTheme();
    else if (tab === "orders") panel = admOrders();
    else panel = admMenu();
    $("#app").innerHTML = `<section class="staff"><div class="s-in"><div class="adm">
      <nav class="side"><div class="br"><img src="img/logo.png" alt="">Kamila</div>${nav.map(([id, n]) => `<a href="#admin/${id}" class="${id === tab ? "on" : ""}">${n}</a>`).join("")}<a href="#stats">Аналитика</a></nav>
      <div class="panel">${panel}</div></div></div></section>`;
    bindAdminInputs();
  }
  function admMenu() {
    const cats = S.menu.sections.flatMap((s) => s.categories.map((c) => ({ s, c })));
    if (!ui.admCat || !cats.some((x) => x.c.id === ui.admCat)) ui.admCat = "east";
    const cur = cats.find((x) => x.c.id === ui.admCat) || cats[0];
    const stop = cats.reduce((a, x) => a + x.c.items.filter((i) => i.available === false).length, 0);
    const rows = cur.c.items.map((it) => {
      const off = it.available === false;
      const price = it.variants ? `<span style="font-size:12px;color:var(--ink-muted)">${it.variants.map((v) => money(v.price)).join(" / ")}</span>` : `<input class="price" data-price="${esc(it.id)}" inputmode="numeric" value="${it.price}">`;
      return `<div class="row"><div class="nm">${esc(it.name.ru)}${off ? '<span class="stopl">Стоп-лист</span>' : ""}<small>${esc(it.name.kz)}</small></div>${price}<button class="sw ${off ? "" : "on"}" data-act="avail" data-v="${esc(it.id)}" aria-label="В наличии"></button></div>`;
    }).join("");
    return `<div class="ph"><h2>Меню</h2><span style="font-size:13px;color:var(--ink-muted)">В стоп-листе: ${stop}</span></div>
      <div class="ph"><select class="catsel" id="catsel">${S.menu.sections.map((s) => `<optgroup label="${esc(s.title.ru)}">${s.categories.map((c) => `<option value="${esc(c.id)}" ${c.id === cur.c.id ? "selected" : ""}>${esc(c.title.ru)} (${c.items.length})</option>`).join("")}</optgroup>`).join("")}</select></div>
      <div class="box"><div class="row hd"><span>Позиция</span><span>Цена, ₸</span><span>Есть</span></div>${rows}</div>
      <form class="form" id="addform"><label>Название (рус)<input name="ru" required placeholder="Например, Лагман жареный"></label><label>Название (каз)<input name="kz" placeholder="Қуырылған лағман"></label><label>Цена, ₸<input name="price" required inputmode="numeric" placeholder="2500"></label><button class="btn navy" type="submit">Добавить</button></form>
      <p style="font-size:12.5px;color:var(--ink-muted);margin-top:10px">Цена сохраняется, когда вы уходите из поля. Откройте «Гость», чтобы увидеть изменения в меню.</p>`;
  }
  function admTables() {
    return `<div class="ph"><h2>Столы и QR-коды</h2></div><div class="halls">${S.halls.map((h) => `<div class="hall"><h3>${esc(h.name)}</h3>
      <div class="tchips">${h.tables.map((tb) => `<span class="tchip">${esc(tb)} <button class="qrb" data-act="qr" data-v="${esc(tb)}">QR</button><button data-act="tdel" data-h="${h.id}" data-v="${esc(tb)}" aria-label="Удалить стол ${esc(tb)}">✕</button></span>`).join("")}</div>
      <div class="addt"><input id="nt-${h.id}" placeholder="Номер стола"><button class="btn line" data-act="tadd" data-v="${h.id}">+ Стол</button></div></div>`).join("")}</div>
      <p style="font-size:12.5px;color:var(--ink-muted);margin-top:10px">QR-код стола сразу открывает меню с номером этого стола. Старые QR-коды без номера спрашивают стол у гостя.</p>`;
  }
  function admTheme() {
    const th = [["base", "Kamila", "Обычный стиль", "Каждый день"], ["ny", "С Новым годом!", "Снег и гирлянда", "По расписанию: 25 декабря — 10 января"], ["nauryz", "Наурыз құтты болсын!", "Весенний стиль", "По расписанию: 20 — 24 марта"]];
    return `<div class="ph"><h2>Праздничное оформление</h2></div><div class="themes">${th.map(([id, title, sub, sc]) => `<button class="th ${S.theme === id ? "on" : ""}" data-act="theme" data-v="${id}"><div class="pv ${id}"><b>${esc(title)}</b><small>${esc(sub)}</small></div><div class="r"><span>${id === "base" ? "Обычный" : id === "ny" ? "Новый год" : "Наурыз"}</span><span class="sw ${S.theme === id ? "on" : ""}"></span></div><div class="sc">${esc(sc)}</div></button>`).join("")}</div>
      <p style="font-size:12.5px;color:var(--ink-muted);margin-top:10px">Нажмите на тему и откройте «Гость». В рабочей версии тема будет включаться и выключаться по расписанию сама.</p>`;
  }
  function admOrders() {
    const act = S.orders.filter((o) => o.status !== "closed").slice().reverse();
    const bills = S.bills.slice().reverse();
    const stName = { new: "Новый", accepted: "Принят", served: "Выдано" };
    return `<div class="ph"><h2>Заказы</h2></div>
      <h3 style="font-size:20px;margin:6px 0 8px">Открытые</h3>
      <div class="box hist">${act.length ? `<div class="hrow hd"><span>Время</span><span>Стол</span><span>Состав</span><span>Статус</span></div>` + act.map((o) => `<div class="hrow"><span>${hm(o.createdAt)}</span><span>${esc(o.table)}</span><span class="items-s">${esc(o.lines.map((l) => nameOf(l.key, true) + " × " + l.qty).join(", "))}</span><span>${stName[o.status]}</span></div>`).join("") : `<p class="empty">Открытых заказов нет</p>`}</div>
      <h3 style="font-size:20px;margin:18px 0 8px">Закрытые столы</h3>
      <div class="box hist">${bills.length ? `<div class="hrow hd"><span>Закрыт</span><span>Стол</span><span>Состав</span><span>Сумма</span></div>` + bills.map((b) => `<div class="hrow"><span>${hm(b.closedAt)}</span><span>${esc(b.table)}</span><span class="items-s">${esc(b.lines.map((l) => l.name + " × " + l.qty).join(", "))}</span><span>${money(b.total)}</span></div>`).join("") : `<p class="empty">Пока нет. Закройте стол у официанта, и он появится здесь и в аналитике.</p>`}</div>`;
  }
  function bindAdminInputs() {
    const sel = $("#catsel"); if (sel) sel.addEventListener("change", () => { ui.admCat = sel.value; render(); });
    document.querySelectorAll("input[data-price]").forEach((inp) => inp.addEventListener("change", () => {
      const v = parseInt(inp.value.replace(/\D/g, ""), 10);
      const e = [...IDX.values()].find((x) => x.it.id === inp.dataset.price);
      if (e && v > 0) { e.it.price = v; save(); buildIndex(); toast(`Цена «${e.it.name.ru}»: ${money(v)}`); render(); }
    }));
    const f = $("#addform"); if (f) f.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(f); const ru = String(fd.get("ru")).trim(); const price = parseInt(String(fd.get("price")).replace(/\D/g, ""), 10);
      if (!ru || !(price > 0)) return;
      const cat = S.menu.sections.flatMap((s) => s.categories).find((c) => c.id === ui.admCat);
      cat.items.push({ id: `${cat.id}-d${uid()}`, name: { ru, kz: String(fd.get("kz")).trim() || ru }, price });
      save(); buildIndex(); toast(`Добавлено: ${ru}`); render();
    });
  }
  function qrSvg(text) {
    if (typeof qrcode !== "function") return `<p style="color:#5b6180">QR-код не загрузился (нет интернета)</p>`;
    const q = qrcode(0, "M"); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true });
  }

  /* ---------- analytics ---------- */
  let DEMO_BILLS = null;
  function demoBills() {
    if (DEMO_BILLS) return DEMO_BILLS;
    let seed = 20270102;
    const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const want = [["east", 5], ["soups", 3], ["salads", 3], ["pizza", 2], ["shashlik", 2], ["traditional", 1], ["rolls", 1], ["pasta", 1], ["tea", 3], ["lemonades", 2], ["soft", 1.5], ["bakery", 1.5], ["europe", 1], ["company", .15]];
    const byCat = {};
    for (const [k, e] of IDX) { if (e.it.available === false) continue; (byCat[e.c.id] = byCat[e.c.id] || []).push(k); }
    const pool = []; for (const [c, w] of want) if (byCat[c]) for (let i = 0; i < Math.round(w * 10); i++) pool.push(c);
    const dayMult = [1.25, 0.8, 0.75, 0.85, 0.95, 1.45, 1.6]; // Вс..Сб
    const hours = [[12, 14, 0.25], [15, 17, 0.15], [18, 20, 0.35], [21, 23, 0.25]];
    const tables = allTables().map((x) => x.tb);
    const out = []; const now = new Date(); now.setHours(0, 0, 0, 0);
    for (let d = 180; d >= 1; d--) {
      const day = new Date(now.getTime() - d * 86400000); const wd = day.getDay();
      const n = Math.round(16 * dayMult[wd] * (0.85 + rnd() * 0.3));
      for (let i = 0; i < n; i++) {
        let r = rnd(), hr = 19; for (const [a, b, w] of hours) { if (r < w) { hr = a + Math.floor(rnd() * (b - a + 1)); break; } r -= w; }
        const ts = day.getTime() + hr * 3600000 + Math.floor(rnd() * 3600000);
        const k = 2 + Math.floor(rnd() * 4); const lines = [];
        for (let j = 0; j < k; j++) {
          let cat = pick(pool);
          if (wd === 1 && rnd() < 0.35) cat = pick(["soups", "east"]);
          const key = pick(byCat[cat]); const ex = lines.find((l) => l.key === key);
          if (ex) ex.qty++; else lines.push({ key, name: nameOf(key, true), price: priceOf(key), qty: 1 });
        }
        const sum = linesSum(lines);
        out.push({ table: pick(tables), closedAt: ts, lines, sum, fee: feeOf(sum), total: sum + feeOf(sum), demo: true });
      }
    }
    return (DEMO_BILLS = out);
  }
  function renderStats() {
    const since = Date.now() - ui.period * 86400000;
    const src = (ui.onlyMine ? [] : demoBills()).concat(S.bills).filter((b) => b.closedAt >= since);
    const rev = src.reduce((a, b) => a + b.total, 0);
    const cnt = src.length; const avg = cnt ? rev / cnt : 0;
    const items = src.reduce((a, b) => a + b.lines.reduce((x, l) => x + l.qty, 0), 0);
    const WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"]; const order = [1, 2, 3, 4, 5, 6, 0];
    const byWd = [0, 0, 0, 0, 0, 0, 0]; src.forEach((b) => { byWd[new Date(b.closedAt).getDay()] += b.total; });
    const maxWd = Math.max(1, ...byWd);
    const top = {}; src.forEach((b) => b.lines.forEach((l) => { top[l.name] = (top[l.name] || 0) + l.qty; }));
    const topArr = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 7); const topMax = topArr.length ? topArr[0][1] : 1;
    const dTop = {}; src.filter((b) => new Date(b.closedAt).getDay() === ui.day).forEach((b) => b.lines.forEach((l) => { dTop[l.name] = (dTop[l.name] || 0) + l.qty; }));
    const dArr = Object.entries(dTop).sort((a, b) => b[1] - a[1]).slice(0, 5); const dMax = dArr.length ? dArr[0][1] : 1;
    const weeks = Math.max(1, ui.period / 7);
    const byT = {}; src.forEach((b) => { byT[b.table] = (byT[b.table] || 0) + b.total; });
    const tArr = Object.entries(byT).sort((a, b) => b[1] - a[1]).slice(0, 8); const tMax = tArr.length ? tArr[0][1] : 1;
    const buckets = [[12, 15, "12–15"], [15, 18, "15–18"], [18, 21, "18–21"], [21, 24, "21–00"]];
    const heat = buckets.map(() => [0, 0, 0, 0, 0, 0, 0]);
    src.forEach((b) => { const d = new Date(b.closedAt); const h = d.getHours(); const bi = buckets.findIndex(([a, z]) => h >= a && h < z); if (bi >= 0) heat[bi][d.getDay()]++; });
    const hMax = Math.max(1, ...heat.flat());
    const shade = (v) => { const r = v / hMax; return r > .8 ? "#1b2350" : r > .6 ? "#5a6294" : r > .4 ? "#c9a960" : r > .2 ? "#e0d4b4" : "#f1ece0"; };
    const short = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " млн" : Math.round(n / 1000) + " тыс";
    const mine = S.bills.length;
    $("#app").innerHTML = `<section class="staff"><div class="s-in">
      <div class="ph"><h2 style="font-size:32px">Аналитика</h2><span class="demo-flag">${ui.onlyMine ? "Только заказы из демо" : "Демо-данные + ваши заказы"}</span></div>
      <div class="seg">${[[7, "Неделя"], [30, "Месяц"], [180, "6 месяцев"]].map(([p, n]) => `<button class="${ui.period === p ? "on" : ""}" data-act="period" data-v="${p}">${n}</button>`).join("")}
        <button class="${ui.onlyMine ? "on" : ""}" data-act="mine">Только мои тестовые (${mine})</button></div>
      <div class="kpis"><div class="kpi"><span>Выручка</span><b>${money(rev)}</b></div><div class="kpi"><span>Чеков</span><b>${cnt.toLocaleString("ru-RU")}</b></div><div class="kpi"><span>Средний чек</span><b>${money(avg)}</b></div><div class="kpi"><span>Продано позиций</span><b>${items.toLocaleString("ru-RU")}</b></div></div>
      ${cnt ? `<div class="g2"><div class="cardw"><h4>Выручка по дням недели</h4><div class="bars">${order.map((d) => `<div class="b ${byWd[d] === maxWd ? "hi" : ""}"><em>${byWd[d] ? short(byWd[d]) : ""}</em><i style="height:${Math.round(byWd[d] / maxWd * 100)}%"></i><span>${WD[d]}</span></div>`).join("")}</div></div>
        <div class="cardw toplist"><h4>Топ блюд</h4>${topArr.map(([n, q], i) => `<div class="r"><em>${i + 1}</em><span>${esc(n)}</span><span class="bw"><i style="width:${Math.round(q / topMax * 100)}%"></i></span><b>${q}</b></div>`).join("")}</div></div>
      <div class="g2"><div class="cardw toplist navy"><h4><span>Что берут по дням — для заготовок</span><span class="daysel">${order.map((d) => `<button class="${ui.day === d ? "on" : ""}" data-act="day" data-v="${d}">${WD[d]}</button>`).join("")}</span></h4>
          ${dArr.length ? dArr.map(([n, q], i) => `<div class="r"><em>${i + 1}</em><span>${esc(n)}</span><span class="bw"><i style="width:${Math.round(q / dMax * 100)}%"></i></span><b>~${Math.max(1, Math.round(q / weeks))}</b></div>`).join("") + `<p style="font-size:12px;color:var(--ink-muted);margin:8px 0 0">Цифра справа — сколько порций в среднем уходит за один такой день.</p>` : `<p class="empty">Нет продаж в этот день</p>`}</div>
        <div class="cardw toplist navy wide"><h4>Выручка по столам</h4>${tArr.map(([n, v]) => `<div class="r"><em></em><span>Стол ${esc(n)}</span><span class="bw"><i style="width:${Math.round(v / tMax * 100)}%"></i></span><b>${short(v)}</b></div>`).join("")}</div></div>
      <div class="cardw" style="margin-top:10px"><h4>Когда заказывают: день недели × время</h4><div class="heat"><span class="hd2"></span>${order.map((d) => `<span class="hd2">${WD[d]}</span>`).join("")}${buckets.map((b, bi) => `<span class="lb">${b[2]}</span>${order.map((d) => `<span title="${heat[bi][d]} чеков" style="background:${shade(heat[bi][d])}"></span>`).join("")}`).join("")}</div></div>`
        : `<p class="empty">Пока нет закрытых столов за этот период. Закройте стол у официанта, и продажа появится здесь.</p>`}
    </div></section>`;
  }

  /* ---------- snow ---------- */
  let snowRaf = null;
  function stopSnow() { if (snowRaf) cancelAnimationFrame(snowRaf); snowRaf = null; }
  function startSnow() {
    const cv = $("#snow"); if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d"); const dpr = Math.min(devicePixelRatio || 1, 2);
    let w, h, fl;
    const size = () => { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fl = Array.from({ length: Math.min(70, Math.round(w * h / 11000)) }, () => mk(true)); };
    const mk = (any) => { const r = Math.random() * 2.2 + .6; return { x: Math.random() * w, y: any ? Math.random() * h : -5, r, s: r * .35 + .25, a: Math.random() * 6.28, o: Math.random() * .5 + .3 }; };
    const fr = () => { ctx.clearRect(0, 0, w, h); for (const f of fl) { f.y += f.s; f.a += .01; f.x += Math.sin(f.a) * .3; if (f.y > h + 5) Object.assign(f, mk(false)); ctx.globalAlpha = f.o; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fillStyle = "#fff"; ctx.fill(); } snowRaf = requestAnimationFrame(fr); };
    size(); fr();
  }

  /* ---------- actions ---------- */
  function newOrder(tb, lines, by) {
    S.seq += 1;
    const o = { id: uid(), no: S.seq, table: tb, lines, status: by === "waiter" ? "accepted" : "new", by, createdAt: Date.now() };
    if (by === "waiter") o.acceptedAt = o.createdAt;
    S.orders.push(o); delete S.closedAt[tb];
    return o;
  }
  const findOrder = (id) => S.orders.find((o) => o.id === id);

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-act]"); if (!el) return;
    const act = el.dataset.act, v = el.dataset.v;
    if (actx === null) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = false; } }
    switch (act) {
      case "reset":
        if (confirm("Сбросить демо? Все тестовые заказы и изменения меню удалятся.")) { localStorage.removeItem(LS); sessionStorage.clear(); cart = {}; DEMO_BILLS = null; load(); go("#home"); }
        return;
      case "lang": lang = v; localStorage.setItem(LS_LANG, v); render(); return;
      case "kp": {
        if (v === "back") ui.kp = ui.kp.slice(0, -1);
        else if (v === "ok") { if (hallOf(ui.kp)) { setTable(ui.kp); ui.kp = ""; ui.kpErr = ""; ui.view = "menu"; } else ui.kpErr = t("notFound"); }
        else if (ui.kp.length < 3) { ui.kp += v; ui.kpErr = ""; }
        render(); return;
      }
      case "kpset": ui.kp = v; ui.kpErr = ""; render(); return;
      case "tchange": setTable(null); ui.kp = ""; render(); return;
      case "sec": ui.section = v; render(); window.scrollTo({ top: 0 }); return;
      case "chip": { const c = document.getElementById("c-" + v); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      case "inc": if (!availOf(v)) return; cart[v] = Math.min(99, (cart[v] || 0) + 1); saveCart(); if ($("#layer").innerHTML && !ui.dish) openCart(); render(); return;
      case "dec": cart[v] = (cart[v] || 0) - 1; if (cart[v] <= 0) delete cart[v]; saveCart(); if ($("#layer").innerHTML && !ui.dish) { Object.keys(cart).length ? openCart() : closeLayer(); } render(); return;
      case "dish": ui.dishVar = 0; ui.dishQty = 1; openDish(v); return;
      case "dvar": ui.dishVar = +v; openDish(ui.dish); return;
      case "dq": ui.dishQty = Math.max(1, Math.min(20, ui.dishQty + +v)); openDish(ui.dish); return;
      case "dadd": { const k = ui.dish + "|" + ui.dishVar; cart[k] = (cart[k] || 0) + ui.dishQty; saveCart(); closeLayer(); render(); return; }
      case "cart": openCart(); return;
      case "close": closeLayer(); return;
      case "send": {
        const tb = getTable(); const keys = Object.keys(cart).filter((k) => cart[k] > 0 && availOf(k)); if (!tb || !keys.length) return;
        newOrder(tb, keys.map((k) => ({ key: k, price: priceOf(k), qty: cart[k] })), "guest");
        cart = {}; saveCart(); save(); closeLayer(); ui.view = "status"; render(); window.scrollTo({ top: 0 }); return;
      }
      case "status": ui.view = "status"; render(); window.scrollTo({ top: 0 }); return;
      case "menu": ui.view = "menu"; render(); window.scrollTo({ top: 0 }); return;
      case "call": {
        const tb = getTable(); if (!tb) return;
        if (!S.calls.some((c) => c.table === tb && !c.done && c.type === v)) { S.calls.push({ id: uid(), table: tb, type: v, at: Date.now(), done: false }); save(); toast(v === "bill" ? t("calledB") : t("calledW")); }
        render(); return;
      }
      case "whall": ui.wHall = v; render(); return;
      case "wt": ui.wAdd = false; ui.wDraft = []; ui.wQuery = ""; go("#waiter/" + encodeURIComponent(v)); return;
      case "wback": ui.wAdd = false; ui.wDraft = []; go("#waiter"); return;
      case "calldone": { const c = S.calls.find((x) => x.id === v); if (c) { c.done = true; save(); } render(); return; }
      case "acc": { const o = findOrder(v); if (o) { o.status = "accepted"; o.acceptedAt = Date.now(); save(); } render(); return; }
      case "srv": { const o = findOrder(v); if (o) { o.status = "served"; o.servedAt = Date.now(); save(); } render(); return; }
      case "oinc": case "odec": {
        const o = findOrder(el.dataset.o); if (!o || o.status !== "new") return;
        const l = o.lines.find((x) => x.key === v); if (!l) return;
        l.qty += act === "oinc" ? 1 : -1; o.lines = o.lines.filter((x) => x.qty > 0);
        if (!o.lines.length) S.orders = S.orders.filter((x) => x !== o);
        save(); render(); return;
      }
      case "wadd": ui.wAdd = true; render(); return;
      case "wpick": { const ex = ui.wDraft.find((l) => l.key === v); if (ex) ex.qty++; else ui.wDraft.push({ key: v, price: priceOf(v), qty: 1 }); render(); return; }
      case "wcancel": ui.wAdd = false; ui.wDraft = []; ui.wQuery = ""; render(); return;
      case "wsave": if (ui.wDraft.length) { newOrder(ui.wTable, ui.wDraft, "waiter"); save(); } ui.wAdd = false; ui.wDraft = []; ui.wQuery = ""; render(); return;
      case "tclose": {
        const tb = v; const os = activeOrders(tb); if (!os.length) return;
        const merged = []; os.forEach((o) => o.lines.forEach((l) => { const ex = merged.find((m) => m.key === l.key); if (ex) ex.qty += l.qty; else merged.push({ key: l.key, name: nameOf(l.key, true), price: l.price, qty: l.qty }); }));
        const sum = linesSum(merged);
        S.bills.push({ id: uid(), table: tb, closedAt: Date.now(), lines: merged, sum, fee: feeOf(sum), total: sum + feeOf(sum) });
        os.forEach((o) => { o.status = "closed"; });
        S.calls.forEach((c) => { if (c.table === tb) c.done = true; });
        S.closedAt[tb] = Date.now(); save(); toast(`Стол ${tb} закрыт · ${money(sum + feeOf(sum))}`); go("#waiter"); return;
      }
      case "avail": { const e = [...IDX.values()].find((x) => x.it.id === v); if (e) { if (e.it.available === false) delete e.it.available; else e.it.available = false; save(); buildIndex(); toast(e.it.available === false ? `«${e.it.name.ru}» в стоп-листе` : `«${e.it.name.ru}» снова в меню`); } render(); return; }
      case "tadd": {
        const inp = document.getElementById("nt-" + v); const name = (inp && inp.value || "").trim(); if (!name) return;
        if (hallOf(name)) { toast("Такой стол уже есть"); return; }
        S.halls.find((h) => h.id === v).tables.push(name); save(); DEMO_BILLS = null; render(); return;
      }
      case "tdel": {
        if (activeOrders(v).length) { toast("На столе есть открытые заказы"); return; }
        const h = S.halls.find((x) => x.id === el.dataset.h); h.tables = h.tables.filter((x) => x !== v); save(); render(); return;
      }
      case "qr": {
        const url = location.origin + location.pathname + "#guest?t=" + encodeURIComponent(v);
        layer(`<div class="sheet qrmodal"><div class="sheet__bg" data-act="close"></div><div class="sheet__panel"><div class="grip"></div><button class="x" data-act="close" aria-label="Закрыть" style="background:#eee">✕</button>
          <h3 style="color:var(--ink);text-align:left">Табличка для стола ${esc(v)}</h3>
          <div class="plate"><small>СТОЛ</small><b>${esc(v)}</b><div class="q">${qrSvg(url)}</div><p>Отсканируйте, чтобы открыть меню и сделать заказ</p></div>
          <div class="urlline">${esc(url)}</div>
          <p style="font-size:13px;color:var(--ink-muted)">Наведите камеру телефона на код: откроется меню гостя уже с этим столом. В рабочей версии здесь будет кнопка «Скачать для печати».</p></div></div>`);
        return;
      }
      case "theme": S.theme = v; save(); toast(v === "base" ? "Включён обычный стиль" : v === "ny" ? "Включён Новый год" : "Включён Наурыз"); render(); return;
      case "period": ui.period = +v; render(); return;
      case "mine": ui.onlyMine = !ui.onlyMine; render(); return;
      case "day": ui.day = +v; render(); return;
    }
  });

  window.addEventListener("hashchange", () => { closeLayer(); render(); });
  window.addEventListener("storage", (e) => {
    if (e.key !== LS) return;
    load();
    const typing = document.activeElement && /INPUT|SELECT/.test(document.activeElement.tagName);
    if (!typing && !ui.dish && !$("#layer").innerHTML) render(); else renderBar(parseHash().parts[0]);
  });

  fetch("data/menu.json", { cache: "no-cache" }).then((r) => r.json()).then((m) => {
    BASE = m; BASE.settings = Object.assign({}, BASE.settings, { newYear: false });
    load(); render();
  }).catch(() => { $("#app").innerHTML = `<p style="padding:40px;text-align:center">Не удалось загрузить меню. Обновите страницу.</p>`; });
})();
