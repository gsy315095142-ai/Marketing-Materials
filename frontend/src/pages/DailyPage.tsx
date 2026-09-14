import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  createRecord,
  deleteRecord,
  fetchTodayInfo,
  updateRecord,
  type TodayInfo,
} from '../api/records'
import { ApiError } from '../api/client'
import { useMonthRecords } from '../hooks/useMonthRecords'
import CalendarGrid from '../components/CalendarGrid'
import DaySheet from '../components/DaySheet'
import TodayCard from '../components/TodayCard'
import './DailyPage.css'

export default function DailyPage() {
  const navigate = useNavigate()
  const { year, month, days, recordsByDate, loading, loadMonth, shiftMonth } = useMonthRecords()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [todayInfo, setTodayInfo] = useState<TodayInfo | null>(null)

  const loadToday = () => {
    fetchTodayInfo()
      .then(setTodayInfo)
      .catch(() => {})
  }

  useEffect(() => {
    loadToday()
  }, [])

  // 月历与今日卡片一起刷新：日期弹层改动、今日卡片改动后共用
  const refreshAll = () => {
    loadMonth()
    loadToday()
  }

  const onShiftMonth = (delta: number) => {
    shiftMonth(delta)
    setSelectedDate(null)
  }

  const openDay = (date: string) => setSelectedDate(date)

  const selectedRecords = selectedDate ? recordsByDate[selectedDate] || [] : []

  // —— 今日卡片：自治 CRUD，返回 null 表示成功，否则为错误提示 ——
  const createToday = async (text: string): Promise<string | null> => {
    if (!todayInfo) return '加载中，请稍后再试'
    try {
      await createRecord(todayInfo.date, text)
      refreshAll()
      return null
    } catch (err) {
      return err instanceof ApiError ? err.message : '保存失败'
    }
  }

  const updateToday = async (id: number, text: string): Promise<string | null> => {
    try {
      await updateRecord(id, text)
      refreshAll()
      return null
    } catch (err) {
      return err instanceof ApiError ? err.message : '保存失败'
    }
  }

  const deleteToday = async (id: number) => {
    await deleteRecord(id)
    refreshAll()
  }

  // 跳转 AI 测算页，预填今日日期与提问，用户只需点发送
  const goFortune = () => {
    if (!todayInfo) return
    navigate('/ai', {
      state: {
        prefill: `今天是 ${todayInfo.date}（农历 ${todayInfo.lunar}），请帮我测算今日运势`,
        linkedDate: todayInfo.date,
      },
    })
  }

  return (
    <div className="daily-page">
      <CalendarGrid
        year={year}
        month={month}
        days={days}
        loading={loading}
        selectedDate={selectedDate}
        onShiftMonth={onShiftMonth}
        onOpenDay={openDay}
      />

      <TodayCard
        info={todayInfo}
        onCreate={createToday}
        onUpdate={updateToday}
        onDelete={deleteToday}
        onFortune={goFortune}
      />

      {/* key=日期：切换日期时弹层重挂载，编辑器/确认框状态自然归零 */}
      {selectedDate && (
        <DaySheet
          key={selectedDate}
          selectedDate={selectedDate}
          records={selectedRecords}
          onClose={() => setSelectedDate(null)}
          onChanged={refreshAll}
        />
      )}
    </div>
  )
}
