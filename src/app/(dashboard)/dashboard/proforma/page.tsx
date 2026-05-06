"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  FileText, 
  ArrowRightLeft, 
  Filter,
  Download,
  Calendar,
  ArrowRight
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
import { useRouter } from "next/navigation"

export default function ProformaInvoicesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchInvoices() {
      setLoading(true)
      const { data } = await supabase
        .from('invoices')
        .select('*, customers(legal_name)')
        .eq('type', 'Proforma Invoice')
        .order('date', { ascending: false })

      if (data) setInvoices(data)
      setLoading(false)
    }
    fetchInvoices()
  }, [])

  const filteredInvoices = invoices.filter(inv => 
    inv.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inv.customers?.legal_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Proforma Invoices</h1>
          <p className="text-muted-foreground">Manage advance billing and proforma documents.</p>
        </div>
        <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={() => router.push('/dashboard/invoices/create?type=proforma')}>
          <Plus className="h-4 w-4" />
          Create Proforma
        </Button>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b bg-muted/30 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search proforma #, customer..." 
                className="pl-9 bg-background focus-visible:ring-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="gap-2 border-border">
                <Calendar className="h-4 w-4" /> Date Range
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
          ) : filteredInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="h-16 w-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-emerald-500" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No Proforma Invoices</h3>
              <p className="text-muted-foreground max-w-sm mx-auto mt-1">
                You haven&apos;t created any proforma documents yet.
              </p>
              <Button className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => router.push('/dashboard/invoices/create?type=proforma')}>
                Create First Proforma
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Proforma #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="hover:bg-muted/30 border-b border-border/50">
                    <TableCell className="font-semibold text-emerald-600">{invoice.number}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(invoice.date).toLocaleDateString()}</TableCell>
                    <TableCell>{invoice.customers?.legal_name}</TableCell>
                    <TableCell className="text-right font-bold">
                      ₹{invoice.total.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 border-none">
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 border-border bg-background">
                          <DropdownMenuItem className="gap-2"><FileText className="h-4 w-4" /> View Proforma</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 font-bold text-emerald-500">
                            <ArrowRight className="h-4 w-4" /> Convert to Tax Invoice
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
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
