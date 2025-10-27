# 四人分工方案

## 项目概述

这是一个基于 **Flask + Vue3 + D3.js** 的学生学习数据可视化分析系统，用于 ChinaVis 2024 可视化竞赛。系统包含聚类分析、散点图、雷达图、题目视图、周视图等多个可视化组件。

## 技术栈

- **后端**: Flask + Pandas + scikit-learn
- **前端**: Vue 3 + Vuetify + D3.js + Vite
- **数据处理**: Python + Pandas + Jupyter Notebook

## 分工方案

### 成员一：数据清洗与处理负责人

**主要职责**：

1. 整理现有数据处理流程文档
2. 维护数据清洗脚本和数据特征生成脚本
3. 提供数据接口给后端开发

**工作内容**：

- 整理 `backend/` 下的数据处理脚本：
  - `dataProcess.py`: 学生-题目数据特征生成
  - `student_features.py`: 班级学生特征统计
  - `data_cleanMerge.ipynb`: 数据清洗与合并
  - `Gen_StuViewData.ipynb`: 学生视图数据生成
  - `Gen_TitleViewData.ipynb`: 题目视图数据生成
  - `GenRoseData.ipynb`: Rose图数据生成
- 编写数据处理流程说明文档
- 维护 `人题数据/`、`各班学生数据特征/`、`题目数据特征/` 目录下的数据文件

**关键文件**：

- `ChinaVis2024-main/backend/dataProcess.py`
- `ChinaVis2024-main/backend/student_features.py`
- `ChinaVis2024-main/backend/*.ipynb`
- `ChinaVis2024-main/dataset/` (原始数据)

### 成员二：后端开发负责人

**主要职责**：

1. 开发和维护 Flask API 接口
2. 实现数据聚类、降维等算法
3. 处理前端请求并返回 JSON 数据

**工作内容**：

- 维护 `backend/flask/app.py` Flask 应用
- 实现 `/cluster` 接口（K-Means聚类 + t-SNE降维）
- 添加新的数据接口（如题目视图、周视图数据）
- 配置 CORS 和数据加载
- 优化算法性能（perplexity自适应调整等）

**关键文件**：

- `ChinaVis2024-main/backend/flask/app.py`
- 需要读取 `backend/人题数据/stu_features.csv` 等数据文件

### 成员三：前端开发负责人（核心可视化组件）

**主要职责**：

1. 使用 D3.js 实现核心数据可视化组件
2. 实现复杂的交互功能（刷选、高亮、搜索）
3. 优化图表性能和视觉效果

**工作内容**：

- `Scatter.vue`: 散点图组件
  - 实现 t-SNE 降维结果的散点图展示
  - 支持刷选（brush）和点击选择
  - 实现学生搜索功能
  - 高亮显示选中学生
- `Portrait.vue`: 雷达图组件
  - 绘制双层雷达图（内圈特征 + 外圈知识点）
  - 实现聚类对比显示
  - 支持知识点点击交互
  - 动态渐变色和图例
- D3.js 可视化技术实现：
  - SVG 图表绘制
  - 交互事件处理（mouseover、click、brush）
  - Tooltip 显示
  - 动画效果

**关键文件**：

- `ChinaVis2024-main/ChinaVis2024/src/components/Scatter.vue`
- `ChinaVis2024-main/ChinaVis2024/src/components/Portrait.vue`

### 成员四：前端开发负责人（业务组件与架构）

**主要职责**：

1. 开发业务可视化组件
2. 实现应用架构和状态管理
3. 前后端接口对接

**工作内容**：

- `App.vue`: 主应用组件
  - 实现聚类配置对话框
  - 特征选择和范围设置
  - 班级/专业筛选
  - 调用后端聚类接口
- `TitleView.vue`: 题目视图组件
  - 展示题目相关数据
  - 支持题目筛选和交互
- `WeekView.vue`: 周视图组件
  - 展示时间维度的学习数据
  - 时间序列可视化
- `Student.vue`: 学生详情组件
  - 展示选中学生的详细信息
  - 学生数据面板
- 子组件开发：
  - `sub_components/RowOfTitle.vue`
  - `sub_components/RowRoseOfStu.vue`
  - `sub_components/WeeksOfStu.vue`
- 状态管理和工具：
  - `store/index.js`: Pinia 状态管理（聚类结果、选中学生等）
  - `utils/tool.js`: HTTP 请求封装
  - 前后端数据接口对接

**关键文件**：

- `ChinaVis2024-main/ChinaVis2024/src/App.vue`
- `ChinaVis2024-main/ChinaVis2024/src/components/TitleView.vue`
- `ChinaVis2024-main/ChinaVis2024/src/components/WeekView.vue`
- `ChinaVis2024-main/ChinaVis2024/src/components/Student.vue`
- `ChinaVis2024-main/ChinaVis2024/src/components/sub_components/*.vue`
- `ChinaVis2024-main/ChinaVis2024/src/store/index.js`
- `ChinaVis2024-main/ChinaVis2024/src/utils/tool.js`

## 项目启动

### 后端启动

```bash
cd ChinaVis2024-main/backend/flask
python app.py
```

### 前端启动

```bash
cd ChinaVis2024-main/ChinaVis2024
npm install
npm run dev
```

## 协作流程

1. **数据处理人员** 完成数据清洗后，更新 `backend/人题数据/` 下的 JSON/CSV 文件
2. **后端开发人员** 读取这些数据文件，提供 RESTful API
3. **前端开发人员** 调用后端 API，使用 D3.js 渲染可视化
4. 所有成员需要熟悉现有代码结构，在理解基础上进行功能扩展
