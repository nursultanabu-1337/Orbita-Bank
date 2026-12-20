const balanceVisibilityButton = document.querySelector("#balance-visibility");

function balancesAreHidden() {
  return localStorage.getItem("orbita-hide-balances") === "true";
}

function privateMoney(value) {
  return balancesAreHidden() ? "•••••• ₸" : money(value);
}

// Дополнительная функция. Кнопка скрывает финансовые суммы и помнит выбор после перезагрузки.
function updateBalanceVisibility() {
  const hidden = balancesAreHidden();
  balanceVisibilityButton.textContent = hidden ? "Показать суммы" : "Скрыть суммы";
  balanceVisibilityButton.setAttribute("aria-pressed", String(hidden));
}

balanceVisibilityButton.addEventListener("click", () => {
  localStorage.setItem("orbita-hide-balances", String(!balancesAreHidden()));
  renderBank();
});

// Баланс и история отражают переводы из учебного кабинета.
function renderBank() {
  const accounts = readAccounts();
  document.querySelector("#balance-total").textContent = privateMoney(accounts.card + accounts.deposit);
  document.querySelector("#balance-card").textContent = privateMoney(accounts.card);
  document.querySelector("#balance-deposit").textContent = privateMoney(accounts.deposit);
  const history = document.querySelector("#history");
  history.textContent = "";
  if (accounts.history.length === 0) {
    history.textContent = "Здесь появятся ваши учебные переводы.";
  }
  accounts.history.forEach((entry) => {
    const row = document.createElement("div");
    row.classList.add("ledger-row");
    const label = document.createElement("span");
    label.textContent = entry.title;
    const amount = document.createElement("strong");
    amount.textContent = privateMoney(entry.amount);
    row.append(label, amount);
    history.append(row);
  });
  updateBalanceVisibility();
  renderSavingsGoal();
}

const savingsGoalKey = "orbita-savings-goal-v1";
const goalForm = document.querySelector("#goal-form");
const goalNameInput = document.querySelector("#goal-name");
const goalAmountInput = document.querySelector("#goal-amount");
const goalDateInput = document.querySelector("#goal-date");
const goalStatus = document.querySelector("#goal-status");

function readSavingsGoal() {
  const savedGoal = localStorage.getItem(savingsGoalKey);
  return savedGoal ? JSON.parse(savedGoal) : null;
}

function showGoalError(field, message) {
  document.querySelector("#" + field.id + "-error").textContent = message;
  field.classList.toggle("invalid", message !== "");
  field.setAttribute("aria-invalid", String(message !== ""));
}

function monthsUntil(dateValue) {
  const today = new Date();
  const target = new Date(dateValue + "T00:00:00");
  const months = (target.getFullYear() - today.getFullYear()) * 12 + target.getMonth() - today.getMonth();
  return Math.max(1, months + Number(target.getDate() > today.getDate()));
}

// Дополнительная функция. Цель хранится в localStorage и пересчитывается после пополнения вклада.
function renderSavingsGoal() {
  const goal = readSavingsGoal();
  const empty = document.querySelector("#goal-empty");
  const details = document.querySelector("#goal-details");
  if (goal === null) {
    empty.classList.remove("hidden");
    details.classList.add("hidden");
    return;
  }

  const deposit = readAccounts().deposit;
  const remaining = Math.max(0, goal.amount - deposit);
  const progress = Math.min(100, Math.round(deposit / goal.amount * 100));
  const monthly = Math.ceil(remaining / monthsUntil(goal.date));
  document.querySelector("#goal-name-output").textContent = goal.name;
  document.querySelector("#goal-percent").textContent = progress + "%";
  document.querySelector("#goal-progress").style.width = progress + "%";
  document.querySelector("#goal-current").textContent = "На вкладе " + privateMoney(deposit) + " из " + privateMoney(goal.amount) + ".";
  document.querySelector("#goal-remaining").textContent = privateMoney(remaining);
  document.querySelector("#goal-monthly").textContent = remaining === 0 ? "Цель достигнута" : privateMoney(monthly);
  document.querySelector("#goal-date-output").textContent = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" }).format(new Date(goal.date + "T00:00:00"));
  empty.classList.add("hidden");
  details.classList.remove("hidden");
}

function validateSavingsGoal() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nameMessage = goalNameInput.value.trim() === "" ? "Введите название цели." : "";
  const amount = Number(goalAmountInput.value);
  const amountMessage = !goalAmountInput.validity.valid || !Number.isInteger(amount) || amount < 10000 ? "Укажите сумму от 10 000 ₸ с шагом 1 000 ₸." : "";
  const dateMessage = !goalDateInput.validity.valid || new Date(goalDateInput.value + "T00:00:00") <= today ? "Выберите дату позже сегодняшнего дня." : "";
  showGoalError(goalNameInput, nameMessage);
  showGoalError(goalAmountInput, amountMessage);
  showGoalError(goalDateInput, dateMessage);
  return nameMessage === "" && amountMessage === "" && dateMessage === "";
}

goalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateSavingsGoal()) return;
  const goal = { name: goalNameInput.value.trim(), amount: Number(goalAmountInput.value), date: goalDateInput.value };
  localStorage.setItem(savingsGoalKey, JSON.stringify(goal));
  goalStatus.textContent = "Цель сохранена.";
  renderSavingsGoal();
});

[goalNameInput, goalAmountInput, goalDateInput].forEach((field) => {
  field.addEventListener("input", () => {
    if (field.classList.contains("invalid")) validateSavingsGoal();
  });
});

window.addEventListener("pageshow", () => {
  renderBank();
  refreshAccounts(renderBank);
});
window.addEventListener("storage", renderBank);
