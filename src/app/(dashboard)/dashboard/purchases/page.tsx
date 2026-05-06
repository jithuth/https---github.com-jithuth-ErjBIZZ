"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  ShoppingCart, 
  ArrowUpRight,
  Filter,
  Download,
  Calendar,
  FileText,
  AlertCircle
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

export default function PurchasesPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [purchases, setPurchases] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchPurchases() {
      setLoading(true)
      const { data } = await supabase
        .from('purchases')
        .select('*, vendors(name)')
        .order('date', { ascending: false })
      if (data) setPurchases(data)
      setLoading(false)
    }
    fetchPurchases()
  }, [])

  const filteredPurchases = purchases.filter(p => 
    p.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.vendors?.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalExpense = purchases.reduce((acc, p) => acc + p.total, 0)

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Purchases & Bills</h1>
          <p className="text-muted-foreground">Track your business expenses and supplier bills.</p>
        </div>
        <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg" onClick={() => router.push('/dashboard/purchases/create')}>
          <Plus className="h-4 w-4" />
          Record Purchase
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Outflow</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-500">₹{totalExpense.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Pending Bills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-amber-500">{purchases.filter(p => p.status === 'Pending').length}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Vendors Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-emerald-500">{new Set(purchases.map(p => p.vendor_id)).size}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b bg-muted/30 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search bill #, vendor..." 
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
          ) : filteredPurchases.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ShoppingCart className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">No Purchase Records</h3>
              <p className="text-muted-foreground max-w-sm mx-auto mt-1">
                Record your first supplier bill to start tracking expenses.
              </p>
              <Button variant="outline" className="mt-6 border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10" onClick={() => router.push('/dashboard/purchases/create')}>
                Add Purchase Bill
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Bill #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Total Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPurchases.map((purchase) => (
                  <TableRow key={purchase.id} className="hover:bg-muted/30 border-b border-border/50">
                    <TableCell className="font-bold text-red-500">{purchase.number}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(purchase.date).toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium">{purchase.vendors?.name}</TableCell>
                    <TableCell className="text-right font-black text-foreground">₹{purchase.total.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge 
                        variant="secondary" 
                        className={
                          purchase.status === "Paid" 
                          ? "bg-emerald-500/10 text-emerald-500 border-none" 
                          : "bg-amber-500/10 text-amber-500 border-none"
                        }
                      >
                        {purchase.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 border-border bg-background">
                          <DropdownMenuItem className="gap-2"><FileText className="h-4 w-4" /> View Bill</DropdownMenuItem>
                          <DropdownMenuItem className="gap-2"><Plus className="h-4 w-4" /> Record Payment</DropdownMenuItem>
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
