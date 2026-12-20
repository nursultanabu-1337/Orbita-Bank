const express = require("express");
const path = require("node:path");
const fs = require("node:fs");
const connect = require("./database/connect");
const { accountNames, recipients, directions, otherAccount, commission, calculateAccounts } = require("./js/ledger");

const app = express();
let pool;
app.use(express.json({ limit: "16kb" }));
// Отдаём только страницы и публичные ресурсы сайта.
for (const folder of ["js", "css", "images"]) {
  app.use("/" + folder, express.static(path.join(__dirname, folder)));
}
for (const page of ["index", "cards", "bank", "transfers", "admin"]) {
  app.get("/" + page + ".html", (req, res) => res.sendFile(path.join(__dirname, page + ".html")));
}
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function validText(value, max) {
  return typeof value === "string" && value.trim().length > 0 &&
    value.length <= max && !value.includes("\0");
}

function invalid(res, error) {
  return res.status(400).json({ error });
}

app.get("/api/cards", async (req, res) => {
  const result = await pool.query("SELECT * FROM cards ORDER BY id");
  res.json(result.rows);
});

const images = fs.readdirSync(path.join(__dirname, "images"))
  .filter(name => name.endsWith(".jpg")).map(name => "images/" + name);

app.post("/api/cards", async (req, res) => {
  const { name, category, benefit, fee, image } = req.body || {};
  if (!validText(name, 60) || !validText(category, 40) || !validText(benefit, 150)) {
    return invalid(res, "Укажите название, категорию и условия кешбэка в пределах лимита.");
  }
  if (!Number.isInteger(fee) || fee < 0 || fee > 1000000) {
    return invalid(res, "Укажите стоимость от 0 до 1 000 000 ₸ целым числом.");
  }
  if (!images.includes(image)) return invalid(res, "Выберите изображение карты.");
  const result = await pool.query(
    "INSERT INTO cards (name, category, benefit, fee, image) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (name) DO NOTHING RETURNING *",
    [name.trim(), category.trim(), benefit.trim(), fee, image]
  );
  if (!result.rowCount) return invalid(res, "Карта с таким названием уже есть.");
  res.status(201).json(result.rows[0]);
});

app.delete("/api/cards/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isInteger(id) && id > 0 && id <= 2147483647) {
    const result = await pool.query("DELETE FROM cards WHERE id = $1", [id]);
    if (result.rowCount) return res.status(204).end();
  }
  res.status(404).json({ error: "Карта не найдена." });
});

function isUuid(value) {
  return typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value);
}

app.get("/api/transfers", async (req, res) => {
  const wallet = req.query.wallet;
  if (wallet !== undefined && !isUuid(wallet)) return invalid(res, "Неверный код кабинета.");
  const result = await pool.query(
    "SELECT id, direction, source, recipient, amount, fee, message, created_at FROM transfers WHERE ($1::uuid IS NULL OR wallet = $1) ORDER BY id DESC",
    [wallet || null]
  );
  res.json(result.rows);
});

function transferError(data) {
  const { requestId, wallet, direction, source, recipient, amount, message = "" } = data;
  if (!isUuid(wallet) || !isUuid(requestId)) return "Проверьте код кабинета и операции.";
  if (typeof direction !== "string" || !Object.hasOwn(directions, direction)) return "Выберите направление.";
  if (source !== "card" && !(direction === "own" && source === "deposit")) return "Выберите счёт.";
  if (!Number.isInteger(amount) || amount < 1 || amount > 845000) return "Проверьте сумму перевода.";
  if (!validText(recipient, 100)) return "Укажите получателя.";
  if (direction === "orbita" && !/^\+7\d{10}$/.test(recipient)) return "Проверьте телефон получателя.";
  if (direction === "own" && recipient !== accountNames[otherAccount(source)]) return "Выберите второй счёт.";
  if (recipients[direction] && !recipients[direction].includes(recipient)) return "Выберите учебного получателя.";
  if (typeof message !== "string" || message.length > 300 || message.includes("\0")) return "Проверьте сообщение.";
}

app.post("/api/transfers", async (req, res) => {
  const error = transferError(req.body || {});
  if (error) return invalid(res, error);
  const { requestId, wallet, direction, source, recipient, amount, message = "" } = req.body;
  const fee = commission(direction, amount);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Переводы из двух вкладок одного кабинета проверяем по очереди.
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [wallet]);
    const history = await client.query("SELECT * FROM transfers WHERE wallet = $1 ORDER BY id DESC", [wallet]);
    const previous = history.rows.find(row => row.request_id === requestId);
    const accounts = calculateAccounts(history.rows);
    if (previous) {
      await client.query("ROLLBACK");
      if (previous.amount !== amount || previous.direction !== direction || previous.source !== source ||
          previous.recipient !== recipient || previous.message !== message) {
        return invalid(res, "Код операции уже использован.");
      }
      return res.status(201).json({ id: previous.id, fee, accounts });
    }
    if (amount + fee > accounts[source]) {
      await client.query("ROLLBACK");
      return invalid(res, "Недостаточно средств с учётом комиссии.");
    }
    const saved = await client.query(
      "INSERT INTO transfers (request_id,wallet,direction,source,recipient,amount,fee,message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
      [requestId, wallet, direction, source, recipient, amount, fee, message]
    );
    await client.query("COMMIT");
    const transfer = saved.rows[0];
    res.status(201).json({ id: transfer.id, fee, accounts: calculateAccounts([transfer, ...history.rows]) });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.use("/api", (req, res) => res.status(404).json({ error: "Маршрут не найден." }));
app.use((error, req, res, next) => {
  if (error.status === 400 || error.status === 413 || error.code === "23505") {
    return invalid(res, "Проверьте формат и размер данных.");
  }
  console.error(error.message);
  res.status(500).json({ error: "Ошибка сервера. Попробуйте позже." });
});

async function start() {
  pool = await connect();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, "127.0.0.1", () => console.log("Орбита Банк · http://localhost:" + port));
}

start().catch(error => {
  console.error("Ошибка запуска:", error.message);
  process.exit(1);
});
