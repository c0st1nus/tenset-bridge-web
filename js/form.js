// Отправка заявки в CRM.
// FORM_ENDPOINT — адрес прокладки на нашем сервере (см. deploy/nginx/lead.conf).
// К нему добавляется /auto или /rail: заявка попадает в свою таблицу CRM.
// Пустой адрес: форма ничего не отправляет и просит позвонить.
import { buildLead, isBot, leadKind } from "./lead.mjs";

export const FORM_ENDPOINT = "/lead";

const TIMEOUT_MS = 10000;

export async function submitRequest(data, options = {}) {
  const endpoint = options.endpoint ?? FORM_ENDPOINT;
  const context = options.context ?? {
    page: globalThis.location?.href ?? "",
    search: globalThis.location?.search ?? "",
  };

  if (!endpoint) {
    return { ok: false, reason: "no-endpoint" };
  }
  // Боту отвечаем «спасибо», но в CRM ничего не отправляем.
  if (isBot(data)) {
    return { ok: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${endpoint}/${leadKind(data)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildLead(data, context)),
      signal: controller.signal,
    });
    return res.ok ? { ok: true } : { ok: false, reason: res.status === 429 ? "busy" : "network" };
  } catch {
    return { ok: false, reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}
