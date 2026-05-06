"use client"

import { Construction, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export default function UnderConstruction({ title }: { title: string }) {
  const router = useRouter()
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-500">
      <div className="h-20 w-20 rounded-full bg-amber-500/10 flex items-center justify-center mb-6">
        <Construction className="h-10 w-10 text-amber-500" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">{title} Module</h1>
      <p className="text-muted-foreground mt-2 max-w-sm">
        This sector of the command center is currently being calibrated. Please return to active modules.
      </p>
      <Button onClick={() => router.push('/dashboard')} className="mt-8 bg-emerald-600 hover:bg-emerald-700 text-white">
        <Home className="mr-2 h-4 w-4" /> Back to Dashboard
      </Button>
    </div>
  )
}
