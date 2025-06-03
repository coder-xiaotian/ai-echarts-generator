import { z } from "zod";
import { createAuthenticatedPOST } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

const chatAnalyzeSchema = z.object({
  message: z.string().min(1, "消息不能为空"),
  data: z.array(z.array(z.any())).min(1, "数据不能为空"),
  conversationHistory: z.array(z.any()).optional().default([]),
  sessionId: z.string().optional(), // 添加会话ID参数
});

// 增强的AI分析引擎，支持对话式交互
class DataChatEngine {
  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_AI_KEY;
    this.baseUrl = "https://api.deepseek.com";
    this.model = "deepseek-chat";
  }

  async analyzeMessage(message, data, conversationHistory = []) {
    // 分析用户意图
    const intent = await this.analyzeUserIntent(message, data);

    let response = "";
    let chart = null;

    switch (intent.type) {
      case "generate_chart":
        // 生成图表
        const chartResult = await this.generateChartWithAI(
          data,
          intent.description,
          conversationHistory
        );
        chart = chartResult;
        response = `我为你生成了一个${chartResult.insights.chartType}。${intent.reasoning}`;
        break;

      case "data_analysis":
        // 数据分析问答
        response = await this.performDataAnalysis(
          message,
          data,
          conversationHistory
        );
        break;

      case "data_summary":
        // 数据概览
        response = this.generateDataSummary(data);
        break;

      case "suggestion":
        // 建议
        response = await this.generateSuggestions(data, message);
        break;

      default:
        response = await this.handleGeneralQuery(
          message,
          data,
          conversationHistory
        );
    }

    return { response, chart };
  }

  // 集成的图表生成方法
  async generateChartWithAI(data, description, conversationHistory = []) {
    const analysisResult = this.getBasicDataAnalysis(data);

    // 构建对话历史上下文
    const historyContext =
      conversationHistory.length > 0
        ? `\n\n对话历史：\n${conversationHistory
            .map((msg) => `用户: ${msg.user}\nAI: ${msg.ai}`)
            .join("\n")}`
        : "";

    const prompt = `
作为专业的数据可视化专家，请根据数据和用户需求生成完整的ECharts配置。

数据信息：
- 行数：${analysisResult.rowCount}
- 列名：${data[0].join(", ")}
- 数值列：${analysisResult.numericColumns.join(", ")}
- 文本列：${analysisResult.textColumns.join(", ")}

数据样本（前5行）：
${data
  .slice(0, 6)
  .map((row) => row.join(" | "))
  .join("\n")}

用户需求：${description}${historyContext}

请返回JSON格式：
{
  "chartType": "图表类型(line/bar/pie/scatter/area)",
  "option": {完整的ECharts配置对象},
  "insights": {
    "chartType": "图表类型中文名",
    "reasoning": "选择此图表的原因",
    "keyFindings": ["关键发现1", "关键发现2"]
  }
}

要求：
1. 选择最适合的图表类型
2. 生成完整可用的ECharts配置
3. 使用真实数据，不要占位符
4. 配置要美观专业，包含合适的颜色、标题、图例等
5. 确保配置语法正确
`;

    const result = await this.callDeepSeek(prompt);

    // 注入真实数据到配置中
    if (result.option && result.option.series) {
      result.option = this.injectRealData(result.option, data);
    }

    return result;
  }

  // 注入真实数据到图表配置
  injectRealData(option, data) {
    const headers = data[0];
    const rows = data.slice(1);

    // 根据图表类型处理数据
    if (option.series && option.series.length > 0) {
      const chartType = option.series[0].type;

      switch (chartType) {
        case "pie":
          // 饼图：使用第一列作为名称，第二列作为数值
          if (headers.length >= 2) {
            const nameIndex = 0;
            const valueIndex = 1;
            option.series[0].data = rows.map((row) => ({
              name: row[nameIndex],
              value: Number(row[valueIndex]) || 0,
            }));
          }
          break;

        case "bar":
        case "line":
        case "area":
          // 柱状图/折线图：第一列作为X轴，其他数值列作为系列
          if (headers.length >= 2) {
            const xAxisData = rows.map((row) => row[0]);
            option.xAxis = option.xAxis || {};
            option.xAxis.data = xAxisData;

            // 为每个数值列创建系列
            const numericIndices = headers
              .slice(1)
              .map((header, index) => {
                const colIndex = index + 1;
                const isNumeric = rows.some(
                  (row) => !isNaN(Number(row[colIndex]))
                );
                return isNumeric ? colIndex : null;
              })
              .filter((index) => index !== null);

            option.series = numericIndices.map((colIndex, seriesIndex) => ({
              name: headers[colIndex],
              type: chartType,
              data: rows.map((row) => Number(row[colIndex]) || 0),
              ...(option.series[seriesIndex] || {}),
            }));
          }
          break;

        case "scatter":
          // 散点图：使用前两个数值列
          if (headers.length >= 2) {
            const numericIndices = [];
            headers.forEach((header, index) => {
              const isNumeric = rows.some((row) => !isNaN(Number(row[index])));
              if (isNumeric) numericIndices.push(index);
            });

            if (numericIndices.length >= 2) {
              option.series[0].data = rows.map((row) => [
                Number(row[numericIndices[0]]) || 0,
                Number(row[numericIndices[1]]) || 0,
              ]);
            }
          }
          break;
      }
    }

    return option;
  }

  async analyzeUserIntent(message, data) {
    const analysisResult = this.getBasicDataAnalysis(data);

    const prompt = `
分析用户意图并分类：

数据信息：
- 行数：${analysisResult.rowCount}
- 列名：${data[0].join(", ")}
- 数值列：${analysisResult.numericColumns.join(", ")}
- 文本列：${analysisResult.textColumns.join(", ")}

用户消息："${message}"

请分析用户意图，返回JSON格式：
{
  "type": "意图类型(generate_chart/data_analysis/data_summary/suggestion)",
  "description": "如果需要生成图表，这里是图表描述",
  "reasoning": "分析理由"
}

意图类型说明：
- generate_chart: 用户要求生成图表（包含"图表"、"可视化"、"画"、"显示"等词）
- data_analysis: 用户询问数据问题（"分析"、"趋势"、"关系"、"为什么"等）  
- data_summary: 用户要求数据概览（"总结"、"概况"、"整体"等）
- suggestion: 用户寻求建议（"建议"、"推荐"、"应该"等）
`;

    const result = await this.callDeepSeek(prompt);
    return result;
  }

  async performDataAnalysis(message, data, conversationHistory) {
    const analysisResult = this.getBasicDataAnalysis(data);

    const prompt = `
作为数据分析专家，回答用户关于数据的问题：

数据信息：
- 总行数：${analysisResult.rowCount}
- 列名：${data[0].join(", ")}
- 数值列：${analysisResult.numericColumns.join(", ")}
- 文本列：${analysisResult.textColumns.join(", ")}

数据样本（前5行）：
${data
  .slice(0, 6)
  .map((row) => row.join(" | "))
  .join("\n")}

用户问题：${message}

请提供专业的数据分析回答，包括：
1. 直接回答用户问题
2. 提供数据洞察
3. 如果合适，建议可视化方式

回答要简洁专业，用中文回复。
`;

    const response = await this.callDeepSeek(prompt, false);
    return response;
  }

  generateDataSummary(data) {
    const analysisResult = this.getBasicDataAnalysis(data);

    let summary = `📊 数据概览：

📈 **基本信息**
• 总行数：${analysisResult.rowCount} 行
• 总列数：${data[0].length} 列

📋 **列信息**
• 数值列（${analysisResult.numericColumns.length}个）：${
      analysisResult.numericColumns.join(", ") || "无"
    }
• 文本列（${analysisResult.textColumns.length}个）：${
      analysisResult.textColumns.join(", ") || "无"
    }
• 分类列（${analysisResult.categoricalColumns.length}个）：${
      analysisResult.categoricalColumns.join(", ") || "无"
    }
• 日期列（${analysisResult.dateColumns.length}个）：${
      analysisResult.dateColumns.join(", ") || "无"
    }`;

    // 添加数值列统计
    if (analysisResult.numericColumns.length > 0) {
      summary += "\n\n🔢 **数值统计**";
      analysisResult.numericColumns.forEach((col) => {
        const colIndex = data[0].indexOf(col);
        const values = data
          .slice(1)
          .map((row) => Number(row[colIndex]))
          .filter((v) => !isNaN(v));
        if (values.length > 0) {
          const min = Math.min(...values);
          const max = Math.max(...values);
          const avg = (
            values.reduce((a, b) => a + b, 0) / values.length
          ).toFixed(2);
          summary += `\n• ${col}：最小值 ${min}，最大值 ${max}，平均值 ${avg}`;
        }
      });
    }

    return summary;
  }

  async generateSuggestions(data, message) {
    const analysisResult = this.getBasicDataAnalysis(data);

    const suggestions = [];

    // 基于数据特征给出建议
    if (analysisResult.numericColumns.length >= 2) {
      suggestions.push("📊 可以创建散点图分析数值列之间的相关性");
    }

    if (
      analysisResult.categoricalColumns.length > 0 &&
      analysisResult.numericColumns.length > 0
    ) {
      suggestions.push("📈 可以按分类创建柱状图或折线图对比");
    }

    if (analysisResult.categoricalColumns.length > 0) {
      suggestions.push("🥧 可以创建饼图显示各类别的占比分布");
    }

    if (analysisResult.dateColumns.length > 0) {
      suggestions.push("📅 可以创建时间序列图展示趋势变化");
    }

    return `💡 **分析建议：**

${suggestions.join("\n")}

你可以尝试问我：
• "帮我分析数据趋势"
• "生成一个对比图表"
• "哪个指标最重要？"
• "创建一个饼图"`;
  }

  async handleGeneralQuery(message, data, conversationHistory) {
    return `我理解你的问题："${message}"。

作为数据分析助手，我可以帮你：
• 📊 生成各种图表（柱状图、折线图、饼图等）
• 📈 分析数据趋势和模式  
• 🔍 回答关于数据的具体问题
• 💡 提供数据洞察和建议

请告诉我你想了解数据的哪个方面，或者需要生成什么类型的图表？`;
  }

  async callDeepSeek(prompt, expectJson = true) {
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "system",
            content: expectJson
              ? "你是专业的数据分析师，请用中文回答，如果需要返回JSON则返回有效的JSON格式。"
              : "你是专业的数据分析师，请用中文回答用户问题。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 1500,
        ...(expectJson && {
          response_format: { type: "json_object" },
        }),
      }),
    });

    if (!response.ok) {
      throw new Error(`DeepSeek API错误: ${response.status}`);
    }

    const result = await response.json();
    const content = result.choices[0]?.message?.content;

    if (!content) {
      throw new Error("AI返回内容为空");
    }

    return expectJson ? JSON.parse(content) : content;
  }

  getBasicDataAnalysis(data) {
    const headers = data[0];
    const rows = data.slice(1);

    const analysis = {
      rowCount: rows.length,
      numericColumns: [],
      textColumns: [],
      dateColumns: [],
      categoricalColumns: [],
    };

    headers.forEach((col, colIndex) => {
      const values = rows
        .map((row) => row[colIndex])
        .filter((v) => v != null && v !== "");
      const numericValues = values
        .filter((v) => !isNaN(Number(v)))
        .map((v) => Number(v));
      const isNumeric = numericValues.length / values.length > 0.8;
      const isDate = values.some(
        (v) =>
          !isNaN(Date.parse(v)) && typeof v === "string" && v.match(/\d{4}/)
      );
      const uniqueValues = [...new Set(values)];
      const isCategorical =
        uniqueValues.length < values.length * 0.5 && uniqueValues.length < 20;

      if (isNumeric) {
        analysis.numericColumns.push(col);
      } else if (isDate) {
        analysis.dateColumns.push(col);
      } else if (isCategorical) {
        analysis.categoricalColumns.push(col);
      } else {
        analysis.textColumns.push(col);
      }
    });

    return analysis;
  }
}

