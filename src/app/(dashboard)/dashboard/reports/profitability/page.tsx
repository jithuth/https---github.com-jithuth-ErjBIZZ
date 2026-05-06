"use client"

import { useEffect, useState } from "react"
import { 
  TrendingUp, 
  DollarSign, 
  BarChart3, 
  ArrowUpRight, 
  ArrowDownRight, 
  PieChart as PieIcon,
  Activity,
  Briefcase,
  AlertTriangle,
  Download,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ChevronRight
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from "recharts"
import { createClient } from "@/lib/supabase/client"
import { format } from "date-fns"
import { useRouter } from "next/navigation"

export default function ProfitabilityReportPage() {
  const [loading, setLoading] = useState(true)
  const [jobs, setJobs] = useState<any[]>([])
  const [summary, setSummary] = useState({ revenue: 0, cost: 0, margin: 0, marginPercent: 0 })
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    fetchProfitabilityData()
  }, [])

  async function fetchProfitabilityData() {
    setLoading(true)
    
    // Fetch Jobs with their budgets and actuals
    const { data: jobData } = await supabase
      .from('job_orders')
      .select(`
        *,
        customers(legal_name),
        job_order_budgets(estimated_cost, actual_cost),
        expenses(amount),
        timesheets(hours, hourly_rate)
      `)
      .neq('status', 'Cancelled')
      .order('created_at', { ascending: false })

    if (jobData) {
      const processedJobs = jobData.map(job => {
        const estimatedBudget = job.job_order_budgets?.reduce((acc: number, b: any) => acc + (b.estimated_cost || 0), 0) || 0
        const actualExpenses = job.expenses?.reduce((acc: number, e: any) => acc + (e.amount || 0), 0) || 0
        const actualLabor = job.timesheets?.reduce((acc: number, t: any) => acc + (t.hours * t.hourly_rate || 0), 0) || 0
        const totalActualCost = actualExpenses + actualLabor
        const revenue = job.selling_price || 0
        const profit = revenue - totalActualCost
        const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0

        return {
          ...job,
          totalBudget: estimatedBudget,
          totalActualCost,
          profit,
          marginPercent
        }
      })

      setJobs(processedJobs)
      
      const totalRev = processedJobs.reduce((acc, j) => acc + j.selling_price, 0)
      const totalCost = processedJobs.reduce((acc, j) => acc + j.totalActualCost, 0)
      const totalMargin = totalRev - totalCost
      
      setSummary({
        revenue: totalRev,
        cost: totalCost,
        margin: totalMargin,
        marginPercent: totalRev > 0 ? (totalMargin / totalRev) * 100 : 0
      })
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
        <Skeleton className="h-12 w-1/3 bg-muted rounded-md" />
        <div className="grid grid-cols-4 gap-4">
          <Skeleton className="h-32 bg-muted rounded-md" />
          <Skeleton className="h-32 bg-muted rounded-md" />
          <Skeleton className="h-32 bg-muted rounded-md" />
          <Skeleton className="h-32 bg-muted rounded-md" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Profitability Analytics</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Fiscal Performance & Margin Analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            <Download className="h-3.5 w-3.5 mr-1" /> Export Data
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            <Activity className="h-3.5 w-3.5 mr-1" /> Recompute Metrics
          </Button>
        </div>
      </div>

      {/* KPI Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Gross Revenue</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{summary.revenue.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Direct Expenditure</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-rose-500">₹{summary.cost.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Net Contribution</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-emerald-500">₹{summary.margin.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Operating Margin</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">{summary.marginPercent.toFixed(1)}%</h2>
              <div className="h-1 w-20 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${summary.marginPercent}%` }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        {/* Trend Analysis */}
        <Card className="lg:col-span-4 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Profitability Trendline</CardTitle>
            <Select defaultValue="all">
              <SelectTrigger className="h-7 text-[9px] font-bold uppercase w-[120px] border-border bg-background">
                <SelectValue placeholder="Timeframe" />
              </SelectTrigger>
              <SelectContent className="border-border">
                <SelectItem value="all">Cumulative</SelectItem>
                <SelectItem value="q1">Q1 Metrics</SelectItem>
                <SelectItem value="q2">Q2 Metrics</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={jobs.slice(0, 12).reverse().map(j => ({ name: j.number, revenue: j.selling_price, profit: j.profit }))}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3ecf8e" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3ecf8e" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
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
                  <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Efficiency Leaders */}
        <Card className="lg:col-span-3 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Briefcase className="h-3 w-3" /> Peak Performance Units
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {jobs.sort((a, b) => b.marginPercent - a.marginPercent).slice(0, 5).map((job, i) => (
                <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/20 transition-colors group cursor-pointer" onClick={() => router.push(`/dashboard/jobs/${job.id}`)}>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-[10px] font-bold group-hover:bg-emerald-500 group-hover:text-white transition-all">
                      0{i + 1}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-bold uppercase group-hover:text-emerald-500 transition-colors">{job.number}</span>
                      <span className="text-[9px] text-muted-foreground font-mono">{job.customers?.legal_name}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[11px] font-bold text-emerald-500 font-mono">{job.marginPercent.toFixed(1)}%</span>
                    <span className="text-[9px] font-bold text-muted-foreground uppercase">Margin</span>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="ghost" className="w-full h-10 text-[9px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground border-t border-border rounded-none" onClick={() => router.push('/dashboard/jobs')}>
              View Detailed Portfolio <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Analytical Ledger */}
      <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
        <CardHeader className="border-b border-border py-4 px-6 bg-muted/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-bold uppercase tracking-tight">Project Profitability Matrix</CardTitle>
            <CardDescription className="text-[10px] uppercase font-bold text-muted-foreground">Direct correlation of revenue against fulfillment expenditure</CardDescription>
          </div>
          <div className="flex items-center gap-2">
             <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Filter matrix..." className="h-8 pl-8 text-[11px] w-[250px] bg-background border-border" />
             </div>
             <Button variant="outline" size="icon" className="h-8 w-8 border-border">
                <Filter className="h-3.5 w-3.5" />
             </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/5">
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="pl-6 text-[10px] font-bold uppercase text-muted-foreground h-10">Job Ref</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Customer Account</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Revenue</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Burn Rate</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Net Profit</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Margin %</TableHead>
                <TableHead className="pr-6 text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Health</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id} className="hover:bg-muted/20 border-b border-border group cursor-pointer transition-colors" onClick={() => router.push(`/dashboard/jobs/${job.id}`)}>
                  <TableCell className="pl-6 py-4">
                    <span className="text-[11px] font-bold font-mono group-hover:text-emerald-500 transition-colors">{job.number}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-[11px] font-bold uppercase">{job.customers?.legal_name}</span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-[11px]">₹{job.selling_price.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-[11px] text-rose-500">₹{job.totalActualCost.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-[11px] font-bold text-emerald-500">₹{job.profit.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-[11px] font-bold">{job.marginPercent.toFixed(1)}%</TableCell>
                  <TableCell className="pr-6 text-right">
                    <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                      job.marginPercent > 30 ? 'bg-emerald-500/10 text-emerald-500' :
                      job.marginPercent > 15 ? 'bg-amber-500/10 text-amber-500' :
                      'bg-rose-500/10 text-rose-500'
                    }`}>
                      {job.marginPercent > 30 ? 'High' : job.marginPercent > 15 ? 'Stable' : 'Low'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
