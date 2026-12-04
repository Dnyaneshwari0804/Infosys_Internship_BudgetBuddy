
import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Legend, LineChart, Line
} from 'recharts'
import {
  LayoutDashboard, Wallet, TrendingUp, Target,
  PieChart as PieIcon, LogOut, Download, Bell,
  User, Trash2, PlusCircle, Settings, HandCoins,
  Sparkles, Mic, Sun, Moon, Activity
} from 'lucide-react'

const API = 'https://budgetbuddy-backend-jlsd.onrender.com/api'
const BACKEND_URL = 'https://budgetbuddy-backend-jlsd.onrender.com'

const COLORS = [
  '#10b981', '#3b82f6', '#f59e0b',
  '#ef4444', '#8b5cf6', '#ec4899'
]

const getErrorMessage = (error) => {
  const data = error.response?.data

  if (typeof data === 'string') return data
  if (data?.detail) return data.detail
  if (data?.error) return data.error

  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([key, value]) =>
        `${key}: ${Array.isArray(value) ? value.join(', ') : value}`
      )
      .join('\n')
  }

  if (error.code === 'ECONNABORTED') {
    return 'The server is taking too long to respond. Please try again.'
  }

  return error.message || 'Something went wrong. Please try again.'
}

// Supports both normal arrays and paginated API responses.
const getList = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

const money = (value) => `₹${Number(value || 0).toFixed(2)}`

