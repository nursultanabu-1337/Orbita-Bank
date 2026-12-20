// Форма проверяет получателя, сумму и доступный остаток до списания.
const transferForm = document.querySelector("#transfer-form");
const source = document.querySelector("#source");
const recipient = document.querySelector("#recipient");
const phone = document.querySelector("#recipient-phone");
const amountInput = document.querySelector("#transfer-amount");
const receipt = document.querySelector("#receipt");
const note = document.querySelector("#transfer-note");
const routeNotes = {
  orbita: "Для перевода укажите телефон получателя в формате +7 и десять цифр. Комиссия 0 ₸.",
  external: "Комиссия учебного банка составляет 1% суммы, с округлением вверх до целого тенге.",
  abroad: "В этом примере сумма списывается в тенге. Комиссия 2% округляется вверх до целого тенге.",
  own: "Сумма перейдёт на второй счёт. Общий баланс останется прежним."
};

function currentRoute() {
  return document.querySelector('input[name="transfer-type"]:checked').value;
}

function feeFor(amount) {
  return commission(currentRoute(), amount);
}

function showError(field, message) {
  document.getElementById(field.id + "-error").textContent = message;
  field.classList.toggle("invalid", message !== "");
  field.setAttribute("aria-invalid", String(message !== ""));
}

function updateSummary() {
  updateFavoriteButton();
  const accounts = readAccounts();
  const route = directions[currentRoute()];
  const amount = Math.max(0, Number(amountInput.value));
  document.querySelector("#available").textContent = "Доступно " + money(accounts[source.value]);
  document.querySelector("#direction").textContent = route.title;
  document.querySelector("#fee").textContent = money(feeFor(amount));
  document.querySelector("#debit").textContent = money(amount + feeFor(amount));
  note.textContent = routeNotes[currentRoute()];
}

function updateRoute() {
  const kind = currentRoute();
  document.querySelector("#phone-group").classList.toggle("hidden", kind !== "orbita");
  document.querySelector("#recipient-group").classList.toggle("hidden", kind === "orbita");
  source.querySelector('[value="deposit"]').disabled = kind !== "own";
  if (kind !== "own") source.value = "card";
  const choices = kind === "own" ? [accountNames[otherAccount(source.value)]] : recipients[kind] || [];
  recipient.textContent = "";
  if (kind === "external" || kind === "abroad") {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Выберите учебного получателя";
    recipient.append(placeholder);
  }
  choices.forEach((choice) => {
    const option = document.createElement("option");
    option.textContent = choice;
    recipient.append(option);
  });
  showError(phone, "");
  showError(recipient, "");
  showError(amountInput, "");
  updateSummary();
}

transferForm.querySelectorAll('input[name="transfer-type"]').forEach((radio) => {
  radio.addEventListener("change", updateRoute);
});
source.addEventListener("change", updateRoute);
let requestId = crypto.randomUUID();
const submitTransfer = transferForm.querySelector("button[type=submit]");
transferForm.addEventListener("input", () => {
  requestId = crypto.randomUUID();
  receipt.textContent = "";
  updateSummary();
});

transferForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitTransfer.disabled) return;
  const kind = currentRoute();
  const accounts = readAccounts();
  const amount = Number(amountInput.value);
  const fee = feeFor(amount);
  let recipientError = "";
  if (kind === "orbita" && (phone.value.trim() === "" || phone.validity.patternMismatch)) {
    recipientError = "Введите телефон в формате +77001234567.";
  } else if (kind !== "orbita" && recipient.value === "") {
    recipientError = "Выберите получателя перевода.";
  }
  const target = kind === "orbita" ? phone : recipient;
  showError(target, recipientError);
  let amountError = "";
  if (amountInput.value === "" || amount < 1 || !amountInput.validity.valid) {
    amountError = "Введите положительное целое число в тенге.";
  } else if (amount + fee > accounts[source.value]) {
    amountError = "На выбранном счёте недостаточно денег с учётом комиссии.";
  }
  showError(amountInput, amountError);
  if (recipientError || amountError) {
    receipt.textContent = "";
    if (recipientError) target.focus();
    else amountInput.focus();
    return;
  }
  const transfer = {
    requestId, wallet, direction: kind, source: source.value, amount,
    recipient: target.value.trim(), message: message.value.trim()
  };
  const controls = [...transferForm.elements, ...document.querySelectorAll(".repeat-transfer")].filter(control => !control.disabled);
  controls.forEach(control => control.disabled = true);
  receipt.textContent = "Сохраняем перевод…";
  try {
    const saved = await postJSON("/api/transfers", transfer);
    accountVersion++;
    walletStatus.textContent = "";
    saveAccounts(saved.accounts);
    requestId = crypto.randomUUID();
    transferForm.reset();
    updateRoute();
    updateCounter();
    refreshAccounts(renderTransfers);
    receipt.textContent = "Учебный перевод №" + saved.id + " выполнен. Сумма " +
      money(amount) + ", комиссия " + money(saved.fee) + ".";
  } catch (error) {
    receipt.textContent = error.message;
    refreshAccounts(renderTransfers);
  } finally {
    controls.forEach(control => control.disabled = false);
  }
});

