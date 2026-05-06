"use client"

import { useState, useEffect } from "react"
import { 
  Plus, 
  Trash2, 
  Save, 
  ChevronLeft,
  Search,
  Calculator,
  FileCheck,
  Globe,
  Loader2,
  Package,
  User as UserIcon,
  X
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
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"

interface Item {
  id: string
  product_id?: string
  description: string
  hsn: string
  quantity: number
  rate: number
  discount: number
  taxRate: number
  taxableValue: number
  cgst: number
  sgst: number
  igst: number
  total: number
}

export default function CreateInvoicePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [customerId, setCustomerId] = useState<string>("")
  const [invoiceNumber, setInvoiceNumber] = useState("INV-" + Date.now().toString().slice(-6))
  const [items, setItems] = useState<Item[]>([
    { id: "1", description: "", hsn: "", quantity: 1, rate: 0, discount: 0, taxRate: 18, taxableValue: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
  ])
  const [placeOfSupply, setPlaceOfSupply] = useState("Local")
  const [invoiceType, setInvoiceType] = useState(searchParams.get('type') === 'proforma' ? "Proforma Invoice" : searchParams.get('type') === 'export' ? "Export Invoice" : "Tax Invoice")

  useEffect(() => {
    async function loadData() {
      const { data: custData } = await supabase.from('customers').select('*').eq('is_deleted', false)
      const { data: prodData } = await supabase.from('products').select('*').eq('is_deleted', false)
      if (custData) setCustomers(custData)
      if (prodData) setProducts(prodData)
    }
    loadData()
  }, [])

  const addItem = () => {
    setItems([...items, { 
      id: Math.random().toString(36).substr(2, 9), 
      description: "", 
      hsn: "", 
      quantity: 1, 
      rate: 0, 
      discount: 0, 
      taxRate: 18, 
      taxableValue: 0, 
      cgst: 0, 
      sgst: 0, 
      igst: 0, 
      total: 0 
    }])
  }

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id))
    }
  }

  const selectProduct = (id: string, productId: string) => {
    const product = products.find(p => p.id === productId)
    if (!product) return

    const newItems = items.map(item => {
      if (item.id === id) {
        const updatedItem = { 
          ...item, 
          product_id: product.id,
          description: product.name,
          hsn: product.hsn_sac || "",
          rate: product.selling_price || 0,
          taxRate: product.gst_rate || 18
        }
        return calculateItem(updatedItem)
      }
      return item
    })
    setItems(newItems)
  }

  const updateItem = (id: string, field: keyof Item, value: any) => {
    const newItems = items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value }
        return calculateItem(updatedItem)
      }
      return item
    })
    setItems(newItems)
  }

  const calculateItem = (item: Item) => {
    const taxableValue = (item.quantity * item.rate) - item.discount
    const taxAmount = (taxableValue * item.taxRate) / 100
    
    let cgst = 0, sgst = 0, igst = 0
    if (placeOfSupply === "Local") {
      cgst = taxAmount / 2
      sgst = taxAmount / 2
    } else {
      igst = taxAmount
    }
    
    return {
      ...item,
      taxableValue,
      cgst,
      sgst,
      igst,
      total: taxableValue + taxAmount
    }
  }

  useEffect(() => {
    setItems(items.map(item => calculateItem(item)))
  }, [placeOfSupply])

  const totals = items.reduce((acc, item) => ({
    taxable: acc.taxable + item.taxableValue,
    cgst: acc.cgst + item.cgst,
    sgst: acc.sgst + item.sgst,
    igst: acc.igst + item.igst,
    total: acc.total + item.total
  }), { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 })

  const handleSave = async () => {
    if (!customerId) {
      toast.error("Please select a customer")
      return
    }
    setLoading(true)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      // 1. Create Invoice
      const { data: invoice, error: invError } = await supabase
        .from('invoices')
        .insert([{
          company_id: profile?.company_id,
          customer_id: customerId,
          number: invoiceNumber,
          type: invoiceType,
          date: new Date().toISOString().split('T')[0],
          subtotal: totals.taxable,
          tax_amount: totals.cgst + totals.sgst + totals.igst,
          total: totals.total,
          status: 'Unpaid',
          created_by: user?.id
        }])
        .select()
        .single()

      if (invError) throw invError

      // 2. Create Items
      const invoiceItems = items.map(item => ({
        invoice_id: invoice.id,
        product_id: item.product_id,
        description: item.description,
        hsn_sac: item.hsn,
        quantity: item.quantity,
        rate: item.rate,
        discount: item.discount,
        taxable_value: item.taxableValue,
        gst_rate: item.taxRate,
        cgst: item.cgst,
        sgst: item.sgst,
        igst: item.igst,
        total: item.total
      }))

      const { error: itemsError } = await supabase.from('invoice_items').insert(invoiceItems)
      if (itemsError) throw itemsError

      toast.success("Invoice generated successfully!")
      router.push("/dashboard/invoices")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full hover:bg-muted">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Create {invoiceType}</h1>
            <p className="text-muted-foreground">Drafting a new professional document.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2 border-border">Preview</Button>
          <Button onClick={handleSave} disabled={loading} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Invoice
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-md">
            <CardHeader className="bg-muted/30 border-b">
              <CardTitle className="text-lg">Customer & Context</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Client / Customer</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="bg-muted/30">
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
                  <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="bg-muted/30" />
                </div>

                {invoiceType === 'Export Invoice' && (
                  <>
                    <div className="space-y-2">
                      <Label>Currency</Label>
                      <Select defaultValue="USD">
                        <SelectTrigger className="bg-muted/30"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Exchange Rate (to INR)</Label>
                      <Input type="number" defaultValue="83.50" className="bg-muted/30" />
                    </div>
                    <div className="space-y-2">
                      <Label>Shipping Bill #</Label>
                      <Input placeholder="SB12345" className="bg-muted/30" />
                    </div>
                    <div className="space-y-2">
                      <Label>Port of Loading/Export</Label>
                      <Input placeholder="JNPT, Mumbai" className="bg-muted/30" />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label>Supply Type</Label>
                  <Select value={placeOfSupply} onValueChange={setPlaceOfSupply}>
                    <SelectTrigger className="bg-muted/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Local">Intra-state (CGST + SGST)</SelectItem>
                      <SelectItem value="Inter-state">Inter-state (IGST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Document Type</Label>
                  <Select value={invoiceType} onValueChange={setInvoiceType}>
                    <SelectTrigger className="bg-muted/30">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Tax Invoice">Tax Invoice</SelectItem>
                      <SelectItem value="Export Invoice">Export Invoice</SelectItem>
                      <SelectItem value="Proforma Invoice">Proforma Invoice</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md overflow-hidden">
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Invoice Items</CardTitle>
              <Button variant="outline" size="sm" onClick={addItem} className="gap-2 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/5">
                <Plus className="h-4 w-4" /> Add Row
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/10 hover:bg-transparent uppercase text-[10px] font-black tracking-widest text-muted-foreground">
                    <TableHead className="w-[35%] pl-6">Item Details</TableHead>
                    <TableHead className="w-[15%]">HSN/SAC</TableHead>
                    <TableHead className="w-[10%]">Qty</TableHead>
                    <TableHead className="w-[15%]">Rate</TableHead>
                    <TableHead className="w-[10%]">Tax %</TableHead>
                    <TableHead className="text-right pr-6">Total</TableHead>
                    <TableHead className="w-[40px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/20 border-b border-border/50">
                      <TableCell className="space-y-2 pl-6">
                        <Select value={item.product_id} onValueChange={(v) => selectProduct(item.id, v)}>
                          <SelectTrigger className="bg-background border-border/50 h-8 text-xs font-bold">
                            <SelectValue placeholder="Pick a product..." />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input 
                          placeholder="Or enter manual description" 
                          value={item.description}
                          onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                          className="h-8 text-[11px] bg-muted/20 border-none italic"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          placeholder="Code" 
                          value={item.hsn} 
                          onChange={(e) => updateItem(item.id, 'hsn', e.target.value)}
                          className="h-8 text-xs bg-muted/20 border-none font-mono"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          className="w-full h-8 text-xs bg-transparent border-none text-center font-mono" 
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          className="w-full h-8 text-xs bg-transparent border-none font-mono text-emerald-600 font-bold" 
                          value={item.rate}
                          onChange={(e) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                        />
                      </TableCell>
                      <TableCell>
                        <Select 
                          value={item.taxRate.toString()} 
                          onValueChange={(v) => updateItem(item.id, 'taxRate', parseFloat(v))}
                        >
                          <SelectTrigger className="w-full h-8 text-[10px] bg-background border-none font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[0, 5, 12, 18, 28].map(r => <SelectItem key={r} value={r.toString()}>{r}%</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right font-black text-sm pr-6">
                        ₹{item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10" onClick={() => removeItem(item.id)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-md bg-emerald-600 text-white overflow-hidden">
            <CardHeader className="bg-white/10">
              <CardTitle className="text-lg">Financial Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between text-sm font-medium opacity-90">
                <span>Net Taxable</span>
                <span>₹{totals.taxable.toLocaleString()}</span>
              </div>
              <div className="space-y-2 border-y border-white/10 py-4">
                {placeOfSupply === "Local" ? (
                  <>
                    <div className="flex justify-between text-xs opacity-80">
                      <span>CGST (Output)</span>
                      <span>₹{totals.cgst.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs opacity-80">
                      <span>SGST (Output)</span>
                      <span>₹{totals.sgst.toLocaleString()}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-xs opacity-80">
                    <span>IGST (Export/Interstate)</span>
                    <span>₹{totals.igst.toLocaleString()}</span>
                  </div>
                )}
              </div>
              <div className="pt-2 flex justify-between items-end">
                <span className="text-lg font-bold">Payable Amount</span>
                <span className="text-3xl font-black">₹{totals.total.toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardHeader className="border-b">
              <CardTitle className="text-lg">Final Touches</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <Label className="text-xs uppercase text-muted-foreground font-bold">Internal Notes</Label>
                <Textarea placeholder="Visible only to you..." className="bg-muted/20 min-h-[80px]" />
              </div>
              <div className="flex items-center space-x-3 p-3 rounded-lg bg-muted/30 border border-border/50">
                <Checkbox id="terms" defaultChecked />
                <label htmlFor="terms" className="text-xs text-muted-foreground leading-tight">
                  Append default Terms & Conditions and Bank Details to PDF.
                </label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
