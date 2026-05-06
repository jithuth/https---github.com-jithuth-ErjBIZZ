"use client"

import { Building2, Home, ArrowLeft, Terminal, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export default function NotFound() {
  const router = useRouter()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="max-w-md w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-16 w-16 rounded border border-border bg-muted/5 flex items-center justify-center mb-4">
            <Terminal className="h-8 w-8 text-emerald-500" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tighter text-foreground font-mono uppercase">Sector Not Found</h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Error Protocol: 404_TERMINATED_PATH</p>
          </div>

          <div className="p-6 border border-border bg-card/50 rounded-md text-left space-y-4 font-mono w-full">
            <div className="flex items-center gap-2 text-rose-500">
              <AlertTriangle className="h-3 w-3" />
              <span className="text-[10px] font-bold uppercase">Connection Exception</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              The requested operational sector is currently offline or has been decommissioned from the central command cluster. Verify the routing endpoint and re-initialize session.
            </p>
            <div className="pt-2 border-t border-border">
              <p className="text-[9px] text-muted-foreground italic">
                * Last active heartbeat: {new Date().toISOString()}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button 
            onClick={() => router.back()} 
            variant="outline" 
            className="h-9 px-6 gap-2 border-border text-[10px] font-bold uppercase tracking-widest rounded-md"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous Node
          </Button>
          <Button 
            onClick={() => router.push("/dashboard")} 
            className="h-9 px-6 gap-2 bg-emerald-500 hover:bg-emerald-600 text-white shadow-none text-[10px] font-bold uppercase tracking-widest rounded-md"
          >
            <Home className="h-3.5 w-3.5" />
            Command Center
          </Button>
        </div>
      </div>

      <div className="absolute bottom-8 text-[9px] text-muted-foreground font-mono uppercase tracking-[0.3em] opacity-40">
        ERJ Softwares // Operating System // v1.0.4-LTS
      </div>
    </div>
  )
}
