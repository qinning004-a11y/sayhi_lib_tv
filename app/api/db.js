import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
export function database() {
  const db = new DatabaseSync(process.env.STUDIO_DB || "studio.sqlite");
  db.exec(`
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT,hash TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS credits(id INTEGER PRIMARY KEY,uid INTEGER,plan TEXT,points INTEGER,created INTEGER,nonce TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY,graph TEXT NOT NULL,updated INTEGER,owner INTEGER DEFAULT 0);
 `);
  if (
    !db
      .prepare("PRAGMA table_info(projects)")
      .all()
      .some((c) => c.name === "owner")
  )
    db.exec("ALTER TABLE projects ADD COLUMN owner INTEGER DEFAULT 0");
  return db;
}
export function digest(token) {
  return createHash("sha256").update(token).digest("hex");
}
export function sessionKey(req) {
  return digest(req.cookies.get("sayhi_session")?.value || "");
}
export function currentUser(db, req) {
  return db
    .prepare(
      "SELECT id,email,created FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?",
    )
    .get(sessionKey(req), Date.now());
}
export function validRequest(req) {
  const origin = req.headers.get("origin");
  return (
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
    (!origin ||
      (URL.canParse(origin) &&
        new URL(origin).host === req.headers.get("host")))
  );
}
