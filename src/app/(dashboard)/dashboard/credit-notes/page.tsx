"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  FileMinus,
  FilePlus, 
  Filter,
  Download,
  Calendar,
  Loader2,
  ChevronRight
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
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { Skeleton } from "@/components/ui/skeleton"

export default function CreditDebitNotesPage() {
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchNotes() {
      setLoading(true)
      // For now, let's assume we have a table 'adjustment_notes' or similar
      // If not, we'll just show an empty but beautiful state
      const { data } = await supabase.from('invoices').select('*, customers(legal_name)').eq('status', 'Refunded').limit(5)
      setNotes(data || [])
      setLoading(false)
    }
    fetchNotes()
  }, [])

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Credit & Debit Notes</h1>
          <p className="text-muted-foreground">Manage sales returns and billing adjustments.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2 border-border shadow-sm text-red-500 hover:bg-red-50">
            <Plus className="h-4 w-4" /> New Debit Note
          </Button>
          <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg">
            <Plus className="h-4 w-4" /> New Credit Note
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-none shadow-md bg-emerald-500/5 border-emerald-500/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-emerald-600">Total Credit Notes</CardTitle>
            <FileMinus className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-emerald-600">₹0.00</div>
            <p className="text-xs text-muted-foreground mt-1">Adjustments against sales</p>
          </CardContent>
        </Card>
        <Card className="border-none shadow-md bg-red-500/5 border-red-500/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-red-600">Total Debit Notes</CardTitle>
            <FilePlus className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">₹0.00</div>
            <p className="text-xs text-muted-foreground mt-1">Adjustments against purchases</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-xl overflow-hidden bg-card">
        <CardHeader className="bg-muted/30 border-b py-4">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search by note # or customer..." 
              className="pl-9 bg-background focus-visible:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="h-20 w-20 rounded-2xl bg-muted flex items-center justify-center mb-6">
              <FileMinus className="h-10 w-10 text-muted-foreground/30" />
            </div>
            <h3 className="text-xl font-bold text-foreground">No Adjustments Found</h3>
            <p className="text-muted-foreground max-w-xs mx-auto mt-2">
              You haven&apos;t recorded any returns or billing adjustments yet.
            </p>
            <Button variant="outline" className="mt-8 border-emerald-500/50 text-emerald-500 hover:bg-emerald-500/10">
              Create First Note
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
