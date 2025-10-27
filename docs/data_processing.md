# 数据处理流程说明文档

## 目录

1. [数据来源](#数据来源)
2. [数据处理流程](#数据处理流程)
3. [核心脚本说明](#核心脚本说明)
4. [输出数据文件](#输出数据文件)

## 数据来源

项目使用的原始数据存储在 `dataset/` 目录下：

- `Data_TitleInfo.csv`: 题目信息
- `Data_TitleInfo2.csv`: 题目信息（扩展版，包含 fullscore 字段）
- `Data_StudentInfo.csv`: 学生基本信息
- `Data_SubmitRecord/`: 提交记录（按班级划分，15个 CSV 文件）
- `Data_Merged.csv`: 清洗并合并后的数据

## 数据处理流程

### 1. 数据清洗与合并 (`data_cleanMerge.ipynb`)

**目的**: 清洗原始提交记录，去除异常数据，合并各数据源

**处理步骤**:
1. 读取题目、学生、提交记录数据
2. **去重**: 去除重复的提交记录
3. **异常值处理**: 
   - 去除错误的 student_ID
   - 修正 class 字段的异常值（如 'class' 字符串）
   - 去除乱码状态记录
   - 去除无效的 timeconsume 字段（'--' 和 '-'）
4. **数据合并**: 合并提交记录、学生信息、题目信息
5. **输出**: 保存为 `Data_MergedNew.csv`

**关键代码**:
```python
# 清洗异常状态
mergeData = mergeData[mergeData['state']!='锟斤拷锟斤拷锟斤拷锟?0']
# 清洗无效的时间复杂度
mergeData = mergeData[mergeData['timeconsume']!='--']
mergeData = mergeData[mergeData['timeconsume']!='-']
```

### 2. 学生-题目数据特征生成 (`dataProcess.py`)

**目的**: 计算每个学生针对每道题的特征指标

**生成特征**:
- `st_max_score`: 最高得分
- `st_pfm_tc`: 最佳时间性能的时间复杂度
- `st_pfm_mem`: 最佳时间性能的空间复杂度
- `st_tt_subNum`: 总提交次数
- `st_tt_period`: 总做题时长
- `st_fm_subNum`: 首次达到最高分前的提交次数
- `st_fm_period`: 首次达到最高分的时间
- `st_errs`: 错误类型
- `st_exploreNum`: 探索尝试次数（首次绝对正确前的提交数）

**输出**: `dataset/Data_StudentTitleInfo.csv`

### 3. 学生特征统计 (`student_features.py`)

**目的**: 统计每个班级学生的答题特征

**生成特征**:
- Mean Score: 平均得分
- Score Variance: 得分方差
- Mean Submissions: 平均提交次数
- Method Variety: 方法多样性（使用的方法数）
- Usual Time: 偏好答题时段

**输出**: `backend/各班学生数据特征/Class1_features.xlsx ~ Class15_features.xlsx`

### 4. 题目视图数据生成 (`Gen_TitleViewData.ipynb`)

**目的**: 为题目可视化视图生成所需数据

**生成数据**:
1. **知识点-题目映射**: 每个知识点包含的题目ID数组
2. **题目详细信息**:
   - 所属知识点和子知识点
   - 满分
   - 平均提交次数
   - 平均得分
   - 难度（不精确，仅用于排序）
   - 所有提交时间
   - 得分分布
   - 每位学生的提交记录（次数、内存、时间）
3. **难度排序**: 按难度降序排列

**输出**: `TitleViewData.json`（需要手动保存）

### 5. 学生视图数据生成 (`Gen_StuViewData.ipynb`)

**注意**: 该文件较大（>2MB），暂未详细分析

**目的**: 生成学生视图所需的数据

**输出**: 存储在学生视图相关文件中

### 6. Rose图数据生成 (`GenRoseData.ipynb`)

**目的**: 生成学生在各时间段的知识点掌握度数据（以玫瑰图形式展示）

**处理步骤**:
1. **时间划分**: 将时间划分为 22 周（2023-09-03 至 2024-01-28）
2. **知识点列表**: 定义 8 个知识点的 15 个子知识点
3. **掌握度计算**: 对每个学生每周的知识点掌握度进行计算
   - 当前使用随机数模拟（需要根据实际需求完善）
4. **角度计算**: 计算各花瓣（子知识点）在玫瑰图中的起始和结束角度

**数据结构**:
```json
[
  {
    "student_ID": "...",
    "roseArr": [
      {"week": 0, "rose": [0.85, 0.62, ...]},
      {"week": 1, "rose": [0.88, 0.65, ...]},
      ...
    ]
  }
]
```

**输出**: `RoseData/tmpRosedata.json`

## 核心脚本说明

### `dataProcess.py`

**主要函数**:
- `getTitle()`: 读取题目数据
- `getStudent()`: 读取学生数据
- `getSubmit(classId)`: 读取指定班级的提交记录
- `getAllSubmit()`: 读取所有班级的提交记录
- `genStudentTitleData()`: 生成学生-题目数据特征

**运行方法**:
```bash
cd backend
python dataProcess.py
```

### `student_features.py`

**功能**: 统计每个班级的学生特征并保存为 Excel 文件

**注意事项**: 
- 该脚本中的路径需要根据实际情况调整
- 当前路径为 `data/数据/`，实际应为 `../dataset/`

### Jupyter Notebook 文件

所有 `.ipynb` 文件使用 Jupyter Notebook 打开，逐步执行各个 Cell：

```bash
jupyter notebook data_cleanMerge.ipynb
```

## 输出数据文件

### 数据目录结构

```
backend/
├── 人题数据/              # 学生和题目的关联数据
│   ├── stu_features.csv
│   ├── stu_features.json
│   ├── stu_title_features.csv
│   ├── stu_title.csv
│   ├── stu_tsne_3.csv
│   ├── stu.csv
│   ├── student_view_data.json
│   └── week_view_data.json
├── 各班学生数据特征/      # 按班级划分的学生特征
│   ├── Class1_features.xlsx
│   ├── Class2_features.xlsx
│   └── ... (共15个班级)
├── 题目数据特征/          # 题目相关特征数据
│   ├── titles_all.csv
│   ├── titles_class1.csv
│   └── ... (各班级的题目数据)
└── RoseData/             # Rose图数据
    ├── tmpRosedata.json
    └── ...
```

### 关键数据文件说明

1. **stu_features.csv**: 学生特征数据，包含学生的综合表现指标
2. **stu_title_features.csv**: 学生-题目特征矩阵
3. **student_view_data.json**: 学生视图所需的结构化数据
4. **week_view_data.json**: 周视图所需的时间序列数据

## 数据处理注意事项

1. **数据一致性**: 确保所有脚本使用相同的数据版本（建议使用 `Data_MergedNew.csv`）
2. **路径配置**: 注意相对路径的设置，确保从正确的目录运行脚本
3. **性能优化**: 
   - 使用 `tqdm` 显示进度条
   - 对于大数据量的处理，考虑分块处理
4. **数据验证**: 
   - 检查数据完整性
   - 验证特征计算的正确性
   - 确认输出的数据格式符合前端需求

## 后续优化建议

1. **完善 Rose 图数据**: 当前使用随机数模拟，应基于实际答题记录计算知识点掌握度
2. **统一数据格式**: 统一使用 JSON 或 CSV，减少格式转换
3. **自动化流程**: 将所有数据处理步骤整合到统一的流程脚本中
4. **数据文档**: 为每个输出数据文件添加详细的元数据说明

## 数据更新流程

当原始数据更新时，按以下顺序重新处理：

1. 运行 `data_cleanMerge.ipynb` → 生成 `Data_MergedNew.csv`
2. 运行 `dataProcess.py` → 生成学生-题目数据
3. 运行 `Gen_TitleViewData.ipynb` → 生成题目视图数据
4. 运行 `Gen_StuViewData.ipynb` → 生成学生视图数据
5. 运行 `GenRoseData.ipynb` → 生成 Rose 图数据
6. 检查所有输出文件是否正确生成
7. 更新前端使用的数据文件（如需要）
