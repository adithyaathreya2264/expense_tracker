"use client"

import React, { useState } from "react"
import { Category } from "@prisma/client"
import { Plus, Edit2, Trash2, Tag, Check, X } from "lucide-react"
import { createCategoryAction, updateCategoryAction, deleteCategoryAction } from "@/lib/actions/categories"
import { useConfirm } from "@/components/ui/confirm-dialog"
import { useToast } from "@/components/ui/toast"

const PRESET_COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#14b8a6", // Teal
  "#ef4444", // Rose
  "#6366f1", // Indigo
  "#84cc16", // Lime
  "#06b6d4", // Cyan
  "#d97706", // Dark Amber
  "#64748b", // Slate
]

interface CategoryManagerProps {
  categories: Category[]
}

export default function CategoryManager({ categories }: CategoryManagerProps) {
  const { confirm } = useConfirm()
  const { success, error: toastError } = useToast()

  const [isAdding, setIsAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [name, setName] = useState("")
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const startAdd = () => {
    setEditingId(null)
    setName("")
    setColor(PRESET_COLORS[0])
    setIsAdding(true)
  }

  const startEdit = (cat: Category) => {
    setIsAdding(false)
    setEditingId(cat.id)
    setName(cat.name)
    setColor(cat.color)
  }

  const cancelForm = () => {
    setIsAdding(false)
    setEditingId(null)
    setName("")
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setIsSubmitting(true)
    try {
      if (editingId) {
        const res = await updateCategoryAction(editingId, { name, color })
        if (res.success) {
          success("Category Updated", `Category "${name}" updated successfully.`)
          cancelForm()
        } else {
          toastError("Update Failed", res.error)
        }
      } else {
        const res = await createCategoryAction({ name, color })
        if (res.success) {
          success("Category Created", `Category "${name}" created successfully.`)
          cancelForm()
        } else {
          toastError("Creation Failed", res.error)
        }
      }
    } catch (err: any) {
      toastError("Error", err.message || "An error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (cat: Category) => {
    const confirmed = await confirm({
      title: "Delete Category",
      description: `Are you sure you want to delete "${cat.name}"? Categories assigned to existing transactions cannot be removed until reassigned.`,
      confirmLabel: "Delete Category",
      cancelLabel: "Cancel",
      danger: true,
    })

    if (!confirmed) return

    try {
      const res = await deleteCategoryAction(cat.id)
      if (res.success) {
        success("Category Deleted", `Category "${cat.name}" removed successfully.`)
      } else {
        toastError("Delete Failed", res.error)
      }
    } catch (err: any) {
      toastError("Error", err.message || "Deletion failed")
    }
  }

  return (
    <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden select-none font-sans">
      <div className="p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" />
            Category Management
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize your spending taxonomy by customizing colors, adding new categories, or removing unused ones.
          </p>
        </div>

        {!isAdding && !editingId && (
          <button
            type="button"
            onClick={startAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            New Category
          </button>
        )}
      </div>

      {/* Add / Edit Inline Form */}
      {(isAdding || editingId) && (
        <form onSubmit={handleSave} className="p-6 bg-muted/20 border-b border-border space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
              {editingId ? "Edit Category" : "Create New Category"}
            </h4>
            <button
              type="button"
              onClick={cancelForm}
              className="p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                Category Name
              </label>
              <input
                type="text"
                required
                maxLength={50}
                placeholder="e.g. Healthcare, Freelance, Coffee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase">
                Theme Color Swatch
              </label>
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center"
                    style={{
                      backgroundColor: c,
                      borderColor: color === c ? "var(--foreground)" : "transparent",
                    }}
                  >
                    {color === c && <Check className="w-3 h-3 text-white drop-shadow" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={cancelForm}
              disabled={isSubmitting}
              className="px-3 py-1.5 text-xs font-semibold hover:bg-muted rounded-lg border border-border transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : editingId ? "Update Category" : "Create Category"}
            </button>
          </div>
        </form>
      )}

      {/* Categories Grid */}
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between p-3 bg-muted/40 border border-border/80 rounded-xl hover:border-border transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full flex-shrink-0 shadow-sm"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-xs font-semibold text-foreground truncate">
                {cat.name}
              </span>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={() => startEdit(cat)}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                title="Edit Category"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Delete Category"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
