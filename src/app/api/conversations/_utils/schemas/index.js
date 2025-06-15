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
const datasetSchema = z.union([
  z.array(datasetItemSchema),
  datasetItemSchema,
]);

export const echartsOptionSchema = z.object({
  title: titleSchema,
  legend: z
    .union([z.record(z.any()), z.literal({})])
    .describe("图例配置，没特殊要求传入空对象就行了，不要与title重合"),
  tooltip: z
    .union([z.record(z.any()), z.literal({})])
    .describe("提示框配置，没特殊要求传入空对象就行了"),
  dataset: datasetSchema,
  xAxis: z.object({
    type: z.literal("category"),
  }),
  yAxis: z.object({
    type: z.literal("value"),
  }),
  series: z.array(
    z.union([
      z.object({
        type: z.literal("line"),
        name: z.string().optional().describe("系列名称"),
        smooth: z.boolean().optional().describe("是否平滑"),
      }),
      z.object({
        type: z.literal("bar"),
        name: z.string().optional().describe("系列名称"),
        stack: z.string().optional().describe("数据堆叠，如果需要堆叠，指定堆叠的系列名称"),
      }),
      z.object({
        type: z.literal("pie"),
        name: z.string().optional().describe("系列名称"),
      }),
    ])
  ),
});
