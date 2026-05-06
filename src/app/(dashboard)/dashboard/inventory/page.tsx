"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Package, 
  Tag, 
  BarChart2,
  Filter,
  Download,
  Loader2,
  Trash2,
  Edit
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

export default function InventoryPage() {
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  // Form State for New Product
  const [formData, setFormData] = useState({
    name: "",
    type: "Service",
    sku: "",
    hsn_sac: "",
    selling_price: 0,
    gst_rate: 18,
  })

  useEffect(() => {
    fetchProducts()
  }, [])

  async function fetchProducts() {
    setLoading(true)
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('is_deleted', false)
      .order('name')
    if (data) setProducts(data)
    setLoading(false)
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      if (!profile?.company_id) {
        throw new Error("Your profile is not linked to a company. Please complete onboarding.")
      }

      const { error } = await supabase.from('products').insert([{
        ...formData,
        company_id: profile.company_id
      }])

      if (error) throw error
      toast.success("Product added successfully")
      setIsDialogOpen(false)
      fetchProducts()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.hsn_sac?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Inventory & Services</h1>
          <p className="text-muted-foreground">Manage your catalog of Goods and Services with HSN/SAC codes.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg">
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] border-border bg-background">
            <form onSubmit={handleAddProduct}>
              <DialogHeader>
                <DialogTitle>Add New Item</DialogTitle>
                <DialogDescription>Create a new product or service for your catalog.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">Name</Label>
                  <Input id="name" value={formData.name || ""} onChange={(e) => setFormData({...formData, name: e.target.value})} className="col-span-3 bg-muted/30" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="type" className="text-right">Type</Label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                    <SelectTrigger className="col-span-3 bg-muted/30">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Goods">Goods (Physical)</SelectItem>
                      <SelectItem value="Service">Service (Software/Consulting)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="sku" className="text-right">SKU / Code</Label>
                  <Input id="sku" value={formData.sku || ""} onChange={(e) => setFormData({...formData, sku: e.target.value})} className="col-span-3 bg-muted/30" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="hsn" className="text-right">HSN / SAC</Label>
                  <Input id="hsn" value={formData.hsn_sac || ""} onChange={(e) => setFormData({...formData, hsn_sac: e.target.value})} className="col-span-3 bg-muted/30" placeholder="e.g. 998311" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="price" className="text-right">Price (₹)</Label>
                  <Input 
                    id="price" 
                    type="number" 
                    value={formData.selling_price || ""} 
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setFormData({...formData, selling_price: isNaN(val) ? 0 : val});
                    }} 
                    className="col-span-3 bg-muted/30" 
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="gst" className="text-right">GST Rate (%)</Label>
                  <Select value={formData.gst_rate.toString()} onValueChange={(v) => setFormData({...formData, gst_rate: parseInt(v)})}>
                    <SelectTrigger className="col-span-3 bg-muted/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">0% (Exempt)</SelectItem>
                      <SelectItem value="5">5%</SelectItem>
                      <SelectItem value="12">12%</SelectItem>
                      <SelectItem value="18">18% (Standard IT)</SelectItem>
                      <SelectItem value="28">28%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Item
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Services</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.filter(p => p.type === 'Service').length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Goods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.filter(p => p.type === 'Goods').length}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b bg-muted/30 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search items, SKU, HSN..." 
                className="pl-9 bg-background focus-visible:ring-emerald-500"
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
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Package className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">Catalog is Empty</h3>
              <p className="text-muted-foreground max-w-xs mx-auto mt-1">
                Start building your inventory or service menu to use them in invoices.
              </p>
              <Button variant="outline" className="mt-6 border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10" onClick={() => setIsDialogOpen(true)}>
                Add Your First Item
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Item Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>SKU / HSN</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>GST</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id} className="hover:bg-muted/30 border-b border-border/50">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded bg-emerald-500/10 flex items-center justify-center">
                          {product.type === 'Goods' ? <Package className="h-4 w-4 text-emerald-500" /> : <Tag className="h-4 w-4 text-emerald-500" />}
                        </div>
                        <span className="font-medium text-foreground">{product.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-background text-[10px] uppercase font-bold text-muted-foreground">
                        {product.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-xs text-muted-foreground font-mono">
                        <span>SKU: {product.sku || "N/A"}</span>
                        <span>HSN: {product.hsn_sac || "N/A"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">₹{product.selling_price.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-none font-bold">
                        {product.gst_rate}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40 border-border bg-background">
                          <DropdownMenuItem className="gap-2"><Edit className="h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2"><BarChart2 className="h-3.5 w-3.5" /> View Sales</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2 text-destructive focus:text-destructive"
                            onClick={async () => {
                              if (confirm("Are you sure you want to archive this item?")) {
                                const { deleteProduct } = await import('@/lib/crud-actions');
                                try {
                                  await deleteProduct(product.id);
                                  const { toast } = await import('sonner');
                                  toast.success("Item archived");
                                  window.location.reload();
                                } catch (err: any) {
                                  const { toast } = await import('sonner');
                                  toast.error(err.message);
                                }
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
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
    </div>
  )
}
