import { z } from "zod";

const titleSchema = z
  .object({
    text: z.string().describe("标题"),
    subtext: z.string().optional().describe("副标题"),
    left: z
      .union([
        z.enum(["auto", "left", "center", "right"]),
        z.number().describe("像素值"),
        z.string().describe("百分比"),
      ])
      .optional()
      .describe("title 组件离容器左侧的距离"),
    top: z
      .union([
        z.enum(["auto", "top", "middle", "bottom"]),
        z.number().describe("像素值"),
        z.string().describe("百分比"),
      ])
      .optional()
      .describe("title 组件离容器上侧的距离"),
    right: z
      .union([
        z.literal("auto"),
        z.number().describe("像素值"),
        z.string().describe("百分比"),
      ])
      .optional()
      .describe("title 组件离容器右侧的距离"),
    bottom: z
      .union([
        z.literal("auto"),
        z.number().describe("像素值"),
        z.string().describe("百分比"),
      ])
      .optional()
      .describe("title 组件离容器下侧的距离"),
  })
  .describe("标题配置");

const datasetItemSchema = z.object({
  source: z
    .array(z.array(z.union([z.string(), z.number()])))
    .optional()
    .describe("数据源，二维数组，如果不需要数据源，可以不返回"),
  fromDatasetIndex: z
    .number()
    .optional()
    .describe("如果需要从其他数据集获取数据，可以指定数据集的索引"),
  transform: z
    .record(z.any())
    .optional()
    .describe(
      "数据转换，如果不需要数据转换，可以不返回，配合fromDatasetIndex使用"
    ),
});
const datasetSchema = z.union([z.array(datasetItemSchema), datasetItemSchema]);

const xAxisSchema = z.object({
  type: z.enum(["value", "log", "time", "category"]),
  name: z.string().optional().describe("x轴名称"),
  position: z.enum(["top", "bottom"]).optional().describe("x轴位置"),
});

const yAxisSchema = z.object({
  type: z.enum(["value", "log", "time", "category"]),
  name: z.string().optional().describe("y轴名称"),
  position: z.enum(["left", "right"]).optional().describe("y轴位置"),
});

export const echartsOptionSchema = z.object({
  title: titleSchema,
  legend: z
    .union([z.record(z.any()), z.literal({})])
    .describe("图例配置，没特殊要求传入空对象就行了，不要与title重合"),
  tooltip: z.object({}).describe("提示框配置，只需要返回空对象"),
  dataset: datasetSchema,
  xAxis: z.union([xAxisSchema, z.array(xAxisSchema)]).optional(),
  yAxis: z.union([yAxisSchema, z.array(yAxisSchema)]).optional(),
  series: z.array(
    z.union([
      z.object({
        type: z.literal("line"),
        name: z.string().optional().describe("系列名称"),
        smooth: z.boolean().optional().describe("是否平滑"),
        xAxisIndex: z.number().optional().describe("x轴索引"),
        yAxisIndex: z.number().optional().describe("y轴索引"),
      }),
      z.object({
        type: z.literal("bar"),
        name: z.string().optional().describe("系列名称"),
        stack: z
          .string()
          .optional()
          .describe("数据堆叠，如果需要堆叠，指定堆叠的系列名称"),
        xAxisIndex: z.number().optional().describe("x轴索引"),
        yAxisIndex: z.number().optional().describe("y轴索引"),
      }),
      z.object({
        type: z.literal("pie"),
        name: z.string().optional().describe("系列名称"),
        label: z.object({
          formatter: z
            .string()
            .describe("固定值为`{@维度列名}`，表示使用某个维度列的值作为标签"),
        }),
        encode: z.object({
          itemName: z.string().describe("指定项目名称来自于哪个维度列"),
          value: z.string().describe("指定值来自于哪个维度列"),
        }),
      }),
    ])
  ),
});
