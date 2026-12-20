const addCard = document.querySelector("#add-card");
const addStatus = document.querySelector("#add-status");
const inventory = document.querySelector("#inventory");
const submissions = document.querySelector("#submissions");
const cardStatus = document.querySelector("#card-status");
const transferStatus = document.querySelector("#transfer-status");
const refresh = document.querySelector("#refresh");

function rowWithText(title, description) {
  const row = document.createElement("article");
  const body = document.createElement("div");
  const heading = document.createElement("h3");
  const detail = document.createElement("p");
  heading.textContent = title;
  detail.className = "muted";
  detail.textContent = description;
  body.append(heading, detail);
  row.append(body);
  return row;
}

function transferRow(transfer) {
  const date = new Date(transfer.created_at).toLocaleString("ru-RU");
  const heading = "№" + transfer.id + " · " + directions[transfer.direction].title +
    " · " + transfer.amount.toLocaleString("ru-RU") + " ₸";
  const detail = date + " · " + accountNames[transfer.source] + " → " + transfer.recipient +
    " · Комиссия " + transfer.fee + " ₸";
  const row = rowWithText(heading, detail);
  if (transfer.message) {
    const note = document.createElement("p");
    note.textContent = transfer.message;
    row.firstElementChild.append(note);
  }
  return row;
}

function cardRow(card) {
  const row = rowWithText(card.name, card.category + " · " + card.fee + " ₸ в месяц");
  const remove = document.createElement("button");
  remove.className = "remove-card";
  remove.textContent = "Удалить";
  remove.setAttribute("aria-label", "Удалить карту «" + card.name + "»");
  remove.addEventListener("click", async () => {
    if (!confirm("Удалить карту «" + card.name + "» из каталога?")) return;
    remove.disabled = true;
    try {
      await requestJSON("/api/cards/" + card.id, { method: "DELETE" });
      row.remove();
      cardStatus.textContent = "Карта «" + card.name + "» удалена.";
    } catch (error) {
      cardStatus.textContent = error.message;
      remove.disabled = false;
    }
  });
  row.append(remove);
  return row;
}

async function loadList(url, container, status, makeRow, empty) {
  status.textContent = "Загрузка…";
  container.replaceChildren();
  try {
    const rows = await requestJSON(url);
    container.replaceChildren(...rows.map(makeRow));
    status.textContent = rows.length ? "" : empty;
  } catch (error) {
    status.textContent = error.message;
  }
}

async function refreshLists() {
  refresh.disabled = true;
  addCard.querySelector("button").disabled = true;
  await Promise.all([
    loadList("/api/cards", inventory, cardStatus, cardRow, "В каталоге нет карт."),
    loadList("/api/transfers", submissions, transferStatus, transferRow, "Переводов пока нет.")
  ]);
  refresh.disabled = false;
  addCard.querySelector("button").disabled = false;
}

addCard.addEventListener("submit", async event => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(addCard));
  values.fee = Number(values.fee);
  const button = addCard.querySelector("button");
  button.disabled = true;
  refresh.disabled = true;
  addStatus.textContent = "Сохраняем…";
  try {
    const card = await postJSON("/api/cards", values);
    addStatus.textContent = "Карта «" + card.name + "» добавлена.";
    addCard.reset();
    await refreshLists();
  } catch (error) {
    addStatus.textContent = error.message;
  } finally {
    button.disabled = false;
    refresh.disabled = false;
  }
});

refresh.addEventListener("click", refreshLists);
window.addEventListener("pageshow", refreshLists);
