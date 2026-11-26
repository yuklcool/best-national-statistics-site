[![make.fun competition](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)
[![make.fun rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/yuklcool/best-national-statistics-site/rank.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)
[![make.fun reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/yuklcool/best-national-statistics-site/reward.svg)](https://make.fun/c/best-national-statistics-site-20261126-0539)

# 中数观象 · ChinaStat Atlas

**中数观象（ChinaStat Atlas）** 是一个纯静态、零外部依赖、离线可完整运行的**中国国民经济与社会发展统计门户**，适配桌面端（1280px）与移动端（390px）。全站所有统计数值均整理自 2019–2024 年国家统计局、财政部、海关总署、生态环境部、教育部及各省市统计局公开统计公报，每项数字均标明发布机构与统计年份。

## 核心功能与栏目

- **首页总览（`#/`）**：6 项核心国民统计 KPI 卡片（含 2019–2024 年内联迷你走势图与同比变动）、4 主题交互式双轴/多序列焦点图表、全站指标实时搜索框、8 大专题与地区入口，以及支持筛选/排序/搜索/CSV 导出的 16 项国民统计年鉴速查表。
- **8 个独立统计专题页（`#/topic/<slug>`）**：
  - `economy` 宏观经济与产业结构（GDP 总量、不变价增速、人均 GDP、三次产业构成）
  - `population` 人口发展与城镇化（年末总人口、出生人口与出生率、自然增长率、城镇化率）
  - `labor` 就业与居民收入（城镇调查失业率、全国/城镇/农村居民人均可支配收入）
  - `prices` 物价水平与通胀观测（CPI、核心 CPI、PPI 年度同比涨跌幅与剪刀差）
  - `trade` 对外贸易与开放格局（货物进出口总额、出口/进口与贸易顺差）
  - `fiscal` 公共财政收支（一般公共预算收入、支出、税收与非税构成、收支差额）
  - `energy` 能源消费与生态转型（能源消费总量、清洁能源与煤炭占比、339 城 PM2.5 浓度）
  - `social` 科技研发与教育医疗（R&D 经费支出与投入强度、高等教育毛入学率、卫生床位与技术人员）
- **省级区域对比工作台（`#/regions`）**：覆盖东、中、西及东北 4 大板块共 14 个主要省市（2024 年统计公报数据），支持 5 项指标排名切换、板块筛选、点击柱条实时增删 3 省市横向对比卡片、全表排序与 CSV 导出。
- **单指标历史档案页（`#/indicator/<id>`）**：支持原始数值 / 同比变动切换、折线图 / 柱状图切换、统计口径说明、一键复制标准引用与分年 CSV 导出。

## 本地运行与构建验证

环境要求：Node.js 22.18+（仅使用标准库，无需安装依赖，无构建步骤）。

```bash
# 本地启动静态预览服务（默认 http://127.0.0.1:8080，可传 --port 指定端口）
node serve.ts

# 生成确定性交付产物 out/（含 app/、screenshots/、dossier.json）
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## 仓库结构

```text
.
├── main.ts                       # Node 22 打包入口：输出 app/、screenshots/ 与 dossier.json
├── serve.ts                      # Node 22 本地静态预览服务器
├── shots.json                    # 4 张真实渲染截图的路由与视口清单
├── LICENSE                       # MIT License (SPDX-License-Identifier: MIT)
├── CHECKS.md                     # 本地验收测试、确定性校验与合规审计记录
├── .makefun/owner.json           # 参赛所有权声明
├── vendor/makefun-frontend.ts    # kit 原件（逐字节未改动）
├── screenshots/                  # Headless Chromium 真实渲染截图（3 桌面 + 1 手机）
└── app/
    ├── index.html                # 语义化页面外壳与导航骨架（零外部请求）
    ├── styles/portal.css         # 统一设计令牌、响应式栅格与组件样式
    └── js/
        ├── app.js                # Hash 路由、全局指标检索、移动端抽屉与字面量 import() 调度
        ├── overview-data.js      # 首屏轻量概览数据与全站可检索指标目录
        ├── charts.js             # 纯 JS + SVG 图表引擎（迷你图/双轴组合/多折线/柱图/横向排名）
        ├── table.js              # 通用可排序、可筛选、可搜索与离线 CSV 导出数据表组件
        ├── views/                # 按视图拆分的渲染模块（home / topic / regions / indicator）
        └── data/                 # 按领域拆分的 9 份公开统计数据模块（按需 import() 延迟加载）
```

## 性能与体积指标

- **首屏加载（First load）**：仅 6 个文件，79,931 B raw / **21,771 B gzip-9**
- **按需延迟加载（`import()`）**：13 个模块，81,953 B raw / 28,833 B gzip-9（零计算路径 `import()`）
- **全站静态资源（`app/`）**：19 个文件、4 个目录（共 23 项 ≤ 993 上限），总计 161,884 B（≤ 16 MiB 上限）
- **源码外链扫描**：`URLs in the source: 0`；无 `fetch()`、`XMLHttpRequest`、`WebSocket`、`eval`、`new Function`、cookie 或 service worker

详细验证记录见 [CHECKS.md](./CHECKS.md)。
