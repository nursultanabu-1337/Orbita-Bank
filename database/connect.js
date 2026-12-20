const fs = require("node:fs");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { Pool } = require("pg");

const root = path.join(__dirname, "..");
const data = path.join(root, ".pgdata");
const env = path.join(root, ".env");
const bin = path.join(root, "node_modules/@embedded-postgres/windows-x64/native/bin");

function run(program, args) {
  return execFileSync(path.join(bin, program + ".exe"), args, {
    windowsHide: true, stdio: "ignore", timeout: 45000
  });
}

function configure() {
  if (!fs.existsSync(env)) {
    if (!fs.existsSync(bin) || fs.existsSync(data)) {
      throw new Error("Настройте .env для PostgreSQL по образцу .env.example.");
    }
    const password = randomBytes(24).toString("hex");
    fs.writeFileSync(env, [
      "LOCAL_POSTGRES=true", "PGHOST=127.0.0.1", "PGPORT=55432",
      "PGDATABASE=postgres", "PGUSER=orbita", "PGPASSWORD=" + password, ""
    ].join("\n"), { flag: "wx", mode: 0o600 });
  }
  require("dotenv").config({ path: env, quiet: true, override: true });
  if (process.env.LOCAL_POSTGRES !== "true") return;
  if (!fs.existsSync(path.join(data, "PG_VERSION"))) {
    const temporary = env + ".init-" + process.pid;
    fs.writeFileSync(temporary, process.env.PGPASSWORD, { flag: "wx", mode: 0o600 });
    try {
      run("initdb", ["-D", data, "-U", process.env.PGUSER, "--pwfile=" + temporary,
        "--auth=scram-sha-256", "--encoding=UTF8", "--locale=C"]);
    } finally {
      fs.unlinkSync(temporary);
    }
  }
  try {
    run("pg_ctl", ["status", "-D", data]);
  } catch (error) {
    if (error.status !== 3) throw error;
    const port = Number(process.env.PGPORT);
    if (!Number.isInteger(port)) throw new Error("Проверьте PGPORT.");
    run("pg_ctl", ["start", "-D", data, "-w", "-l", path.join(root, ".postgres.log"),
      "-o", "-h 127.0.0.1 -p " + port]);
  }
}

async function connect() {
  configure();
  const pool = new Pool({ connectionTimeoutMillis: 4000 });
  pool.on("error", error => console.error(error.message));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(140013, 1)");
    const existing = await client.query("SELECT to_regclass('public.cards') AS cards");
    await client.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
    // Повторный запуск не возвращает удалённые администратором карты.
    if (!existing.rows[0].cards) {
      await client.query(fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8"));
    }
    await client.query("COMMIT");
    return pool;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = connect;
