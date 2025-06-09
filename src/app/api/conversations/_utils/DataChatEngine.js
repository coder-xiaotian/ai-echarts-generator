import OpenAI from "openai";
import { z } from "zod";
import { deepseek } from "@ai-sdk/deepseek";
import { streamText, tool, appendResponseMessages } from "ai";

export default class DataChatEngine {
  #aiClient;
  #model;
  data;

  constructor(data) {
    this.data = data;
    this.#aiClient = new OpenAI({
      baseURL: "https://api.deepseek.com",
      apiKey: process.env.NEXT_PUBLIC_AI_KEY,
    });
    this.#model = deepseek("deepseek-chat");
  }

  async #requestAI(messages, tools, config = {}) {
    const response = await this.#aiClient.chat.completions.create({
      messages: messages.map((item) => {
        item.content = JSON.stringify(item.content);
        return item;
      }),
      model: "deepseek-chat",
      tools,
      frequency_penalty: 0,
      ...config,
    });

    return response;
  }
  processQuery(messages, historyMessages, onFinishCb) {
    const result = streamText({
      model: this.#model,
      system: "你是专业的数据分析师，请用中文回答用户问题。",
      messages: historyMessages.concat(messages),
      tools: this.get_tools(),
      onFinish({ response }) {
        onFinishCb(
          appendResponseMessages({
            messages: messages,
            responseMessages: response.messages,
          })
        );
      },
      onError(e) {
        console.error("err: ", e);
      },
    });

    return result.toDataStreamResponse();
  }

  #get_data_summary() {
    const headers = this.data[0];
    const rows = this.data.slice(1);

    return {
      rowCount: rows.length,
      columnCount: headers.length,
      columnNames: headers,
      previewData: this.data.slice(0, 5),
    };
  }

  async #generateChartOptions({ query = "" }) {
    const data = this.data;
    const prompt = `
作为专业的数据可视化专家，请根据数据和用户需求生成完整的ECharts配置。

数据信息：
- 行数：${data.length - 1}
- 列名：${data[0].join(", ")}

数据样本（前10行）：
${data
  .slice(0, 6)
  .map((row) => row.join(" | "))
  .join("\n")}

请返回JSON格式：
{完整的ECharts配置}

要求：
1. 选择最适合的图表类型
2. 必须使用dataset模式配置数据
3. dataset.source 使用占位符 "PLACEHOLDER_DATA"
4. series 通过 encode 属性映射数据维度，不直接包含数据
5. 配置要美观专业，包含合适的颜色、标题、图例、tooltip等
6. 确保配置语法正确

dataset模式示例：
{
  "dataset": {
    "source": "PLACEHOLDER_DATA"
  },
  "series": [
    {
      "type": "bar",
      "encode": {
        "x": "列名1",
        "y": "列名2"
      }
    }
  ]
}
`;

    const result = await this.#requestAI(
      [
        {
          role: "system",
          content: prompt,
        },
        {
          role: "user",
          content: query,
        },
      ],
      undefined,
      {
        response_format: { type: "json_object" },
      }
    );

    // 解析AI返回的JSON
    let chartConfig = JSON.parse(result.choices[0]?.message?.content);

    // 注入真实数据到配置中
    if (chartConfig?.dataset) {
      chartConfig.dataset.source = data;
    }

    return JSON.stringify({
      prompt:
        '返回JSON：格式是{"content": "解释说明放这里", "option": {option原样输出}}',
      option: chartConfig,
    });
  }

  get_tools() {
    return {
      get_data_summary: tool({
        description: "获取数据的基本信息和统计摘要，包括行数、列数、列名等",
        parameters: z.object({}),
        execute: this.#get_data_summary,
      }),
      generateChartOptions: tool({
        description:
          "生成ECharts图表配置。当用户需要任何形式的图表、可视化、绘制图表、生成图表、制作图表、数据可视化等需求时，必须使用此工具。包括但不限于：柱状图、折线图、饼图、散点图、雷达图、热力图等所有类型的图表配置。",
        parameters: z.object({
          query: z.string().describe("用户关于图表的具体需求和问题"),
        }),
        execute: this.#generateChartOptions,
      }),
    };
  }
}
