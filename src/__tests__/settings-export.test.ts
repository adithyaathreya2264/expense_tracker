import test from "node:test"
import assert from "node:assert"

test("Intl.NumberFormat currency rendering", () => {
  // USD
  const usd = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(100.5)
  assert.ok(usd.includes("$"))
  assert.ok(usd.includes("100.50"))

  // INR
  const inr = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(100.5)
  assert.ok(inr.includes("₹") || inr.includes("INR"))
  assert.ok(inr.includes("100.50"))

  // JPY (should have 0 decimal places)
  const jpy = new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY",
  }).format(100)
  assert.ok(jpy.includes("￥") || jpy.includes("JPY"))
  assert.ok(!jpy.includes(".00"))
})

test("CSV string converter generation math", () => {
  const mockTransactions = [
    {
      id: "tx-1",
      description: "Organic foods",
      type: "expense",
      amount: 12050,
      category: { name: "Groceries" },
      merchant: "Trader Joe's",
      date: "2026-08-03T12:00:00.000Z",
      paymentMethod: "Credit Card",
      notes: "Weekly shop",
    },
  ]

  const headers = ["Transaction ID", "Description", "Type", "Amount", "Category"]
  const rows = mockTransactions.map((t) => [
    t.id,
    t.description,
    t.type,
    (t.amount / 100).toFixed(2),
    t.category.name,
  ])

  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n")

  assert.ok(csvContent.includes('"tx-1"'))
  assert.ok(csvContent.includes('"Organic foods"'))
  assert.ok(csvContent.includes('"120.50"'))
})