export default function App() {
  // AUTHENTICATION
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [me, setMe] = useState(null)
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: ''
  })

  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [appLoading, setAppLoading] = useState(false)

  // NAVIGATION AND THEME
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem('theme') === 'dark'
  )

  // APP DATA
  const [stats, setStats] = useState({
    income: 0,
    expense: 0,
    savings: 0,
    health_score: 0
  })

  const [expenses, setExpenses] = useState([])
  const [incomes, setIncomes] = useState([])
  const [goals, setGoals] = useState([])
  const [budgets, setBudgets] = useState([])
  const [notifications, setNotifications] = useState([])
  const [trends, setTrends] = useState([])
  const [debts, setDebts] = useState([])
  const [aiInsight, setAiInsight] = useState('')

  // FORMS
  const [expForm, setExpForm] = useState({
    category: 'food',
    amount: '',
    description: '',
    is_recurring: false,
    recurring_day: ''
  })

  const [incForm, setIncForm] = useState({
    source: 'pocket_money',
    amount: '',
    description: ''
  })

  const [goalForm, setGoalForm] = useState({
    name: '',
    target_amount: '',
    deadline: ''
  })

  const [budgetForm, setBudgetForm] = useState({
    month: new Date().toISOString().slice(0, 7),
    total_amount: ''
  })

  const [profileForm, setProfileForm] = useState({
    monthly_income: ''
  })

  const [debtForm, setDebtForm] = useState({
    person_name: '',
    amount: '',
    type: 'lent'
  })

  // BUTTON LOADING STATES
  const [expenseLoading, setExpenseLoading] = useState(false)
  const [incomeLoading, setIncomeLoading] = useState(false)
  const [debtLoading, setDebtLoading] = useState(false)
  const [goalLoading, setGoalLoading] = useState(false)
  const [budgetLoading, setBudgetLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)

  const authHeaders = {
    headers: {
      Authorization: `Bearer ${token}`
    },
    timeout: 60000
  }

  // THEME
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  }, [isDark])

  const toggleTheme = () => {
    setIsDark(previous => !previous)
  }

  // LOGOUT
  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setToken(null)
    setMe(null)

    setExpenses([])
    setIncomes([])
    setGoals([])
    setBudgets([])
    setNotifications([])
    setTrends([])
    setDebts([])
    setAiInsight('')

    setStats({
      income: 0,
      expense: 0,
      savings: 0,
      health_score: 0
    })
  }, [])

  // REFRESH DASHBOARD DATA
  const refreshData = useCallback(async () => {
    if (!token) return

    const requests = [
      axios.get(`${API}/dashboard-stats/`, authHeaders),
      axios.get(`${API}/expenses/`, authHeaders),
      axios.get(`${API}/incomes/`, authHeaders),
      axios.get(`${API}/goals/`, authHeaders),
      axios.get(`${API}/budgets/`, authHeaders),
      axios.get(`${API}/notifications/`, authHeaders),
      axios.get(`${API}/monthly-trends/`, authHeaders),
      axios.get(`${API}/debts/`, authHeaders),
      axios.get(`${API}/ai-insights/`, authHeaders)
    ]

    const results = await Promise.allSettled(requests)

    const setters = [
      data => setStats(data || {}),
      data => setExpenses(getList(data)),
      data => setIncomes(getList(data)),
      data => setGoals(getList(data)),
      data => setBudgets(getList(data)),
      data => setNotifications(getList(data)),
      data => setTrends(getList(data)),
      data => setDebts(getList(data)),
      data => setAiInsight(
        typeof data === 'string' ? data : data?.insight || ''
      )
    ]

    const names = [
      'Dashboard stats',
      'Expenses',
      'Income',
      'Goals',
      'Budgets',
      'Notifications',
      'Monthly trends',
      'Debts',
      'AI insights'
    ]

    let unauthorized = false

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        setters[index](result.value.data)
      } else {
        console.error(
          `${names[index]} loading error:`,
          result.reason?.response?.data || result.reason
        )

        if (result.reason?.response?.status === 401) {
          unauthorized = true
        }
      }
    })

    if (unauthorized) logout()
  }, [token, logout])

  // LOAD USER AFTER LOGIN OR PAGE REFRESH
  useEffect(() => {
    let cancelled = false

    const loadApp = async () => {
      if (!token) {
        setMe(null)
        setAppLoading(false)
        return
      }

      setAppLoading(true)

      try {
        const response = await axios.get(`${API}/me/`, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          timeout: 60000
        })

        if (cancelled) return

        setMe(response.data)

        setProfileForm({
          monthly_income: response.data.profile?.monthly_income ?? ''
        })

        await refreshData()
      } catch (error) {
        if (cancelled) return

        console.error('Loading user error:', error.response?.data || error)

        if (error.response?.status === 401) {
          logout()
        } else {
          alert(
            'Unable to load your account. Please refresh and try again.\n' +
            getErrorMessage(error)
          )
        }
      } finally {
        if (!cancelled) setAppLoading(false)
      }
    }

    loadApp()

    return () => {
      cancelled = true
    }
  }, [token, refreshData, logout])

  // LOGIN AND REGISTRATION
  const submitAuth = async (e) => {
    e.preventDefault()

    if (authLoading) return

    setAuthLoading(true)
    setAuthError('')

    try {
      // Wake up the Render backend if it is sleeping.
      await axios.get(BACKEND_URL, {
        timeout: 60000
      })

      if (mode === 'register') {
        await axios.post(`${API}/register/`, form, {
          timeout: 60000
        })
      }

      const response = await axios.post(
        `${API}/token/`,
        {
          username: form.username,
          password: form.password
        },
        {
          timeout: 60000
        }
      )

      const newToken = response.data.access

      if (!newToken) {
        throw new Error('The server did not return an access token.')
      }

      localStorage.setItem('token', newToken)
      setToken(newToken)
    } catch (error) {
      console.error('Authentication error:', error.response?.data || error)

      if (error.response?.status === 401) {
        setAuthError('Incorrect username or password.')
      } else {
        setAuthError(getErrorMessage(error))
      }
    } finally {
      setAuthLoading(false)
    }
  }

  // VOICE INPUT
  const startVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert('Your browser does not support voice input. Please use Google Chrome.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      const numberMatch = transcript.match(/\d+(\.\d+)?/)

      if (numberMatch) {
        setExpForm(previous => ({
          ...previous,
          amount: numberMatch[0]
        }))
      } else {
        alert('Could not detect an amount. Please try again.')
      }
    }

    recognition.onerror = (event) => {
      console.error('Voice input error:', event.error)
      alert('Voice input failed. Please enter the amount manually.')
    }

    recognition.start()
  }

  // ADD EXPENSE
  const handleAddExpense = async (e) => {
    e.preventDefault()

    if (expenseLoading) return

    if (!Number.isFinite(Number(expForm.amount)) || Number(expForm.amount) <= 0) {
      alert('Please enter a valid expense amount.')
      return
    }

    if (expForm.is_recurring &&
        (!expForm.recurring_day ||
         Number(expForm.recurring_day) < 1 ||
         Number(expForm.recurring_day) > 31)) {
      alert('Please enter a recurring day between 1 and 31.')
      return
    }

    setExpenseLoading(true)

    try {
      const payload = {
        ...expForm,
        amount: Number(expForm.amount),
        date: new Date().toISOString().split('T')[0]
      }

      if (!payload.is_recurring) {
        delete payload.recurring_day
      } else {
        payload.recurring_day = Number(payload.recurring_day)
      }

      await axios.post(`${API}/expenses/`, payload, authHeaders)

      setExpForm({
        category: 'food',
        amount: '',
        description: '',
        is_recurring: false,
        recurring_day: ''
      })

      await refreshData()
      alert('Expense added successfully!')
    } catch (error) {
      console.error('Add expense error:', error.response?.data || error)
      alert('Unable to add expense.\n' + getErrorMessage(error))
    } finally {
      setExpenseLoading(false)
    }
  }

  // DELETE EXPENSE
  const deleteExpense = async (id) => {
    if (!window.confirm('Delete this expense?')) return

    try {
      await axios.delete(`${API}/expenses/${id}/`, authHeaders)
      await refreshData()
      alert('Expense deleted successfully!')
    } catch (error) {
      console.error('Delete expense error:', error)
      alert(getErrorMessage(error))
    }
  }

  // ADD INCOME
  const handleAddIncome = async (e) => {
    e.preventDefault()

    if (incomeLoading) return

    if (!Number.isFinite(Number(incForm.amount)) || Number(incForm.amount) <= 0) {
      alert('Please enter a valid income amount.')
      return
    }

    setIncomeLoading(true)

    try {
      await axios.post(
        `${API}/incomes/`,
        {
          ...incForm,
          amount: Number(incForm.amount),
          date: new Date().toISOString().split('T')[0]
        },
        authHeaders
      )

      setIncForm({
        source: 'pocket_money',
        amount: '',
        description: ''
      })

      await refreshData()
      alert('Income added successfully!')
    } catch (error) {
      console.error('Add income error:', error)
      alert(getErrorMessage(error))
    } finally {
      setIncomeLoading(false)
    }
  }

  // DEBTS
  const handleAddDebt = async (e) => {
    e.preventDefault()

    if (debtLoading) return

    if (!Number.isFinite(Number(debtForm.amount)) || Number(debtForm.amount) <= 0) {
      alert('Please enter a valid debt amount.')
      return
    }

    setDebtLoading(true)

    try {
      await axios.post(
        `${API}/debts/`,
        {
          ...debtForm,
          amount: Number(debtForm.amount)
        },
        authHeaders
      )

      setDebtForm({
        person_name: '',
        amount: '',
        type: 'lent'
      })

      await refreshData()
      alert('Debt record added successfully!')
    } catch (error) {
      console.error('Add debt error:', error)
      alert(getErrorMessage(error))
    } finally {
      setDebtLoading(false)
    }
  }

  const settleDebt = async (id) => {
    try {
      await axios.patch(
        `${API}/debts/${id}/`,
        { is_settled: true },
        authHeaders
      )

      await refreshData()
      alert('Debt settled successfully!')
    } catch (error) {
      console.error('Settle debt error:', error)
      alert(getErrorMessage(error))
    }
  }

  // SAVINGS GOALS
  const handleAddGoal = async (e) => {
    e.preventDefault()

    if (goalLoading) return

    if (!Number.isFinite(Number(goalForm.target_amount)) ||
        Number(goalForm.target_amount) <= 0) {
      alert('Please enter a valid target amount.')
      return
    }

    setGoalLoading(true)

    try {
      await axios.post(
        `${API}/goals/`,
        {
          ...goalForm,
          target_amount: Number(goalForm.target_amount)
        },
        authHeaders
      )

      setGoalForm({
        name: '',
        target_amount: '',
        deadline: ''
      })

      await refreshData()
      alert('Savings goal created successfully!')
    } catch (error) {
      console.error('Add goal error:', error)
      alert(getErrorMessage(error))
    } finally {
      setGoalLoading(false)
    }
  }

  const addFundsToGoal = async (goal) => {
    const amountToAdd = window.prompt(
      `How much do you want to add to "${goal.name}"?`
    )

    if (!amountToAdd) return

    const amount = Number(amountToAdd)

    if (!Number.isFinite(amount) || amount <= 0) {
      alert('Please enter a valid amount.')
      return
    }

    try {
      await axios.patch(
        `${API}/goals/${goal.id}/`,
        {
          saved_amount: Number(goal.saved_amount || 0) + amount
        },
        authHeaders
      )

      await refreshData()
      alert('Funds added successfully!')
    } catch (error) {
      console.error('Add funds error:', error)
      alert(getErrorMessage(error))
    }
  }

  // BUDGETS
  const handleAddBudget = async (e) => {
    e.preventDefault()

    if (budgetLoading) return

    if (!Number.isFinite(Number(budgetForm.total_amount)) ||
        Number(budgetForm.total_amount) <= 0) {
      alert('Please enter a valid budget amount.')
      return
    }

    setBudgetLoading(true)

    try {
      await axios.post(
        `${API}/budgets/`,
        {
          ...budgetForm,
          total_amount: Number(budgetForm.total_amount)
        },
        authHeaders
      )

      setBudgetForm({
        month: new Date().toISOString().slice(0, 7),
        total_amount: ''
      })

      await refreshData()
      alert('Budget saved successfully!')
    } catch (error) {
      console.error('Add budget error:', error)
      alert(getErrorMessage(error))
    } finally {
      setBudgetLoading(false)
    }
  }

  // PROFILE
  const handleUpdateProfile = async (e) => {
    e.preventDefault()

    try {
      await axios.patch(
        `${API}/me/`,
        {
          profile: {
            monthly_income: Number(profileForm.monthly_income)
          }
        },
        authHeaders
      )

      alert('Profile updated successfully!')
      await refreshData()
    } catch (error) {
      console.error('Profile update error:', error)
      alert(getErrorMessage(error))
    }
  }

  // RESET ALL DATA
  const handleResetData = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete ALL your data? This action cannot be undone.'
    )

    if (!confirmed || resetLoading) return

    setResetLoading(true)

    try {
      const response = await axios.post(
        `${API}/clear-data/`,
        {},
        authHeaders
      )

      await refreshData()

      alert(response.data?.message || 'All your data has been reset successfully!')
    } catch (error) {
      console.error('Reset data error:', error.response?.data || error)
      alert('Unable to reset data.\n' + getErrorMessage(error))
    } finally {
      setResetLoading(false)
    }
  }

  // EXPORT FILES
  const downloadFile = async (endpoint, filename, type) => {
    try {
      const response = await axios.get(
        `${API}/${endpoint}/`,
        {
          ...authHeaders,
          responseType: 'blob'
        }
      )

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type })
      )

      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download error:', error)
      alert('Unable to download the file.\n' + getErrorMessage(error))
    }
  }

  // CALCULATIONS
  const pieData = expenses.reduce((acc, exp) => {
    const existing = acc.find(item => item.name === exp.category)

    if (existing) {
      existing.value += Number(exp.amount)
    } else {
      acc.push({
        name: exp.category,
        value: Number(exp.amount)
      })
    }

    return acc
  }, [])

  const barData = [
    { name: 'Income', amount: Number(stats.income || 0) },
    { name: 'Expenses', amount: Number(stats.expense || 0) },
    { name: 'Savings', amount: Number(stats.savings || 0) }
  ]

  const totalGoalsSaved = goals.reduce(
    (acc, goal) => acc + Number(goal.saved_amount || 0),
    0
  )

  const availableBalance = Number(stats.savings || 0) - totalGoalsSaved

  const totalToReceive = debts
    .filter(d => d.type === 'lent' && !d.is_settled)
    .reduce((acc, d) => acc + Number(d.amount), 0)

  const totalToPay = debts
    .filter(d => d.type === 'borrowed' && !d.is_settled)
    .reduce((acc, d) => acc + Number(d.amount), 0)

  // LOGIN SCREEN
  if (!me && !appLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4 transition-colors">

        <div className="absolute top-5 right-5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-3 bg-white dark:bg-gray-700 rounded-full shadow-md border border-gray-200 dark:border-gray-600"
            title="Change theme"
          >
            {isDark
              ? <Sun size={20} className="text-amber-400" />
              : <Moon size={20} className="text-gray-600" />
            }
          </button>
        </div>

        <form
          onSubmit={submitAuth}
          className="bg-white dark:bg-gray-800 p-10 rounded-3xl shadow-2xl dark:shadow-none w-full max-w-md border border-emerald-100 dark:border-gray-700"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-emerald-500 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg">
              <Wallet className="text-white w-8 h-8" />
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">
              BudgetBuddy
            </h1>

            <p className="text-gray-500 dark:text-gray-400 mt-2">
              Smart Personal Finance Management
            </p>
          </div>

          <div className="space-y-4">
            <input
              className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500"
              placeholder="Username"
              required
              value={form.username}
              onChange={e => setForm({
                ...form,
                username: e.target.value
              })}
            />

            {mode === 'register' && (
              <input
                className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500"
                placeholder="Email"
                type="email"
                required
                value={form.email}
                onChange={e => setForm({
                  ...form,
                  email: e.target.value
                })}
              />
            )}

            <input
              type="password"
              className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500"
              placeholder="Password"
              required
              value={form.password}
              onChange={e => setForm({
                ...form,
                password: e.target.value
              })}
            />

            {authError && (
              <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 p-3 rounded-xl text-sm whitespace-pre-wrap">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white font-bold py-4 rounded-xl shadow-lg transition-all"
            >
              {authLoading
                ? 'Connecting... Please wait'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'
              }
            </button>

            {authLoading && (
              <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                The server may take a little longer to wake up.
              </p>
            )}
          </div>

          <p
            className="text-center text-gray-500 dark:text-gray-400 mt-6 cursor-pointer hover:text-emerald-600 transition"
            onClick={() => {
              if (authLoading) return
              setMode(mode === 'login' ? 'register' : 'login')
              setAuthError('')
            }}
          >
            {mode === 'login'
              ? "Don't have an account? Sign up"
              : 'Already have an account? Sign in'
            }
          </p>
        </form>
      </div>
    )
  }

  // APP LOADING SCREEN
  if (appLoading || !me) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="font-semibold">Loading your BudgetBuddy dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans transition-colors duration-300">

      {/* SIDEBAR */}
      <div className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col justify-between transition-colors">

        <div>
          <div className="p-6 flex items-center justify-between border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">
                <Wallet className="text-white w-5 h-5" />
              </div>

              <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-wide">
                BudgetBuddy
              </h1>
            </div>

            <button
              onClick={toggleTheme}
              className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600"
              title="Change theme"
            >
              {isDark
                ? <Sun size={18} className="text-amber-400" />
                : <Moon size={18} className="text-gray-600" />
              }
            </button>
          </div>

          <nav className="p-4 space-y-2 mt-4">
            {[
              ['dashboard', LayoutDashboard, 'Dashboard'],
              ['income', TrendingUp, 'Income'],
              ['expenses', Wallet, 'Expenses'],
              ['debts', HandCoins, 'Debts'],
              ['goals', Target, 'Savings Goals'],
              ['budgets', PieIcon, 'Budgets'],
              ['settings', Settings, 'Settings']
            ].map(([tab, Icon, label]) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${
                  activeTab === tab
                    ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                <Icon size={20} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
            <User size={20} className="text-emerald-600" />

            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                {me.username}
              </p>

              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                {me.role}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-red-500 hover:text-white text-gray-700 dark:text-gray-300 font-bold py-3 rounded-xl transition-all"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* HEADER */}
        <header className="min-h-20 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3 px-8 py-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">
            {activeTab}
          </h2>

          <div className="flex items-center gap-4 flex-wrap">

            {/* NOTIFICATIONS */}
            <div className="relative group mr-2">
              <Bell className="text-gray-500 dark:text-gray-400 cursor-pointer hover:text-emerald-600" />

              {notifications.length > 0 && (
                <>
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>

                  <div className="absolute right-0 mt-4 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl p-4 hidden group-hover:block z-50">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-2 border-b border-gray-100 dark:border-gray-700 pb-2">
                      Alerts
                    </h4>

                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {notifications.map(n => (
                        <div key={n.id} className="text-xs border-l-2 border-red-500 pl-2">
                          <p className="font-bold text-red-600">
                            {n.title}
                          </p>
                          <p className="text-gray-600 dark:text-gray-400">
                            {n.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => downloadFile(
                'export-excel',
                'Report.xlsx',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
              )}
              className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-700 dark:text-white px-4 py-2 rounded-lg font-bold text-sm"
            >
              <Download size={16} /> Excel
            </button>

            <button
              onClick={() => downloadFile('export-pdf', 'Report.pdf', 'application/pdf')}
              className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-700 dark:text-white px-4 py-2 rounded-lg font-bold text-sm"
            >
              <Download size={16} /> PDF
            </button>

            <button
              onClick={() => downloadFile('export-csv', 'Report.csv', 'text/csv')}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold text-sm"
            >
              <Download size={16} /> CSV
            </button>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="flex-1 overflow-y-auto p-8">

          {/* DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                <div className="md:col-span-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 p-6 rounded-2xl border border-indigo-200 dark:border-indigo-700 shadow-sm flex items-center gap-4">
                  <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-indigo-500">
                    <Sparkles size={24} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider mb-1">
                      Smart AI Insights
                    </h3>

                    <p className="text-indigo-800 dark:text-indigo-200 font-medium">
                      {aiInsight || 'Analyzing your data...'}
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mb-1 flex items-center gap-2">
                      <Activity size={16} /> Financial Health
                    </p>

                    <h3 className={`text-4xl font-extrabold ${
                      Number(stats.health_score || 0) >= 80
                        ? 'text-emerald-500'
                        : Number(stats.health_score || 0) >= 50
                          ? 'text-amber-500'
                          : 'text-red-500'
                    }`}>
                      {stats.health_score || 0}
                      <span className="text-lg text-gray-400 font-medium">/100</span>
                    </h3>
                  </div>

                  <TrendingUp size={32} className="text-emerald-500" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <p className="text-gray-500 dark:text-gray-400 font-semibold mb-1">
                    Total Income
                  </p>
                  <h3 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                    {money(stats.income)}
                  </h3>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <p className="text-gray-500 dark:text-gray-400 font-semibold mb-1">
                    Total Expenses
                  </p>
                  <h3 className="text-3xl font-bold text-red-500 dark:text-red-400">
                    {money(stats.expense)}
                  </h3>
                </div>

                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 shadow-sm">
                  <p className="text-emerald-700 dark:text-emerald-300 font-semibold mb-1">
                    Available Balance
                  </p>

                  <h3 className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                    {money(availableBalance)}
                  </h3>

                  <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 font-medium">
                    {money(totalGoalsSaved)} locked in Goals
                  </p>
                </div>
              </div>

              {/* MONTHLY CASH FLOW */}
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Monthly Cash Flow Trends
                </h3>

                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                      <XAxis dataKey="month" stroke={isDark ? '#9ca3af' : '#6b7280'} />
                      <YAxis stroke={isDark ? '#9ca3af' : '#6b7280'} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={3} />
                      <Line type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* BAR AND PIE CHARTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    Income vs Expenses
                  </h3>

                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                          {barData.map((entry, index) => (
                            <Cell
                              key={index}
                              fill={
                                entry.name === 'Income'
                                  ? '#10b981'
                                  : entry.name === 'Expenses'
                                    ? '#ef4444'
                                    : '#8b5cf6'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    Expense Categories
                  </h3>

                  {pieData.length > 0 ? (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell
                                key={index}
                                fill={COLORS[index % COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-gray-400">
                      Add expenses to see chart
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INCOME */}
          {activeTab === 'income' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-fit">
                <h3 className="text-lg font-bold mb-6">Add Income</h3>

                <form onSubmit={handleAddIncome} className="flex flex-col gap-4">
                  <select
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={incForm.source}
                    onChange={e => setIncForm({ ...incForm, source: e.target.value })}
                  >
                    <option value="pocket_money">Pocket Money</option>
                    <option value="scholarship">Scholarship</option>
                    <option value="freelance">Freelance</option>
                  </select>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    placeholder="Amount (₹)"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={incForm.amount}
                    onChange={e => setIncForm({ ...incForm, amount: e.target.value })}
                  />

                  <input
                    required
                    placeholder="Description"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={incForm.description}
                    onChange={e => setIncForm({ ...incForm, description: e.target.value })}
                  />

                  <button
                    type="submit"
                    disabled={incomeLoading}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white p-3 rounded-xl font-bold"
                  >
                    {incomeLoading ? 'Adding...' : 'Add Income'}
                  </button>
                </form>
              </div>

              <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold mb-6">Income History</h3>

                <div className="space-y-3">
                  {incomes.map(inc => (
                    <div key={inc.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                      <div>
                        <p className="font-bold capitalize">
                          {(inc.source || '').replace('_', ' ')}
                        </p>
                        <p className="text-sm text-gray-500">
                          {inc.description} • {inc.date}
                        </p>
                      </div>

                      <p className="font-bold text-emerald-600 text-lg">
                        +{money(inc.amount)}
                      </p>
                    </div>
                  ))}

                  {incomes.length === 0 && (
                    <p className="text-gray-500">No income records yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* EXPENSES */}
          {activeTab === 'expenses' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-fit">
                <h3 className="text-lg font-bold mb-6">Add Expense</h3>

                <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
                  <select
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={expForm.category}
                    onChange={e => setExpForm({ ...expForm, category: e.target.value })}
                  >
                    <option value="food">Food</option>
                    <option value="travel">Travel</option>
                    <option value="shopping">Shopping</option>
                    <option value="education">Education</option>
                    <option value="entertainment">Entertainment</option>
                  </select>

                  <div className="relative">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="Amount (₹)"
                      className="w-full bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600 pr-12"
                      value={expForm.amount}
                      onChange={e => setExpForm({ ...expForm, amount: e.target.value })}
                    />

                    <button
                      type="button"
                      onClick={startVoiceInput}
                      className="absolute right-2 top-2 p-2 bg-white dark:bg-gray-600 rounded-lg shadow-sm"
                      title="Speak Amount"
                    >
                      <Mic size={18} />
                    </button>
                  </div>

                  <input
                    required
                    placeholder="Description"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={expForm.description}
                    onChange={e => setExpForm({ ...expForm, description: e.target.value })}
                  />

                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      id="recurring"
                      checked={expForm.is_recurring}
                      onChange={e => setExpForm({
                        ...expForm,
                        is_recurring: e.target.checked
                      })}
                    />

                    <label htmlFor="recurring" className="text-sm">
                      Make this a recurring expense
                    </label>
                  </div>

                  {expForm.is_recurring && (
                    <input
                      type="number"
                      required
                      min="1"
                      max="31"
                      placeholder="Day of Month"
                      className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                      value={expForm.recurring_day}
                      onChange={e => setExpForm({
                        ...expForm,
                        recurring_day: e.target.value
                      })}
                    />
                  )}

                  <button
                    type="submit"
                    disabled={expenseLoading}
                    className="mt-2 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white p-3 rounded-xl font-bold"
                  >
                    {expenseLoading ? 'Adding Expense...' : 'Add Expense'}
                  </button>
                </form>

                <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                  Email and in-app alerts are handled by the backend for individual expenses above ₹600.
                </p>
              </div>

              <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold mb-6">Expense History</h3>

                <div className="space-y-3">
                  {expenses.map(ex => (
                    <div key={ex.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border dark:border-gray-700">
                      <div>
                        <p className="font-bold capitalize flex items-center gap-2">
                          {ex.category}

                          {ex.is_recurring && (
                            <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                              Recurring
                            </span>
                          )}
                        </p>

                        <p className="text-sm text-gray-500">
                          {ex.description} • {ex.date}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <p className="font-bold text-red-500 text-lg">
                          -{money(ex.amount)}
                        </p>

                        <button
                          onClick={() => deleteExpense(ex.id)}
                          className="text-gray-400 hover:text-red-500"
                          title="Delete expense"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {expenses.length === 0 && (
                    <p className="text-gray-500">No expenses recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DEBTS */}
          {activeTab === 'debts' && (
            <div className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-2xl border border-green-200 dark:border-green-800">
                  <p className="text-green-700 dark:text-green-400 font-semibold mb-1">
                    Total to Receive
                  </p>
                  <h3 className="text-3xl font-bold text-green-600">
                    {money(totalToReceive)}
                  </h3>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl border border-red-200 dark:border-red-800">
                  <p className="text-red-700 dark:text-red-400 font-semibold mb-1">
                    Total to Pay Back
                  </p>
                  <h3 className="text-3xl font-bold text-red-600">
                    {money(totalToPay)}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-fit">
                  <h3 className="text-lg font-bold mb-6">Add New Record</h3>

                  <form onSubmit={handleAddDebt} className="flex flex-col gap-4">
                    <select
                      className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                      value={debtForm.type}
                      onChange={e => setDebtForm({ ...debtForm, type: e.target.value })}
                    >
                      <option value="lent">I Lent (They owe me)</option>
                      <option value="borrowed">I Borrowed (I owe them)</option>
                    </select>

                    <input
                      required
                      placeholder="Person's Name"
                      className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                      value={debtForm.person_name}
                      onChange={e => setDebtForm({ ...debtForm, person_name: e.target.value })}
                    />

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="Amount (₹)"
                      className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                      value={debtForm.amount}
                      onChange={e => setDebtForm({ ...debtForm, amount: e.target.value })}
                    />

                    <button
                      type="submit"
                      disabled={debtLoading}
                      className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white p-3 rounded-xl font-bold"
                    >
                      {debtLoading ? 'Adding...' : 'Add Record'}
                    </button>
                  </form>
                </div>

                <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-bold mb-6">Active Debts</h3>

                  <div className="space-y-3">
                    {debts.filter(d => !d.is_settled).map(d => (
                      <div key={d.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                        <div>
                          <p className="font-bold">{d.person_name}</p>

                          <p className={`text-sm font-semibold ${
                            d.type === 'lent'
                              ? 'text-green-600'
                              : 'text-red-500'
                          }`}>
                            {d.type === 'lent' ? 'Owes you' : 'You owe'}
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <p className="font-bold text-lg">
                            {money(d.amount)}
                          </p>

                          <button
                            onClick={() => settleDebt(d.id)}
                            className="text-xs bg-gray-200 dark:bg-gray-600 hover:bg-emerald-100 text-gray-700 dark:text-gray-200 px-3 py-1 rounded-full"
                          >
                            Settle
                          </button>
                        </div>
                      </div>
                    ))}

                    {debts.filter(d => !d.is_settled).length === 0 && (
                      <p className="text-gray-500">
                        No active debts. All settled!
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SAVINGS GOALS */}
          {activeTab === 'goals' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-fit">
                <h3 className="text-lg font-bold mb-6">New Savings Goal</h3>

                <form onSubmit={handleAddGoal} className="flex flex-col gap-4">
                  <input
                    required
                    placeholder="Goal Name"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={goalForm.name}
                    onChange={e => setGoalForm({ ...goalForm, name: e.target.value })}
                  />

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    placeholder="Target Amount (₹)"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={goalForm.target_amount}
                    onChange={e => setGoalForm({ ...goalForm, target_amount: e.target.value })}
                  />

                  <input
                    type="date"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={goalForm.deadline}
                    onChange={e => setGoalForm({ ...goalForm, deadline: e.target.value })}
                  />

                  <button
                    type="submit"
                    disabled={goalLoading}
                    className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-white p-3 rounded-xl font-bold"
                  >
                    {goalLoading ? 'Creating...' : 'Create Goal'}
                  </button>
                </form>
              </div>

              <div className="md:col-span-2 space-y-4">
                {goals.map(goal => {
                  const target = Number(goal.target_amount || 0)
                  const saved = Number(goal.saved_amount || 0)
                  const progress = target > 0 ? (saved / target) * 100 : 0

                  return (
                    <div key={goal.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <h4 className="text-lg font-bold">
                            {goal.name}
                          </h4>

                          <p className="text-sm text-gray-500">
                            Deadline: {goal.deadline || 'None'}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-amber-600 font-bold">
                            {money(saved)} / {money(target)}
                          </p>

                          <button
                            onClick={() => addFundsToGoal(goal)}
                            className="flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full mt-2"
                          >
                            <PlusCircle size={14} /> Add Funds
                          </button>
                        </div>
                      </div>

                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3 mt-4 overflow-hidden">
                        <div
                          className="bg-amber-400 h-3 rounded-full transition-all"
                          style={{
                            width: `${Math.min(progress, 100)}%`
                          }}
                        />
                      </div>

                      <p className="text-xs text-gray-500 mt-2 text-right">
                        {progress.toFixed(1)}% Saved
                      </p>
                    </div>
                  )
                })}

                {goals.length === 0 && (
                  <p className="text-gray-500">No savings goals created yet.</p>
                )}
              </div>
            </div>
          )}

          {/* BUDGETS */}
          {activeTab === 'budgets' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 h-fit">
                <h3 className="text-lg font-bold mb-6">Set Monthly Budget</h3>

                <form onSubmit={handleAddBudget} className="flex flex-col gap-4">
                  <input
                    type="month"
                    required
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={budgetForm.month}
                    onChange={e => setBudgetForm({ ...budgetForm, month: e.target.value })}
                  />

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    placeholder="Total Budget Amount (₹)"
                    className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    value={budgetForm.total_amount}
                    onChange={e => setBudgetForm({ ...budgetForm, total_amount: e.target.value })}
                  />

                  <button
                    type="submit"
                    disabled={budgetLoading}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white p-3 rounded-xl font-bold"
                  >
                    {budgetLoading ? 'Saving...' : 'Set Budget'}
                  </button>
                </form>
              </div>

              <div className="md:col-span-2 space-y-4">
                {budgets.length === 0 && (
                  <p className="text-gray-500">
                    No budgets set yet. Create one to start tracking!
                  </p>
                )}

                {budgets.map(b => {
                  const spent = Number(stats.expense || 0)
                  const limit = Number(b.total_amount || 0)
                  const remaining = limit - spent
                  const percentage = limit > 0 ? (spent / limit) * 100 : 0

                  let progressColor = 'bg-emerald-500'

                  if (percentage > 80) progressColor = 'bg-amber-500'
                  if (percentage > 100) progressColor = 'bg-red-500'

                  return (
                    <div key={b.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700">
                      <div className="flex justify-between items-end mb-4">
                        <div>
                          <h4 className="text-lg font-bold mb-1">
                            Budget for {b.month}
                          </h4>

                          <p className="text-gray-500 text-sm">
                            Limit: {money(limit)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className={`font-bold text-2xl ${
                            remaining < 0 ? 'text-red-500' : 'text-emerald-600'
                          }`}>
                            {money(Math.abs(remaining))} {remaining < 0 ? 'Over' : 'Left'}
                          </p>

                          <p className="text-xs text-gray-500">
                            Spent: {money(spent)}
                          </p>
                        </div>
                      </div>

                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                        <div
                          className={`h-4 rounded-full transition-all ${progressColor}`}
                          style={{
                            width: `${Math.min(percentage, 100)}%`
                          }}
                        />
                      </div>

                      <div className="flex justify-between mt-2 text-xs text-gray-500">
                        <span>0%</span>
                        <span>{percentage.toFixed(1)}% Used</span>
                        <span>100%</span>
                      </div>

                      {remaining < 0 && (
                        <p className="text-red-600 text-sm mt-3 bg-red-50 dark:bg-red-900/20 p-2 rounded-lg text-center font-bold">
                          You have exceeded your budget by {money(Math.abs(remaining))}!
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-6">

              <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-bold mb-6">
                  Profile Settings
                </h3>

                <form onSubmit={handleUpdateProfile} className="flex flex-col gap-6">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Username (Read Only)
                    </label>

                    <input
                      disabled
                      value={me.username || ''}
                      className="w-full bg-gray-100 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Monthly Income Setup (₹)
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      placeholder="e.g. 30000"
                      className="w-full bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border dark:border-gray-600"
                      value={profileForm.monthly_income}
                      onChange={e => setProfileForm({
                        monthly_income: e.target.value
                      })}
                    />
                  </div>

                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold w-fit px-8"
                  >
                    Save Changes
                  </button>
                </form>
              </div>

              {/* DANGER ZONE */}
              <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl border border-red-200 dark:border-red-800">
                <h3 className="text-xl font-bold text-red-700 dark:text-red-400 mb-2">
                  Danger Zone
                </h3>

                <p className="text-sm text-red-600 dark:text-red-400 mb-6">
                  This will permanently delete your expenses, incomes,
                  budgets, goals, debts and other personal financial records.
                </p>

                <button
                  onClick={handleResetData}
                  disabled={resetLoading}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white p-3 rounded-xl font-bold px-8"
                >
                  {resetLoading ? 'Resetting...' : 'Reset All Data'}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
