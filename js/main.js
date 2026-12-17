// Точка входа: анимация появления блоков и обработчик формы заявки.
import { validateRequest } from "./validate.mjs";
import { submitRequest } from "./form.js";
import { initRoad } from "./road.js";

document.documentElement.classList.add("js");

initRoad();

// Блоки плавно появляются при прокрутке. Без JS или с настройкой
// «меньше движения» все блоки видны сразу (см. CSS).
const revealTargets = document.querySelectorAll("section:not(#hero) .container > *");
revealTargets.forEach((el, i) => {
  el.classList.add("reveal");
  el.style.transitionDelay = `${(i % 4) * 80}ms`;
});

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 }
  );
  revealTargets.forEach((el) => observer.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add("in"));
}

const MESSAGES = {
  "no-endpoint": "Заявка временно не принимается, позвоните нам",
  network: "Не удалось отправить, попробуйте ещё раз или позвоните нам",
  busy: "Слишком много заявок, попробуйте через минуту",
  success: "Спасибо, мы свяжемся с вами",
};

const form = document.getElementById("request-form");

if (form) {
  const status = document.getElementById("request-status");
  const button = form.querySelector("button[type=submit]");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const result = validateRequest(data);

    form.querySelectorAll("[data-error]").forEach((el) => {
      el.textContent = result.errors[el.dataset.error] ?? "";
    });
    if (!result.ok) {
      status.textContent = "";
      return;
    }

    button.disabled = true;
    const res = await submitRequest(data);
    button.disabled = false;

    if (res.ok) {
      status.textContent = MESSAGES.success;
      form.reset();
    } else {
      status.textContent = MESSAGES[res.reason] ?? MESSAGES.network;
    }
  });
}
