---
homepage:
  featured: true
  order: 3
  note: 把每天的行情和自己的操作记在一起。
title: StockReview 市场日记
createTime: 2026/12/04 23:00:11
permalink: /self/7ofa14pi/
---



市场日记，主要是自己每天对交易市场的复盘，主要还是 AI 复盘，自己还是接触的少。

还有就是记录自己的交易情况，后面看能不能让 AI 给我分析一下我的操作情况。

项目分为前后端，前后端各自部署，有各自的项目路径、启动命令。

## Forend

[stock-exchange-reviews](https://github.com/SmartDengC/stock-exchange-reviews)

前端 通过 docker compose部署在 132服务器上。

项目路径为：/home/ubuntu/github/stock-exchange-reviews

项目使用 docker compose 部署启动：

```
NAME                               IMAGE                              COMMAND                  SERVICE    CREATED       STATUS                   PORTS
market-diary-frontend-frontend-1   market-diary-frontend:production   "/docker-entrypoint.…"   frontend   4 weeks ago   Up 4 weeks (unhealthy)   80/tcp, 0.0.0.0:8090->8080/tcp, [::]:8090->8080/tcp, 0.0.0.0:8091->8081/tcp, [::]:8091->8081/tcp
```

启动相关的 compose.yml 在目录：/home/ubuntu/github/stock-exchange-reviews/deploy/tencent 下。

部署启动命令：（需要先切换到 tencent 目录下）：

cd /home/ubuntu/github/stock-exchange-reviews/deploy/tencent

```
// 构建 frontend 镜像
docker compose -f compose.frontend.yaml build frontend
// 后台启动服务
docker compose -f compose.frontend.yaml up -d
```

## Backend

[trading-cloud](https://github.com/SmartDengC/trading-cloud)

项目服务是通过 docker compose 部署在阿里云 8.137 服务器上，所使用的 pg 数据库通过 docker compose 部署在 132 服务器上。

后端服务代码路径：/home/dengcong/github/trading-cloud

```shell
docker compose -f compose.frontend.yaml build
docker compose -f compose.frontend.yaml up -d
```

依赖服务代码路径：/home/ubuntu/github/trading-cloud

pg 服务的一些基本操作：

用户名密码另外保存。

## 问题

1、网络问题，拉不到 github 的代码：

使用的是 mihomo 作为代理内核，调整订阅链接或者是调整代理节点，参考：

 [Ubuntu 无图形化服务器配置 Mihomo.md](../../blog/backend/linux/Ubuntu 无图形化服务器配置 Mihomo.md) 

