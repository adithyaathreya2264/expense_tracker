import React from "react"
import { redirect } from "next/navigation"
import { getSessionUser } from "@/lib/auth-session"
import SignupClient from "@/components/auth/signup-client"

export default async function SignupPage() {
  const user = await getSessionUser()

  if (user) {
    redirect("/")
  }

  return <SignupClient />
}
