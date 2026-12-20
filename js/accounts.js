// Общие учебные счета для страниц «Мой банк» и «Переводы».
const accountNames = { card: "Карта «Спутник»", deposit: "Вклад «Орбита»" };

function readAccounts() {
  const saved = localStorage.getItem("orbita-demo-accounts-v1");
  if (saved) return JSON.parse(saved);
  return { card: 245000, deposit: 600000, history: [] };
}

function saveAccounts(accounts) {
  localStorage.setItem("orbita-demo-accounts-v1", JSON.stringify(accounts));
}

function money(value) {
  return value.toLocaleString("ru-RU") + " ₸";
}
