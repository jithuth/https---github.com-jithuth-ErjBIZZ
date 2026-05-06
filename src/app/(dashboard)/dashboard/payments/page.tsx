"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Filter,
  Download,
  Calendar,
  CreditCard,
  Banknote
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"

export default function PaymentsPage() {
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchPayments() {
      setLoading(true)
      const { data } = await supabase
        .from('payments')
        .select('*, customers(legal_name), vendors(name)')
        .order('date', { ascending: false })
      if (data) setPayments(data)
      setLoading(false)
    }
    fetchPayments()
  }, [])

  const filteredPayments = payments.filter(p => 
    p.reference_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.customers?.legal_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.vendors?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Payments & Finance</h1>
          <p className="text-muted-foreground">Track receipts from customers and payments to vendors.</p>
        </div>
        <div className="flex gap-2">
          <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg">
            <ArrowDownLeft className="h-4 w-4" /> Record Receipt
          </Button>
          <Button variant="outline" className="gap-2 border-border shadow-sm">
            <ArrowUpRight className="h-4 w-4" /> Record Payment
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-emerald-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Total Receipts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              ₹{payments.filter(p => p.type === 'Receipt').reduce((acc, p) => acc + p.amount, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-red-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-red-600 uppercase tracking-wider">Total Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              ₹{payments.filter(p => p.type === 'Payment').reduce((acc, p) => acc + p.amount, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Net Cash Flow</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ₹{(
                payments.filter(p => p.type === 'Receipt').reduce((acc, p) => acc + p.amount, 0) - 
                payments.filter(p => p.type === 'Payment').reduce((acc, p) => acc + p.amount, 0)
              ).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b bg-muted/30 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search by reference or name..." 
                className="pl-9 bg-background focus-visible:ring-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 border-border">
                <Filter className="h-4 w-4" /> Filter
              </Button>
              <Button variant="outline" size="sm" className="gap-2 border-border">
                <Download className="h-4 w-4" /> Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Wallet className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No Transactions</h3>
              <p className="text-muted-foreground max-w-sm mx-auto mt-1">
                You haven&apos;t recorded any receipts or payments yet.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Date</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((payment) => (
                  <TableRow key={payment.id} className="hover:bg-muted/30 border-b border-border/50">
                    <TableCell className="text-muted-foreground">{new Date(payment.date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {payment.type === 'Receipt' ? payment.customers?.legal_name : payment.vendors?.name}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground">
                          {payment.type}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-mono">{payment.reference_no || 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {payment.mode === 'Bank Transfer' ? <CreditCard className="h-3 w-3" /> : <Banknote className="h-3 w-3" />}
                        {payment.mode}
                      </div>
                    </TableCell>
                    <TableCell className={`text-right font-bold ${payment.type === 'Receipt' ? 'text-emerald-500' : 'text-red-500'}`}>
                      {payment.type === 'Receipt' ? '+' : '-'} ₹{payment.amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 border-border bg-background">
                          <DropdownMenuItem>View Voucher</DropdownMenuItem>
                          <DropdownMenuItem>Print Receipt</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive">Void Transaction</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
