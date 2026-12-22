"use client";
import { request } from "./request";
import { useState, useEffect } from "react";
import {
  House,
  FolderClosed,
  Boxes,
  Heart,
  CircleHelp,
  Search,
  Plus,
  Play,
  Workflow,
  X,
  Zap,
  Compass,
  ArrowRight,
} from "lucide-react";
import clips from "./clips.json";
import { Auth, Profile, WalletPage } from "./account";
import { UserRound, Wallet } from "lucide-react";
import Launch from "./launch";
import Studio from "./studio";

const types = ["国风", "动画", "国风", "剧情", "动画", "广告", "剧情", "剧情"];
const nav = [
  ["首页", House],
  ["项目", FolderClosed],
  ["发现", Compass],
  ["工作流", Boxes],
  ["收藏", Heart],
  ["个人中心", UserRound],
  ["充值", Wallet],
];
function Logo() {
  return (
    <strong className="logo">
      <img src="./purple.svg" alt="" />
      SayHi<span>TV</span>
    </strong>
  );
}
export default function Home() {
  const [user, change] = useState(null);
  const favoriteKey = user ? "favorites-" + user.id : "favorites";
  useEffect(() => {
    let active = true;
    request("/api/account")
      .then((r) => r.json())
      .then((data) => {
        if (active) change(data.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    like(JSON.parse(localStorage.getItem(favoriteKey) || "[]"));
  }, [favoriteKey]);
  const [page, setPage] = useState(0),
    [modal, setModal] = useState(null),
    [studio, open] = useState(null);
  const [projects, setProjects] = useState([]),
    [likes, like] = useState([]),
    [filter, choose] = useState("全部"),
    [query, search] = useState("");
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  useEffect(() => {
    let active = true;
    if (!studio)
      request("/api/graph")
        .then((r) => r.json())
        .then((data) => {
          if (active) setProjects(data);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [studio, user?.id]);
  function go(i) {
    if (i === 5 && !user) {
      setModal("auth");
      return;
    }
    setPage(i);
    choose("全部");
    search("");
    window.scrollTo(0, 0);
  }
  function start(clip, tool = 0, project = null, options = {}) {
    setModal(null);
    open({ clip, tool, project, ...options });
  }
  if (studio) return <Studio {...studio} exit={() => open(null)} />;

  const shown =
    page === 1
      ? projects.map((p) => p.clip)
      : page === 3
        ? [0, 1]
        : [0, 1, 2, 3, 4, 5, 6, 7];
  const toggle = (i) => {
    let next = likes.includes(i)
      ? likes.filter((x) => x !== i)
      : likes.concat(i);
    like(next);
    localStorage.setItem(favoriteKey, JSON.stringify(next));
  };
  return (
    <>
      <header>
        <button aria-label="返回首页" onClick={() => go(0)}>
          <Logo />
        </button>
        <div className="spacer" />
        <button title="积分充值" className="credit" onClick={() => go(6)}>
          <Zap size={15} fill="currentColor" />{" "}
          {user ? user.balance.toLocaleString("zh-CN") : "充值"}
        </button>
        <i />
        <button title="使用帮助" onClick={() => setModal("help")}>
          <CircleHelp size={19} />
        </button>
        {user ? (
          <button className="user" title="个人中心" onClick={() => go(5)}>
            {user.email[0].toUpperCase()}
          </button>
        ) : (
          <button className="primary signin" onClick={() => setModal("auth")}>
            登录 / 注册
          </button>
        )}
      </header>
      <aside>
        {nav.map(([name, Icon], i) => (
          <button
            key={i}
            className={page === i ? "active" : ""}
            onClick={() => go(i)}
          >
            <Icon size={21} />
            {name}
          </button>
        ))}
      </aside>
      <main>
        {page === 5 && user ? (
          <Profile
            {...{ user, go, change }}
            projects={projects.length}
            likes={likes.length}
          />
        ) : page === 6 ? (
          <WalletPage {...{ user, change }} login={() => setModal("auth")} />
        ) : (
          <>
            {page === 0 && (
              <Launch {...{ projects, start, go }} preview={setModal} />
            )}
            <div className="heading">
              <h2>
                {
                  [
                    "创作精选",
                    "我的项目",
                    "发现作品",
                    "示例工作流",
                    "我的收藏",
                  ][page]
                }
              </h2>
              {[0, 2].includes(page) && (
                <div className="filters">
                  {["全部", "国风", "动画", "剧情", "广告"].map((t) => (
                    <button
                      key={t}
                      className={filter === t ? "chosen" : ""}
                      onClick={() => choose(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              <div className="spacer" />
              {page === 1 ? (
                <button className="primary" onClick={() => start(0, 1)}>
                  <Plus size={16} />
                  新建画布
                </button>
              ) : (
                <label>
                  <Search size={16} />
                  <input
                    placeholder="搜索作品或创作者"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              )}
            </div>
            <div className="grid">
              {shown.map((i, j) => {
                const item = clips[i],
                  project = page === 1 ? projects[j] : null,
                  title = project?.name || item.title;
                if (
                  (page === 4 && !likes.includes(i)) ||
                  (filter !== "全部" && filter !== types[i]) ||
                  !(title + item.nickname)
                    .toLowerCase()
                    .includes(query.toLowerCase())
                )
                  return null;
                return (
                  <article key={project?.id || i}>
                    <button
                      className="cover"
                      onClick={() =>
                        page === 1 || page === 3
                          ? start(i, 0, project)
                          : setModal(i)
                      }
                      onMouseEnter={(e) =>
                        e.currentTarget
                          .querySelector("video")
                          .play()
                          .catch(() => {})
                      }
                      onMouseLeave={(e) =>
                        e.currentTarget.querySelector("video").load()
                      }
                    >
                      <video
                        muted
                        loop
                        playsInline
                        preload="none"
                        src={"./" + i + ".mp4"}
                        poster={"./c" + i + ".jpg"}
                      />
                      <span className="duration">
                        <Play size={11} fill="white" />
                        {clips[i].time}
                      </span>
                    </button>
                    <div className="info">
                      <button
                        className="title"
                        onClick={() =>
                          project || page === 3
                            ? start(i, 0, project)
                            : setModal(i)
                        }
                      >
                        {title}
                      </button>
                      <button aria-label="收藏" onClick={() => toggle(i)}>
                        <Heart
                          size={17}
                          color={likes.includes(i) ? "#ff7594" : "#909197"}
                          fill={likes.includes(i) ? "#ff7594" : "none"}
                        />
                      </button>
                    </div>
                    <div className="author">
                      <img src={"./a" + i + ".jpg"} alt="" />
                      {project ? "我的画布" : item.nickname}
                      <div className="spacer" />
                      <button onClick={() => start(i, 0, project)}>
                        <Workflow size={14} />
                        {project ? "编辑" : "工作流"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="empty">
              {page === 4
                ? "点击作品旁的爱心即可收藏"
                : page === 1
                  ? "新建画布或打开工作流，项目将自动保存在这里"
                  : "没有匹配的作品"}
            </div>
          </>
        )}
      </main>
      {modal !== null && (
        <div className="veil" onClick={() => setModal(null)}>
          <section className="dialog" onClick={(e) => e.stopPropagation()}>
            <button className="close round" onClick={() => setModal(null)}>
              <X size={19} />
            </button>
            {modal === "auth" ? (
              <Auth
                done={(u) => {
                  change(u);
                  setModal(null);
                  if (page !== 6) {
                    setPage(5);
                    window.scrollTo(0, 0);
                  }
                }}
              />
            ) : modal === "help" ? (
              <div className="help">
                <h2>创作指南</h2>
                <p>点击封面播放短片，点击「工作流」进入画布。</p>
                <p>
                  拖动节点调整位置，拖动圆点连接节点。滚轮缩放，拖动空白处平移。
                </p>
                <p>
                  本地演示使用预置素材模拟生成，不消耗积分。项目自动保存至本机。
                </p>
              </div>
            ) : (
              <>
                <video
                  controls
                  autoPlay
                  playsInline
                  src={"./" + modal + ".mp4"}
                />
                <footer>
                  <div>
                    <h2>{clips[modal].title}</h2>
                    <small>{clips[modal].nickname} · LibTV 精选片段</small>
                  </div>
                  <button className="primary" onClick={() => start(modal)}>
                    使用工作流
                    <ArrowRight size={16} />
                  </button>
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
