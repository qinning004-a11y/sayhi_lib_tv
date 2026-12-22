import { request } from "./request";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleCheck,
  Gift,
  LogOut,
  Mail,
  LockKeyhole,
  MessagesSquare,
  Wallet,
  Eye,
  EyeOff,
  Zap,
  FolderClosed,
  Heart,
} from "lucide-react";
import { plans, welcome, rechargeMs } from "./plans";

const fmt = (n) => n.toLocaleString("zh-CN");
const time = (t) => new Date(t).toLocaleString("zh-CN", { hour12: false });
async function send(data) {
  const r = await request("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "操作失败，请重试");
  return result.user;
}
export function Auth({ done }) {
  const [register, toggle] = useState(false),
    [error, warn] = useState(""),
    [busy, setBusy] = useState(false),
    [visible, show] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (register && fields.password !== fields.confirm)
      return warn("两次输入的密码不一致");
    setBusy(true);
    warn("");
    try {
      done(await send({ ...fields, action: register ? "register" : "login" }));
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="auth" onSubmit={submit}>
      <img src="./purple.svg" alt="SayHi TV" width="52" />
      <h2>{register ? "创建账号" : "登录 SayHi TV"}</h2>
      <p>
        {process.env.NEXT_PUBLIC_PAGES
          ? "浏览器本地演示，请用测试邮箱和独立密码"
          : register
            ? "注册后自动登录，无需邮箱验证码"
            : "登录后继续编辑项目，查看积分和账单"}
      </p>
      <label>
        <Mail size={17} />
        <input
          aria-label="邮箱"
          type="email"
          name="email"
          placeholder="邮箱地址"
          required
          autoComplete="email"
        />
      </label>
      <label>
        <LockKeyhole size={17} />
        <input
          aria-label="密码"
          type={visible ? "text" : "password"}
          name="password"
          placeholder="输入密码"
          required
          autoComplete={register ? "new-password" : "current-password"}
        />
        <button
          type="button"
          aria-label={visible ? "隐藏密码" : "显示密码"}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </label>
      {register && (
        <label>
          <LockKeyhole size={17} />
          <input
            aria-label="确认密码"
            type={visible ? "text" : "password"}
            name="confirm"
            placeholder="再次输入密码"
            required
            autoComplete="new-password"
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "请稍候…" : register ? "注册并登录" : "登录"}
        <ArrowRight size={16} />
      </button>
      <div>
        {register ? "已有账号？" : "还没有账号？"}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            toggle(!register);
            warn("");
            show(false);
          }}
        >
          {register ? "去登录" : "立即注册"}
        </button>
      </div>
    </form>
  );
}
export function Profile({ user, go, projects, likes, change }) {
  const [error, warn] = useState("");
  return (
    <section className="account">
      <h2>个人中心</h2>
      <div className="box identity">
        <b className="user">{user.email[0].toUpperCase()}</b>
        <div>
          <h2>{user.email.split("@")[0]}</h2>
          <p>{user.email}</p>
          <small>注册于 {time(user.created)}</small>
        </div>
        <button
          onClick={async () => {
            try {
              await send({ action: "logout" });
              change(null);
              go(0);
            } catch (e) {
              warn(e.message);
            }
          }}
        >
          <LogOut size={16} />
          退出登录
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="methods">
        {[
          [Wallet, "积分余额", user.balance, 6, "去充值"],
          [FolderClosed, "我的项目", projects, 1, "查看项目"],
          [Heart, "我的收藏", likes, 4, "查看收藏"],
        ].map(([Icon, title, count, index, label]) => (
          <button key={index} className="box stat" onClick={() => go(index)}>
            <span>
              <Icon size={18} />
              {title}
            </span>
            <strong>{fmt(count)}</strong>
            <span>
              {label}
              <ArrowUpRight size={15} />
            </span>
          </button>
        ))}
      </div>
      <History user={user} />
    </section>
  );
}
function History({ user, bills = false }) {
  const rows = user?.rows || [];
  const entries =
    bills || !user
      ? rows
      : [
          ...rows,
          {
            id: 0,
            created: user.created,
            plan: "注册赠送",
            points: welcome,
            balance: welcome,
          },
        ];
  return (
    <div className="box">
      <h2>{bills ? "充值账单" : "积分流水"}</h2>
      <div className="ledger">
        <table>
          <thead>
            <tr>
              {(bills
                ? ["时间 / 套餐", "来源", "到账积分", "实收金额"]
                : ["时间 / 说明", "积分变动", "变动后余额"]
              ).map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.plan}
                  <small>{time(r.created)}</small>
                </td>
                {bills && <td>商家代付 · 演示</td>}
                <td className="gain">+{fmt(r.points)}</td>
                <td>{bills ? "¥0.00" : fmt(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!entries.length && (
        <p className="placeholder">
          {user ? "暂无充值记录" : "登录后查看记录"}
        </p>
      )}
    </div>
  );
}
function Processing({ amount }) {
  const dialog = useRef(null);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    const start = performance.now();
    const timer = setInterval(() => {
      setElapsed(Math.min(performance.now() - start, rechargeMs));
    }, 50);
    return () => {
      clearInterval(timer);
      el.close();
    };
  }, []);
  const left = Math.ceil((rechargeMs - elapsed) / 1000);
  return (
    <dialog
      className="processing"
      ref={dialog}
      aria-label="商家代付中"
      onCancel={(e) => e.preventDefault()}
    >
      <div>
        <Gift size={26} />
      </div>
      <h2>商家代付中</h2>
      <p>预计到账 {fmt(amount)} 积分 · 模拟充值</p>
      <progress value={elapsed} max={rechargeMs} aria-label="充值进度" />
      <small role="status">
        {left ? "预计还需 " + left + " 秒" : "正在更新余额…"}
      </small>
    </dialog>
  );
}
export function WalletPage({ user, change, login }) {
  const [index, select] = useState(0),
    [busy, setBusy] = useState(false),
    [message, notify] = useState(""),
    [error, warn] = useState("");
  const pack = plans[index],
    amount = pack.points + pack.gift;
  async function confirm() {
    if (busy) return;
    if (!user) return login();
    setBusy(true);
    notify("");
    warn("");
    try {
      const next = await send({
        action: "recharge",
        plan: index,
        nonce: crypto.randomUUID(),
      });
      change(next);
      notify("商家代付演示完成，已到账 " + fmt(amount) + " 积分");
    } catch (e) {
      warn(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="account">
      <div className="walletTitle">
        {busy && <Processing amount={amount} />}
        <h2>充值中心</h2>
        <span>
          <Zap size={18} />
          {user ? fmt(user.balance) : "—"} 积分
        </span>
      </div>
      <div className="box">
        <h3>选择套餐</h3>
        <div className="packs">
          {plans.map((p, i) => (
            <button
              key={p.name}
              aria-pressed={index === i}
              disabled={busy}
              onClick={() => {
                select(i);
                notify("");
                warn("");
              }}
            >
              <span>{p.name}</span>
              {index === i && <CircleCheck size={18} />}
              <div>
                <strong>{fmt(p.points)}</strong> 积分{" "}
                <em>赠 {fmt(p.gift)} 积分</em>
              </div>
              <div>
                <b>¥{p.price}</b>
                <del>¥{p.original}</del>
              </div>
            </button>
          ))}
        </div>
        <h3>支付方式</h3>
        <div className="methods pay">
          <button disabled>
            <i>支</i>支付宝<small>暂未开通</small>
          </button>
          <button disabled>
            <i>
              <MessagesSquare size={21} />
            </i>
            微信支付<small>暂未开通</small>
          </button>
          <button aria-pressed="true">
            <i>
              <Gift size={20} />
            </i>
            商家代付
            <CircleCheck size={18} />
          </button>
        </div>
        <div className="summary">
          <div>
            <h3>预计到账 {fmt(amount)} 积分</h3>
            <p>由商家代付，你无需付款。本次仅模拟积分到账。</p>
          </div>
          <button disabled={busy} className="primary" onClick={confirm}>
            {busy ? "处理中…" : user ? "确认商家代付" : "登录后使用商家代付"}
          </button>
        </div>
        {message && (
          <div className="gain" role="status">
            <Check size={16} /> {message}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      <History user={user} bills />
      <History user={user} />
    </section>
  );
}
