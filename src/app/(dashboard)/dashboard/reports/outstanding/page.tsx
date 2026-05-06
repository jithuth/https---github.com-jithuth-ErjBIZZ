"use client"

import { useEffect, useState } from "react"
import { 
  Building2, 
  Search, 
  Filter, 
  ArrowRight, 
  Download, 
  FileText, 
  AlertCircle,
  Clock,
  CheckCircle2,
  Calendar,
  MoreVertical,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  DollarSign,
  User,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/client"
import { format, differenceInDays } from "date-fns"
import { useRouter } from "next/navigation"

export default function OutstandingReportPage() {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    fetchOutstandingInvoices()
  }, [])

  async function fetchOutstandingInvoices() {
    setLoading(true)
    const { data } = await supabase
      .from('invoices')
      .select('*, customers(legal_name, email, phone)')
      .gt('balance_due', 0)
      .order('due_date', { ascending: true })
    
    setInvoices(data || [])
    setLoading(false)
  }

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.number.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         inv.customers?.legal_name.toLowerCase().includes(searchTerm.toLowerCase())
    
    if (statusFilter === "overdue") {
      return matchesSearch && new Date(inv.due_date) < new Date()
    }
    if (statusFilter === "unpaid") {
      return matchesSearch && inv.balance_due > 0
    }
    return matchesSearch
  })

  const totalOutstanding = invoices.reduce((acc, inv) => acc + inv.balance_due, 0)
  const overdueAmount = invoices
    .filter(inv => new Date(inv.due_date) < new Date())
    .reduce((acc, inv) => acc + inv.balance_due, 0)

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Outstanding Receivables</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Aging Analysis & Collection Matrix</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            <Download className="h-3.5 w-3.5 mr-1" /> Export CSV
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            <FileText className="h-3.5 w-3.5 mr-1" /> Batch Statement
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Total Outstanding</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{totalOutstanding.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Critical Overdue</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-rose-500">₹{overdueAmount.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Active Ledger</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">{new Set(invoices.map(i => i.customer_id)).size} Accounts</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Velocity (Avg. Aging)</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">
                {invoices.length > 0 ? Math.round(invoices.reduce((acc, inv) => acc + Math.max(0, differenceInDays(new Date(), new Date(inv.date))), 0) / invoices.length) : 0}
              </h2>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Days</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Card */}
      <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
        <CardHeader className="border-b border-border py-4 px-6 bg-muted/5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Ledger Filter</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input 
                  placeholder="Search customer or invoice..." 
                  className="pl-8 h-8 text-[11px] w-[250px] bg-background border-border"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 text-[10px] font-bold uppercase w-[130px] border-border bg-background">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent className="border-border">
                  <SelectItem value="all">All Invoices</SelectItem>
                  <SelectItem value="overdue">Overdue Only</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/5">
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="w-[150px] text-[10px] font-bold uppercase text-muted-foreground h-10 pl-6">Invoice #</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Customer Account</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-center">Issue Date</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-center">Aging</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Balance Due</TableHead>
                <TableHead className="w-[80px] h-10 pr-6"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-[11px] text-muted-foreground italic">
                    No matching receivables found in current ledger.
                  </TableCell>
                </TableRow>
              ) : (
                filteredInvoices.map((inv) => {
                  const isOverdue = new Date(inv.due_date) < new Date()
                  const agingDays = Math.max(0, differenceInDays(new Date(), new Date(inv.date)))
                  
                  return (
                    <TableRow key={inv.id} className="hover:bg-muted/20 border-b border-border transition-colors group">
                      <TableCell className="font-mono text-[11px] font-bold pl-6 py-4">
                        {inv.number}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold uppercase">{inv.customers?.legal_name}</span>
                          <span className="text-[9px] text-muted-foreground font-mono">ID: {inv.customer_id.split('-')[0]}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-[10px] font-mono text-muted-foreground">{format(new Date(inv.date), 'dd MMM yyyy')}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                          agingDays > 60 ? 'bg-rose-500/10 text-rose-500' :
                          agingDays > 30 ? 'bg-amber-500/10 text-amber-500' :
                          'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {agingDays} Days
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className={`text-[11px] font-bold font-mono ${isOverdue ? 'text-rose-500' : 'text-foreground'}`}>
                            ₹{inv.balance_due.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-muted-foreground font-mono">Due: {format(new Date(inv.due_date), 'dd/MM')}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md hover:bg-muted/50 border border-transparent hover:border-border transition-all">
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 border-border">
                            <DropdownMenuItem className="text-[10px] font-bold uppercase gap-2" onClick={() => router.push(`/dashboard/invoices/${inv.id}`)}>
                              <ExternalLink className="h-3 w-3" /> View Detail
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-[10px] font-bold uppercase gap-2 text-emerald-500">
                              <DollarSign className="h-3 w-3" /> Record Payment
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-[10px] font-bold uppercase gap-2 text-rose-500">
                              <AlertCircle className="h-3 w-3" /> Send Reminder
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
        <div className="px-6 py-4 bg-muted/5 border-t border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
            <Clock className="h-3 w-3" /> Ledger State: {format(new Date(), 'dd MMM yyyy HH:mm')}
          </p>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-rose-500" />
              <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Overdue Analysis Enabled</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Automated Follow-up Active</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
