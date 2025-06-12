import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const server = new McpServer({
  name: "Data MCP Server",
  version: "1.0.0",
});

server.tool("get_data_summary", "数据总结", z.string(),  {
  description: "数据总结",
  inputSchema: z.object({
    query: z.string(),
  }),
  outputSchema: z.object({
    data: z.string(),
  }),
  cb: async ({ query }) => {
    return { data: "Hello, world!" };
  },
});