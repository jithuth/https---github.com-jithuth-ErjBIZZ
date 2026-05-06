"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Truck, 
  Mail, 
  Phone, 
  Filter,
  Download,
  Building,
  Loader2,
  Trash2,
  Edit,
  History,
  Eye
} from "lucide-react"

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
import { INDIAN_STATES } from "@/lib/constants"

export default function VendorsPage() {
  const [loading, setLoading] = useState(true)
  const [vendors, setVendors] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingVendor, setEditingVendor] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  
  const supabase = createClient()

  const initialForm = {
    name: "",
    email: "",
    phone: "",
    address: "",
    state: "",
    state_code: "",
    gstin: "",
    pan: "",
    type: "Indian"
  }
  const [formData, setFormData] = useState(initialForm)

  useEffect(() => {
    fetchVendors()
  }, [])

  async function fetchVendors() {
    setLoading(true)
    const { data } = await supabase
      .from('vendors')
      .select('*')
      .eq('is_deleted', false)
      .order('name')
    if (data) setVendors(data)
    setLoading(false)
  }

  const handleOpenAdd = () => {
    setEditingVendor(null)
    setFormData(initialForm)
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (vendor: any) => {
    setEditingVendor(vendor)
    setFormData({
      name: vendor.name,
      email: vendor.email || "",
      phone: vendor.phone || "",
      address: vendor.address || "",
      state: vendor.state || "",
      state_code: vendor.state_code || "",
      gstin: vendor.gstin || "",
      pan: vendor.pan || "",
      type: vendor.type || "Indian"
    })
    setIsDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      if (editingVendor) {
        const { error } = await supabase.from('vendors').update(formData).eq('id', editingVendor.id)
        if (error) throw error
        toast.success("Vendor updated")
      } else {
        const { error } = await supabase.from('vendors').insert([{ ...formData, company_id: profile?.company_id }])
        if (error) throw error
        toast.success("Vendor added")
      }
      setIsDialogOpen(false)
      fetchVendors()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to archive this vendor?")) {
      const { error } = await supabase.from('vendors').update({ is_deleted: true }).eq('id', id)
      if (error) toast.error(error.message)
      else {
        toast.success("Vendor archived")
        fetchVendors()
      }
    }
  }

  const filteredVendors = vendors.filter(v => 
    v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Vendors</h1>
          <p className="text-muted-foreground">Manage your suppliers and service providers.</p>
        </div>
        <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={handleOpenAdd}>
          <Plus className="h-4 w-4" />
          Add Vendor
        </Button>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b bg-muted/30 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search vendors..." 
                className="pl-9 bg-background focus-visible:ring-emerald-500 border-border"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 border-border">
                <Filter className="h-4 w-4" /> Filter
              </Button>
              <Button variant="outline" size="sm" className="gap-2 border-border">
                <Download className="h-4 w-4" /> Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filteredVendors.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Truck className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No Vendors Found</h3>
              <p className="text-muted-foreground max-w-sm mx-auto mt-1">
                Keep track of your suppliers by adding them to your directory.
              </p>
              <Button className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={handleOpenAdd}>
                Add First Vendor
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent text-xs uppercase font-bold text-muted-foreground">
                  <TableHead>Vendor Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>GSTIN / PAN</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVendors.map((vendor) => (
                  <TableRow key={vendor.id} className="hover:bg-muted/30 border-b border-border/50 transition-colors">
                    <TableCell className="font-bold text-emerald-600">{vendor.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-background text-[10px] font-black uppercase text-muted-foreground border-border">
                        {vendor.type || 'Indian'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-[10px] font-mono font-bold text-muted-foreground">
                        <span>GST: {vendor.gstin || 'N/A'}</span>
                        <span>PAN: {vendor.pan || 'N/A'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {vendor.email || 'N/A'}</div>
                        <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {vendor.phone || 'N/A'}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 border-border bg-background">
                          <DropdownMenuItem className="gap-2"><Eye className="h-3.5 w-3.5" /> View Profile</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 text-emerald-600" onClick={() => handleOpenEdit(vendor)}>
                            <Edit className="h-3.5 w-3.5" /> Edit Details</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2"><History className="h-3.5 w-3.5" /> History</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="gap-2 text-destructive focus:text-destructive" onClick={() => handleDelete(vendor.id)}>
                            <Trash2 className="h-3.5 w-3.5" /> Archive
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] border-border bg-background">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingVendor ? "Edit Vendor" : "Add New Vendor"}</DialogTitle>
              <DialogDescription>Manage your supplier profile and tax identities.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-6">
              <div className="space-y-2">
                <Label>Vendor Legal Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="bg-muted/30" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="bg-muted/30" />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="bg-muted/30" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>GSTIN</Label>
                  <Input value={formData.gstin} onChange={(e) => setFormData({...formData, gstin: e.target.value})} className="bg-muted/30 font-mono" />
                </div>
                <div className="space-y-2">
                  <Label>PAN</Label>
                  <Input value={formData.pan} onChange={(e) => setFormData({...formData, pan: e.target.value})} className="bg-muted/30 font-mono" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Office Address</Label>
                <Textarea value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} className="bg-muted/30 min-h-[80px]" />
              </div>
              <div className="space-y-2">
                <Label>State & GST Code</Label>
                <Select 
                  value={formData.state} 
                  onValueChange={(v) => {
                    const s = INDIAN_STATES.find(state => state.name === v);
                    setFormData({...formData, state: v, state_code: s?.code || ""});
                  }}
                >
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue placeholder="Select State" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map(s => (
                      <SelectItem key={s.code} value={s.name}>{s.name} ({s.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingVendor ? "Update Vendor" : "Save Vendor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
