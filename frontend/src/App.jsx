import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard, Wallet, TrendingUp, TrendingDown,
  Target, CreditCard, LogOut, Menu, X, Sun, Moon,
  Plus, Trash2, RefreshCw, PiggyBank, Loader2, AlertCircle
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts";

const API = "https://budgetbuddy-backend-jlsd.onrender.com/api";

const COLORS = ["#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "income", label: "Income", icon: TrendingUp },
  { id: "expenses", label: "Expenses", icon: Wallet },
  { id: "budgets", label: "Budgets", icon: CreditCard },
  { id: "goals", label: "Savings Goals", icon: Target },
  { id: "debts", label: "Debt Tracker", icon: PiggyBank },
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const getError = (error) =>
  error.response?.data?.detail ||
  error.response?.data?.message ||
  error.response?.data?.error ||
  (typeof error.response?.data === "object" ? JSON.stringify(error.response.data) : null) ||
  "Something went wrong. Please try again.";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("access_token") || "");
  const [isDark, setIsDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false); // NEW: Stops double clicking
  const [authLoading, setAuthLoading] = useState(false);
  const [expenseLoading, setExpenseLoading] = useState(false);
  
  const [error, setError] = useState("");
  const [authError, setAuthError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("login");

  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [debts, setDebts] = useState([]);

  const [expForm, setExpForm] = useState({
    category: "food", amount: "", description: "", is_recurring: false, recurring_day: "",
  });
  const [incomeForm, setIncomeForm] = useState({ source: "Salary", amount: "", description: "" });
  const [budgetForm, setBudgetForm] = useState({ category: "food", amount: "" });
  const [goalForm, setGoalForm] = useState({ name: "", target_amount: "", saved_amount: "" });
  const [debtForm, setDebtForm] = useState({ person_name: "", amount: "", description: "" });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const authHeaders = useMemo(() => ({
    headers: { Authorization: `Bearer ${token}` },
    timeout: 60000, // 60 seconds timeout for all requests
  }), [token]);

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setToken("");
    setExpenses([]); setIncomes([]); setBudgets([]); setGoals([]); setDebts([]);
  };

  const refreshData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const requests = await Promise.allSettled([
        axios.get(`${API}/expenses/`, authHeaders),
        axios.get(`${API}/incomes/`, authHeaders),
        axios.get(`${API}/budgets/`, authHeaders),
        axios.get(`${API}/goals/`, authHeaders),
        axios.get(`${API}/debts/`, authHeaders),
      ]);

      const setters = [setExpenses, setIncomes, setBudgets, setGoals, setDebts];
      requests.forEach((result, index) => {
        if (result.status === "fulfilled") {
          const data = result.value.data;
          setters[index](Array.isArray(data) ? data : data.results || data.data || []);
        }
      });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) refreshData();
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const endpoint = authMode === "login" ? "token/" : "register/";
      const response = await axios.post(`${API}/${endpoint}`, {
        email: email, username: email, password: password,
      }, { timeout: 60000 });

      const access = response.data.access || response.data.token;
      if (!access) throw new Error("Authentication token was not returned.");

      localStorage.setItem("access_token", access);
      if (response.data.refresh) localStorage.setItem("refresh_token", response.data.refresh);
      setToken(access);
    } catch (err) {
      if (err.code === 'ECONNABORTED') {
        setAuthError("Server is waking up. Please try again in a minute.");
      } else {
        setAuthError(getError(err));
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expForm.amount || Number(expForm.amount) <= 0) return setError("Please enter a valid amount.");
    if (expenseLoading) return; // Prevent double click

    setExpenseLoading(true);
    setError("");

    try {
      const expenseData = {
        ...expForm,
        amount: Number(expForm.amount),
        date: new Date().toISOString().split("T")[0],
      };
      if (!expenseData.is_recurring) delete expenseData.recurring_day;

      await axios.post(`${API}/expenses/`, expenseData, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        timeout: 90000,
      });

      setExpForm({ category: "food", amount: "", description: "", is_recurring: false, recurring_day: "" });
      await refreshData();
    } catch (error) {
      setError("Expense could not be added: " + getError(error));
    } finally {
      setExpenseLoading(false);
    }
  };

  // Updated functions with loading states to prevent duplicates
  const handleAddIncome = async (e) => { 
    e.preventDefault(); 
    if (actionLoading) return;
    setActionLoading(true); 
    try { 
      await axios.post(`${API}/incomes/`, { ...incomeForm, amount: Number(incomeForm.amount) }, authHeaders); 
      setIncomeForm({ source: "Salary", amount: "", description: "" }); 
      await refreshData(); 
    } catch (err) { setError(getError(err)); } finally { setActionLoading(false); } 
  };

  const handleAddBudget = async (e) => { 
    e.preventDefault(); 
    if (actionLoading) return;
    setActionLoading(true); 
    try { 
      await axios.post(`${API}/budgets/`, { category: budgetForm.category, amount: Number(budgetForm.amount) }, authHeaders); 
      setBudgetForm({ category: "food", amount: "" }); 
      await refreshData(); 
    } catch (err) { setError(getError(err)); } finally { setActionLoading(false); } 
  };

  const handleAddGoal = async (e) => { 
    e.preventDefault(); 
    if (actionLoading) return;
    setActionLoading(true); 
    try { 
      await axios.post(`${API}/goals/`, { name: goalForm.name, target_amount: Number(goalForm.target_amount), saved_amount: Number(goalForm.saved_amount) || 0 }, authHeaders); 
      setGoalForm({ name: "", target_amount: "", saved_amount: "" }); 
      await refreshData(); 
    } catch (err) { setError(getError(err)); } finally { setActionLoading(false); } 
  };

  const handleAddDebt = async (e) => { 
    e.preventDefault(); 
    if (actionLoading) return;
    setActionLoading(true); 
    try { 
      await axios.post(`${API}/debts/`, { person_name: debtForm.person_name, amount: Number(debtForm.amount), description: debtForm.description }, authHeaders); 
      setDebtForm({ person_name: "", amount: "", description: "" }); 
      await refreshData(); 
    } catch (err) { setError(getError(err)); } finally { setActionLoading(false); } 
  };

  const handleDelete = async (type, id) => { 
    if (!window.confirm("Delete this record?")) return; 
    try { 
      await axios.delete(`${API}/${type}/${id}/`, authHeaders); 
      await refreshData(); 
    } catch (err) { setError(getError(err)); } 
  };

  const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalIncome = incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const balance = totalIncome - totalExpenses;
  const categoryData = Object.values(expenses.reduce((acc, item) => {
      const category = item.category || "Other";
      acc[category] ??= { name: category, value: 0 };
      acc[category].value += Number(item.amount || 0);
      return acc;
    }, {}));

  const cardClass = "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 transition-colors duration-300";
  const inputClass = "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white transition-colors duration-300";
  const buttonClass = "flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50";
  
  const field = (label, value, onChange, placeholder, type = "text") => (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{label}</span>
      <input type={type} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required />
    </label>
  );

  const recordList = (items, type, nameField = "description") => (
    <div className="space-y-3">
      {items.length === 0 && <p className="py-8 text-center text-gray-500 dark:text-gray-400">No records yet.</p>}
      {items.map((item) => (
        <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900 dark:text-white">{item[nameField] || item.category || item.source || "Record"}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{item.date || item.created_at || ""}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-bold text-gray-900 dark:text-white">{money(item.amount)}</span>
            <button type="button" onClick={() => handleDelete(type, item.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"><Trash2 size={17} /></button>
          </div>
        </div>
      ))}
    </div>
  );

  if (!token) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-100 p-4 dark:bg-gray-950 transition-colors duration-300">
        <div className={`${cardClass} w-full max-w-md space-y-6`}>
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white"><Wallet size={28} /></div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">BudgetBuddy</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Plan smarter. Spend consciously.</p>
          </div>

          {authError && <div className="rounded-xl bg-red-100 p-3 text-sm text-red-700 flex items-center gap-2 dark:bg-red-950 dark:text-red-200"><AlertCircle size={16}/> {authError}</div>}

          <form onSubmit={handleAuth} className="space-y-4">
            {field("Email", email, setEmail, "Enter your email", "email")}
            {field("Password", password, setPassword, "Enter your password", "password")}
            <button className={`${buttonClass} w-full`} disabled={authLoading}>
              {authLoading ? <><Loader2 className="animate-spin" size={18}/> Waking up server...</> : authMode === "login" ? "Login" : "Create Account"}
            </button>
          </form>

          <button type="button" onClick={() => setAuthMode(authMode === "login" ? "register" : "login")} className="w-full text-sm text-indigo-600 dark:text-indigo-400">
            {authMode === "login" ? "Don't have an account? Register" : "Already registered? Login"}
          </button>

          <button type="button" onClick={() => setIsDark(!isDark)} className="mx-auto flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            {isDark ? <Sun size={17} /> : <Moon size={17} />} Change theme
          </button>
        </div>
      </div>
    );
  }

  const renderDashboard = () => (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold sm:text-3xl text-gray-900 dark:text-white">Dashboard</h2><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Your financial overview at a glance.</p></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Total Income", value: totalIncome, icon: TrendingUp, color: "text-green-500" },{ label: "Total Expenses", value: totalExpenses, icon: TrendingDown, color: "text-red-500" },{ label: "Available Balance", value: balance, icon: Wallet, color: "text-indigo-500" },{ label: "Savings Goals", value: goals.length, icon: Target, color: "text-amber-500", isCount: true }].map((item) => (
          <div key={item.label} className={cardClass}>
            <div className="flex items-center justify-between"><span className="text-sm text-gray-500 dark:text-gray-400">{item.label}</span><item.icon className={item.color} size={22} /></div>
            <p className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">{item.isCount ? item.value : money(item.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
        <div className={cardClass}>
          <h3 className="mb-5 font-bold text-gray-900 dark:text-white">Expense by Category</h3>
          {categoryData.length ? (
            <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={90} label>{categoryData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer></div>
          ) : <p className="py-16 text-center text-gray-500 dark:text-gray-400">Add expenses to see your chart.</p>}
        </div>
        <div className={cardClass}>
          <h3 className="mb-5 font-bold text-gray-900 dark:text-white">Income vs Expenses</h3>
          <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ name: "Income", amount: totalIncome },{ name: "Expenses", amount: totalExpenses }]}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip formatter={(value) => money(value)} /><Legend /><Bar dataKey="amount" fill="#6366f1" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="mb-4 flex items-center justify-between"><h3 className="font-bold text-gray-900 dark:text-white">Recent Expenses</h3><button type="button" onClick={() => setActiveTab("expenses")} className="text-sm text-indigo-600 dark:text-indigo-400">View all</button></div>
        {recordList(expenses.slice(0, 5), "expenses")}
      </div>
    </div>
  );

  const renderTransactions = (type) => {
    const isExpense = type === "expenses";
    const items = isExpense ? expenses : incomes;
    return (
      <div className="space-y-5">
        <div><h2 className="text-2xl font-bold text-gray-900 dark:text-white">{isExpense ? "Expenses" : "Income"}</h2><p className="text-sm text-gray-500 dark:text-gray-400">Manage your {type} records.</p></div>
        <form onSubmit={isExpense ? handleAddExpense : handleAddIncome} className={`${cardClass} grid grid-cols-1 gap-4 sm:grid-cols-2`}>
          {isExpense ? (
            <>
              <label className="space-y-2"><span className="text-sm text-gray-600 dark:text-gray-300">Category</span><select className={inputClass} value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>{["food", "travel", "shopping", "education", "entertainment", "health", "other"].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
              {field("Amount", expForm.amount, (v) => setExpForm({ ...expForm, amount: v }), "Enter amount", "number")}
              <div className="sm:col-span-2">{field("Description", expForm.description, (v) => setExpForm({ ...expForm, description: v }), "Expense details")}</div>
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"><input type="checkbox" checked={expForm.is_recurring} onChange={(e) => setExpForm({ ...expForm, is_recurring: e.target.checked })} /> Recurring expense</label>
              {expForm.is_recurring && field("Recurring day", expForm.recurring_day, (v) => setExpForm({ ...expForm, recurring_day: v }), "Day of month", "number")}
            </>
          ) : (
            <>
              {field("Income Source", incomeForm.source, (v) => setIncomeForm({ ...incomeForm, source: v }), "Salary / Scholarship")}
              {field("Amount", incomeForm.amount, (v) => setIncomeForm({ ...incomeForm, amount: v }), "Enter amount", "number")}
              <div className="sm:col-span-2">{field("Description", incomeForm.description, (v) => setIncomeForm({ ...incomeForm, description: v }), "Details")}</div>
            </>
          )}
          <button className={`${buttonClass} sm:col-span-2`} disabled={isExpense ? expenseLoading : actionLoading}>
            {isExpense ? (expenseLoading ? <><Loader2 className="animate-spin" size={18}/> Adding...</> : <><Plus size={18} /> Add Expense</>) : (actionLoading ? <><Loader2 className="animate-spin" size={18}/> Adding...</> : <><Plus size={18} /> Add Income</>)}
          </button>
        </form>
        <div className={cardClass}><h3 className="mb-4 font-bold text-gray-900 dark:text-white">Transaction History</h3>{recordList(items, type, isExpense ? "description" : "source")}</div>
      </div>
    );
  };

  const renderBudgets = () => ( <div className="space-y-5"><h2 className="text-2xl font-bold text-gray-900 dark:text-white">Monthly Budgets</h2><form onSubmit={handleAddBudget} className={`${cardClass} grid gap-4 sm:grid-cols-2`}><label className="space-y-2"><span className="text-sm text-gray-600 dark:text-gray-300">Category</span><select className={inputClass} value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>{["food", "travel", "shopping", "education", "entertainment", "other"].map((x) => <option key={x}>{x}</option>)}</select></label>{field("Limit", budgetForm.amount, (v) => setBudgetForm({ ...budgetForm, amount: v }), "Budget amount", "number")}<button className={`${buttonClass} sm:col-span-2`} disabled={actionLoading}>{actionLoading ? <Loader2 className="animate-spin" size={18}/> : <Plus size={18} />} Add Budget</button></form><div className="grid gap-4 md:grid-cols-2">{budgets.map((item) => { const spent = expenses.filter((e) => e.category === item.category).reduce((sum, e) => sum + Number(e.amount || 0), 0); const limit = Number(item.amount || item.limit || 0); const percent = limit ? Math.min((spent / limit) * 100, 100) : 0; return ( <div className={cardClass} key={item.id}><div className="flex justify-between"><h3 className="font-bold capitalize text-gray-900 dark:text-white">{item.category}</h3><button onClick={() => handleDelete("budgets", item.id)} className="text-red-500"><Trash2 size={18} /></button></div><p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{money(spent)} spent of {money(limit)}</p><div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><div className={`h-full rounded-full ${percent >= 100 ? "bg-red-500" : "bg-indigo-500"}`} style={{ width: `${percent}%` }} /></div><p className="mt-2 text-right text-xs text-gray-500 dark:text-gray-400">{percent.toFixed(0)}% used</p></div> ); })}</div></div> );
  
  const renderGoals = () => ( <div className="space-y-5"><h2 className="text-2xl font-bold text-gray-900 dark:text-white">Savings Goals</h2><form onSubmit={handleAddGoal} className={`${cardClass} grid gap-4 sm:grid-cols-2`}>{field("Goal Name", goalForm.name, (v) => setGoalForm({ ...goalForm, name: v }), "New laptop")}{field("Target Amount", goalForm.target_amount, (v) => setGoalForm({ ...goalForm, target_amount: v }), "Target", "number")}{field("Saved Amount", goalForm.saved_amount, (v) => setGoalForm({ ...goalForm, saved_amount: v }), "Already saved", "number")}<button className={`${buttonClass} sm:col-span-2`} disabled={actionLoading}>{actionLoading ? <Loader2 className="animate-spin" size={18}/> : <Plus size={18} />} Add Goal</button></form><div className="grid gap-4 md:grid-cols-2">{goals.map((goal) => { const target = Number(goal.target_amount || goal.target || 0); const saved = Number(goal.saved_amount || goal.current_amount || 0); const percent = target ? Math.min(saved / target * 100, 100) : 0; return ( <div className={cardClass} key={goal.id}><div className="flex justify-between"><h3 className="font-bold text-gray-900 dark:text-white">{goal.name}</h3><button onClick={() => handleDelete("goals", goal.id)} className="text-red-500"><Trash2 size={18} /></button></div><p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{money(saved)} saved / {money(target)}</p><div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><div className="h-full rounded-full bg-green-500" style={{ width: `${percent}%` }} /></div><p className="mt-2 text-right text-xs text-gray-500 dark:text-gray-400">{percent.toFixed(0)}% complete</p></div> ); })}</div></div> );
  
  const renderDebts = () => ( <div className="space-y-5"><h2 className="text-2xl font-bold text-gray-900 dark:text-white">Debt Tracker</h2><form onSubmit={handleAddDebt} className={`${cardClass} grid gap-4 sm:grid-cols-2`}>{field("Person / Description", debtForm.person_name, (v) => setDebtForm({ ...debtForm, person_name: v }), "Person name")}{field("Amount", debtForm.amount, (v) => setDebtForm({ ...debtForm, amount: v }), "Amount", "number")}<div className="sm:col-span-2">{field("Details", debtForm.description, (v) => setDebtForm({ ...debtForm, description: v }), "Debt details")}</div><button className={`${buttonClass} sm:col-span-2`} disabled={actionLoading}>{actionLoading ? <Loader2 className="animate-spin" size={18}/> : <Plus size={18} />} Add Debt</button></form><div className={cardClass}>{recordList(debts, "debts", "person_name")}</div></div> );

  const currentPage = { dashboard: renderDashboard, expenses: () => renderTransactions("expenses"), income: () => renderTransactions("income"), budgets: renderBudgets, goals: renderGoals, debts: renderDebts }[activeTab] || renderDashboard;

  return (
    <div className="min-h-dvh bg-gray-50 text-gray-900 transition-colors dark:bg-gray-950 dark:text-gray-100">
      <div className="flex min-h-dvh">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-white p-5 lg:flex dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-9 flex items-center gap-3"><div className="rounded-xl bg-indigo-600 p-2 text-white"><Wallet size={23} /></div><span className="text-xl font-bold text-gray-900 dark:text-white">BudgetBuddy</span></div>
          <nav className="flex-1 space-y-2">
            {NAV.map((item) => (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${activeTab === item.id ? "bg-indigo-600 text-white" : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"}`}>
                <item.icon size={19} /> {item.label}
              </button>
            ))}
          </nav>
          <button onClick={logout} className="flex items-center gap-3 rounded-xl px-4 py-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"><LogOut size={19} /> Logout</button>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-gray-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8 dark:border-gray-800 dark:bg-gray-900/95">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenu(!mobileMenu)} className="rounded-lg p-2 hover:bg-gray-100 lg:hidden dark:hover:bg-gray-800 text-gray-900 dark:text-white">{mobileMenu ? <X /> : <Menu />}</button>
              <div><h1 className="text-lg font-bold sm:text-xl text-gray-900 dark:text-white">BudgetBuddy</h1><p className="hidden text-xs text-gray-500 sm:block dark:text-gray-400">Personal Finance Dashboard</p></div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={refreshData} className="rounded-xl p-2 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"><RefreshCw size={19} className={loading ? "animate-spin" : ""} /></button>
              
              <button onClick={() => setIsDark(!isDark)} className="rounded-xl border border-gray-200 p-2 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800 text-gray-900 dark:text-white" title="Toggle Theme">
                {isDark ? <Sun size={19} /> : <Moon size={19} />}
              </button>

              <button onClick={logout} className="rounded-xl p-2 text-red-500 hover:bg-red-50 lg:hidden dark:hover:bg-red-950"><LogOut size={19} /></button>
            </div>
          </header>

          {mobileMenu && (
            <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setMobileMenu(false)}>
              <div className="h-full w-72 max-w-[85%] bg-white p-5 dark:bg-gray-900" onClick={(e) => e.stopPropagation()}>
                <div className="mb-6 flex items-center justify-between"><span className="text-xl font-bold text-gray-900 dark:text-white">BudgetBuddy</span><button onClick={() => setMobileMenu(false)} className="text-gray-900 dark:text-white"><X /></button></div>
                <nav className="space-y-2">
                  {NAV.map((item) => (
                    <button key={item.id} onClick={() => { setActiveTab(item.id); setMobileMenu(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 ${activeTab === item.id ? "bg-indigo-600 text-white" : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"}`}>
                      <item.icon size={19} /> {item.label}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          )}

          <nav className="sticky top-[65px] z-30 flex gap-2 overflow-x-auto border-b border-gray-200 bg-white px-3 py-3 lg:hidden dark:border-gray-800 dark:bg-gray-900">
            {NAV.map((item) => (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium ${activeTab === item.id ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200"}`}>
                {item.label}
              </button>
            ))}
          </nav>

          <section className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
            {error && <div className="mb-5 flex items-start justify-between gap-3 rounded-xl bg-red-100 p-4 text-sm text-red-700 dark:bg-red-950 dark:text-red-200"><span>{error}</span><button onClick={() => setError("")}><X size={18} /></button></div>}
            {currentPage()}
          </section>
        </main>
      </div>
    </div>
  );
}