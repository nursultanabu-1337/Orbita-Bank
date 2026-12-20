// Одни и те же правила для формы, сервера и истории операций.
const accountNames = { card: "Карта «Спутник»", deposit: "Вклад «Орбита»" };
const recipients = {
  external: ["Дана · Банк Север ·· 7102", "Тимур · Банк Алатау ·· 5391"],
  abroad: ["Мира · Кыргызстан ·· 9152", "Дамир · Узбекистан ·· 8826"]
};
const directions = {
  orbita: { title: "На карту Орбита Банка", rate: 0 },
  external: { title: "На карту другого банка", rate: 1 },
  abroad: { title: "Международный перевод", rate: 2 },
  own: { title: "Между своими счетами", rate: 0 }
};

function otherAccount(source) {
  return source === "card" ? "deposit" : "card";
}

function commission(direction, amount) {
  return Math.ceil(amount * directions[direction].rate / 100);
}

function calculateAccounts(transfers) {
  const balances = { card: 245000, deposit: 600000, history: [] };
  for (const transfer of transfers) {
    const { source, direction, amount, fee } = transfer;
    balances[source] -= amount + fee;
    let title = directions[direction].title;
    if (direction === "own") {
      const destination = otherAccount(source);
      balances[destination] += amount;
      title = accountNames[source] + " → " + accountNames[destination];
    }
    balances.history.push({ title, direction, date: transfer.created_at, amount: amount + fee });
  }
  return balances;
}

if (typeof module !== "undefined") {
  module.exports = { accountNames, recipients, directions, otherAccount, commission, calculateAccounts };
}
