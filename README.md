# [IP 地理](https://ip.garinasset.com)

基于 [![Next.js](https://img.shields.io/badge/Next.js-000000?logo=next.js&logoColor=white)](https://nextjs.org/)  的 © 嘉林数据 [IP 地理](https://ip.garinasset.com) 官方应用. 

## 🧩 技术栈

| 技术 | 作用 |
| --- | --- |
| [![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/) | Web 应用框架，负责应用页面与服务端能力 |
| [![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/) | JavaScript 运行环境，为应用提供服务端运行能力 |
| [![NVM](https://img.shields.io/badge/NVM-000000?logo=nvm&logoColor=white)](https://github.com/nvm-sh/nvm) | Node.js 版本管理，解决不同项目的 Node.js 版本隔离问题 |
| [![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)](https://docs.npmjs.com/) | 依赖管理与项目构建，统一管理 Node.js 项目依赖 |
| [![PM2](https://img.shields.io/badge/PM2-2B037A?logo=pm2&logoColor=white)](https://pm2.io/) | Node.js 进程管理，负责应用常驻、重启、日志与零停机 Reload |
| [![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)](https://github.com/) | 代码托管与版本管理 |
| [![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](https://docs.github.com/en/actions) | CI/CD 自动化，将代码变更自动部署到生产服务器 |
| [![Nginx](https://img.shields.io/badge/Nginx-009639?logo=nginx&logoColor=white)](https://nginx.org/) | 反向代理与 HTTPS 入口，将域名请求转发至应用进程 |
| [![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?logo=cloudflare&logoColor=white)](https://www.cloudflare.com/) | DNS、HTTPS 与负载均衡，连接用户与多台生产服务器 |

## 🚀 部署设计

**GitHub → GitHub Actions → SSH → 服务器集群 → PM2 → Nginx → Cloudflare**

采用 **GitHub Actions + SSH** 实现自动部署，服务器集群保持相同的应用环境，由 PM2 管理 Node.js 进程，Nginx 提供 Web 入口，Cloudflare Load Balancing 负责多节点流量调度。

工作流中的 `APP_NAME` 同时用于 GitHub 仓库名、服务器部署目录和 PM2 应用名；修改时需确保仓库及 PM2 配置与之对应。

## 🔗 应用

[https://ip.garinasset.com](https://ip.garinasset.com)

首页和查询页按请求服务端渲染，Logo 与搜索框包含在首屏 HTML 中；IP 数据仍由浏览器异步获取。

指定 IP 可通过路径查询，例如 `/183.241.146.25` 或 `/2001:4860:4860::8888`。

`GET /healthz` 用于检查应用是否能够响应请求，正常时返回 HTTP 200 和文本 `ok`；不检查外部服务。

“您的 IP”通过浏览器分别请求 IPv4 和 IPv6 接口；接口不可达、响应无效或请求超时时，对应地址显示 `None`。

本地使用 `npm run dev` 时，这四个地址请求通过 Next.js 同源代理转发，避免接口的 CORS 白名单阻止本地调试；生产环境仍由浏览器直接请求接口。开发环境显示的是开发服务器的公网出口 IP，仅当浏览器和开发服务器使用相同网络出口时才通常一致；IPv6 还要求开发服务器具备 IPv6 连接。

查询页使用 Natural Earth 世界地图及一级行政区边界显示 IP 的估算位置；行政区边界不提高 IP 定位精度。地图数据从首页开始加载，并在客户端导航期间共享；刷新页面后重新初始化，可能使用浏览器缓存。地图将地理坐标旋转后以二维等距圆柱投影显示，缩放比例按浏览器报告的屏幕尺寸计算。触屏设备以初始视口中心为定位参考，地址栏显隐时不重新定位，因此定位点可能偏离当前可视区域中心。缩小窗口会裁剪地图，地形的方向和形状也会变化。缺少有效经纬度时显示世界地图及提示，不显示位置标记。地图数据从 jsDelivr CDN 和本地副本并行加载，使用最先成功且有效的结果；CDN 请求不包含查询 IP 或坐标，也不发送页面地址。

查询页支持 iOS 和 Android 浏览器的屏幕安全区域，正文避开遮挡；浏览器控制的状态栏和地址栏不一定允许显示地图。iOS 从查询页添加到主屏幕后，独立运行时可使用半透明状态栏；Android 状态栏和导航栏的显示取决于浏览器及系统。

## 📚 官方文档

[Next.js](https://nextjs.org/docs) ·
[Node.js](https://nodejs.org/docs) ·
[NVM](https://github.com/nvm-sh/nvm) ·
[npm](https://docs.npmjs.com/) ·
[PM2](https://pm2.io/docs/runtime/overview/) ·
[GitHub Actions](https://docs.github.com/en/actions) ·
[Nginx](https://nginx.org/en/docs/) ·
[Cloudflare Load Balancing](https://developers.cloudflare.com/load-balancing/)