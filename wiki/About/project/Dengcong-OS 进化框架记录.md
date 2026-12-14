---
title: Dengcong-OS 进化框架记录
createTime: 2026/12/09 23:55:38
permalink: /self/tz9wqzdy/
---

项目安装在/home/ubuntu/github/dengcong-os

项目依赖/home/ubuntu/github/dengcong-skill

项目依赖/home/ubuntu/github/dengcong-cognition-private


项目使用systemctl创建服务



sudo systemctl status dengcong-os

curl http://127.0.0.1:8765/health/live



ssh -N -o ExitOnForwardFailure=yes \
  -L 127.0.0.1:8765:127.0.0.1:8765 \
  ubuntu@服务器IP
