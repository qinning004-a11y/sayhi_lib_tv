"use client";
import { request } from "./request";
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  addEdge,
  useReactFlow,
} from "@xyflow/react";
import { useState, useEffect, useRef, createContext, useContext } from "react";
import {
  ChevronLeft,
  Play,
  Image as Photo,
  Video,
  FileText,
  LoaderCircle,
  Clapperboard,
  RotateCcw,
} from "lucide-react";
import { images, videos } from "./models";
import clips from "./clips.json";

const prompts = [
  "银发少女身着青绿薄纱，雪花在发饰间飘落。镜头缓缓后移，金色光带随指尖流转，东方幻想电影质感。",
  "冬夜的屋顶落满白雪。圣诞老人背着礼物爬上烟囱，暖黄灯火映出红色帽檐，定格动画质感。",
  "一只小虾跳出青花瓷盘，游进绣着牡丹的深绿绸缎，微距跟拍。",
  "街头人潮涌动，短发少女接起电话，神情凝重。浅景深，手持摄影，电影质感。",
  "镜头掠过云雾中的城镇，少年推开大门，红围巾随风飞扬。中式动画风格，快速跟拍。",
  "聚光灯下的蓝宝石与钻石项链，缓慢环绕，细节特写。",
  "窗外樱花盛开，少女推开窗，光影柔和，青春电影色调。",
  "雾中的山村，两位老人走在小路上，自然光，纪实镜头。",
];
const names = ["剧本提示词", "参考图片", "图片生成", "视频生成"];
const icons = [FileText, Photo, Clapperboard, Video];
const Context = createContext(null);
function Block({ data, id }) {
  const { progress, run, clip, target, models, choose } = useContext(Context);
  const { updateNodeData } = useReactFlow();
  const { kind } = data,
    Icon = icons[kind];
  const working = target === id && progress > 0;
  const video = kind === 3,
    text = kind === 0;
  const modelType = text ? "image" : "video";
  return (
    <>
      <Handle type="target" position={Position.Left} />
      <div className="node">
        <div className="bar">
          <Icon size={17} />
          {names[kind]}
          <div className="spacer" />
          {data.reference && (
            <img
              className="ref"
              alt="雪梦蝶参考帧"
              src="./snow-reference.webp"
            />
          )}
        </div>
        {working ? (
          <div className="output">
            <div>
              <LoaderCircle className="spin" />
              {video ? "渲染视频" : "生成图片"} · {progress}%
              <progress max="100" value={progress} />
            </div>
          </div>
        ) : text ? (
          <textarea
            className="nodrag nowheel"
            placeholder="描述你的创意…"
            value={data.text}
            onChange={(e) => updateNodeData(id, { text: e.target.value })}
          />
        ) : video && data.ready ? (
          <video
            className="nodrag"
            controls
            loop
            autoPlay
            muted
            src={"./" + clip + ".mp4"}
          />
        ) : video && !data.preview ? (
          <div className="output">
            <div>等待生成视频</div>
          </div>
        ) : (
          <img
            draggable={false}
            src={"./" + (kind === 1 ? "c" : "f") + clip + ".jpg"}
            alt={names[kind]}
          />
        )}
        {(!video || !data.ready) && (
          <div className="bar nodrag">
            <select
              className="nowheel"
              aria-label={text ? "图片模型" : "视频模型"}
              value={models[modelType]}
              onChange={(e) =>
                choose({ ...models, [modelType]: e.target.value })
              }
            >
              {(text ? images : videos).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button
              disabled={!!progress}
              className="primary"
              onClick={() => run(id, text ? 2 : 3)}
            >
              {working ? "生成中" : text ? "生成图片" : "生成视频"}
            </button>
          </div>
        )}
        {video && data.ready && (
          <div className="bar nodrag">
            {models.video}
            <div className="spacer" />
            <button
              disabled={!!progress}
              className="primary"
              onClick={() => run(id, 3)}
            >
              重新生成
            </button>
          </div>
        )}
      </div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}
const nodeTypes = { block: Block };
function makeNode(kind, x, y, text = "") {
  return {
    id: crypto.randomUUID(),
    type: "block",
    position: { x, y },
    data: { kind, text },
  };
}
function initial(clip, tool, idea, mode) {
  const nodes = [makeNode(0, 0, 0, idea || prompts[clip])];
  if (!tool || tool === 2 || tool === 5) nodes.push(makeNode(2, 400, 0));
  if (!tool || tool === 2) {
    const video = makeNode(3, 800, 0);
    video.data.preview = true;
    nodes.push(video);
  }
  if (!tool && clip === 0) nodes[0].data.reference = true;
  const edges = nodes
    .slice(1)
    .map((n, i) => ({ id: "e" + i, source: nodes[i].id, target: n.id }));
  return {
    id: crypto.randomUUID(),
    name:
      mode === 1
        ? "对话创作"
        : mode === 2
          ? "代码成片"
          : tool
            ? [
                "",
                "未命名画布",
                "视频生成",
                "图片生成",
                "剧本创作",
                "分镜设计",
              ][tool]
            : clips[clip].title,
    clip,
    nodes,
    edges,
  };
}
export default function Studio({
  clip,
  tool,
  project,
  exit,
  idea,
  model,
  mode,
}) {
  const [seed] = useState(() => project || initial(clip, tool, idea, mode));
  const [models, choose] = useState(
    seed.models || {
      image: images.includes(model) ? model : images[0],
      video: videos.includes(model) ? model : videos[2],
    },
  );
  const [target, setTarget] = useState("");
  const [name, rename] = useState(seed.name);
  const [nodes, setNodes, onNodesChange] = useNodesState(seed.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(seed.edges);
  const [progress, setProgress] = useState(0),
    [status, setStatus] = useState("保存中"),
    [flow, setFlow] = useState(null);
  const timer = useRef(),
    queue = useRef(Promise.resolve());
  const busy = progress > 0 && progress < 100;
  function save() {
    const body = JSON.stringify({
      id: seed.id,
      name,
      clip,
      nodes,
      edges,
      models,
    });
    setStatus("正在保存");
    queue.current = queue.current
      .then(() =>
        request("/api/graph", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
        }),
      )
      .then((r) => {
        if (!r.ok) throw Error();
        setStatus("已自动保存");
      })
      .catch(() => setStatus("保存失败"));
    return queue.current;
  }
  useEffect(() => {
    const t = setTimeout(save, 380);
    return () => clearTimeout(t);
  }, [nodes, edges, name, models]);
  useEffect(() => () => clearInterval(timer.current), []);
  function add(kind) {
    const pos = flow?.screenToFlowPosition({
      x: innerWidth / 2 - 140,
      y: innerHeight / 2 - 100,
    }) || { x: 0, y: 0 };
    let { x, y } = pos;
    while (
      nodes.some(
        (n) =>
          Math.abs(n.position.x - x) < 200 && Math.abs(n.position.y - y) < 150,
      )
    )
      x += 360;
    const node = makeNode(kind, x, y);
    setNodes((ns) => [...ns, node]);
    setTimeout(
      () => flow?.fitView({ padding: "9%", duration: 300, maxZoom: 1.2 }),
      100,
    );
  }
  function run(id, kind) {
    if (busy) return;
    const source = nodes.find((n) => n.id === id);
    if (!source) return;
    const existing =
      source.data.kind === kind
        ? source
        : nodes.find(
            (n) =>
              n.data.kind === kind &&
              edges.some((e) => e.source === id && e.target === n.id),
          );
    const out =
      existing || makeNode(kind, source.position.x + 400, source.position.y);
    if (!existing) {
      while (
        nodes.some(
          (n) =>
            Math.abs(n.position.x - out.position.x) < 315 &&
            Math.abs(n.position.y - out.position.y) < 300,
        )
      )
        out.position.y += 330;
      setNodes((ns) => [...ns, out]);
      setEdges((es) => addEdge({ source: id, target: out.id }, es));
      setTimeout(
        () => flow?.fitView({ padding: "9%", duration: 420, maxZoom: 1.2 }),
        90,
      );
    }
    setTarget(out.id);
    setProgress(1);
    let p = 1;
    timer.current = setInterval(
      () => {
        if (++p >= 100) {
          clearInterval(timer.current);
          setNodes((ns) =>
            ns.map((n) =>
              n.id === out.id ? { ...n, data: { ...n.data, ready: true } } : n,
            ),
          );
          setProgress(0);
        } else setProgress(p);
      },
      kind === 2 ? 32 : 62,
    );
  }
  const last =
    nodes.find((n) => n.data.kind === 3) ||
    nodes.find((n) => n.data.kind === 2) ||
    nodes.at(-1);
  return (
    <Context.Provider value={{ progress, run, clip, target, models, choose }}>
      <div className="studio">
        <header>
          <button
            onClick={async () => {
              await save();
              exit();
            }}
          >
            <ChevronLeft size={19} />
            返回
          </button>
          <i />
          <input
            aria-label="项目名"
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
          <small>{status}</small>
          <div className="spacer" />
          <button
            title="整理画布"
            onClick={() =>
              flow?.fitView({ padding: "9%", duration: 400, maxZoom: 1.2 })
            }
          >
            <RotateCcw size={17} />
            适应画布
          </button>
          <button
            className="primary"
            disabled={busy || !last}
            onClick={() => run(last.id, last.data.kind === 0 ? 2 : 3)}
          >
            <Play size={15} fill="currentColor" />
            {busy
              ? "生成中 " + progress + "%"
              : last?.data.kind === 0
                ? "生成图片"
                : "运行工作流"}
          </button>
        </header>
        <ReactFlow
          forceColorMode="dark"
          onInit={setFlow}
          fitView
          fitViewOptions={{ padding: "9%", maxZoom: 1.2 }}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={(c) => setEdges((es) => addEdge(c, es))}
          defaultEdgeOptions={{
            animated: true,
            style: { stroke: "#ac7bff", strokeWidth: 2 },
          }}
          minZoom={0.15}
        >
          <Background gap={23} size={1.4} color="#393a40" />
          <Controls showInteractive={false} />
        </ReactFlow>
        <div className="dock">
          {icons.map((Icon, i) => (
            <button key={i} onClick={() => add(i)}>
              <Icon size={18} />
              {names[i]}
            </button>
          ))}
        </div>
      </div>
    </Context.Provider>
  );
}
