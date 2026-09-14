import { useState } from 'react'
import { createRecord, deleteRecord, updateRecord, type RecordItem } from '../api/records'
import { ApiError } from '../api/client'
import ConfirmDialog from './ConfirmDialog'
import IconButton, { DeleteIcon, EditIcon } from './IconButton'
import './DaySheet.css'

interface DaySheetProps {
  selectedDate: string
  records: RecordItem[]
  onClose: () => void
  /** 任一新增/修改/删除成功后通知父组件刷新（月历与今日卡片） */
  onChanged: () => void
}

/** 日期记录底部弹层：编辑器与确认删除状态自包含，父组件只需传日期、记录与刷新回调。 */
export default function DaySheet({ selectedDate, records, onClose, onChanged }: DaySheetProps) {
  // 新增记录草稿（仅当日无记录时展示输入区）
  const [newText, setNewText] = useState('')
  // 条目内联编辑：正在编辑的记录 id 与其草稿
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editText, setEditText] = useState('')
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null)
  const [message, setMessage] = useState('')

  const startEdit = (item: RecordItem) => {
    setEditingId(item.id)
    setEditText(item.content)
    setConfirmingDeleteId(null)
    setMessage('')
  }

  const submitNew = async () => {
    if (!newText.trim()) return
    setMessage('')
    try {
      await createRecord(selectedDate, newText.trim())
      setNewText('')
      onChanged()
      setMessage('已保存')
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : '保存失败')
    }
  }

  const saveEdit = async (id: number, content: string) => {
    if (!content.trim()) return
    setMessage('')
    try {
      await updateRecord(id, content.trim())
      setEditingId(null)
      onChanged()
      setMessage('已保存')
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : '保存失败')
    }
  }

  // 删除失败时确认框保持打开，可重试或取消
  const removeRecord = async (id: number) => {
    await deleteRecord(id)
    setConfirmingDeleteId(null)
    if (editingId === id) setEditingId(null)
    onChanged()
  }

  const confirmingItem = records.find((r) => r.id === confirmingDeleteId)

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="card day-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h3>{selectedDate} 的记录</h3>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="关闭">
            ✕
          </button>
        </div>
        <div className="sheet-body">
          {records.length === 0 && <p className="empty-tip">暂无记录，写下今天的第一条吧</p>}
          <ul className="record-list">
            {records.map((item) =>
              editingId === item.id ? (
                <li key={item.id} className="editing">
                  <div className="inline-editor">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      autoFocus
                    />
                    <div className="inline-editor-actions">
                      <button type="button" className="cancel-btn" onClick={() => setEditingId(null)}>
                        取消
                      </button>
                      <button
                        type="button"
                        className="submit-btn"
                        onClick={() => saveEdit(item.id, editText)}
                      >
                        保存
                      </button>
                    </div>
                  </div>
                </li>
              ) : (
                <li key={item.id}>
                  <p>{item.content}</p>
                  <div className="item-actions">
                    <IconButton label="编辑" onClick={() => startEdit(item)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton label="删除" danger onClick={() => setConfirmingDeleteId(item.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </div>
                </li>
              )
            )}
          </ul>
          {message && <p className="msg sheet-msg">{message}</p>}
        </div>
        {records.length === 0 && (
          <div className="sheet-editor">
            <textarea
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="新增记录内容"
              rows={3}
            />
            <div className="editor-actions">
              <button type="button" className="submit-btn" onClick={submitNew}>
                新增记录
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmingItem !== undefined}
        title="删除这条记录？"
        content={confirmingItem?.content}
        tip="删除后不可恢复"
        confirmText="确认删除"
        onConfirm={() => confirmingItem && removeRecord(confirmingItem.id)}
        onCancel={() => setConfirmingDeleteId(null)}
      />
    </div>
  )
}
