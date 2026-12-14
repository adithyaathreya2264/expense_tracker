/**
 * Triggers a download of arbitrary text/binary content in the browser.
 */
function triggerDownload(content: string, filename: string, contentType: string) {
  const blob = new Blob([content], { type: contentType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function sanitizeCSVField(val: any): string {
  if (val === null || val === undefined) return '""'
  let str = String(val)
  // Neutralize formula triggers in Excel/Sheets (=, +, -, @, \t, \r)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

/**
 * Converts transaction rows into a CSV string and downloads the file.
 */
export function exportToCSV(transactions: any[]) {
  const headers = [
    "Transaction ID",
    "Description",
    "Type",
    "Amount",
    "Category",
    "Merchant",
    "Date",
    "Payment Method",
    "Notes",
  ]

  const rows = transactions.map((t) => [
    t.id,
    t.description,
    t.type,
    (t.amount / 100).toFixed(2),
    t.category?.name || t.category || "Uncategorized",
    t.merchant || "",
    new Date(t.date).toISOString().split("T")[0],
    t.paymentMethod || "",
    t.notes || "",
  ])

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.map(sanitizeCSVField).join(",")),
  ].join("\n")

  triggerDownload(
    csvContent,
    `transactions_export_${Date.now()}.csv`,
    "text/csv;charset=utf-8;"
  )
}

/**
 * Downloads transaction rows as a structured JSON file.
 */
export function exportToJSON(transactions: any[]) {
  const dataToExport = transactions.map((t) => ({
    id: t.id,
    description: t.description,
    type: t.type,
    amountMajor: (t.amount / 100).toFixed(2),
    amountCents: t.amount,
    category: t.category?.name || t.category || "Uncategorized",
    merchant: t.merchant || "",
    date: new Date(t.date).toISOString().split("T")[0],
    paymentMethod: t.paymentMethod || "",
    notes: t.notes || "",
  }))

  const jsonContent = JSON.stringify(dataToExport, null, 2)
  triggerDownload(
    jsonContent,
    `transactions_export_${Date.now()}.json`,
    "application/json;charset=utf-8;"
  )
}
