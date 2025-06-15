import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MarkdownRenderer = memo(({ content, role }) => {
  // 根据角色定义颜色主题
  const isUser = role === "user";

  const theme = {
    // 文本颜色
    text: isUser ? "text-white" : "text-gray-700",
    headingText: isUser ? "text-white" : "text-gray-900",
    strongText: isUser ? "text-white" : "text-gray-900",

    // 代码样式
    inlineCode: isUser
      ? "bg-white/20 text-white px-1 py-0.5 rounded text-sm font-mono"
      : "bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-gray-800",
    codeBlock: isUser
      ? "bg-white/10 p-3 rounded-md overflow-x-auto my-2"
      : "bg-gray-100 p-3 rounded-md overflow-x-auto my-2",
    codeText: isUser ? "text-white" : "text-gray-800",

    // 表格样式
    tableBorder: isUser ? "border-white/30" : "border-gray-300",
    tableHeader: isUser ? "bg-white/10" : "bg-gray-50",

    // 引用样式
    quoteBorder: isUser ? "border-white/40" : "border-blue-300",
    quoteBg: isUser ? "bg-white/10" : "bg-blue-50",
    quoteText: isUser ? "text-white/80" : "text-gray-600",

    // 链接样式
    link: isUser
      ? "text-white underline hover:text-white/80"
      : "text-blue-600 hover:text-blue-800 underline",

    // 分割线
    hr: isUser ? "border-white/30" : "border-gray-300",
  };

  return (
    <div className="text-sm">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 自定义代码块样式
          code: ({ node, inline, className, children, ...props }) => {
            if (inline) {
              return (
                <code className={theme.inlineCode} {...props}>
                  {children}
                </code>
              );
            }
            return (
              <pre className={theme.codeBlock}>
                <code
                  className={`text-sm font-mono ${theme.codeText}`}
                  {...props}
                >
                  {children}
                </code>
              </pre>
            );
          },
          // 自定义表格样式
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table
                className={`min-w-full border-collapse border ${theme.tableBorder}`}
              >
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th
              className={`border ${theme.tableBorder} px-3 py-2 ${theme.tableHeader} font-semibold text-left ${theme.headingText}`}
            >
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td
              className={`border ${theme.tableBorder} px-3 py-2 ${theme.text}`}
            >
              {children}
            </td>
          ),
          // 自定义链接样式
          a: ({ href, children }) => (
            <a
              href={href}
              className={theme.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
          // 自定义标题样式
          h1: ({ children }) => (
            <h1
              className={`text-xl font-bold mb-3 mt-4 first:mt-0 last:mb-0 ${theme.headingText}`}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2
              className={`text-lg font-bold mb-2 mt-3 first:mt-0 last:mb-0 ${theme.headingText}`}
            >
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3
              className={`text-base font-bold mb-2 mt-3 first:mt-0 last:mb-0 ${theme.headingText}`}
            >
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4
              className={`text-sm font-bold mb-2 mt-2 first:mt-0 last:mb-0 ${theme.headingText}`}
            >
              {children}
            </h4>
          ),
          // 自定义段落样式
          p: ({ children }) => (
            <p className={`mb-2 leading-relaxed ${theme.text} last:mb-0`}>
              {children}
            </p>
          ),
          // 自定义列表样式
          ul: ({ children }) => (
            <ul className={`mb-2 ml-4 list-disc ${theme.text} last:mb-0`}>
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className={`mb-2 ml-4 list-decimal ${theme.text} last:mb-0`}>
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="mb-1 last:mb-0">{children}</li>,
          // 自定义引用样式
          blockquote: ({ children }) => (
            <blockquote
              className={`border-l-4 ${theme.quoteBorder} pl-4 my-2 italic ${theme.quoteText} ${theme.quoteBg} py-2 rounded-r first:mt-0 last:mb-0`}
            >
              {children}
            </blockquote>
          ),
          // 自定义强调样式
          strong: ({ children }) => (
            <strong className={`font-bold ${theme.strongText}`}>
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className={`italic ${theme.text}`}>{children}</em>
          ),
          // 自定义分割线
          hr: () => <hr className={`my-4 ${theme.hr} first:mt-0 last:mb-0`} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

MarkdownRenderer.displayName = "MarkdownRenderer";

export default MarkdownRenderer;
