"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  MoreVertical, 
  ClipboardList, 
  Calendar,
  Filter,
  Download,
  Users,
  Eye,
  Clock,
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
import { useRouter, useSearchParams } from "next/navigation"

export default function JobOrdersPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const filterStatus = searchParams.get('status')
  const filterStage = searchParams.get('stage')
  
  const [loading, setLoading] = useState(true)
  const [jobs, setJobs] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    async function fetchJobs() {
      setLoading(true)
      let query = supabase
        .from('job_orders')
        .select('*, customers(legal_name), quotations(number)')
        .order('created_at', { ascending: false })

      if (filterStatus) {
        query = query.eq('status', filterStatus)
      }
      if (filterStage) {
        query = query.eq('workflow_stage', filterStage)
      }

      const { data } = await query

      if (data) setJobs(data)
      setLoading(false)
    }
    fetchJobs()
  }, [filterStatus, filterStage])

  const filteredJobs = jobs.filter(job => 
    job.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.customers?.legal_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Job Management</h1>
          <p className="text-muted-foreground text-sm">Track and manage project fulfillment lifecycle.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-9 px-4 text-xs font-bold border-border rounded-md" onClick={() => router.push('/dashboard/jobs')}>
            Clear Filters
          </Button>
          <Button className="h-9 px-4 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-md" onClick={() => router.push('/dashboard/jobs/create')}>
            <Plus className="h-3.5 w-3.5 mr-2" /> New Job Order
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Jobs', value: jobs.length, color: 'text-foreground' },
          { label: 'Pending', value: jobs.filter(j => j.status === 'Pending').length, color: 'text-amber-500' },
          { label: 'In Progress', value: jobs.filter(j => j.status === 'In Progress').length, color: 'text-emerald-500' },
          { label: 'Completed', value: jobs.filter(j => j.status === 'Completed').length, color: 'text-muted-foreground' },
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
                placeholder="Search resources..." 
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
          ) : filteredJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ClipboardList className="h-10 w-10 text-muted/20 mb-3" />
              <h3 className="text-sm font-bold text-foreground uppercase">No project logs found</h3>
              <p className="text-xs text-muted-foreground mt-1">Convert a quotation to start tracking progress.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/5">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10 pl-6">Job Number</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Customer Entity</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Origin</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Priority</TableHead>
                  <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-10">Status</TableHead>
                  <TableHead className="w-[80px] h-10 pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredJobs.map((job) => (
                  <TableRow key={job.id} className="hover:bg-muted/20 border-b border-border transition-colors group">
                    <TableCell className="font-mono text-[11px] font-bold text-emerald-500 pl-6 py-3">{job.number}</TableCell>
                    <TableCell className="text-[11px] font-medium">{job.customers?.legal_name}</TableCell>
                    <TableCell className="text-[10px] text-muted-foreground font-mono">
                      {job.quotations ? job.quotations.number : 'DIRECT'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                        job.priority === 'Urgent' ? 'bg-rose-500/10 text-rose-500' :
                        job.priority === 'High' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-emerald-500/10 text-emerald-500'
                      }`}>
                        {job.priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                        job.status === 'Completed' ? 'bg-muted text-muted-foreground' :
                        job.status === 'In Progress' ? 'bg-emerald-500/10 text-emerald-500' :
                        'bg-amber-500/10 text-amber-500'
                      }`}>
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => router.push(`/dashboard/jobs/${job.id}`)}>
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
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
