// Валидация формы заявки. Чистая функция, без DOM.

const REQUIRED = ["name", "phone", "from", "to"];
const TRANSPORTS = ["road", "rail"];

export function validateRequest(data) {
  const errors = {};
  const value = (key) => String(data[key] ?? "").trim();

  for (const key of REQUIRED) {
    if (value(key) === "") {
      errors[key] = "Заполните поле";
    }
  }

  const phone = value("phone").replace(/[\s()-]/g, "").replace(/^\+/, "");
  if (value("phone") !== "" && !/^\d{10,15}$/.test(phone)) {
    errors.phone = "Введите корректный номер телефона";
  }

  const transport = value("transport");
  if (transport !== "" && !TRANSPORTS.includes(transport)) {
    errors.transport = "Выберите авто или ЖД";
  }

  return { ok: Object.keys(errors).length === 0, errors };
}
