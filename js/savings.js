// Считаем простые проценты при изменении суммы или срока.
const amountInput = document.querySelector("#amount");
const monthsSelect = document.querySelector("#months");
const amountLabel = document.querySelector("#amount-label");
const interestLabel = document.querySelector("#interest");
const totalLabel = document.querySelector("#total");
const annualRate = 0.12;

function tenge(value) {
  return value.toLocaleString("ru-RU") + " ₸";
}

function calculateSavings() {
  const amount = Number(amountInput.value);
  const months = Number(monthsSelect.value);
  const interest = Math.round(amount * annualRate * months / 12);
  amountLabel.textContent = tenge(amount);
  interestLabel.textContent = tenge(interest);
  totalLabel.textContent = tenge(amount + interest);
}

amountInput.addEventListener("input", calculateSavings);
monthsSelect.addEventListener("change", calculateSavings);
calculateSavings();
