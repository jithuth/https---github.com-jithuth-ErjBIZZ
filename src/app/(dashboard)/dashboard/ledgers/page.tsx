"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  BookOpen, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Filter,
  Download,
  Calendar,
  Building,
  User as UserIcon,
  Loader2
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"

export default function LedgersPage() {
  const [loading, setLoading] = useState(false)
  const [entities, setEntities] = useState<any[]>([])
  const [selectedEntityId, setSelectedEntityId] = useState<string>("")
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([])
  const supabase = createClient()

  useEffect(() => {
    async function fetchEntities() {
      const { data: customers } = await supabase.from('customers').select('id, legal_name').eq('is_deleted', false)
      const { data: vendors } = await supabase.from('vendors').select('id, name').eq('is_deleted', false)
      
      const combined = [
        ...(customers?.map(c => ({ id: c.id, name: c.legal_name, type: 'Customer' })) || []),
        ...(vendors?.map(v => ({ id: v.id, name: v.name, type: 'Vendor' })) || [])
      ]
      setEntities(combined)
    }
    fetchEntities()
  }, [])

  useEffect(() => {
    if (!selectedEntityId) return
    
    async function fetchLedger() {
      setLoading(true)
      // Fetch combined invoices, payments, etc for this entity
      const { data: invoices } = await supabase.from('invoices').select('*').eq('customer_id', selectedEntityId).order('date', { ascending: true })
      const { data: receipts } = await supabase.from('payments').select('*').eq('customer_id', selectedEntityId).order('date', { ascending: true })
      
      const entries = [
        ...(invoices?.map(i => ({ date: i.date, description: `Invoice #${i.number}`, debit: i.total, credit: 0, balance: 0 })) || []),
        ...(receipts?.map(r => ({ date: r.date, description: `Receipt #${r.reference_no}`, debit: 0, credit: r.amount, balance: 0 })) || [])
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

      let runningBalance = 0
      const entriesWithBalance = entries.map(e => {
        runningBalance += (e.debit - e.credit)
        return { ...e, balance: runningBalance }
      })

      setLedgerEntries(entriesWithBalance)
      setLoading(false)
    }
    fetchLedger()
  }, [selectedEntityId])

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Financial Ledgers</h1>
          <p className="text-muted-foreground">View detailed transaction history for any customer or vendor.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedEntityId} onValueChange={setSelectedEntityId}>
            <SelectTrigger className="w-[300px] bg-card border-border shadow-sm">
              <SelectValue placeholder="Select Account" />
            </SelectTrigger>
            <SelectContent>
              {entities.map(e => (
                <SelectItem key={e.id} value={e.id}>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground px-1.5 py-0.5 bg-muted rounded">{e.type}</span>
                    {e.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-2 border-border shadow-sm" disabled={!selectedEntityId}>
            <Download className="h-4 w-4" /> Export Ledger
          </Button>
        </div>
      </div>

      {!selectedEntityId ? (
        <div className="flex flex-col items-center justify-center py-40 border-2 border-dashed border-border/50 rounded-2xl bg-muted/5">
          <BookOpen className="h-16 w-16 text-muted-foreground/20 mb-4" />
          <h3 className="text-xl font-semibold text-muted-foreground">No Account Selected</h3>
          <p className="text-sm text-muted-foreground mt-1">Please select a customer or vendor to view their transaction history.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="border-none shadow-md bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Invoiced</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-foreground">
                  ₹{ledgerEntries.reduce((acc, e) => acc + e.debit, 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Received</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-emerald-500">
                  ₹{ledgerEntries.reduce((acc, e) => acc + e.credit, 0).toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-md bg-emerald-600/5 border-emerald-500/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-emerald-600">Current Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-black text-emerald-600">
                  ₹{ledgerEntries.length > 0 ? ledgerEntries[ledgerEntries.length - 1].balance.toLocaleString() : 0}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="border-none shadow-lg overflow-hidden bg-card">
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-500" /></div>
              ) : (
                <Table>
                  <TableHeader className="bg-muted/10">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[120px]">Date</TableHead>
                      <TableHead>Transaction Description</TableHead>
                      <TableHead className="text-right">Debit (+)</TableHead>
                      <TableHead className="text-right">Credit (-)</TableHead>
                      <TableHead className="text-right font-bold">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ledgerEntries.map((entry, idx) => (
                      <TableRow key={idx} className="hover:bg-muted/30 border-b border-border/50">
                        <TableCell className="text-muted-foreground text-sm font-mono">{new Date(entry.date).toLocaleDateString()}</TableCell>
                        <TableCell className="font-medium text-foreground">{entry.description}</TableCell>
                        <TableCell className="text-right font-semibold text-foreground">
                          {entry.debit > 0 ? `₹${entry.debit.toLocaleString()}` : '-'}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-emerald-500">
                          {entry.credit > 0 ? `₹${entry.credit.toLocaleString()}` : '-'}
                        </TableCell>
                        <TableCell className={`text-right font-black ${entry.balance > 0 ? 'text-foreground' : 'text-emerald-600'}`}>
                          ₹{entry.balance.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
