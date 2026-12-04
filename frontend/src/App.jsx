import { useState, useEffect } from 'react'
import axios from 'axios'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, LineChart, Line } from 'recharts'
import { LayoutDashboard, Wallet, TrendingUp, Target, PieChart as PieIcon, LogOut, Download, Bell, User, Edit, Trash2, PlusCircle, Settings, HandCoins, Sparkles, Mic, Sun, Moon, Activity } from 'lucide-react'

const API = 'https://budgetbuddy-backend-jlsd.onrender.com/api'
const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [me, setMe] = useState(null)
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isDark, setIsDark] = useState(localStorage.getItem('theme') === 'dark')  
  
  // App Data
  const [stats, setStats] = useState({ income: 0, expense: 0, savings: 0, health_score: 0 })
  const [expenses, setExpenses] = useState([])
  const [incomes, setIncomes] = useState([])
  const [goals, setGoals] = useState([])
  const [budgets, setBudgets] = useState([])
  const [notifications, setNotifications] = useState([])
  const [trends, setTrends] = useState([])
  const [debts, setDebts] = useState([]) 
  const [aiInsight, setAiInsight] = useState('') 
  
  // Forms
  const [expForm, setExpForm] = useState({ category: 'food', amount: '', description: '', is_recurring: false, recurring_day: '' })
  const [incForm, setIncForm] = useState({ source: 'pocket_money', amount: '', description: '' })
  const [goalForm, setGoalForm] = useState({ name: '', target_amount: '', deadline: '' })
  const [budgetForm, setBudgetForm] = useState({ month: new Date().toISOString().slice(0, 7), total_amount: '' })
  const [profileForm, setProfileForm] = useState({ monthly_income: '' })
  const [debtForm, setDebtForm] = useState({ person_name: '', amount: '', type: 'lent' }) 

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } }

  // --- DARK MODE LOGIC ---
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [isDark])

  useEffect(() => {
    if (token) {
      axios.get(`${API}/me/`, authHeaders).then(r => {
        setMe(r.data)
        setProfileForm({ monthly_income: r.data.profile.monthly_income })
      }).catch(logout)
      refreshData()
    }
  }, [token])

  const refreshData = () => {
    axios.get(`${API}/dashboard-stats/`, authHeaders).then(r => setStats(r.data))
    axios.get(`${API}/expenses/`, authHeaders).then(r => setExpenses(r.data))
    axios.get(`${API}/incomes/`, authHeaders).then(r => setIncomes(r.data))
    axios.get(`${API}/goals/`, authHeaders).then(r => setGoals(r.data))
    axios.get(`${API}/budgets/`, authHeaders).then(r => setBudgets(r.data))
    axios.get(`${API}/notifications/`, authHeaders).then(r => setNotifications(r.data))
    axios.get(`${API}/monthly-trends/`, authHeaders).then(r => setTrends(r.data))
    axios.get(`${API}/debts/`, authHeaders).then(r => setDebts(r.data))
    axios.get(`${API}/ai-insights/`, authHeaders).then(r => setAiInsight(r.data.insight))
  }

  const logout = () => { localStorage.clear(); setToken(null); setMe(null) }

  const submitAuth = async (e) => {
    e.preventDefault()
    try {
      if (mode === 'register') await axios.post(`${API}/register/`, form)
      const { data } = await axios.post(`${API}/token/`, { username: form.username, password: form.password })
      localStorage.setItem('token', data.access)
      setToken(data.access)
    } catch (err) { alert("Authentication Failed. Check credentials.") }
  }

  // --- VOICE INPUT FEATURE ---
  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser doesn't support voice input. Please use Google Chrome.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.start();
    recognition.onstart = () => alert("🎤 Listening... Please say an amount (e.g., 'Fifty dollars')");
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const numberMatch = transcript.match(/\d+/);
      if (numberMatch) {
        setExpForm(prev => ({ ...prev, amount: numberMatch[0] }));
      } else {
        alert("Could not detect a number. Please try again.");
      }
    };
  }

  // --- HANDLERS ---
  const handleAddExpense = async (e) => {
    e.preventDefault()
    const payload = { ...expForm, date: new Date().toISOString().split('T')[0] }
    if (!payload.is_recurring) { delete payload.recurring_day; payload.is_recurring = false; }
    await axios.post(`${API}/expenses/`, payload, authHeaders)
    setExpForm({ category: 'food', amount: '', description: '', is_recurring: false, recurring_day: '' })
    refreshData()
  }

  const deleteExpense = async (id) => {
    if (window.confirm("Delete this expense?")) {
      await axios.delete(`${API}/expenses/${id}/`, authHeaders)
      refreshData()
    }
  }

  const handleAddDebt = async (e) => {
    e.preventDefault()
    await axios.post(`${API}/debts/`, debtForm, authHeaders)
    setDebtForm({ person_name: '', amount: '', type: 'lent' })
    refreshData()
  }

  const settleDebt = async (id) => {
    await axios.patch(`${API}/debts/${id}/`, { is_settled: true }, authHeaders)
    refreshData()
  }

  const handleAddGoal = async (e) => { e.preventDefault(); await axios.post(`${API}/goals/`, goalForm, authHeaders); setGoalForm({ name: '', target_amount: '', deadline: '' }); refreshData(); }
  const addFundsToGoal = async (goal) => { const amountToAdd = window.prompt(`How much to add to "${goal.name}"?`); if (amountToAdd) { await axios.patch(`${API}/goals/${goal.id}/`, { saved_amount: parseFloat(goal.saved_amount) + parseFloat(amountToAdd) }, authHeaders); refreshData(); } }
  const handleAddIncome = async (e) => { e.preventDefault(); await axios.post(`${API}/incomes/`, { ...incForm, date: new Date().toISOString().split('T')[0] }, authHeaders); setIncForm({ source: 'pocket_money', amount: '', description: '' }); refreshData(); }
  const handleAddBudget = async (e) => { e.preventDefault(); await axios.post(`${API}/budgets/`, budgetForm, authHeaders); setBudgetForm({ month: new Date().toISOString().slice(0, 7), total_amount: '' }); refreshData(); }
  const handleUpdateProfile = async (e) => { e.preventDefault(); await axios.patch(`${API}/me/`, { profile: { monthly_income: profileForm.monthly_income } }, authHeaders); alert("Profile Updated!"); refreshData(); }
  const handleResetData = async () => { if (window.confirm("Delete ALL your data?")) { await axios.post(`${API}/clear-data/`, {}, authHeaders); refreshData(); alert("All data reset!"); } }
  const downloadFile = async (endpoint, filename, type) => { const res = await axios.get(`${API}/${endpoint}/`, { ...authHeaders, responseType: 'blob' }); const url = window.URL.createObjectURL(new Blob([res.data], { type })); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); }

  if (!me) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 p-4 transition-colors">
      <form onSubmit={submitAuth} className="bg-white dark:bg-gray-800 p-10 rounded-3xl shadow-2xl dark:shadow-none w-full max-w-md border border-emerald-100 dark:border-gray-700">
        <div className="text-center mb-8"><div className="w-16 h-16 bg-emerald-500 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-emerald-200 dark:shadow-none"><Wallet className="text-white w-8 h-8" /></div><h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">BudgetBuddy</h1></div>
        <div className="space-y-4">
          <input className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500 transition" placeholder="Username" required onChange={e => setForm({ ...form, username: e.target.value })} />
          {mode === 'register' && <input className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500 transition" placeholder="Email" type="email" required onChange={e => setForm({ ...form, email: e.target.value })} />}
          <input type="password" className="w-full bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white px-5 py-4 rounded-xl border border-gray-200 dark:border-gray-600 focus:outline-none focus:border-emerald-500 transition" placeholder="Password" required onChange={e => setForm({ ...form, password: e.target.value })} />
          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-200 dark:shadow-none transition-all transform hover:-translate-y-1">{mode === 'login' ? 'Sign In' : 'Create Account'}</button>
        </div>
        <p className="text-center text-gray-500 dark:text-gray-400 mt-6 cursor-pointer hover:text-emerald-600 transition" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}</p>
      </form>
    </div>
  )

  const pieData = expenses.reduce((acc, exp) => { const existing = acc.find(item => item.name === exp.category); if (existing) existing.value += Number(exp.amount); else acc.push({ name: exp.category, value: Number(exp.amount) }); return acc; }, []);
  const barData = [ { name: 'Income', amount: stats.income }, { name: 'Expenses', amount: stats.expense }, { name: 'Savings', amount: stats.savings } ]
  const totalGoalsSaved = goals.reduce((acc, goal) => acc + Number(goal.saved_amount), 0);
  const availableBalance = stats.savings - totalGoalsSaved;
  const totalToReceive = debts.filter(d => d.type === 'lent' && !d.is_settled).reduce((acc, d) => acc + Number(d.amount), 0)
  const totalToPay = debts.filter(d => d.type === 'borrowed' && !d.is_settled).reduce((acc, d) => acc + Number(d.amount), 0)

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans transition-colors duration-300">
      {/* SIDEBAR */}
      <div className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col justify-between transition-colors">
        <div>
          <div className="p-6 flex items-center justify-between border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3"><div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-none"><Wallet className="text-white w-5 h-5" /></div><h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-wide">BudgetBuddy</h1></div>
            <button onClick={() => setIsDark(!isDark)} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition">
              {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-gray-600" />}
            </button>
          </div>
          <nav className="p-4 space-y-2 mt-4">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'dashboard' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><LayoutDashboard size={20} /> Dashboard</button>
            <button onClick={() => setActiveTab('income')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'income' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><TrendingUp size={20} /> Income</button>
            <button onClick={() => setActiveTab('expenses')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'expenses' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><Wallet size={20} /> Expenses</button>
            <button onClick={() => setActiveTab('debts')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'debts' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><HandCoins size={20} /> Debts</button>
            <button onClick={() => setActiveTab('goals')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'goals' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><Target size={20} /> Savings Goals</button>
            <button onClick={() => setActiveTab('budgets')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'budgets' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><PieIcon size={20} /> Budgets</button>
            <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'settings' ? 'bg-emerald-50 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'}`}><Settings size={20} /> Settings</button>
          </nav>
        </div>
        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-gray-50 dark:bg-gray-700 rounded-xl"><User size={20} className="text-emerald-600" /><div><p className="text-sm font-bold text-gray-900 dark:text-white">{me.username}</p><p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{me.role}</p></div></div>
          <button onClick={logout} className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-red-500 hover:text-white text-gray-700 dark:text-gray-300 font-bold py-3 rounded-xl transition-all"><LogOut size={18} /> Sign Out</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-8 transition-colors">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <div className="relative group mr-2">
              <Bell className="text-gray-500 dark:text-gray-400 cursor-pointer hover:text-emerald-600 transition" />
              {notifications.length > 0 && (
                <>
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                  <div className="absolute right-0 mt-4 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl p-4 hidden group-hover:block z-50">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-2 border-b border-gray-100 dark:border-gray-700 pb-2">Alerts</h4>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {notifications.map(n => (<div key={n.id} className="text-xs border-l-2 border-red-500 pl-2"><p className="font-bold text-red-600">{n.title}</p><p className="text-gray-600 dark:text-gray-400">{n.message}</p></div>))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <button onClick={() => downloadFile('export-excel', 'Report.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')} className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-700 dark:text-white px-4 py-2 rounded-lg font-bold shadow-sm transition-all text-sm"><Download size={16} /> Excel</button>
            <button onClick={() => downloadFile('export-pdf', 'Report.pdf', 'application/pdf')} className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 text-gray-700 dark:text-white px-4 py-2 rounded-lg font-bold shadow-sm transition-all text-sm"><Download size={16} /> PDF</button>
            <button onClick={() => downloadFile('export-csv', 'Report.csv', 'text/csv')} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold shadow-md shadow-emerald-200 dark:shadow-none transition-all text-sm"><Download size={16} /> CSV</button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          
          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
             <div className="space-y-8">
             
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 p-6 rounded-2xl border border-indigo-200 dark:border-indigo-700 shadow-sm flex items-center gap-4 relative overflow-hidden transition-colors">
                  <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                  <div className="p-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm text-indigo-500"><Sparkles size={24} /></div>
                  <div>
                    <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider mb-1">Smart AI Insights</h3>
                    <p className="text-indigo-800 dark:text-indigo-200 font-medium">{aiInsight || "Analyzing your data..."}</p>
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center justify-between transition-colors">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 font-semibold mb-1 flex items-center gap-2"><Activity size={16}/> Financial Health</p>
                    <h3 className={`text-4xl font-extrabold ${stats.health_score >= 80 ? 'text-emerald-500' : stats.health_score >= 50 ? 'text-amber-500' : 'text-red-500'}`}>{stats.health_score}<span className="text-lg text-gray-400 font-medium">/100</span></h3>
                  </div>
                  <div className="w-16 h-16 rounded-full border-4 border-gray-100 dark:border-gray-700 flex items-center justify-center relative">
                    <div className={`absolute inset-0 rounded-full border-4 ${stats.health_score >= 80 ? 'border-emerald-500' : stats.health_score >= 50 ? 'border-amber-500' : 'border-red-500'}`} style={{ clipPath: `polygon(0 0, 100% 0, 100% ${stats.health_score}%, 0 ${stats.health_score}%)` }}></div>
                    <TrendingUp size={24} className={stats.health_score >= 80 ? 'text-emerald-500' : stats.health_score >= 50 ? 'text-amber-500' : 'text-red-500'}/>
                  </div>
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors"><p className="text-gray-500 dark:text-gray-400 font-semibold mb-1">Total Income</p><h3 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">${stats.income.toFixed(2)}</h3></div>
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors"><p className="text-gray-500 dark:text-gray-400 font-semibold mb-1">Total Expenses</p><h3 className="text-3xl font-bold text-red-500 dark:text-red-400">${stats.expense.toFixed(2)}</h3></div>
               <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-800 shadow-sm transition-colors"><p className="text-emerald-700 dark:text-emerald-300 font-semibold mb-1">Available Balance</p><h3 className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">${availableBalance.toFixed(2)}</h3><p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1 font-medium">🔒 ${totalGoalsSaved.toFixed(2)} locked in Goals</p></div>
             </div>

             <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
               <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Monthly Cash Flow Trends</h3>
               <div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={trends} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} vertical={false} /><XAxis dataKey="month" stroke={isDark ? "#9ca3af" : "#6b7280"} /><YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} /><Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#ffffff', border: isDark ? '1px solid #374151' : '1px solid #e5e7eb', borderRadius: '8px', color: isDark ? '#f3f4f6' : '#111827' }}/><Legend wrapperStyle={{ color: isDark ? '#f3f4f6' : '#111827' }}/><Line type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={3} dot={{r: 4}} /><Line type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={3} dot={{r: 4}} /></LineChart></ResponsiveContainer></div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors"><h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Income vs Expenses</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData}><CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#374151" : "#e5e7eb"} vertical={false} /><XAxis dataKey="name" stroke={isDark ? "#9ca3af" : "#6b7280"} /><YAxis stroke={isDark ? "#9ca3af" : "#6b7280"} /><Tooltip cursor={{fill: isDark ? '#374151' : '#f3f4f6'}} contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#ffffff', border: isDark ? '1px solid #374151' : '1px solid #e5e7eb', borderRadius: '8px', color: isDark ? '#f3f4f6' : '#111827' }}/><Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} barSize={50}>{barData.map((entry, index) => (<Cell key={index} fill={entry.name === 'Income' ? '#10b981' : entry.name === 'Expenses' ? '#ef4444' : '#8b5cf6'} />))}</Bar></BarChart></ResponsiveContainer></div></div>
               <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors"><h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Expense Categories</h3>{pieData.length > 0 ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">{pieData.map((entry, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} stroke={isDark ? "#1f2937" : "#ffffff"} />)}</Pie><Tooltip contentStyle={{ backgroundColor: isDark ? '#1f2937' : '#ffffff', border: isDark ? '1px solid #374151' : '1px solid #e5e7eb', borderRadius: '8px', color: isDark ? '#f3f4f6' : '#111827' }}/><Legend wrapperStyle={{ color: isDark ? '#f3f4f6' : '#111827' }} verticalAlign="bottom" height={36} /></PieChart></ResponsiveContainer></div> : <div className="h-64 flex items-center justify-center text-gray-400">Add expenses to see chart</div>}</div>
             </div>
           </div>
          )}

          {/* INCOME TAB */}
          {activeTab === 'income' && (
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm h-fit transition-colors">
                 <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Add Income</h3>
                 <form onSubmit={handleAddIncome} className="flex flex-col gap-4">
                   <select className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={incForm.source} onChange={e => setIncForm({ ...incForm, source: e.target.value })}><option value="pocket_money">Pocket Money</option><option value="scholarship">Scholarship</option><option value="freelance">Freelance</option></select>
                   <input type="number" required placeholder="Amount ($)" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={incForm.amount} onChange={e => setIncForm({ ...incForm, amount: e.target.value })} />
                   <input required placeholder="Description" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={incForm.description} onChange={e => setIncForm({ ...incForm, description: e.target.value })} />
                   <button type="submit" className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold shadow-md shadow-emerald-200 dark:shadow-none transition-all">Add Income</button>
                 </form>
               </div>
               <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                 <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Income History</h3>
                 <div className="space-y-3">
                   {incomes.map(inc => (
                     <div key={inc.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700"><div><p className="font-bold text-gray-900 dark:text-white capitalize">{inc.source.replace('_', ' ')}</p><p className="text-sm text-gray-500 dark:text-gray-400">{inc.description} • {inc.date}</p></div><p className="font-bold text-emerald-600 dark:text-emerald-400 text-lg">+${inc.amount}</p></div>
                   ))}
                 </div>
               </div>
             </div>
          )}

          {/* EXPENSES TAB (UPDATED WITH VOICE INPUT) */}
          {activeTab === 'expenses' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm h-fit transition-colors">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Add Expense</h3>
                <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
                  <select className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-red-500" value={expForm.category} onChange={e => setExpForm({ ...expForm, category: e.target.value })}><option value="food">Food</option><option value="travel">Travel</option><option value="shopping">Shopping</option><option value="education">Education</option><option value="entertainment">Entertainment</option></select>
                  
                  <div className="relative">
                    <input type="number" required placeholder="Amount ($)" className="w-full bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-red-500 pr-12" value={expForm.amount} onChange={e => setExpForm({ ...expForm, amount: e.target.value })} />
                    <button type="button" onClick={startVoiceInput} className="absolute right-2 top-2 p-2 bg-white dark:bg-gray-600 rounded-lg shadow-sm border border-gray-200 dark:border-gray-500 hover:text-red-500 transition-colors" title="Speak Amount">
                      <Mic size={18} className="text-gray-500 dark:text-gray-300" />
                    </button>
                  </div>
                  
                  <input required placeholder="Description" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-red-500" value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} />
                  
                  <div className="flex items-center gap-2 mt-2">
                    <input type="checkbox" id="recurring" className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 dark:bg-gray-700 dark:border-gray-600" checked={expForm.is_recurring} onChange={e => setExpForm({ ...expForm, is_recurring: e.target.checked })} />
                    <label htmlFor="recurring" className="text-sm font-medium text-gray-700 dark:text-gray-300">Make this a recurring expense</label>
                  </div>
                  {expForm.is_recurring && (
                    <input type="number" required min="1" max="31" placeholder="Day of Month (e.g. 5)" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-red-500" value={expForm.recurring_day} onChange={e => setExpForm({ ...expForm, recurring_day: e.target.value })} />
                  )}

                  <button type="submit" className="mt-2 bg-red-500 hover:bg-red-400 text-white p-3 rounded-xl font-bold shadow-md shadow-red-200 dark:shadow-none transition-all">Add Expense</button>
                </form>
              </div>
              <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Expense History</h3>
                <div className="space-y-3">
                  {expenses.map(ex => (
                    <div key={ex.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700">
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white capitalize flex items-center gap-2">
                          {ex.category} 
                          {ex.is_recurring && <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full font-medium">🔄 Recurring</span>}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{ex.description} • {ex.date}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-bold text-red-500 dark:text-red-400 text-lg">-${ex.amount}</p>
                        <button onClick={() => deleteExpense(ex.id)} className="text-gray-400 hover:text-red-500 transition"><Trash2 size={18} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DEBTS TAB */}
          {activeTab === 'debts' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-2xl border border-green-200 dark:border-green-800 shadow-sm transition-colors"><p className="text-green-700 dark:text-green-400 font-semibold mb-1">Total to Receive</p><h3 className="text-3xl font-bold text-green-600 dark:text-green-400">${totalToReceive.toFixed(2)}</h3></div>
                <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl border border-red-200 dark:border-red-800 shadow-sm transition-colors"><p className="text-red-700 dark:text-red-400 font-semibold mb-1">Total to Pay Back</p><h3 className="text-3xl font-bold text-red-600 dark:text-red-400">${totalToPay.toFixed(2)}</h3></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8">
                <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm h-fit transition-colors">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Add New Record</h3>
                  <form onSubmit={handleAddDebt} className="flex flex-col gap-4">
                    <select className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={debtForm.type} onChange={e => setDebtForm({ ...debtForm, type: e.target.value })}><option value="lent">I Lent (They owe me)</option><option value="borrowed">I Borrowed (I owe them)</option></select>
                    <input required placeholder="Person's Name" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={debtForm.person_name} onChange={e => setDebtForm({ ...debtForm, person_name: e.target.value })} />
                    <input type="number" required placeholder="Amount ($)" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={debtForm.amount} onChange={e => setDebtForm({ ...debtForm, amount: e.target.value })} />
                    <button type="submit" className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold shadow-md shadow-emerald-200 dark:shadow-none transition-all">Add Record</button>
                  </form>
                </div>
                <div className="md:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Active Debts</h3>
                  <div className="space-y-3">
                    {debts.filter(d => !d.is_settled).map(d => (
                      <div key={d.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700">
                        <div><p className="font-bold text-gray-900 dark:text-white">{d.person_name}</p><p className={`text-sm font-semibold ${d.type === 'lent' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>{d.type === 'lent' ? 'Owes you' : 'You owe'}</p></div>
                        <div className="flex items-center gap-4">
                          <p className={`font-bold text-lg ${d.type === 'lent' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>${d.amount}</p>
                          <button onClick={() => settleDebt(d.id)} className="text-xs bg-gray-200 dark:bg-gray-600 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-gray-700 dark:text-gray-200 px-3 py-1 rounded-full border border-gray-300 dark:border-gray-500 transition">Settle</button>
                        </div>
                      </div>
                    ))}
                    {debts.filter(d => !d.is_settled).length === 0 && <p className="text-gray-500 dark:text-gray-400">No active debts. All settled!</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* GOALS TAB */}
          {activeTab === 'goals' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm h-fit transition-colors">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">New Savings Goal</h3>
                <form onSubmit={handleAddGoal} className="flex flex-col gap-4">
                  <input required placeholder="Goal Name" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-amber-500" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
                  <input type="number" required placeholder="Target Amount ($)" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-amber-500" value={goalForm.target_amount} onChange={e => setGoalForm({ ...goalForm, target_amount: e.target.value })} />
                  <input type="date" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-amber-500" value={goalForm.deadline} onChange={e => setGoalForm({ ...goalForm, deadline: e.target.value })} />
                  <button type="submit" className="mt-2 bg-amber-500 hover:bg-amber-400 text-white p-3 rounded-xl font-bold shadow-md shadow-amber-200 dark:shadow-none transition-all">Create Goal</button>
                </form>
              </div>
              <div className="md:col-span-2 space-y-4">
                {goals.map(goal => {
                  const progress = (Number(goal.saved_amount) / Number(goal.target_amount)) * 100 || 0;
                  return (
                    <div key={goal.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                      <div className="flex justify-between items-end mb-2">
                        <div><h4 className="text-lg font-bold text-gray-900 dark:text-white">{goal.name}</h4><p className="text-sm text-gray-500 dark:text-gray-400">Deadline: {goal.deadline || 'None'}</p></div>
                        <div className="text-right flex flex-col items-end gap-2">
                          <p className="text-amber-600 dark:text-amber-400 font-bold">${goal.saved_amount} / ${goal.target_amount}</p>
                          <button onClick={() => addFundsToGoal(goal)} className="flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-3 py-1 rounded-full border border-gray-200 dark:border-gray-600 transition"><PlusCircle size={14}/> Add Funds</button>
                        </div>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3 mt-4 overflow-hidden"><div className="bg-amber-400 h-3 rounded-full transition-all duration-1000" style={{ width: `${Math.min(progress, 100)}%` }}></div></div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-right">{progress.toFixed(1)}% Saved</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* BUDGETS TAB */}
          {activeTab === 'budgets' && (
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="md:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm h-fit transition-colors">
                 <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Set Monthly Budget</h3>
                 <form onSubmit={handleAddBudget} className="flex flex-col gap-4">
                   <input type="month" required className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500" value={budgetForm.month} onChange={e => setBudgetForm({ ...budgetForm, month: e.target.value })} />
                   <input type="number" required placeholder="Total Budget Amount ($)" className="bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-purple-500" value={budgetForm.total_amount} onChange={e => setBudgetForm({ ...budgetForm, total_amount: e.target.value })} />
                   <button type="submit" className="mt-2 bg-purple-600 hover:bg-purple-500 text-white p-3 rounded-xl font-bold shadow-md shadow-purple-200 dark:shadow-none transition-all">Set Budget</button>
                 </form>
               </div>
               <div className="md:col-span-2 space-y-4">
                 {budgets.length === 0 && <p className="text-gray-500 dark:text-gray-400">No budgets set yet. Create one to start tracking!</p>}
                 {budgets.map(b => {
                   const spent = stats.expense; 
                   const limit = Number(b.total_amount);
                   const remaining = limit - spent;
                   const percentage = (spent / limit) * 100;
                   let progressColor = "bg-emerald-500"; if (percentage > 80) progressColor = "bg-amber-500"; if (percentage > 100) progressColor = "bg-red-500";
                   return (
                    <div key={b.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                      <div className="flex justify-between items-end mb-4">
                        <div><h4 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Budget for {b.month}</h4><p className="text-gray-500 dark:text-gray-400 text-sm">Limit: ${limit.toFixed(2)}</p></div>
                        <div className="text-right"><p className={`font-bold text-2xl ${remaining < 0 ? 'text-red-500 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>${Math.abs(remaining).toFixed(2)} {remaining < 0 ? 'Over' : 'Left'}</p><p className="text-xs text-gray-500 dark:text-gray-400">Spent: ${spent.toFixed(2)}</p></div>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-4 overflow-hidden relative"><div className={`h-4 rounded-full transition-all duration-1000 ${progressColor}`} style={{ width: `${Math.min(percentage, 100)}%` }}></div></div>
                      <div className="flex justify-between mt-2 text-xs text-gray-500 dark:text-gray-400"><span>0%</span><span>{percentage > 0 ? percentage.toFixed(1) : 0}% Used</span><span>100%</span></div>
                      {remaining < 0 && (<p className="text-red-600 dark:text-red-400 text-sm mt-3 bg-red-50 dark:bg-red-900/20 p-2 rounded-lg border border-red-200 dark:border-red-800 text-center font-bold">⚠️ You have exceeded your budget by ${Math.abs(remaining).toFixed(2)}!</p>)}
                    </div>
                   )
                 })}
               </div>
             </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
             <div className="max-w-2xl space-y-6">
               <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-colors">
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Profile Settings</h3>
                 <form onSubmit={handleUpdateProfile} className="flex flex-col gap-6">
                   <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Username (Read Only)</label><input disabled value={me.username} className="w-full bg-gray-100 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed" /></div>
                   <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Monthly Income Setup ($)</label><input type="number" required placeholder="e.g. 3000" className="w-full bg-gray-50 dark:bg-gray-700 p-3 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500" value={profileForm.monthly_income} onChange={e => setProfileForm({ monthly_income: e.target.value })} /></div>
                   <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold shadow-md shadow-emerald-200 dark:shadow-none transition-all w-fit px-8">Save Changes</button>
                 </form>
               </div>
               <div className="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl border border-red-200 dark:border-red-800 shadow-sm transition-colors">
                 <h3 className="text-xl font-bold text-red-700 dark:text-red-400 mb-2">Danger Zone</h3>
                 <p className="text-sm text-red-600 dark:text-red-400 mb-6">This will permanently delete all your expenses, incomes, budgets, and savings goals.</p>
                 <button onClick={handleResetData} className="bg-red-600 hover:bg-red-500 text-white p-3 rounded-xl font-bold shadow-md shadow-red-200 dark:shadow-none transition-all w-fit px-8">Reset All Data</button>
               </div>
             </div>
          )}

        </div>
      </div>
    </div>
  )
}