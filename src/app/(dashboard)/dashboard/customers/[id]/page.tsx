"use client"

import { useEffect, useState, use } from "react"
import { 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  ChevronLeft, 
  Plus,
  FileText,
  CreditCard,
  History,
  MoreVertical,
  Loader2,
  Trash2,
  Edit,
  Download
} from "lucide-react"
import * as XLSX from 'xlsx'

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const [loading, setLoading] = useState(true)
  const [customer, setCustomer] = useState<any>(null)
  const [invoices, setInvoices] = useState<any[]>([])
  const supabase = createClient()

  useEffect(() => {
    async function fetchDetails() {
      setLoading(true)
      const { data: custData } = await supabase.from('customers').select('*').eq('id', id).single()
      const { data: invData } = await supabase.from('invoices').select('*').eq('customer_id', id).order('date', { ascending: false })
      
      if (custData) setCustomer(custData)
      if (invData) setInvoices(invData)
      setLoading(false)
    }
    fetchDetails()
  }, [id])

  if (loading) return <div className="p-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-500" /></div>
  if (!customer) return <div className="p-20 text-center">Customer not found</div>

  const totalOutstanding = invoices.filter(i => i.status !== 'Paid').reduce((acc, i) => acc + i.total, 0)

  const handleExportInvoices = () => {
    const dataToExport = invoices.map(inv => ({
      'Invoice #': inv.number,
      'Date': new Date(inv.date).toLocaleDateString(),
      'Status': inv.status,
      'Total Amount': inv.total,
      'Balance Due': inv.balance_due
    }))

    const ws = XLSX.utils.json_to_sheet(dataToExport)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Invoices")
    XLSX.writeFile(wb, `${customer.legal_name}_Invoices.xlsx`)
    toast.success("Invoices exported to Excel")
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full hover:bg-muted">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-4">
            {customer.logo_url ? (
              <div className="h-16 w-16 rounded-lg border bg-white p-2 shadow-sm">
                <img src={customer.logo_url} alt={customer.legal_name} className="h-full w-full object-contain" />
              </div>
            ) : (
              <div className="h-16 w-16 rounded-lg border bg-muted flex items-center justify-center">
                <Building2 className="h-8 w-8 text-muted-foreground/30" />
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{customer.legal_name}</h1>
              <div className="text-muted-foreground flex items-center gap-2 mt-1">
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-none uppercase text-[10px] font-bold">
                  {customer.type}
                </Badge>
                {customer.gstin || 'No GSTIN'}
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExportInvoices} className="gap-2 border-border shadow-sm">
            <Download className="h-4 w-4" /> Download Data
          </Button>
          <Button variant="outline" className="gap-2 border-border shadow-sm">
            <Edit className="h-4 w-4" /> Edit Profile
          </Button>
          <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={() => router.push(`/dashboard/invoices/create?customer=${id}`)}>
            <Plus className="h-4 w-4" /> New Invoice
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card className="border-none shadow-md bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Invoiced</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">₹{invoices.reduce((acc, i) => acc + i.total, 0).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-red-500">Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-500">₹{totalOutstanding.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{invoices.length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-emerald-500">Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-emerald-500">{invoices.filter(i => i.status === 'Paid').length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-none shadow-md overflow-hidden bg-card">
            <CardHeader className="bg-muted/30 border-b">
              <CardTitle className="text-lg">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-tight text-muted-foreground">Email</p>
                    <p className="text-sm font-medium">{customer.email || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-tight text-muted-foreground">Phone</p>
                    <p className="text-sm font-medium">{customer.phone || 'N/A'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-tight text-muted-foreground">Address</p>
                    <p className="text-sm font-medium leading-relaxed">{customer.address}, {customer.state} ({customer.state_code})</p>
                  </div>
                </div>
              </div>
              <div className="pt-6 border-t border-border">
                <p className="text-xs font-bold uppercase tracking-tight text-muted-foreground mb-4">Tax Details</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                    <p className="text-[10px] uppercase text-muted-foreground font-bold">GSTIN</p>
                    <p className="text-sm font-mono font-bold truncate">{customer.gstin || 'N/A'}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50">
                    <p className="text-[10px] uppercase text-muted-foreground font-bold">PAN</p>
                    <p className="text-sm font-mono font-bold truncate">{customer.pan || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Tabs defaultValue="invoices" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1">
              <TabsTrigger value="invoices" className="gap-2"><FileText className="h-4 w-4" /> Invoices</TabsTrigger>
              <TabsTrigger value="payments" className="gap-2"><CreditCard className="h-4 w-4" /> Payments</TabsTrigger>
              <TabsTrigger value="history" className="gap-2"><History className="h-4 w-4" /> Timeline</TabsTrigger>
            </TabsList>
            
            <div className="mt-6">
              <TabsContent value="invoices">
                <Card className="border-none shadow-md overflow-hidden bg-card">
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader className="bg-muted/10 hover:bg-transparent">
                        <TableRow>
                          <TableHead>Invoice #</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {invoices.map((inv) => (
                          <TableRow key={inv.id} className="hover:bg-muted/30 border-b border-border/50">
                            <TableCell className="font-bold text-emerald-600">{inv.number}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{new Date(inv.date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-right font-black">₹{inv.total.toLocaleString()}</TableCell>
                            <TableCell>
                              <Badge 
                                variant="secondary" 
                                className={
                                  inv.status === 'Paid' 
                                  ? 'bg-emerald-500/10 text-emerald-500 border-none text-[10px]' 
                                  : 'bg-amber-500/10 text-amber-500 border-none text-[10px]'
                                }
                              >
                                {inv.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="payments">
                <div className="flex flex-col items-center justify-center py-20 bg-muted/5 border-2 border-dashed border-border/50 rounded-2xl text-center">
                  <CreditCard className="h-10 w-10 text-muted-foreground/20 mb-3" />
                  <p className="text-muted-foreground text-sm">Payment history integration coming soon.</p>
                </div>
              </TabsContent>
              <TabsContent value="history">
                <div className="p-8 space-y-6">
                  {invoices.slice(0, 3).map((inv, idx) => (
                    <div key={idx} className="flex gap-4 relative">
                      {idx !== 2 && <div className="absolute left-[11px] top-6 bottom-0 w-[1px] bg-border" />}
                      <div className="h-6 w-6 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0 z-10">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Invoice {inv.number} generated</p>
                        <p className="text-xs text-muted-foreground">{new Date(inv.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
