import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import TransactionsClient from "@/components/transactions/transactions-client"
import { getSessionUser } from "@/lib/auth-session"

const ITEMS_PER_PAGE = 10

interface PageProps {
  searchParams: Promise<{
    q?: string
    type?: string
    category?: string
    method?: string
    amountMin?: string
    amountMax?: string
    dateMin?: string
    dateMax?: string
    sortBy?: string
    sortOrder?: string
    page?: string
  }>
}

export default async function TransactionsPage({ searchParams }: PageProps) {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const resolved = await searchParams

  const q = resolved.q
  const type = resolved.type || "all"
  const categoryId = resolved.category || "all"
  const method = resolved.method || "all"
  const amountMinStr = resolved.amountMin
  const amountMaxStr = resolved.amountMax
  const dateMinStr = resolved.dateMin
  const dateMaxStr = resolved.dateMax

  const sortBy = resolved.sortBy || "date"
  const sortOrder = (resolved.sortOrder as "asc" | "desc") || "desc"
  const page = Math.max(1, Math.floor(Number(resolved.page) || 1))

  // 1. Build dynamic search parameters
  const whereClause: any = {
    userId,
  }

  // Text search (checks description or merchant)
  if (q && q.trim()) {
    whereClause.OR = [
      { description: { contains: q } },
      { merchant: { contains: q } },
    ]
  }

  // Type filter
  if (type && type !== "all") {
    whereClause.type = type
  }

  // Category filter
  if (categoryId && categoryId !== "all") {
    whereClause.categoryId = categoryId
  }

  // Payment Method filter
  if (method && method !== "all") {
    whereClause.paymentMethod = method
  }

  // Amount Range filter (convert from float dollars to integer cents)
  if (amountMinStr || amountMaxStr) {
    whereClause.amount = {}
    if (amountMinStr) {
      whereClause.amount.gte = Math.round(parseFloat(amountMinStr) * 100)
    }
    if (amountMaxStr) {
      whereClause.amount.lte = Math.round(parseFloat(amountMaxStr) * 100)
    }
  }

  // Date Range filter
  if (dateMinStr || dateMaxStr) {
    whereClause.date = {}
    if (dateMinStr) {
      const dMin = new Date(dateMinStr)
      dMin.setHours(0, 0, 0, 0)
      whereClause.date.gte = dMin
    }
    if (dateMaxStr) {
      const dMax = new Date(dateMaxStr)
      dMax.setHours(23, 59, 59, 999)
      whereClause.date.lte = dMax
    }
  }

  // 2. Fetch total count of filtered transactions
  const totalCount = await prisma.transaction.count({
    where: whereClause,
  })

  const totalPages = Math.max(Math.ceil(totalCount / ITEMS_PER_PAGE), 1)
  const skip = (page - 1) * ITEMS_PER_PAGE

  // 3. Set sorting field
  let orderByClause: any = { date: "desc" }
  if (sortBy === "amount") {
    orderByClause = { amount: sortOrder }
  } else if (sortBy === "description") {
    orderByClause = { description: sortOrder }
  } else {
    orderByClause = { date: sortOrder }
  }

  // 4. Query transactions list
  const transactions = await prisma.transaction.findMany({
    where: whereClause,
    orderBy: orderByClause,
    take: ITEMS_PER_PAGE,
    skip: skip,
    include: {
      category: true,
      tags: true,
    },
  })

  // 5. Query user categories
  const categories = await prisma.category.findMany({
    where: { userId },
  })

  return (
    <TransactionsClient
      transactions={transactions}
      categories={categories}
      totalPages={totalPages}
      totalCount={totalCount}
    />
  )
}
