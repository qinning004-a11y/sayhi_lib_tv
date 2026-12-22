import "@xyflow/react/dist/style.css";
import "./style.css";
import "./account.css";
import "./launch.css";
export const metadata = {
  icons: { icon: (process.env.NEXT_PUBLIC_PAGES || "") + "/purple.svg" },
  title: "SayHi TV · 视频创作工作台",
};
export default function Layout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
