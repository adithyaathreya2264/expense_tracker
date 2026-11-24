import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import SettingsClient from "@/components/settings/settings-client"
import { getSessionUser } from "@/lib/auth-session"

export default async function SettingsPage() {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const userPreference = await prisma.userPreference.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      currency: "USD",
      theme: "system",
      locale: "en-US",
      defaultType: "expense",
    },
  })

  const recurrings = await prisma.recurringTransaction.findMany({
    where: {
      userId,
    },
    include: {
      category: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  const categories = await prisma.category.findMany({
    where: {
      userId,
    },
  })

  return (
    <SettingsClient
      recurrings={recurrings}
      categories={categories}
      userPreference={userPreference}
      user={user}
    />
  )
}
