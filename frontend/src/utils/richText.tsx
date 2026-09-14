/**
 * 轻量 Markdown 解析规则与 React 渲染（无第三方依赖）。
 * 表格行 / 分隔行 / 加粗标记的规则在此唯一定义：
 * 本文件的 renderRichText 负责界面富文本渲染，
 * utils/cleanMarkdown.ts 复用同一组规则做纯文本清洗，两处行为永远一致。
 */
import type { ReactNode } from 'react'

/** **加粗** 标记：成对出现时渲染为 <strong>（split 不受 g 标志影响） */
const BOLD_RE = /(\*\*[\s\S]+?\*\*)/

/** 去掉所有加粗标记（含未闭合的残留 **），供纯文本场景使用 */
export function stripBold(text: string): string {
  return text.replace(/\*\*/g, '')
}

/** 表格行 → 单元格数组：'| a | b |' → ['a', 'b'] */
export function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())
}

/** 分隔行（|---|---|）判定：去掉 |、-、:、空格后应为空 */
export function isSeparatorRow(line: string): boolean {
  return line.includes('-') && line.trim().replace(/[\s|:;-]/g, '') === ''
}

/** 行内渲染：仅处理 **加粗**，未闭合标记原样输出 */
function renderInline(text: string): ReactNode {
  const parts = text.split(BOLD_RE)
  return parts.map((part, i) =>
    part.length > 4 && part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  )
}

/** 渲染单行（标题高亮 / 普通行） */
function renderLine(line: string, key: number): ReactNode {
  const heading = line.match(/^(#{1,6})\s+(.*)$/)
  return (
    <span key={key}>
      {heading ? <strong className="md-heading">{renderInline(heading[2])}</strong> : renderInline(line)}
    </span>
  )
}

/**
 * 轻量 Markdown 渲染：
 * 行首 # 标题 → 加粗高亮行；| 表格 | → 真表格（可横向滑动）；**加粗** → <strong>。
 */
export function renderRichText(text: string): ReactNode {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []
  let key = 0
  let i = 0

  while (i < lines.length) {
    // 表格块：当前行像表格行，且下一行是分隔行
    if (
      lines[i].includes('|') &&
      i + 1 < lines.length &&
      isSeparatorRow(lines[i + 1])
    ) {
      const header = splitTableRow(lines[i])
      const body: string[][] = []
      i += 2 // 跳过表头与分隔行
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        body.push(splitTableRow(lines[i]))
        i++
      }
      blocks.push(
        <div key={key++} className="md-table">
          <table>
            <thead>
              <tr>
                {header.map((c, j) => (
                  <th key={j}>{renderInline(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, r) => (
                <tr key={r}>
                  {row.map((c, j) => (
                    <td key={j}>{renderInline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    blocks.push(renderLine(lines[i], key++))
    i++
  }

  // 用 \n 连接（容器 white-space: pre-wrap），表格块前后同样换行
  return blocks.map((b, i) => (
    <span key={i}>
      {i > 0 && '\n'}
      {b}
    </span>
  ))
}
