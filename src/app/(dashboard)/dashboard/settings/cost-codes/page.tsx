"use client"

import { useEffect, useState } from "react"
import { 
  Plus, 
  Search, 
  Settings,
  Tag,
  CheckCircle2,
  XCircle,
  Loader2,
  Trash2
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

export default function CostCodesPage() {
  const [loading, setLoading] = useState(true)
  const [codes, setCodes] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [form, setForm] = useState({ code: "", description: "", category: "Labor" })
  const supabase = createClient()

  useEffect(() => {
    fetchCodes()
  }, [])

  async function fetchCodes() {
    setLoading(true)
    const { data } = await supabase
      .from('cost_codes')
      .select('*')
      .order('code')
    setCodes(data || [])
    setLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.code) return

    const { data: { user } } = await supabase.auth.getUser()
    const { data: profile } = await supabase.from('profiles').select('company_id').eq('id', user?.id).single()

    const { error } = await supabase.from('cost_codes').insert({
      company_id: profile?.company_id,
      code: form.code,
      description: form.description,
      category: form.category
    })

    if (error) {
      toast.error(error.message)
    } else {
      toast.success("Cost Code added successfully")
      setIsOpen(false)
      setForm({ code: "", description: "", category: "Labor" })
      fetchCodes()
    }
  }

  const deleteCode = async (id: string) => {
    const { error } = await supabase.from('cost_codes').delete().eq('id', id)
    if (error) toast.error("Cannot delete code while it is in use")
    else fetchCodes()
  }

  const filtered = codes.filter(c => 
    c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-indigo-950">Cost Code Management</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <Tag className="h-4 w-4" /> Define cost heads for budget allocation.
          </p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg">
              <Plus className="h-4 w-4" /> Create Cost Code
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>New Cost Code</DialogTitle>
              <DialogDescription>Add a new identifier for project cost tracking.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Code</label>
                <Input 
                  placeholder="e.g. LAB-01" 
                  value={form.code}
                  onChange={(e) => setForm({...form, code: e.target.value.toUpperCase()})}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</label>
                <Select value={form.category} onValueChange={(v) => setForm({...form, category: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Labor">Labor</SelectItem>
                    <SelectItem value="Material">Material</SelectItem>
                    <SelectItem value="Overhead">Overhead</SelectItem>
                    <SelectItem value="Service">Service</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Description</label>
                <Input 
                  placeholder="Direct implementation labor cost" 
                  value={form.description}
                  onChange={(e) => setForm({...form, description: e.target.value})}
                />
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white w-full">Save Cost Code</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-none shadow-xl overflow-hidden bg-card">
        <CardHeader className="bg-muted/20 border-b space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by code or description..." 
              className="pl-10 bg-background border-border/50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/10">
              <TableRow>
                <TableHead>Cost Code</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [1,2,3].map(i => (
                  <TableRow key={i}>
                    <TableCell colSpan={4} className="h-12 animate-pulse bg-muted/20" />
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-40 text-center text-muted-foreground">
                    No cost codes found.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((code) => (
                  <TableRow key={code.id} className="hover:bg-muted/30">
                    <TableCell className="font-black text-indigo-600">{code.code}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-muted/50 font-medium">
                        {code.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{code.description || "-"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => deleteCode(code.id)} className="text-muted-foreground hover:text-red-500">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
