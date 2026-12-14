export interface SummaryStats {
  balance: number
  balanceChange: number
  income: number
  incomeChange: number
  expenses: number
  expensesChange: number
  savings: number
  savingsChange: number
  savingsRate: number
  savingsRateChange: number
  budgetRemaining: number
  budgetRemainingChange: number
}

export interface ChartDataPoint {
  label: string
  income: number
  expenses: number
}

export interface CategorySpend {
  category: string
  amount: number
  percentage: number
  color: string
}

export interface BudgetOverview {
  category: string
  spent: number
  limit: number
}

export interface Transaction {
  id: string
  description: string
  category: string
  date: string
  amount: number
  type: "income" | "expense"
  status: "completed" | "pending"
  account: string
}

export interface FinancialInsight {
  id: string
  title: string
  description: string
  type: "success" | "warning" | "info"
}

export interface DashboardData {
  summary: SummaryStats
  chartData: ChartDataPoint[]
  categorySpend: CategorySpend[]
  budgets: BudgetOverview[]
  transactions: Transaction[]
  insights: FinancialInsight[]
}

export const mockDashboardData: Record<"30d" | "6m" | "12m", DashboardData> = {
  "30d": {
    summary: {
      balance: 14248.50,
      balanceChange: 4.3,
      income: 8450.00,
      incomeChange: 12.4,
      expenses: 3124.60,
      expensesChange: -2.1,
      savings: 5325.40,
      savingsChange: 8.7,
      savingsRate: 63.0,
      savingsRateChange: 5.2,
      budgetRemaining: 1075.40,
      budgetRemainingChange: -4.5,
    },
    chartData: [
      { label: "W1", income: 2100, expenses: 850 },
      { label: "W2", income: 1950, expenses: 720 },
      { label: "W3", income: 2200, expenses: 950 },
      { label: "W4", income: 2200, expenses: 604.60 },
    ],
    categorySpend: [
      { category: "Housing", amount: 1800.00, percentage: 57.6, color: "#3b82f6" },
      { category: "Groceries", amount: 480.00, percentage: 15.4, color: "#10b981" },
      { category: "Utilities", amount: 410.00, percentage: 13.1, color: "#8b5cf6" },
      { category: "Entertainment", amount: 285.00, percentage: 9.1, color: "#f59e0b" },
      { category: "Transport", amount: 149.60, percentage: 4.8, color: "#6366f1" },
    ],
    budgets: [
      { category: "Housing", spent: 1800, limit: 2000 },
      { category: "Groceries", spent: 480, limit: 600 },
      { category: "Utilities", spent: 410, limit: 500 },
      { category: "Entertainment", spent: 285, limit: 300 },
      { category: "Transport", spent: 149.60, limit: 250 },
    ],
    transactions: [
      { id: "tx-1", description: "Whole Foods Market", category: "Groceries", date: "2026-08-03", amount: 145.20, type: "expense", status: "completed", account: "Chase Checking" },
      { id: "tx-2", description: "Stripe Transfer", category: "Income", date: "2026-08-02", amount: 2200.00, type: "income", status: "completed", account: "Chase Savings" },
      { id: "tx-3", description: "Netflix Subscription", category: "Entertainment", date: "2026-07-31", amount: 15.49, type: "expense", status: "completed", account: "Amex Card" },
      { id: "tx-4", description: "Chevron Gas Station", category: "Transport", date: "2026-07-30", amount: 45.00, type: "expense", status: "completed", account: "Amex Card" },
      { id: "tx-5", description: "Apartment Rental Co.", category: "Housing", date: "2026-07-28", amount: 1800.00, type: "expense", status: "completed", account: "Chase Checking" },
    ],
    insights: [
      { id: "in-1", title: "Smart Savings Action", description: "Your savings rate of 63% is 5.2% higher than last month. Keep it up!", type: "success" },
      { id: "in-2", title: "Transport Budget Alert", description: "You have spent 60% of your transport budget with 27 days left in the cycle.", type: "warning" },
      { id: "in-3", title: "Subscriptions Audit", description: "You spent $48 on subscriptions this month, matching your monthly average.", type: "info" },
    ],
  },
  "6m": {
    summary: {
      balance: 14248.50,
      balanceChange: 12.8,
      income: 44250.00,
      incomeChange: 8.5,
      expenses: 19824.60,
      expensesChange: -4.3,
      savings: 24425.40,
      savingsChange: 15.2,
      savingsRate: 55.2,
      savingsRateChange: 3.1,
      budgetRemaining: 7175.40,
      budgetRemainingChange: 6.8,
    },
    chartData: [
      { label: "Mar", income: 6200, expenses: 3100 },
      { label: "Apr", income: 6800, expenses: 3400 },
      { label: "May", income: 7200, expenses: 2900 },
      { label: "Jun", income: 6000, expenses: 3800 },
      { label: "Jul", income: 7950, expenses: 3300 },
      { label: "Aug", income: 8450, expenses: 3124.60 },
    ],
    categorySpend: [
      { category: "Housing", amount: 10800.00, percentage: 54.5, color: "#3b82f6" },
      { category: "Groceries", amount: 3120.00, percentage: 15.7, color: "#10b981" },
      { category: "Utilities", amount: 2410.00, percentage: 12.2, color: "#8b5cf6" },
      { category: "Entertainment", amount: 1850.00, percentage: 9.3, color: "#f59e0b" },
      { category: "Transport", amount: 1644.60, percentage: 8.3, color: "#6366f1" },
    ],
    budgets: [
      { category: "Housing", spent: 10800, limit: 12000 },
      { category: "Groceries", spent: 3120, limit: 3600 },
      { category: "Utilities", spent: 2410, limit: 3000 },
      { category: "Entertainment", spent: 1850, limit: 1800 },
      { category: "Transport", spent: 1644.60, limit: 1500 },
    ],
    transactions: [
      { id: "tx-20", description: "Freelance Project Payout", category: "Income", date: "2026-07-15", amount: 3500.00, type: "income", status: "completed", account: "Chase Checking" },
      { id: "tx-21", description: "Flight Ticket Booking", category: "Transport", date: "2026-06-12", amount: 650.00, type: "expense", status: "completed", account: "Amex Card" },
      { id: "tx-22", description: "New Standing Desk", category: "Utilities", date: "2026-05-18", amount: 450.00, type: "expense", status: "completed", account: "Chase Checking" },
      { id: "tx-23", description: "Quarterly Bonus", category: "Income", date: "2026-04-30", amount: 5000.00, type: "income", status: "completed", account: "Chase Savings" },
      { id: "tx-24", description: "Auto Repair Shop", category: "Transport", date: "2026-03-24", amount: 480.00, type: "expense", status: "completed", account: "Amex Card" },
    ],
    insights: [
      { id: "in-20", title: "Entertainment Limit Exceeded", description: "You exceeded your 6-month aggregate Entertainment budget by $50.", type: "warning" },
      { id: "in-21", title: "Income Increase", description: "Your average monthly income increased by 8.5% over the last 6 months.", type: "success" },
      { id: "in-22", title: "Savings Rate Goal reached", description: "You maintained a solid 55.2% savings rate, surpassing your 50% target.", type: "success" },
    ],
  },
  "12m": {
    summary: {
      balance: 14248.50,
      balanceChange: 22.4,
      income: 92450.00,
      incomeChange: 15.6,
      expenses: 42124.60,
      expensesChange: -5.8,
      savings: 50325.40,
      savingsChange: 24.8,
      savingsRate: 54.4,
      savingsRateChange: 4.8,
      budgetRemaining: 17875.40,
      budgetRemainingChange: 12.3,
    },
    chartData: [
      { label: "Sep", income: 5800, expenses: 3200 },
      { label: "Oct", income: 6400, expenses: 3100 },
      { label: "Nov", income: 6200, expenses: 3500 },
      { label: "Dec", income: 9500, expenses: 5400 },
      { label: "Jan", income: 6800, expenses: 2900 },
      { label: "Feb", income: 7200, expenses: 3000 },
      { label: "Mar", income: 7500, expenses: 3200 },
      { label: "Apr", income: 7800, expenses: 3400 },
      { label: "May", income: 8200, expenses: 3300 },
      { label: "Jun", income: 8000, expenses: 3900 },
      { label: "Jul", income: 8950, expenses: 3600 },
      { label: "Aug", income: 10100, expenses: 3624.60 },
    ],
    categorySpend: [
      { category: "Housing", amount: 21600.00, percentage: 51.3, color: "#3b82f6" },
      { category: "Groceries", amount: 6840.00, percentage: 16.2, color: "#10b981" },
      { category: "Utilities", amount: 5210.00, percentage: 12.4, color: "#8b5cf6" },
      { category: "Entertainment", amount: 4850.00, percentage: 11.5, color: "#f59e0b" },
      { category: "Transport", amount: 3624.60, percentage: 8.6, color: "#6366f1" },
    ],
    budgets: [
      { category: "Housing", spent: 21600, limit: 24000 },
      { category: "Groceries", spent: 6840, limit: 7200 },
      { category: "Utilities", spent: 5210, limit: 6000 },
      { category: "Entertainment", spent: 4850, limit: 4500 },
      { category: "Transport", spent: 3624.60, limit: 3600 },
    ],
    transactions: [
      { id: "tx-40", description: "Holiday Bonus Payoff", category: "Income", date: "2025-12-15", amount: 3000.00, type: "income", status: "completed", account: "Chase Checking" },
      { id: "tx-41", description: "Laptop Purchase", category: "Utilities", date: "2025-11-20", amount: 1800.00, type: "expense", status: "completed", account: "Amex Card" },
      { id: "tx-42", description: "Rent Adjustment Credit", category: "Income", date: "2025-10-01", amount: 400.00, type: "income", status: "completed", account: "Chase Checking" },
      { id: "tx-43", description: "Annual Insurance Bill", category: "Utilities", date: "2025-09-10", amount: 1200.00, type: "expense", status: "completed", account: "Chase Checking" },
    ],
    insights: [
      { id: "in-40", title: "Outstanding Annual Growth", description: "You saved $50,325 this year, representing a 24.8% improvement vs. the last calendar year.", type: "success" },
      { id: "in-41", title: "Entertainment Overspend", description: "Annual spending in entertainment exceeded limits by $350. Recommend setting a tighter category alert.", type: "warning" },
    ],
  },
}
