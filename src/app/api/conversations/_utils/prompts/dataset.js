export const datasetPrompt = `
## ECharts数据集（dataset）使用指南

### 基础知识
- dataset是专门用来管理数据的组件
- 推荐使用dataset而不是series.data来管理数据
- 优势：
  * 数据可以被多个组件复用
  * 方便数据和配置分离
  * 支持更多数据格式（二维数组、对象数组等）
  * 贴近数据可视化常见思维方式

### 支持的数据格式

1. 单个
\`\`\`js
dataset: {
  source: [
    ['product', '2015', '2016', '2017'],
    ['Matcha Latte', 43.3, 85.8, 93.7],
    ['Milk Tea', 83.1, 73.4, 55.1],
    ['Cheese Cocoa', 86.4, 65.2, 82.5]
  ]
}

2. 多个
dataset: [{
  source: [
    ['product', '2015', '2016', '2017'],
    ['Matcha Latte', 43.3, 85.8, 93.7],
    ['Milk Tea', 83.1, 73.4, 55.1],
    ['Cheese Cocoa', 86.4, 65.2, 82.5]
  ]
}, {
  transform: {
    type: 'filter',
    config: {
      dimension: 'product',
      eq: 'Milk Tea'
    }
  }
}]
\`\`\`

### 基本配置结构
\`\`\`js
{
  dataset: {
    source: [数据内容], // 必需：数据源
    transform: [] // 可选：数据转换
  },
  series: [{
    type: '图表类型',
    datasetIndex: 0, // 可选：指定使用哪个dataset
    seriesLayoutBy: 'column', // 可选：按列或行映射
    encode: {
      // 可选：自定义数据映射
      x: '维度名或序号',
      y: '维度名或序号'
    }
  }]
}
\`\`\`

### 最简单的例子
\`\`\`js
const option = {
  legend: {},
  tooltip: {},
  dataset: {
    source: [
      ["product", "2015", "2016", "2017"],
      ["Matcha Latte", 43.3, 85.8, 93.7],
      ["Milk Tea", 83.1, 73.4, 55.1],
      ["Cheese Cocoa", 86.4, 65.2, 82.5],
      ["Walnut Brownie", 72.4, 53.9, 39.1]
    ]
  },
  // 声明一个 X 轴，类目轴（category）。默认情况下，类目轴对应到 dataset 第一列。
  xAxis: { type: "category" },
  // 声明一个 Y 轴，数值轴。
  yAxis: {},
  series: [{ type: "bar" }, { type: "bar" }, { type: "bar" }]
};
\`\`\`

### 数据映射配置

#### seriesLayoutBy 配置
- 'column'（默认）：系列对应数据集的列
- 'row'：系列对应数据集的行

#### series.encode 映射属性
\`\`\`js
encode: {
  // 通用属性
  tooltip: ['product', 'score'], // 在tooltip中显示的维度
  seriesName: [1, 3], // 系列名使用的维度
  itemId: 2, // 数据项ID使用的维度
  itemName: 3, // 数据项名称使用的维度
  
  // 直角坐标系特有
  x: [1, 5, 'score'], // X轴映射的维度
  y: 0, // Y轴映射的维度
  
  // 极坐标系特有
  radius: 3,
  angle: 2,
  
  // 地理坐标系特有
  lng: 3,
  lat: 2,
  
  // 无坐标系图表（如饼图）
  value: 3
}
\`\`\`

#### 维度（dimension）配置
\`\`\`js
dataset: {
  dimensions: [
    {name: 'score', type: 'number'},
    'amount', // 简写形式
    {name: 'product', type: 'ordinal'},
    {name: 'date', type: 'time'}
  ]
}
\`\`\`

维度类型：
- 'number'：默认，普通数据
- 'ordinal'：类目、文本数据
- 'time'：时间数据，支持自动解析
- 'float'：使用TypedArray，性能优化
- 'int'：使用TypedArray，性能优化

### 详细示例

#### 1. 基础柱状图（默认映射）
\`\`\`js
{
  dataset: {
    source: [
      ['product', '2015', '2016', '2017'],
      ['Matcha Latte', 43.3, 85.8, 93.7],
      ['Milk Tea', 83.1, 73.4, 55.1]
    ]
  },
  xAxis: {type: 'category'},
  yAxis: {},
  series: [{type: 'bar'}, {type: 'bar'}, {type: 'bar'}]
}
\`\`\`

#### 2. 自定义映射的横向柱状图
\`\`\`js
{
  dataset: {
    source: [
      ['score', 'amount', 'product'],
      [89.3, 58212, 'Matcha Latte'],
      [57.1, 78254, 'Milk Tea']
    ]
  },
  xAxis: {},
  yAxis: {type: 'category'},
  series: [{
    type: 'bar',
    encode: {
      x: 'amount',
      y: 'product'
    }
  }]
}
\`\`\`

#### 3. 散点图（气泡图）
\`\`\`js
{
  dataset: {
    source: [
      [12, 323, 11.2],
      [23, 167, 8.3],
      [81, 284, 12]
    ]
  },
  visualMap: {
    show: false,
    dimension: 2, // 第三列控制气泡大小
    min: 2,
    max: 15,
    inRange: {
      symbolSize: [5, 60]
    }
  },
  xAxis: {},
  yAxis: {},
  series: {
    type: 'scatter'
  }
}
\`\`\`

#### 4. 饼图
\`\`\`js
{
  dataset: {
    source: [
      ['product', 'value'],
      ['Matcha Latte', 43.3],
      ['Milk Tea', 83.1],
      ['Cheese Cocoa', 86.4]
    ]
  },
  series: {
    type: 'pie',
    radius: '50%'
  }
}
\`\`\`

#### 5. 多dataset使用
\`\`\`js
{
  dataset: [
    {
      source: [
        ['product', '2015', '2016'],
        ['A', 43.3, 85.8],
        ['B', 83.1, 73.4]
      ]
    },
    {
      source: [
        ['product', '2017', '2018'],
        ['A', 93.7, 105.2],
        ['B', 55.1, 67.8]
      ]
    }
  ],
  series: [
    {datasetIndex: 0, type: 'bar'},
    {datasetIndex: 1, type: 'line'}
  ]
}
\`\`\`

#### 6. 按行布局（seriesLayoutBy: 'row'）
\`\`\`js
{
  dataset: {
    source: [
      ['product', '2012', '2013', '2014', '2015'],
      ['Matcha Latte', 41.1, 30.4, 65.1, 53.3],
      ['Milk Tea', 86.5, 92.1, 85.7, 83.1]
    ]
  },
  series: [
    {type: 'bar', seriesLayoutBy: 'row'},
    {type: 'bar', seriesLayoutBy: 'row'}
  ]
}
\`\`\`

### 高级功能

#### 维度名引用
在label.formatter中引用维度：
\`\`\`js
series: {
  label: {
    formatter: 'aaa{@product}bbb{@score}ccc{@[4]}ddd'
    // {@product} 引用名为product的维度
    // {@[4]} 引用序号为4的维度
  }
}
\`\`\`

#### 视觉映射（visualMap）
\`\`\`js
visualMap: {
  show: false,
  dimension: 2, // 使用第3列数据
  min: 0,
  max: 100,
  inRange: {
    color: ['#313695', '#4575b4', '#74add1']
  }
}
\`\`\`

### 常见问题解答

#### Q: 如何把第三列设置为X轴，第五列设置为Y轴？
A: 使用encode配置
\`\`\`js
series: {
  encode: { x: 2, y: 4 } // 序号从0开始
}
\`\`\`

#### Q: 如何让第2列和第3列显示在tooltip中？
A: 
\`\`\`js
series: {
  encode: {
    tooltip: [1, 2] // 序号从0开始
  }
}
\`\`\`

#### Q: 如何给没有维度名的数据添加维度名？
A:
\`\`\`js
dataset: {
  dimensions: ['score', 'amount', 'product'],
  source: [
    [89.3, 3371, 'Matcha'],
    [92.1, 8123, 'Milk Tea']
  ]
}
\`\`\`

### 注意事项
1. 如果series中已声明data，则会使用series.data而非dataset
2. 支持dataset的图表：line, bar, pie, scatter, effectScatter, parallel, candlestick, map, funnel
3. 特殊图表如treemap, graph, lines等仍需使用series.data
4. 维度名拼写要准确，encode中的维度名必须与数据中完全匹配
5. 默认映射规则：有类目轴时第一列映射到类目轴，后续列对应系列
6. 百万级以上数据量需要使用appendData增量加载，不支持dataset

### 与传统方式的对比
传统方式（series.data）：
\`\`\`js
xAxis: {
  type: 'category',
  data: ['Matcha Latte', 'Milk Tea']
},
series: [{
  type: 'bar',
  data: [43.3, 83.1]
}]
\`\`\`

dataset方式：
\`\`\`js
dataset: {
  source: [
    ['product', 'value'],
    ['Matcha Latte', 43.3],
    ['Milk Tea', 83.1]
  ]
},
xAxis: {type: 'category'},
series: [{type: 'bar'}]
\`\`\`

## 数据转换（Transform）使用指南

### 数据转换基础概念
- 公式：outData = f(inputData)
- 内置转换器：filter、sort
- 可以链式声明、输出多个结果

### Transform基本语法
\`\`\`js
{
  dataset: [
    {
      // 原始数据集（index: 0）
      source: [
        ['Product', 'Sales', 'Price', 'Year'],
        ['Cake', 123, 32, 2011],
        ['Milk Tea', 231, 14, 2012]
      ]
    },
    {
      // 转换后的数据集（index: 1）
      transform: {
        type: 'filter', // 转换类型
        config: { dimension: 'Year', eq: 2011 } // 转换配置
      },
      // 可选：指定数据来源
      fromDatasetIndex: 0 // 或 fromDatasetId: 'sourceId'
    }
  ],
  series: [{
    type: 'pie',
    datasetIndex: 1 // 使用转换后的数据
  }]
}
\`\`\`

### 链式转换
\`\`\`js
{
  dataset: [
    { source: [...] },
    {
      transform: [
        { type: 'filter', config: { dimension: 'Product', value: 'Tofu' } },
        { type: 'sort', config: { dimension: 'Year', order: 'desc' } }
      ]
    }
  ]
}
\`\`\`

### 多输出结果
某些转换器（如boxplot）会输出多个结果：
\`\`\`js
{
  dataset: [
    { source: [...] },
    {
      // boxplot转换生成两个结果：[0]boxplot数据，[1]离群点数据
      transform: { type: 'boxplot' }
    },
    {
      // 获取离群点数据（result[1]）
      fromDatasetIndex: 1,
      fromTransformResult: 1
    }
  ],
  series: [
    { type: 'boxplot', datasetIndex: 1 }, // 使用boxplot数据
    { type: 'scatter', datasetIndex: 2 }  // 使用离群点数据
  ]
}
\`\`\`

## Filter转换器详解

### 基本筛选
\`\`\`js
transform: {
  type: 'filter',
  config: {
    dimension: 'Year', // 维度名或索引
    eq: 2011 // 筛选条件
  }
}
\`\`\`

### 关系操作符
支持的操作符：
- gt：大于
- gte：大于等于  
- lt：小于
- lte：小于等于
- eq：等于
- ne：不等于
- reg：正则表达式

\`\`\`js
// 多条件筛选
config: {
  dimension: 'Price',
  gte: 20,
  lt: 30
}

// 正则表达式筛选
config: {
  dimension: 'Name',
  reg: /Müller/
}
\`\`\`

### 逻辑操作符
支持 and、or、not 逻辑组合：
\`\`\`js
config: {
  and: [
    { dimension: 'Year', eq: 2011 },
    { dimension: 'Price', gte: 20, lt: 30 }
  ]
}

config: {
  or: [
    { dimension: 'Product', eq: 'Cake' },
    { dimension: 'Sales', gt: 200 }
  ]
}

config: {
  not: { dimension: 'Product', eq: 'Tofu' }
}
\`\`\`

### 嵌套逻辑
\`\`\`js
config: {
  or: [
    {
      and: [
        { dimension: 'Price', gte: 10, lt: 20 },
        { dimension: 'Sales', lt: 100 },
        { not: { dimension: 'Product', eq: 'Tofu' } }
      ]
    },
    {
      and: [
        { dimension: 'Price', gte: 20, lt: 30 },
        { dimension: 'Sales', gt: 150 }
      ]
    }
  ]
}
\`\`\`

### 解析器（Parser）
用于数据类型转换：

#### 时间解析器
\`\`\`js
config: {
  dimension: 'Date',
  gte: '2012-05',
  lt: '2012-06',
  parser: 'time' // 解析时间字符串
}
\`\`\`

#### 数值解析器
\`\`\`js
config: {
  dimension: 'Percentage',
  gt: 50,
  parser: 'number' // 解析'33%'、'12px'等带后缀的数值
}
\`\`\`

#### 字符串修剪
\`\`\`js
config: {
  dimension: 'Name',
  eq: 'John',
  parser: 'trim' // 去除字符串两端空格
}
\`\`\`

### Filter完整示例
\`\`\`js
{
  dataset: [
    {
      source: [
        ['Product', 'Sales', 'Price', 'Date'],
        ['Milk Tea', 311, 21, '2012-05-12'],
        ['Cake', 135, 28, '2012-05-22'],
        ['Latte', 262, 36, '2012-06-02']
      ]
    },
    {
      transform: {
        type: 'filter',
        config: {
          and: [
            { dimension: 'Date', gte: '2012-05', lt: '2012-06', parser: 'time' },
            { dimension: 'Price', gte: 20, lte: 30 }
          ]
        }
      }
    }
  ],
  series: { type: 'pie', datasetIndex: 1 }
}
\`\`\`

## Sort转换器详解

### 基本排序
\`\`\`js
transform: {
  type: 'sort',
  config: {
    dimension: 'score', // 排序维度
    order: 'desc' // 'asc' 升序 | 'desc' 降序
  }
}
\`\`\`

### 多维度排序
按优先级排序多个维度：
\`\`\`js
transform: {
  type: 'sort',
  config: [
    { dimension: 'profession', order: 'desc' }, // 优先级1
    { dimension: 'score', order: 'desc' }       // 优先级2
  ]
}
\`\`\`

### 处理无法比较的值
\`\`\`js
config: {
  dimension: 'score',
  order: 'asc',
  incomparable: 'min' // 'min' | 'max' - 空值排在最前或最后
}
\`\`\`

### 带解析器的排序
\`\`\`js
// 时间排序
config: {
  dimension: 'date',
  order: 'desc',
  parser: 'time'
}

// 数值排序（处理百分比等）
config: {
  dimension: 'rate',
  order: 'asc',
  parser: 'number'
}
\`\`\`

### Sort完整示例
\`\`\`js
{
  dataset: [
    {
      dimensions: ['name', 'age', 'profession', 'score', 'date'],
      source: [
        ['Hannah Krause', 41, 'Engineer', 314, '2011-02-12'],
        ['Zhao Qian', 20, 'Teacher', 351, '2011-03-01'],
        ['Li Lei', 37, 'Teacher', null, '2011-02-18']
      ]
    },
    {
      transform: {
        type: 'sort',
        config: [
          { dimension: 'profession', order: 'desc' },
          { dimension: 'score', order: 'desc', incomparable: 'min' }
        ]
      }
    }
  ],
  series: { type: 'bar', datasetIndex: 1 }
}
\`\`\`

## 外部转换器

### Aggregate转换器（数据聚合）

用于对数据进行分组聚合操作，支持多种聚合方法。

#### 基本用法
\`\`\`js
{
  dataset: [
    {
      source: [
        ['aa', 'bb', 'cc', 'tag'],
        [12, 0.33, 5200, 'AA'],
        [21, 0.65, 7100, 'AA'],
        [51, 0.15, 1100, 'BB'],
        [71, 0.75, 9100, 'BB']
      ]
    },
    {
      transform: {
        type: 'ecSimpleTransform:aggregate',
        config: {
          resultDimensions: [
            { from: 'aa', method: 'sum' },      // 求和
            { from: 'bb', method: 'count' },    // 计数
            { from: 'cc' },                     // 默认取第一个值
            { from: 'dd', method: 'Q1' },       // 第一四分位数
            { from: 'tag' }                     // 分组字段
          ],
          groupBy: 'tag'  // 按tag字段分组
        }
      }
    }
  ]
}
\`\`\`

#### 支持的聚合方法
- 'sum'：求和
- 'count'：计数
- 'first'：取第一个值（默认）
- 'average'：平均值
- 'Q1'：第一四分位数
- 'Q2' 或 'median'：中位数
- 'Q3'：第三四分位数
- 'min'：最小值
- 'max'：最大值

#### 完整示例
\`\`\`js
{
  dataset: [
    {
      source: [
        ['产品', '销量', '价格', '类别'],
        ['产品A', 100, 25, '电子'],
        ['产品B', 150, 30, '电子'],
        ['产品C', 80, 15, '服装'],
        ['产品D', 120, 20, '服装']
      ]
    },
    {
      transform: {
        type: 'ecSimpleTransform:aggregate',
        config: {
          resultDimensions: [
            { from: '销量', method: 'sum' },
            { from: '价格', method: 'average' },
            { from: '类别' }
          ],
          groupBy: '类别'
        }
      }
    }
  ],
  series: {
    type: 'bar',
    datasetIndex: 1
  }
}
\`\`\`

### Transform最佳实践

1. **合理使用链式转换**：避免过长的转换链，影响性能
2. **选择合适的解析器**：根据数据类型选择parser
3. **注意数据量**：大数据集考虑性能问题
5. **错误处理**：转换失败时提供合理的fallback

### Transform注意事项
1. 使用按需引入时，需要引入TransformComponent
2. 内置转换器无命名空间，外部转换器有命名空间
3. 转换器的config参数严格按照文档格式
4. 链式转换时注意数据流的顺序
5. 多输出结果时正确使用fromTransformResult
`;

