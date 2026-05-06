"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  FileText, 
  ArrowRightLeft, 
  Clock,
  Filter,
  Download,
  Calendar,
  Edit,
  Send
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

export default function InvoicesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchInvoices() {
      setLoading(true)
      const { data, error } = await supabase
        .from('invoices')
        .select('*, customers(legal_name)')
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
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Tax Invoices</h1>
          <p className="text-muted-foreground text-sm">GST-compliant financial records and billing history.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-9 px-4 text-xs font-bold border-border rounded-md">
            <Download className="h-3.5 w-3.5 mr-2" /> Export
          </Button>
          <Button className="h-9 px-4 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-md" onClick={() => router.push('/dashboard/invoices/create')}>
            <Plus className="h-3.5 w-3.5 mr-2" /> New Invoice
          </Button>
        </div>
      </div>

      <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
        <CardHeader className="border-b border-border py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search financials..." 
                className="pl-9 h-9 text-xs bg-transparent border-border focus-visible:ring-emerald-500/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full rounded-sm" />)}
            </div>
          ) : filteredInvoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <FileText className="h-10 w-10 text-muted/20 mb-3" />
              <h3 className="text-sm font-bold text-foreground uppercase">No invoice logs found</h3>
              <p className="text-xs text-muted-foreground mt-1">Generate your first tax invoice to start billing.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 pl-6">Invoice Number</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Client Entity</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Grand Total</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 px-6">Status</TableHead>
                  <TableHead className="w-[80px] h-10 pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvoices.map((invoice) => (
                  <TableRow key={invoice.id} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="font-mono text-[11px] font-bold text-emerald-500 pl-6 py-3">{invoice.number}</TableCell>
                    <TableCell className="text-[11px] font-medium">{invoice.customers?.legal_name}</TableCell>
                    <TableCell className="text-right font-mono text-[11px] font-bold">₹{invoice.total.toLocaleString()}</TableCell>
                    <TableCell className="px-6">
                      <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                        invoice.status === "Paid" ? "bg-emerald-500/10 text-emerald-500" :
                        invoice.status === "Unpaid" ? "bg-amber-500/10 text-amber-500" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {invoice.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 p-1 border-border bg-card shadow-lg">
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium" onClick={() => router.push(`/dashboard/invoices/${invoice.id}/edit`)}>
                            <Edit className="h-3.5 w-3.5" /> Edit Invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium" onClick={() => {
                            const { generateInvoicePDF } = require('@/lib/pdf-generator');
                            generateInvoicePDF({
                              number: invoice.number,
                              date: new Date(invoice.date).toLocaleDateString(),
                              customer: {
                                legal_name: invoice.customers?.legal_name,
                                address: invoice.customers?.address || 'N/A',
                                gstin: invoice.customers?.gstin || 'N/A'
                              },
                              company: {
                                legal_name: 'ERJ Softwares',
                                address: 'Software Technology Park, Bangalore',
                                gstin: '29ABCDE1234F1Z1'
                              },
                              items: [],
                              totals: {
                                taxable: invoice.subtotal,
                                cgst: invoice.cgst || 0,
                                sgst: invoice.sgst || 0,
                                igst: invoice.igst || 0,
                                grandTotal: invoice.total
                              }
                            });
                          }}>
                            <FileText className="h-3.5 w-3.5" /> Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-border/50" />
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-bold text-rose-500 focus:bg-rose-500/5 focus:text-rose-500">
                            Delete Invoice
                          </DropdownMenuItem>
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
