"use client"

import { useEffect, useState } from "react"
import { 
  Shield, 
  Plus, 
  Search, 
  MoreVertical, 
  CheckCircle2, 
  XCircle,
  Key,
  Trash2,
  Edit,
  Lock,
  Loader2,
  Info
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const PERMISSION_OPTIONS = [
  { id: "manage_company", label: "Manage Company Settings" },
  { id: "manage_users", label: "Manage Users & Roles" },
  { id: "manage_billing", label: "Manage Invoices & Payments" },
  { id: "manage_quotations", label: "Manage Quotations" },
  { id: "manage_customers", label: "Manage Customers" },
  { id: "manage_vendors", label: "Manage Vendors" },
  { id: "manage_products", label: "Manage Inventory" },
  { id: "view_reports", label: "View Financial Reports" },
]

export default function RolesPage() {
  const [loading, setLoading] = useState(true)
  const [roles, setRoles] = useState<any[]>([])
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  
  const supabase = createClient()

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    permissions: {} as any
  })

  useEffect(() => {
    fetchRoles()
  }, [])

  async function fetchRoles() {
    setLoading(true)
    const { data } = await supabase
      .from('roles')
      .select('*')
      .order('company_id', { ascending: false }) // System roles at bottom or top
    if (data) setRoles(data)
    setLoading(false)
  }

  const handleOpenAdd = () => {
    setEditingRole(null)
    setFormData({ name: "", permissions: {} })
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (role: any) => {
    if (!role.company_id) {
      toast.error("System roles cannot be modified.")
      return
    }
    setEditingRole(role)
    setFormData({ name: role.name, permissions: role.permissions || {} })
    setIsDialogOpen(true)
  }

  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permissionId]: !prev.permissions[permissionId]
      }
    }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      if (editingRole) {
        const { error } = await supabase
          .from('roles')
          .update(formData)
          .eq('id', editingRole.id)
        if (error) throw error
        toast.success("Role updated successfully")
      } else {
        const { error } = await supabase
          .from('roles')
          .insert([{ ...formData, company_id: profile?.company_id }])
        if (error) throw error
        toast.success("Custom role created")
      }
      setIsDialogOpen(false)
      fetchRoles()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Access Roles</h1>
          <p className="text-muted-foreground">Define custom permissions for different team responsibilities.</p>
        </div>
        <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={handleOpenAdd}>
          <Plus className="h-4 w-4" />
          Create Custom Role
        </Button>
      </div>

      <Alert className="bg-blue-500/5 border-blue-500/20 text-blue-600">
        <Info className="h-4 w-4" />
        <AlertTitle>System Roles</AlertTitle>
        <AlertDescription>
          Predefined roles (Super Admin, Admin, etc.) are standard across the platform and cannot be edited. Create custom roles for specific business needs.
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)
        ) : (
          roles.map((role) => (
            <Card key={role.id} className="border-none shadow-md hover:shadow-lg transition-all group overflow-hidden bg-card">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className={role.company_id ? "h-5 w-5 text-emerald-500" : "h-5 w-5 text-blue-500"} />
                    <CardTitle className="text-lg">{role.name}</CardTitle>
                  </div>
                  {!role.company_id ? (
                    <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-none font-bold text-[10px] uppercase">System</Badge>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleOpenEdit(role)}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Active Permissions</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(role.permissions || {}).filter(k => role.permissions[k]).length === 0 ? (
                      <span className="text-xs text-muted-foreground italic">No specific permissions assigned</span>
                    ) : (
                      Object.keys(role.permissions || {}).map(p => role.permissions[p] && (
                        <Badge key={p} variant="outline" className="bg-background text-[9px] font-medium border-border/50">
                          {PERMISSION_OPTIONS.find(opt => opt.id === p)?.label || p}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px] border-border bg-background">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingRole ? "Edit Custom Role" : "New Custom Role"}</DialogTitle>
              <DialogDescription>Assign specific module access to this role.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label>Role Name</Label>
                <Input 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="bg-muted/30"
                  placeholder="e.g. Regional Manager"
                  required
                />
              </div>
              <div className="space-y-4">
                <Label className="text-sm font-bold">Module Permissions</Label>
                <div className="grid grid-cols-1 gap-3 p-4 rounded-lg bg-muted/30 border border-border/50">
                  {PERMISSION_OPTIONS.map((opt) => (
                    <div key={opt.id} className="flex items-center space-x-3">
                      <Checkbox 
                        id={opt.id} 
                        checked={formData.permissions[opt.id] || false}
                        onCheckedChange={() => togglePermission(opt.id)}
                      />
                      <label htmlFor={opt.id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                        {opt.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingRole ? "Update Role" : "Create Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
