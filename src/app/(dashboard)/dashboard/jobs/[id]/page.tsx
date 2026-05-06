"use client"

import { useEffect, useState, use } from "react"
import { 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  ChevronLeft, 
  Plus,
  FileText,
  CreditCard,
  History,
  MoreVertical,
  Loader2,
  Trash2,
  Edit,
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  MessageSquare,
  Paperclip,
  DollarSign,
  ShieldCheck,
  User,
  Send,
  Edit2,
  BarChart3
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { format } from "date-fns"

export default function JobOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [job, setJob] = useState<any>(null)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [items, setItems] = useState<any[]>([])
  const [approvals, setApprovals] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [budgets, setBudgets] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [timesheets, setTimesheets] = useState<any[]>([])
  const [costCodes, setCostCodes] = useState<any[]>([])
  const [newComment, setNewComment] = useState("")
  
  // Dialog States
  const [isEditJobOpen, setIsEditJobOpen] = useState(false)
  const [isAddBudgetOpen, setIsAddBudgetOpen] = useState(false)
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false)
  const [isAddTimesheetOpen, setIsAddTimesheetOpen] = useState(false)
  
  const [budgetForm, setBudgetForm] = useState({ description: "", estimated_cost: "", cost_code_id: "" })
  const [editingBudget, setEditingBudget] = useState<any>(null)
  const [expenseForm, setExpenseForm] = useState({ description: "", amount: "", cost_code_id: "" })
  const [timesheetForm, setTimesheetForm] = useState({ description: "", hours: "", cost_code_id: "" })
  
  const [editJobForm, setEditJobForm] = useState({ description: "", priority: "Medium", expected_completion: "" })

  const supabase = createClient()

  useEffect(() => {
    fetchJobDetails()
    fetchCostCodes()
    fetchUserRole()

    // Enable Realtime for this job
    const channel = supabase
      .channel(`job-${id}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_orders', 
        filter: `id=eq.${id}` 
      }, () => fetchJobDetails())
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_order_approvals', 
        filter: `job_order_id=eq.${id}` 
      }, () => fetchJobDetails())
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_order_budgets', 
        filter: `job_order_id=eq.${id}` 
      }, () => fetchJobDetails())
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_order_comments', 
        filter: `job_order_id=eq.${id}` 
      }, () => fetchJobDetails())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id])

  async function fetchJobDetails() {
    setLoading(true)
    const { data: jobData } = await supabase
      .from('job_orders')
      .select('*, customers(*), quotations(*)')
      .eq('id', id)
      .single()
    
    if (jobData) {
      // Fallback for selling_price if missing
      const finalSellingPrice = jobData.selling_price || jobData.quotations?.total || 0
      const enrichedJob = { ...jobData, selling_price: finalSellingPrice }
      
      setJob(enrichedJob)
      setEditJobForm({
        description: enrichedJob.description || "",
        priority: enrichedJob.priority || "Medium",
        expected_completion: enrichedJob.expected_completion || ""
      })
      const { data: itemData } = await supabase.from('job_order_items').select('*').eq('job_order_id', id)
      const { data: appData } = await supabase.from('job_order_approvals').select('*, approver:profiles(full_name)').eq('job_order_id', id).order('created_at')
      const { data: commData } = await supabase.from('job_order_comments').select('*, user:profiles(full_name)').eq('job_order_id', id).order('created_at', { ascending: false })
      const { data: budData } = await supabase.from('job_order_budgets').select('*, cost_codes(code, category)').eq('job_order_id', id)
      const { data: expData } = await supabase.from('job_order_expenses').select('*, cost_codes(code)').eq('job_order_id', id).order('expense_date', { ascending: false })
      const { data: timeData } = await supabase.from('job_order_timesheets').select('*, cost_codes(code), user:profiles(full_name)').eq('job_order_id', id).order('work_date', { ascending: false })

      setItems(itemData || [])
      setApprovals(appData || [])
      setComments(commData || [])
      setBudgets(budData || [])
      setExpenses(expData || [])
      setTimesheets(timeData || [])
    }
    setLoading(false)
  }

  async function fetchUserRole() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase.from('profiles').select('role:roles(name)').eq('id', user.id).single()
      setUserRole((data?.role as any)?.name || null)
    }
  }

  async function fetchCostCodes() {
    const { data } = await supabase.from('cost_codes').select('*').eq('is_active', true).order('code')
    setCostCodes(data || [])
  }

  const handleAddComment = async () => {
    if (!newComment.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('job_order_comments').insert({
      job_order_id: id,
      user_id: user?.id,
      content: newComment
    })
    if (!error) {
      setNewComment("")
      fetchJobDetails()
      toast.success("Comment added")
    }
  }

  const handleUpdateJob = async () => {
    setSaving(true)
    const { error } = await supabase
      .from('job_orders')
      .update(editJobForm)
      .eq('id', id)
    
    if (!error) {
      toast.success("Job updated")
      setIsEditJobOpen(false)
      fetchJobDetails()
    }
    setSaving(false)
  }

  const handleAddBudget = async () => {
    if (!budgetForm.description || !budgetForm.estimated_cost || !budgetForm.cost_code_id) {
      toast.error("Please fill in all fields including Cost Code")
      return
    }
    setSaving(true)
    const { error } = await supabase
      .from('job_order_budgets')
      .insert({
        job_order_id: id,
        description: budgetForm.description,
        estimated_cost: parseFloat(budgetForm.estimated_cost),
        cost_code_id: budgetForm.cost_code_id
      })
    
    if (!error) {
      toast.success("Budget line added")
      setIsAddBudgetOpen(false)
      setBudgetForm({ description: "", estimated_cost: "", cost_code_id: "" })
      fetchJobDetails()
    }
    setSaving(false)
  }

  const handleUpdateBudget = async () => {
    if (!editingBudget) return
    setSaving(true)
    const { error } = await supabase
      .from('job_order_budgets')
      .update({
        description: budgetForm.description,
        estimated_cost: parseFloat(budgetForm.estimated_cost),
        cost_code_id: budgetForm.cost_code_id
      })
      .eq('id', editingBudget.id)
    
    if (!error) {
      toast.success("Budget updated")
      setEditingBudget(null)
      setIsAddBudgetOpen(false)
      setBudgetForm({ description: "", estimated_cost: "", cost_code_id: "" })
      fetchJobDetails()
    }
    setSaving(false)
  }

  const handleAddExpense = async () => {
    if (!expenseForm.description || !expenseForm.amount || !expenseForm.cost_code_id) {
      toast.error("Please fill in all expense fields")
      return
    }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('job_order_expenses').insert({
      job_order_id: id,
      description: expenseForm.description,
      amount: parseFloat(expenseForm.amount),
      cost_code_id: expenseForm.cost_code_id,
      user_id: user?.id
    })
    
    if (!error) {
      toast.success("Expense recorded")
      setIsAddExpenseOpen(false)
      setExpenseForm({ description: "", amount: "", cost_code_id: "" })
      fetchJobDetails()
    }
    setSaving(false)
  }

  const handleLogTime = async () => {
    if (!timesheetForm.description || !timesheetForm.hours || !timesheetForm.cost_code_id) {
      toast.error("Please fill in all time log fields")
      return
    }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('job_order_timesheets').insert({
      job_order_id: id,
      description: timesheetForm.description,
      hours: parseFloat(timesheetForm.hours),
      hourly_rate: 500, // Default rate or fetch from profile
      cost_code_id: timesheetForm.cost_code_id,
      user_id: user?.id
    })
    
    if (!error) {
      toast.success("Time log added")
      setIsAddTimesheetOpen(false)
      setTimesheetForm({ description: "", hours: "", cost_code_id: "" })
      fetchJobDetails()
    }
    setSaving(false)
  }

  const handleApproval = async (approvalId: string, status: 'Approved' | 'Rejected') => {
    const approval = approvals.find(a => a.id === approvalId)
    if (!approval) return

    // Role-based security check
    const allowed = userRole === 'Admin' || 
                   userRole === 'Super Admin' ||
                   (approval.stage === 'Director' && userRole === 'Director') ||
                   (approval.stage === 'Finance' && userRole === 'Finance') ||
                   (approval.stage === 'R&D' && (userRole === 'R&D' || userRole === 'Engineering'))

    if (!allowed) {
      toast.error(`Unauthorized: Only ${approval.stage} can process this request.`)
      return
    }

    setSaving(true)
    const { error } = await supabase
      .from('job_order_approvals')
      .update({ 
        status, 
        action_date: new Date().toISOString() 
      })
      .eq('id', approvalId)

    if (!error) {
      // FINANCE SPECIFIC VALIDATIONS
      if (status === 'Approved' && approval.stage === 'Finance') {
        if (budgets.length === 0) {
          toast.error("Finance Verification Failed: No budget lines have been defined.")
          setSaving(false)
          return
        }
      }

      // Logic to move to next stage
      let nextStage = job.workflow_stage
      let createNextApproval = false
      let targetStage = ""

      if (status === 'Approved') {
        if (approval.stage === 'Director') {
          nextStage = 'Finance'
          createNextApproval = true
          targetStage = 'Finance'
        } else if (approval.stage === 'Finance') {
          nextStage = 'R&D'
          createNextApproval = true
          targetStage = 'R&D'
        } else if (approval.stage === 'R&D') {
          nextStage = 'Completed'
          createNextApproval = false
          
          // INVENTORY SYNC: Auto-decrement stock when R&D approves completion
          for (const item of items) {
            if (item.product_id) {
              await supabase.rpc('decrement_stock', { 
                prod_id: item.product_id, 
                qty: item.quantity 
              })
            }
          }
        }
      } else {
        nextStage = 'Draft'
        createNextApproval = false
      }

      // Update the main Job record
      await supabase.from('job_orders').update({ 
        workflow_stage: nextStage,
        status: status === 'Rejected' ? 'Cancelled' : (nextStage === 'Completed' ? 'Completed' : 'In Progress')
      }).eq('id', id)

      // Seed the NEXT approval record if necessary
      if (createNextApproval) {
        await supabase.from('job_order_approvals').insert({
          job_order_id: id,
          stage: targetStage,
          status: 'Pending',
          due_date: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split('T')[0] // 2 days for next stage
        })
      }

      toast.success(`Job stage updated to ${nextStage}`)
      fetchJobDetails()
    }
  }

  const handleSendToDirector = async () => {
    setSaving(true)
    try {
      // 1. Update status to 'In Progress' and ensure stage is 'Director'
      const { error: jobErr } = await supabase
        .from('job_orders')
        .update({ 
          status: 'In Progress', 
          workflow_stage: 'Director' 
        })
        .eq('id', id)
      
      if (jobErr) throw jobErr

      // 2. Ensure an approval record exists for Director
      const { data: existingApp } = await supabase
        .from('job_order_approvals')
        .select('*')
        .eq('job_order_id', id)
        .eq('stage', 'Director')
        .maybeSingle()

      if (!existingApp) {
        await supabase.from('job_order_approvals').insert({
          job_order_id: id,
          stage: 'Director',
          status: 'Pending',
          due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        })
      }

      // 3. Add system comment for visibility
      await supabase.from('job_order_comments').insert({
        job_order_id: id,
        user_id: (await supabase.auth.getUser()).data.user?.id,
        content: `🚨 WORKFLOW ALERT: Job Order submitted for DIRECTOR APPROVAL.`
      })

      toast.success("Job submitted to Director for approval")
      fetchJobDetails()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadPDF = async () => {
    const doc = new jsPDF()
    const { data: company } = await supabase.from('company_settings').select('*').single()
    const margin = 15
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    let currentY = 15

    // helper to load image
    const loadImage = (url: string): Promise<HTMLImageElement | null> => {
      return new Promise((resolve) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.src = url
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
      })
    }

    // 0. Elegant Outer Border
    doc.setDrawColor(30, 58, 138)
    doc.setLineWidth(0.5)
    doc.rect(margin - 5, margin - 5, pageWidth - (margin * 2) + 10, pageHeight - (margin * 2) + 10)
    doc.setLineWidth(0.1)
    doc.rect(margin - 3, margin - 3, pageWidth - (margin * 2) + 6, pageHeight - (margin * 2) + 6)

    // 1. Header Section
    if (company?.logo_url) {
      const logoImg = await loadImage(company.logo_url)
      if (logoImg) {
        doc.addImage(logoImg, 'PNG', margin, currentY, 30, 15)
        currentY += 10
      }
    }

    doc.setFontSize(24)
    doc.setTextColor(30, 58, 138)
    doc.setFont("helvetica", "bold")
    doc.text(company?.company_name || "ENTERPRISE", margin, currentY + 10)
    
    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.setFont("helvetica", "normal")
    doc.text("JOB ORDER DOCUMENT", pageWidth - margin, currentY + 10, { align: 'right' })
    
    currentY += 18
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    const companyAddress = company?.address || "Registered Company Address"
    const splitAddress = doc.splitTextToSize(companyAddress, 100)
    doc.text(splitAddress, margin, currentY)
    doc.text(`T: ${company?.phone || ""} | E: ${company?.email || ""}`, margin, currentY + (splitAddress.length * 4))

    doc.setDrawColor(226, 232, 240)
    doc.line(margin, currentY + 15, pageWidth - margin, currentY + 15)
    currentY += 25

    // 2. Primary Job Details Table
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      body: [
        ["JOB ORDER NUMBER", job.number, "DATE ISSUED", format(new Date(job.date), 'dd-MMM-yyyy')],
        ["PRIORITY LEVEL", job.priority.toUpperCase(), "DUE DATE", job.expected_completion ? format(new Date(job.expected_completion), 'dd-MMM-yyyy') : "NOT SET"],
        ["WORKFLOW STAGE", job.workflow_stage.toUpperCase(), "STATUS", job.status.toUpperCase()]
      ],
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 3, lineColor: [226, 232, 240], textColor: [71, 85, 105] },
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 35 },
        1: { textColor: [30, 58, 138], fontStyle: 'bold', cellWidth: 55 },
        2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 35 },
        3: { textColor: [0, 0, 0], cellWidth: 55 }
      }
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 3. Customer & Assignment Section
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['CUSTOMER INFORMATION', 'INTERNAL ASSIGNMENT']],
      body: [[
        `${job.customers?.legal_name}\n${job.customers?.email}\n${job.customers?.phone}\n${job.customers?.address || ""}`,
        `SALESMAN: ${job.assigned_to_profile?.full_name || "UNASSIGNED"}\nDEPARTMENT: TECHNICAL SERVICES\nCURRENCY: KWD`
      ]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 5, minCellHeight: 25 },
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 4. Job Description
    doc.setFontSize(9)
    doc.setTextColor(30, 58, 138)
    doc.setFont("helvetica", "bold")
    doc.text("PROJECT DESCRIPTION & SCOPE:", margin, currentY)
    currentY += 5
    doc.setFont("helvetica", "normal")
    doc.setTextColor(0)
    const descText = job.description || "No detailed description provided."
    const splitDesc = doc.splitTextToSize(descText, pageWidth - margin * 2)
    doc.text(splitDesc, margin, currentY)
    currentY += (splitDesc.length * 5) + 10

    // 5. Fulfillment Items Table
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['#', 'SERVICE / PRODUCT DESCRIPTION', 'QTY', 'UNIT']],
      body: items.map((item, idx) => [idx + 1, item.description, item.quantity, item.unit || "NOS"]),
      theme: 'striped',
      headStyles: { fillColor: [30, 58, 138], fontSize: 9, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 2: { cellWidth: 20, halign: 'center' }, 3: { cellWidth: 20, halign: 'center' } },
      styles: { fontSize: 9, cellPadding: 4 }
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 6. Financial Performance & Cost Control (Executive Only)
    doc.addPage()
    currentY = margin + 10
    doc.setFontSize(11)
    doc.setTextColor(30, 58, 138)
    doc.setFont("helvetica", "bold")
    doc.text("EXECUTIVE FINANCIAL VARIANCE REPORT", margin, currentY)
    currentY += 8
    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.setFont("helvetica", "normal")
    doc.text("CONFIDENTIAL: For Internal Accounting and Director Review Only", margin, currentY)
    currentY += 10

    const totalBudget = budgets.reduce((acc, b) => acc + (b.estimated_cost || 0), 0)
    const totalActual = expenses.reduce((acc, e) => acc + (e.amount || 0), 0) + 
                        timesheets.reduce((acc, t) => acc + (t.hours * t.hourly_rate || 0), 0)
    const variance = totalBudget - totalActual
    const marginAmount = (job.selling_price || 0) - totalActual

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['COST HEAD', 'CATEGORY', 'EST. BUDGET', 'ACTUAL EXP.', 'LABOR COST', 'VARIANCE']],
      body: costCodes.filter(cc => budgets.some(b => b.cost_code_id === cc.id)).map(cc => {
        const budgetLine = budgets.find(b => b.cost_code_id === cc.id)
        const ccExp = expenses.filter(e => e.cost_code_id === cc.id).reduce((acc, e) => acc + (e.amount || 0), 0)
        const ccLabor = timesheets.filter(t => t.cost_code_id === cc.id).reduce((acc, t) => acc + (t.hours * t.hourly_rate || 0), 0)
        const v = (budgetLine?.estimated_cost || 0) - (ccExp + ccLabor)
        return [
          cc.code,
          cc.category.toUpperCase(),
          `KWD ${ (budgetLine?.estimated_cost || 0).toLocaleString() }`,
          `KWD ${ ccExp.toLocaleString() }`,
          `KWD ${ ccLabor.toLocaleString() }`,
          { content: `KWD ${ v.toLocaleString() }`, styles: { textColor: v < 0 ? [220, 38, 38] : [22, 163, 74], fontStyle: 'bold' } }
        ]
      }),
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 3 }
    })

    currentY = (doc as any).lastAutoTable.finalY + 10
    
    // Profitability Summary
    autoTable(doc, {
      startY: currentY,
      margin: { left: pageWidth - 100, right: margin },
      body: [
        ['TOTAL PROJECT REVENUE', `KWD ${ (job.selling_price || 0).toLocaleString() }`],
        ['TOTAL ESTIMATED BUDGET', `KWD ${ totalBudget.toLocaleString() }`],
        ['TOTAL ACTUAL COST', `KWD ${ totalActual.toLocaleString() }`],
        [{ content: 'PROJECTED NET MARGIN', styles: { fontStyle: 'bold', fillColor: [248, 250, 252] } }, 
         { content: `KWD ${ marginAmount.toLocaleString() }`, styles: { fontStyle: 'bold', textColor: [22, 163, 74] } }]
      ],
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 4 }
    })

    currentY = (doc as any).lastAutoTable.finalY + 15

    // 7. Workflow Timeline
    doc.setFontSize(9)
    doc.setTextColor(30, 58, 138)
    doc.setFont("helvetica", "bold")
    doc.text("WORKFLOW AUDIT TRAIL:", margin, currentY)
    currentY += 5
    
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['APPROVER', 'STAGE', 'STATUS', 'ACTION DATE']],
      body: approvals.map(app => [
        app.approver?.full_name || "SYSTEM",
        app.stage.toUpperCase(),
        app.status.toUpperCase(),
        app.action_date ? format(new Date(app.action_date), 'dd/MM/yy HH:mm') : "PENDING"
      ]),
      theme: 'grid',
      headStyles: { fillColor: [100, 116, 139], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2 }
    })

    // 7. Footer & Signatures
    const finalY = pageHeight - 45
    
    if (company?.signature_url) {
      const sigImg = await loadImage(company.signature_url)
      if (sigImg) {
        doc.addImage(sigImg, 'PNG', margin + 10, finalY - 15, 50, 15)
      }
    }

    doc.setDrawColor(200)
    doc.line(margin + 10, finalY, margin + 70, finalY)
    doc.line(pageWidth - margin - 70, finalY, pageWidth - margin - 10, finalY)
    
    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text("AUTHORIZED SIGNATORY", margin + 22, finalY + 5)
    doc.text("CUSTOMER ACKNOWLEDGMENT", pageWidth - margin - 65, finalY + 5)

    doc.setFontSize(7)
    doc.text(`Page 1 of 1 | JOB ID: ${job.id} | Generated: ${new Date().toLocaleString()}`, pageWidth / 2, pageHeight - 10, { align: 'center' })

    doc.save(`${job.number}_JobOrder.pdf`)
    toast.success("Detailed Job Order Exported")
  }


  if (loading) return <div className="p-20 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-indigo-500" /></div>
  if (!job) return (
    <div className="p-20 text-center space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">Job Order Not Found</h2>
      <p className="text-muted-foreground">The job order with ID <code className="bg-muted px-2 py-1 rounded">{id}</code> could not be retrieved.</p>
      <Button onClick={() => router.push('/dashboard/jobs')}>Back to List</Button>
    </div>
  )

  const workflowStages = [
    { label: "New Request", stage: "Draft", icon: User },
    { label: "Director Approval", stage: "Director", icon: ShieldCheck },
    { label: "Finance Approval", stage: "Finance", icon: DollarSign },
    { label: "R&D Development", stage: "R&D", icon: ClipboardList },
    { label: "Ready for Billing", stage: "Completed", icon: FileText }
  ]

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8 rounded-md hover:bg-muted/50">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold tracking-tight text-foreground uppercase tabular-nums font-mono">JOB ORDER {job.number}</h1>
              <Badge variant="outline" className="text-[9px] font-bold uppercase py-0 px-1.5 border-emerald-500/20 bg-emerald-500/5 text-emerald-500 rounded-sm">
                {job.status}
              </Badge>
            </div>
            <p className="text-muted-foreground text-[10px] mt-1 flex items-center gap-2">
              <Building2 className="h-3 w-3" /> <span className="font-bold uppercase">{job.customers?.legal_name}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Action Buttons */}
          <Button 
            variant="outline" 
            className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md"
            onClick={() => setIsAddBudgetOpen(true)}
          >
            <DollarSign className="h-3.5 w-3.5 mr-1" /> Budget
          </Button>

          <Button 
            variant="outline" 
            className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md"
            onClick={() => setIsAddTimesheetOpen(true)}
          >
            <Clock className="h-3.5 w-3.5 mr-1" /> Time Log
          </Button>

          <Button 
            variant="outline" 
            className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md"
            onClick={handleDownloadPDF}
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> PDF Export
          </Button>
        </div>
      </div>

      {/* Workflow Stepper */}
      <div className="grid grid-cols-5 gap-2 pt-2">
        {workflowStages.map((s, i) => {
          const isActive = job.workflow_stage === s.stage || (job.status === 'Completed' && s.stage === 'Completed')
          const isPast = workflowStages.findIndex(ws => ws.stage === job.workflow_stage) > i || (job.status === 'Completed')
          return (
            <div key={i} className="flex flex-col gap-2">
              <div className={`h-1 rounded-full transition-colors ${isActive ? 'bg-emerald-500' : isPast ? 'bg-emerald-500/40' : 'bg-muted'}`} />
              <div className="flex items-center gap-2 px-1">
                <div className={`h-4 w-4 rounded bg-muted flex items-center justify-center ${isActive ? 'bg-emerald-500/10' : ''}`}>
                  <s.icon className={`h-2.5 w-2.5 ${isActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                </div>
                <span className={`text-[9px] font-bold uppercase tracking-tight ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {s.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="rounded-md border border-border bg-card/50 shadow-none">
              <CardContent className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Total Selling Price</p>
                <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{job.selling_price?.toLocaleString()}</h2>
              </CardContent>
            </Card>
            <Card className="rounded-md border border-border bg-card/50 shadow-none">
              <CardContent className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Estimated Budget</p>
                <h2 className="text-2xl font-bold tabular-nums font-mono text-foreground">₹{budgets.reduce((acc, b) => acc + (b.estimated_cost || 0), 0).toLocaleString()}</h2>
              </CardContent>
            </Card>
            <Card className="rounded-md border border-border bg-card/50 shadow-none">
              <CardContent className="p-6">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Actual Utilization</p>
                <h2 className={`text-2xl font-bold tabular-nums font-mono ${
                  expenses.reduce((acc, e) => acc + (e.amount || 0), 0) > budgets.reduce((acc, b) => acc + (b.estimated_cost || 0), 0) 
                  ? 'text-rose-500' 
                  : 'text-emerald-500'
                }`}>
                  ₹{expenses.reduce((acc, e) => acc + (e.amount || 0), 0).toLocaleString()}
                </h2>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="bg-transparent border-b border-border rounded-none h-auto p-0 flex gap-4 w-full justify-start overflow-x-auto scrollbar-none">
              {[
                { id: 'overview', label: 'Overview', icon: ClipboardList },
                { id: 'budget', label: 'Budgeting', icon: DollarSign },
                { id: 'expenses', label: 'Expenses', icon: CreditCard },
                { id: 'timesheets', label: 'Labor Logs', icon: Clock },
                { id: 'approvals', label: 'Workflow', icon: ShieldCheck }
              ].map(t => (
                <TabsTrigger 
                  key={t.id}
                  value={t.id} 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-1 pb-3 text-[10px] font-bold uppercase tracking-tight text-muted-foreground data-[state=active]:text-foreground transition-all gap-2"
                >
                  <t.icon className="h-3 w-3" /> {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="pt-4 animate-in fade-in slide-in-from-bottom-2">
              <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
                <CardHeader className="border-b border-border py-3 bg-muted/5">
                  <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Scope of Fulfillment</CardTitle>
                </CardHeader>
                <Table>
                  <TableHeader className="bg-muted/5">
                    <TableRow className="hover:bg-transparent border-b border-border">
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 pl-6">Description</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-center">Qty</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-right pr-6">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/20 border-b border-border transition-colors">
                        <TableCell className="font-bold text-[11px] pl-6 py-3">{item.description}</TableCell>
                        <TableCell className="text-center font-mono text-[11px]">{item.quantity} {item.unit}</TableCell>
                        <TableCell className="text-right pr-6">
                          <Badge variant="outline" className="text-[9px] font-bold uppercase py-0 px-1.5 border-none bg-muted text-muted-foreground rounded-sm">
                            {item.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="budget" className="pt-4 space-y-6">
              <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
                <CardHeader className="border-b border-border py-3 bg-muted/5 flex flex-row items-center justify-between">
                  <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Budget Itemization</CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-[9px] font-bold uppercase" onClick={() => setIsAddBudgetOpen(true)}>
                    <Plus className="h-3 w-3 mr-1" /> Add Line
                  </Button>
                </CardHeader>
                <Table>
                  <TableHeader className="bg-muted/5">
                    <TableRow className="hover:bg-transparent border-b border-border">
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 pl-6">Code</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9">Description</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-right pr-6">Estimate</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {budgets.map((b) => (
                      <TableRow key={b.id} className="hover:bg-muted/20 border-b border-border transition-colors">
                        <TableCell className="font-mono text-[10px] font-bold text-emerald-500 pl-6 py-3">{b.cost_codes?.code}</TableCell>
                        <TableCell className="text-[11px]">{b.description}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-bold pr-6">₹{b.estimated_cost?.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="expenses" className="pt-4 animate-in fade-in slide-in-from-bottom-2">
              <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
                <CardHeader className="border-b border-border py-3 bg-muted/5 flex flex-row items-center justify-between">
                  <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Actual Expenditures</CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-[9px] font-bold uppercase" onClick={() => setIsAddExpenseOpen(true)}>
                    <Plus className="h-3 w-3 mr-1" /> Log Expense
                  </Button>
                </CardHeader>
                <Table>
                  <TableHeader className="bg-muted/5">
                    <TableRow className="hover:bg-transparent border-b border-border">
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 pl-6">Date</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9">Description</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-right pr-6">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.map((e) => (
                      <TableRow key={e.id} className="hover:bg-muted/20 border-b border-border transition-colors">
                        <TableCell className="text-[10px] font-mono text-muted-foreground pl-6 py-3">{format(new Date(e.expense_date), 'dd/MM/yy')}</TableCell>
                        <TableCell className="text-[11px] font-medium">{e.description}</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-bold pr-6">₹{e.amount?.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="timesheets" className="pt-4 animate-in fade-in slide-in-from-bottom-2">
               <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
                <CardHeader className="border-b border-border py-3 bg-muted/5 flex flex-row items-center justify-between">
                  <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Labor Logs</CardTitle>
                  <Button variant="ghost" size="sm" className="h-7 text-[9px] font-bold uppercase" onClick={() => setIsAddTimesheetOpen(true)}>
                    <Plus className="h-3 w-3 mr-1" /> Log Time
                  </Button>
                </CardHeader>
                <Table>
                  <TableHeader className="bg-muted/5">
                    <TableRow className="hover:bg-transparent border-b border-border">
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 pl-6">Date</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9">User</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-center">Hours</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-right pr-6">Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timesheets.map((t) => (
                      <TableRow key={t.id} className="hover:bg-muted/20 border-b border-border transition-colors">
                        <TableCell className="text-[10px] font-mono text-muted-foreground pl-6 py-3">{format(new Date(t.work_date), 'dd/MM/yy')}</TableCell>
                        <TableCell className="text-[11px] font-bold uppercase">{t.user?.full_name}</TableCell>
                        <TableCell className="text-center font-mono text-[11px]">{t.hours}h</TableCell>
                        <TableCell className="text-right font-mono text-[11px] font-bold pr-6">₹{(t.hours * t.hourly_rate).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="approvals" className="pt-4 animate-in fade-in slide-in-from-bottom-2">
              <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
                <CardHeader className="border-b border-border py-3 bg-muted/5">
                  <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Workflow Trail</CardTitle>
                </CardHeader>
                <Table>
                  <TableHeader className="bg-muted/5">
                    <TableRow className="hover:bg-transparent border-b border-border">
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 pl-6">Stage</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9">Status</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase text-muted-foreground h-9 text-right pr-6">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvals.map((app) => (
                      <TableRow key={app.id} className="hover:bg-muted/20 border-b border-border transition-colors">
                        <TableCell className="text-[11px] font-bold uppercase pl-6 py-3">{app.stage}</TableCell>
                        <TableCell>
                           <Badge variant="outline" className={`text-[9px] font-bold uppercase py-0 px-1.5 border-none rounded-sm ${
                            app.status === "Approved" ? "bg-emerald-500/10 text-emerald-500" :
                            app.status === "Rejected" ? "bg-rose-500/10 text-rose-500" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {app.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-[10px] text-muted-foreground pr-6">{app.action_date ? format(new Date(app.action_date), 'dd/MM HH:mm') : '--'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Activity Summary */}
          <Card className="rounded-md border border-border bg-card/50 shadow-none">
            <CardHeader className="border-b border-border py-3 bg-muted/5">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Workflow Timeline</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
               <div className="space-y-4">
                {approvals.filter(a => a.status !== 'Pending').map((app, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="h-5 w-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mt-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                    </div>
                    <div className="flex-1 space-y-0.5">
                      <p className="text-[11px] font-bold">{app.stage} Approval Processed</p>
                      <p className="text-[10px] text-muted-foreground">Actioned by {app.approver?.full_name || 'System'}</p>
                    </div>
                    <span className="text-[9px] font-mono text-muted-foreground">{format(new Date(app.action_date), 'dd/MM')}</span>
                  </div>
                ))}
                <div className="flex gap-4 items-start">
                  <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center text-muted-foreground mt-0.5">
                    <Clock className="h-3 w-3" />
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <p className="text-[11px] font-bold">Project Initiated</p>
                    <p className="text-[10px] text-muted-foreground">System generated record</p>
                  </div>
                  <span className="text-[9px] font-mono text-muted-foreground">{format(new Date(job.created_at), 'dd/MM')}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="rounded-md border border-border bg-card/50 shadow-none">
            <CardHeader className="border-b border-border py-3 bg-muted/5 flex flex-row items-center justify-between">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Project Intel</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsEditJobOpen(true)}>
                <Edit2 className="h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tight">Timeline</p>
                <div className="flex items-center gap-2 text-[11px] font-medium">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  Due: {job.expected_completion ? format(new Date(job.expected_completion), 'dd-MMM-yyyy') : 'TBD'}
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tight">Priority Matrix</p>
                <Badge variant="outline" className="text-[9px] font-bold uppercase py-0 px-1.5 border-none bg-muted text-muted-foreground rounded-sm">
                  {job.priority}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-md border border-border bg-card/50 shadow-none">
            <CardHeader className="border-b border-border py-3 bg-muted/5">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Communications</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
                {comments.map((c) => (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-emerald-500">{c.user?.full_name}</span>
                      <span className="text-[8px] font-mono text-muted-foreground">{format(new Date(c.created_at), 'HH:mm')}</span>
                    </div>
                    <p className="text-[11px] text-foreground/80 leading-relaxed bg-muted/30 p-2 rounded border border-border/50">
                      {c.content}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <Input 
                  placeholder="Post update..." 
                  className="h-8 text-xs bg-transparent border-border focus-visible:ring-emerald-500/20"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <Button size="icon" className="h-8 w-8 bg-emerald-500 hover:bg-emerald-600 text-white" onClick={handleAddComment}>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Shared Dialog Pattern */}
      <Dialog open={isEditJobOpen} onOpenChange={setIsEditJobOpen}>
        <DialogContent className="sm:max-w-[425px] border-border bg-card p-0 overflow-hidden rounded-md shadow-2xl">
          <div className="bg-muted/20 px-6 py-4 border-b border-border">
            <DialogTitle className="text-sm font-bold uppercase tracking-tight">Modify Job Details</DialogTitle>
          </div>
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Priority</label>
              <Select value={editJobForm.priority} onValueChange={(v) => setEditJobForm({...editJobForm, priority: v})}>
                <SelectTrigger className="h-9 text-xs bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-border">
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="bg-muted/10 px-6 py-4 border-t border-border flex justify-end gap-3">
            <Button variant="ghost" size="sm" className="text-[10px] font-bold uppercase" onClick={() => setIsEditJobOpen(false)}>Cancel</Button>
            <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold uppercase px-6" onClick={handleUpdateJob}>Update</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
