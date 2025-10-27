# 成员三：前端开发负责人（核心可视化组件）

## 职责概述

作为前端核心可视化开发负责人，您需要使用 D3.js 实现复杂的交互式数据可视化组件，包括散点图和雷达图。

## 核心职责

### 1. D3.js 可视化开发
- 使用 D3.js 绘制 SVG 图表
- 实现复杂的交互功能（刷选、高亮、点击）
- 优化图表性能和视觉效果

### 2. 核心组件开发
- 散点图组件（Scatter.vue）
- 雷达图组件（Portrait.vue）

### 3. 交互逻辑实现
- 学生搜索功能
- 刷选（brush）功能
- 高亮显示
- Tooltip 提示

## 核心文件

### `src/components/Scatter.vue` - 散点图组件

#### 主要功能
- 展示 t-SNE 降维结果的散点图
- 支持点击选择学生
- 支持刷选选择多个学生
- 支持搜索特定学生
- 高亮显示选中的学生

#### 关键 D3.js 实现

##### 1. SVG 创建和比例尺
```javascript
const svg = d3
  .select(this.$refs.svg_container)
  .append("svg")
  .attr("viewBox", `0 0 ${svg_width} ${svg_height}`)

this.xScale = d3
  .scaleLinear()
  .domain([d3.min(data, d => d.x), d3.max(data, d => d.x)])
  .range([padding, svg_width - padding])

this.yScale = d3
  .scaleLinear()
  .domain([d3.min(data, d => d.y), d3.max(data, d => d.y)])
  .range([padding, svg_height - padding])
```

##### 2. 散点绘制
```javascript
svg
  .append("g")
  .attr("class", "g-scatter")
  .selectAll("circle")
  .data(data)
  .enter()
  .append("circle")
  .attr("cx", d => this.xScale(d.x))
  .attr("cy", d => this.yScale(d.y))
  .attr("r", 4)
  .attr("fill", d => cluster_color[d.cluster])
  .style("fill-opacity", 0.6)
  .attr("cursor", "pointer")
  .on("click", this.EventClick)
  .on("mouseover", this.showTooltip)
  .on("mouseout", this.hideTooltip)
```

##### 3. 刷选功能
```javascript
this.brush = d3.brush()
  .on("brush", this.EventBrushing)
  .on("end", this.EventBrushEnd)

svg.append("g")
  .attr("class", "brush")
  .call(this.brush)
```

##### 4. 点击事件处理
```javascript
EventClick(e, d) {
  if (this.brush_mode) return
  
  if (this.selected.stu_IDs.includes(d.student_ID)) {
    // 取消选择
    this.selected.stu_IDs = this.selected.stu_IDs.filter(
      id => id != d.student_ID
    )
  } else {
    // 添加选择
    this.selected.stu_IDs.push(d.student_ID)
  }
  
  this.hightlightSelected()
  clusterStore().selected_students = [...this.selected.stu_IDs]
}
```

##### 5. 搜索功能
```javascript
confirmSearch() {
  if (this.search_reault != null) {
    if (!this.selected.stu_IDs.includes(this.search_reault)) {
      this.selected.stu_IDs.push(this.search_reault)
      this.hightlightSelected()
      clusterStore().selected_students = [...this.selected.stu_IDs]
    }
  }
}
```

#### 组件依赖
- D3.js: 数据可视化
- Pinia Store: 状态管理
- Vuetify: UI 组件

---

### `src/components/Portrait.vue` - 雷达图组件

#### 主要功能
- 绘制双层雷达图（内圈特征 + 外圈知识点）
- 显示多个聚类的对比
- 支持知识点点击交互
- 动态渐变色和图例

#### 关键 D3.js 实现

##### 1. 圆形布局
```javascript
const centerX = svg_width / 2
const centerY = svg_height / 2
const r = Math.min(svg_height, svg_width) * 0.25
const bar_height = 60
```

##### 2. 外圈（知识点）绘制
```javascript
let g_outer = g
  .append("g")
  .attr("transform", `translate(${centerX} ${centerY})`)

knowledges.forEach((d, i) => {
  const sub_num = knowledges_sub_nums[i]
  const angleStep = Math.PI / 4 / sub_num
  
  for (let j = 0; j < sub_num; j++) {
    const endAngle = startAngle + angleStep
    
    g_outer
      .append("path")
      .attr("d", d3
        .arc()
        .innerRadius(r)
        .outerRadius(r + bar_height_scale(sub_knowledges_scores[sub_index]))
        .startAngle(startAngle)
        .endAngle(endAngle)
        .padAngle(0.028)
      )
      .attr("fill", this.cluster_color[cid - 1])
      .attr("fill-opacity", 0.8)
    
    startAngle = endAngle
    sub_index++
  }
})
```

