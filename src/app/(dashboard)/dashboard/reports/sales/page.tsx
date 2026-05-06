"use client"

import { useEffect, useState } from "react"
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Download,
  Filter,
  ArrowUpRight,
  PieChart as PieIcon,
  LineChart as LineIcon,
  ChevronRight,
  Activity
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  PieChart,
  Pie
} from "recharts"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"

export default function SalesReportsPage() {
  const [loading, setLoading] = useState(true)
  const [salesData, setSalesData] = useState<any[]>([])
  const [summary, setSummary] = useState({ total: 0, count: 0, average: 0 })
  const supabase = createClient()

  useEffect(() => {
    async function fetchSalesData() {
      setLoading(true)
      const { data } = await supabase
        .from('invoices')
        .select('total, date, status')
        .neq('status', 'Cancelled')
        .order('date', { ascending: true })

      if (data) {
        // Group by month
        const monthly = data.reduce((acc: any, inv: any) => {
          const month = new Date(inv.date).toLocaleString('default', { month: 'short' })
          acc[month] = (acc[month] || 0) + (inv.total || 0)
          return acc
        }, {})

        const chartData = Object.keys(monthly).map(month => ({
          name: month,
          amount: monthly[month]
        }))

        setSalesData(chartData)
        
        const total = data.reduce((acc, i) => acc + (i.total || 0), 0)
        setSummary({
          total,
          count: data.length,
          average: data.length > 0 ? total / data.length : 0
        })
      }
      setLoading(false)
    }
    fetchSalesData()
  }, [])

  if (loading) {
    return (
      <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
        <Skeleton className="h-12 w-1/3 bg-muted" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-32 bg-muted" />
        </div>
        <Skeleton className="h-[400px] bg-muted" />
      </div>
    )
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Sales Performance</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Revenue Velocity & Billing Efficiency</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            <Calendar className="h-3.5 w-3.5 mr-1" /> Custom Range
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            <Download className="h-3.5 w-3.5 mr-1" /> Export Data
          </Button>
        </div>
      </div>

      {/* KPI Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Gross Billings (YTD)</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{summary.total.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Transaction Volume</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">{summary.count} Invoices</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Average Transaction Value</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-emerald-500">₹{Math.round(summary.average).toLocaleString()}</h2>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Distribution Chart */}
        <Card className="lg:col-span-2 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5 flex flex-row items-center justify-between">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Monthly Revenue Flux</CardTitle>
            <Select defaultValue="bar">
              <SelectTrigger className="h-7 text-[9px] font-bold uppercase w-[100px] border-border bg-background">
                <SelectValue placeholder="Format" />
              </SelectTrigger>
              <SelectContent className="border-border">
                <SelectItem value="bar">Bar Matrix</SelectItem>
                <SelectItem value="line">Line Graph</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }} tickFormatter={(v) => `₹${v/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' }}
                    cursor={{ fill: 'hsl(var(--muted))', opacity: 0.2 }}
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {salesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === salesData.length - 1 ? '#3ecf8e' : '#3ecf8e20'} className="transition-all hover:fill-[#3ecf8e]" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Operational Intel */}
        <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <BarChart3 className="h-3 w-3" /> Growth Vectors
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground uppercase">Revenue Target</span>
                <span className="text-[11px] font-bold font-mono">₹50,00,000</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (summary.total / 5000000) * 100)}%` }} />
              </div>
              <p className="text-[9px] text-muted-foreground italic uppercase font-bold">
                * Current achievement: {((summary.total / 5000000) * 100).toFixed(1)}% of fiscal quota.
              </p>
            </div>

            <Separator className="bg-border" />

            <div className="space-y-4">
               <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground uppercase">Billing Efficiency</span>
                <span className="text-[11px] font-bold text-emerald-500 font-mono">94.2%</span>
              </div>
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                Automated reconciliation is currently processing 82% of commercial invoices without manual intervention.
              </p>
            </div>

            <div className="pt-4">
              <Button variant="outline" className="w-full h-8 text-[9px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
                Detailed Efficiency Audit
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Customers Section */}
        <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="bg-muted/5 border-b border-border py-3 px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">High-Yield Partners</CardTitle>
              <Button variant="ghost" size="sm" className="h-6 text-[9px] font-bold text-emerald-500 uppercase hover:bg-emerald-500/10">VIEW ALL</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase h-10 pl-6">Entity Name</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase h-10 text-right pr-6">Lifetime Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { name: "Global Tech Solutions", total: 1250000, growth: "+12.4%" },
                  { name: "ERJ Enterprise Portal", total: 850000, growth: "+8.2%" },
                  { name: "Apex Logistics Ltd", total: 620000, growth: "-2.1%" },
                  { name: "Oasis Construction", total: 450000, growth: "+15.0%" },
                  { name: "Blue Star Industries", total: 320000, growth: "+4.5%" }
                ].map((item, i) => (
                  <TableRow key={i} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="pl-6 py-3 font-bold text-[11px] uppercase">{item.name}</TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-3">
                        <span className={`text-[9px] font-bold uppercase ${item.growth.startsWith('+') ? 'text-emerald-500' : 'text-rose-500'}`}>{item.growth}</span>
                        <span className="font-mono font-bold text-[11px]">₹{item.total.toLocaleString()}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Top Products Section */}
        <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="bg-muted/5 border-b border-border py-3 px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Product Velocity</CardTitle>
              <Button variant="ghost" size="sm" className="h-6 text-[9px] font-bold text-emerald-500 uppercase hover:bg-emerald-500/10">INVENTORY</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase h-10 pl-6">Solution / SKU</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase h-10 text-right pr-6">Revenue Yield</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { name: "ERP Enterprise License", total: 2250000, status: "High Demand" },
                  { name: "Cloud Infrastructure Setup", total: 1150000, status: "Stable" },
                  { name: "Network Security Audit", total: 780000, status: "Trending" },
                  { name: "Annual Maintenance Contract", total: 640000, status: "Recurring" },
                  { name: "Data Center Optimization", total: 520000, status: "Premium" }
                ].map((item, i) => (
                  <TableRow key={i} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="pl-6 py-3 font-bold text-[11px] uppercase">{item.name}</TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-3">
                        <Badge variant="outline" className="text-[8px] font-bold uppercase py-0 px-1 border-border bg-muted/20 text-muted-foreground">{item.status}</Badge>
                        <span className="font-mono font-bold text-[11px]">₹{item.total.toLocaleString()}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
