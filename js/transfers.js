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
  const controls = Array.from(transferForm.elements).filter(control => !control.disabled);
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
    receipt.textContent = "Учебный перевод №" + saved.id + " выполнен. Сумма " +
      money(amount) + ", комиссия " + money(saved.fee) + ".";
  } catch (error) {
    receipt.textContent = error.message;
    refreshAccounts(updateSummary);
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
window.addEventListener("pageshow", () => refreshAccounts(updateSummary));
window.addEventListener("storage", updateSummary);
if (location.hash === "#own") document.querySelector('[value="own"]').checked = true;
updateRoute();

