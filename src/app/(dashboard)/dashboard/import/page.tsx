"use client"

import { useState } from "react"
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  Search,
  Database,
  ArrowRight,
  ShieldCheck,
  Zap,
  RefreshCw,
  Clock,
  History,
  FileUp,
  FileSpreadsheet,
  ChevronRight,
  Activity
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import { Separator } from "@/components/ui/separator"

export default function ImportPurchasesPage() {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "validating" | "importing" | "success" | "error">("idle")
  const [fileName, setFileName] = useState<string | null>(null)

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileName(file.name)
      startSimulation()
    }
  }

  const startSimulation = () => {
    setUploading(true)
    setUploadStatus("validating")
    setProgress(0)

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          if (uploadStatus === "validating") {
            setUploadStatus("importing")
            setProgress(0)
            setTimeout(startSimulation, 500) // Start second phase
          } else {
            setUploadStatus("success")
            setUploading(false)
            toast.success("Purchase data imported successfully")
          }
          return 100
        }
        return prev + 5
      })
    }, 100)
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Data Import Center</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Automated Migration Engine for Ledger Ingestion</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            <Download className="h-3.5 w-3.5 mr-1" /> Templates
          </Button>
          <Button className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            <History className="h-3.5 w-3.5 mr-1" /> Import Logs
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Interface */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden relative">
            <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Purchase Ledger Ingestion</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              {!uploading && uploadStatus === "idle" ? (
                <div className="relative">
                  <input 
                    type="file" 
                    id="file-upload" 
                    className="hidden" 
                    accept=".csv,.xlsx" 
                    onChange={handleFileUpload}
                  />
                  <label 
                    htmlFor="file-upload"
                    className="flex flex-col items-center justify-center w-full h-48 border border-dashed border-border rounded-md bg-muted/5 hover:bg-muted/10 transition-all cursor-pointer group"
                  >
                    <FileUp className="h-8 w-8 text-muted-foreground mb-4 group-hover:text-emerald-500 transition-colors" />
                    <p className="text-[11px] font-bold text-foreground uppercase tracking-tight">Select source file or drag and drop</p>
                    <p className="text-[9px] text-muted-foreground mt-1 uppercase font-bold tracking-widest">CSV, XLSX (Maximum throughput 50MB)</p>
                  </label>
                </div>
              ) : (
                <div className="p-12 bg-muted/5 rounded-md border border-border text-center space-y-6">
                  <div className="h-16 w-16 rounded bg-card border border-border flex items-center justify-center mx-auto relative overflow-hidden shadow-none">
                    {uploadStatus === "success" ? (
                      <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                    ) : (
                      <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-foreground uppercase tracking-tight">
                      {uploadStatus === "validating" && "Executing Schema Validation"}
                      {uploadStatus === "importing" && "Synchronizing State"}
                      {uploadStatus === "success" && "Ingestion Complete"}
                    </h3>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest italic">
                      {fileName}
                    </p>
                  </div>

                  {uploadStatus !== "success" && (
                    <div className="max-w-xs mx-auto space-y-2">
                      <div className="flex justify-between text-[9px] font-mono text-muted-foreground mb-1 uppercase font-bold">
                        <span>Phase: {uploadStatus}</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="h-1 bg-muted rounded-none" />
                    </div>
                  )}

                  {uploadStatus === "success" && (
                    <div className="flex items-center justify-center gap-2 pt-4">
                      <Button onClick={() => setUploadStatus("idle")} variant="outline" className="h-8 px-6 rounded-md font-bold text-[10px] uppercase border-border">Import Another</Button>
                      <Button className="h-8 px-6 rounded-md font-bold text-[10px] uppercase bg-emerald-500 text-white shadow-none">Verify Ledger</Button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-md border border-border bg-muted/5 flex items-start gap-3">
                  <ShieldCheck className="h-4 w-4 text-emerald-500 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-[10px] uppercase tracking-tight">Integrity Audit</h4>
                    <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">Automated verification of GSTIN signatures and Cost Code mappings.</p>
                  </div>
                </div>
                <div className="p-4 rounded-md border border-border bg-muted/5 flex items-start gap-3">
                  <Zap className="h-4 w-4 text-emerald-500 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-[10px] uppercase tracking-tight">Bulk Processor</h4>
                    <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">High-performance insertion engine optimized for 10k+ records.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
            <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <FileSpreadsheet className="h-3 w-3" /> Technical Protocols
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="h-6 w-6 rounded border border-border bg-muted flex items-center justify-center text-[10px] font-bold shrink-0">01</div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">Use the <span className="text-foreground font-bold underline cursor-pointer">Reference Schema</span> to ensure header parity.</p>
                </div>
                <div className="flex gap-4">
                  <div className="h-6 w-6 rounded border border-border bg-muted flex items-center justify-center text-[10px] font-bold shrink-0">02</div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">Validate <span className="text-emerald-500 font-bold uppercase">Cost Codes</span> in global settings before execution.</p>
                </div>
                <div className="flex gap-4">
                  <div className="h-6 w-6 rounded border border-border bg-muted flex items-center justify-center text-[10px] font-bold shrink-0">03</div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed font-medium">Date strings must conform to <span className="text-foreground font-mono font-bold">YYYY-MM-DD</span> format.</p>
                </div>
              </div>
              <Button variant="outline" className="w-full h-8 text-[9px] font-bold uppercase tracking-widest border-border hover:bg-muted/50 rounded-md">
                Download Documentation
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
            <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Activity className="h-3 w-3" /> Recent Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {[
                  { name: "quarterly_bills_q1.csv", date: "2 hours ago", status: "Success", rows: 1250 },
                  { name: "vendor_master_apr.xlsx", date: "Yesterday", status: "Success", rows: 420 },
                  { name: "inventory_sync_02.csv", date: "3 days ago", status: "Warning", rows: 890 }
                ].map((item, i) => (
                  <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/10 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-muted-foreground group-hover:text-emerald-500 transition-colors">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-foreground truncate max-w-[120px] uppercase">{item.name}</span>
                        <span className="text-[9px] text-muted-foreground font-medium uppercase">{item.date} • {item.rows} rows</span>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[8px] font-bold uppercase py-0 px-1 border-none rounded-sm ${
                      item.status === 'Success' ? 'bg-emerald-500/10 text-emerald-500' : 
                      'bg-amber-500/10 text-amber-500'
                    }`}>
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
              <Button variant="ghost" className="w-full h-10 text-[9px] font-bold uppercase text-muted-foreground hover:text-foreground border-t border-border rounded-none">
                Historical Audit <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
