import React from "react"
import { redirect } from "next/navigation"
import { getSessionUser } from "@/lib/auth-session"
import LoginClient from "@/components/auth/login-client"

export default async function LoginPage() {
  const user = await getSessionUser()

  if (user) {
    redirect("/")
  }

  return <LoginClient />
}
