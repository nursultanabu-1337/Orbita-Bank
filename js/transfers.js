// Участник 3. Форма проверяет получателя, сумму и доступный остаток до списания.
const transferForm = document.querySelector("#transfer-form");
const source = document.querySelector("#source");
const recipient = document.querySelector("#recipient");
const phone = document.querySelector("#recipient-phone");
const amountInput = document.querySelector("#transfer-amount");
const receipt = document.querySelector("#receipt");
const note = document.querySelector("#transfer-note");
const routes = {
  orbita: { title: "На карту Орбита Банка", rate: 0, note: "Для перевода укажите телефон получателя в формате +7 и десять цифр. Комиссия 0 ₸." },
  external: { title: "На карту другого банка", rate: 1, note: "Комиссия учебного банка составляет 1% суммы, с округлением вверх до целого тенге." },
  abroad: { title: "Международный перевод", rate: 2, note: "В этом примере сумма списывается в тенге. Комиссия 2% округляется вверх до целого тенге." },
  own: { title: "Между своими счетами", rate: 0, note: "Сумма перейдёт на второй счёт. Общий баланс останется прежним." }
};

function currentRoute() {
  return document.querySelector('input[name="transfer-type"]:checked').value;
}

function feeFor(amount) {
  return Math.ceil(amount * routes[currentRoute()].rate / 100);
}

function showError(field, message) {
  document.getElementById(field.id + "-error").textContent = message;
  field.classList.toggle("invalid", message !== "");
  field.setAttribute("aria-invalid", String(message !== ""));
}

function updateSummary() {
  const accounts = readAccounts();
  const route = routes[currentRoute()];
  const amount = Math.max(0, Number(amountInput.value));
  document.querySelector("#available").textContent = "Доступно " + money(accounts[source.value]);
  document.querySelector("#direction").textContent = route.title;
  document.querySelector("#fee").textContent = money(feeFor(amount));
  document.querySelector("#debit").textContent = money(amount + feeFor(amount));
  note.textContent = route.note;
}

function updateRoute() {
  const kind = currentRoute();
  document.querySelector("#phone-group").classList.toggle("hidden", kind !== "orbita");
  document.querySelector("#recipient-group").classList.toggle("hidden", kind === "orbita");
  source.querySelector('[value="deposit"]').disabled = kind !== "own";
  if (kind !== "own") source.value = "card";
  let choices = [];
  if (kind === "external") choices = ["Дана · Банк Север ·· 7102", "Тимур · Банк Алатау ·· 5391"];
  if (kind === "abroad") choices = ["Мира · Кыргызстан ·· 9152", "Дамир · Узбекистан ·· 8826"];
  if (kind === "own") choices = [accountNames[source.value === "card" ? "deposit" : "card"]];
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
transferForm.addEventListener("input", () => {
  receipt.textContent = "";
  updateSummary();
});

transferForm.addEventListener("submit", (event) => {
  event.preventDefault();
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
  accounts[source.value] -= amount + fee;
  let title = routes[kind].title;
  if (kind === "own") {
    const destination = source.value === "card" ? "deposit" : "card";
    accounts[destination] += amount;
    title = accountNames[source.value] + " → " + accountNames[destination];
  }
  accounts.history.unshift({ title: title, amount: amount + fee });
  saveAccounts(accounts);
  transferForm.reset();
  updateRoute();
  updateCounter();
  receipt.textContent = "Учебный перевод выполнен. Сумма " + money(amount) + ", комиссия " + money(fee) + ".";
});

// Участник 3. Счётчик сообщения предупреждает при приближении к лимиту.
const message = document.querySelector("#message");
const counter = document.querySelector("#transfer-counter");
function updateCounter() {
  const length = message.value.length;
  counter.textContent = length + " / 300";
  if (length >= 270) counter.textContent += " · Осталось " + (300 - length);
  counter.classList.toggle("warning", length >= 270);
}
message.addEventListener("input", updateCounter);
window.addEventListener("pageshow", updateSummary);
window.addEventListener("storage", updateSummary);
if (location.hash === "#own") document.querySelector('[value="own"]').checked = true;
updateRoute();

