import { defineCollection } from "vuepress-theme-plume";

export default defineCollection({
  type: "doc",
  title: "",
  dir: "About",
  linkPrefix: "/self/",
  sidebar: [
    {
      text: "项目总结",
      icon: "solar:tag-bold",
      collapsed: false,
      items: [
        { text: "网站导航", items: ["个人部署的网站导航"] },
        {
          text: "项目",
          collapsed: false,
          items: [
            "project/Freqtrade 量化框架搭建记录",
            "project/StockReview 市场日记搭建记录",
            "project/SuperMew 个人知识库搭建记录",
            "project/Dengcong-OS 进化框架记录",
            "project/摄影小站建站记录",
            "project/阿聪的小破站建站记录",
            {
              text: "",
              items: [
                "project/jet5devil-index/创建服务、备案域名实现Bing每日壁纸",
                "project/jet5devil-index/为什么使用Giscus作为博客的评论系统",
                "project/jet5devil-index/小破站接入Algolia Docsearch实现搜索增强",
              ],
            },
          ],
        },
      ],
    },
  ],
});
