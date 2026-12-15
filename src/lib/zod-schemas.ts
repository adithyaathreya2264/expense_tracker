import { z } from "zod"

export const transactionSchema = z.object({
  amount: z
    .number({ message: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .multipleOf(0.01, "Amount can only have up to 2 decimal places"),
  type: z.enum(["income", "expense"]),
  description: z
    .string()
    .min(1, "Description is required")
    .max(100, "Description cannot exceed 100 characters"),
  merchant: z.string().max(100, "Merchant name is too long").optional().or(z.literal("")),
  date: z.string().min(1, "Date is required").or(z.date()),
  paymentMethod: z.string().min(1, "Payment method is required"),
  notes: z.string().max(500, "Notes cannot exceed 500 characters").optional().or(z.literal("")),
  categoryId: z.string().min(1, "Category is required"),
  tagNames: z.array(z.string()).optional().default([]),
})

export type TransactionInput = z.infer<typeof transactionSchema>
