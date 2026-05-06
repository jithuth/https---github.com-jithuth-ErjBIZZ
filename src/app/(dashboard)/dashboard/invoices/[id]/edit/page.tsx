"use client"

import { useEffect, useState, use } from "react"
import { useRouter } from "next/navigation"
import { 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Save,
  Loader2,
  Calculator,
  Building2,
  Calendar,
  FileText
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"

export default function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  const [customerId, setCustomerId] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [invoiceType, setInvoiceType] = useState('Tax Invoice')
  const [placeOfSupply, setPlaceOfSupply] = useState('Within State')
  
  const [items, setItems] = useState<any[]>([
    { product_id: "", description: "", quantity: 1, rate: 0, gst_rate: 18, total: 0 }
  ])

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      // Fetch customers and products
      const { data: custData } = await supabase.from('customers').select('*').eq('is_deleted', false)
      const { data: prodData } = await supabase.from('products').select('*').eq('is_deleted', false)
      
      if (custData) setCustomers(custData)
      if (prodData) setProducts(prodData)

      // Fetch existing invoice
      const { data: invoice } = await supabase.from('invoices').select('*, invoice_items(*)').eq('id', id).single()
      
      if (invoice) {
        setCustomerId(invoice.customer_id)
        setInvoiceNumber(invoice.number)
        setDate(invoice.date)
        setInvoiceType(invoice.type)
        setPlaceOfSupply(invoice.cgst > 0 ? 'Within State' : 'Interstate')
        if (invoice.invoice_items?.length > 0) {
          setItems(invoice.invoice_items)
        }
      }
      setLoading(false)
    }
    loadData()
  }, [id])

  const addItem = () => {
    setItems([...items, { product_id: "", description: "", quantity: 1, rate: 0, gst_rate: 18, total: 0 }])
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index][field] = value
    
    // Auto-fill description/rate if product selected
    if (field === 'product_id') {
      const product = products.find(p => p.id === value)
      if (product) {
        newItems[index].description = product.description || product.name
        newItems[index].rate = product.sale_price
        newItems[index].gst_rate = product.gst_rate
      }
    }
    
    // Calculate row total
    const qty = newItems[index].quantity || 0
    const rate = newItems[index].rate || 0
    newItems[index].total = qty * rate
    setItems(newItems)
  }

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index))
    }
  }

  const calculateTotals = () => {
    const subtotal = items.reduce((acc, item) => acc + (item.total || 0), 0)
    let cgst = 0, sgst = 0, igst = 0
    
    if (placeOfSupply === 'Within State') {
      cgst = subtotal * 0.09
      sgst = subtotal * 0.09
    } else {
      igst = subtotal * 0.18
    }
    
    const total = subtotal + cgst + sgst + igst
    return { subtotal, cgst, sgst, igst, total }
  }

  const totals = calculateTotals()

  const handleSave = async () => {
    if (!customerId) return toast.error("Please select a customer")
    setSaving(true)
    try {
      // 1. Update Invoice
      const { error: invErr } = await supabase
        .from('invoices')
        .update({
          customer_id: customerId,
          number: invoiceNumber,
          date,
          type: invoiceType,
          subtotal: totals.subtotal,
          tax_amount: totals.cgst + totals.sgst + totals.igst,
          total: totals.total,
          cgst: totals.cgst,
          sgst: totals.sgst,
          igst: totals.igst
        })
        .eq('id', id)

      if (invErr) throw invErr

      // 2. Delete old items and insert new ones (simpler than syncing)
      await supabase.from('invoice_items').delete().eq('invoice_id', id)
      
      const itemsToInsert = items.map(item => ({
        invoice_id: id,
        product_id: item.product_id || null,
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        taxable_value: item.total,
        gst_rate: item.gst_rate,
        total: item.total * (1 + (item.gst_rate / 100)) // This is a rough calc, should match totals logic
      }))

      const { error: itemsErr } = await supabase.from('invoice_items').insert(itemsToInsert)
      if (itemsErr) throw itemsErr

      toast.success("Invoice updated successfully!")
      router.push('/dashboard/invoices')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-500" /></div>

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full hover:bg-muted">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Edit Invoice</h1>
            <p className="text-muted-foreground">Updating document #{invoiceNumber}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.back()} className="border-border shadow-sm">Cancel</Button>
          <Button 
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" 
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Update Invoice
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-md bg-card overflow-hidden">
            <CardHeader className="bg-muted/30 border-b">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-500" />
                <CardTitle>Document Details</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Client / Customer</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="bg-muted/30 border-border">
                      <SelectValue placeholder="Select Customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.legal_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Invoice Number</Label>
                  <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="bg-muted/30 border-border font-mono font-bold" />
                </div>
                <div className="space-y-2">
                  <Label>Supply Type</Label>
                  <Select value={placeOfSupply} onValueChange={setPlaceOfSupply}>
                    <SelectTrigger className="bg-muted/30 border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Within State">Intrastate (CGST + SGST)</SelectItem>
                      <SelectItem value="Interstate">Interstate (IGST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date of Issue</Label>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-muted/30 border-border" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-card overflow-hidden">
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-emerald-500" />
                <CardTitle>Line Items</CardTitle>
              </div>
              <Button variant="outline" size="sm" onClick={addItem} className="gap-2 border-emerald-500/50 text-emerald-600 hover:bg-emerald-50">
                <Plus className="h-4 w-4" /> Add Line
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="w-[300px]">Product / Service</TableHead>
                    <TableHead className="w-[100px]">Qty</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={index} className="border-b border-border/50">
                      <TableCell>
                        <Select value={item.product_id} onValueChange={(val) => updateItem(index, 'product_id', val)}>
                          <SelectTrigger className="bg-transparent border-none focus:ring-0 shadow-none p-0 h-auto font-medium">
                            <SelectValue placeholder="Select Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input 
                          placeholder="Extra description..." 
                          className="mt-1 bg-transparent border-none text-[10px] p-0 h-auto text-muted-foreground focus-visible:ring-0" 
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={item.quantity} 
                          onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))}
                          className="bg-transparent border-none focus-visible:ring-0 p-0 text-center"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={item.rate} 
                          onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value))}
                          className="bg-transparent border-none focus-visible:ring-0 p-0 font-mono"
                        />
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        ₹{(item.total || 0).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => removeItem(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-none shadow-xl bg-card overflow-hidden">
            <CardHeader className="bg-emerald-600 text-white">
              <CardTitle>Invoice Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-bold font-mono">₹{totals.subtotal.toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-border border-dashed space-y-2">
                {placeOfSupply === 'Within State' ? (
                  <>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">CGST (9%)</span>
                      <span className="font-medium font-mono text-emerald-600">+ ₹{totals.cgst.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">SGST (9%)</span>
                      <span className="font-medium font-mono text-emerald-600">+ ₹{totals.sgst.toLocaleString()}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">IGST (18%)</span>
                    <span className="font-medium font-mono text-emerald-600">+ ₹{totals.igst.toLocaleString()}</span>
                  </div>
                )}
              </div>
              <div className="pt-4 border-t border-border flex justify-between items-end">
                <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Grand Total</div>
                <div className="text-3xl font-black text-foreground">₹{totals.total.toLocaleString()}</div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-muted/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Notes / Terms</CardTitle>
            </CardHeader>
            <CardContent>
              <textarea 
                className="w-full h-32 bg-transparent border-none focus:ring-0 text-sm resize-none" 
                placeholder="Add special terms, bank details, or thank you message..."
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
