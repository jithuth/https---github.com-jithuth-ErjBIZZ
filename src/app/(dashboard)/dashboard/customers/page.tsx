"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Mail, 
  Phone, 
  Globe,
  Filter,
  Download,
  Users,
  Loader2,
  Trash2,
  Edit,
  Eye,
  History,
  Image as ImageIcon
} from "lucide-react"
import * as XLSX from 'xlsx'

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { INDIAN_STATES } from "@/lib/constants"

export default function CustomersPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [customers, setCustomers] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  
  const supabase = createClient()

  // Form State
  const initialForm = {
    legal_name: "",
    type: "Business",
    gstin: "",
    pan: "",
    email: "",
    phone: "",
    address: "",
    state: "",
    state_code: "",
    country: "India",
    logo_url: ""
  }
  const [formData, setFormData] = useState(initialForm)

  useEffect(() => {
    fetchCustomers()
  }, [])

  async function fetchCustomers() {
    setLoading(true)
    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('is_deleted', false)
      .order('legal_name')

    if (data) setCustomers(data)
    setLoading(false)
  }

  const handleOpenAdd = () => {
    setEditingCustomer(null)
    setFormData(initialForm)
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (customer: any) => {
    setEditingCustomer(customer)
    setFormData({
      legal_name: customer.legal_name,
      type: customer.type,
      gstin: customer.gstin || "",
      pan: customer.pan || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      state: customer.state || "",
      state_code: customer.state_code || "",
      country: customer.country || "India",
      logo_url: customer.logo_url || ""
    })
    setIsDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      if (editingCustomer) {
        const { error } = await supabase
          .from('customers')
          .update(formData)
          .eq('id', editingCustomer.id)
        if (error) throw error
        toast.success("Customer updated successfully")
      } else {
        const { error } = await supabase
          .from('customers')
          .insert([{ ...formData, company_id: profile?.company_id }])
        if (error) throw error
        toast.success("Customer added successfully")
      }
      setIsDialogOpen(false)
      fetchCustomers()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to archive this customer?")) {
      const { deleteCustomer } = await import('@/lib/crud-actions')
      try {
        await deleteCustomer(id)
        toast.success("Customer archived")
        fetchCustomers()
      } catch (err: any) {
        toast.error(err.message)
      }
    }
  }

  const filteredCustomers = customers.filter(c => 
    c.legal_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleExport = () => {
    const dataToExport = filteredCustomers.map(c => ({
      'Customer Name': c.legal_name,
      'Type': c.type,
      'GSTIN': c.gstin || 'N/A',
      'PAN': c.pan || 'N/A',
      'Email': c.email || 'N/A',
      'Phone': c.phone || 'N/A',
      'Address': c.address || '',
      'State': c.state || '',
      'Country': c.country || 'India'
    }))

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Customers")
    XLSX.writeFile(wb, "Customers_List.xlsx")
    toast.success("Customers exported to Excel")
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Customer Directory</h1>
          <p className="text-muted-foreground text-sm">Manage your client registry and billing profiles.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-9 px-4 text-xs font-bold border-border rounded-md" onClick={handleExport}>
            <Download className="h-3.5 w-3.5 mr-2" /> Export
          </Button>
          <Button className="h-9 px-4 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-md" onClick={handleOpenAdd}>
            <Plus className="h-3.5 w-3.5 mr-2" /> Add Customer
          </Button>
        </div>
      </div>

      <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
        <CardHeader className="border-b border-border py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search CRM..." 
                className="pl-9 h-9 text-xs bg-transparent border-border focus-visible:ring-emerald-500/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full rounded-sm" />)}
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Users className="h-10 w-10 text-muted/20 mb-3" />
              <h3 className="text-sm font-bold text-foreground uppercase">No customer logs found</h3>
              <p className="text-xs text-muted-foreground mt-1">Start by adding your first business contact.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 pl-6 w-[300px]">Client Entity</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Classification</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Identifiers (GST/PAN)</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Contact Matrix</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Region</TableHead>
                  <TableHead className="w-[80px] h-10 pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.map((customer) => (
                  <TableRow key={customer.id} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="pl-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-md bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-bold text-[10px]">
                          {customer.legal_name.charAt(0)}
                        </div>
                        <span className="text-[11px] font-bold text-foreground">{customer.legal_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[9px] font-bold uppercase py-0 px-1.5 border-none bg-muted text-muted-foreground rounded-sm">
                        {customer.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-[10px] font-mono font-bold text-muted-foreground">
                        <span className="flex items-center gap-1">GST: {customer.gstin || "N/A"}</span>
                        <span className="flex items-center gap-1">PAN: {customer.pan || "N/A"}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5 text-[10px] text-muted-foreground">
                        <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {customer.email}</div>
                        <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.phone}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-[10px] font-medium text-muted-foreground">
                        <span className="uppercase font-bold text-[9px] tracking-tight">{customer.state}</span>
                        <span className="font-mono text-[9px]">{customer.state_code || '--'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 p-1 border-border bg-card shadow-lg">
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium" onClick={() => router.push(`/dashboard/customers/${customer.id}`)}>
                            <Eye className="h-3.5 w-3.5" /> View Profile
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium text-emerald-500 focus:bg-emerald-500/5 focus:text-emerald-500" onClick={() => handleOpenEdit(customer)}>
                            <Edit className="h-3.5 w-3.5" /> Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-border/50" />
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-bold text-rose-500 focus:bg-rose-500/5 focus:text-rose-500" onClick={() => handleDelete(customer.id)}>
                            <Trash2 className="h-3.5 w-3.5" /> Archive Profile
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] border-border bg-card p-0 overflow-hidden rounded-md shadow-2xl">
          <form onSubmit={handleSave}>
            <div className="bg-muted/20 px-6 py-4 border-b border-border">
              <DialogTitle className="text-sm font-bold uppercase tracking-tight">
                {editingCustomer ? "Modify Customer Record" : "New Customer Entry"}
              </DialogTitle>
              <DialogDescription className="text-[11px] mt-1">Configure legal and billing attributes for this entity.</DialogDescription>
            </div>
            <div className="p-6 grid gap-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Legal Name</Label>
                  <Input value={formData.legal_name || ""} onChange={(e) => setFormData({...formData, legal_name: e.target.value})} className="h-9 text-xs bg-background border-border" required />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Classification</Label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                    <SelectTrigger className="h-9 text-xs bg-background border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-border">
                      <SelectItem value="Business">Business</SelectItem>
                      <SelectItem value="Individual">Individual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">GSTIN</Label>
                  <Input value={formData.gstin || ""} onChange={(e) => setFormData({...formData, gstin: e.target.value})} className="h-9 text-xs font-mono bg-background border-border" placeholder="29ABCDE1234F1Z1" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">PAN</Label>
                  <Input value={formData.pan || ""} onChange={(e) => setFormData({...formData, pan: e.target.value})} className="h-9 text-xs font-mono bg-background border-border" placeholder="ABCDE1234F" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Email Matrix</Label>
                  <Input type="email" value={formData.email || ""} onChange={(e) => setFormData({...formData, email: e.target.value})} className="h-9 text-xs bg-background border-border" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold uppercase text-muted-foreground">Phone Reach</Label>
                  <Input value={formData.phone || ""} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="h-9 text-xs bg-background border-border" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Billing HQ</Label>
                <Textarea value={formData.address || ""} onChange={(e) => setFormData({...formData, address: e.target.value})} className="text-xs bg-background border-border min-h-[80px] resize-none" />
              </div>
            </div>
            <div className="bg-muted/10 px-6 py-4 border-t border-border flex justify-end gap-3">
              <Button type="button" variant="ghost" size="sm" className="text-[10px] font-bold uppercase" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold uppercase px-6" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                {editingCustomer ? "Update Profile" : "Create Profile"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
