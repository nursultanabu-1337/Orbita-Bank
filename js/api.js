async function requestJSON(url, options = {}) {
  let response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(10000) });
  } catch {
    throw new Error("Сервер недоступен. Проверьте подключение и повторите попытку.");
  }
  if (response.status === 204) return;
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Не удалось получить данные. Откройте сайт через локальный сервер.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Ошибка сервера.");
  return data;
}

function postJSON(url, data) {
  return requestJSON(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
}