// Счётчик сообщения предупреждает при приближении к лимиту.
const message = document.querySelector("#message");
const counter = document.querySelector("#transfer-counter");
function updateCounter() {
  const length = message.value.length;
  counter.textContent = length + " / 300";
  if (length >= 270) counter.textContent += " · Осталось " + (300 - length);
  counter.classList.toggle("warning", length >= 270);
}
message.addEventListener("input", updateCounter);
window.addEventListener("pageshow", () => refreshAccounts(renderTransfers));
window.addEventListener("storage", event => {
  if (event.key === favoritesKey) renderFavorites();
  if (event.key === accountKey) updateSummary();
});

const favoritesKey = "orbita-favorites-" + wallet;
const favoritesSelect = document.querySelector("#favorite-recipient");
const favoriteButton = document.querySelector("#save-recipient");
const favoriteStatus = document.querySelector("#favorite-status");

function getFavorites() {
  try {
    const list = JSON.parse(localStorage.getItem(favoritesKey));
    if (Array.isArray(list)) return list.filter(item => item && (item.direction === "orbita"
      ? /^[+]7[0-9]{10}$/.test(item.recipient)
      : recipients[item.direction]?.includes?.(item.recipient)));
  } catch {
    // Повреждённый список не должен мешать переводу.
  }
  return [];
}

function selectedRecipient() {
  return currentRoute() === "orbita" ? phone.value.trim() : recipient.value;
}

function matchesRecipient(item) {
  return item.direction === currentRoute() && item.recipient === selectedRecipient();
}

function updateFavoriteButton() {
  favoriteButton.hidden = currentRoute() === "own";
  favoriteButton.textContent = getFavorites().some(matchesRecipient)
    ? "★ Убрать из избранного" : "☆ В избранное";
}

function renderFavorites() {
  const list = getFavorites();
  document.querySelector("#favorites-group").hidden = !list.length;
  favoritesSelect.replaceChildren(new Option("Выберите получателя", ""));
  list.forEach(item => favoritesSelect.add(new Option(item.recipient, JSON.stringify(item))));
  updateFavoriteButton();
}

favoriteButton.addEventListener("click", () => {
  const target = currentRoute() === "orbita" ? phone : recipient;
  if (!target.value || !target.validity.valid) {
    showError(target, target === phone ? "Введите телефон в формате +77001234567." : "Выберите получателя.");
    target.focus();
    return;
  }
  showError(target, "");
  const list = getFavorites();
  const index = list.findIndex(matchesRecipient);
  if (index < 0) list.push({ direction: currentRoute(), recipient: selectedRecipient() });
  else list.splice(index, 1);
  try {
    localStorage.setItem(favoritesKey, JSON.stringify(list));
    renderFavorites();
    favoriteStatus.textContent = index < 0 ? "Получатель добавлен." : "Получатель удалён из избранного.";
  } catch {
    favoriteStatus.textContent = "Не удалось сохранить список в браузере.";
  }
});
transferForm.addEventListener("input", () => { favoriteStatus.textContent = ""; });

function fillTransfer(item) {
  if (submitTransfer.disabled) return;
  transferForm.reset();
  transferForm.querySelector('input[value="' + item.direction + '"]').checked = true;
  source.value = item.source || "card";
  updateRoute();
  if (item.direction === "orbita") phone.value = item.recipient;
  else recipient.value = item.recipient;
  amountInput.value = item.amount || "";
  message.value = item.message || "";
  updateCounter();
  amountInput.dispatchEvent(new Event("input", { bubbles: true }));
  amountInput.focus();
}

favoritesSelect.addEventListener("change", () => {
  if (favoritesSelect.value) fillTransfer(JSON.parse(favoritesSelect.value));
});

function transferDate(row) {
  return new Date(row.created_at).toLocaleString("ru-RU");
}

function downloadReceipt(row) {
  const lines = [
    "ОРБИТА БАНК · УЧЕБНЫЙ ЧЕК №" + row.id,
    "Демонстрация. Реального перевода денег не было.",
    transferDate(row), directions[row.direction].title,
    "Счёт списания: " + accountNames[row.source],
    "Получатель: " + row.recipient,
    "Сумма: " + money(row.amount), "Комиссия: " + money(row.fee),
    "Всего списано: " + money(row.amount + row.fee)
  ];
  const file = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "orbita-demo-" + row.id + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function renderTransfers(rows) {
  updateSummary();
  const list = document.querySelector("#transfer-list");
  list.replaceChildren();
  document.querySelector("#recent-transfers").hidden = !rows.length;
  for (const row of rows.slice(0, 5)) {
    const entry = document.createElement("div");
    entry.className = "transfer-entry";
    const title = document.createElement("strong");
    title.textContent = row.recipient + " · " + money(row.amount);
    const detail = document.createElement("p");
    detail.className = "field-note";
    detail.textContent = "№" + row.id + " · " + transferDate(row);
    const actions = document.createElement("div");
    actions.className = "transfer-actions";
    const repeat = document.createElement("button");
    repeat.type = "button";
    repeat.className = "catalog-action repeat-transfer";
    repeat.textContent = "Повторить";
    repeat.addEventListener("click", () => fillTransfer(row));
    const download = document.createElement("button");
    download.type = "button";
    download.className = "catalog-action";
    download.textContent = "Скачать чек";
    download.addEventListener("click", () => downloadReceipt(row));
    actions.append(repeat, download);
    entry.append(title, detail, actions);
    list.append(entry);
  }
}

renderFavorites();
if (location.hash === "#own") document.querySelector('[value="own"]').checked = true;
updateRoute();

