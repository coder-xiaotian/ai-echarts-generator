import { z } from "zod";
import { deepseek } from "@ai-sdk/deepseek";
import {
  streamText,
  tool,
  generateObject,
  generateId,
  convertToModelMessages, stepCountIs,
} from "ai";
import prompts from "./prompts";
import { datasetSchema, echartsOptionSchema, titleSchema } from "./schemas";

const chartTypesSchema = z
  .union([
    z
      .literal("line")
      .describe(
        "折线图是用折线将各个数据点标志连接起来的图表，用于展现数据的变化趋势"
      ),
    z
      .literal("bar")
      .describe(
        "柱状图（或称条形图）是一种通过柱形的高度（横向的情况下则是宽度）来表现数据大小的一种常用图表类型。"
      ),
    z
      .literal("pie")
      .describe(
        "饼图主要用于表现不同类目的数据在总和中的占比。每个的弧度表示数据数量的比例。"
      ),
    z
      .literal("scatter")
      .describe(
        "散点（气泡）图。直角坐标系上的散点图可以用来展现数据的 x，y 之间的关系，如果数据项有多个维度，其它维度的值可以通过不同大小的 symbol 展现成气泡图，也可以用颜色来表现。这些可以配合 visualMap 组件完成。可以应用在直角坐标系，极坐标系，地理坐标系上。"
      ),
    z
      .literal("effectScatter")
      .describe(
        "带有涟漪特效动画的散点（气泡）图。利用动画特效可以将某些想要突出的数据进行视觉突出。"
      ),
    z
      .literal("radar")
      .describe("雷达图主要用于表现多变量的数据，例如球员的各个属性分析。"),
    z
      .literal("tree")
      .describe(
        "树图主要用来可视化树形数据结构，是一种特殊的层次类型，具有唯一的根节点，左子树，和右子树。"
      ),
    z
      .literal("treemap")
      .describe(
        "Treemap 是一种常见的表达『层级数据』『树状数据』的可视化形式。它主要用面积的方式，便于突出展现出『树』的各层级中重要的节点。"
      ),
    z
      .literal("sunburst")
      .describe(
        "旭日图（Sunburst）由多层的环形图组成，在数据结构上，内圈是外圈的父节点。因此，它既能像饼图一样表现局部和整体的占比，又能像矩形树图一样表现层级关系。"
      ),
    z
      .literal("boxplot")
      .describe(
        "Boxplot 中文可以称为『箱形图』、『盒须图』、『盒式图』、『盒状图』、『箱线图』，是一种用作显示一组数据分散情况资料的统计图。它能显示出一组数据的最大值、最小值、中位数、下四分位数及上四分位数。"
      ),
    z.literal("candlestick").describe("K线图"),
    z
      .literal("heatmap")
      .describe(
        "热力图主要通过颜色去表现数值的大小，必须要配合 visualMap 组件使用。可以应用在直角坐标系以及地理坐标系上，这两个坐标系上的表现形式相差很大，直角坐标系上必须要使用两个类目轴。"
      ),
    z
      .literal("map")
      .describe(
        "地图主要用于地理区域数据的可视化，配合 visualMap 组件用于展示不同区域的人口分布密度等数据。"
      ),
    z
      .literal("parallel")
      .describe(
        "平行坐标系（Parallel Coordinates） 是一种常用的可视化高维数据的图表。"
      ),
    z
      .literal("lines")
      .describe(
        "用于带有起点和终点信息的线数据的绘制，主要用于地图上的航线，路线的可视化。"
      ),
    z.literal("graph").describe("用于展现节点以及节点之间的关系数据。"),
    z
      .literal("sankey")
      .describe(
        "是一种特殊的流图（可以看作是有向无环图）。 它主要用来表示原材料、能量等如何从最初形式经过中间过程的加工或转化达到最终状态。"
      ),
    z.literal("funnel").describe("漏斗图"),
    z.literal("gauge").describe("仪表盘"),
    z
      .literal("pictorialBar")
      .describe(
        "象形柱图是可以设置各种具象图形元素（如图片、SVG PathData 等）的柱状图。往往用在信息图中。用于有至少一个类目轴或时间轴的直角坐标系上。"
      ),
    z
      .literal("themeRiver")
      .describe(
        "是一种特殊的流图, 它主要用来表示事件或主题等在一段时间内的变化。"
      ),
  ])
  .describe("图表类型");

