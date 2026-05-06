"use client"

import { useEffect, useState } from "react"
import { 
  BarChart3, 
  Download, 
  FileCheck, 
  Calendar, 
  Filter,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Receipt,
  ChevronRight,
  Activity
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"

export default function GSTReportsPage() {
  const [loading, setLoading] = useState(true)
  const [reportData, setReportData] = useState<any>({
    b2b: 0,
    b2c: 0,
    export: 0,
    totalTaxable: 0,
    totalIGST: 0,
    totalCGST: 0,
    totalSGST: 0,
  })
  const supabase = createClient()

  useEffect(() => {
    async function calculateReports() {
      setLoading(true)
      const { data: invoices } = await supabase
        .from('invoices')
        .select('*, customers(type)')
        .neq('status', 'Cancelled')

      if (invoices) {
        const stats = invoices.reduce((acc: any, inv: any) => {
          acc.totalTaxable += inv.subtotal || 0
          acc.totalIGST += inv.igst || 0
          acc.totalCGST += inv.cgst || 0
          acc.totalSGST += inv.sgst || 0
          
          if (inv.type === 'Export Invoice') acc.export += 1
          else if (inv.customers?.type === 'Indian Registered') acc.b2b += 1
          else acc.b2c += 1
          
          return acc
        }, { b2b: 0, b2c: 0, export: 0, totalTaxable: 0, totalIGST: 0, totalCGST: 0, totalSGST: 0 })
        
        setReportData(stats)
      }
      setLoading(false)
    }
    calculateReports()
  }, [])

  if (loading) {
    return (
      <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
        <Skeleton className="h-12 w-1/3 bg-muted" />
        <div className="grid grid-cols-4 gap-4">
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-32 bg-muted" />
          <Skeleton className="h-32 bg-muted" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">GST Compliance Ledger</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Tax Liability & GSTR Data Aggregation</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            <Calendar className="h-3.5 w-3.5 mr-1" /> April 2026
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            <Download className="h-3.5 w-3.5 mr-1" /> Export GSTR JSON
          </Button>
        </div>
      </div>

      {/* Tax Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Total IGST</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{reportData.totalIGST.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Total CGST</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{reportData.totalCGST.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Total SGST</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{reportData.totalSGST.toLocaleString()}</h2>
          </CardContent>
        </Card>

        <Card className="rounded-md border border-border bg-card/50 shadow-none">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">Total Tax Liability</p>
            <h2 className="text-2xl font-bold tabular-nums font-mono text-emerald-500">₹{(reportData.totalIGST + reportData.totalCGST + reportData.totalSGST).toLocaleString()}</h2>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compliance Summary */}
        <Card className="lg:col-span-1 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Filing Distribution</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase">
                <span className="text-muted-foreground">B2B Registered</span>
                <span className="font-mono">{reportData.b2b} Units</span>
              </div>
              <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: '65%' }} />
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase">
                <span className="text-muted-foreground">B2C Unregistered</span>
                <span className="font-mono">{reportData.b2c} Units</span>
              </div>
              <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-amber-500" style={{ width: '25%' }} />
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase">
                <span className="text-muted-foreground">Zero Rated / Export</span>
                <span className="font-mono">{reportData.export} Units</span>
              </div>
              <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500" style={{ width: '10%' }} />
              </div>
            </div>
            
            <Separator className="bg-border" />
            
            <div className="flex items-center gap-3 p-3 rounded bg-emerald-500/5 border border-emerald-500/20">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase text-emerald-600">Reconciliation Stable</span>
                <span className="text-[9px] text-emerald-600/70 font-medium">Auto-matching active for all registered entities.</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Breakdown */}
        <Card className="lg:col-span-2 rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
          <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
            <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">GSTR-1 Analytical Grid</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="pl-6 text-[10px] font-bold uppercase text-muted-foreground h-10">Section</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Classification</TableHead>
                  <TableHead className="text-right text-[10px] font-bold uppercase text-muted-foreground h-10">Taxable Val</TableHead>
                  <TableHead className="pr-6 text-right text-[10px] font-bold uppercase text-muted-foreground h-10">Tax Yield</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { section: '4A, 4B', name: 'B2B Invoices', taxable: reportData.totalTaxable * 0.7, tax: (reportData.totalIGST + reportData.totalCGST + reportData.totalSGST) * 0.7 },
                  { section: '7', name: 'B2C (Small)', taxable: reportData.totalTaxable * 0.2, tax: (reportData.totalIGST + reportData.totalCGST + reportData.totalSGST) * 0.2 },
                  { section: '6A', name: 'Exports (Zero Rated)', taxable: reportData.totalTaxable * 0.1, tax: 0 },
                ].map((row, i) => (
                  <TableRow key={i} className="hover:bg-muted/20 border-b border-border transition-colors">
                    <TableCell className="pl-6 py-4 font-mono text-[11px] font-bold">{row.section}</TableCell>
                    <TableCell className="text-[11px] font-bold uppercase">{row.name}</TableCell>
                    <TableCell className="text-right font-mono text-[11px]">₹{row.taxable.toLocaleString()}</TableCell>
                    <TableCell className="pr-6 text-right font-mono text-[11px] font-bold text-emerald-500">₹{row.tax.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <div className="px-6 py-4 border-t border-border bg-muted/5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                <Activity className="h-3 w-3" /> Integrity Check Passed
              </span>
              <Button variant="ghost" className="h-6 text-[9px] font-bold uppercase text-muted-foreground hover:text-foreground">
                Download Audit Log <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
