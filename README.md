# v2rayN 数据转换版 · sing-box

本分支按 v2rayN 使用的 GeoSite 和 GeoIP 原始分类编译。数据取自本机 v2rayN 的两份 DAT 文件，SHA-256 与 [Loyalsoldier/v2ray-rules-dat 202612102204](https://github.com/Loyalsoldier/v2ray-rules-dat/releases/tag/202612102204) 的同名文件一致。

| 内容 | 下载 |
| --- | --- |
| 中国域名 | [geosite-cn.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geosite-cn.srs) · [JSON](geosite-cn.json) |
| 中国 IPv4 和 IPv6 | [geoip-cn.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geoip-cn.srs) · [JSON](geoip-cn.json) |
| 私有域名和地址 | [geosite-private.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geosite-private.srs) · [geoip-private.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geoip-private.srs) |
| 全部 1,828 个分类 | [v2rayn-srs.zip](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/v2rayn-srs.zip) |

根目录提供 34 个常用分类的独立 SRS 文件。完整压缩包的 `srs/` 目录包含 1,568 个域名分类和 260 个 IP 分类，所有名称、输入条数及文件摘要见 [manifest.json](manifest.json)。

## 使用

在 sing-box 中使用远程规则集时，将以下两个对象添加到 `route.rule_set` 数组，按需要在路由规则中引用对应标签。

```json
[
  {
    "type": "remote",
    "tag": "geosite-cn",
    "format": "binary",
    "url": "https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geosite-cn.srs"
  },
  {
    "type": "remote",
    "tag": "geoip-cn",
    "format": "binary",
    "url": "https://raw.githubusercontent.com/wangjiayu6666m/rule-set/v2rayn/geoip-cn.srs"
  }
]
```

本分支的规则集只描述匹配条件，具体走直连、代理或拦截由客户端配置决定。需要将已识别共享域名和中国企业海外服务统一纳入直连时，可使用 [exp 分支的定制规则](https://github.com/wangjiayu6666m/rule-set/tree/exp)。

## 构建与核对

将同一发布版的 `geosite.dat` 和 `geoip.dat` 放在同一目录。使用 Node.js 22 或更高版本及支持 JSON version 5 的 sing-box 运行以下命令。

```sh
node convert.cjs ./dat sing-box ./build
```

转换器按分类生成 `build/source/*.json` 和 `build/srs/*.srs`。域名按原类型转换为精确域名、域名后缀、关键词或正则表达式，IP 转为 CIDR。按完整分类导出，不单独生成 GeoSite 属性筛选变体。本次使用 sing-box 1.14.7，已用 sing-box check 检查全部分类，并执行 [21 项匹配抽查](validation.json)。

本次转换使用的上游许可见 [LICENSE](LICENSE) 和 [v2fly-LICENSE](v2fly-LICENSE)。
