# 数据可视化面板使用说明

本文记录当前项目的启动方式、各个视图的运作原理，以及对应的前后端文件与数据源字段，便于后续维护和扩展。

## 1. 启动流程

### 1.1 后端（Flask）
- 进入项目根目录：`cd backend`
- 建议创建虚拟环境并安装依赖：
  ```bash
  python -m venv venv
  venv\Scripts\activate
  pip install -r requirements.txt
  ```
- 启动服务：`python app.py`（默认监听 `http://127.0.0.1:5000`）
- 健康检查：访问 `http://127.0.0.1:5000/api/health`，返回 `{"status":"ok"}` 即为正常。

### 1.2 前端（静态页面）
前端为纯静态资源，可直接从 `frontend/` 目录用浏览器打开，也可以使用任何静态服务器（例如 `npx serve frontend`）。若使用 VS Code/Live Server，请确保后端 API 已经启动。

### 1.3 数据文件
所有 CSV 默认放置在项目根目录的 `data/` 子目录（及其子文件夹）下，后端通过相对路径读取。首次启动前确认数据文件已放置妥当。

---

## 2. 视图与数据流概览

| 页面/组件 | 前端文件 | 后端接口 | 数据来源 CSV | 主要字段 |
|-----------|----------|-----------|---------------|-----------|
| 主控制台（聚类面板） | `frontend/index.html`<br>`frontend/js/app.js`<br>`frontend/js/views/*.js` | `/api/student/`<br>`/api/title`<br>`/api/trend/week` | `人题数据/stu_features.csv`<br>`题目数据特征/title_view_data.csv`<br>`Final_Merged_Data.csv` | 见下文详细说明 |
| 班级指标视图 | `frontend/class_dashboard.html`<br>`frontend/js/class_dashboard.js` | 同上 | 同上 | 同上 |
| 周趋势视图 | `frontend/weekly_trend.html`<br>`frontend/js/weekly_trend.js` | `/api/student/`<br>`/api/trend/week` | `人题数据/stu_features.csv`<br>`Final_Merged_Data.csv` | 见下文 |
| 题目分析视图 | `frontend/title_analysis.html`<br>`frontend/js/title_analysis.js` | `/api/student/`<br>`/api/title` | `人题数据/stu_features.csv`<br>`题目数据特征/title_view_data.csv`<br>`Final_Merged_Data.csv` | 见下文 |

以下章节针对各视图详细说明运作流程、涉及的前后端文件与数据字段。

---

## 3. 主控制台（`index.html`）

### 3.1 前端结构
- `frontend/index.html`：页面基本布局，包含 Scatter、Portrait、Question、Student、Week Heatmap 等卡片。
- `frontend/js/app.js`：页面入口脚本，负责：
  1. 调用 `/api/student/` 拉取学生基础信息，初始化全局筛选条件。
  2. 根据筛选参数调用 `/api/title`、`/api/trend/week` 获取题目与周趋势数据。
  3. 分发数据给各视图渲染函数。
- `frontend/js/views/*.js`：各部分的 D3 渲染逻辑。
  - `scatterView.js`：散点聚类图，使用学生 `memory`（X）和 `score`（Y）。
  - `portraitView.js`：聚类画像卡片（根据学生聚类统计）。
  - `questionView.js`：Top 题目柱状 + 折线组合图。
  - `studentView.js`：按知识点汇总的条形列表。
  - `weekHeatmap.js`：知识点 × 周次热力图。
  - `clusterConfigView.js`：聚类相关的配置提示。

### 3.2 后端接口
- `/api/student/`（`routes/student.py`）：
  - 数据源：`人题数据/stu_features.csv`
  - 字段映射：
    | CSV 原始列 | API 列名 | 说明 |
    |------------|----------|------|
    | `student_ID` | `student_id` | 学生 ID（字符串） |
    | `class` | `class_id` | 班级 |
    | `major` | `major` | 专业 |
    | `score_bonus` | `score` | 综合得分加成 |
    | `tc_bonus` | `time_control` | 时间掌控力加成 |
    | `mem_bonus` | `memory` | 记忆力加成 |
    | `explore_bonus` | `explore` | 探索度加成 |
    | `enthusiasm_bonus` | `enthusiasm` | 学习热情加成 |
    | `rank_bonus` | `rank` | 排名加成 |

- `/api/title`（`routes/title.py`）：
  - 基础题目信息：`题目数据特征/title_view_data.csv`
    | CSV 原始列 | API 字段 | 说明 |
    |------------|----------|------|
    | `title_ID` | `title_id` | 题目 ID |
    | `fullscore` | `fullscore` | 满分值 |
    | `knowledge` | `knowledge` | 知识点（字符串，可含多个） |
    | `sub_knowledge` | `sub_knowledge` | 子知识点 |
    | `t_mean_scorerate` | `avg_score_rate` | 平均得分率 |
    | `difficulty_index` | `difficulty` | 难度指数 |
    | `difficulty_level` | `difficulty_level` | 难度等级 |
    | `t_mean_tc` | `t_mean_tc` | 平均耗时 |
    | `norm_sbmnum` | `norm_sbmnum` | 提交次数归一化指标 |
  - 动态提交统计：`Final_Merged_Data.csv`（按筛选条件聚合）：
    - 关键字段：`class`→`class_id`、`student_ID`、`title_ID`、`major`、`knowledge`、`score`、`fullscore`、`datetime` 等。
    - 后端计算：`submit_count`、`avg_score`、`avg_score_rate`、`norm_sbmnum`。
    - 额外输出：Top 题目列表、知识点汇总 `knowledge_summary`、题目-知识点关系 `knowledge_graph`。

