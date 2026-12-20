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
  renderHistory();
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
  try {
    const goal = JSON.parse(savedGoal);
    if (goal && typeof goal.name === "string" && Number.isSafeInteger(goal.amount) &&
        goal.amount > 0 && Number.isFinite(Date.parse(goal.date + "T00:00:00"))) return goal;
  } catch {
    // При повреждённой записи оставляем форму создания цели доступной.
  }
  return null;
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
  if (months <= 0) return 0;
  return months - Number(forecastDate(months) > target);
}

// Дополнительная функция. Цель хранится в localStorage и пересчитывается после пополнения вклада.
function renderSavingsGoal() {
  const goal = readSavingsGoal();
  const empty = document.querySelector("#goal-empty");
  const details = document.querySelector("#goal-details");
  const hidden = balancesAreHidden();
  goalForm.hidden = Boolean(goal) && (!editing || hidden);
  monthlyPayment.hidden = hidden;
  document.querySelector('label[for="monthly-payment"]').hidden = hidden;
  cancelEdit.hidden = !editing;
  editGoal.hidden = editing || hidden;
  forecast.hidden = !goalForm.hidden;
  updateForecast();
  if (goal === null) {
    empty.classList.remove("hidden");
    details.classList.add("hidden");
    return;
  }

  const deposit = readAccounts().deposit;
  const remaining = Math.max(0, goal.amount - deposit);
  const progress = Math.min(100, Math.floor(deposit / goal.amount * 100));
  const months = monthsUntil(goal.date);
  const monthly = months ? privateMoney(Math.ceil(remaining / months)) : "Выберите более позднюю дату";
  document.querySelector("#goal-name-output").textContent = goal.name;
  document.querySelector("#goal-percent").textContent = progress + "%";
  document.querySelector("#goal-progress").style.width = progress + "%";
  document.querySelector("#goal-current").textContent = "На вкладе " + privateMoney(deposit) + " из " + privateMoney(goal.amount) + ".";
  document.querySelector("#goal-remaining").textContent = privateMoney(remaining);
  document.querySelector("#goal-monthly").textContent = remaining === 0 ? "Цель достигнута" : monthly;
  document.querySelector("#goal-date-output").textContent = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" }).format(new Date(goal.date + "T00:00:00"));
  empty.classList.add("hidden");
  details.classList.remove("hidden");
}

function validateSavingsGoal() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nameMessage = goalNameInput.value.trim() === "" ? "Введите название цели." : "";
  const amount = Number(goalAmountInput.value);
  const amountMessage = !goalAmountInput.validity.valid || !Number.isSafeInteger(amount) || amount < 10000 ? "Укажите сумму от 10 000 ₸ с шагом 1 000 ₸." : "";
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
  goalStatus.textContent = editing ? "Цель обновлена." : "Цель сохранена.";
  closeEditor();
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

const historyType = document.querySelector("#history-type");
const historyDate = document.querySelector("#history-date");
const minimum = document.querySelector("#history-min");
const maximum = document.querySelector("#history-max");
const filters = [historyType, historyDate, minimum, maximum];
const expenseNames = { orbita: "В Орбита Банк", external: "В другой банк", abroad: "За рубеж" };

function localDay(date) {
  const day = new Date(date);
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0")].join("-");
}

function renderExpenses(entries) {
  const bars = document.querySelector("#expense-bars");
  bars.replaceChildren();
  const sums = { orbita: 0, external: 0, abroad: 0 };
  for (const entry of entries) {
    if (Object.hasOwn(sums, entry.direction)) sums[entry.direction] += entry.amount;
  }
  const total = Object.values(sums).reduce((sum, value) => sum + value, 0);
  document.querySelector("#expense-total").textContent = privateMoney(total);
  if (!total) {
    bars.textContent = "В выбранных операциях нет расходов.";
    return;
  }
  for (const [type, amount] of Object.entries(sums).sort((a, b) => b[1] - a[1])) {
    if (!amount) continue;
    const share = amount / total * 100;
    const line = document.createElement("div");
    line.className = "expense-line";
    const labels = document.createElement("div");
    const value = document.createElement("strong");
    value.textContent = privateMoney(amount);
    labels.append(expenseNames[type] + " · " + share.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + "%", value);
    const track = document.createElement("div");
    track.className = "progress-track";
    const bar = document.createElement("span");
    bar.style.width = share + "%";
    track.append(bar);
    line.append(labels, track);
    bars.append(line);
  }
}