##### 3. 内圈（特征）雷达图
```javascript
const features_xy = []
const inner_scale = d3.scaleLinear().domain([0, 1]).range([0, r])
const angleStep = Math.PI / 4

features_score.forEach((d, i) => {
  let r_length = inner_scale(d)
  let x = r_length * Math.cos(angleStep * i - Math.PI / 2)
  let y = r_length * Math.sin(angleStep * i - Math.PI / 2)
  features_xy.push({ x, y })
})

const radarLine = d3
  .line()
  .x(d => d.x)
  .y(d => d.y)
  .curve(d3.curveLinearClosed)

g_inner
  .append("path")
  .datum(features_xy)
  .attr("d", radarLine)
  .attr("fill", `url(#radial-gradient-${cid})`)
  .attr("stroke", this.cluster_color[cid - 1])
  .attr("stroke-width", 2)
```

##### 4. 渐变定义
```javascript
const gradient = svg.append("defs")
  .append("radialGradient")
  .attr("id", `radial-gradient-${cid}`)

gradient.append("stop")
  .attr("offset", "0%")
  .attr("stop-color", "#fff")
  .attr("stop-opacity", 0)

gradient.append("stop")
  .attr("offset", "100%")
  .attr("stop-color", this.cluster_color[cid - 1])
  .attr("stop-opacity", 1)
```

##### 5. 知识点点击交互
```javascript
g.append("g")
  .selectAll("path")
  .data(knowledges)
  .join("path")
  .attr("d", d3
    .arc()
    .innerRadius(r)
    .outerRadius(r + bar_height)
    .startAngle((d, i) => i * (Math.PI / 4))
    .endAngle((d, i) => (i + 1) * (Math.PI / 4))
  )
  .attr("fill", "transparent")
  .attr("cursor", "pointer")
  .on("click", (e, d) => {
    if (clusterStore().selected_knowledge == d) {
      clusterStore().selected_knowledge = ""
    } else {
      clusterStore().selected_knowledge = d
    }
    this.highlightSelectedKnowledge()
  })
```

#### 数据来源
- `src/data/stu_features.json`: 学生特征数据
- Pinia Store: 聚类结果、选中的学生

---

## 开发工作流

### 1. 启动前端开发服务器
```bash
cd ChinaVis2024-main/ChinaVis2024
npm install
npm run dev
```

### 2. 热重载开发
- 修改 Vue 组件会自动刷新
- D3.js 代码修改需要手动刷新浏览器

### 3. 调试技巧
```javascript
// 在 Vue 组件中添加调试
console.log('Data:', this.cluster_result)
console.log('Selected students:', this.selected_stu_IDs)

// 在 D3.js 中添加调试
.on("click", (e, d) => {
  console.log('Clicked:', d)
})
```

## 技术栈

### 主要依赖
```json
{
  "d3": "^7.9.0",
  "vue": "^3.4.0",
  "vuetify": "^3.5.0",
  "pinia": "^2.1.7",
  "axios": "^1.7.2"
}
```

### D3.js 核心概念
- **选择集（Selection）**: `d3.select()`, `d3.selectAll()`
- **比例尺（Scale）**: `d3.scaleLinear()`, `d3.scaleOrdinal()`
- **路径生成器**: `d3.arc()`, `d3.line()`
- **布局**: `d3.brush()`
- **过渡动画**: `d3.transition()`

## 与团队协作

### 与后端开发（成员二）配合
- 了解 API 返回数据结构
- 确认数据字段名称和类型

### 与前端架构（成员四）配合
- 使用 Pinia Store 管理状态
- 通过 Store 传递选中的学生
- 调用统一的 HTTP 请求工具

## 性能优化

### 1. 减少 DOM 操作
- 使用 `viewBox` 替代固定尺寸
- 重用 SVG 元素
- 使用 CSS3 动画替代 JavaScript 动画

### 2. 事件节流
```javascript
import { throttle } from 'lodash'

const throttledUpdate = throttle(this.updateChart, 100)
```

### 3. 大数据处理
- 只渲染可见区域的点
- 使用 Web Workers 处理计算
- 使用 canvas 替代 SVG（数据量大时）

## 常见问题

### Q1: D3.js 选择器更新不及时？
**A**: 确保在 `$nextTick()` 中操作 DOM，等待 Vue 渲染完成

### Q2: 坐标轴比例不对？
**A**: 检查 domain 和 range 的设置，确保数据已加载

### Q3: 事件监听不触发？
**A**: 检查 SVG 元素是否正确附加了事件监听器

## 参考资料

- D3.js 官方文档: https://d3js.org/
- D3.js 教程: https://observablehq.com/@d3
- Vue 3 文档: https://vuejs.org/
- 团队分工概览: [四人分工方案](team_division.md)
