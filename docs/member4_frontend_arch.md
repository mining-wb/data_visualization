# 成员四：前端开发负责人（业务组件与架构）

## 职责概述

作为前端架构和业务组件开发负责人，您需要开发主应用架构、业务可视化组件，并实现状态管理和前后端接口对接。

## 核心职责

### 1. 应用架构开发
- 实现主应用组件（App.vue）
- 配置 Pinia 状态管理
- 开发工具函数和 HTTP 请求封装

### 2. 业务组件开发
- 题目视图组件（TitleView.vue）
- 周视图组件（WeekView.vue）
- 学生详情组件（Student.vue）
- 子组件开发

### 3. 前后端对接
- 统一 HTTP 请求管理
- API 接口调用
- 数据格式转换

## 核心文件

### `src/App.vue` - 主应用组件

#### 主要功能
- 布局管理（顶部导航 + 内容区域）
- 聚类配置对话框
- 特征选择和范围设置
- 班级/专业筛选
- 调用后端聚类接口

#### 关键实现

##### 1. 聚类配置
```javascript
cluster_config: {
  class: "All",
  major: "All",
  features: [
    {
      name: "score_bonus",
      label: "Score",
      range: [0, 1],
      use4cluster: true
    }
    // ... 更多特征
  ]
}
```

##### 2. 调用后端 API
```javascript
import { postRequest } from "@/utils/tool.js"

cluster() {
  clusterStore().selected_students = []
  clusterStore().selected_knowledge = ""
  clusterStore().features4cluster = [
    ...this.cluster_config.features
      .filter(item => item.use4cluster)
      .map(item => item.name)
  ]
  
  postRequest("/cluster", this.cluster_config).then((res) => {
    clusterStore().result = res.data
  })
}
```

##### 3. 特征密度图绘制
```javascript
draw_feature_density_plot(name, index) {
  const data = data_stu_features.map(d => d.features[name])
  const width = this.svg_width
  const height = this.svg_height

  d3.select(`#svg-feature-density-container-${index}`).html("")
  
  const svg = d3
    .select(`#svg-feature-density-container-${index}`)
    .append("svg")
    .attr("width", width)
    .attr("height", height)
  
  // 计算频率分布
  const histogram = d3.bin()
    .domain([0, 1])
    .thresholds(40)
  
  const bins = histogram(data)
  
  // 绘制直方图
  // ...
}
```

---

### `src/store/index.js` - Pinia 状态管理

#### Store 结构
```javascript
import { defineStore } from 'pinia'

export const clusterStore = defineStore('cluster', {
  state: () => ({
    result: [],                    // 聚类结果
    selected_students: [],         // 选中的学生
    selected_cluster: 0,           // 选中的聚类
    selected_knowledge: "",        // 选中的知识点
    features4cluster: [],          // 用于聚类的特征
    colors: ['#1f77b4', '#ff7f0e', '#2ca02c']  // 聚类颜色
  }),
  
  actions: {
    updateResult(data) {
      this.result = data
    },
    
    addSelectedStudent(studentId) {
      if (!this.selected_students.includes(studentId)) {
        this.selected_students.push(studentId)
      }
    },
    
    removeSelectedStudent(studentId) {
      this.selected_students = this.selected_students.filter(
        id => id !== studentId
      )
    }
  }
})
```

#### 使用方式
```javascript
import { clusterStore } from "@/store"

// 在组件中使用
const store = clusterStore()
console.log(store.result)
store.updateResult(newData)
```

---

### `src/utils/tool.js` - 工具函数

#### HTTP 请求封装
```javascript
import axios from 'axios'

const instance = axios.create({
  baseURL: 'http://localhost:5000',
  timeout: 10000
})

export function getRequest(url, params) {
  return instance.get(url, { params })
}

export function postRequest(url, data) {
  return instance.post(url, data)
}
```

#### 数据处理工具
```javascript
export function formatDate(timestamp) {
  // 日期格式化
}

