import { useState, useEffect, useCallback, useRef } from 'react'
import confetti from 'canvas-confetti'
import {
  Pencil, X, Plus, ChevronLeft, ChevronRight,
  Trash2, RotateCcw, History, Flame, Trophy, Star
} from 'lucide-react'

// ─── Константы ────────────────────────────────────────────────────────────────

/** Задачи по умолчанию */
const DEFAULT_TASKS = [
  { id: 'wake',       time: '05:00',        label: 'Встал по первому будильнику',          xp: 30, emoji: '⏰', category: 'morning' },
  { id: 'water_m',    time: '05:02',        label: 'Выпил стакан воды',                    xp: 10, emoji: '💧', category: 'morning' },
  { id: 'knuckles',   time: '05:10',        label: 'Стояние на кулаках',                   xp: 15, emoji: '✊', category: 'morning' },
  { id: 'squats',     time: '05:12',        label: 'Приседания',                           xp: 15, emoji: '🦵', category: 'morning' },
  { id: 'pushups',    time: '05:14',        label: 'Отжимания',                            xp: 15, emoji: '💪', category: 'morning' },
  { id: 'warmup',     time: '05:16',        label: 'Разминка',                             xp: 10, emoji: '🔥', category: 'morning' },
  { id: 'stretch',    time: '05:18',        label: 'Растяжка',                             xp: 10, emoji: '🧘', category: 'morning' },
  { id: 'cold_face',  time: '05:25',        label: 'Умылся холодной водой',                xp: 10, emoji: '🌊', category: 'morning' },
  { id: 'shower',     time: '05:30',        label: 'Контрастный душ',                      xp: 25, emoji: '🚿', category: 'morning' },
  { id: 'breakfast',  time: '06:00',        label: 'Завтрак',                              xp: 20, emoji: '🍳', category: 'morning' },
  { id: 'commute',    time: '07:00',        label: 'Выехал на работу',                     xp: 10, emoji: '🚗', category: 'day'     },
  { id: 'no_social',  time: '08:00–17:00',  label: 'Минимум соцсетей на работе',           xp: 40, emoji: '📵', category: 'day'     },
  { id: 'water_w',    time: 'Каждый час',   label: 'Пил воду регулярно',                   xp: 20, emoji: '🥤', category: 'day'     },
  { id: 'lunch',      time: '10:00',        label: 'Обед',                                 xp: 15, emoji: '🍱', category: 'day'     },
  { id: 'snack',      time: '14:00',        label: 'Перекус',                              xp: 10, emoji: '🍎', category: 'day'     },
  { id: 'home',       time: '17:00–18:00',  label: 'Пришёл домой',                         xp: 5,  emoji: '🏠', category: 'evening' },
  { id: 'dinner',     time: '18:00',        label: 'Поел',                                 xp: 15, emoji: '🍽️', category: 'evening' },
  { id: 'rest',       time: '18:30',        label: 'Полежал с закрытыми глазами без телефона', xp: 25, emoji: '😴', category: 'evening' },
  { id: 'wim_hof',    time: '19:00',        label: 'Дыхательная гимнастика Вима Хофа',     xp: 30, emoji: '🌬️', category: 'evening' },
  { id: 'workout',    time: '19:30',        label: 'Турники — тренировка на улице',         xp: 50, emoji: '🏋️', category: 'evening' },
  { id: 'shower_eve', time: '20:30',        label: 'Принял душ после тренировки',          xp: 15, emoji: '🚿', category: 'evening' },
  { id: 'laptop',     time: '21:00',        label: 'Поработал за ноутбуком',               xp: 30, emoji: '💻', category: 'evening' },
  { id: 'no_screens', time: '22:30',        label: 'Убрал экраны за час до сна',           xp: 30, emoji: '🌙', category: 'night'   },
  { id: 'hygiene',    time: '22:35',        label: 'Умылся, почистил зубы',                xp: 10, emoji: '🦷', category: 'night'   },
  { id: 'prep_sleep', time: '22:45',        label: 'Подготовился ко сну',                  xp: 10, emoji: '🛏️', category: 'night'   },
  { id: 'sleep',      time: 'до 23:30',     label: 'Уснул до 23:30',                      xp: 40, emoji: '💤', category: 'night'   },
]