// Convert model response messages (CoreMessage[]) to UI message format for DB storage
function convertResponseToUIMessages(responseMessages) {
  const result = [];
  let currentAssistant = null;

  for (const msg of responseMessages) {
    if (msg.role === "assistant") {
      currentAssistant = {
        id: generateId(),
        role: "assistant",
        parts: [],
      };
      result.push(currentAssistant);

      const content =
        typeof msg.content === "string"
          ? [{ type: "text", text: msg.content }]
          : msg.content;

      for (const part of content) {
        if (part.type === "text" && part.text) {
          currentAssistant.parts.push({ type: "text", text: part.text });
        } else if (part.type === "tool-call") {
          currentAssistant.parts.push({
            type: "dynamic-tool",
            toolName: part.toolName,
            toolCallId: part.toolCallId,
            args: part.args,
            state: "call",
          });
        }
      }
    } else if (msg.role === "tool" && currentAssistant) {
      const content = Array.isArray(msg.content) ? msg.content : [];
      for (const part of content) {
        if (part.type === "tool-result") {
          const toolPart = currentAssistant.parts.find(
            (p) =>
              p.type === "dynamic-tool" &&
              p.toolCallId === part.toolCallId
          );
          if (toolPart) {
            toolPart.state = "output-available";
            toolPart.output = part.result;
          }
        }
      }
    }
  }

  return result;
}

export default class DataChatEngine {
  #model;
  data;

  constructor(data) {
    this.data = data;
    this.#model = deepseek("deepseek-chat");
  }
  async processQuery(messages, historyMessages, onFinishCb) {
    const modelMessages = await convertToModelMessages(
      historyMessages.concat(messages)
    );
    const result = streamText({
      model: this.#model,
      system: `你是专业的数据分析助手，请用中文回答。

## 工具调用规则（必须严格遵守）
当用户需要图表、可视化、绘图、数据展示时，你必须按以下步骤执行：
1. 先调用 getDataSummary 获取数据概览
2. 根据数据和用户需求，立即调用 generateChartOptions 生成图表配置
3. 两个工具必须在同一轮对话中依次调用，不允许只调用 getDataSummary 就结束

## 禁止事项
- 绝对不要在回复中直接输出 echarts 配置代码
- 不要在获取数据摘要后只做文字分析而不生成图表
- 如果用户意图涉及图表，必须调用 generateChartOptions`,
      messages: modelMessages,
      tools: this.get_tools(),
      stopWhen: stepCountIs(25),
      onFinish({ response }) {
        const uiMessages = convertResponseToUIMessages(response.messages);
        onFinishCb([...messages, ...uiMessages]);
      },
      onError(e) {
        console.error("streamText error: ", e);
      },
    });

    return result.toUIMessageStreamResponse();
  }

  async #get_data_summary() {
    const headers = this.data[0];
    const rows = this.data.slice(1);

