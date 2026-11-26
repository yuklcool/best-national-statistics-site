# 本地验收与合规检查记录（CHECKS.md）

本文档记录对 **中数观象（ChinaStat Atlas）** 执行的全部本地自动化验证、视觉自查与确定性构建结果（含封面图 X 轴可见性与 GDP 双轴图标签避让复修验证）。

## 1. 打包命令与双次确定性验证

执行命令：

```bash
mkdir -p out /tmp/out_run2
MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/out_run2 node main.ts
diff -rq out /tmp/out_run2
sha256sum out/dossier.json /tmp/out_run2/dossier.json
```

验证结果：
- 两次运行均正常退出（exit code `0`），`diff -rq out /tmp/out_run2` 无任何差异。
- 两次生成的 `dossier.json` 逐字节一致：
  - `SHA-256`: `91466f69066d7d8771c95dde4fe45fc9c16231586d7f500aec5be1f3e4894bb4`
  - 文件大小：`947,446 bytes`（上限 `1,572,864 bytes` / 1.5 MiB）
- `out/` 完整包含 `out/app/`、`out/screenshots/` 与 `out/dossier.json`。

## 2. Dossier Load Block 摘要

```text
Totals: first load 6 files, 21943 bytes gzip-9 (80580 raw); later by import() 13 files, 28833 bytes gzip-9; whole app 19 files, 162533 bytes
Whole app: 19 files, 162533 bytes; 4 directories
Source files: 19 (162533 bytes)
Vendored files: 0 (0 bytes)
Assets: none
URLs in the source: 0
```

## 3. 体积与合规项检查

| 检查项 | 实测结果 | 规则要求 | 状态 |
| --- | --- | --- | --- |
| `app/` 总文件+目录数 | 23 项（19 文件 + 4 目录） | ≤ 993 项 | PASS |
| `app/` 总体积 | 162,533 B (~158.7 KiB) | ≤ 16 MiB | PASS |
| `app/index.html` 体积 | 4,428 B (~4.3 KiB) | ≤ 1 MiB | PASS |
| `dossier.json` 体积 | 947,446 B (~925.2 KiB) | ≤ 1.5 MiB | PASS |
| 源码外链 URL 扫描 | `URLs in the source: 0` | 零外部 URL | PASS |
| 禁用 API 扫描 | 零 `fetch`/`XHR`/`WebSocket`/`eval`/`new Function`/cookie/SW | 禁止使用 | PASS |
| `vendor/makefun-frontend.ts` | SHA-256 `4c8da1c8...ce5739240` 与 kit 原件逐字节一致 | 一字不改 | PASS |
| `LICENSE` | 第 1 行 `MIT License`，第 2 行 `SPDX-License-Identifier: MIT` | MIT 协议 | PASS |
| `.makefun/owner.json` | `{"wallet": "3fwWNzLA2YpWvCrxEZttFyM4hocHSVvVJkhL9LuMuFbn"}` | 按指定格式 | PASS |

## 4. Headless Chromium 真实渲染、几何与交互复查

使用本机 `Chromium 154.0.8037.57` 通过 DevTools Protocol 访问 `node serve.ts` 实测：

- **全路由渲染（11/11 通过）**：`#/`、`#/topic/economy`、`#/topic/population`、`#/topic/labor`、`#/topic/prices`、`#/topic/trade`、`#/topic/fiscal`、`#/topic/energy`、`#/topic/social`、`#/regions`、`#/indicator/gdp-total` 全部正常渲染 SVG 图表与数据表，桌面 1280×800 横向溢出均为 `false`。
- **关键图表 DOM 包围盒复查（全部通过）**：
  - 首页 GDP 双轴图（`#/`，1280×800）：6 个 X 轴年份标签（2019–2024）最底边位于 `777px`（`fitsIn800: true`，留白 23px）；柱值与折线点/百分比标签包围盒交集 `overlaps: 0`。
  - 宏观经济页 GDP 双轴图（`#/topic/economy`，1280×800）：6 个 X 轴年份标签最底边位于 `788px`（`fitsIn800: true`）；柱值与折线点/百分比标签包围盒交集 `overlaps: 0`。
- **移动端适配（390×844 通过）**：首页与地区对比页 `scrollWidth === innerWidth`（无横向溢出），移动端栏目抽屉按钮展开/收起正常，表格支持容器内横向滑动。
- **交互控件实测（10/10 通过）**：
  - 首页焦点图表 4 项指标切换 (`homeSpotlight: true`)
  - 顶部全局指标检索与下拉结果跳转 (`globalSearch: true`)
  - 专题页时间跨度筛选（2019–2024 / 近四年 / 近三年）与图表形态切换 (`topicYearRange: true`, `topicChartSwitch: true`)
  - 地区对比页四大板块筛选、指标排序切换、点击柱条增删多省横向对比卡片 (`regionsGroupFilter: true`, `regionsMetricSort: true`, `regionsCompareToggle: true`)
  - 指标详情页原始值/同比与折线/柱图切换 (`indicatorToggle: true`)
  - 手机端导航菜单展开与收起 (`mobileNavOpen: true`, `mobileNavClose: true`)
- **网络与控制台审计**：`externalRequests: []`（零外部请求）、`consoleErrors: []`（零报错、零 404）。

## 5. 正式截图清单（`screenshots/`）

| 文件名 | 角色 | 路由 | 像素尺寸 | 文件大小 | 合规状态 |
| --- | --- | --- | --- | --- | --- |
| `01-overview-desktop.jpg` | 封面（桌面首页） | `#/` | `1280×800` | `184,784 B` (180.5 KiB) | PASS (≤256 KiB) |
| `02-economy-desktop.jpg` | 宏观经济专题页 | `#/topic/economy` | `1280×800` | `140,322 B` (137.0 KiB) | PASS (≤256 KiB) |
| `03-regions-desktop.jpg` | 省级区域对比工作台 | `#/regions` | `1280×800` | `183,974 B` (179.7 KiB) | PASS (≤256 KiB) |
| `04-mobile-overview.jpg` | 手机端首页（390×844） | `#/` | `390×844` | `73,635 B` (71.9 KiB) | PASS (≤256 KiB) |