/** Конфигурация категорий */
const CATEGORIES = {
  morning: { label: '🌅 Утро',         bgClass: 'from-amber-950/80 to-yellow-950/60',  borderClass: 'border-amber-500/20' },
  day:     { label: '☀️ День / Работа', bgClass: 'from-blue-950/80 to-cyan-950/60',    borderClass: 'border-blue-500/20'  },
  evening: { label: '🌆 Вечер',         bgClass: 'from-purple-950/80 to-indigo-950/60', borderClass: 'border-purple-500/20' },
  night:   { label: '🌙 Ночь / Сон',   bgClass: 'from-slate-950/80 to-blue-950/80',   borderClass: 'border-slate-500/20' },
}

/** Уровни дня */
const LEVELS = [
  { min: 0,   name: 'Новичок',      icon: '🥚' },
  { min: 100, name: 'Стартанул',    icon: '🐣' },
  { min: 200, name: 'В потоке',     icon: '⚡' },
  { min: 350, name: 'Машина',       icon: '🤖' },
  { min: 500, name: 'Легенда дня',  icon: '🏆' },
]

// ─── Утилиты ──────────────────────────────────────────────────────────────────

/** Ключ localStorage для конкретной даты */
const dayKey = (dateStr) => `dq_day_${dateStr}`

/** Ключ для глобальной статистики */
const GLOBAL_KEY = 'dq_global'

/** Ключ для кастомных задач */
const TASKS_KEY = 'dq_tasks'

/** Форматируем дату в строку YYYY-MM-DD */
const toDateStr = (date) => date.toISOString().split('T')[0]

/** Получаем уровень по XP */
const getLevel = (xp) => {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].min) return LEVELS[i]
  }
  return LEVELS[0]
}

/** Читаем данные дня из localStorage */
const loadDay = (dateStr) => {
  try {
    const raw = localStorage.getItem(dayKey(dateStr))
    return raw ? JSON.parse(raw) : { checked: {}, wakeTime: '', sleepTime: '', money: '', tasks: '', notes: '' }
  } catch { return { checked: {}, wakeTime: '', sleepTime: '', money: '', tasks: '', notes: '' } }
}

/** Сохраняем данные дня в localStorage */
const saveDay = (dateStr, data) => {
  localStorage.setItem(dayKey(dateStr), JSON.stringify(data))
}

/** Загружаем глобальную статистику */
const loadGlobal = () => {
  try {
    const raw = localStorage.getItem(GLOBAL_KEY)
    return raw ? JSON.parse(raw) : { totalXp: 0, bestDay: 0, streak: 0, lastDate: '' }
  } catch { return { totalXp: 0, bestDay: 0, streak: 0, lastDate: '' } }
}

/** Загружаем список задач */
const loadTasks = () => {
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    return raw ? JSON.parse(raw) : DEFAULT_TASKS
  } catch { return DEFAULT_TASKS }
}

/** Сохраняем задачи */
const saveTasks = (tasks) => localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))

// ─── Компонент: Чекбокс-задача ────────────────────────────────────────────────

