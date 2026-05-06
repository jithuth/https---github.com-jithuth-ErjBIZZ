"use client"

import * as React from "react"
import {
  BarChart3,
  Building2,
  ChevronRight,
  ClipboardList,
  FileText,
  Home,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Users,
  Wallet,
  LogOut,
  Moon,
  Sun,
  Menu,
  Shield,
  ChevronLeft,
  CheckCircle2,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarGroup,
  SidebarGroupLabel,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { useRouter, usePathname } from "next/navigation"

const items = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Pending Approvals",
    url: "/dashboard/approvals",
    icon: CheckCircle2,
  },
  {
    title: "Sales",
    icon: FileText,
    items: [
      { title: "Quotations", url: "/dashboard/quotations" },
      { title: "Proforma Invoices", url: "/dashboard/proforma" },
      { title: "Tax Invoices", url: "/dashboard/invoices" },
      { title: "Export Invoices", url: "/dashboard/export-invoices" },
    ],
  },
  {
    title: "Job Management",
    icon: ClipboardList,
    items: [
      { title: "All Job Orders", url: "/dashboard/jobs" },
      { title: "Pending Approvals", url: "/dashboard/jobs?status=Pending" },
      { title: "In Progress", url: "/dashboard/jobs?status=In%20Progress" },
      { title: "Development Queue", url: "/dashboard/jobs?stage=R&D" },
    ],
  },
  {
    title: "Customers",
    url: "/dashboard/customers",
    icon: Users,
  },
  {
    title: "Purchases",
    icon: ShoppingCart,
    items: [
      { title: "Bills & Expenses", url: "/dashboard/purchases" },
      { title: "Import Purchases", url: "/dashboard/import" },
      { title: "Vendors", url: "/dashboard/vendors" },
    ],
  },
  {
    title: "Inventory",
    url: "/dashboard/inventory",
    icon: Package,
  },
  {
    title: "Finance",
    icon: Wallet,
    items: [
      { title: "Payments", url: "/dashboard/payments" },
      { title: "Ledgers", url: "/dashboard/ledgers" },
      { title: "Credit Notes", url: "/dashboard/credit-notes" },
      { title: "Debit Notes", url: "/dashboard/debit-notes" },
    ],
  },
  {
    title: "Reports",
    icon: BarChart3,
    items: [
      { title: "Sales Reports", url: "/dashboard/reports/sales" },
      { title: "GST Reports", url: "/dashboard/reports/gst" },
      { title: "Profitability Analysis", url: "/dashboard/reports/profitability" },
      { title: "Outstanding", url: "/dashboard/reports/outstanding" },
    ],
  },
  {
    title: "Administration",
    icon: Shield,
    items: [
      { title: "User Management", url: "/dashboard/users" },
      { title: "Access Roles", url: "/dashboard/roles" },
      { title: "Cost Codes", url: "/dashboard/settings/cost-codes" },
    ],
  },
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { toggleSidebar, state } = useSidebar()
  const isCollapsed = state === "collapsed"

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-card/10 backdrop-blur-sm">
      <SidebarHeader className="border-b border-border py-4 px-4">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded bg-foreground flex items-center justify-center">
            <Building2 className="h-4 w-4 text-background" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <h2 className="text-[11px] font-bold tracking-tight text-foreground leading-none uppercase">ERJ Enterprise</h2>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Billing OS</span>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent className="py-2 scrollbar-hide">
        <SidebarGroup>
          <SidebarMenu className="space-y-0.5">
            {items.map((item) => (
              <React.Fragment key={item.title}>
                {item.items ? (
                  <Collapsible asChild defaultOpen={pathname.startsWith(item.url || "")} className="group/collapsible">
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton 
                          tooltip={item.title}
                          className="w-full hover:bg-muted/50 transition-colors rounded-md h-8 px-3"
                        >
                          <item.icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                          <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">{item.title}</span>
                          <ChevronRight className="ml-auto h-3 w-3 transition-transform group-data-[state=open]/collapsible:rotate-90 text-muted-foreground" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub className="border-l border-border ml-4.5 pl-2 space-y-0.5 mt-1">
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton 
                                onClick={() => router.push(subItem.url)}
                                isActive={pathname === subItem.url}
                                className={`text-[10px] h-7 rounded-md px-4 transition-all ${
                                  pathname === subItem.url 
                                  ? 'text-foreground bg-muted font-bold' 
                                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                                }`}
                              >
                                <span>{subItem.title}</span>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={() => router.push(item.url || "")}
                      isActive={pathname === item.url}
                      tooltip={item.title}
                      className={`w-full hover:bg-muted/50 transition-colors rounded-md h-8 px-3 ${
                        pathname === item.url 
                        ? 'text-foreground bg-muted font-bold' 
                        : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <item.icon className={`h-3.5 w-3.5 ${pathname === item.url ? 'text-foreground' : 'text-muted-foreground'}`} />
                      <span className="text-[11px] font-medium">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </React.Fragment>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-border p-3 bg-muted/5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton 
              className="w-full text-muted-foreground hover:bg-rose-500/10 hover:text-rose-500 transition-colors rounded-md h-8 text-[11px] font-bold"
            >
              <LogOut className="h-3.5 w-3.5 mr-2" />
              <span>Logout Session</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="mt-2">
            <SidebarMenuButton 
              onClick={toggleSidebar}
              className="w-full hover:bg-muted/50 transition-all justify-center border border-border bg-background rounded h-7 group-data-[collapsible=icon]:p-0"
              tooltip={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {isCollapsed ? (
                <ChevronRight className="h-3 w-3 text-foreground" />
              ) : (
                <div className="flex items-center gap-2">
                  <ChevronLeft className="h-3 w-3" />
                  <span className="text-[9px] uppercase font-bold tracking-widest opacity-60">Close Sidebar</span>
                </div>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
