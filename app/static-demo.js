import { plans, rechargeMs, welcome } from "./plans";

// Browser-only simulation on GitHub Pages. Never send demo credentials to a server.
const key = "sayhi_lib_tv:v1:";
const read = (k, initial = null) =>
  JSON.parse(localStorage.getItem(key + k)) ?? initial;
const write = (k, v) => localStorage.setItem(key + k, JSON.stringify(v));
const fail = (error) => Response.json({ error }, { status: 400 });
async function passwordHash(password, salt) {
  const encoder = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 600000,
      salt: encoder.encode(salt),
    },
    secret,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
export async function demoRequest(path, options) {
  const body = options?.body ? JSON.parse(options.body) : null;
  const active = read("active");
  let user = active && read("user:" + active);
  if (path === "/api/graph") {
    const scope = "graphs:" + (user?.id || "guest");
    const projects = read(scope, []);
    if (!body) return Response.json(projects);
    write(scope, [body, ...projects.filter((p) => p.id !== body.id)]);
    return Response.json({ ok: true });
  }
  if (!body) return Response.json({ user });
  if (body.action === "logout") {
    write("active", null);
    return Response.json({ user: null });
  }
  if (body.action === "recharge") {
    const pack = plans[body.plan];
    if (!user || !pack) return fail("请重新登录");
    await new Promise((done) => setTimeout(done, rechargeMs));
    if (active !== read("active")) return fail("账号已切换，请重试");
    user = read("user:" + active);
    if (!user.rows.some((row) => row.id === body.nonce)) {
      const points = pack.points + pack.gift;
      user.balance += points;
      user.rows.unshift({
        id: body.nonce,
        points,
        plan: pack.name,
        balance: user.balance,
        created: Date.now(),
      });
      write("user:" + active, user);
    }
    return Response.json({ user });
  }
  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email))
    return fail("请输入有效的邮箱地址");
  if (!body.password) return fail("请输入密码");
  const account = read("account:" + email);
  if (body.action === "register") {
    if (body.password !== body.confirm) return fail("两次输入的密码不一致");
    if (account) return fail("该邮箱已注册，请直接登录");
    const id = crypto.randomUUID();
    const hash = await passwordHash(body.password, id);
    user = { id, email, created: Date.now(), balance: welcome, rows: [] };
    write("user:" + id, user);
    write("account:" + email, { id, hash });
  } else {
    if (
      !account ||
      account.hash !== (await passwordHash(body.password, account.id))
    )
      return fail("邮箱或密码错误");
    user = read("user:" + account.id);
  }
  write("active", user.id);
  return Response.json({ user });
}