- `/api/trend/week`（`routes/trend.py`）：
  - 数据源同 `Final_Merged_Data.csv`。
  - 输出结构：
    | 字段 | 说明 |
    |------|------|
    | `trend` | 全局或筛选条件下每周的 `avg_score`、`submissions`、`active_students` |
    | `class_trend` | 按班级拆分的周指标（目前前端未使用） |
    | `knowledge_heatmap` | 周次 × 知识点的 `submissions` 与 `avg_score` |
  - 字段细节：`datetime` → `week`（周起始日字符串），`week_number`（ISO 周），`knowledge`、`score`、`fullscore` 等。

### 3.3 数据流与渲染流程
1. 初始化时拉取学生基础数据 -> 计算聚类标签 -> 渲染散点 & 画像。
2. 根据筛选条件请求题目与周趋势 -> 更新 Question、Student、Heatmap 视图。
3. 所有视图共用 `frontend/js/core/utils.js` 的 `createTooltip` / `displayMessage` 等工具，并通过 `vizRegistry` 维护状态（用于弹窗放大等）。

---

## 4. 班级指标视图（`class_dashboard.html`）

### 4.1 前端结构
- `frontend/class_dashboard.html`：单页布局，复用主控制台的视觉风格。
- `frontend/js/class_dashboard.js`：
  1. 初始化筛选器（班级、专业、聚类数）。
  2. 调用 `/api/student/` 获取学生数据，手动再聚类后渲染散点。
  3. 调用 `/api/title`、`/api/trend/week` 渲染学生提交概览与知识点热力图。
  4. 数据为空时输出提示信息。

### 4.2 后端接口与数据文件
与主控制台完全一致，使用相同的三个 API、相同 CSV 字段。若需要班级层面的额外聚合，可扩展 `/api/class/` 路由（当前未使用）。

---

## 5. 周趋势视图（`weekly_trend.html`）

### 5.1 前端结构
- `frontend/weekly_trend.html`：单卡片布局，仅展示周度热力图。
- `frontend/js/weekly_trend.js`：
  - 初始化时调用 `/api/student/` 获取班级/专业选项。
  - 根据筛选条件调用 `/api/trend/week` 拉取 `knowledge_heatmap` 数据。
  - 动态更新周次下拉框（基于返回的 `trend` 中 `week` 字段）。
  - 将数据传入 `renderWeekHeatmap`，渲染 Top10 知识点 × 周次的热度块。

### 5.2 数据字段
- `Final_Merged_Data.csv`：`knowledge`、`datetime`（→`week`）、`score`、`fullscore`、`title_ID`、`major`、`class` 等。
- `renderWeekHeatmap` 使用字段：
  - `week`：周起始日期（字符串）
  - `knowledge`：知识点名称
  - `submissions`：提交次数（每个知识点 × 周）
  - `avgScore`：平均得分率

---

## 6. 题目分析视图（`title_analysis.html`）

### 6.1 前端结构
- `frontend/title_analysis.html`：单卡片布局，聚焦题目视图。
- `frontend/js/title_analysis.js`：
  1. 调用 `/api/student/` 拿到班级与专业列表，填充筛选器。
  2. 根据筛选条件调用 `/api/title` 拉取题目数据。
  3. 通过 `knowledge-filter` 支持按单一知识点筛选，动态刷新 Top 题目柱状图与知识点摘要。

### 6.2 数据字段
- `题目数据特征/title_view_data.csv`：基础题目属性（同 3.2）。
- `Final_Merged_Data.csv`：用于聚合 `submit_count`、`avg_score` 等指标。
- `renderQuestionView` 依赖字段：
  - `title_id`、`knowledge`
  - `submit_count`
  - `avg_score_rate`
  - `knowledgeSummary` 中的 `knowledge`、`total_submit`、`avg_score_rate`

---

## 7. 通用数据文件一览

| 文件路径 | 描述 | 主要字段（仅列出当前使用到的） |
|----------|------|-------------------------------|
| `data/人题数据/stu_features.csv` | 学生画像与特征指标 | `student_ID`、`class`、`major`、`score_bonus`、`tc_bonus`、`mem_bonus`、`explore_bonus`、`enthusiasm_bonus`、`rank_bonus` |
| `data/Final_Merged_Data.csv` | 学生作答记录与题目明细 | `datetime`、`class`、`student_ID`、`title_ID`、`major`、`knowledge`、`score`、`fullscore`、`state`、`timeconsume` |
| `data/题目数据特征/title_view_data.csv` | 题目静态属性 | `title_ID`、`fullscore`、`knowledge`、`sub_knowledge`、`t_mean_scorerate`、`difficulty_index`、`difficulty_level`、`t_mean_tc`、`norm_sbmnum` |
| `data/学生数据/stu_title_stats_df.csv` | （仅学生详情接口使用）学生-题目统计 | `student_ID`、`title_ID`、`best_score`、`submit_num` 等 |

> 说明：如需扩展新的视图或接口，请在 `utils/data_loader.py` 中添加新的 CSV 读取方法，保持路径与命名一致，方便缓存与重用。

---

## 8. 运维建议
1. **数据更新**：当 CSV 有更新时，可通过在接口请求中追加 `?refresh=1` 来清空后端缓存（`/api/title?refresh=1`、`/api/trend/week?refresh=1`）。前端页面中的“刷新”按钮已经内置该逻辑。
2. **前端部署**：若部署到静态服务器，请确认后端域名已在前端 `frontend/js/core/constants.js` 的 `API_BASE` 中配置正确。
3. **日志与调试**：后端使用 Flask 自带日志；前端可在浏览器开发者工具查看网络请求与 d3 渲染结果。

---

如需进一步整理其他页面（例如 `student_view.html`、`record_detail.html`）或新增视图，可沿用以上结构记录文件依赖与数据字段，保证文档同步。祝开发顺利！

