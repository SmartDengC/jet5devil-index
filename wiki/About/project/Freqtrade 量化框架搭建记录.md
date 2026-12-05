---
title: Freqtrade 量化框架
createTime: 2026/12/05 00:31:11
permalink: /self/d1mo5265/
---

# 一、部署Freqtrade过程

[freqtrade/freqtrade](https://github.com/freqtrade/freqtrade)

[freqtrade doc](https://www.freqtrade.io/en/stable/)

## 1. 修改 Freqtrade Docker Compose

当前项目的 `docker-compose.yml` 需要在 `freqtrade` 服务下增加。

`host.docker.internal` 通过 `host-gateway` 指向 Docker 宿主机，因此容器可以访问宿主机上的 Mihomo `7890` 端口。

```yaml
extra_hosts:
  - "host.docker.internal:host-gateway"
```

完整结构示例：

```yaml
services:
  freqtrade:
    image: freqtradeorg/freqtrade:stable
    restart: unless-stopped
    container_name: freqtrade

    extra_hosts:
      - "host.docker.internal:host-gateway"

    volumes:
      - "./user_data:/freqtrade/user_data"

    ports:
      - "127.0.0.1:8080:8080"

    command: >
      trade
      --logfile /freqtrade/user_data/logs/freqtrade.log
      --db-url sqlite:////freqtrade/user_data/tradesv3.sqlite
      --config /freqtrade/user_data/config.json
      --strategy SampleStrategy
```

不要在容器中使用 `127.0.0.1:7890`，因为那会指向 Freqtrade 容器自身，而不是 Ubuntu 宿主机。

## 2. 修改 Freqtrade 配置

在 `user_data/config.json` 的 `exchange` 配置中加入 CCXT 代理：

```json
"exchange": {
    "name": "binance",
    "api_key": "",
    "secret": "",
    "ccxt_config": {
        "httpsProxy": "http://host.docker.internal:7890",
        "wsProxy": "http://host.docker.internal:7890"
    },
    "ccxt_async_config": {
        "httpsProxy": "http://host.docker.internal:7890",
        "wsProxy": "http://host.docker.internal:7890"
    }
}
```

其中：

- `httpsProxy` 用于 Binance HTTPS REST API 请求；
- `wsProxy` 用于 WebSocket 连接；
- Freqtrade 使用异步 CCXT，因此同时配置 `ccxt_config` 和 `ccxt_async_config` 更稳妥。

Freqtrade 官方代理配置见：[Proxy exchange requests](https://docs.freqtrade.io/en/2026.3/configuration/#proxy-exchange-requests)。

## 3. 重启和验证 Freqtrade

在项目目录执行：

```bash
cd ~/github/ft_userdata
docker compose config
docker compose up -d --force-recreate
docker logs -f freqtrade
```

也可以验证容器是否能通过宿主机 Mihomo 访问 Binance：

```bash
docker exec freqtrade python -c \
'import urllib.request; p=urllib.request.ProxyHandler({"http":"http://host.docker.internal:7890","https":"http://host.docker.internal:7890"}); print(urllib.request.build_opener(p).open("https://api.binance.com/api/v3/ping", timeout=15).status)'
```

返回：

```text
200
```

表示 Docker 容器到宿主机 Mihomo，再到 Binance 的网络链路正常。

# 二、Freqtrade基本信息

Freqtrade 是一个量化框架，这里也记录一下部署使用的步骤。

先简单描述，后面在完善。

Freqtrade 需要能够访问外网，就通过 Mihomo 来实现。参考文件： [Ubuntu 无图形化服务器配置 Mihomo.md](../../blog/backend/linux/Ubuntu 无图形化服务器配置 Mihomo.md) 

项目路径：/home/ubuntu/github/ft_userdata

项目使用 docker compose 部署，部署信息为 ：

```shell
ubuntu@VM-0-8-ubuntu:~/github/ft_userdata$ docker compose -f docker-compose.yml ps
NAME        IMAGE                           COMMAND                  SERVICE     CREATED        STATUS          PORTS
freqtrade   freqtradeorg/freqtrade:stable   "freqtrade trade --l…"   freqtrade   2 months ago   Up 17 minutes   127.0.0.1:8080->8080/tcp
```

因为是 127.0.0.1，所以仅开通了本地服务器连接，所以需要 ssh 隧道访问：

```shell
# 本地 8080 端口通过 SSH 隧道转发到服务器上的 127.0.0.1:8080。
ssh -L 8080:127.0.0.1:8080 user@服务器IP
# 本地 8080 被占用，换个本地端口
ssh -L 9090:127.0.0.1:8080 user@服务器IP
# 然后访问 http://localhost:9090

# 后台运行，不占终端
ssh -fNL 8080:127.0.0.1:8080 user@服务器IP

# 保持连接不断（防闲置断开）
ssh -fNL 8080:127.0.0.1:8080 -o ServerAliveInterval=60 user@服务器IP
```

