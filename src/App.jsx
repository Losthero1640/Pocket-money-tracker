import { useState, useEffect } from 'react'
import './App.css'

const CATEGORIES = [
  { id: 'bus', emoji: '🚌', label: 'Bus' },
  { id: 'food', emoji: '🍔', label: 'Food' },
  { id: 'school', emoji: '✏️', label: 'School' },
  { id: 'fun', emoji: '🎮', label: 'Fun' },
  { id: 'other', emoji: '🛍️', label: 'Other' },
]

const STORAGE_KEY = 'pocket_money_tracker_v1'

const DEMO_DATA = {
  pocketMoney: 200,
  expenses: [
    { id: 1, label: 'Bus', amount: 20, category: 'bus', emoji: '🚌', useless: false },
    { id: 2, label: 'Food', amount: 30, category: 'food', emoji: '🍔', useless: true },
  ],
}

export default function App() {
  const [pocketMoney, setPocketMoney] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        return JSON.parse(saved).pocketMoney ?? 200
      } catch {
        return 200
      }
    }
    return DEMO_DATA.pocketMoney
  })

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        return JSON.parse(saved).expenses ?? []
      } catch {
        return []
      }
    }
    return DEMO_DATA.expenses
  })

  const [isEditingBudget, setIsEditingBudget] = useState(false)
  const [budgetInput, setBudgetInput] = useState(String(pocketMoney))

  const [amount, setAmount] = useState('')
  const [label, setLabel] = useState('')
  const [selectedCat, setSelectedCat] = useState(CATEGORIES[0])
  const [isUseless, setIsUseless] = useState(false)

  // PWA Install Prompt state
  const [installPrompt, setInstallPrompt] = useState(null)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ pocketMoney, expenses }))
  }, [pocketMoney, expenses])

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    setIsStandalone(standalone)

    const handler = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstallClick = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') {
      setInstallPrompt(null)
    }
  }

  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0)
  const remaining = pocketMoney - totalSpent
  const uselessExpenses = expenses.filter((item) => item.useless)
  const totalUseless = uselessExpenses.reduce((sum, item) => sum + item.amount, 0)
  const spentPercent = pocketMoney > 0 ? Math.min(100, Math.round((totalSpent / pocketMoney) * 100)) : 0
  const uselessPercent = pocketMoney > 0 ? Math.round((totalUseless / pocketMoney) * 100) : 0

  const handleSaveBudget = (e) => {
    e.preventDefault()
    const val = Number(budgetInput)
    if (!Number.isNaN(val) && val >= 0) {
      setPocketMoney(val)
    }
    setIsEditingBudget(false)
  }

  const handleSelectCategory = (cat) => {
    setSelectedCat(cat)
    if (!label.trim() || CATEGORIES.some((c) => c.label === label.trim())) {
      setLabel(cat.label)
    }
  }

  const handleAddExpense = (e) => {
    e.preventDefault()
    const numAmount = Number(amount)
    if (!numAmount || numAmount <= 0) return

    const finalLabel = label.trim() || selectedCat.label
    const newExpense = {
      id: Date.now(),
      label: finalLabel,
      amount: numAmount,
      category: selectedCat.id,
      emoji: selectedCat.emoji,
      useless: isUseless,
    }

    setExpenses([newExpense, ...expenses])
    setAmount('')
    setLabel('')
    setIsUseless(false)
  }

  const handleDelete = (id) => {
    setExpenses(expenses.filter((item) => item.id !== id))
  }

  const handleLoadDemo = () => {
    setPocketMoney(DEMO_DATA.pocketMoney)
    setBudgetInput(String(DEMO_DATA.pocketMoney))
    setExpenses(DEMO_DATA.expenses)
  }

  const handleClearAll = () => {
    setPocketMoney(0)
    setBudgetInput('0')
    setExpenses([])
  }

  return (
    <div className="app">
      <header className="top-bar">
        <div className="brand">
          <span className="brand-icon">🪙</span>
          <h1>Pocket Money</h1>
        </div>
        {!isStandalone && installPrompt && (
          <button className="install-btn" onClick={handleInstallClick}>
            📲 Save for Offline
          </button>
        )}
      </header>

      {/* Balance Card */}
      <section className="card balance-card">
        <div className="balance-header">
          <div>
            <span className="muted-label">Remaining</span>
            <div className={`big-number ${remaining < 0 ? 'negative' : ''}`}>
              ₹{remaining}
            </div>
          </div>
          <button
            className="edit-budget-btn"
            onClick={() => {
              setBudgetInput(String(pocketMoney))
              setIsEditingBudget(!isEditingBudget)
            }}
          >
            {isEditingBudget ? 'Cancel' : '✏️ Edit Pocket Money'}
          </button>
        </div>

        {isEditingBudget && (
          <form className="budget-form" onSubmit={handleSaveBudget}>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="Enter pocket money (₹)"
              autoFocus
            />
            <button type="submit" className="primary-btn">
              Save
            </button>
          </form>
        )}

        <div className="progress-track">
          <div
            className={`progress-fill ${remaining < 0 ? 'over' : ''}`}
            style={{ width: `${spentPercent}%` }}
          />
        </div>

        <div className="balance-stats">
          <span>Given: <strong>₹{pocketMoney}</strong></span>
          <span>Spent: <strong>₹{totalSpent}</strong></span>
        </div>
      </section>

      {/* Quick Add Expense */}
      <section className="card">
        <h2 className="section-title">Where did you spend?</h2>

        <div className="category-chips">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`chip ${selectedCat.id === cat.id ? 'active' : ''}`}
              onClick={() => handleSelectCategory(cat)}
            >
              <span>{cat.emoji}</span> {cat.label}
            </button>
          ))}
        </div>

        <form className="add-form" onSubmit={handleAddExpense}>
          <div className="input-row">
            <div className="amount-input-wrap">
              <span className="currency-prefix">₹</span>
              <input
                type="number"
                min="1"
                inputMode="numeric"
                placeholder="20"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <input
              type="text"
              placeholder="What for? (e.g. Bus, Chips)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="label-input"
            />
          </div>

          <div className="toggle-row">
            <button
              type="button"
              className={`toggle-btn ${!isUseless ? 'selected-good' : ''}`}
              onClick={() => setIsUseless(false)}
            >
              👍 Needed
            </button>
            <button
              type="button"
              className={`toggle-btn ${isUseless ? 'selected-useless' : ''}`}
              onClick={() => setIsUseless(true)}
            >
              💸 Useless
            </button>
          </div>

          <button type="submit" className="primary-btn full-width">
            + Add Expense
          </button>
        </form>
      </section>

      {/* Useless Spending Insight */}
      {totalUseless > 0 && (
        <section className="card useless-card">
          <div className="useless-header">
            <span>💸 Useless Spending</span>
            <strong>₹{totalUseless} ({uselessPercent}%)</strong>
          </div>
          <p className="useless-note">
            You spent ₹{totalUseless} on things you didn&apos;t really need — you could have saved it!
          </p>
          <div className="useless-tags">
            {uselessExpenses.map((item) => (
              <span key={item.id} className="useless-tag">
                {item.emoji} {item.label} (₹{item.amount})
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Expense List */}
      <section className="card">
        <h2 className="section-title">Your Spending</h2>
        {expenses.length === 0 ? (
          <p className="empty-state">No expenses yet. Add your first one above!</p>
        ) : (
          <ul className="expense-list">
            {expenses.map((item) => (
              <li key={item.id} className="expense-item">
                <div className="expense-left">
                  <span className="expense-emoji">{item.emoji}</span>
                  <div>
                    <div className="expense-name">{item.label}</div>
                    <span className={`badge ${item.useless ? 'badge-useless' : 'badge-needed'}`}>
                      {item.useless ? '💸 Useless' : '👍 Needed'}
                    </span>
                  </div>
                </div>
                <div className="expense-right">
                  <span className="expense-amount">₹{item.amount}</span>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Delete ${item.label}`}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="footer-actions">
        <button type="button" className="link-btn" onClick={handleLoadDemo}>
          Load Demo (₹200)
        </button>
        <span>•</span>
        <button type="button" className="link-btn" onClick={handleClearAll}>
          Clear All
        </button>
      </footer>
    </div>
  )
}
