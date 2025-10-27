# 成员二：后端开发负责人

## 职责概述

作为后端开发负责人，您需要开发 Flask RESTful API，实现数据聚类、降维算法，为前端提供数据服务。

## 核心职责

### 1. Flask API 开发
- 设计和实现 RESTful API 接口
- 处理前端请求并返回 JSON 数据
- 配置 CORS 跨域支持

### 2. 机器学习算法实现
- K-Means 聚类算法
- t-SNE 降维算法
- 数据标准化和特征工程

### 3. 数据接口管理
- 读取处理后的数据文件
- 提供多维度数据查询接口
- 优化数据处理性能

## 核心文件

### `backend/flask/app.py`

**主要功能**:
- Flask 应用初始化
- 数据加载和预处理
- API 路由定义

**关键代码结构**:
```python
from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.manifold import TSNE

app = Flask(__name__)
CORS(app)

# 加载学生特征数据
stu_features = pd.read_csv('../人题数据/stu_features.csv')
```

#### API 接口

##### 1. `/hello` - 健康检查接口
```python
@app.route('/hello')
def home():
    return "Welcome to the Flask API Demo!"
```

**请求方式**: GET  
**响应**: 字符串

##### 2. `/cluster` - 聚类和降维接口
```python
@app.route('/cluster', methods=['POST'])
def cluster():
    config = request.get_json()
    # 1. 数据过滤（班级、专业、特征范围）
    # 2. 特征标准化
    # 3. K-Means 聚类
    # 4. t-SNE 降维
    # 5. 返回结果
    return data[['student_ID', 'x', 'y', 'cluster']].to_json(orient='records'), 201
```

**请求方式**: POST  
**请求参数**:
```json
{
  "class": "All",
  "major": "All",
  "features": [
    {
      "name": "score_bonus",
      "label": "Score",
      "range": [0, 1],
      "use4cluster": true
    }
  ]
}
```

**响应**: 
```json
[
  {
    "student_ID": "xxx",
    "x": 1.23,
    "y": 4.56,
    "cluster": 0
  }
]
```

#### 关键算法实现

##### 1. perplexity 自适应调整
```python
def choose_perplexity(n_samples, min_perplexity=5, max_perplexity=50):
    if n_samples < 1000:
        return min(max(min_perplexity, n_samples // 10), max_perplexity)
    elif n_samples < 10000:
        return min(max(min_perplexity, n_samples // 100), max_perplexity)
    else:
        return min(max(min_perplexity, n_samples // 200), max_perplexity)
```

##### 2. 聚类流程
```python
# 1. 数据过滤
filtered_data = stu_features
if config['class'] != 'All':
    filtered_data = filtered_data[filtered_data['class'] == config['class']]
if config['major'] != 'All':
    filtered_data = filtered_data[filtered_data['major'] == config['major']]

# 2. 特征选择和范围过滤
for feat in config['features']:
    if feat['use4cluster']:
        features4cluster.append(feat['name'])
    filtered_data = filtered_data[
        (filtered_data[feat['name']] >= feat['range'][0]) & 
        (filtered_data[feat['name']] <= feat['range'][1])
    ]

# 3. 标准化
scaler = StandardScaler()
data[features4cluster] = scaler.fit_transform(data[features4cluster])

# 4. K-Means 聚类
kmeans = KMeans(n_clusters=3, random_state=42)
clusters = kmeans.fit_predict(data_for_clustering)

# 5. t-SNE 降维
tsne = TSNE(n_components=2, random_state=42, perplexity=choose_perplexity(data.shape[0]))
tsne_results = tsne.fit_transform(data[features4cluster])
```

## 依赖数据文件

### 需要读取的数据文件

