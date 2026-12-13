// Точка входа: подключает обработчик формы заявки.
import { validateRequest } from "./validate.mjs";
import { submitRequest } from "./form.js";

const MESSAGES = {
  "no-endpoint": "Заявка временно не принимается, позвоните нам",
  network: "Не удалось отправить, попробуйте ещё раз",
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
    } else {
      status.textContent = MESSAGES[res.reason] ?? MESSAGES.network;
    }
  });
}
