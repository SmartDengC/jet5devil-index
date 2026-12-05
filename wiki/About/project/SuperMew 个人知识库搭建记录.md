---
title: SuperMew 个人知识库
createTime: 2026/12/04 13:00:25
permalink: /self/wbggjtrk/
---
这里记录如何搭建 SuperMew，以及后面如何更新的信息。

现在项目部署在 132.232.242.223 上面。

代码在 gitee 上面。



项目依赖的一些服务：

```shell
ubuntu@VM-0-8-ubuntu:~/gitee/SuperMew$ docker compose -f docker-compose.prod.yml  ps 
NAME                         IMAGE                         COMMAND                  SERVICE      CREATED      STATUS                PORTS
supermew-milvus-attu         zilliz/attu:v2.5.11           "docker-entrypoint.s…"   attu         2 days ago   Up 2 days             127.0.0.1:8011->3000/tcp
supermew-milvus-etcd         quay.io/coreos/etcd:v3.5.18   "etcd -advertise-cli…"   etcd         2 days ago   Up 2 days (healthy)   2379-2380/tcp
supermew-milvus-standalone   milvusdb/milvus:v2.5.14       "/tini -- milvus run…"   standalone   2 days ago   Up 2 days (healthy)   127.0.0.1:9091->9091/tcp, 127.0.0.1:19530->19530/tcp
```

还有就是依赖了 minio， redis ， postgresql 等服务。

项目所在路径：/home/ubuntu/gitee/SuperMew

前端没有起服务，只在项目中构建了一下：npm run build

后端起服务了， 后端是用系统的服务，/etc/systemd/system/supermew.service 服务路径，操作命令

 ```shell
 sudo systemctl daemon-reload
 sudo systemctl enable supermew
 sudo systemctl start supermew
 ```