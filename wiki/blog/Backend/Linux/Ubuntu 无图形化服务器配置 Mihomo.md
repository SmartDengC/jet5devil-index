---
title: Ubuntu 无图形化服务器配置 Mihomo
createTime: 2026/09/06 17:31:15
permalink: /article/xbpnj1n8/
---
本文记录在无图形化 Ubuntu 服务器上安装 Mihomo（Clash Meta 内核）、导入订阅、排查网络问题.

<!-- more -->

# Ubuntu 无图形化服务器配置 Mihomo

## 1、问题背景

简单来说就是服务器无法访问国外的服务，下面是一个具体的例子。

Freqtrade 启动时出现：

```text
ccxt.base.errors.RequestTimeout:
binance GET https://api.binance.com/api/v3/exchangeInfo
Could not load markets, therefore cannot start
```

这表示 Freqtrade 无法访问 Binance 公共市场接口。该问题通常不是策略、API Key 或 SQLite 数据库导致的，而是服务器到 Binance 的网络连接超时。

在中国大陆云服务器上，直连 Binance API 可能受到网络路由、出口网络或区域限制影响，因此需要通过可用的代理节点访问。

## 2、安装 Mihomo

**确认服务器架构**

```bash
ubuntu@VM-0-8-ubuntu:~$ dpkg --print-architecture
amd64
```

因此下载 `linux-amd64-compatible` 版本。`compatible` 版本兼容性较好，适合不确定 CPU 指令集的服务器。

**安装依赖：**

```bash
sudo apt update
sudo apt install -y curl gzip ca-certificates
```

**下载并安装 Mihomo：**

```bash
MIHOMO_VERSION=v1.19.28

curl -fL \
  "https://github.com/MetaCubeX/mihomo/releases/download/${MIHOMO_VERSION}/mihomo-linux-amd64-compatible-${MIHOMO_VERSION}.gz" \
  -o /tmp/mihomo.gz

gzip -dc /tmp/mihomo.gz | sudo tee /usr/local/bin/mihomo >/dev/null
sudo chmod +x /usr/local/bin/mihomo

mihomo -v
```