    return {
      rowCount: rows.length,
      columnCount: headers.length,
      columnNames: headers,
      previewData: this.data.slice(0, 5),
    };
  }

  async #generateChartOptions({ chartType, extraRequirements }) {
    const prompt = `
作为专业的数据可视化专家，请根据数据和用户需求生成完整的ECharts配置。

要求：
1. 必须使用dataset配置数据
2. series 通过 encode 属性映射数据维度，不直接包含数据
3. 配置要美观专业，包含合适的颜色、标题、图例、tooltip等
4. 确保配置语法正确
6. 使用中文回答
7. 没有特殊要求不需要设置主题颜色，使用默认主题
8. 返回合法的json
9. 如果存在多系列，根据数据情况自动使用多轴还是单轴
`;

    const { object: chartConfig } = await generateObject({
      model: this.#model,
      system: prompt,
      messages: [
        {
          role: "user",
          content: `图表类型：${chartType}
          额外要求：${extraRequirements ? `，${extraRequirements}` : "无"}
          数据为：${JSON.stringify(this.data)}`,
        },
      ],
      schema: echartsOptionSchema,
      schemaDescription: "严格按照该schema返回echarts配置",
      onError(e) {
        console.error("generateObject error: ", e);
      },
    });
    return chartConfig;
  }
  async #analyzeChartType({ query }) {
    const { object } = await generateObject({
      model: this.#model,
      system: `作为专业的数据可视化专家，根据下面的图表类型选择决策图分析用户需要什么图表：
\`\`\`mermaid
mindmap
  root((图表选择策略))
    比较
      基于时间
        折线图
        柱状图
        子弹图
      基于分类
        突出显示
          树状图
        基于变量
          条形图
          柱状图
          南丁格尔玫瑰图
    联系
      两个变量
        散点图
      三个变量
        气泡图
    分布
      对象分布
        两个指标
          散点图
        三个指标
          气泡图
        更多指标
          雷达图
      数据分布
        直方图
        箱型图
    构成
      多个时间
        相对差异
          %堆叠柱状图
        相对和绝对差异
          堆叠柱状图
          面积折线图
      单一时间
        占比
          饼图
        父子级构成
          漏斗图
        累计过程
          瀑布图
\`\`\`
返回选择的图表类型和额外要求`,
      messages: [
        {
          role: "user",
          content: query,
        },
      ],
      schema: z.object({
        chartType: chartTypesSchema,
        extraRequirements: z.string().describe("其他的echarts配置要求"),
      }),
    });

    return object;
  }

  get_tools() {
    return {
      getDataSummary: tool({
        description: "获取数据的基本信息和统计摘要，包括行数、列数、列名等",
        inputSchema: z.object({}).describe("必须传入空对象"),
        execute: this.#get_data_summary.bind(this),
      }),
      // analyzeChartType: tool({
      //   description: "无法确定用户想要哪种图表时，使用此工具",
      //   inputSchema: z.object({
      //     query: z.string().describe("用户的问题"),
      //   }),
      //   execute: this.#analyzeChartType.bind(this),
      // }),
      generateChartOptions: tool({
        description:
          "生成ECharts图表配置并展示在页面上。当用户需要任何形式的图表、可视化、绘制图表、生成图表、制作图表、数据可视化等需求时，必须使用此工具。包括但不限于：柱状图、折线图、饼图、散点图、雷达图、热力图等所有类型的图表配置。",
        inputSchema: z.object({
          chartType: chartTypesSchema,
          extraRequirements: z.string().describe("图表的一些要求"),
        }),
        execute: this.#generateChartOptions.bind(this),
      }),
      // 客户端工具：无 execute，由前端渲染表单收集用户输入
      askUserInput: tool({
        description:
          "当需要向用户收集额外信息时调用此工具。会在客户端渲染一个表单让用户填写。适用场景：需要用户确认参数、选择选项、补充信息等。",
        inputSchema: z.object({
          title: z.string().describe("表单标题，简短描述需要用户提供什么信息"),
          fields: z.array(
            z.object({
              name: z.string().describe("字段标识名，英文"),
              label: z.string().describe("字段显示标签，中文"),
              type: z
                .enum(["text", "number", "select", "textarea"])
                .describe("字段类型"),
              placeholder: z.string().optional().describe("输入提示文本"),
              options: z
                .array(z.string())
                .optional()
                .describe("select类型的选项列表"),
              required: z.boolean().optional().describe("是否必填"),
              defaultValue: z.string().optional().describe("默认值"),
            })
          ).describe("表单字段列表"),
        }),
      }),
    };
  }
}
