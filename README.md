# FlClash Override

FlClash / Concord 覆写脚本 v3.0。

## 用法

FlClash 覆写脚本 URL 填：

```
https://raw.githubusercontent.com/Enzowang0220/flclash-override/main/flclash-override.js
```

## 分组

- **AI专属**：黑名单制，排除 CN/HK/MO/TW 及 AI 不支持地区，默认美国稳定 > 新加坡稳定 > 日本稳定；Google 统一跟此组
- **国外网站** / **国外媒体**：默认 AI专属（YouTube 走国外媒体）
- **Spotify**：默认香港稳定
- **哔哩哔哩** / **出口检测** / 各国稳定组（fallback，60s 健康检查）
- 无 url-test，长连接不被周期测速打断
- 国内 AI 工具国际版走 AI、国内版直连
