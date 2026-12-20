// Фиксированные учебные курсы в тенге за одну единицу валюты.
const rates = { KZT: 1, USD: 500, EUR: 550, RUB: 5, CNY: 70 };
const fromCurrency = document.querySelector("#currency-from");
const toCurrency = document.querySelector("#currency-to");
const exchangeAmount = document.querySelector("#exchange-amount");
const converted = document.querySelector("#converted");
const exchangeNote = document.querySelector("#exchange-note");

for (const code of Object.keys(rates)) {
  fromCurrency.add(new Option(code, code));
  toCurrency.add(new Option(code, code));
}

const savedPair = (localStorage.getItem("orbita-pair") || "").split("/");
fromCurrency.value = Object.hasOwn(rates, savedPair[0]) ? savedPair[0] : "KZT";
toCurrency.value = Object.hasOwn(rates, savedPair[1]) ? savedPair[1] : "USD";

function convertCurrency() {
  const from = fromCurrency.value;
  const to = toCurrency.value;
  if (!exchangeAmount.validity.valid) {
    converted.value = "—";
    exchangeNote.textContent = "Введите сумму от 0 до 1 млрд с точностью до сотых.";
    return;
  }
  const result = exchangeAmount.valueAsNumber * rates[from] / rates[to];
  converted.value = result.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
  const larger = rates[from] >= rates[to] ? from : to;
  const smaller = larger === from ? to : from;
  const ratio = rates[larger] / rates[smaller];
  exchangeNote.textContent = "Учебный курс · 1 " + larger + " = " +
    ratio.toLocaleString("ru-RU", { maximumFractionDigits: 4 }) + " " + smaller;
}

function savePair() {
  convertCurrency();
  localStorage.setItem("orbita-pair", fromCurrency.value + "/" + toCurrency.value);
}

exchangeAmount.addEventListener("input", convertCurrency);
fromCurrency.addEventListener("change", savePair);
toCurrency.addEventListener("change", savePair);
document.querySelector("#swap").addEventListener("click", () => {
  const previous = fromCurrency.value;
  fromCurrency.value = toCurrency.value;
  toCurrency.value = previous;
  savePair();
});
convertCurrency();

// Категории и условия берём из того же массива, что и в каталоге.
const finder = document.querySelector("#finder");
const category = document.querySelector("#category");
const budget = document.querySelector("#budget");
const matches = document.querySelector("#matches");
loadProducts(() => {
  const categories = new Set(products.map(product => product.category));
  for (const name of categories) category.add(new Option(name, name));
});

finder.addEventListener("change", () => matches.replaceChildren());
finder.addEventListener("submit", event => {
  event.preventDefault();
  const limit = budget.value === "" ? Infinity : Number(budget.value);
  const results = products.filter(product => {
    return (!category.value || product.category === category.value) && product.fee <= limit;
  });
  results.sort((a, b) => a.fee - b.fee);
  matches.replaceChildren();
  if (!results.length) {
    matches.textContent = "Подходящих карт нет. Попробуйте увеличить лимит обслуживания.";
    return;
  }
  for (const product of results) {
    const link = document.createElement("a");
    link.href = "cards.html?card=" + encodeURIComponent(product.name);
    link.textContent = "«" + product.name + "» · " + product.fee + " ₸ в месяц";
    const detail = document.createElement("p");
    detail.textContent = product.benefit;
    matches.append(link, detail);
  }
});
