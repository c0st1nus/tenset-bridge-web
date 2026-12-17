// Заявка для CRM: из полей формы собирается тело запроса. Чистые функции, без DOM.

const CARGO_LABELS = {
  general: "Сборный груз",
  container: "Контейнер",
  wagon: "Вагон",
  other: "Другое",
};

const LIMITS = { name: 200, phone: 40, from: 300, to: 300, comment: 2000 };
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

const clip = (value, max) => String(value ?? "").trim().slice(0, max);

// ЖД-заявки уходят в таблицу «Заявки Ж/Д», всё остальное — в «Заявки Авто».
export function leadKind(data) {
  return String(data.transport ?? "").trim() === "rail" ? "rail" : "auto";
}

// Поле-ловушка: человек его не видит и не заполняет, бот заполняет.
export function isBot(data) {
  return String(data.website ?? "").trim() !== "";
}

// page: адрес страницы, search: строка запроса (?utm_source=…).
export function buildLead(data, { page = "", search = "" } = {}) {
  const params = new URLSearchParams(search);
  const lead = {
    name: clip(data.name, LIMITS.name),
    phone: clip(data.phone, LIMITS.phone),
    from: clip(data.from, LIMITS.from),
    to: clip(data.to, LIMITS.to),
    cargo: CARGO_LABELS[String(data.cargoType ?? "").trim()] ?? "",
    transport: leadKind(data),
    comment: clip(data.comment, LIMITS.comment),
    page: clip(page, 500),
  };
  for (const key of UTM_KEYS) {
    lead[key] = clip(params.get(key), 200);
  }
  return lead;
}
