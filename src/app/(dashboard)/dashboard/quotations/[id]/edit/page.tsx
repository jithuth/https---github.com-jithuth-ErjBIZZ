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

export default function EditQuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  const [customerId, setCustomerId] = useState("")
  const [quoteNumber, setQuoteNumber] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [status, setStatus] = useState('Draft')
  
  const [items, setItems] = useState<any[]>([
    { product_id: "", description: "", quantity: 1, rate: 0, total: 0 }
  ])

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      const { data: custData } = await supabase.from('customers').select('*').eq('is_deleted', false)
      const { data: prodData } = await supabase.from('products').select('*').eq('is_deleted', false)
      
      if (custData) setCustomers(custData)
      if (prodData) setProducts(prodData)

      const { data: quote } = await supabase.from('quotations').select('*, quotation_items(*)').eq('id', id).single()
      
      if (quote) {
        setCustomerId(quote.customer_id)
        setQuoteNumber(quote.number)
        setDate(quote.date)
        setStatus(quote.status)
        if (quote.quotation_items?.length > 0) {
          setItems(quote.quotation_items)
        }
      }
      setLoading(false)
    }
    loadData()
  }, [id])

  const addItem = () => {
    setItems([...items, { product_id: "", description: "", quantity: 1, rate: 0, total: 0 }])
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index][field] = value
    
    if (field === 'product_id') {
      const product = products.find(p => p.id === value)
      if (product) {
        newItems[index].description = product.description || product.name
        newItems[index].rate = product.sale_price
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

  const total = items.reduce((acc, item) => acc + (item.total || 0), 0)

  const handleSave = async () => {
    if (!customerId) return toast.error("Please select a customer")
    setSaving(true)
    try {
      const { error: qErr } = await supabase
        .from('quotations')
        .update({
          customer_id: customerId,
          number: quoteNumber,
          date,
          status,
          total: total
        })
        .eq('id', id)

      if (qErr) throw qErr

      await supabase.from('quotation_items').delete().eq('quotation_id', id)
      
      const itemsToInsert = items.map(item => ({
        quotation_id: id,
        product_id: item.product_id || null,
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        total: item.total
      }))

      const { error: itemsErr } = await supabase.from('quotation_items').insert(itemsToInsert)
      if (itemsErr) throw itemsErr

      toast.success("Quotation updated successfully!")
      router.push('/dashboard/quotations')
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
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit Quotation</h1>
            <p className="text-muted-foreground">Updating proposal #{quoteNumber}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button 
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" 
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-md overflow-hidden bg-card">
            <CardHeader className="bg-muted/30 border-b">
              <CardTitle className="text-lg">Quotation Settings</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Customer</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger className="bg-muted/30"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.legal_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quote Number</Label>
                  <Input value={quoteNumber} onChange={(e) => setQuoteNumber(e.target.value)} className="bg-muted/30 font-mono font-bold" />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="bg-muted/30"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Draft">Draft</SelectItem>
                      <SelectItem value="Sent">Sent</SelectItem>
                      <SelectItem value="Accepted">Accepted</SelectItem>
                      <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Valid Until</Label>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-muted/30" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md overflow-hidden bg-card">
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Quoted Items</CardTitle>
              <Button variant="outline" size="sm" onClick={addItem} className="gap-2 border-emerald-500/50 text-emerald-600">
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="w-[300px]">Item / Task</TableHead>
                    <TableHead className="w-[100px]">Qty</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead className="text-right">Total</TableHead>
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
                            {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Input 
                          placeholder="Description..." 
                          className="mt-1 bg-transparent border-none text-[10px] p-0 h-auto text-muted-foreground focus-visible:ring-0" 
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input type="number" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))} className="bg-transparent border-none focus-visible:ring-0 p-0 text-center" />
                      </TableCell>
                      <TableCell>
                        <Input type="number" value={item.rate} onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value))} className="bg-transparent border-none focus-visible:ring-0 p-0 font-mono" />
                      </TableCell>
                      <TableCell className="text-right font-bold text-emerald-600">₹{(item.total || 0).toLocaleString()}</TableCell>
                      <TableCell><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => removeItem(index)}><Trash2 className="h-4 w-4" /></Button></TableCell>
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
              <CardTitle>Proposal Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex justify-between items-end">
                <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Estimate Total</div>
                <div className="text-3xl font-black text-foreground">₹{total.toLocaleString()}</div>
              </div>
              <p className="mt-4 text-[10px] text-muted-foreground leading-relaxed italic">
                * Taxes will be calculated upon conversion to Tax Invoice as per place of supply.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