export const POST = createAuthenticatedPOST(
  chatAnalyzeSchema,
  async function (request) {
    const { message, data, conversationHistory, sessionId } =
      request.validatedData;
    const userId = request.session.user.id;
    let currentSessionId = sessionId;

    const chatEngine = new DataChatEngine();
    const result = await chatEngine.analyzeMessage(
      message,
      data,
      conversationHistory
    );

    // 如果没有提供sessionId，创建新的会话
    let isNewSession = false;
    if (!currentSessionId) {
      const newSession = await prisma.chatSession.create({
        data: {
          userId,
          title:
            message.length > 50 ? message.substring(0, 50) + "..." : message,
          lastMessage: "开始新的数据分析对话...",
          hasCharts: false,
          dataInfo: {
            rows: data.length - 1,
            columns: data[0].length,
            columnNames: data[0],
          },
        },
      });
      currentSessionId = newSession.id;
      isNewSession = true;
    }

    // 保存用户消息
    await prisma.chatMessage.create({
      data: {
        sessionId: currentSessionId,
        type: "USER",
        content: message,
      },
    });

    // 保存AI回复
    await prisma.chatMessage.create({
      data: {
        sessionId: currentSessionId,
        type: "AI",
        content: result.response,
        chartConfig: result.chart || null,
        aiInsights: result.chart?.insights || null,
      },
    });

    // 更新会话的最后消息和图表状态
    await prisma.chatSession.update({
      where: { id: currentSessionId },
      data: {
        lastMessage:
          result.response.length > 100
            ? result.response.substring(0, 100) + "..."
            : result.response,
        hasCharts: result.chart ? true : undefined, // 只在有图表时更新
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        isNewSession,
        ...result,
        sessionId: currentSessionId, // 返回sessionId
      },
    });
  }
);
