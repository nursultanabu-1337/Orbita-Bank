const walletStatus = document.querySelector("#wallet-status");
let wallet = localStorage.getItem("orbita-wallet");
if (!wallet) {
  wallet = crypto.randomUUID();
  localStorage.setItem("orbita-wallet", wallet);
}
const accountKey = "orbita-demo-accounts-v1";

function readAccounts() {
  try {
    const saved = JSON.parse(localStorage.getItem(accountKey));
    if (saved && Number.isInteger(saved.card) && Number.isInteger(saved.deposit) &&
        Array.isArray(saved.history)) return saved;
  } catch {
    // При повреждении кэша восстановим баланс из базы после загрузки.
  }
  return calculateAccounts([]);
}

function saveAccounts(accounts) {
  localStorage.setItem(accountKey, JSON.stringify(accounts));
}

let accountVersion = 0;
async function refreshAccounts(render) {
  const version = ++accountVersion;
  walletStatus.textContent = "Обновляем счета…";
  try {
    const rows = await requestJSON("/api/transfers?wallet=" + wallet);
    if (version !== accountVersion) return;
    saveAccounts(calculateAccounts(rows));
    walletStatus.textContent = "";
    render(rows);
  } catch (error) {
    walletStatus.textContent = error.message + " Суммы могут быть устаревшими.";
  }
}

function money(value) {
  return value.toLocaleString("ru-RU") + " ₸";
}
