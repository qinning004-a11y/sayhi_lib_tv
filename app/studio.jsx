"use client";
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
const names = ["剧本提示词", "参考图片", "分镜画面", "视频生成"];
const icons = [FileText, Photo, Clapperboard, Video];
const Context = createContext(null);
function Block({ data, id }) {
  const { progress, run, clip } = useContext(Context);
  const { updateNodeData } = useReactFlow();
  const { kind } = data,
    Icon = icons[kind];
  const busy = progress > 0 && progress < 100;
  return (
    <>
      <Handle type="target" position={Position.Left} />
      <div className="node">
        <div className="bar">
          <Icon size={17} />
          {names[kind]}
        </div>
        {kind === 0 ? (
          <textarea
            className="nodrag nowheel"
            placeholder="描述你的创意…"
            value={data.text}
            onChange={(e) => updateNodeData(id, { text: e.target.value })}
          />
        ) : kind !== 3 ? (
          <img
            src={"/" + (kind === 1 ? "c" : "f") + clip + ".jpg"}
            alt={names[kind]}
          />
        ) : (
          <>
            {progress === 100 ? (
              <video
                className="nodrag"
                controls
                loop
                autoPlay
                muted
                src={"/" + clip + ".mp4"}
              />
            ) : (
              <div
                className="output"
                style={{ backgroundImage: "url(/f" + clip + ".jpg)" }}
              >
                {busy ? (
                  <div>
                    <LoaderCircle className="spin" />
                    {progress < 30
                      ? "解析提示词"
                      : progress < 65
                        ? "生成分镜"
                        : "渲染视频"}{" "}
                    · {progress}%<progress max="100" value={progress} />
                  </div>
                ) : null}
              </div>
            )}
            <div className="bar nodrag">
              Seedance 2.0 <div className="spacer" />
              <button className="primary" disabled={busy} onClick={run}>
                {busy ? "生成中" : progress === 100 ? "重新生成" : "生成视频"}
              </button>
            </div>
          </>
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
function initial(clip, tool) {
  const nodes = [
    makeNode(0, 0, 0, prompts[clip]),
    makeNode(1, 0, 270),
    makeNode(2, 405, 135),
    makeNode(3, 810, 102),
  ];
  if (tool === 1) nodes.splice(0, 4, makeNode(0, 0, 0));
  if (tool === 3) nodes.splice(2, 2, makeNode(2, 405, 135));
  if (tool === 4) nodes.splice(1);
  if (tool === 5) nodes.splice(3);
  const edges = [
    [0, 2],
    [1, 2],
    [2, 3],
  ]
    .filter(([a, b]) => nodes[b])
    .map(([a, b]) => ({
      id: "e" + a,
      source: nodes[a].id,
      target: nodes[b].id,
    }));
  return {
    id: crypto.randomUUID(),
    name: tool
      ? ["", "未命名画布", "视频生成", "图片生成", "剧本创作", "分镜设计"][tool]
      : clips[clip].title,
    clip,
    nodes,
    edges,
  };
}
export default function Studio({ clip, tool, project, exit }) {
  const [seed] = useState(() => project || initial(clip, tool));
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
    const body = JSON.stringify({ id: seed.id, name, clip, nodes, edges });
    setStatus("正在保存");
    queue.current = queue.current
      .then(() =>
        fetch("/api/graph", {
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
  }, [nodes, edges, name]);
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
  function run() {
    if (busy) return;
    if (!nodes.some((n) => n.data.kind === 3)) add(3);
    setProgress(1);
    let p = 1;
    timer.current = setInterval(() => {
      p += 1;
      setProgress(p);
      if (p >= 100) clearInterval(timer.current);
    }, 65);
  }
  return (
    <Context.Provider value={{ progress, run, clip }}>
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
          <button className="primary" disabled={busy} onClick={run}>
            <Play size={15} fill="currentColor" />
            {busy ? "生成中 " + progress + "%" : "运行工作流"}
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
            style: { stroke: "#81d7b6", strokeWidth: 2 },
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
