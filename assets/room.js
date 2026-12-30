// What every room needs around the game: messages to and from the platform, who is here,
// inviting people, and saying what is going on. The game itself is in game.js.
"use strict";
const el = (id) => document.getElementById(id);
const make = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

const Room = (() => {
  const send = (data) => parent.postMessage({ v: 1, ...data }, "*");
  let nextId = 1, latest = null, options = {}, toastTimer = 0;

  const toast = make("p", "toast");
  toast.setAttribute("role", "alert");
  toast.hidden = true;
  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
  }

  // --- Inviting ---
  const fields = {}, copied = make("p", "copied");
  copied.setAttribute("role", "status");
  function field(what, label) {
    const input = make("input");
    input.readOnly = true;
    input.setAttribute("aria-label", label);
    const button = make("button", "", "Copy " + what);
    button.type = "button";
    button.onclick = () => send({ type: "copy", what });
    fields[what] = input;
    return make("div", "copy", input, button);
  }
  const close = make("button", "close", "Close");
  close.type = "button";
  const lead = make("p", "", "Send this link to the people you want to play with.");
  const invite = make("section", "invite", make("h2", "", "Invite people"), lead, field("link", "Link to this room"), field("code", "Room code"), copied, close);
  invite.hidden = true;
  let opened = false;
  const inviteButton = make("button", "open-invite", "Invite");
  inviteButton.type = "button";
  inviteButton.onclick = () => { opened = !opened; layout(); };
  close.onclick = () => { opened = false; layout(); inviteButton.focus(); };

  // --- Who is here ---
  const people = make("ul", "people");
  people.setAttribute("aria-label", "Players");
  const notice = make("p", "notice");
  notice.setAttribute("role", "status");

  function layout() {
    if (!latest) return;
    const waiting = latest.status !== "ended" && latest.players.length < options.min;
    invite.hidden = !(waiting || opened) || latest.status === "ended";
    invite.classList.toggle("floating", !waiting);
    close.hidden = waiting;
    inviteButton.hidden = waiting || latest.status === "ended";
    inviteButton.setAttribute("aria-expanded", String(opened));
    lead.textContent = latest.room.private
      ? "Only people signed in to the author’s team can use this link."
      : "Send this link to the people you want to play with.";
    if (fields.link.value !== latest.room.link) fields.link.value = latest.room.link;
    if (fields.code.value !== latest.room.code) fields.code.value = latest.room.code;

    people.replaceChildren(...latest.players.map((p) => {
      const chip = make("li", p.connected ? "" : "away", p.name + (p.id === latest.me ? " (you)" : "") + (p.connected ? "" : " (away)"));
      const colour = options.colour?.(p.id, latest);
      if (colour) chip.style.setProperty("--chip", colour);
      return chip;
    }));
    notice.textContent = latest.notice || (latest.status === "paused" ? "Paused. It carries on when the connection is back."
      : latest.status === "ended" ? "This room has finished." : !latest.me ? "You are watching." : "");
    notice.hidden = !notice.textContent;
  }

  /** `min`: how many players a game needs. `colour(id, message)`: a player's colour. `render(message)`: draw the game. */
  function start(settings) {
    options = settings;
    el("people").replaceWith(make("div", "bar", people, inviteButton));
    el("invite").replaceWith(notice, invite);
    document.body.append(toast);
    addEventListener("message", (event) => {
      const m = event.data;
      if (event.source !== parent || !m || m.v !== 1) return;
      if (m.type === "view") { latest = m; layout(); options.render(m); }
      if (m.type === "rejected") say(m.reason);
      if (m.type === "copied") {
        if (!m.ok) fields[m.what].select();
        copied.textContent = m.ok ? "Copied" : "Selected. Copy it from here.";
      }
    });
    send({ type: "ready" });
  }

  return {
    start, say, send,
    move: (msg) => send({ type: "move", id: nextId++, msg }),
    get latest() { return latest; },
    /** Whether this person can play right now. */
    get live() { return !!latest && !!latest.me && latest.status === "live"; },
    nameOf(id, names) {
      const p = latest.players.find((q) => q.id === id);
      return id === latest.me ? "You" : p?.name || names?.[id] || "Someone";
    },
  };
})();
