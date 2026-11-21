import { useState, useEffect } from 'react'
import axios from 'axios'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, LineChart, Line } from 'recharts'
import { LayoutDashboard, Wallet, TrendingUp, Target, PieChart as PieIcon, LogOut, Download, Bell, User, Edit, Trash2, PlusCircle, Settings } from 'lucide-react'

const API = 'http://127.0.0.1:8000/api'
const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [me, setMe] = useState(null)
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [activeTab, setActiveTab] = useState('dashboard')
  
  // App Data
  const [stats, setStats] = useState({ income: 0, expense: 0, savings: 0 })
  const [expenses, setExpenses] = useState([])
  const [incomes, setIncomes] = useState([])
  const [goals, setGoals] = useState([])
  const [budgets, setBudgets] = useState([])
  const [notifications, setNotifications] = useState([])
  const [trends, setTrends] = useState([])
  
  // Forms
  const [expForm, setExpForm] = useState({ category: 'food', amount: '', description: '' })
  const [incForm, setIncForm] = useState({ source: 'pocket_money', amount: '', description: '' })
  const [goalForm, setGoalForm] = useState({ name: '', target_amount: '', deadline: '' })
  const [budgetForm, setBudgetForm] = useState({ month: new Date().toISOString().slice(0, 7), total_amount: '' })
  const [profileForm, setProfileForm] = useState({ monthly_income: '' })

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } }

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

  // --- CRUD HANDLERS ---
  const handleAddExpense = async (e) => {
    e.preventDefault()
    await axios.post(`${API}/expenses/`, { ...expForm, date: new Date().toISOString().split('T')[0] }, authHeaders)
    setExpForm({ category: 'food', amount: '', description: '' })
    refreshData()
  }

  const deleteExpense = async (id) => {
    if (window.confirm("Delete this expense?")) {
      await axios.delete(`${API}/expenses/${id}/`, authHeaders)
      refreshData()
    }
  }

  const editExpense = async (exp) => {
    const newAmount = window.prompt("Enter new amount:", exp.amount)
    const newDesc = window.prompt("Enter new description:", exp.description)
    if (newAmount && newDesc) {
      await axios.patch(`${API}/expenses/${exp.id}/`, { amount: newAmount, description: newDesc }, authHeaders)
      refreshData()
    }
  }

  const handleAddGoal = async (e) => {
    e.preventDefault()
    await axios.post(`${API}/goals/`, goalForm, authHeaders)
    setGoalForm({ name: '', target_amount: '', deadline: '' })
    refreshData()
  }

  const addFundsToGoal = async (goal) => {
    const amountToAdd = window.prompt(`How much to add to "${goal.name}"?`)
    if (amountToAdd) {
      const newSaved = parseFloat(goal.saved_amount) + parseFloat(amountToAdd)
      await axios.patch(`${API}/goals/${goal.id}/`, { saved_amount: newSaved }, authHeaders)
      refreshData()
    }
  }

  const handleAddIncome = async (e) => {
    e.preventDefault()
    await axios.post(`${API}/incomes/`, { ...incForm, date: new Date().toISOString().split('T')[0] }, authHeaders)
    setIncForm({ source: 'pocket_money', amount: '', description: '' })
    refreshData()
  }

  const handleAddBudget = async (e) => {
    e.preventDefault()
    await axios.post(`${API}/budgets/`, budgetForm, authHeaders)
    setBudgetForm({ month: new Date().toISOString().slice(0, 7), total_amount: '' })
    refreshData()
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    await axios.patch(`${API}/me/`, { profile: { monthly_income: profileForm.monthly_income } }, authHeaders)
    alert("Profile Updated Successfully!")
    refreshData()
  }

  // --- RESET DATA ---
  const handleResetData = async () => {
    if (window.confirm("Are you sure you want to delete ALL your data? This cannot be undone.")) {
      await axios.post(`${API}/clear-data/`, {}, authHeaders)
      refreshData()
      alert("All data has been reset!")
    }
  }

  // --- EXPORT HANDLERS ---
  const downloadFile = async (endpoint, filename, type) => {
    const res = await axios.get(`${API}/${endpoint}/`, { ...authHeaders, responseType: 'blob' })
    const blob = new Blob([res.data], { type: type })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  }

  if (!me) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-emerald-50 p-4">
      <form onSubmit={submitAuth} className="bg-white p-10 rounded-3xl shadow-2xl shadow-emerald-100 w-full max-w-md border border-emerald-100">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-emerald-500 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-emerald-200">
            <Wallet className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">BudgetBuddy</h1>
        </div>
        <div className="space-y-4">
          <input className="w-full bg-gray-50 text-gray-900 px-5 py-4 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 transition" placeholder="Username" required onChange={e => setForm({ ...form, username: e.target.value })} />
          {mode === 'register' && <input className="w-full bg-gray-50 text-gray-900 px-5 py-4 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 transition" placeholder="Email" type="email" required onChange={e => setForm({ ...form, email: e.target.value })} />}
          <input type="password" className="w-full bg-gray-50 text-gray-900 px-5 py-4 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-500 transition" placeholder="Password" required onChange={e => setForm({ ...form, password: e.target.value })} />
          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-200 transition-all transform hover:-translate-y-1">{mode === 'login' ? 'Sign In' : 'Create Account'}</button>
        </div>
        <p className="text-center text-gray-500 mt-6 cursor-pointer hover:text-emerald-600 transition" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}</p>
      </form>
    </div>
  )

  const pieData = expenses.reduce((acc, exp) => {
    const existing = acc.find(item => item.name === exp.category)
    if (existing) existing.value += Number(exp.amount)
    else acc.push({ name: exp.category, value: Number(exp.amount) })
    return acc;
  }, []);

  const barData = [ { name: 'Income', amount: stats.income }, { name: 'Expenses', amount: stats.expense }, { name: 'Savings', amount: stats.savings } ]
  const totalGoalsSaved = goals.reduce((acc, goal) => acc + Number(goal.saved_amount), 0);
  const availableBalance = stats.savings - totalGoalsSaved;

  return (
    <div className="flex h-screen bg-gray-50 text-gray-800 font-sans">
      {/* SIDEBAR */}
      <div className="w-72 bg-white border-r border-gray-200 flex flex-col justify-between">
        <div>
          <div className="p-6 flex items-center gap-3 border-b border-gray-100">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200"><Wallet className="text-white w-5 h-5" /></div>
            <h1 className="text-xl font-bold text-gray-900 tracking-wide">BudgetBuddy</h1>
          </div>
          <nav className="p-4 space-y-2 mt-4">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'dashboard' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><LayoutDashboard size={20} /> Dashboard</button>
            <button onClick={() => setActiveTab('income')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'income' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><TrendingUp size={20} /> Income</button>
            <button onClick={() => setActiveTab('expenses')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'expenses' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><Wallet size={20} /> Expenses</button>
            <button onClick={() => setActiveTab('goals')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'goals' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><Target size={20} /> Savings Goals</button>
            <button onClick={() => setActiveTab('budgets')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'budgets' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><PieIcon size={20} /> Budgets</button>
            <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition ${activeTab === 'settings' ? 'bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200' : 'hover:bg-gray-50 text-gray-600'}`}><Settings size={20} /> Settings</button>
          </nav>
        </div>
        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 px-4 py-3 mb-4 bg-gray-50 rounded-xl">
            <User size={20} className="text-emerald-600" />
            <div><p className="text-sm font-bold text-gray-900">{me.username}</p><p className="text-xs text-gray-500 capitalize">{me.role}</p></div>
          </div>
          <button onClick={logout} className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-red-500 hover:text-white text-gray-700 font-bold py-3 rounded-xl transition-all"><LogOut size={18} /> Sign Out</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <h2 className="text-2xl font-bold text-gray-900 capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <div className="relative group mr-2">
              <Bell className="text-gray-500 cursor-pointer hover:text-emerald-600 transition" />
              {notifications.length > 0 && (
                <>
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                  <div className="absolute right-0 mt-4 w-72 bg-white border border-gray-200 rounded-xl shadow-xl p-4 hidden group-hover:block z-50">
                    <h4 className="text-sm font-bold text-gray-900 mb-2 border-b border-gray-100 pb-2">Alerts</h4>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {notifications.map(n => (
                        <div key={n.id} className="text-xs border-l-2 border-red-500 pl-2">
                          <p className="font-bold text-red-600">{n.title}</p>
                          <p className="text-gray-600">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <button onClick={() => downloadFile('export-excel', 'Report.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')} className="flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-bold shadow-sm transition-all text-sm">
              <Download size={16} /> Excel
            </button>
            <button onClick={() => downloadFile('export-pdf', 'Report.pdf', 'application/pdf')} className="flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-bold shadow-sm transition-all text-sm">
              <Download size={16} /> PDF
            </button>
            <button onClick={() => downloadFile('export-csv', 'Report.csv', 'text/csv')} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold shadow-md shadow-emerald-200 transition-all text-sm">
              <Download size={16} /> CSV
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          
          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
             <div className="space-y-8">
             <div className="grid grid-cols-3 gap-6">
               <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                 <p className="text-gray-500 font-semibold mb-1">Total Income</p>
                 <h3 className="text-3xl font-bold text-emerald-600">${stats.income.toFixed(2)}</h3>
               </div>
               <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                 <p className="text-gray-500 font-semibold mb-1">Total Expenses</p>
                 <h3 className="text-3xl font-bold text-red-500">${stats.expense.toFixed(2)}</h3>
               </div>
               <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-200 shadow-sm">
                 <p className="text-emerald-700 font-semibold mb-1">Available Balance</p>
                 <h3 className="text-3xl font-bold text-emerald-700">${availableBalance.toFixed(2)}</h3>
                 <p className="text-xs text-emerald-600 mt-1 font-medium">🔒 ${totalGoalsSaved.toFixed(2)} locked in Goals</p>
               </div>
             </div>

             <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
               <h3 className="text-lg font-bold text-gray-900 mb-4">Monthly Cash Flow Trends</h3>
               <div className="h-72">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={trends} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                     <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                     <XAxis dataKey="month" stroke="#6b7280" />
                     <YAxis stroke="#6b7280" />
                     <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', color: '#111827' }}/>
                     <Legend />
                     <Line type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={3} dot={{r: 4}} activeDot={{r: 8}} />
                     <Line type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={3} dot={{r: 4}} activeDot={{r: 8}} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>

             <div className="grid grid-cols-2 gap-6">
               <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm"><h3 className="text-lg font-bold text-gray-900 mb-4">Income vs Expenses</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} /><XAxis dataKey="name" stroke="#6b7280" /><YAxis stroke="#6b7280" /><Tooltip cursor={{fill: '#f3f4f6'}} contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', color: '#111827' }}/><Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} barSize={50}>{barData.map((entry, index) => (<Cell key={index} fill={entry.name === 'Income' ? '#10b981' : entry.name === 'Expenses' ? '#ef4444' : '#8b5cf6'} />))}</Bar></BarChart></ResponsiveContainer></div></div>
               <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm"><h3 className="text-lg font-bold text-gray-900 mb-4">Expense Categories</h3>{pieData.length > 0 ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">{pieData.map((entry, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} stroke="#ffffff" />)}</Pie><Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', color: '#111827' }}/><Legend verticalAlign="bottom" height={36} /></PieChart></ResponsiveContainer></div> : <div className="h-64 flex items-center justify-center text-gray-400">Add expenses to see chart</div>}</div>
             </div>
           </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
             <div className="max-w-2xl space-y-6">
               <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
                 <h3 className="text-xl font-bold text-gray-900 mb-6">Profile Settings</h3>
                 <form onSubmit={handleUpdateProfile} className="flex flex-col gap-6">
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">Username (Read Only)</label>
                     <input disabled value={me.username} className="w-full bg-gray-100 p-3 rounded-xl border border-gray-200 text-gray-500 cursor-not-allowed" />
                   </div>
                   <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income Setup ($)</label>
                     <input type="number" required placeholder="e.g. 3000" className="w-full bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-emerald-500" value={profileForm.monthly_income} onChange={e => setProfileForm({ monthly_income: e.target.value })} />
                   </div>
                   <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold shadow-md shadow-emerald-200 transition-all w-fit px-8">Save Changes</button>
                 </form>
               </div>

               <div className="bg-red-50 p-8 rounded-2xl border border-red-200 shadow-sm">
                 <h3 className="text-xl font-bold text-red-700 mb-2">Danger Zone</h3>
                 <p className="text-sm text-red-600 mb-6">This will permanently delete all your expenses, incomes, budgets, and savings goals so you can start fresh. Your account will remain active.</p>
                 <button onClick={handleResetData} className="bg-red-600 hover:bg-red-500 text-white p-3 rounded-xl font-bold shadow-md shadow-red-200 transition-all w-fit px-8">
                   Reset All Data
                 </button>
               </div>
             </div>
          )}

          {/* INCOME TAB */}
          {activeTab === 'income' && (
             <div className="grid grid-cols-3 gap-8">
               <div className="col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-fit">
                 <h3 className="text-lg font-bold text-gray-900 mb-6">Add Income</h3>
                 <form onSubmit={handleAddIncome} className="flex flex-col gap-4">
                   <select className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-emerald-500" value={incForm.source} onChange={e => setIncForm({ ...incForm, source: e.target.value })}><option value="pocket_money">Pocket Money</option><option value="scholarship">Scholarship</option><option value="freelance">Freelance</option></select>
                   <input type="number" required placeholder="Amount ($)" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-emerald-500" value={incForm.amount} onChange={e => setIncForm({ ...incForm, amount: e.target.value })} />
                   <input required placeholder="Description" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-emerald-500" value={incForm.description} onChange={e => setIncForm({ ...incForm, description: e.target.value })} />
                   <button type="submit" className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white p-3 rounded-xl font-bold shadow-md shadow-emerald-200 transition-all">Add Income</button>
                 </form>
               </div>
               <div className="col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                 <h3 className="text-lg font-bold text-gray-900 mb-6">Income History</h3>
                 <div className="space-y-3">
                   {incomes.map(inc => (
                     <div key={inc.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100"><div><p className="font-bold text-gray-900 capitalize">{inc.source.replace('_', ' ')}</p><p className="text-sm text-gray-500">{inc.description} • {inc.date}</p></div><p className="font-bold text-emerald-600 text-lg">+${inc.amount}</p></div>
                   ))}
                 </div>
               </div>
             </div>
          )}

          {/* EXPENSES TAB */}
          {activeTab === 'expenses' && (
            <div className="grid grid-cols-3 gap-8">
              <div className="col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-fit">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Add Expense</h3>
                <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
                  <select className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-red-500" value={expForm.category} onChange={e => setExpForm({ ...expForm, category: e.target.value })}><option value="food">Food</option><option value="travel">Travel</option><option value="shopping">Shopping</option><option value="education">Education</option><option value="entertainment">Entertainment</option></select>
                  <input type="number" required placeholder="Amount ($)" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-red-500" value={expForm.amount} onChange={e => setExpForm({ ...expForm, amount: e.target.value })} />
                  <input required placeholder="Description" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-red-500" value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} />
                  <button type="submit" className="mt-2 bg-red-500 hover:bg-red-400 text-white p-3 rounded-xl font-bold shadow-md shadow-red-200 transition-all">Add Expense</button>
                </form>
              </div>
              <div className="col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Expense History</h3>
                <div className="space-y-3">
                  {expenses.map(ex => (
                    <div key={ex.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <div><p className="font-bold text-gray-900 capitalize">{ex.category}</p><p className="text-sm text-gray-500">{ex.description} • {ex.date}</p></div>
                      <div className="flex items-center gap-4">
                        <p className="font-bold text-red-500 text-lg">-${ex.amount}</p>
                        <button onClick={() => editExpense(ex)} className="text-gray-400 hover:text-emerald-600 transition"><Edit size={18} /></button>
                        <button onClick={() => deleteExpense(ex.id)} className="text-gray-400 hover:text-red-500 transition"><Trash2 size={18} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* GOALS TAB */}
          {activeTab === 'goals' && (
            <div className="grid grid-cols-3 gap-8">
              <div className="col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-fit">
                <h3 className="text-lg font-bold text-gray-900 mb-6">New Savings Goal</h3>
                <form onSubmit={handleAddGoal} className="flex flex-col gap-4">
                  <input required placeholder="Goal Name" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-amber-500" value={goalForm.name} onChange={e => setGoalForm({ ...goalForm, name: e.target.value })} />
                  <input type="number" required placeholder="Target Amount ($)" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-amber-500" value={goalForm.target_amount} onChange={e => setGoalForm({ ...goalForm, target_amount: e.target.value })} />
                  <input type="date" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-amber-500" value={goalForm.deadline} onChange={e => setGoalForm({ ...goalForm, deadline: e.target.value })} />
                  <button type="submit" className="mt-2 bg-amber-500 hover:bg-amber-400 text-white p-3 rounded-xl font-bold shadow-md shadow-amber-200 transition-all">Create Goal</button>
                </form>
              </div>
              <div className="col-span-2 space-y-4">
                {goals.map(goal => {
                  const progress = (Number(goal.saved_amount) / Number(goal.target_amount)) * 100 || 0;
                  return (
                    <div key={goal.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                      <div className="flex justify-between items-end mb-2">
                        <div><h4 className="text-lg font-bold text-gray-900">{goal.name}</h4><p className="text-sm text-gray-500">Deadline: {goal.deadline || 'None'}</p></div>
                        <div className="text-right flex flex-col items-end gap-2">
                          <p className="text-amber-600 font-bold">${goal.saved_amount} / ${goal.target_amount}</p>
                          <button onClick={() => addFundsToGoal(goal)} className="flex items-center gap-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full border border-gray-200 transition"><PlusCircle size={14}/> Add Funds</button>
                        </div>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3 mt-4 overflow-hidden">
                        <div className="bg-amber-400 h-3 rounded-full transition-all duration-1000" style={{ width: `${Math.min(progress, 100)}%` }}></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2 text-right">{progress.toFixed(1)}% Saved</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* BUDGETS TAB */}
          {activeTab === 'budgets' && (
             <div className="grid grid-cols-3 gap-8">
               <div className="col-span-1 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm h-fit">
                 <h3 className="text-lg font-bold text-gray-900 mb-6">Set Monthly Budget</h3>
                 <form onSubmit={handleAddBudget} className="flex flex-col gap-4">
                   <input type="month" required className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-purple-500" value={budgetForm.month} onChange={e => setBudgetForm({ ...budgetForm, month: e.target.value })} />
                   <input type="number" required placeholder="Total Budget Amount ($)" className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-gray-900 focus:outline-none focus:border-purple-500" value={budgetForm.total_amount} onChange={e => setBudgetForm({ ...budgetForm, total_amount: e.target.value })} />
                   <button type="submit" className="mt-2 bg-purple-600 hover:bg-purple-500 text-white p-3 rounded-xl font-bold shadow-md shadow-purple-200 transition-all">Set Budget</button>
                 </form>
               </div>
               <div className="col-span-2 space-y-4">
                 {budgets.length === 0 && <p className="text-gray-500">No budgets set yet. Create one to start tracking!</p>}
                 {budgets.map(b => {
                   const spent = stats.expense; 
                   const limit = Number(b.total_amount);
                   const remaining = limit - spent;
                   const percentage = (spent / limit) * 100;
                   let progressColor = "bg-emerald-500"; if (percentage > 80) progressColor = "bg-amber-500"; if (percentage > 100) progressColor = "bg-red-500";
                   return (
                    <div key={b.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                      <div className="flex justify-between items-end mb-4">
                        <div><h4 className="text-lg font-bold text-gray-900 mb-1">Budget for {b.month}</h4><p className="text-gray-500 text-sm">Limit: ${limit.toFixed(2)}</p></div>
                        <div className="text-right"><p className={`font-bold text-2xl ${remaining < 0 ? 'text-red-500' : 'text-emerald-600'}`}>${Math.abs(remaining).toFixed(2)} {remaining < 0 ? 'Over' : 'Left'}</p><p className="text-xs text-gray-500">Spent: ${spent.toFixed(2)}</p></div>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden relative"><div className={`h-4 rounded-full transition-all duration-1000 ${progressColor}`} style={{ width: `${Math.min(percentage, 100)}%` }}></div></div>
                      <div className="flex justify-between mt-2 text-xs text-gray-500"><span>0%</span><span>{percentage > 0 ? percentage.toFixed(1) : 0}% Used</span><span>100%</span></div>
                      {remaining < 0 && (<p className="text-red-600 text-sm mt-3 bg-red-50 p-2 rounded-lg border border-red-200 text-center font-bold">⚠️ You have exceeded your budget by ${Math.abs(remaining).toFixed(2)}!</p>)}
                    </div>
                   )
                 })}
               </div>
             </div>
          )}

        </div>
      </div>
    </div>
  )
}