function renderHistory() {
  const history = document.querySelector("#history");
  const count = document.querySelector("#history-count");
  const entries = readAccounts().history;
  const invalid = !minimum.validity.valid || !maximum.validity.valid ||
    (maximum.value && Number(maximum.value) < Number(minimum.value));
  const matches = invalid ? [] : entries.filter(entry =>
    (!historyType.value || entry.direction === historyType.value) &&
    (!historyDate.value || localDay(entry.date) === historyDate.value) &&
    entry.amount >= Number(minimum.value) && (!maximum.value || entry.amount <= Number(maximum.value)));
  renderExpenses(matches);
  history.replaceChildren();
  count.textContent = "Операций: " + matches.length + " из " + entries.length;
  if (invalid) count.textContent = "Укажите целые суммы от нуля. Верхняя граница должна быть не меньше нижней.";
  else if (!matches.length) history.textContent = entries.length ? "Нет операций по этим условиям." : "Здесь появятся ваши учебные переводы.";
  for (const entry of matches) {
    const row = document.createElement("div");
    row.className = "ledger-row";
    const label = document.createElement("span");
    label.textContent = entry.title;
    if (entry.date) {
      const date = document.createElement("small");
      date.textContent = new Date(entry.date).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
      label.append(date);
    }
    const value = document.createElement("strong");
    value.textContent = privateMoney(entry.amount);
    row.append(label, value);
    history.append(row);
  }
}

filters.forEach(field => field.addEventListener("input", renderHistory));
document.querySelector("#history-reset").addEventListener("click", () => {
  filters.forEach(field => field.value = "");
  renderHistory();
});

const monthlyPayment = document.querySelector("#monthly-payment");
const forecast = document.querySelector("#forecast");
const cancelEdit = document.querySelector("#goal-cancel");
const editGoal = document.querySelector("#goal-edit");
let editing = false;

function forecastDate(months) {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + months + 1, 0);
  lastDay.setDate(Math.min(now.getDate(), lastDay.getDate()));
  return lastDay;
}

function updateForecast() {
  const goal = readSavingsGoal();
  const result = document.querySelector("#forecast-result");
  result.textContent = "";
  if (!goal) return;
  if (balancesAreHidden()) {
    result.textContent = "Покажите суммы, чтобы изменить цель или рассчитать срок.";
    return;
  }
  const left = goal.amount - readAccounts().deposit;
  if (left <= 0) {
    result.textContent = "Цель достигнута. Дополнительные взносы не нужны.";
    return;
  }
  if (!monthlyPayment.value && !monthlyPayment.validity.badInput) return;
  const payment = Number(monthlyPayment.value);
  if (!monthlyPayment.validity.valid || !Number.isSafeInteger(payment) || payment < 1) {
    result.textContent = "Введите целое число от 1 ₸.";
    return;
  }
  const months = Math.ceil(left / payment);
  if (months > 1200) {
    result.textContent = "Срок больше 100 лет. Попробуйте увеличить взнос.";
    return;
  }
  const finish = forecastDate(months);
  const onTime = localDay(finish) <= goal.date;
  result.textContent = "Срок — " + months + " мес. Дата достижения — " +
    finish.toLocaleDateString("ru-RU") + ". " + (onTime ? "Вы успеваете к выбранной дате." : "Это позже выбранной даты.");
}
monthlyPayment.addEventListener("input", updateForecast);

function closeEditor() {
  editing = false;
  goalForm.reset();
  for (const field of [goalNameInput, goalAmountInput, goalDateInput]) showGoalError(field, "");
}

editGoal.addEventListener("click", () => {
  const goal = readSavingsGoal();
  if (!goal) return;
  editing = true;
  goalNameInput.value = goal.name;
  goalAmountInput.value = goal.amount;
  goalDateInput.value = goal.date;
  goalStatus.textContent = "";
  renderSavingsGoal();
  goalNameInput.focus();
});

cancelEdit.addEventListener("click", () => {
  closeEditor();
  renderSavingsGoal();
  editGoal.focus();
});

document.querySelector("#goal-delete").addEventListener("click", () => {
  if (!window.confirm("Удалить цель накоплений? Остаток на вкладе сохранится.")) return;
  localStorage.removeItem(savingsGoalKey);
  closeEditor();
  monthlyPayment.value = "";
  goalStatus.textContent = "Цель удалена.";
  renderSavingsGoal();
  goalNameInput.focus();
});