function TaskItem({ task, done, onToggle, animating }) {
  return (
    <div
      onClick={onToggle}
      className={`
        relative flex items-center gap-3 rounded-xl px-3.5 py-3 cursor-pointer
        border transition-all duration-200 select-none
        ${done
          ? 'bg-green-950/40 border-green-500/30'
          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'}
        ${animating ? 'scale-[1.03]' : 'scale-100'}
      `}
      style={{ transition: 'transform 0.15s cubic-bezier(.34,1.56,.64,1), background 0.2s, border-color 0.2s' }}
    >
      {/* Чекбокс */}
      <div className={`
        flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-sm
        border-2 transition-all duration-200
        ${done
          ? 'bg-gradient-to-br from-green-500 to-green-700 border-transparent shadow-[0_0_10px_rgba(34,197,94,0.5)]'
          : 'bg-white/[0.06] border-white/20'}
      `}>
        {done && <span className="text-white font-bold text-xs">✓</span>}
      </div>

      {/* Эмодзи */}
      <span className="text-xl leading-none">{task.emoji}</span>

      {/* Текст */}
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium leading-snug transition-all duration-200
          ${done ? 'line-through text-green-400/70' : 'text-slate-200'}`}>
          {task.label}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5">{task.time}</div>
      </div>

      {/* XP бейдж */}
      <div className={`
        flex-shrink-0 text-xs font-bold px-2.5 py-1 rounded-full transition-all duration-200
        ${done ? 'bg-green-500/20 text-green-400' : 'bg-white/[0.06] text-slate-500'}
      `}>
        +{task.xp} XP
      </div>
    </div>
  )
}

// ─── Компонент: Модалка редактирования задач ──────────────────────────────────

function EditModal({ tasks, onClose, onSave }) {
  const [localTasks, setLocalTasks] = useState(tasks)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ category: 'morning', time: '', label: '', xp: 10, emoji: '⭐' })
  const [isAdding, setIsAdding] = useState(false)

  /** Начинаем редактировать задачу */
  const startEdit = (task) => {
    setEditingId(task.id)
    setForm({ category: task.category, time: task.time, label: task.label, xp: task.xp, emoji: task.emoji })
    setIsAdding(false)
  }

  /** Сохраняем изменения задачи */
  const saveEdit = () => {
    setLocalTasks(prev => prev.map(t => t.id === editingId
      ? { ...t, ...form, xp: Number(form.xp) }
      : t
    ))
    setEditingId(null)
  }

  /** Удаляем задачу */
  const deleteTask = (id) => setLocalTasks(prev => prev.filter(t => t.id !== id))

  /** Добавляем новую задачу */
  const addTask = () => {
    if (!form.label.trim()) return
    const newTask = {
      id: `custom_${Date.now()}`,
      ...form,
      xp: Number(form.xp),
    }
    setLocalTasks(prev => [...prev, newTask])
    setForm({ category: 'morning', time: '', label: '', xp: 10, emoji: '⭐' })
    setIsAdding(false)
  }

  const inputClass = `
    w-full bg-white/[0.06] border border-white/10 rounded-lg px-3 py-2
    text-sm text-slate-200 outline-none focus:border-amber-500/50
    placeholder:text-slate-600 transition-colors
  `

  const FormFields = ({ onSubmit, submitLabel }) => (
    <div className="space-y-2 mt-3">
      <div className="grid grid-cols-2 gap-2">
        <select
          value={form.category}
          onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
          className={inputClass + ' bg-slate-900'}
        >
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <input
          className={inputClass}
          placeholder="Время (05:30)"
          value={form.time}
          onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
        />
      </div>
      <input
        className={inputClass}
        placeholder="Название задачи"
        value={form.label}
        onChange={e => setForm(p => ({ ...p, label: e.target.value }))}
      />
      <div className="grid grid-cols-2 gap-2">
        <input
          className={inputClass}
          placeholder="Эмодзи"
          value={form.emoji}
          onChange={e => setForm(p => ({ ...p, emoji: e.target.value }))}
        />
        <input
          className={inputClass}
          type="number"
          placeholder="XP"
          value={form.xp}
          onChange={e => setForm(p => ({ ...p, xp: e.target.value }))}
        />
      </div>
      <button
        onClick={onSubmit}
        className="w-full py-2 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
      >
        {submitLabel}
      </button>
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Затемнение */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Окно */}
      <div className="relative w-full sm:max-w-lg bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col z-10">
        {/* Шапка */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 flex-shrink-0">
          <h2 className="font-bold text-slate-100 text-base">✏️ Редактировать задачи</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Список */}
        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-2">
          {localTasks.map(task => (
            <div key={task.id}>
              {editingId === task.id ? (
                <div className="bg-white/[0.04] border border-amber-500/30 rounded-xl p-3">
                  <div className="flex items-center gap-2 text-sm text-amber-400 font-semibold">
                    <Pencil size={14} /> Редактируем: {task.emoji} {task.label}
                  </div>
                  <FormFields onSubmit={saveEdit} submitLabel="💾 Сохранить изменения" />
                  <button
                    onClick={() => setEditingId(null)}
                    className="w-full mt-2 py-1.5 rounded-lg border border-white/10 text-slate-500 text-xs hover:text-slate-300 transition-colors"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-white/[0.03] border border-white/[0.07] rounded-xl px-3 py-2.5">
                  <span className="text-lg">{task.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-200 truncate">{task.label}</div>
                    <div className="text-[11px] text-slate-500">{CATEGORIES[task.category]?.label} · {task.time} · +{task.xp}XP</div>
                  </div>
                  <button
                    onClick={() => startEdit(task)}
                    className="text-slate-500 hover:text-amber-400 transition-colors p-1"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="text-slate-500 hover:text-red-400 transition-colors p-1"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Добавить новую */}
        <div className="border-t border-white/10 px-4 py-3 flex-shrink-0">
          {isAdding ? (
            <div>
              <div className="text-sm font-semibold text-green-400 mb-1">➕ Новая задача</div>
              <FormFields onSubmit={addTask} submitLabel="✅ Добавить задачу" />
              <button
                onClick={() => setIsAdding(false)}
                className="w-full mt-2 py-1.5 rounded-lg border border-white/10 text-slate-500 text-xs hover:text-slate-300 transition-colors"
              >
                Отмена
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsAdding(true)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-900/40 border border-green-500/30 text-green-400 text-sm font-semibold hover:bg-green-900/60 transition-colors"
              >
                <Plus size={16} /> Добавить задачу
              </button>
              <button
                onClick={() => { onSave(localTasks); onClose() }}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                💾 Сохранить всё
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Компонент: История дней ───────────────────────────────────────────────────

function HistoryModal({ onClose }) {
  const [history, setHistory] = useState([])

  useEffect(() => {
    // Собираем все ключи дней из localStorage
    const entries = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('dq_day_')) {
        const dateStr = key.replace('dq_day_', '')
        try {
          const data = JSON.parse(localStorage.getItem(key))
          const tasks = loadTasks()
          const totalXp = tasks.reduce((s, t) => s + t.xp, 0)
          const earned = tasks.filter(t => data.checked?.[t.id]).reduce((s, t) => s + t.xp, 0)
          const pct = totalXp > 0 ? Math.round(earned / totalXp * 100) : 0
          entries.push({ dateStr, earned, pct })
        } catch {}
      }
    }
    entries.sort((a, b) => b.dateStr.localeCompare(a.dateStr))
    setHistory(entries)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-slate-900 border border-white/10 rounded-t-2xl sm:rounded-2xl max-h-[80vh] flex flex-col z-10">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="font-bold text-slate-100 flex items-center gap-2"><History size={18} /> История дней</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-2">
          {history.length === 0 && (
            <div className="text-center text-slate-500 py-8">Пока нет данных</div>
          )}
          {history.map(({ dateStr, earned, pct }) => (
            <div key={dateStr} className="flex items-center gap-3 bg-white/[0.03] border border-white/[0.07] rounded-xl px-4 py-3">
              <div className="flex-1">
                <div className="text-sm text-slate-200 font-medium">{dateStr}</div>
                <div className="text-xs text-slate-500 mt-0.5">{earned} XP заработано</div>
              </div>
              <div className={`text-sm font-bold px-3 py-1 rounded-full
                ${pct >= 100 ? 'bg-amber-500/20 text-amber-400' :
                  pct >= 70  ? 'bg-green-500/20 text-green-400'  :
                  pct >= 40  ? 'bg-blue-500/20 text-blue-400'    :
                               'bg-slate-500/20 text-slate-400'}
              `}>
                {pct}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Главный компонент App ────────────────────────────────────────────────────

export default function App() {
  // Текущая дата просмотра
  const [viewDate, setViewDate] = useState(new Date())
  const dateStr = toDateStr(viewDate)
  const isToday = dateStr === toDateStr(new Date())

  // Данные дня
  const [dayData, setDayData] = useState(() => loadDay(toDateStr(new Date())))

  // Список задач (может быть кастомизирован)
  const [tasks, setTasks] = useState(loadTasks)

  // Глобальная статистика
  const [global, setGlobal] = useState(loadGlobal)

  // UI-стейт
  const [animating, setAnimating] = useState(null)    // id задачи с анимацией
  const [showEdit, setShowEdit] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showReset, setShowReset] = useState(false)
  const [legendaryShown, setLegendaryShown] = useState(false) // флаг конфетти при 100%

  const prevPctRef = useRef(0)

  // Загружаем данные при смене даты
  useEffect(() => {
    setDayData(loadDay(dateStr))
    setLegendaryShown(false)
  }, [dateStr])

  // Сохраняем данные при любом изменении
  useEffect(() => {
    saveDay(dateStr, dayData)
  }, [dayData, dateStr])

  // Считаем XP
  const totalXp = tasks.reduce((s, t) => s + t.xp, 0)
  const earned = tasks
    .filter(t => dayData.checked?.[t.id])
    .reduce((s, t) => s + t.xp, 0)
  const pct = totalXp > 0 ? Math.round(earned / totalXp * 100) : 0
  const completedCount = tasks.filter(t => dayData.checked?.[t.id]).length
  const level = getLevel(earned)
  const nextLevel = LEVELS.find(l => l.min > earned)

  // Конфетти при достижении 100%
  useEffect(() => {
    if (pct === 100 && prevPctRef.current < 100 && !legendaryShown) {
      setLegendaryShown(true)
      launchConfetti()
    }
    prevPctRef.current = pct
  }, [pct])

  /** Большое конфетти */
  const launchConfetti = () => {
    const duration = 4000
    const end = Date.now() + duration
    const colors = ['#f59e0b', '#ef4444', '#8b5cf6', '#22c55e', '#3b82f6'];

    (function frame() {
      confetti({ particleCount: 6, angle: 60, spread: 55, origin: { x: 0 }, colors })
      confetti({ particleCount: 6, angle: 120, spread: 55, origin: { x: 1 }, colors })
      if (Date.now() < end) requestAnimationFrame(frame)
    })()
  }

  /** Лёгкое конфетти при отметке задачи */
  const miniConfetti = (e) => {
    const rect = e?.currentTarget?.getBoundingClientRect()
    const x = rect ? (rect.left + rect.width / 2) / window.innerWidth : 0.5
    const y = rect ? (rect.top + rect.height / 2) / window.innerHeight : 0.5
    confetti({ particleCount: 20, spread: 50, origin: { x, y }, startVelocity: 20, gravity: 1.2, scalar: 0.8 })
  }

  /** Отмечаем/снимаем задачу */
  const toggleTask = useCallback((id, e) => {
    const wasChecked = dayData.checked?.[id]
    if (!wasChecked) {
      setAnimating(id)
      setTimeout(() => setAnimating(null), 400)
      miniConfetti(e)

      // Обновляем глобальную статистику
      const newEarned = earned + (tasks.find(t => t.id === id)?.xp || 0)
      const newGlobal = {
        ...global,
        totalXp: global.totalXp + (tasks.find(t => t.id === id)?.xp || 0),
        bestDay: Math.max(global.bestDay, newEarned),
      }
      setGlobal(newGlobal)
      localStorage.setItem(GLOBAL_KEY, JSON.stringify(newGlobal))
    }
    setDayData(prev => ({ ...prev, checked: { ...prev.checked, [id]: !prev.checked?.[id] } }))
  }, [dayData.checked, earned, tasks, global])

  /** Сброс дня */
  const resetDay = () => {
    setDayData({ checked: {}, wakeTime: '', sleepTime: '', money: '', tasks: '', notes: '' })
    setShowReset(false)
    setLegendaryShown(false)
  }

  /** Обновляем поле дня */
  const updateField = (field, value) => setDayData(prev => ({ ...prev, [field]: value }))

  /** Сохраняем кастомные задачи */
  const handleSaveTasks = (newTasks) => {
    setTasks(newTasks)
    saveTasks(newTasks)
  }

  // Группируем задачи по категориям
  const grouped = Object.keys(CATEGORIES).reduce((acc, cat) => {
    acc[cat] = tasks.filter(t => t.category === cat)
    return acc
  }, {})

  // Форматируем дату для отображения
  const formattedDate = viewDate.toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  })

  // Стрик: считаем сколько дней подряд pct >= 70%
  // (упрощённо — храним в global.streak)
  useEffect(() => {
    if (!isToday) return
    const today = toDateStr(new Date())
    if (global.lastDate === today) return
    if (pct >= 70) {
      const yesterday = toDateStr(new Date(Date.now() - 86400000))
      const newStreak = global.lastDate === yesterday ? global.streak + 1 : 1
      const ng = { ...global, streak: newStreak, lastDate: today }
      setGlobal(ng)
      localStorage.setItem(GLOBAL_KEY, JSON.stringify(ng))
    }
  }, [pct])

  return (
    <div
      className="min-h-screen text-slate-200 pb-8"
      style={{ background: 'linear-gradient(135deg, #0a0a1a 0%, #0d1b2a 50%, #0a0f1e 100%)', fontFamily: "'Segoe UI', system-ui, sans-serif" }}
    >
      <div className="max-w-lg mx-auto px-4 pt-6">

        {/* ── Заголовок ── */}
        <div className="text-center mb-6">
          <div className="text-[11px] tracking-[3px] text-slate-500 uppercase mb-1">{formattedDate}</div>
          <h1
            className="text-3xl font-black mb-1"
            style={{ background: 'linear-gradient(90deg, #f59e0b, #ef4444, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
          >
            DAILY QUEST
          </h1>
          <p className="text-xs text-slate-500">Прокачай себя — один день за раз</p>
        </div>

        {/* ── Навигация по датам ── */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setViewDate(d => new Date(d.getTime() - 86400000))}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-400 hover:text-slate-200 transition-colors text-sm"
          >
            <ChevronLeft size={16} /> Назад
          </button>

          {!isToday && (
            <button
              onClick={() => setViewDate(new Date())}
              className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-colors"
            >
              Сегодня
            </button>
          )}

          <button
            onClick={() => setViewDate(d => new Date(Math.min(d.getTime() + 86400000, Date.now())))}
            disabled={isToday}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-400 hover:text-slate-200 transition-colors text-sm disabled:opacity-30"
          >
            Вперёд <ChevronRight size={16} />
          </button>
        </div>

        {/* ── XP Бар + Уровень ── */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-3xl">{level.icon}</span>
              <div>
                <div className="font-bold text-slate-100">{level.name}</div>
                <div className="text-xs text-slate-500">{completedCount} / {tasks.length} тасков</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-amber-400 leading-none">{earned}</div>
              <div className="text-xs text-slate-500">/ {totalXp} XP</div>
            </div>
          </div>

          {/* Прогресс-бар */}
          <div className="bg-black/40 rounded-full h-3 overflow-hidden mb-2">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: 'linear-gradient(90deg, #f59e0b, #ef4444)',
                boxShadow: '0 0 12px rgba(245,158,11,0.5)'
              }}
            />
          </div>

          <div className="flex justify-between text-xs text-slate-500">
            <span>{pct}% выполнено</span>
            {nextLevel
              ? <span>До «{nextLevel.name}»: {nextLevel.min - earned} XP</span>
              : <span className="text-amber-400">🏆 Максимум!</span>
            }
          </div>
        </div>

        {/* ── 100% Легенда ── */}
        {pct === 100 && (
          <div
            className="text-center py-5 mb-4 rounded-2xl border"
            style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(239,68,68,0.15))',
              borderColor: 'rgba(245,158,11,0.4)',
              animation: 'pulse 2s infinite'
            }}
          >
            <div className="text-4xl mb-2">🔥</div>
            <div className="text-xl font-black text-amber-400">ЛЕГЕНДАРНЫЙ ДЕНЬ</div>
            <div className="text-base font-bold text-red-400 mt-1">ТЫ МОНСТР</div>
          </div>
        )}

        {/* ── Глобальная статистика ── */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[
            { icon: <Flame size={14} />, label: 'Стрик', value: `${global.streak} дн.`, color: 'text-orange-400' },
            { icon: <Trophy size={14} />, label: 'Лучший день', value: `${global.bestDay} XP`, color: 'text-amber-400' },
            { icon: <Star size={14} />, label: 'Всего XP', value: global.totalXp, color: 'text-purple-400' },
          ].map(s => (
            <div key={s.label} className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-3 py-2.5 text-center">
              <div className={`flex items-center justify-center gap-1 text-xs mb-1 ${s.color}`}>
                {s.icon} {s.label}
              </div>
              <div className="text-sm font-bold text-slate-200">{s.value}</div>
            </div>
          ))}
        </div>

        {/* ── Статистика дня: время + деньги ── */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[
            { label: 'Подъём', icon: '⏰', field: 'wakeTime', placeholder: '05:00', type: 'time' },
            { label: 'Уснул', icon: '💤', field: 'sleepTime', placeholder: '23:30', type: 'time' },
            { label: 'Заработал ₽', icon: '💰', field: 'money', placeholder: '0', type: 'number' },
          ].map(s => (
            <div key={s.field} className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-3 py-2.5">
              <div className="text-[11px] text-slate-500 mb-1">{s.icon} {s.label}</div>
              <input
                type={s.type}
                value={dayData[s.field] || ''}
                onChange={e => updateField(s.field, e.target.value)}
                placeholder={s.placeholder}
                className="bg-transparent border-none outline-none text-slate-100 text-base font-bold w-full p-0 placeholder:text-slate-600"
              />
            </div>
          ))}
        </div>

        {/* ── Задачи на день (свободный ввод) ── */}
        <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 mb-4">
          <div className="text-xs text-slate-500 mb-2">📋 Задачи на день</div>
          <textarea
            value={dayData.tasks || ''}
            onChange={e => updateField('tasks', e.target.value)}
            placeholder="— Сделать отчёт&#10;— Позвонить клиенту&#10;— ..."
            className="bg-transparent border-none outline-none text-slate-200 text-sm w-full resize-none leading-relaxed placeholder:text-slate-600 min-h-[60px]"
          />
        </div>

        {/* ── Группы задач ── */}
        {Object.entries(CATEGORIES).map(([cat, meta]) => (
          grouped[cat].length > 0 && (
            <div key={cat} className="mb-5">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">
                {meta.label}
              </div>
              <div className="flex flex-col gap-2">
                {grouped[cat].map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    done={!!dayData.checked?.[task.id]}
                    animating={animating === task.id}
                    onToggle={(e) => toggleTask(task.id, e)}
                  />
                ))}
              </div>
            </div>
          )
        ))}

        {/* ── Заметки ── */}
        <div className="bg-white/[0.04] border border-white/[0.07] rounded-xl px-4 py-3 mb-5">
          <div className="text-xs text-slate-500 mb-2">📝 Рефлексия дня</div>
          <textarea
            value={dayData.notes || ''}
            onChange={e => updateField('notes', e.target.value)}
            placeholder="Как прошёл день? Что получилось? Что улучшить?"
            className="bg-transparent border-none outline-none text-slate-200 text-sm w-full resize-none leading-relaxed placeholder:text-slate-600 min-h-[72px]"
          />
        </div>

        {/* ── Кнопки управления ── */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            onClick={() => setShowEdit(true)}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-slate-300 text-sm font-semibold hover:bg-white/[0.08] transition-colors"
          >
            <Pencil size={15} /> Редактировать задачи
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.05] border border-white/[0.1] text-slate-300 text-sm font-semibold hover:bg-white/[0.08] transition-colors"
          >
            <History size={15} /> История дней
          </button>
        </div>

        <button
          onClick={() => setShowReset(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-950/40 border border-red-500/20 text-red-400 text-sm font-semibold hover:bg-red-950/60 transition-colors mb-4"
        >
          <RotateCcw size={15} /> Сбросить день
        </button>

        {/* ── Футер ── */}
        <div className="text-center text-xs text-slate-600 pb-2">
          {pct === 100 ? '🔥 ЛЕГЕНДАРНЫЙ ДЕНЬ. ТЫ МОНСТР.' :
           pct >= 70  ? '💪 Отличная работа, продолжай!' :
           pct >= 40  ? '⚡ Неплохо, но можем лучше!' :
                       '🎯 Начни — и не останавливайся!'}
        </div>
      </div>

      {/* ── Модалки ── */}
      {showEdit && (
        <EditModal
          tasks={tasks}
          onClose={() => setShowEdit(false)}
          onSave={handleSaveTasks}
        />
      )}
      {showHistory && (
        <HistoryModal onClose={() => setShowHistory(false)} />
      )}

      {/* ── Диалог сброса ── */}
      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowReset(false)} />
          <div className="relative bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-sm w-full z-10 text-center">
            <div className="text-3xl mb-3">🗑️</div>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Сбросить день?</h3>
            <p className="text-sm text-slate-400 mb-5">Все отметки и записи за {dateStr} будут удалены.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowReset(false)}
                className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-400 text-sm font-semibold hover:bg-white/[0.05] transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={resetDay}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
              >
                Сбросить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}