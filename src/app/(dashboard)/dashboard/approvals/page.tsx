"use client"

import { useEffect, useState } from "react"
import { 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  MoreVertical, 
  User, 
  Calendar,
  FileText,
  Paperclip,
  Share2,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Loader2,
  Send,
  Check,
  XCircle
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { format } from "date-fns"

export default function ApprovalsPage() {
  const [loading, setLoading] = useState(true)
  const [pendingTasks, setPendingTasks] = useState<any[]>([])
  const [selectedTask, setSelectedTask] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const supabase = createClient()

  useEffect(() => {
    fetchApprovals()

    // Realtime listener for new/updated approvals
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_order_approvals' 
      }, () => fetchApprovals())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function fetchApprovals() {
    setLoading(true)
    const { data } = await supabase
      .from('job_order_approvals')
      .select('*, job_orders(*, customers(legal_name))')
      .eq('status', 'Pending')
      .order('created_at', { ascending: false })

    if (data) {
      setPendingTasks(data)
      if (data.length > 0 && !selectedTask) {
        setSelectedTask(data[0])
      }
    }
    setLoading(false)
  }

  const handleApprove = async (taskId: string) => {
    const { error } = await supabase
      .from('job_order_approvals')
      .update({ status: 'Approved', action_date: new Date().toISOString() })
      .eq('id', taskId)

    if (!error) {
      toast.success("Approval granted successfully")
      fetchApprovals()
    }
  }

  const filteredTasks = pendingTasks.filter(t => 
    t.job_orders?.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.job_orders?.customers?.legal_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden -m-8 border-t border-border bg-background">
      {/* Task List Sidebar */}
      <div className="w-[350px] border-r border-border flex flex-col bg-slate-50/30">
        <div className="p-4 border-b border-border bg-background space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-black uppercase tracking-tighter text-lg text-indigo-950">Approval Queue</h2>
            <Badge className="bg-indigo-600">{filteredTasks.length}</Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search tasks..." 
              className="pl-9 h-9 bg-muted/30 border-none text-xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-2 space-y-1">
            <div className="px-3 py-2 text-[10px] font-black uppercase text-muted-foreground tracking-widest flex items-center gap-2">
              <Clock className="h-3 w-3" /> Due Today
            </div>
            {filteredTasks.map((task) => (
              <div 
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className={`p-4 rounded-xl cursor-pointer transition-all border-l-4 ${
                  selectedTask?.id === task.id 
                  ? 'bg-slate-900 text-white border-indigo-500 shadow-lg' 
                  : 'hover:bg-muted/50 border-transparent bg-background/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-indigo-500/20 flex items-center justify-center">
                      <User className={`h-3 w-3 ${selectedTask?.id === task.id ? 'text-indigo-400' : 'text-indigo-600'}`} />
                    </div>
                    <span className="text-[10px] font-bold opacity-70 uppercase tracking-wider truncate max-w-[120px]">
                      {task.job_orders?.customers?.legal_name}
                    </span>
                  </div>
                  <span className="text-[9px] opacity-50 font-mono">
                    {format(new Date(task.created_at), 'dd MMM')}
                  </span>
                </div>
                <p className="font-black text-sm mb-1">{task.job_orders?.number} | {task.stage}</p>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className={`text-[8px] font-black px-1.5 h-4 ${
                    selectedTask?.id === task.id ? 'bg-indigo-500/20 text-indigo-400 border-none' : 'bg-emerald-500/10 text-emerald-600'
                  }`}>
                    Approval
                  </Badge>
                  {selectedTask?.id === task.id && <ChevronRight className="h-3 w-3 text-indigo-400" />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4 border-t border-border bg-background text-[10px] font-bold text-muted-foreground">
          Total tasks found: {filteredTasks.length}
        </div>
      </div>

      {/* Task Detail View */}
      <div className="flex-1 overflow-y-auto bg-slate-50/20 p-12">
        {selectedTask ? (
          <div className="max-w-4xl mx-auto space-y-10 animate-in slide-in-from-right-4 duration-500">
            {/* Header */}
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Badge className="bg-indigo-600/10 text-indigo-600 border-none text-[10px] font-black uppercase tracking-widest">New</Badge>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-xs text-muted-foreground font-medium uppercase">Job Order Workflow</span>
              </div>
              
              <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">{selectedTask.job_orders?.number} | JOB ORDER APPROVAL</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                  Customer: 
                  <span className="flex items-center gap-1.5 font-bold text-indigo-600">
                    {selectedTask.job_orders?.customers?.legal_name}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-lg border border-indigo-100 text-xs font-bold text-indigo-700">
                  <Clock className="h-3.5 w-3.5" /> Stage: {selectedTask.stage}
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-muted-foreground uppercase leading-none mb-1">Assigned By</p>
                    <p className="text-sm font-bold text-slate-800">System Administrator</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Description Section */}
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest border-b border-slate-200 pb-2">Internal Note</h3>
              <div className="p-6 bg-white/50 rounded-2xl border border-dashed border-slate-300">
                <p className="text-sm text-slate-600 font-medium leading-relaxed">
                  Please review the specifications for Job Order <span className="font-bold">#{selectedTask.job_orders?.number}</span>. 
                  Once approved, the order will transition to the <span className="text-indigo-600 font-bold">{selectedTask.stage}</span> stage and notify the relevant teams.
                </p>
              </div>
            </div>

            {/* Document Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest">Job Documentation</h3>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-indigo-600 h-6 gap-1.5 text-[10px] font-bold"
                  onClick={() => window.open(`/dashboard/jobs/${selectedTask.job_order_id}`, '_blank')}
                >
                  <ExternalLink className="h-3 w-3" /> View Detail
                </Button>
              </div>
              <div className="flex flex-col items-center justify-center py-10 bg-indigo-50/30 rounded-2xl border border-dashed border-indigo-200 group hover:border-indigo-400 transition-all cursor-pointer"
                   onClick={() => window.open(`/dashboard/jobs/${selectedTask.job_order_id}`, '_blank')}>
                <div className="h-16 w-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <FileText className="h-8 w-8 text-indigo-500" />
                </div>
                <p className="text-sm text-indigo-900 font-bold uppercase tracking-tight">Open Job Specification</p>
                <p className="text-[10px] text-indigo-400 font-medium mt-1">Review items, costs, and terms before approval.</p>
              </div>
            </div>

            {/* Action Bar Footer */}
            <div className="fixed bottom-0 right-0 left-[350px] p-6 bg-background/80 backdrop-blur-md border-t border-border flex justify-between items-center z-50">
              <div className="flex gap-2">
                <Button 
                  variant="destructive" 
                  onClick={async () => {
                    const { error } = await supabase.from('job_order_approvals').update({ status: 'Rejected', action_date: new Date().toISOString() }).eq('id', selectedTask.id)
                    if (!error) {
                      toast.error("Job Order rejected")
                      fetchApprovals()
                    }
                  }}
                  className="h-9 gap-2 text-[10px] font-black uppercase shadow-lg shadow-rose-500/10"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </Button>
                <Separator orientation="vertical" className="h-9 mx-2" />
                <Button variant="outline" className="h-9 gap-2 text-[10px] font-black uppercase border-border/50">
                  <Share2 className="h-3.5 w-3.5" /> Forward
                </Button>
              </div>
              <Button 
                onClick={() => handleApprove(selectedTask.id)}
                className="h-9 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase shadow-lg shadow-emerald-500/20 animate-pulse-slow"
              >
                <Check className="h-3.5 w-3.5" /> Approve & Proceed
              </Button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
            <CheckCircle2 className="h-20 w-20 mb-4 text-slate-400" />
            <h2 className="text-2xl font-black uppercase tracking-widest">All Caught Up</h2>
            <p className="text-sm font-medium">No pending approvals require your attention.</p>
          </div>
        )}
      </div>
    </div>
  )
}
