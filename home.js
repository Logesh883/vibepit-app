// The homepage's two working parts. The board: a small model of VibePit's Home, where you answer the
// Claude that needs you. The looks: the same screen in each, wiped over by the logo's chevron.
(() => {
  const $ = (s) => document.querySelector(s), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const GLIDE = "cubic-bezier(.22, 1, .36, 1)";

  // ---------- the board
  const START = [
    {id: "l", mark: "L", hue: "#43a35a", title: "Add a due date to statements", project: "ledger-api", state: "you", last: "Wants to run a command.",
      ask: "May I run <code>npx prisma migrate dev</code>? It adds the column to your local database.", yes: ["Yes", "No"], then: ["Adding the column.", "Working without the command."]},
    {id: "s", mark: "S", hue: "#8d6bd6", title: "Preview an invoice", project: "studio", state: "on", last: "Running the tests."},
    {id: "a", mark: "A", hue: "#cf5a8a", title: "Fix the basket total", project: "atlas-web", state: "ok", last: "The basket and the payment now show the same total."},
    {id: "f", mark: "F", hue: "#b98142", title: "Choose where photos go", project: "field-notes", state: "on", last: "Comparing three ways to store them."},
  ];
  const WORD = {you: "Needs you", on: "Working", ok: "Ready"}, ORDER = {you: 0, on: 1, ok: 2};
  const list = $("#lanes"), say = $("#wallSay"), again = $("#again");
  let lanes = [], run = 0;

  function headline() {
    const of = (s) => lanes.filter((l) => l.state === s).map((l) => l.project);
    const you = of("you"), on = of("on");
    const text = you.length ? `Claude <em class="you">needs you</em> in ${you[0]}`
      : on.length ? `Claude is <em class="on">working</em> in ${on.join(" and ")}` : `All four are <em class="ok">ready</em>`;
    if (say.innerHTML !== text) say.innerHTML = text;
  }
  function draw(first) {
    const was = new Map([...list.children].map((el) => [el.dataset.id, el.getBoundingClientRect().top]));
    const held = document.activeElement?.closest?.("#lanes") ? document.activeElement : null;
    for (const l of [...lanes].sort((a, b) => ORDER[a.state] - ORDER[b.state])) {
      let el = list.querySelector(`[data-id="${l.id}"]`);
      if (!el) {
        el = Object.assign(document.createElement("li"), {innerHTML: `<span class="mono" aria-hidden="true">${l.mark}</span><span><b>${l.title}</b><small>${l.project}</small></span><span class="last"></span><span class="st"></span><div class="q" hidden></div><i class="won" aria-hidden="true"></i>`});
        el.dataset.id = l.id; el.style.setProperty("--c", l.hue);
      }
      el.className = `lane ${l.state}`;
      el.querySelector(".last").textContent = l.last; el.querySelector(".st").textContent = WORD[l.state];
      const q = el.querySelector(".q"), open = l.state === "you";
      if (open && q.hidden) q.innerHTML = `<p>${l.ask}</p><div>${l.yes.map((y, i) => `<button type="button" class="btn${i ? " line" : ""}" data-pick="${i}">${y}</button>`).join("")}</div>`;
      q.hidden = !open;
      list.append(el);
    }
    if (held && !held.isConnected) again.focus();
    headline();
    if (first || calm.matches) return;
    for (const el of list.children) {  // each glides from where it was
      const by = was.get(el.dataset.id) - el.getBoundingClientRect().top;
      if (by) el.animate([{transform: `translateY(${by}px)`}, {transform: "none"}], {duration: 620, easing: GLIDE});
    }
  }
  const lane = (id) => lanes.find((l) => l.id === id);
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  function done(id, last) {  // finished: the chequered flag crosses its lane
    Object.assign(lane(id), {state: "ok", last});
    draw();
    if (!calm.matches) list.querySelector(`[data-id="${id}"] .won`).animate(
      [{clipPath: "polygon(-30% 0, -12% 0, 0% 100%, -18% 100%)", opacity: .9}, {clipPath: "polygon(100% 0, 118% 0, 130% 100%, 112% 100%)", opacity: .9}], {duration: 900, easing: "cubic-bezier(.5, 0, .3, 1)"});
  }
  async function answer(id, pick) {
    const mine = run, l = lane(id), still = () => mine === run;
    Object.assign(l, {state: "on", last: l.then[pick]}); again.hidden = false; draw();
    list.querySelector(`[data-id="${id}"]`).setAttribute("tabindex", "-1"); list.querySelector(`[data-id="${id}"]`).focus({preventScroll: true});
    if (id === "l") {
      await wait(1500); if (!still()) return; done("s", "The preview shows before you send, and the tests pass.");
      await wait(1500); if (!still()) return;
      Object.assign(lane("f"), {state: "you", last: "Has a question.", ask: "Keep photos as files, or in the database? Files keep backups small.", yes: ["Files", "Database"], then: ["Storing them as files.", "Storing them in the database."]}); draw();
      await wait(1800); if (!still()) return; done("l", pick ? "The change is written. The command is yours to run." : "Statements show the day they’re due.");
    } else { await wait(1900); if (still()) done("f", pick ? "Photos are in the database now." : "Photos are files beside each note now."); }
  }
  function reset() { run++; lanes = START.map((l) => ({...l})); list.textContent = ""; again.hidden = true; draw(true); }
  list.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) answer(b.closest(".lane").dataset.id, +b.dataset.pick); });
  again.addEventListener("click", () => { reset(); list.querySelector("[data-pick]").focus({preventScroll: true}); });
  reset();

  // ---------- the looks
  const stage = $("#stage"), looks = $("#looks"); let img = $("#lookImg"), look = "", asked = 0, picked = false;
  async function show(next, move) {
    if (next === look) return;
    look = next; const me = ++asked;
    looks.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.look === next));
    const src = `img/look-${next}.webp`;
    if (img.getAttribute("src") === src) return;
    if (!move || calm.matches) { img.src = src; return; }
    const over = img.cloneNode(); over.removeAttribute("id"); over.alt = ""; over.src = src;
    try { await over.decode(); } catch (e) { if (me === asked) img.src = src; return; }
    if (me !== asked) return;
    stage.append(over);
    await over.animate([{clipPath: "polygon(0 0, -14% 0, 0% 50%, -14% 100%, 0 100%)"}, {clipPath: "polygon(0 0, 100% 0, 114% 50%, 100% 100%, 0 100%)"}], {duration: 900, easing: "cubic-bezier(.6, 0, .2, 1)"}).finished.catch(() => {});
    if (me === asked) { img.src = src; try { await img.decode(); } catch (e) { /* shown as it loads */ } }
    over.remove();
  }
  const tone = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  looks.addEventListener("click", (e) => { const b = e.target.closest("[data-look]"); if (b) { picked = true; show(b.dataset.look, true); } });
  new MutationObserver(() => { if (!picked) show(`${tone()}-minimal`, false); }).observe(document.documentElement, {attributeFilter: ["data-theme"]});
  show(`${tone()}-minimal`, false);
})();
