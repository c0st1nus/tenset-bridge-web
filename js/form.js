// Отправка заявки. Адрес сервиса форм задаётся здесь.
// Пока пустой, форма не отправляет данные и показывает сообщение.
export const FORM_ENDPOINT = "";

export async function submitRequest(data) {
  if (!FORM_ENDPOINT) {
    return { ok: false, reason: "no-endpoint" };
  }
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false, reason: "network" };
  }
}
