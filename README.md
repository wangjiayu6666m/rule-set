# 中国域名与中国企业海外服务直连（exp）

本分支为 2026-12-02 的实验规则：基于 geosite:cn，合并 69 个已识别共享根域及清单内中国企业的海外服务域名，统一走直连。Cici/Dola、Keeta、TeraBox、TikTok、CapCut、Lark、Coze、Temu 和 wetv.qq.com 等已列入口均包含在主规则中。范围以本包清单为准。

## 下载

- [主规则 china-direct.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/exp/china-direct.srs)
- [沿用原文件名 geosite-cn.srs](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/exp/geosite-cn.srs)（与主规则内容相同）
- [JSON 源文件](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/exp/china-direct.json)
- [完整规则包 ZIP](https://raw.githubusercontent.com/wangjiayu6666m/rule-set/exp/china-domains-shared-direct.zip)
- [配置合并片段](integration-fragment.json)
- [使用说明](使用说明.txt)

`china-direct.srs` 已包含本包共享根域和海外服务域名，无需额外叠加 `shared-direct.srs` 或 `overseas-direct.srs`。`geosite-cn.json` 同样与 `china-direct.json` 内容相同。原有 `geoip-cn.srs` 沿用本分支原文件。

## 接入

将配置片段合并到现有配置，主规则路由到 `direct`，DNS 规则使用你实际配置的直连 DNS 标签。片段中的本地路径可改为规则文件的实际存放路径；使用远程规则集时采用上面的 Raw 链接。

如果沿用了先前的实验配置，删除旧的 `overseas-dedicated → proxy` 及其远程 DNS 规则，避免先命中旧规则。保留 TUN 的 sniff / hijack-dns 等框架规则在前，把本包业务规则放在通用企业或代理规则之前。

## 构建和验证

JSON 源文件采用 version 5，由 sing-box 1.14.6 编译；纯域名输入的 SRS 二进制头由编译器自动采用 version 2。两者属于不同版本标记。

已通过 391 项实际内核域名匹配、反编译保真及完整配置检查；详细结果见 [validation.json](validation.json)。未进行真实账号或网络可用性测试。

合并后包含 109720 个域名后缀、404 个精确域名和 8 条正则。基底固定为 Loyalsoldier/v2ray-rules-dat 的 202611302204 版本，来源、快照及许可证见 [sources.json](sources.json)、[LICENSE](LICENSE) 和 [reference](reference/)。

重建和验证（需要 Node.js，以及支持 source version 5 的 sing-box）：

```sh
node tools/rebuild.cjs /path/to/sing-box
node tools/validate.cjs /path/to/sing-box
```

重建后如需继续使用原文件名，请把 `china-direct.json` 和 `china-direct.srs` 同步复制为 `geosite-cn.json` 和 `geosite-cn.srs`。本包其他文件校验见 [SHA256SUMS](SHA256SUMS)。
