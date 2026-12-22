import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { database, currentUser, sessionKey, digest, validRequest } from "../db";
import { plans, welcome, rechargeMs } from "../../plans";
import { setTimeout as delay } from "node:timers/promises";
const derive = promisify(scrypt);
const fail = (error, status = 400) => Response.json({ error }, { status });
function profile(db, user) {
  if (!user) return NextResponse.json({ user: null });
  const rows = db
    .prepare(
      "SELECT id,plan,points,created FROM credits WHERE uid=? ORDER BY id",
    )
    .all(user.id);
  let balance = welcome;
  for (const row of rows) row.balance = balance += row.points;
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      created: user.created,
      balance,
      rows: rows.reverse(),
    },
  });
}
export function GET(req) {
  const db = database();
  try {
    return profile(db, currentUser(db, req));
  } finally {
    db.close();
  }
}
export async function POST(req) {
  if (!validRequest(req)) return fail("请求无效", 403);
  const { action, email, password, confirm, plan, nonce } =
    (await req.json().catch(() => null)) || {};
  const db = database();
  try {
    if (action === "logout") {
      db.prepare("DELETE FROM sessions WHERE token=?").run(sessionKey(req));
      const res = profile(db, null);
      res.cookies.delete("sayhi_session");
      return res;
    }
    if (action === "recharge") {
      const user = currentUser(db, req);
      if (!user) return fail("请先登录", 401);
      const pack = Number.isInteger(plan) && plans[plan];
      if (!pack || typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce))
        return fail("套餐无效");
      await delay(rechargeMs);
      if (currentUser(db, req)?.id !== user.id) return fail("请重新登录", 401);
      db.prepare(
        "INSERT OR IGNORE INTO credits(uid,plan,points,created,nonce) VALUES (?,?,?,?,?)",
      ).run(user.id, pack.name, pack.points + pack.gift, Date.now(), nonce);
      return profile(db, user);
    }
    if (!["register", "login"].includes(action)) return fail("操作无效");
    const address = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(address) ||
      address.length > 254
    )
      return fail("请输入有效的邮箱地址");
    if (typeof password !== "string" || !password) return fail("请输入密码");
    if (action === "register" && password !== confirm)
      return fail("两次输入的密码不一致");
    let user = db.prepare("SELECT * FROM users WHERE email=?").get(address);
    const salt = user?.salt || randomBytes(16).toString("hex");
    const hash = await derive(password, salt, 64);
    if (action === "register") {
      const result = db
        .prepare(
          "INSERT OR IGNORE INTO users(email,salt,hash,created) VALUES (?,?,?,?)",
        )
        .run(address, salt, hash.toString("hex"), Date.now());
      if (!result.changes) return fail("该邮箱已注册，请直接登录", 409);
      user = db
        .prepare("SELECT id,email,created FROM users WHERE email=?")
        .get(address);
    } else if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, "hex")))
      return fail("邮箱或密码错误", 401);
    const token = randomBytes(32).toString("hex"),
      maxAge = 30 * 86400;
    db.prepare("DELETE FROM sessions WHERE token=? OR expires<=?").run(
      sessionKey(req),
      Date.now(),
    );
    db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(
      digest(token),
      user.id,
      Date.now() + maxAge * 1000,
    );
    const res = profile(db, user);
    res.cookies.set("sayhi_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge,
    });
    return res;
  } finally {
    db.close();
  }
}
