// The wall: hover clips, search, and the "Get the app" jump
{
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(max-width: 620px), (any-hover: none)");
  let mouse = false; // a real mouse overrides what the browser claims
  const scrolling = () => !mouse && touch.matches;
  const tiles = [...document.querySelectorAll(".tile")];

  const play = (a) => {
    if (!a.dataset.clip || calm || a.querySelector("video")) return;
    const v = document.createElement("video");
    v.muted = v.loop = v.playsInline = true;
    v.src = a.dataset.clip;
    v.onplaying = () => a.classList.add("live");
    a.append(v); // after the icon, so it paints above it
    v.play().catch(() => {});
  };
  const stop = (a) => {
    const v = a.querySelector("video");
    a.classList.remove("live");
    if (v) { v.pause(); v.removeAttribute("src"); v.load(); v.remove(); }
  };

  // Without hover, the clips play on the tiles crossing the middle of the screen
  const middle = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!scrolling()) return;
    e.target.classList.toggle("on", e.isIntersecting);
    e.isIntersecting ? play(e.target) : stop(e.target);
  }), { rootMargin: "-48% 0px -48% 0px" });

  tiles.forEach((a) => {
    // Go by the pointer in use: touch-and-pen laptops can report "no hover" even with a mouse
    const leave = () => a.classList.contains("on") || stop(a);
    a.onpointerenter = (e) => e.pointerType === "touch" || play(a);
    a.onpointerleave = (e) => e.pointerType === "touch" || leave();
    a.onfocus = () => play(a);
    a.onblur = leave;
    middle.observe(a);
  });

  const reset = () => {
    tiles.forEach((a) => { stop(a); a.classList.remove("on"); middle.unobserve(a); middle.observe(a); });
  };
  touch.addEventListener("change", reset);
  const sawMouse = (e) => {
    if (e.pointerType !== "mouse") return;
    removeEventListener("pointermove", sawMouse);
    mouse = true;
    reset();
    const under = e.target.closest?.(".tile");
    if (under) play(under);
  };
  addEventListener("pointermove", sawMouse);

  const feed = document.querySelector("[data-feed]");
  if (feed && !calm) {
    new IntersectionObserver(([e]) => e.isIntersecting ? feed.play().catch(() => {}) : feed.pause()).observe(feed);
  }

  // "Get the app" and "More games" open a popup; without scripts they stay store links
  const dialog = document.getElementById("app-dialog");
  if (dialog?.showModal) {
    const clip = dialog.querySelector("video");
    const open = () => {
      dialog.showModal();
      sessionStorage.setItem("app-shown", "1");
      if (!calm) clip.play().catch(() => {});
    };
    document.querySelectorAll("[data-get-app]").forEach((link) => link.addEventListener("click", (event) => {
      event.preventDefault();
      open();
    }));
    // On phones it also opens by itself, once per visit: after two minutes on the site,
    // and only for someone who has scrolled or played
    const WAIT = 2 * 60 * 1000;
    const store = sessionStorage;
    const arrived = !document.referrer.startsWith(location.origin + "/")
      && performance.getEntriesByType("navigation")[0]?.type !== "back_forward";
    if (arrived) ["app-shown", "engaged", "visit-start"].forEach((k) => store.removeItem(k));
    if (!store.getItem("visit-start")) store.setItem("visit-start", Date.now());
    const left = () => WAIT - (Date.now() - store.getItem("visit-start"));
    const phone = matchMedia("(max-width: 620px)");
    const running = () => {
      const game = document.querySelector(".stage iframe");
      return !!game && game.getBoundingClientRect().bottom > 0; // never cover a game that is on screen
    };
    const offer = () => {
      if (!phone.matches || dialog.open || store.getItem("app-shown")) return;
      if (!store.getItem("engaged") || left() > 0 || running()) return;
      open();
    };
    addEventListener("scroll", () => {
      if (scrollY > 500) store.setItem("engaged", "1");
      offer();
    }, { passive: true });
    document.querySelector(".player")?.addEventListener("click", () => {
      if (document.querySelector(".stage iframe")) store.setItem("engaged", "1");
    });
    setTimeout(offer, Math.max(left(), 0));
    dialog.addEventListener("close", () => clip.pause());
    // the close button, or a click on the dimmed page around the card
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
    });
  }

  const grid = document.getElementById("grid");
  if (grid) {
    const box = document.getElementById("q");
    const more = document.getElementById("more");
    const none = document.getElementById("none");
    const big = new Set(tiles.filter((t) => t.classList.contains("big")));

    // make "More games" fill the last row, whatever the number of columns
    const fit = () => {
      if (more.hidden) return;
      more.style.gridColumn = "auto"; // a wider span would add columns after a resize
      const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
      const left = (columns - (tiles.length + 3 * big.size) % columns) % columns;
      more.style.gridColumn = `span ${left || columns}`;
      more.style.minHeight = left ? "" : "90px";
    };
    const filter = () => {
      const q = box.value.trim().toLowerCase();
      let hits = 0;
      tiles.forEach((t) => {
        t.hidden = !t.dataset.name.includes(q);
        t.classList.toggle("big", !q && big.has(t));
        if (!t.hidden) hits++;
      });
      more.hidden = !!q;
      none.hidden = hits > 0;
      fit();
    };
    box.addEventListener("input", filter);
    box.form.addEventListener("submit", (e) => e.preventDefault());
    box.value = new URLSearchParams(location.search).get("q") ?? box.value;
    new ResizeObserver(fit).observe(grid);
    filter();
  }
}
