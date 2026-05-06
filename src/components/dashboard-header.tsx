"use client"

import { 
  Bell, 
  User, 
  Settings, 
  HelpCircle,
  Plus,
  FileText,
  Briefcase,
  Users,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Building2,
  Activity
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"

export function DashboardHeader() {
  const router = useRouter()
  const supabase = createClient()
  const [notifications, setNotifications] = useState<any[]>([])

  useEffect(() => {
    fetchNotifications()

    // Real-time subscription for approvals
    const channel = supabase
      .channel('header-notifications')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'job_order_approvals' 
      }, () => fetchNotifications())
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function fetchNotifications() {
    const { data } = await supabase
      .from('job_order_approvals')
      .select('*, job_orders(number, customers(legal_name))')
      .eq('status', 'Pending')
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) {
      const formatted = data.map(n => ({
        id: n.id,
        title: `Pending Approval: ${n.job_orders?.number}`,
        type: 'info',
        time: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        path: `/dashboard/approvals`
      }))
      setNotifications(formatted)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/login")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="-ml-1 h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/50" />
        <div className="h-4 w-px bg-border mx-1" />
        <nav className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
          <span className="text-foreground font-bold">ERJ WORKSPACE</span>
          <span className="text-border">/</span>
          <span className="uppercase tracking-widest font-bold">Operations</span>
        </nav>
      </div>

      <div className="flex items-center gap-2">
        {/* Quick Actions Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 gap-2 border-border bg-transparent text-[10px] font-bold uppercase tracking-tight hover:bg-muted/50 transition-colors">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Action</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 p-1 rounded-md border-border bg-card shadow-lg">
            <DropdownMenuLabel className="text-[9px] uppercase text-muted-foreground font-bold px-2 py-1.5 tracking-widest">New Resource</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border/50" />
            <DropdownMenuItem onClick={() => router.push("/dashboard/jobs/new")} className="cursor-pointer gap-2 py-2 text-[11px] font-medium rounded-sm">
              <Briefcase className="h-3.5 w-3.5" /> Job Order
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/dashboard/quotations/new")} className="cursor-pointer gap-2 py-2 text-[11px] font-medium rounded-sm">
              <FileText className="h-3.5 w-3.5" /> Quotation
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/dashboard/invoices/new")} className="cursor-pointer gap-2 py-2 text-[11px] font-medium rounded-sm">
              <CreditCard className="h-3.5 w-3.5" /> Invoice
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-4 w-px bg-border mx-1" />

        {/* Notifications Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-8 w-8 rounded-md hover:bg-muted/50 text-muted-foreground hover:text-foreground">
              <Bell className="h-4 w-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-emerald-500 rounded-full border border-background shadow-sm" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-0 rounded-md border-border bg-card shadow-2xl">
            <div className="bg-muted/20 px-4 py-3 border-b border-border">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-[11px] uppercase tracking-wider">Inbox</h3>
                <Badge variant="outline" className="text-[9px] font-mono border-border bg-background px-1 h-4">{notifications.length}</Badge>
              </div>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-[10px] text-muted-foreground font-medium italic">No new notifications</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <DropdownMenuItem 
                    key={n.id} 
                    onClick={() => router.push(n.path)}
                    className="p-3 cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30 focus:bg-muted/30 transition-colors"
                  >
                    <div className="flex gap-3 items-start">
                      <div className="mt-1 h-5 w-5 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Activity className="h-3 w-3 text-muted-foreground" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] font-medium leading-tight">{n.title}</p>
                        <p className="text-[9px] text-muted-foreground font-mono uppercase">{n.time}</p>
                      </div>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
            </div>
            {notifications.length > 0 && (
              <div className="bg-muted/10 p-2 text-center border-t border-border">
                <Button variant="link" size="sm" className="text-[9px] font-bold uppercase tracking-tight h-auto p-0 text-muted-foreground hover:text-foreground transition-colors">Clear all alerts</Button>
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md hover:bg-muted/50 text-muted-foreground hover:text-foreground">
          <HelpCircle className="h-4 w-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md hover:bg-muted/50 border border-transparent hover:border-border transition-all p-0">
              <div className="h-5 w-5 rounded bg-emerald-500/10 flex items-center justify-center">
                <User className="h-3.5 w-3.5 text-emerald-500" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 p-1 rounded-md border-border bg-card shadow-lg">
            <DropdownMenuLabel className="px-2 py-1.5 flex flex-col">
              <span className="text-[11px] font-bold leading-none">ADMINISTRATOR</span>
              <span className="text-[9px] text-muted-foreground mt-1 font-mono uppercase">System Root</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border/50" />
            <DropdownMenuItem className="cursor-pointer gap-2 py-2 text-[11px] font-medium rounded-sm" onClick={() => router.push("/dashboard/profile")}>
              <User className="h-3.5 w-3.5" /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer gap-2 py-2 text-[11px] font-medium rounded-sm" onClick={() => router.push("/dashboard/settings")}>
              <Settings className="h-3.5 w-3.5" /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border/50" />
            <DropdownMenuItem className="cursor-pointer text-rose-500 focus:text-rose-500 focus:bg-rose-500/5 gap-2 py-2 text-[11px] font-bold rounded-sm" onClick={handleSignOut}>
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
