import { viteBundler } from "@vuepress/bundler-vite";
import { defineUserConfig } from "vuepress";
import { plumeTheme } from "vuepress-theme-plume";

export default defineUserConfig({
  base: "/",

  bundler: viteBundler(),
  theme: plumeTheme({
    codeHighlighter: {
      collapsedLines: true,
      langs: ["sql"],
      langAlias: {
        mysql: "sql",
      },
    },
    markdown: {
      abbr: true, // 启动缩写词
      table: true, // 启用默认功能
      annotation: true, // 启用内容注释
    },
  }),
  title: "阿聪的小破站",
  head: [
    [
      "link",
      {
        rel: "icon",
        type: "image/png",
        href: "/favicon-32x32.png",
      },
    ],
    ["meta", { name: "author", content: "SmartDengC" }],
    ["meta", { name: "referrer", content: "no-referrer" }], // 处理md文件中不展示gitee图片
    ["meta", { name: "keywords", content: "邓聪,后端,hahadeng,back-end" }],
    ["meta", { "http-equiv": "X-UA-Compatible", content: "IE=edg" }],
    ["meta", { name: "msapplication-TileColor", content: "#da532c" }],
    ["meta", { name: "theme-color", content: "#ffffff" }],
  ],
});
