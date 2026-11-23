import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import ShellLayout from "@/components/layout/shell-layout";

import prisma from "@/lib/prisma";
import { PreferencesProvider } from "@/components/preferences-provider";

import { getSessionUser } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "AeroSpend - Premium Personal Expense Tracker",
  description:
    "Track your expenses, manage budgets, analyze trends, and achieve savings goals with a clean, modern, and high-performance dashboard.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const userPref = user
    ? await prisma.userPreference.findUnique({
        where: { userId: user.id },
      })
    : null;

  const initialPreferences = {
    currency: userPref?.currency || "USD",
    locale: userPref?.locale || "en-US",
    theme: userPref?.theme || "system",
    defaultType: userPref?.defaultType || "expense",
    user: user
      ? {
          id: user.id,
          email: user.email,
          name: user.name,
        }
      : null,
  };

  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-200">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <PreferencesProvider initialPreferences={initialPreferences}>
            <ShellLayout>{children}</ShellLayout>
          </PreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
