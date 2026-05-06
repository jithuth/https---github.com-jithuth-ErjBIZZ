"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  FileText, 
  Send,
  CheckCircle2,
  Clock,
  Filter,
  Download,
  Calendar,
  ChevronRight,
  ArrowRight,
  Edit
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

export default function QuotationsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [quotations, setQuotations] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchQuotations() {
      setLoading(true)
      const { data, error } = await supabase
        .from('quotations')
        .select('*, customers(legal_name)')
        .order('date', { ascending: false })

      if (data) setQuotations(data)
      setLoading(false)
    }
    fetchQuotations()
  }, [])

  const filteredQuotations = quotations.filter(q => 
    q.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.customers?.legal_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Quotations</h1>
          <p className="text-muted-foreground text-sm">Manage price quotes and professional proposals.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-9 px-4 text-xs font-bold border-border rounded-md">
            <Download className="h-3.5 w-3.5 mr-2" /> Export
          </Button>
          <Button className="h-9 px-4 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-md" onClick={() => router.push('/dashboard/quotations/create')}>
            <Plus className="h-3.5 w-3.5 mr-2" /> New Quotation
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Drafts', value: quotations.filter(q => q.status === 'Draft').length, color: 'text-muted-foreground' },
          { label: 'Sent', value: quotations.filter(q => q.status === 'Sent').length, color: 'text-foreground' },
          { label: 'Accepted', value: quotations.filter(q => q.status === 'Accepted').length, color: 'text-emerald-500' },
          { label: 'Pending Conversion', value: quotations.filter(q => q.status === 'Accepted').length, color: 'text-amber-500' },
        ].map((stat, i) => (
          <Card key={i} className="rounded-md border border-border bg-card/50 shadow-none">
            <CardContent className="p-6">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">{stat.label}</p>
              <h2 className={`text-2xl font-bold tabular-nums font-mono ${stat.color}`}>{stat.value}</h2>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
        <CardHeader className="border-b border-border py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search proposals..." 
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
          ) : filteredQuotations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <FileText className="h-10 w-10 text-muted/20 mb-3" />
              <h3 className="text-sm font-bold text-foreground uppercase">No proposal logs found</h3>
              <p className="text-xs text-muted-foreground mt-1">Generate your first professional quote to start bidding.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 pl-6">Quote Number</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Client Entity</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 text-right">Total Value</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 px-6">Status</TableHead>
                  <TableHead className="w-[80px] h-10 pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQuotations.map((quote) => (
                  <TableRow key={quote.id} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="font-mono text-[11px] font-bold text-emerald-500 pl-6 py-3">{quote.number}</TableCell>
                    <TableCell className="text-[11px] font-medium">{quote.customers?.legal_name}</TableCell>
                    <TableCell className="text-right font-mono text-[11px] font-bold">₹{quote.total.toLocaleString()}</TableCell>
                    <TableCell className="px-6">
                      <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                        quote.status === "Accepted" ? "bg-emerald-500/10 text-emerald-500" :
                        quote.status === "Sent" ? "bg-foreground/10 text-foreground" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {quote.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 p-1 border-border bg-card shadow-lg">
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium" onClick={() => router.push(`/dashboard/quotations/${quote.id}`)}>
                            <FileText className="h-3.5 w-3.5" /> View / Print
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-medium" onClick={() => router.push(`/dashboard/quotations/${quote.id}/edit`)}>
                            <Edit className="h-3.5 w-3.5" /> Edit Proposal
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-border/50" />
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-bold text-emerald-500 focus:bg-emerald-500/5 focus:text-emerald-500"
                            onClick={async () => {
                              const { convertQuotationToInvoice } = await import('@/lib/document-conversion');
                              try {
                                const inv = await convertQuotationToInvoice(quote.id, 'Tax Invoice');
                                const { toast } = await import('sonner');
                                toast.success(`Converted to Invoice ${inv.number}`);
                                router.push('/dashboard/invoices');
                              } catch (err: any) {
                                const { toast } = await import('sonner');
                                toast.error(err.message);
                              }
                            }}
                          >
                            <ArrowRight className="h-3.5 w-3.5" /> Convert to Invoice
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-border/50" />
                          <DropdownMenuItem className="gap-2 py-2 text-[11px] font-bold text-rose-500 focus:bg-rose-500/5 focus:text-rose-500">
                            Delete Proposal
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
