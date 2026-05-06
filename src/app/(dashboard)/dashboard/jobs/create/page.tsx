"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Trash2, 
  ChevronLeft, 
  Loader2,
  Building2,
  ClipboardList,
  Search
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export default function CreateJobPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  const [formData, setFormData] = useState({
    customer_id: "",
    description: "",
    priority: "Medium",
    expected_completion: "",
    selling_price: "",
    internal_notes: ""
  })

  const [items, setItems] = useState<any[]>([
    { description: "", quantity: 1, unit: "pcs" }
  ])

  useEffect(() => {
    async function fetchData() {
      const { data: custData } = await supabase.from('customers').select('id, legal_name').eq('is_deleted', false)
      const { data: prodData } = await supabase.from('products').select('*').eq('is_deleted', false)
      setCustomers(custData || [])
      setProducts(prodData || [])
    }
    fetchData()
  }, [])

  const addItem = () => {
    setItems([...items, { description: "", quantity: 1, unit: "pcs" }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    setItems(newItems)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.customer_id) return toast.error("Please select a customer")
    if (items.some(i => !i.description)) return toast.error("Please fill in all item descriptions")

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()
      
      if (!profile?.company_id) throw new Error("Company profile not found")

      // 1. Get next sequence
      const currentYear = new Date().getFullYear().toString()
      const { data: seq } = await supabase
        .from('document_sequences')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('type', 'job_order')
        .eq('year', currentYear)
        .single()

      const nextNum = (seq?.last_number || 0) + 1
      const joNumber = `${seq?.prefix || 'JO-'}${String(nextNum).padStart(4, '0')}`

      // 2. Create Job Order
      const { data: jo, error: joErr } = await supabase
        .from('job_orders')
        .insert([{
          company_id: profile.company_id,
          customer_id: formData.customer_id,
          number: joNumber,
          description: formData.description,
          status: 'Pending',
          workflow_stage: 'Director',
          selling_price: parseFloat(formData.selling_price) || 0,
          priority: formData.priority,
          expected_completion: formData.expected_completion || null,
          internal_notes: formData.internal_notes
        }])
        .select()
        .single()

      if (joErr) throw joErr

      // 3. Create items
      const joItems = items.map(item => ({
        job_order_id: jo.id,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        status: 'Pending'
      }))

      const { error: itemsErr } = await supabase.from('job_order_items').insert(joItems)
      if (itemsErr) throw itemsErr

      // 4. Create initial Approval
      await supabase.from('job_order_approvals').insert({
        job_order_id: jo.id,
        stage: 'Director',
        status: 'Pending',
        due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      })

      // 5. Update sequence
      await supabase
        .from('document_sequences')
        .update({ last_number: nextNum })
        .eq('company_id', profile.company_id)
        .eq('type', 'job_order')
        .eq('year', currentYear)

      toast.success(`Job Order ${joNumber} created successfully`)
      router.push(`/dashboard/jobs/${jo.id}`)
    } catch (err: any) {
      toast.error(err.message || "Failed to create Job Order")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-indigo-950">Direct Work Order</h1>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <ClipboardList className="h-4 w-4" /> Create a job without a quotation.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <Card className="border-none shadow-xl bg-card">
            <CardHeader className="bg-muted/20 border-b">
              <CardTitle className="text-lg">Project Scope</CardTitle>
              <CardDescription>Define the tasks and deliverables for this job.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="w-[60%]">Description</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-center">Unit</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={index} className="group">
                      <TableCell>
                        <Input 
                          placeholder="Task or item description..." 
                          className="border-none bg-transparent focus-visible:ring-0 shadow-none font-medium h-12"
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          className="w-20 mx-auto text-center border-muted bg-muted/30 focus:bg-background h-9 rounded-lg"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          className="w-20 mx-auto text-center border-muted bg-muted/30 focus:bg-background h-9 rounded-lg"
                          value={item.unit}
                          onChange={(e) => updateItem(index, 'unit', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => removeItem(index)}
                          className="text-muted-foreground hover:text-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="p-4 border-t bg-muted/5">
                <Button type="button" variant="ghost" className="gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50" onClick={addItem}>
                  <Plus className="h-4 w-4" /> Add Line Item
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl bg-card">
            <CardHeader className="bg-muted/20 border-b">
              <CardTitle className="text-lg">Internal Context</CardTitle>
              <CardDescription>Detailed notes for the R&D and implementation teams.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <Textarea 
                placeholder="Explain the technical requirements, specific constraints, or client expectations..." 
                className="min-h-[150px] bg-muted/30 border-border/50 rounded-xl focus:ring-indigo-500"
                value={formData.internal_notes}
                onChange={(e) => setFormData({...formData, internal_notes: e.target.value})}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-xl bg-card">
            <CardHeader className="bg-indigo-600 text-white">
              <CardTitle className="text-sm uppercase font-black tracking-widest">Configuration</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Customer</label>
                <Select value={formData.customer_id} onValueChange={(v) => setFormData({...formData, customer_id: v})}>
                  <SelectTrigger className="bg-muted/50 border-none h-11 rounded-xl">
                    <SelectValue placeholder="Select Client" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.legal_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Job Heading</label>
                <Input 
                  placeholder="e.g. Website Overhaul" 
                  className="bg-muted/50 border-none h-11 rounded-xl"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Priority</label>
                  <Select value={formData.priority} onValueChange={(v) => setFormData({...formData, priority: v})}>
                    <SelectTrigger className="bg-muted/50 border-none h-11 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Due Date</label>
                  <Input 
                    type="date" 
                    className="bg-muted/50 border-none h-11 rounded-xl"
                    value={formData.expected_completion}
                    onChange={(e) => setFormData({...formData, expected_completion: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Selling Price (₹)</label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  className="bg-emerald-50 text-emerald-700 font-bold border-none h-12 rounded-xl text-lg"
                  value={formData.selling_price}
                  onChange={(e) => setFormData({...formData, selling_price: e.target.value})}
                />
                <p className="text-[9px] text-muted-foreground italic">Required for Profit & Loss analysis.</p>
              </div>

              <Button 
                type="submit" 
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-12 rounded-xl shadow-lg shadow-indigo-500/20 font-bold text-lg"
                disabled={loading}
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Initiate Job Order"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
