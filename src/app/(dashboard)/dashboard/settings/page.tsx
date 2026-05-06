"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { 
  Building2, 
  MapPin, 
  CreditCard, 
  FileCheck, 
  Globe, 
  Save,
  Upload,
  Image as ImageIcon,
  Loader2,
  Settings,
  ShieldCheck,
  Zap,
  Activity,
  ChevronRight
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { INDIAN_STATES } from "@/lib/constants"
import { Separator } from "@/components/ui/separator"

const companySchema = z.object({
  legal_name: z.string().min(2, "Required"),
  brand_name: z.string().optional().or(z.literal("")),
  cin: z.string().optional().or(z.literal("")),
  gstin: z.string().length(15, "GSTIN must be 15 characters").optional().or(z.literal("")),
  pan: z.string().length(10, "PAN must be 10 characters").optional().or(z.literal("")),
  tan: z.string().optional().or(z.literal("")),
  iec_code: z.string().optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  website: z.string().optional().or(z.literal("")),
  address: z.string().min(5, "Required"),
  state: z.string().min(2, "Required"),
  state_code: z.string().min(1, "Required"),
  country: z.string().default("India"),
  bank_name: z.string().optional().or(z.literal("")),
  account_no: z.string().optional().or(z.literal("")),
  ifsc_code: z.string().optional().or(z.literal("")),
  upi_id: z.string().optional().or(z.literal("")),
  terms_conditions: z.string().optional().or(z.literal("")),
  footer_notes: z.string().optional().or(z.literal("")),
  logo_url: z.string().optional().or(z.literal("")),
  signature_url: z.string().optional().or(z.literal("")),
})

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const supabase = createClient()

  const form = useForm<z.infer<typeof companySchema>>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      legal_name: "",
      brand_name: "",
      address: "",
      state: "",
      state_code: "",
      country: "India",
      email: "",
      phone: "",
      website: "",
      cin: "",
      gstin: "",
      pan: "",
      tan: "",
      iec_code: "",
      bank_name: "",
      account_no: "",
      ifsc_code: "",
      upi_id: "",
      terms_conditions: "",
      footer_notes: "",
      logo_url: "",
      signature_url: "",
    },
  })

  useEffect(() => {
    async function loadSettings() {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle()

      if (profile?.company_id) {
        setCompanyId(profile.company_id)
        const { data: settings } = await supabase
          .from('company_settings')
          .select('*')
          .eq('id', profile.company_id)
          .single()

        if (settings) {
          form.reset({
            legal_name: settings.legal_name || "",
            brand_name: settings.brand_name || "",
            cin: settings.cin || "",
            gstin: settings.gstin || "",
            pan: settings.pan || "",
            tan: settings.tan || "",
            iec_code: settings.iec_code || "",
            email: settings.email || "",
            phone: settings.phone || "",
            website: settings.website || "",
            address: settings.address || "",
            state: settings.state || "",
            state_code: settings.state_code || "",
            country: settings.country || "India",
            bank_name: settings.bank_name || "",
            account_no: settings.account_no || "",
            ifsc_code: settings.ifsc_code || "",
            upi_id: settings.upi_id || "",
            terms_conditions: settings.terms_conditions || "",
            footer_notes: settings.footer_notes || "",
            logo_url: settings.logo_url || "",
            signature_url: settings.signature_url || "",
          })
        }
      }
      setLoading(false)
    }

    loadSettings()
  }, [])

  async function onSubmit(values: z.infer<typeof companySchema>) {
    if (!companyId) return
    setSaving(true)
    
    try {
      const { error } = await supabase
        .from('company_settings')
        .update({
          ...values,
          updated_at: new Date().toISOString()
        })
        .eq('id', companyId)

      if (error) throw error
      toast.success("Company settings updated successfully")
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, type: 'logos' | 'signatures') {
    const file = e.target.files?.[0]
    if (!file || !companyId) return

    setSaving(true)
    try {
      const { data: buckets } = await supabase.storage.listBuckets()
      const exists = buckets?.find(b => b.id === type)
      
      if (!exists) {
        const { error: createError } = await supabase.storage.createBucket(type, { public: true })
        if (createError) console.warn("Bucket creation failed:", createError.message)
      }

      const fileExt = file.name.split('.').pop()
      const fileName = `${companyId}-${Math.random()}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from(type)
        .upload(fileName, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from(type)
        .getPublicUrl(fileName)

      const fieldName = type === 'logos' ? 'logo_url' : 'signature_url'
      form.setValue(fieldName as any, publicUrl)
      
      await supabase
        .from('company_settings')
        .update({ [fieldName]: publicUrl })
        .eq('id', companyId)

      toast.success(`${type === 'logos' ? 'Logo' : 'Signature'} uploaded successfully`)
    } catch (error: any) {
      toast.error(error.message || "Upload failed")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    )
  }

  return (
    <div className="max-w-[2000px] mx-auto space-y-6 animate-in fade-in duration-500 pb-20 px-4 md:px-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6 pt-2">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground uppercase font-mono">Company Configuration</h1>
          <p className="text-muted-foreground text-[10px] uppercase font-bold tracking-widest">Global Governance & Enterprise Profile</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 px-3 text-[10px] font-bold uppercase border-border hover:bg-muted/50 rounded-md">
            Reset Defaults
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} disabled={saving} className="h-8 px-4 text-[10px] font-bold uppercase bg-emerald-500 hover:bg-emerald-600 text-white rounded-md shadow-none">
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1" />}
            {saving ? "Commiting..." : "Commit Changes"}
          </Button>
        </div>
      </div>

      <Form {...form}>
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="flex w-full max-w-2xl bg-muted/5 p-0 mb-8 border-b border-border rounded-none h-auto">
            <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-6 py-3 text-[10px] font-bold uppercase tracking-widest">
              01 General
            </TabsTrigger>
            <TabsTrigger value="tax" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-6 py-3 text-[10px] font-bold uppercase tracking-widest">
              02 Tax & Legal
            </TabsTrigger>
            <TabsTrigger value="bank" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-6 py-3 text-[10px] font-bold uppercase tracking-widest">
              03 Banking
            </TabsTrigger>
            <TabsTrigger value="appearance" className="rounded-none border-b-2 border-transparent data-[state=active]:border-emerald-500 data-[state=active]:bg-transparent px-6 py-3 text-[10px] font-bold uppercase tracking-widest">
              04 Branding
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6 mt-0">
            <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
              <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Entity Identification</CardTitle>
              </CardHeader>
              <CardContent className="p-6 grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="legal_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Legal Corporate Name</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="brand_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Trade / Brand Alias</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Administrative Email</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Primary Contact Node</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="md:col-span-2">
                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Registered Headquarters Address</FormLabel>
                        <FormControl><Textarea {...field} className="text-[11px] font-bold bg-background border-border min-h-[80px]" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Jurisdiction (State)</FormLabel>
                      <Select 
                        onValueChange={(val) => {
                          const stateObj = INDIAN_STATES.find(s => s.name === val)
                          form.setValue("state", stateObj?.name || "")
                          form.setValue("state_code", stateObj?.code || "")
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="h-9 text-[11px] font-bold bg-background border-border">
                            <SelectValue placeholder="Select State" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="border-border">
                          {INDIAN_STATES.map(s => (
                            <SelectItem key={s.code} value={s.name} className="text-[11px] font-bold">
                              {s.name} ({s.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tax" className="space-y-6 mt-0">
             <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
              <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Compliance & Legal Identifiers</CardTitle>
              </CardHeader>
              <CardContent className="p-6 grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="gstin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">GSTIN Signature</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pan"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Permanent Account Number (PAN)</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="cin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Corporate Identity Number (CIN)</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="iec_code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">IEC Reference</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bank" className="space-y-6 mt-0">
            <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
              <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Financial Settlement Node</CardTitle>
              </CardHeader>
              <CardContent className="p-6 grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="bank_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Institution Name</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="account_no"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">Account Identification</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ifsc_code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">IFSC Protocol</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-mono font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="upi_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-bold uppercase tracking-widest">UPI Gateway Address</FormLabel>
                      <FormControl><Input {...field} className="h-9 text-[11px] font-bold bg-background border-border" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-6 mt-0">
            <Card className="rounded-md border border-border bg-card/50 shadow-none overflow-hidden">
              <CardHeader className="border-b border-border py-3 px-6 bg-muted/5">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Visual Identity Assets</CardTitle>
              </CardHeader>
              <CardContent className="p-8 grid gap-12 md:grid-cols-2">
                <div className="space-y-4">
                  <Label className="text-[10px] font-bold uppercase tracking-widest">Primary Enterprise Logo</Label>
                  <div 
                    className="relative flex h-40 w-40 items-center justify-center rounded border border-dashed border-border bg-muted/5 hover:bg-muted/10 transition-all cursor-pointer group overflow-hidden"
                    onClick={() => document.getElementById('logo-upload')?.click()}
                  >
                    {form.watch('logo_url') ? (
                      <img src={form.watch('logo_url')} alt="Logo" className="h-full w-full object-contain p-4" />
                    ) : (
                      <div className="text-center">
                        <Upload className="mx-auto h-6 w-6 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
                        <span className="mt-2 block text-[9px] font-bold uppercase text-muted-foreground">Ingest Logo</span>
                      </div>
                    )}
                    <input id="logo-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'logos')} />
                  </div>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-tight">Dimensions: 512x512px // Vector preferred</p>
                </div>

                <div className="space-y-4">
                  <Label className="text-[10px] font-bold uppercase tracking-widest">Authorized Executive Signature</Label>
                  <div 
                    className="relative flex h-40 w-full max-w-[320px] items-center justify-center rounded border border-dashed border-border bg-muted/5 hover:bg-muted/10 transition-all cursor-pointer group overflow-hidden"
                    onClick={() => document.getElementById('sig-upload')?.click()}
                  >
                    {form.watch('signature_url') ? (
                      <img src={form.watch('signature_url')} alt="Signature" className="h-full w-full object-contain p-4" />
                    ) : (
                      <div className="text-center">
                        <Upload className="mx-auto h-6 w-6 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
                        <span className="mt-2 block text-[9px] font-bold uppercase text-muted-foreground">Ingest Signature</span>
                      </div>
                    )}
                    <input id="sig-upload" type="file" accept="image/*" className="hidden" onChange={(e) => handleFileUpload(e, 'signatures')} />
                  </div>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-tight">Requirement: Transparent PNG // Optical clarity</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Form>
    </div>
  )
}
