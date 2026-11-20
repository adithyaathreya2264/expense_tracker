import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const userId = "default-user-id"

  // Upsert user
  const user = await prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId,
      email: "user@aerospend.com",
      name: "Adithya Athreya",
      preferences: {
        create: {
          currency: "USD",
          theme: "system",
        },
      },
    },
  })

  console.log("Seeded user:", user.email)

  // Seed default categories
  const categoriesData = [
    { name: "Housing", color: "#3b82f6" },
    { name: "Groceries", color: "#10b981" },
    { name: "Utilities", color: "#8b5cf6" },
    { name: "Entertainment", color: "#f59e0b" },
    { name: "Transport", color: "#6366f1" },
    { name: "Salary", color: "#10b981" },
  ]

  const categories = []
  for (const cat of categoriesData) {
    const category = await prisma.category.upsert({
      where: {
        name_userId: {
          name: cat.name,
          userId: userId,
        },
      },
      update: { color: cat.color },
      create: {
        name: cat.name,
        color: cat.color,
        userId: userId,
      },
    })
    categories.push(category)
  }

  console.log(`Seeded ${categories.length} categories.`)

  // Seed tags
  const tagsData = ["Essential", "Leisure", "Work", "Subscription"]
  const tags = []
  for (const tagName of tagsData) {
    const tag = await prisma.tag.upsert({
      where: { name_userId: { name: tagName, userId } },
      update: {},
      create: { name: tagName, userId },
    })
    tags.push(tag)
  }

  console.log(`Seeded ${tags.length} tags.`)

  // Clear existing transactions first to keep seed deterministic
  await prisma.transaction.deleteMany({ where: { userId } })

  const catMap = new Map(categories.map((c) => [c.name, c.id]))

  // Generate dates relative to current time
  const today = new Date()
  const makeDate = (daysAgo: number) => {
    const d = new Date(today)
    d.setDate(today.getDate() - daysAgo)
    d.setHours(12, 0, 0, 0)
    return d
  }

  const transactionsData = [
    // Income
    { amount: 450000, type: "income", description: "Stripe Salary payout", category: "Salary", date: makeDate(1), merchant: "Stripe", paymentMethod: "Direct Deposit", notes: "Monthly salary payoff" },
    { amount: 120000, type: "income", description: "Freelance UI Project", category: "Salary", date: makeDate(8), merchant: "Upwork client", paymentMethod: "Direct Deposit", notes: "First milestone payoff" },
    
    // Housing
    { amount: 180000, type: "expense", description: "August Rental Payment", category: "Housing", date: makeDate(5), merchant: "Rent Management LLC", paymentMethod: "ACH Transfer", notes: "Rent for Aug" },
    
    // Groceries
    { amount: 14520, type: "expense", description: "Weekly Grocery Shopping", category: "Groceries", date: makeDate(2), merchant: "Whole Foods", paymentMethod: "Credit Card", notes: "Vegetables and dairy items" },
    { amount: 8940, type: "expense", description: "Target Essentials", category: "Groceries", date: makeDate(12), merchant: "Target", paymentMethod: "Debit Card", notes: "Household utilities" },
    { amount: 12050, type: "expense", description: "Organic foods", category: "Groceries", date: makeDate(19), merchant: "Trader Joe's", paymentMethod: "Credit Card" },

    // Utilities
    { amount: 11000, type: "expense", description: "Electricity Bill", category: "Utilities", date: makeDate(3), merchant: "Electric Power Co.", paymentMethod: "ACH Transfer" },
    { amount: 8940, type: "expense", description: "Google Cloud hosting", category: "Utilities", date: makeDate(9), merchant: "Google Cloud", paymentMethod: "Credit Card", notes: "Project billing" },
    { amount: 4500, type: "expense", description: "Internet Fiber subscription", category: "Utilities", date: makeDate(15), merchant: "Comcast", paymentMethod: "ACH Transfer" },

    // Entertainment
    { amount: 1549, type: "expense", description: "Netflix subscription", category: "Entertainment", date: makeDate(4), merchant: "Netflix", paymentMethod: "Credit Card" },
    { amount: 5430, type: "expense", description: "Books from Amazon", category: "Entertainment", date: makeDate(11), merchant: "Amazon", paymentMethod: "Credit Card" },
    { amount: 12000, type: "expense", description: "Concert tickets", category: "Entertainment", date: makeDate(20), merchant: "Ticketmaster", paymentMethod: "Credit Card", notes: "Weekend event" },

    // Transport
    { amount: 4500, type: "expense", description: "Gas refill", category: "Transport", date: makeDate(3), merchant: "Chevron", paymentMethod: "Credit Card" },
    { amount: 3500, type: "expense", description: "Gas refill", category: "Transport", date: makeDate(10), merchant: "Shell", paymentMethod: "Credit Card" },
    { amount: 6960, type: "expense", description: "Weekly transit pass", category: "Transport", date: makeDate(18), merchant: "Metro Transit", paymentMethod: "Debit Card" },
  ]

  for (const tx of transactionsData) {
    const categoryId = catMap.get(tx.category)
    if (!categoryId) continue

    await prisma.transaction.create({
      data: {
        amount: tx.amount,
        type: tx.type,
        description: tx.description,
        merchant: tx.merchant,
        date: tx.date,
        paymentMethod: tx.paymentMethod,
        notes: tx.notes,
        userId: userId,
        categoryId: categoryId,
      },
    })
  }

  console.log("Seeded transactions database successfully.")

  // Seed default budgets for the current month and year
  const currentMonth = today.getMonth() + 1
  const currentYear = today.getFullYear()

  // Clear existing budgets first
  await prisma.budget.deleteMany({ where: { userId } })

  const budgetsData = [
    { category: "Housing", limit: 200000 },      // $2,000
    { category: "Groceries", limit: 60000 },     // $600
    { category: "Utilities", limit: 50000 },     // $500
    { category: "Entertainment", limit: 30000 }, // $300
    { category: "Transport", limit: 25000 },     // $250
  ]

  for (const b of budgetsData) {
    const categoryId = catMap.get(b.category)
    if (!categoryId) continue

    await prisma.budget.create({
      data: {
        limit: b.limit,
        month: currentMonth,
        year: currentYear,
        userId: userId,
        categoryId: categoryId,
      },
    })
  }

  console.log("Seeded budgets database successfully.")

  // Seed default savings goals
  await prisma.goal.deleteMany({ where: { userId } })
  const oneYearFromNow = new Date()
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1)
  const sixMonthsFromNow = new Date()
  sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6)

  await prisma.goal.createMany({
    data: [
      {
        name: "Tesla Model Y",
        targetAmount: 4500000,
        currentAmount: 1250000,
        targetDate: oneYearFromNow,
        description: "Down payment for the Tesla Model Y standard range",
        userId,
      },
      {
        name: "Emergency Fund",
        targetAmount: 1000000,
        currentAmount: 800000,
        targetDate: sixMonthsFromNow,
        description: "6 months of living expenses reserve",
        userId,
      },
    ]
  })
  console.log("Seeded savings goals successfully.")

  // Seed default recurring transactions
  await prisma.recurringTransaction.deleteMany({ where: { userId } })
  const addDays = (days: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d
  }

  const recurrings = [
    { type: "expense", amount: 1549, description: "Netflix subscription", category: "Entertainment", frequency: "monthly", nextOccurrence: addDays(5) },
    { type: "expense", amount: 5499, description: "Adobe Creative Cloud", category: "Entertainment", frequency: "monthly", nextOccurrence: addDays(12) },
    { type: "expense", amount: 3500, description: "Gym Membership", category: "Entertainment", frequency: "monthly", nextOccurrence: addDays(8) },
    { type: "expense", amount: 1000, description: "Utility Power EMI", category: "Utilities", frequency: "weekly", nextOccurrence: addDays(2) },
    { type: "income", amount: 450000, description: "Salary Deposit", category: "Salary", frequency: "monthly", nextOccurrence: addDays(25) },
  ]

  for (const r of recurrings) {
    const categoryId = catMap.get(r.category)
    if (!categoryId) continue

    await prisma.recurringTransaction.create({
      data: {
        type: r.type,
        amount: r.amount,
        description: r.description,
        frequency: r.frequency,
        nextOccurrence: r.nextOccurrence,
        categoryId: categoryId,
        userId: userId,
      },
    })
  }
  console.log("Seeded recurring templates successfully.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