export function debounce(func, wait) {
  // 防抖函数
}
```

---

### `src/components/TitleView.vue` - 题目视图组件

#### 主要功能
- 展示题目相关数据
- 支持题目筛选和交互
- 显示题目难度、得分分布等信息

#### 数据结构
```javascript
titleData: {
  title_ID: "xxx",
  belong_k: "知识点",
  belong_sk: "子知识点",
  t_Fullscore: 100,
  t_mean_sbmnum: 3.5,
  t_mean_score: 85.2,
  t_SubmitArr: [],
  t_score_distribute: {},
  t_s_Submit: []
}
```

---

### `src/components/WeekView.vue` - 周视图组件

#### 主要功能
- 展示时间维度的学习数据
- 时间序列可视化
- 显示学生每周的学习情况

#### 数据结构
```javascript
weekData: [
  {
    week: 0,
    submissions: [],
    scores: [],
    students: []
  }
  // ... 22 周数据
]
```

---

### `src/components/Student.vue` - 学生详情组件

#### 主要功能
- 展示选中学生的详细信息
- 学生数据面板
- 答题记录展示

#### 关键实现
```javascript
export default {
  computed: {
    selectedStudents() {
      return clusterStore().selected_students
    },
    
    studentDetails() {
      // 根据选中的学生ID获取详细信息
      return this.selectedStudents.map(id => {
        return this.getStudentDetail(id)
      })
    }
  },
  
  methods: {
    getStudentDetail(studentId) {
      // 从数据中获取学生详情
    }
  }
}
```

---

### `src/components/sub_components/` - 子组件

#### RowOfTitle.vue
- 题目行展示
- 支持题目信息的简洁显示

#### RowRoseOfStu.vue
- 学生玫瑰图行
- 显示学生知识点掌握度

#### WeeksOfStu.vue
- 学生周次数据
- 展示学生随时间的变化

---

## 开发工作流

### 1. 启动开发
```bash
cd ChinaVis2024-main/ChinaVis2024
npm install
npm run dev
```

### 2. 目录结构
```
src/
├── App.vue                    # 主应用
├── components/                # 组件
│   ├── TitleView.vue
│   ├── WeekView.vue
│   ├── Student.vue
│   ├── Scatter.vue            # 成员三负责
│   ├── Portrait.vue           # 成员三负责
│   └── sub_components/        # 子组件
├── store/
│   └── index.js               # Pinia Store
├── utils/
│   ├── tool.js                # 工具函数
│   └── asset.js               # 资源文件
└── data/                      # 静态数据
```

### 3. 状态管理流程

```javascript
// 1. 在组件中导入 Store
import { clusterStore } from "@/store"

// 2. 获取 Store 实例
const store = clusterStore()

// 3. 读取状态
const selectedStudents = store.selected_students

// 4. 修改状态
store.selected_students = [newStudentId]

// 5. 调用 Actions
store.updateResult(newData)
```

---

## 与团队协作

### 与后端开发（成员二）配合
- 定义 API 接口规范
- 协商数据格式
- 处理请求错误

### 与核心可视化（成员三）配合
- 提供 Store 状态管理
- 确保组件间通信
- 统一数据流

---

## 技术栈

### 依赖库
```json
{
  "vue": "^3.4.0",
  "vuetify": "^3.5.0",
  "pinia": "^2.1.7",
  "axios": "^1.7.2",
  "d3": "^7.9.0"
}
```

### 主要使用
- **Vue 3 Composition API**: 组件开发
- **Vuetify 3**: UI 组件库
- **Pinia**: 状态管理
- **Axios**: HTTP 请求
- **Vite**: 构建工具

---

## 常见问题

### Q1: Store 状态不更新？
**A**: 确保使用响应式方式修改状态，避免直接赋值对象属性

### Q2: API 请求失败？
**A**: 检查后端是否启动，确认 CORS 配置正确

### Q3: 组件通信有问题？
**A**: 优先使用 Pinia Store，避免使用 props 传递深层数据

---

## 参考资料

- Vue 3 文档: https://vuejs.org/
- Pinia 文档: https://pinia.vuejs.org/
- Vuetify 文档: https://vuetifyjs.com/
- 团队分工概览: [四人分工方案](team_division.md)
