import { useState, useEffect } from "react";
import {
  Plus,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Workflow,
  Video,
  Image as Photo,
  Layers,
  Clapperboard,
  FileText,
  Orbit,
  Box,
  Wind,
  Aperture,
  AudioLines,
  Origami,
  Hexagon,
  Flower,
  Shapes,
  Sparkles,
  GalleryVerticalEnd,
  Film,
  Grid2X2,
  MessageSquare,
  Braces,
} from "lucide-react";
import { images, videos } from "./models";
const marks = [
  Orbit,
  Origami,
  AudioLines,
  Wind,
  Aperture,
  Box,
  Flower,
  Hexagon,
  Shapes,
  Layers,
  GalleryVerticalEnd,
  Sparkles,
];
const modes = ["画布创作", "对话创作", "代码成片"];
const actions = [
  [Video, "视频生成", 2],
  [Photo, "图片生成", 3],
  [Clapperboard, "分镜设计", 5],
  [FileText, "剧本创作", 4],
  [Workflow, "示例工作流", 0],
  [Film, "短片预览", -1],
];
const banners = [
  [0, "雪梦蝶", "东方幻想"],
  [1, "圣诞夜", "冬日童话"],
  [5, "星河之光", "珠宝广告"],
  [2, "游梦丹青", "国风动画"],
];
function Carousel({ start, preview }) {
  const [slide, set] = useState(0),
    [hold, pause] = useState(false);
  const [clip, title, genre] = banners[slide];
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => set((slide + 1) % banners.length), 7500);
    return () => clearTimeout(t);
  }, [slide, hold]);
  return (
    <section
      className="showreel"
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
    >
      <video
        key={clip}
        src={"./" + clip + ".mp4"}
        poster={"./f" + clip + ".jpg"}
        autoPlay
        muted
        loop
        playsInline
      />
      <div className="edition">
        <span>
          <Workflow size={15} />
          精选工作流
        </span>
        <button
          aria-label="播放短片"
          className="round"
          onClick={() => preview(clip)}
        >
          <Play size={14} fill="white" />
        </button>
      </div>
      <div className="caption" key={title}>
        <small>
          0{slide + 1}　/　{genre}
        </small>
        <h1>{title}</h1>
        <button onClick={() => start(clip)}>
          使用工作流 <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="reelnav">
        {banners.map((b, i) => (
          <button
            key={i}
            aria-label={"切换到" + b[1]}
            aria-pressed={slide === i}
            onClick={() => set(i)}
          />
        ))}
      </div>
    </section>
  );
}
export default function Launch({ projects, start, preview, go }) {
  const [mode, choose] = useState(0),
    [idea, type] = useState(""),
    [group, turn] = useState(0),
    [all, expand] = useState(false);
  const list = group % 2 ? images : videos;
  const block = Math.floor(group / 2);
  const begin = () =>
    start(0, 1, null, {
      idea:
        idea.trim() ||
        [
          "",
          "写一个以雪夜为主题的电影短片，设计主角与运镜。",
          "用粒子和曲线绘制发光的星云，镜头缓慢向前推进。",
        ][mode],
      mode,
    });
  return (
    <div className="launch">
      <div className="switcher">
        {modes.map((m, i) => (
          <button key={m} aria-pressed={mode === i} onClick={() => choose(i)}>
            {m}
            {i > 0 && <small>{i === 1 ? "Agent" : "Beta"}</small>}
          </button>
        ))}
      </div>
      <section className="recents">
        <button className="create" onClick={begin}>
          <span>
            {mode === 0 ? (
              <Plus />
            ) : mode === 1 ? (
              <MessageSquare />
            ) : (
              <Braces />
            )}
          </span>
          {["新建画布创作", "新建对话创作", "新建代码成片"][mode]}
        </button>
        {[0, 1].map((i) => {
          const p = projects[i],
            clip = p?.clip ?? (i === 0 ? 0 : 1);
          return (
            <button
              key={i}
              className="recent"
              onClick={() => start(clip, 0, p || null)}
            >
              {p && i === 1 && projects[0]?.clip === clip ? (
                <div className="mini">
                  <FileText />
                  <img src={"./c" + clip + ".jpg"} alt="" />
                  <Video />
                </div>
              ) : (
                <img src={"./f" + clip + ".jpg"} alt="" />
              )}
              <Workflow size={18} />
              <b>{p?.name || ["雪梦蝶", "圣诞夜"][i]}</b>
              <small>
                {p ? "最近编辑" : "示例画布"} · {p?.nodes.length ?? 3} 个节点
              </small>
            </button>
          );
        })}
      </section>
      <form
        className="idea"
        onSubmit={(e) => {
          e.preventDefault();
          begin();
        }}
      >
        <span />
        <input
          value={idea}
          onChange={(e) => type(e.target.value)}
          placeholder={
            [
              "描述你的创意，让 Agent 帮你开始画布创作",
              "输入故事灵感，开始对话创作",
              "描述你想用代码呈现的动态画面",
            ][mode]
          }
        />
        <button aria-label="开始创作">
          <ArrowUp size={19} />
        </button>
      </form>
      <div className="shelf">
        <Carousel {...{ start, preview }} />
        <div className="models">
          <div className="modelhead">
            <b>{group % 2 ? "图片模型" : "视频模型"}</b>
            <button onClick={() => turn(group % 2 ? group - 1 : group + 1)}>
              {group % 2 ? "视频模型" : "图片模型"}
            </button>
            <div className="spacer" />
            <button onClick={() => expand(!all)}>
              <Grid2X2 size={14} />
              {all ? "收起" : "全部模型 · 24"}
            </button>
            <button
              aria-label="上一组模型"
              onClick={() => turn((group + 5) % 6)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              aria-label="下一组模型"
              onClick={() => turn((group + 1) % 6)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="modelgrid">
            {list.slice(block * 4, block * 4 + 4).map((name, i) => {
              const Icon = marks[(block * 4 + i + (group % 2) * 5) % 12];
              return (
                <button
                  key={name}
                  onClick={() => start(0, 1, null, { model: name })}
                >
                  <Icon size={28} />
                  <small>{["热门", "推荐", "NEW", "精选"][i]}</small>
                  <b>{name}</b>
                </button>
              );
            })}
          </div>
          <div className="modelgrid funcs">
            {actions.map(([Icon, label, t]) => (
              <button
                key={label}
                onClick={() =>
                  t === 0 ? go(3) : t === -1 ? preview(0) : start(0, t)
                }
              >
                <Icon size={21} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {all && (
        <div className="library">
          {[videos, images].map((items, i) => (
            <section key={i}>
              <h3>{i ? "图片" : "视频"}模型</h3>
              {items.map((m) => (
                <button key={m} onClick={() => start(0, 1, null, { model: m })}>
                  {m}
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
