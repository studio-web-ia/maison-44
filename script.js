"use strict";

// Données fictives : aucune API, aucun formulaire transmis, aucun stockage.
const SERVICES = [
  { id: "classique", name: "La coupe classique", price: 25 },
  { id: "degrade", name: "Le dégradé", price: 28 },
  { id: "barbe", name: "La barbe", price: 15 },
  { id: "signature", name: "Le rituel signature", price: 45 },
];
const TIMES = ["09:00", "10:00", "11:30", "14:00", "15:30", "17:00"];

function displayTime(time) {
  return time.replace(/^0/, "").replace(":", " h ");
}

// Cinq prochains jours d'ouverture, à partir de demain (heure locale).
function demoDays(now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const formatter = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const result = [];
  while (result.length < 5) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() === 0 || date.getDay() === 1) continue;
    const value = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    result.push({ value, label: formatter.format(date) });
  }
  return result;
}

function createBooking(now = new Date()) {
  return { step: 1, service: "", day: "", time: "", days: demoDays(now) };
}

function canContinue(state) {
  if (state.step === 1) return SERVICES.some(service => service.id === state.service);
  if (state.step === 2) {
    return state.days.some(day => day.value === state.day) && TIMES.includes(state.time);
  }
  return false;
}

// Chaque action valide les choix et retourne un nouvel état, sans effet externe.
function updateBooking(state, action) {
  switch (action.type) {
    case "service":
      if (state.step === 1 && SERVICES.some(s => s.id === action.value)) {
        return { ...state, service: action.value };
      }
      break;
    case "day":
      if (state.step === 2 && state.days.some(d => d.value === action.value)) {
        return { ...state, day: action.value, time: state.day === action.value ? state.time : "" };
      }
      if (state.step === 2 && action.value === "") return { ...state, day: "", time: "" };
      break;
    case "time":
      if (state.step === 2 && state.day && TIMES.includes(action.value)) return { ...state, time: action.value };
      break;
    case "next":
      if (canContinue(state)) return { ...state, step: state.step + 1 };
      break;
    case "back":
      if (state.step === 2 || state.step === 3) return { ...state, step: state.step - 1 };
      break;
    case "confirm":
      if (state.step === 3 && bookingSummary(state)) return { ...state, step: 4 };
      break;
  }
  return state;
}

function bookingSummary(state) {
  const service = SERVICES.find(s => s.id === state.service);
  const day = state.days.find(d => d.value === state.day);
  if (!service || !day || !TIMES.includes(state.time)) return null;
  return { service: service.name, price: service.price + " €", day: day.label, time: displayTime(state.time) };
}

function initMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  const mobile = window.matchMedia("(max-width: 800px)");
  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    nav.classList.toggle("is-open", open);
  }
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", event => {
    if (event.target.closest("a, button")) setOpen(false);
  });
  document.addEventListener("click", event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });
  mobile.addEventListener("change", () => setOpen(false));
}

function initBooking() {
  const dialog = document.getElementById("booking");
  const title = document.getElementById("booking-title");
  const step = document.getElementById("booking-step");
  const services = document.getElementById("service-choices");
  const day = document.getElementById("booking-day");
  const times = document.getElementById("time-choices");
  const summary = document.getElementById("booking-summary");
  const next = document.getElementById("booking-next");
  const back = document.getElementById("booking-back");
  const confirm = document.getElementById("booking-confirm");
  const done = document.getElementById("booking-done");
  const close = dialog.querySelector(".close-booking");
  const panels = [...dialog.querySelectorAll("[data-panel]")];
  const titles = ["Choisir une prestation", "Choisir un jour et un créneau", "Votre récapitulatif", "Simulation confirmée"];
  let state = createBooking();
  let opener = null;

  function choice(name, value, labelText, price) {
    const label = document.createElement("label");
    label.className = "choice";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = name;
    radio.value = value;
    const labelSpan = document.createElement("span");
    labelSpan.className = "choice-title";
    labelSpan.textContent = labelText;
    label.append(radio, labelSpan);
    if (price !== undefined) {
      const priceSpan = document.createElement("span");
      priceSpan.className = "choice-price";
      priceSpan.textContent = price + " €";
      label.append(priceSpan);
    }
    return label;
  }

  for (const service of SERVICES) {
    services.append(choice("service", service.id, service.name, service.price));
  }
  for (const time of TIMES) times.append(choice("time", time, displayTime(time)));

  function populateDays() {
    day.replaceChildren(new Option("Sélectionner un jour", ""));
    for (const date of state.days) day.add(new Option(date.label, date.value));
  }

  function render(moveFocus = false) {
    step.textContent = "Étape " + state.step + " sur 4";
    title.textContent = titles[state.step - 1];
    panels.forEach(panel => panel.hidden = Number(panel.dataset.panel) !== state.step);
    for (const input of services.querySelectorAll("input")) input.checked = input.value === state.service;
    day.value = state.day;
    for (const input of times.querySelectorAll("input")) {
      input.checked = input.value === state.time;
      input.disabled = !state.day;
    }
    times.disabled = !state.day;
    next.hidden = state.step > 2;
    next.disabled = !canContinue(state);
    back.hidden = state.step < 2 || state.step > 3;
    confirm.hidden = state.step !== 3;
    done.hidden = state.step !== 4;

    if (state.step === 3) {
      const data = bookingSummary(state);
      summary.replaceChildren();
      for (const [label, value] of [
        ["Prestation", data.service], ["Tarif indicatif", data.price],
        ["Jour fictif", data.day], ["Créneau fictif", data.time],
      ]) {
        const row = document.createElement("div");
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value;
        row.append(dt, dd);
        summary.append(row);
      }
    }
    if (moveFocus) {
      dialog.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
  }

  function dispatch(action) {
    const previousStep = state.step;
    state = updateBooking(state, action);
    render(state.step !== previousStep);
  }

  for (const button of document.querySelectorAll("[data-book]")) {
    button.addEventListener("click", () => {
      opener = button;
      state = createBooking();
      populateDays();
      render();
      dialog.showModal();
      title.focus({ preventScroll: true });
    });
  }
  services.addEventListener("change", event => dispatch({ type: "service", value: event.target.value }));
  day.addEventListener("change", () => dispatch({ type: "day", value: day.value }));
  times.addEventListener("change", event => dispatch({ type: "time", value: event.target.value }));
  next.addEventListener("click", () => dispatch({ type: "next" }));
  back.addEventListener("click", () => dispatch({ type: "back" }));
  confirm.addEventListener("click", () => dispatch({ type: "confirm" }));
  close.addEventListener("click", () => dialog.close());
  done.addEventListener("click", () => dialog.close());

  dialog.addEventListener("close", () => {
    // Réinitialisation : aucun choix conservé après fermeture.
    state = createBooking();
    populateDays();
    render();
    if (opener && opener.getClientRects().length) opener.focus({ preventScroll: true });
    else document.querySelector(".menu-toggle").focus({ preventScroll: true });
    opener = null;
  });
}

// Le navigateur utilise les fonctions ci-dessus. Node les expose pour les tests.
if (typeof document !== "undefined") {
  initMenu();
  initBooking();
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SERVICES, TIMES, demoDays, createBooking, canContinue, updateBooking, bookingSummary };
}
