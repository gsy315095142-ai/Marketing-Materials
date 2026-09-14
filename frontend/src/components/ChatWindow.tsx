import { useEffect, useRef, useState } from 'react'
import type { ChatMessage } from '../api/ai'
import { cleanMarkdown } from '../utils/cleanMarkdown'
import { fmtActionDate, fmtMsgTime } from '../utils/datetime'
import { renderRichText } from '../utils/richText'
import './ChatWindow.css'

interface ChatWindowProps {
  messages: ChatMessage[]
  sending: boolean
  /** 导出多选模式：显示勾选圈、点击气泡切换选中，隐藏复制按钮 */
  selectMode?: boolean
  selectedIds?: Set<number>
  onToggleSelect?: (id: number) => void
}

export default function ChatWindow({ messages, sending, selectMode, selectedIds, onToggleSelect }: ChatWindowProps) {
  const listRef = useRef<HTMLDivElement>(null)
  // 思考框默认收起，记录被展开的消息 id
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})
  // 复制成功反馈（1.5 秒后恢复）
  const [copiedId, setCopiedId] = useState<number | null>(null)
  // 首次加载历史前消息数为 0：用瞬时滚动到底，避免长对话的平滑滚动动画被触摸/布局变化打断后停在中间
  const prevCount = useRef(0)

  // 直接设置滚动容器自身 scrollTop：精确到底（不受容器 padding 影响），也不会误滚外层容器
  const scrollToBottom = (smooth: boolean) => {
    const el = listRef.current
    if (!el) return
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    } else {
      el.scrollTop = el.scrollHeight
    }
  }

  useEffect(() => {
    const instant = prevCount.current === 0
    prevCount.current = messages.length
    scrollToBottom(!instant)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, sending])

  // 进入/退出导出多选模式时工具条出现/消失、复制按钮隐藏/恢复，滚动容器高度变化，瞬时回到底部
  useEffect(() => {
    scrollToBottom(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectMode])

  const toggleThinking = (id: number) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // 只复制对话正文，不含思考过程；去掉 Markdown 标记（** 与 #），复制出来是干净文字
  const copyContent = async (m: ChatMessage) => {
    const clean = cleanMarkdown(m.content)
    try {
      await navigator.clipboard.writeText(clean)
    } catch {
      // 剪贴板 API 不可用（如 http 环境）时的兜底：临时框放到屏幕外并打标记，
      // 避免触发焦点监听导致底部 Tab 栏闪隐、页面跳动
      const ta = document.createElement('textarea')
      ta.value = clean
      ta.setAttribute('readonly', '')
      ta.dataset.copyHelper = '1'
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopiedId(m.id)
    setTimeout(() => setCopiedId((cur) => (cur === m.id ? null : cur)), 1500)
  }

  return (
    <div className="chat-window" ref={listRef}>
      {messages.length === 0 && <p className="empty-tip">向测算大师提问，输入 @ 可关联某日记录</p>}
      {messages.map((m) => {
        const selectable = selectMode && !m.notice
        const selected = selectable && selectedIds?.has(m.id)
        return (
          <div
            key={m.id}
            className={`bubble ${m.role}${m.notice ? ' notice' : ''}${selectable ? ' selectable' : ''}${selected ? ' selected' : ''}`}
            onClick={selectable ? () => onToggleSelect?.(m.id) : undefined}
          >
            {selectable && (
              <span className={`select-check${selected ? ' on' : ''}`} aria-hidden>
                {selected ? '✓' : ''}
              </span>
            )}
            {m.role === 'assistant' && !m.notice && (
              m.reasoning ? (
                <div className={`thinking-box${expanded[m.id] ? ' open' : ''}`}>
                  <button
                    type="button"
                    className="thinking-bar"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleThinking(m.id)
                    }}
                    aria-expanded={!!expanded[m.id]}
                  >
                    <span className="thinking-status">💭 AI大师已然心里有数</span>
                    <span className="thinking-chevron">{expanded[m.id] ? '▾ 收起' : '▸ 展开'}</span>
                  </button>
                  {expanded[m.id] && <p className="thinking-content">{m.reasoning}</p>}
                </div>
              ) : (
                <div className="thinking-box empty">
                  <div className="thinking-bar static">
                    <span className="thinking-status">💭 当前AI未返回思考内容</span>
                  </div>
                </div>
              )
            )}
            <div className="bubble-text">{renderRichText(m.content)}</div>
            {m.record_actions?.map((a, i) => (
              <span key={i} className="tag action-tag">
                ✏️ 已{a.action === 'created' ? '新增' : '更新'} {fmtActionDate(a.date)} 的记录
              </span>
            ))}
            {m.used_fallback && <span className="tag fallback-tag">🔄 已由备用模型接手</span>}
            {m.linked_date && <span className="tag">📅 {m.linked_date}</span>}
            <span className="bubble-time">{fmtMsgTime(m.created_at)}</span>
            {!selectMode && !m.notice && (
              <button
                type="button"
                className={`copy-btn${copiedId === m.id ? ' done' : ''}`}
                title="复制对话内容"
                onClick={(e) => {
                  e.stopPropagation()
                  copyContent(m)
                }}
              >
                {copiedId === m.id ? '✓ 已复制' : '📋 复制'}
              </button>
            )}
          </div>
        )
      })}
      {sending && (
        <div className="bubble assistant">
          <div className="thinking-box pending">
            <div className="thinking-bar static">
              <span className="thinking-status thinking-pulse">💭 AI大师正在掐指一算…</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