#### `backend/人题数据/stu_features.csv`
- **用途**: 学生特征数据，用于聚类分析
- **主要字段**:
  - `student_ID`: 学生ID
  - `class`: 班级
  - `major`: 专业
  - `score_bonus`: 得分加成
  - `rank_bonus`: 排名加成
  - `enthusiasm_bonus`: 积极性加成
  - `explore_bonus`: 探索加成
  - `tc_bonus`: 时间复杂度加成
  - `mem_bonus`: 空间复杂度加成
  - `_error_type_penalty`: 错误类型惩罚
  - `_test_num_penalty`: 测试次数惩罚

## 开发工作流

### 1. 启动开发服务器
```bash
cd ChinaVis2024-main/backend/flask
python app.py
```

**默认运行**: `http://127.0.0.1:5000`

### 2. 测试 API 接口

#### 使用 curl 测试
```bash
# 健康检查
curl http://localhost:5000/hello

# 聚类接口
curl -X POST http://localhost:5000/cluster \
  -H "Content-Type: application/json" \
  -d '{
    "class": "Class1",
    "major": "All",
    "features": [
      {
        "name": "score_bonus",
        "label": "Score",
        "range": [0, 1],
        "use4cluster": true
      }
    ]
  }'
```

#### 使用 Python 测试
```python
import requests

url = "http://localhost:5000/cluster"
data = {
    "class": "All",
    "major": "All",
    "features": [...]
}
response = requests.post(url, json=data)
print(response.json())
```

## 与团队协作

### 与数据处理（成员一）配合
- 获取最新的数据文件
- 确认数据格式和字段含义
- 反馈数据质量问题

### 与前端开发（成员三、四）配合
- 提供 API 接口文档
- 确认接口返回格式
- 协商接口变更

## 技术栈

### Python 依赖
```python
flask>=2.0.0           # Web 框架
flask-cors>=3.0.0      # CORS 支持
pandas>=1.3.0          # 数据处理
numpy>=1.20.0          # 数值计算
scikit-learn>=0.24.0   # 机器学习算法
```

### 安装依赖
```bash
pip install flask flask-cors pandas numpy scikit-learn
```

## 性能优化

### 1. 数据加载优化
- 在应用启动时预加载数据
- 使用数据缓存避免重复读取
- 考虑使用更高效的数据格式（如 HDF5）

### 2. 算法性能优化
- 合理设置 perplexity 参数
- 使用随机种子保证结果可复现
- 考虑使用增量式聚类算法

### 3. API 性能优化
- 添加响应缓存
- 使用异步处理大数据任务
- 实现数据分页加载

## 添加新接口

### 示例：添加题目视图数据接口
```python
@app.route('/title/view', methods=['GET'])
def get_title_view():
    with open('../人题数据/title_view_data.json', 'r') as f:
        data = json.load(f)
    return jsonify(data)
```

### 示例：添加周视图数据接口
```python
@app.route('/week/view', methods=['GET'])
def get_week_view():
    with open('../人题数据/week_view_data.json', 'r') as f:
        data = json.load(f)
    return jsonify(data)
```

## 调试技巧

### 1. 开启 Flask Debug 模式
```python
if __name__ == '__main__':
    app.run(debug=True)
```

### 2. 添加日志
```python
import logging
logging.basicConfig(level=logging.DEBUG)

@app.route('/cluster', methods=['POST'])
def cluster():
    config = request.get_json()
    app.logger.debug(f"Received config: {config}")
    # ...
```

### 3. 使用 Postman 测试
- 导入 API 集合
- 设置请求头和参数
- 查看响应结果

## 常见问题

### Q1: CORS 跨域错误？
**A**: 确保已启用 `CORS(app)` 或配置具体的允许域名

### Q2: 数据读取失败？
**A**: 检查文件路径是否正确，使用相对路径时注意当前工作目录

### Q3: 聚类结果不稳定？
**A**: 设置 `random_state` 参数保证结果可复现

## 参考资料

- Flask 官方文档: https://flask.palletsprojects.com/
- scikit-learn 文档: https://scikit-learn.org/
- 团队分工概览: [四人分工方案](team_division.md)
