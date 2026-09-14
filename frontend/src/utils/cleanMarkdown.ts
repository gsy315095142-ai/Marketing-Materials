/**
 * Markdown → 纯文本清洗：用于复制、导出长图等需要纯文本的场景。
 * 表格行 / 分隔行 / 加粗规则复用 utils/richText.tsx 中的唯一定义，
 * 与界面富文本渲染保持同一套解析行为。
 * 表格行转为「单元格 ｜ 单元格」的纯文本，分隔行（|---|）直接丢弃。
 */
import { isSeparatorRow, splitTableRow, stripBold } from './richText'

export function cleanMarkdown(text: string): string {
  return stripBold(
    text
      .split('\n')
      .filter((line) => !isSeparatorRow(line))
      .map((line) => {
        if (line.includes('|')) {
          const cells = splitTableRow(line)
          if (cells.length > 1) return cells.join(' ｜ ')
        }
        return line.replace(/^#{1,6}\s+/, '')
      })
      .join('\n'),
  )
}
