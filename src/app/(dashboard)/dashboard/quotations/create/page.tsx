"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { 
  ChevronLeft, 
  Plus, 
  Trash2, 
  Save,
  Loader2,
  Calculator,
  User,
  Calendar,
  FileText,
  FileCheck,
  CreditCard,
  MessageSquare
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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

export default function CreateQuotationPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  // Zoho Inspired State
  const [customerId, setCustomerId] = useState("")
  const [quoteNumber, setQuoteNumber] = useState(`QTN-${Date.now().toString().slice(-6)}`)
  const [referenceNo, setReferenceNo] = useState("")
  const [quoteDate, setQuoteDate] = useState(new Date().toISOString().split('T')[0])
  const [expiryDate, setExpiryDate] = useState("")
  const [salesperson, setSalesperson] = useState("")
  const [subject, setSubject] = useState("")
  const [customerNotes, setCustomerNotes] = useState("")
  const [termsConditions, setTermsConditions] = useState("1. Quotation is valid for 30 days.\n2. Payment: 50% Advance, 50% after delivery.\n3. Taxes as applicable.")
  
  const [items, setItems] = useState<any[]>([
    { product_id: "", description: "", hsn_sac: "", quantity: 1, rate: 0, total: 0 }
  ])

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
    setItems([...items, { product_id: "", description: "", hsn_sac: "", quantity: 1, rate: 0, total: 0 }])
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index][field] = value
    
    if (field === 'product_id') {
      const product = products.find(p => p.id === value)
      if (product) {
        newItems[index].description = product.description || product.name
        newItems[index].rate = product.sale_price
        newItems[index].hsn_sac = product.hsn_sac || ""
      }
    }
    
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

  const calculateSubtotal = () => items.reduce((acc, item) => acc + (item.total || 0), 0)
  const subtotal = calculateSubtotal()

  const handleSave = async () => {
    if (!customerId) return toast.error("Please select a customer")
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

      // 1. Save Quotation
      const { data: quotation, error: qErr } = await supabase
        .from('quotations')
        .insert([{
          company_id: profile?.company_id,
          customer_id: customerId,
          number: quoteNumber,
          reference_no: referenceNo,
          subject: subject,
          date: quoteDate,
          expiry_date: expiryDate || null,
          salesperson: salesperson,
          total: subtotal,
          customer_notes: customerNotes,
          terms_conditions: termsConditions,
          created_by: user?.id,
          status: 'Draft'
        }])
        .select()
        .single()

      if (qErr) throw qErr

      // 2. Save Items
      const itemsToInsert = items.map(item => ({
        quotation_id: quotation.id,
        product_id: item.product_id || null,
        description: item.description,
        hsn_sac: item.hsn_sac,
        quantity: item.quantity,
        rate: item.rate,
        total: item.total
      }))

      const { error: itemsErr } = await supabase.from('quotation_items').insert(itemsToInsert)
      if (itemsErr) throw itemsErr

      toast.success("Quotation created successfully!")
      router.push('/dashboard/quotations')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full hover:bg-muted">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">New Quotation</h1>
            <p className="text-muted-foreground italic">Professional estimates modeled after Zoho Standards.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="border-border shadow-sm">Save as Draft</Button>
          <Button 
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl" 
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save & Send
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-md bg-card overflow-hidden">
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center gap-2 py-4">
              <FileText className="h-5 w-5 text-emerald-500" />
              <CardTitle className="text-lg">Quotation Information</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer Name</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="bg-muted/30 border-border h-11">
                      <SelectValue placeholder="Search or select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.legal_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Quotation #</Label>
                  <Input value={quoteNumber || ""} onChange={(e) => setQuoteNumber(e.target.value)} className="bg-muted/30 border-border h-11 font-mono font-bold" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Reference #</Label>
                  <Input placeholder="Internal Ref / PO Ref" value={referenceNo || ""} onChange={(e) => setReferenceNo(e.target.value)} className="bg-muted/30 border-border h-11" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Quote Date</Label>
                    <Input type="date" value={quoteDate || ""} onChange={(e) => setQuoteDate(e.target.value)} className="bg-muted/30 border-border h-11" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-red-500">Expiry Date</Label>
                    <Input type="date" value={expiryDate || ""} onChange={(e) => setExpiryDate(e.target.value)} className="bg-muted/30 border-border h-11" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Salesperson</Label>
                  <Input placeholder="Select salesperson" value={salesperson || ""} onChange={(e) => setSalesperson(e.target.value)} className="bg-muted/30 border-border h-11" />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Subject</Label>
                  <Input placeholder="Quotation for IT Infrastructure..." value={subject || ""} onChange={(e) => setSubject(e.target.value)} className="bg-muted/30 border-border h-11" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-card overflow-hidden">
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-emerald-500" />
                <CardTitle className="text-lg">Item Details</CardTitle>
              </div>
              <Button variant="outline" size="sm" onClick={addItem} className="gap-2 border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/10 transition-all">
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[300px] text-xs uppercase font-bold text-muted-foreground pl-6">Product / Service</TableHead>
                    <TableHead className="w-[120px] text-xs uppercase font-bold text-muted-foreground">HSN/SAC</TableHead>
                    <TableHead className="w-[100px] text-xs uppercase font-bold text-muted-foreground">Quantity</TableHead>
                    <TableHead className="text-xs uppercase font-bold text-muted-foreground">Rate</TableHead>
                    <TableHead className="text-right text-xs uppercase font-bold text-muted-foreground pr-6">Amount</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={index} className="border-b border-border/50 group">
                      <TableCell className="pl-6">
                        <Select value={item.product_id} onValueChange={(val) => updateItem(index, 'product_id', val)}>
                          <SelectTrigger className="bg-transparent border-none focus:ring-0 shadow-none p-0 h-auto font-bold text-foreground">
                            <SelectValue placeholder="Select Product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Textarea 
                          placeholder="Line item description..." 
                          className="mt-1 bg-transparent border-none text-xs p-0 h-auto text-muted-foreground focus-visible:ring-0 min-h-[40px] resize-none" 
                          value={item.description || ""}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          placeholder="Code" 
                          value={item.hsn_sac || ""} 
                          onChange={(e) => updateItem(index, 'hsn_sac', e.target.value)}
                          className="bg-transparent border-none focus-visible:ring-0 p-0 font-mono text-[10px]"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={item.quantity || 0} 
                          onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))}
                          className="bg-transparent border-none focus-visible:ring-0 p-0 text-center font-mono"
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          value={item.rate || 0} 
                          onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value))}
                          className="bg-transparent border-none focus-visible:ring-0 p-0 font-mono text-emerald-600 font-bold"
                        />
                      </TableCell>
                      <TableCell className="text-right pr-6 font-black text-foreground">
                        ₹{(item.total || 0).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeItem(index)}>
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
          <Card className="border-none shadow-xl bg-emerald-600 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <FileCheck className="h-20 w-20" />
            </div>
            <CardHeader>
              <CardTitle className="text-lg opacity-90">Quote Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-between items-center text-sm">
                <span className="opacity-80">Subtotal</span>
                <span className="font-bold font-mono">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="pt-6 border-t border-white/20 flex flex-col">
                <span className="text-xs uppercase font-bold opacity-70 tracking-widest mb-1">Estimated Total</span>
                <div className="text-4xl font-black">₹{subtotal.toLocaleString()}</div>
                <p className="text-[10px] mt-2 opacity-60 italic">* Standard GST rates apply upon conversion to Tax Invoice.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-card overflow-hidden">
            <CardHeader className="bg-muted/30 border-b py-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-500" />
                Notes & Terms
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Customer Notes</Label>
                <Textarea 
                  placeholder="Will be visible to client..." 
                  value={customerNotes || ""}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="bg-muted/30 border-border min-h-[80px] text-sm focus-visible:ring-emerald-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Terms & Conditions</Label>
                <Textarea 
                  placeholder="Legal requirements..." 
                  value={termsConditions || ""}
                  onChange={(e) => setTermsConditions(e.target.value)}
                  className="bg-muted/30 border-border min-h-[120px] text-sm focus-visible:ring-emerald-500 font-mono text-[11px]"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
