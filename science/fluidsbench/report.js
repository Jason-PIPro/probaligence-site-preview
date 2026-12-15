/* FluidsBench report page: opens the closed parts a link points into, and opens every part for print.
   The page reads complete without this script: every part stays reachable by its summary. */
(function () {
  "use strict";
  var root = document.querySelector(".fb");
  if (!root) { return; }

  function openFor(id) {
    if (!id) { return null; }
    var el = document.getElementById(id);
    if (!el || !root.contains(el)) { return null; }
    for (var node = el; node && node !== root; node = node.parentNode) {
      if (node.tagName === "DETAILS" && !node.open) { node.open = true; }
    }
    return el;
  }

  function idOf(hash) {
    if (!hash || hash.charAt(0) !== "#") { return ""; }
    try { return decodeURIComponent(hash.slice(1)); } catch (e) { return hash.slice(1); }
  }

  root.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
    if (!a) { return; }
    openFor(idOf(a.getAttribute("href")));
    var menu = a.closest("details.fb-toc-m");
    if (menu) { menu.open = false; }
  });

  window.addEventListener("hashchange", function () { openFor(idOf(location.hash)); });

  // the sticky bar's list (below 1100 px) also closes on Escape, back to its summary, and on a click
  // outside it
  var menu = root.querySelector("details.fb-toc-m");
  if (menu) {
    menu.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && menu.open) {
        menu.open = false;
        var sum = menu.querySelector("summary");
        if (sum) { sum.focus(); }
      }
    });
    document.addEventListener("click", function (ev) {
      if (menu.open && !menu.contains(ev.target)) { menu.open = false; }
    });
  }

  if (location.hash) {
    var target = openFor(idOf(location.hash));
    if (target) { target.scrollIntoView(); }
  }

  // a table wider than its box shows a scroll cue and a fade on the cut edge until it is scrolled to the end
  var blocks = root.querySelectorAll(".fb-tblock");
  function cue(block) {
    var box = block.querySelector(".fb-twrap");
    if (!box || !box.clientWidth) { return; }
    var scrolls = box.scrollWidth > box.clientWidth + 2;
    block.classList.toggle("fb-scrolls", scrolls);
    block.classList.toggle("fb-end", scrolls && box.scrollLeft + box.clientWidth >= box.scrollWidth - 2);
  }
  function cueAll() { for (var i = 0; i < blocks.length; i++) { cue(blocks[i]); } }
  for (var b = 0; b < blocks.length; b++) {
    (function (block) {
      var box = block.querySelector(".fb-twrap");
      if (box) { box.addEventListener("scroll", function () { cue(block); }, { passive: true }); }
    }(blocks[b]));
  }
  var pending = 0;
  window.addEventListener("resize", function () {
    if (pending) { return; }
    pending = window.requestAnimationFrame(function () { pending = 0; cueAll(); });
  });
  root.addEventListener("toggle", function () { cueAll(); }, true);
  cueAll();

  // the side navigator (1100 px and wider) marks the link of the section in view with aria-current
  var sideLinks = root.querySelectorAll(".fb-side a[href^='#']");
  var byId = {};
  var watched = [];
  for (var s = 0; s < sideLinks.length; s++) {
    var sid = idOf(sideLinks[s].getAttribute("href"));
    var sec = sid && document.getElementById(sid);
    if (sec) { byId[sid] = sideLinks[s]; watched.push(sec); }
  }
  function mark(id) {
    for (var k in byId) {
      if (Object.prototype.hasOwnProperty.call(byId, k)) {
        if (k === id) { byId[k].setAttribute("aria-current", "true"); } else { byId[k].removeAttribute("aria-current"); }
      }
    }
  }
  function current() {
    // the last watched section whose top has passed a line 30 percent down the screen
    var line = window.innerHeight * 0.3, id = "";
    for (var w = 0; w < watched.length; w++) {
      if (watched[w].getBoundingClientRect().top <= line) { id = watched[w].id; }
    }
    mark(id);
  }

  // the floating back-to-top link (1100 px and wider, in the side column; below 1100 px the CSS hides
  // it and the sticky bar's link takes its place): hidden in the hero, and hidden while it would stand
  // over a table that is really shown. A table inside a closed card still returns a box in Chrome, so
  // boxes inside a closed details and boxes of zero size do not count (visual QA of version 4, point 3).
  var topBtn = root.querySelector(".fb-totop-btn");
  var hero = root.querySelector(".fb-hero");
  var boxes = root.querySelectorAll(".fb-twrap, .fb-ntbox");
  var footer = document.querySelector(".site-footer");
  function overlaps(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
  function shown(el) {
    if (!el.offsetParent) { return false; }
    var d = el.parentNode && el.parentNode.closest ? el.parentNode.closest("details") : null;
    for (; d; d = d.parentNode && d.parentNode.closest ? d.parentNode.closest("details") : null) {
      if (!d.open) { return false; }
    }
    return true;
  }
  function placeTop() {
    // a fixed element has no offsetParent, so the hidden state below 1100 px is read from its display
    if (!topBtn || window.getComputedStyle(topBtn).display === "none") { return; }
    var hide = hero ? hero.getBoundingClientRect().bottom > 0 : window.scrollY < 400;
    if (!hide) {
      var r = topBtn.getBoundingClientRect();
      // hidden once the site footer reaches it, so it never stands over the footer's own links
      if (footer && footer.getBoundingClientRect().top < r.bottom) { hide = true; }
      for (var i = 0; i < boxes.length && !hide; i++) {
        var b2 = boxes[i].getBoundingClientRect();
        if (b2.width && b2.height && shown(boxes[i]) && overlaps(r, b2)) { hide = true; }
      }
    }
    if (hide && document.activeElement === topBtn) { hide = false; }
    topBtn.classList.toggle("fb-hide", hide);
  }
  var ticking = 0;
  function onScroll() {
    if (ticking) { return; }
    ticking = window.requestAnimationFrame(function () { ticking = 0; current(); placeTop(); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  root.addEventListener("toggle", onScroll, true);
  var toTops = root.querySelectorAll(".fb-totop-btn, .fb-bar-top");
  for (var tt = 0; tt < toTops.length; tt++) {
    toTops[tt].addEventListener("click", function () {
      if (hero) { hero.setAttribute("tabindex", "-1"); hero.focus({ preventScroll: true }); }
    });
  }
  current();
  placeTop();

  // print: the page's own parts show in their final state. The site's scrollfx.js hides figures until
  // they scroll into view (inline opacity, dash offset, scale, clip) and has no print handling; any such
  // inline state inside the report is cleared before printing (visual check of version 3, point 1).
  function settle() {
    var els = root.querySelectorAll("[style]");
    for (var i = 0; i < els.length; i++) {
      var st = els[i].style;
      if (st.opacity === "0") { st.opacity = ""; }
      if (st.strokeDashoffset && st.strokeDashoffset !== "0" && st.strokeDashoffset !== "0px") {
        st.strokeDashoffset = "0"; st.strokeDasharray = "none";
      }
      if (st.transform && st.transform.indexOf("scale") === 0) { st.transform = "none"; }
      if (st.clipPath && st.clipPath.indexOf("100%") !== -1) { st.clipPath = ""; }
      if (st.webkitClipPath && st.webkitClipPath.indexOf("100%") !== -1) { st.webkitClipPath = ""; }
    }
  }

  var openedForPrint = [];
  window.addEventListener("beforeprint", function () {
    var all = root.querySelectorAll("details");
    openedForPrint = [];
    for (var i = 0; i < all.length; i++) {
      if (!all[i].open) { all[i].open = true; openedForPrint.push(all[i]); }
    }
    settle();
  });
  window.addEventListener("afterprint", function () {
    for (var i = 0; i < openedForPrint.length; i++) { openedForPrint[i].open = false; }
    openedForPrint = [];
  });
}());
