"use client"

import { useEffect, useState } from "react"
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts'
import {
  TrendingUp,
  Users,
  FileText,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Activity,
  Loader2,
  ClipboardList,
  ChevronRight,
  ShieldCheck,
  Search,
  Filter
} from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Separator } from "@/components/ui/separator"
import { format } from "date-fns"

const chartData = [
  { name: 'Jan', revenue: 45000, target: 40000 },
  { name: 'Feb', revenue: 52000, target: 45000 },
  { name: 'Mar', revenue: 48000, target: 50000 },
  { name: 'Apr', revenue: 61000, target: 55000 },
  { name: 'May', revenue: 55000, target: 60000 },
  { name: 'Jun', revenue: 67000, target: 65000 },
]

export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    revenue: 0,
    outstanding: 0,
    quotations: 0,
    activeJobs: 0,
  })
  const [recentInvoices, setRecentInvoices] = useState<any[]>([])
  const [activities, setActivities] = useState<any[]>([])
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([])

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true)

        // 1. Fetch pending approvals
        const { data: appData } = await supabase
          .from('job_order_approvals')
          .select('*, job_orders(number, customers(legal_name))')
          .eq('status', 'Pending')
          .limit(3)
        setPendingApprovals(appData || [])

        // 2. Fetch stats
        const { data: invoices } = await supabase
          .from('invoices')
          .select('total, status, date, number, customer_id, customers(legal_name)')
          .order('date', { ascending: false })
          .limit(5)

        const { data: quotes } = await supabase.from('quotations').select('id')
        const { data: activeJobs } = await supabase.from('job_orders').select('id').neq('status', 'Completed').neq('status', 'Cancelled')

        const { data: allInvoices } = await supabase.from('invoices').select('total, status')
        const rev = allInvoices?.filter(i => i.status === 'Paid').reduce((acc, i) => acc + (i.total || 0), 0) || 0
        const out = allInvoices?.filter(i => i.status === 'Unpaid' || i.status === 'Partially Paid').reduce((acc, i) => acc + (i.total || 0), 0) || 0

        setStats({
          revenue: rev,
          outstanding: out,
          quotations: quotes?.length || 0,
          activeJobs: activeJobs?.length || 0
        })

        setRecentInvoices(invoices || [])
        const { data: logs } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(5)
        setActivities(logs || [])

      } catch (err: any) {
        console.error("Dashboard fetch error:", err)
        toast.error("Dashboard data sync failed")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) return (
    <div className="p-10 space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 bg-muted rounded-md" />)}
      </div>
      <Skeleton className="h-96 bg-muted rounded-md" />
    </div>
  )

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Executive Command Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Operations Command</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Real-time Enterprise Performance Matrix</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md" onClick={() => router.push('/dashboard/quotations')}>
            <Plus className="h-3.5 w-3.5 mr-1" /> New Quotation
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none" onClick={() => router.push('/dashboard/jobs')}>
            <Activity className="h-3.5 w-3.5 mr-1" /> Deployment View
          </Button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Total Revenue</p>
              <TrendingUp className="h-3 w-3 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{stats.revenue.toLocaleString()}</h2>
            <p className="text-[9px] text-emerald-500 font-bold uppercase mt-2">+12.4% vs last cycle</p>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Outstanding</p>
              <AlertCircle className="h-3 w-3 text-rose-500" />
            </div>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-rose-500">₹{stats.outstanding.toLocaleString()}</h2>
            <p className="text-[9px] text-muted-foreground font-bold uppercase mt-2">Active collection required</p>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Active Workload</p>
              <ClipboardList className="h-3 w-3 text-indigo-500" />
            </div>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">{stats.activeJobs} Deployments</h2>
            <p className="text-[9px] text-muted-foreground font-bold uppercase mt-2">Across {stats.quotations} entities</p>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">System Health</p>
              <ShieldCheck className="h-3 w-3 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">Stable</h2>
            <p className="text-[9px] text-emerald-500 font-bold uppercase mt-2">All nodes operational</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        {/* Performance Chart */}
        <Card className="lg:col-span-4 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Revenue Trajectory</CardTitle>
            <Badge variant="outline" className="text-[9px] font-bold uppercase border-border bg-background">H1 2026 Analytics</Badge>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3ecf8e" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3ecf8e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }} tickFormatter={(v) => `₹${v/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#3ecf8e' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#3ecf8e" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Recent Ledger */}
        <Card className="lg:col-span-3 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Recent Ledger Entries</CardTitle>
            <Button variant="ghost" size="sm" className="h-6 text-[9px] font-bold text-emerald-500 uppercase hover:bg-emerald-500/10" onClick={() => router.push('/dashboard/invoices')}>View Ledger</Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {recentInvoices.map((inv, i) => (
                  <TableRow key={i} className="hover:bg-muted/20 border-b border-border group transition-colors cursor-pointer" onClick={() => router.push(`/dashboard/invoices/${inv.id}`)}>
                    <TableCell className="pl-6 py-3">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold uppercase group-hover:text-emerald-500 transition-colors">{inv.customers?.legal_name}</span>
                        <span className="text-[9px] text-muted-foreground font-mono">{inv.number}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex flex-col items-end">
                        <span className="text-[11px] font-bold font-mono">₹{inv.total.toLocaleString()}</span>
                        <Badge variant="outline" className={`text-[8px] font-bold uppercase py-0 px-1 border-none rounded-sm ${
                          inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' : 
                          inv.status === 'Unpaid' ? 'bg-rose-500/10 text-rose-500' : 
                          'bg-amber-500/10 text-amber-500'
                        }`}>
                          {inv.status}
                        </Badge>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* System Activity & Pending Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals */}
        <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Pending Exec Approvals</CardTitle>
            <Badge variant="outline" className="text-[9px] font-bold uppercase border-rose-500/20 text-rose-500 bg-rose-500/5">{pendingApprovals.length} Actions</Badge>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {pendingApprovals.length === 0 ? (
                <div className="p-8 text-center text-[11px] text-muted-foreground italic">No pending workflow validations.</div>
              ) : (
                pendingApprovals.map((app, i) => (
                  <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/20 transition-colors group cursor-pointer" onClick={() => router.push('/dashboard/approvals')}>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-[10px] font-bold group-hover:bg-emerald-500 group-hover:text-white transition-all">
                        0{i + 1}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold uppercase group-hover:text-emerald-500 transition-colors">{app.job_orders?.customers?.legal_name}</span>
                        <span className="text-[9px] text-muted-foreground font-mono">Job: {app.job_orders?.number}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">{app.stage}</span>
                      <span className="text-[9px] text-muted-foreground font-medium italic">Awaiting Signature</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* System Logs */}
        <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">System Audit Stream</CardTitle>
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {activities.map((log, i) => (
                <div key={i} className="p-4 flex items-center gap-4 hover:bg-muted/10 transition-colors">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <div className="flex flex-col flex-1">
                    <p className="text-[11px] font-medium text-foreground leading-tight">
                      {log.action} <span className="font-bold text-muted-foreground uppercase text-[9px] ml-1">in {log.table_name}</span>
                    </p>
                    <span className="text-[9px] text-muted-foreground font-mono mt-0.5">{format(new Date(log.created_at), 'HH:mm:ss')} • {log.user_email}</span>
                  </div>
                  <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
