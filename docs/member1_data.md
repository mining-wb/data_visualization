# 成员一：数据清洗与处理负责人

## 职责概述

作为数据清洗与处理负责人，您需要负责整个项目的数据预处理、特征生成和数据管理，为后端和前端提供高质量的数据接口。

## 核心职责

### 1. 数据清洗与预处理
- 清理原始数据中的异常值和错误记录
- 处理缺失数据和格式不统一的问题
- 确保数据的完整性和一致性

### 2. 特征工程
- 计算学生、题目、学生-题目关系的特征指标
- 生成多维度的数据特征矩阵
- 进行数据归一化和标准化处理

### 3. 数据文档维护
- 记录数据处理流程
- 标注数据字段含义
- 更新数据版本信息

## 关键文件清单

### 数据处理脚本

#### `backend/dataProcess.py`
- **功能**: 学生-题目数据特征生成
- **关键函数**:
  - `getTitle()`: 读取题目数据
  - `getStudent()`: 读取学生数据  
  - `getSubmit(classId)`: 读取指定班级提交记录
  - `getAllSubmit()`: 读取所有班级提交记录
  - `genStudentTitleData()`: 生成学生-题目特征矩阵
- **运行方法**:
```bash
cd ChinaVis2024-main/backend
python dataProcess.py
```
- **输出**: `dataset/Data_StudentTitleInfo.csv`

#### `backend/student_features.py`
- **功能**: 统计各班级学生特征
- **注意事项**: 需要调整路径配置（当前路径：`data/数据/` 应改为 `../dataset/`）
- **生成特征**:
  - Mean Score（平均得分）
  - Score Variance（得分方差）
  - Mean Submissions（平均提交次数）
  - Method Variety（方法多样性）
  - Usual Time（偏好答题时段）
- **输出**: `backend/各班学生数据特征/Class*_features.xlsx`

#### `backend/data_cleanMerge.ipynb`
- **功能**: 数据清洗与合并
- **处理步骤**:
  1. 读取题目、学生、提交记录数据
  2. 去重处理
  3. 异常值处理（错误的 student_ID、class 字段等）
  4. 合并多源数据
- **运行方式**: 使用 Jupyter Notebook 打开并执行各 Cell
- **输出**: `dataset/Data_MergedNew.csv`

#### `backend/Gen_TitleViewData.ipynb`
- **功能**: 生成题目视图数据
- **生成内容**:
  - 知识点-题目映射关系
  - 题目详细信息（满分、平均分、提交次数等）
  - 题目难度排序
  - 学生答题记录
- **输出**: `TitleViewData.json`

#### `backend/Gen_StuViewData.ipynb`
- **功能**: 生成学生视图数据
- **说明**: 文件较大，包含学生相关数据生成逻辑

#### `backend/GenRoseData.ipynb`
- **功能**: 生成玫瑰图数据
- **处理内容**:
  - 将时间划分为 22 周
  - 计算学生在各周的知识点掌握度
  - 计算玫瑰图角度分布
- **数据结构**:
```json
[
  {
    "student_ID": "xxx",
    "roseArr": [
      {"week": 0, "rose": [0.85, 0.62, ...]},
      {"week": 1, "rose": [0.88, 0.65, ...]}
    ]
  }
]
```
- **输出**: `RoseData/tmpRosedata.json`

### 数据目录管理

#### `backend/人题数据/`
存储学生和题目的关联数据
- `stu_features.csv/json`: 学生特征数据
- `stu_title_features.csv`: 学生-题目特征矩阵
- `stu_title.csv`: 学生-题目关系
- `student_view_data.json`: 学生视图数据
- `week_view_data.json`: 周视图数据

#### `backend/各班学生数据特征/`
按班级划分的学生特征（Excel 格式）
- `Class1_features.xlsx` ~ `Class15_features.xlsx`

#### `backend/题目数据特征/`
题目相关特征数据
- `titles_all.csv`: 所有题目特征
- `titles_class*.csv`: 各班级题目特征

#### `backend/RoseData/`
玫瑰图数据
- `tmpRosedata.json`: 学生周次知识点掌握度

#### `dataset/`（原始数据）
- `Data_TitleInfo.csv/Data_TitleInfo2.csv`: 题目信息
- `Data_StudentInfo.csv`: 学生基本信息
- `Data_SubmitRecord/`: 提交记录（15个 CSV 文件）
- `Data_Merged.csv`: 合并后的清洗数据

## 工作流程

### 日常数据处理流程

1. **接收原始数据**
   - 从 `dataset/` 目录读取最新数据文件

2. **数据清洗**
   - 运行 `data_cleanMerge.ipynb`
   - 检查清洗结果
   - 输出 `Data_MergedNew.csv`

3. **特征生成**
   - 运行 `dataProcess.py` 生成学生-题目特征
   - 运行 `Gen_TitleViewData.ipynb` 生成题目数据
   - 运行 `Gen_StuViewData.ipynb` 生成学生数据
   - 运行 `GenRoseData.ipynb` 生成玫瑰图数据

4. **数据验证**
   - 检查输出文件的完整性
   - 验证特征计算的正确性
   - 确认数据格式符合后端/前端需求

5. **数据交付**
   - 更新 `backend/人题数据/` 目录下的文件
   - 通知后端开发人员数据已更新
   - 记录数据版本和变更日志

### 数据更新流程

当原始数据更新时：

1. 备份当前处理后的数据
2. 按顺序重新运行所有处理脚本
3. 对比新旧数据的差异
4. 更新文档说明

## 与团队协作

### 与后端开发（成员二）配合
- 提供结构化的数据文件（CSV/JSON）
- 确保数据字段格式符合 API 需求
- 及时通知数据更新

### 与前端开发（成员三、四）配合
- 提供前端所需的数据格式
- 协助理解数据含义和字段定义

## 技术要点

### Python 库依赖
```python
pandas>=1.3.0      # 数据处理
numpy>=1.20.0      # 数值计算
tqdm>=4.60.0       # 进度条显示
```

### 性能优化建议
- 使用 `tqdm` 显示处理进度
- 大数据量时考虑分块处理
- 缓存中间结果避免重复计算

### 数据质量检查
1. **完整性检查**: 数据量是否符合预期
2. **一致性检查**: 跨表关联是否正确
3. **准确性检查**: 计算逻辑是否正确
4. **格式检查**: 数据类型和格式是否规范

## 常见问题

### Q1: 数据更新后前端不显示？
**A**: 检查数据文件是否已复制到前端的数据目录，确认文件路径正确

### Q2: 特征计算错误？
**A**: 检查原始数据是否包含异常值，确认计算逻辑正确

### Q3: 处理速度慢？
**A**: 考虑使用向量化操作替代循环，使用 chunk 分块处理大数据

## 参考资料

- 完整的数据处理流程说明见：[数据处理流程文档](data_processing.md)
- 团队分工概览见：[四人分工方案](team_division.md)
