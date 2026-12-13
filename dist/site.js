// A local file preview needs the index filename. Published directory URLs do not.
if (location.protocol === "file:") {
  for (const link of document.querySelectorAll("a[href]")) {
    const target = new URL(link.href);
    if (target.protocol === "file:" && target.pathname.endsWith("/")) {
      target.pathname += "index.html";
      link.href = target.href;
    }
  }
}

// The static navigation remains available when scripting is disabled.
const menuToggle = document.getElementById("menu-toggle");
const mainNav = document.getElementById("primary-nav");
if (menuToggle && mainNav) {
  const smallScreen = window.matchMedia("(max-width: 840px)");
  function setMenu(open) {
    mainNav.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.querySelector(".menu-label").textContent = open ? "Close menu" : "Menu";
  }
  menuToggle.addEventListener("click", () => {
    const opening = menuToggle.getAttribute("aria-expanded") !== "true";
    setMenu(opening);
    // The menu precedes the toggle in desktop tab order.
    if (opening) mainNav.querySelector("a")?.focus({ preventScroll: true });
  });
  document.addEventListener("focusin", event => {
    if (mainNav.classList.contains("open") && !mainNav.contains(event.target) && event.target !== menuToggle) {
      setMenu(false);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mainNav.classList.contains("open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  mainNav.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });
  smallScreen.addEventListener("change", () => setMenu(false));
  document.documentElement.classList.add("nav-ready");
}