export default datasetPrompt;

// ### 使用第三方转换器
// 以echarts-stat为例：

// #### 1. 注册转换器
// \`\`\`js
// // 引入第三方库
// import ecStat from 'echarts-stat';
// import { ecStatTransform } from 'echarts-stat';

// // 注册转换器
// echarts.registerTransform(ecStatTransform(ecStat).regression);
// echarts.registerTransform(ecStatTransform(ecStat).histogram);
// echarts.registerTransform(ecStatTransform(ecStat).clustering);
// \`\`\`

// #### 2. 使用外部转换器
// \`\`\`js
// {
//   dataset: [
//     { source: rawData },
//     {
//       transform: {
//         type: 'ecStat:regression', // 带命名空间的转换器名
//         config: {
//           method: 'exponential' // 转换器特定配置
//         }
//       }
//     }
//   ],
//   series: [
//     { type: 'scatter', datasetIndex: 0 },
//     { type: 'line', datasetIndex: 1, symbol: 'none' }
//   ]
// }
// \`\`\`

// ### 常用外部转换器

// #### 回归分析
// \`\`\`js
// transform: {
//   type: 'ecStat:regression',
//   config: {
//     method: 'linear' // 'linear', 'exponential', 'logarithmic', 'polynomial'
//   }
// }
// \`\`\`

// #### 直方图
// \`\`\`js
// transform: {
//   type: 'ecStat:histogram',
//   config: {
//     dimensions: [0], // 使用的维度
//     binSize: 10      // 分组大小
//   }
// }
// \`\`\`

// #### 聚类分析
// \`\`\`js
// transform: {
//   type: 'ecStat:clustering',
//   config: {
//     clusterCount: 3,   // 聚类数量
//     stepByStep: false  // 是否分步执行
//   }
// }
// \`\`\`
