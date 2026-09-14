import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { createFriend, deleteFriend, fetchFriends, updateFriend, type Friend } from '../api/friends'
import ConfirmDialog from '../components/ConfirmDialog'
import { DateSelect, TimeSelect } from '../components/DateTimeSelects'
import { MBTI_OPTIONS } from '../data/mbti'
import './FriendsPage.css'

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  // 表单开关与编辑目标：editing 为 null 表示新增，否则编辑该好友
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Friend | null>(null)
  const [name, setName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [birthTime, setBirthTime] = useState('')
  const [mbti, setMbti] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Friend | null>(null)
  const [deleting, setDeleting] = useState(false)

  const reload = () =>
    fetchFriends()
      .then(setFriends)
      .finally(() => setLoading(false))

  useEffect(() => {
    reload()
  }, [])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setBirthDate('')
    setBirthTime('')
    setMbti('')
    setNote('')
    setMessage('')
    setFormOpen(true)
  }

  const openEdit = (f: Friend) => {
    setEditing(f)
    setName(f.name)
    setBirthDate(f.birth_date)
    setBirthTime(f.birth_time || '')
    setMbti(f.mbti || '')
    setNote(f.note || '')
    setMessage('')
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')
    if (!name.trim()) {
      setMessage('请填写好友姓名')
      return
    }
    if (!birthDate) {
      setMessage('请选择好友公历生日')
      return
    }
    setSaving(true)
    try {
      const body = {
        name: name.trim(),
        birth_date: birthDate,
        birth_time: birthTime || null,
        mbti: mbti || null,
        note: note.trim() || null,
      }
      if (editing) await updateFriend(editing.id, body)
      else await createFriend(body)
      closeForm()
      await reload()
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const onDeleteConfirm = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteFriend(pendingDelete.id)
      setPendingDelete(null)
      await reload()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : '删除失败')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="friends-page">
      <p className="friends-hint">
        录入好友的生日等信息后，可在「AI测算」里直接问大师：TA 的运势如何、你俩合不合得来。
      </p>

      {!formOpen && (
        <button type="button" className="add-btn" onClick={openCreate}>
          ＋ 添加好友
        </button>
      )}

      {formOpen && (
        <form className="card friend-form" onSubmit={onSubmit}>
          <h3>{editing ? '编辑好友' : '添加好友'}</h3>
          <label>
            姓名
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={64} />
          </label>
          <label>
            公历生日
            <DateSelect value={birthDate} onChange={setBirthDate} />
          </label>
          <label>
            出生时间（可选）
            <TimeSelect value={birthTime} onChange={setBirthTime} />
          </label>
          <label>
            MBTI（可选）
            <select value={mbti} onChange={(e) => setMbti(e.target.value)}>
              <option value="">未选择</option>
              {MBTI_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
              {/* 兼容历史手填的非标准值，避免显示丢失 */}
              {mbti && !MBTI_OPTIONS.includes(mbti) && <option value={mbti}>{mbti}</option>}
            </select>
          </label>
          <label>
            备注（可选，如：大学室友）
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={128}
              placeholder="与你的关系、想记的事"
            />
          </label>
          <div className="form-actions">
            <button type="button" className="cancel-btn" onClick={closeForm}>
              取消
            </button>
            <button type="submit" className="submit-btn" disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
          {message && <p className="msg">{message}</p>}
        </form>
      )}

      {loading ? (
        <p className="loading">加载中...</p>
      ) : friends.length === 0 && !formOpen ? (
        <div className="card empty-card">
          <p>还没有好友档案。</p>
          <p className="empty-tip">点上方「添加好友」，录入姓名和生日即可开始。</p>
        </div>
      ) : (
        friends.map((f) => (
          <div className="card friend-card" key={f.id}>
            <div className="friend-head">
              <div className="friend-title">
                <strong className="friend-name">{f.name}</strong>
                {f.note && <span className="friend-note">{f.note}</span>}
              </div>
              <div className="friend-actions">
                <button type="button" className="ghost-btn" onClick={() => openEdit(f)}>
                  编辑
                </button>
                <button type="button" className="ghost-btn danger" onClick={() => setPendingDelete(f)}>
                  删除
                </button>
              </div>
            </div>
            <p className="friend-meta">
              {f.birth_date}
              {f.birth_time ? ` ${f.birth_time}` : ''}
              {f.mbti ? ` · ${f.mbti}` : ''}
            </p>
            <div className="friend-fortune">
              <span className="chip">
                <em>日主</em>
                {f.day_master || '-'}
              </span>
              <span className="chip">
                <em>星座</em>
                {f.zodiac_sign || '-'}
              </span>
              <span className="chip">
                <em>生肖</em>
                {f.chinese_zodiac || '-'}
              </span>
              <span className="chip wide">
                <em>农历</em>
                {f.lunar || '-'}
              </span>
            </div>
          </div>
        ))
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除好友"
        content={pendingDelete ? `确定删除「${pendingDelete.name}」的档案吗？` : undefined}
        tip="删除后不可恢复，AI 大师也将不再知道 TA 的信息"
        confirmText={deleting ? '删除中…' : '删除'}
        onConfirm={onDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
