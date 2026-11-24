import React from "react"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import GoalsClient from "@/components/goals/goals-client"
import { getSessionUser } from "@/lib/auth-session"

export default async function GoalsPage() {
  const user = await getSessionUser()
  if (!user) {
    redirect("/login")
  }
  const userId = user.id

  const goals = await prisma.goal.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  })

  return <GoalsClient goals={goals} />
}
