/* CAMPUS CONNECT - shared behaviour: navbar, footer, theme, toast, buttons */
const PAGES = [
  ["index.html", "Home"], ["notes.html", "Notes"], ["assignments.html", "Assignments"],
  ["chat.html", "Chat"], ["store.html", "Store"], ["community.html", "Community"]
];

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}

function setTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  try { localStorage.setItem("cc-theme", mode); } catch (e) {}
  const b = document.getElementById("themeBtn");
  if (b) b.innerHTML = mode === "dark" ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}

function buildLayout() {
  const current = location.pathname.split("/").pop() || "index.html";
  const links = PAGES.map(p => `<a href="${p[0]}" class="${p[0] === current ? "active" : ""}">${p[1]}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
    <header class="nav"><div class="container">
      <a href="index.html" class="logo"><i class="fa-solid fa-graduation-cap"></i>Campus Connect</a>
      <nav class="nav-links" id="navLinks">${links}</nav>
      <div class="nav-actions">
        <button class="icon-btn" id="themeBtn" aria-label="Toggle dark mode"></button>
        <a class="icon-btn" href="notifications.html" aria-label="Notifications" style="display:grid;place-items:center"><i class="fa-solid fa-bell"></i><span class="badge">4</span></a>
        <a class="icon-btn" href="store.html#cart" aria-label="Cart" style="display:grid;place-items:center"><i class="fa-solid fa-cart-shopping"></i><span class="badge" id="cartCount">0</span></a>
        <a class="btn btn-primary btn-sm" href="login.html">Log in</a>
        <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
      </div></div></header>`);
  document.body.insertAdjacentHTML("beforeend", `
    <footer><div class="container">
      <div class="foot">
        <div><div class="logo" style="color:#fff"><i class="fa-solid fa-graduation-cap"></i>Campus Connect</div>
          <p style="max-width:280px;margin-top:10px;font-size:.9rem">Study, share, chat and shop, all in one place for college students.</p></div>
        <div><strong>Learn</strong><a href="notes.html">Notes</a><a href="assignments.html">Assignments</a></div>
        <div><strong>Connect</strong><a href="chat.html">Chat</a><a href="community.html">Community</a></div>
        <div><strong>Account</strong><a href="login.html">Log in</a><a href="profile.html">Profile</a><a href="admin/index.html">Admin</a></div>
      </div>
      <p class="copy">&copy; 2026 Campus Connect. Built for students.</p></div></footer>
    <div id="toast" role="status"></div>`);

  setTheme(document.documentElement.getAttribute("data-theme") || "light");
  document.getElementById("themeBtn").onclick = () =>
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  document.getElementById("menuBtn").onclick = () => document.getElementById("navLinks").classList.toggle("open");

  // Smooth fade between pages
  document.querySelectorAll("a[href$='.html']").forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); document.body.classList.add("leaving");
    setTimeout(() => (location.href = a.getAttribute("href")), 180);
  }));
}

// Apply saved theme before the page paints
try { document.documentElement.setAttribute("data-theme", localStorage.getItem("cc-theme") || "light"); } catch (e) {}

/* ---------- Home page sections ---------- */
let cart = 0;
function renderHome() {
  const $ = id => document.getElementById(id);
  if (!$("announceList")) return; // not the home page

  $("announceList").innerHTML = DATA.announcements.map(a => `
    <div class="item"><div class="ico"><i class="fa-solid ${a.icon}"></i></div>
      <div><h4>${a.title}</h4><span class="meta">${a.type} &bull; ${a.date}</span></div></div>`).join("");

  $("todayList").innerHTML = DATA.assignments.slice(0, 3).map(a => `
    <div class="today-row"><i class="fa-solid fa-list-check"></i><div><strong>${a.subject}</strong><small>${a.due}</small></div></div>`).join("");

  $("assignList").innerHTML = DATA.assignments.map(a => {
    const cls = a.status === "Done" ? "ok" : a.status === "Pending" ? "warn" : "";
    return `<div class="item"><div class="ico"><i class="fa-solid fa-file-pen"></i></div>
      <div style="flex:1"><h4>${a.title}</h4><span class="meta">${a.due}</span></div><span class="tag ${cls}">${a.status}</span></div>`;
  }).join("");

  const noteCard = n => `
    <article class="card"><span class="tag">${n.subject} &bull; Sem ${n.sem}</span>
      <h3 style="font-size:1.05rem;margin:12px 0 6px">${n.title}</h3>
      <p class="meta">By ${n.by} &bull; ${n.type}</p>
      <div class="card-foot"><div>
        <button class="act like"><i class="fa-regular fa-heart"></i> <span>${n.likes}</span></button>
        <button class="act mark"><i class="fa-regular fa-bookmark"></i></button></div>
        <a class="btn btn-primary btn-sm" href="notes.html"><i class="fa-solid fa-download"></i> Get</a></div></article>`;
  $("recentNotes").innerHTML = DATA.notes.map(noteCard).join("");
  $("popularNotes").innerHTML = [...DATA.notes].sort((a, b) => b.downloads - a.downloads).slice(0, 3).map(n => `
    <div class="item"><div class="ico"><i class="fa-solid fa-fire"></i></div>
      <div style="flex:1"><h4>${n.title}</h4><span class="meta">${n.downloads} downloads</span></div></div>`).join("");

  $("productList").innerHTML = DATA.products.map(p => `
    <article class="card"><div class="pimg" style="background:${p.color}"><i class="fa-solid ${p.icon}"></i></div>
      <span class="tag">${p.cat}</span><h3 style="font-size:1rem;margin:10px 0">${p.name}</h3>
      <div class="card-foot"><span class="price">&#8377;${p.price}<s>&#8377;${p.old}</s></span>
        <button class="btn btn-primary btn-sm add"><i class="fa-solid fa-cart-plus"></i> Add</button></div></article>`).join("");

  $("postList").innerHTML = DATA.posts.map(p => `
    <article class="card"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">
      <div class="avatar">${p.name[0]}</div><div><strong>${p.name}</strong><div class="meta">${p.time}</div></div></div>
      <p style="font-size:.95rem">${p.text}</p>
      <div class="card-foot"><div><button class="act like"><i class="fa-regular fa-heart"></i> <span>${p.likes}</span></button>
        <a class="act" href="community.html"><i class="fa-regular fa-comment"></i> ${p.comments}</a></div>
        <a class="link" href="community.html">Join in</a></div></article>`).join("");

  // Working buttons: like, bookmark, add to cart
  document.addEventListener("click", e => {
    const like = e.target.closest(".like"), mark = e.target.closest(".mark"), add = e.target.closest(".add");
    if (like) {
      const on = like.classList.toggle("on"), s = like.querySelector("span"), i = like.querySelector("i");
      s.textContent = +s.textContent + (on ? 1 : -1);
      i.className = on ? "fa-solid fa-heart" : "fa-regular fa-heart";
    }
    if (mark) {
      const on = mark.classList.toggle("on");
      mark.querySelector("i").className = on ? "fa-solid fa-bookmark" : "fa-regular fa-bookmark";
      toast(on ? "Saved to bookmarks" : "Removed from bookmarks");
    }
    if (add) { cart++; document.getElementById("cartCount").textContent = cart; toast("Added to cart"); }
  });
}

document.addEventListener("DOMContentLoaded", () => { buildLayout(); renderHome(); });