版本号应根据 [Mihomo 官方 Releases](https://github.com/MetaCubeX/mihomo/releases) 中的实际版本调整。

如果服务器无法访问 GitHub，可以在本地电脑下载文件，再上传到服务器：

```bash
scp mihomo-linux-amd64-compatible-v1.19.28.gz \
  ubuntu@服务器公网IP:/tmp/
```

然后在服务器上继续执行：

```bash
gzip -dc /tmp/mihomo.gz | sudo tee /usr/local/bin/mihomo >/dev/null
sudo chmod +x /usr/local/bin/mihomo
```

## 3、创建运行用户和配置目录

```bash
sudo useradd --system --no-create-home \
  --shell /usr/sbin/nologin mihomo 2>/dev/null || true

sudo mkdir -p /etc/mihomo
sudo chown -R mihomo:mihomo /etc/mihomo
```

## 4、下载和识别订阅文件

### 4.1、使用原始订阅 URL

命令中必须使用原始 URL：

```bash
sudo curl -L 'https://订阅服务商提供的原始链接' \
  -o /etc/mihomo/config.yaml
```

这样就会把订阅的内容写入到/etc/mihomo/config.yaml 文件中， 看一下文件内容（cat /etc/mihomo/config.yaml），是否存在下面的两个问题：

- 订阅请求返回 403
- 订阅文件是 Base64，而不是 YAML

### 4.2、订阅URL 的过程问题

#### 4.2.1、订阅请求返回 403

如果文件内容是：

```text
订阅请求已被系统限制（403）
原因：订阅来源 ASN 命中黑名单
```

说明是订阅服务商拒绝了当前腾讯云服务器的公网 IP/ASN 请求，不是 Mihomo 配置错误。

可采取以下方式：

1. 在允许访问的本地网络下载订阅，再通过 `scp` 上传到服务器。
2. 联系订阅服务商，将服务器公网 IP 加入白名单。
3. 在服务商后台重新生成订阅链接，并确认允许 Clash/Mihomo 客户端访问。

不要把 403 错误文本直接作为 Mihomo 配置启动。

#### 4.2.2、订阅文件是 Base64，而不是 YAML

如果执行：

```bash
head -n 10 /etc/mihomo/config.yaml
```

看到类似以下内容：

```text
dmxlc3M6Ly...
```

这通常是 Base64 编码的 `vless://`、`vmess://` 等节点列表，不是完整的 Mihomo 主配置。

将它保存为代理集合文件：

```bash
sudo cp /etc/mihomo/config.yaml /etc/mihomo/proxy_provider.txt
```

然后用下面的内容替换原有的 `/etc/mihomo/config.yaml`文件内容：

使用 `vim /etc/mihomo/config.yaml` 编辑 mihomo 的配置文件，然后将以下内容替换原有内容，注意修改了配置文件，是需要重启 mihomo 的服务的，后面有说明。

```yaml
mixed-port: 7890
allow-lan: true
bind-address: "*"
mode: rule
log-level: info
ipv6: false

proxy-providers:
  subscription:
    type: file
    path: ./proxy_provider.txt
    health-check:
      enable: true
      url: https://www.gstatic.com/generate_204
      interval: 300

proxy-groups:
  - name: PROXY
    type: select
    use:
      - subscription
    proxies:
      - DIRECT

rules:
  - MATCH,PROXY
```

设置权限：

```bash
sudo chown -R mihomo:mihomo /etc/mihomo
```

Mihomo 的 `file` 类型 proxy-provider 支持 Base64 节点 URI 文件。详见 [Mihomo proxy-providers 文档](https://wiki.metacubex.one/en/config/proxy-providers/content/)。

### 4.3、代理测速

有的时候需要看每个节点的速度以及是否能够访问，需要下面命令：

```bash
curl -s "http://127.0.0.1:9090/providers/proxies/subscription" | python3 -c "
import sys, json
data = json.load(sys.stdin)
proxies = data.get('proxies', [])
results = []
for p in proxies:
    name = p.get('name', '') if isinstance(p, dict) else str(p)
    history = p.get('history', []) if isinstance(p, dict) else []
    delay = history[-1]['delay'] if history else 0
    results.append((delay, name))
results.sort(key=lambda x: (x[0] == 0, x[0]))
for delay, name in results:
    if delay == 0:
        print(f'❌    超时  {name}')
    else:
        print(f'✅ {delay:>5}ms  {name}')
"
```

## 5、创建 systemd 服务

创建 mihomo 系统服务，方便使用 systemctl 来控制。

**创建服务文件：**

```bash
sudo tee /etc/systemd/system/mihomo.service >/dev/null <<'EOF'
[Unit]
Description=Mihomo Proxy Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=mihomo
Group=mihomo
ExecStart=/usr/local/bin/mihomo -d /etc/mihomo
Restart=on-failure
RestartSec=5
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
EOF
```

测试、启动并设置开机启动：

```bash
sudo -u mihomo mihomo -t -d /etc/mihomo
sudo systemctl daemon-reload
sudo systemctl enable --now mihomo
sudo systemctl status mihomo --no-pager
```

查看日志：

```bash
sudo journalctl -u mihomo -f
```

确认代理端口：

```bash
ubuntu@VM-0-8-ubuntu:~$ sudo ss -lntp | grep 7890
LISTEN    0         4096                     *:7890                   *:*        users:(("mihomo",pid=1636664,fd=6))                                            
```

## 6、测试 Mihomo 代理

返回 `204` 表示 Mihomo 代理和当前节点基本可用。

```bash
curl --proxy http://127.0.0.1:7890 \
  --connect-timeout 15 \
  https://www.gstatic.com/generate_204 \
  -o /dev/null -w '%{http_code}\n'
```

测试 Binance，成功时通常返回 200：

```bash
curl --proxy http://127.0.0.1:7890 \
  --connect-timeout 15 \
  https://api.binance.com/api/v3/ping \
  -o /dev/null -w '%{http_code}\n'
```

直接查看响应，预期结果为 `{}`:

```bash
curl --proxy http://127.0.0.1:7890 \
  --connect-timeout 15 \
  https://api.binance.com/api/v3/ping
```

## 7、处理代理节点连接超时

如果 Mihomo 日志显示：

```text
[TCP] dial PROXY ... --> api.binance.com:443 error: dial tcp ...: i/o timeout
```

同时 Google 返回 `204`，说明：

- Mihomo 服务正常；
- 本地代理端口正常；
- 当前选中的代理节点无法访问 Binance。

此时不应先修改 Freqtrade 的超时时间，应切换其他代理节点，或更换订阅线路。

如果所有节点都无法访问 Binance，可能是节点出口 IP 被 Binance 限制，或者订阅服务商不支持 Binance 线路。

## 8、可选：启用 Mihomo external-controller控制器

如果需要通过 API 查看或切换节点，在 `/etc/mihomo/config.yaml` 顶层加入：

```yaml
external-controller: 127.0.0.1:9090
secret: 设置一个你自己的密码   # 例如：mihomo123
```

重启服务：

```bash
sudo -u mihomo mihomo -t -d /etc/mihomo
sudo systemctl restart mihomo
```

确认端口：

```bash
sudo ss -lntp | grep -E '7890|9090'
```

测试控制器：

```bash
curl -sS http://127.0.0.1:9090/version
```

查看代理列表：

```bash
curl -sS http://127.0.0.1:9090/proxies/PROXY | jq
```

切换节点，将 `节点名称` 替换为实际节点名：

```bash
curl -sS -X PUT \
  http://127.0.0.1:9090/proxies/PROXY \
  -H 'Content-Type: application/json' \
  -d '{"name":"节点名称"}'
```

`9090` 只绑定到 `127.0.0.1`，不要开放到云公网安全组。

## 9、常见问题速查

| 现象 | 原因 | 处理方式 |
| --- | --- | --- |
| `config.yaml` 以 `dmxlc3M6...` 开头 | 文件是 Base64 节点列表，不是主 YAML | 保存为 provider 文件，用 `proxy-providers` 引入 |
| `7890` 没有监听                     | Mihomo 服务未启动或配置错误         | 查看 `systemctl status` 和 `journalctl`         |
| Google `204`，Binance 超时          | 当前代理节点无法访问 Binance        | 切换节点或更换线路                              |
| `9090 connection refused`           | 未配置 `external-controller`        | 在主配置中加入控制器配置并重启                  |
| Docker 中连接 `127.0.0.1:7890` 失败 | 容器内的 loopback 不是宿主机        | 使用 `host.docker.internal:7890`                |

**安全注意事项：**

- 不要开放腾讯云安全组中的 `7890` 和 `9090` 端口。
- 不要在文档、日志或截图中暴露 Binance API Key、Secret、Telegram Token、JWT Secret、WebSocket Token。
- 如果这些信息已经泄露，应在对应服务后台重新生成。
- Freqtrade 从 dry-run 切换到实盘前，应使用新的数据库，并再次确认 API Key 权限和代理线路。

20261103

今天在使用的时候，出现了下面的问题，

```shell
ubuntu@VM-0-8-ubuntu:~/github/stock-exchange-reviews$ git fetch --all
Fetching origin
fatal: unable to access 'https://github.com/SmartDengC/stock-xxxxe-reviews.git/': gnutls_handshake() failed: The TLS connection was non-properly terminated.
error: Could not fetch origin
ubuntu@VM-0-8-ubuntu:~/github/stock-exchange-reviews$ 
```

但是也不知道是哪里的问题，后面重新配置了一次 VPN 的链接信息，重新选择了节点之后就可以使用了。

```shell
# 设置代理：
git config --global http.proxy http://127.0.0.1:7890
git config --global https.proxy https://127.0.0.1:7890
# 取消代理：
git config --global --unset http.proxy
git config --global --unset https.proxy
# 查看代理：
git config --global --get http.proxy
git config --global --get https.proxy
```

20261212

今天误触使用`sudo systemctl restart mihomo` 重启了mihomo的服务，后面mihomo 的服务就启动不了了。

config.yaml 存入了Base64的内容，导致无法启动。



20261219

在服务器一直使用代理，订阅流量很快就用完了，切换了一个订阅，然后学习切换代理模型，rule/global 表示走代理，direct表示不走代理。

| 模式           | 效果                               | 适用场景             |
| -------------- | ---------------------------------- | -------------------- |
| rule（规则）   | 按规则分流（国内直连、国外走代理） | 日常推荐使用         |
| global（全局） | 所有流量都走代理                   | 临时强制全代理       |
| direct（直连） | 所有流量都不走代理，直接出去       | 临时关闭代理时用这个 |

需要打开 mihomo 的external-controller功能，下面是切换模式的命令：

- 切换到direct模式

- ```
  # 切换到直连模式（不走代理）
  curl -X PATCH "http://127.0.0.1:9090/configs" \
    -H "Authorization: Bearer 你的secret" \
    -H "Content-Type: application/json" \
    -d '{"mode":"direct"}'
  ```

- 切换到rule模式

- ```
  # 切换回规则模式（走代理）
  curl -X PATCH "http://127.0.0.1:9090/configs" \
    -H "Authorization: Bearer 你的secret" \
    -H "Content-Type: application/json" \
    -d '{"mode":"rule"}'
  ```



