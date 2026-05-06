"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { 
  Building2, 
  MapPin, 
  FileCheck, 
  ArrowRight,
  Loader2,
  CheckCircle2
} from "lucide-react"

import { Button } from "@/components/ui/button"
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

const onboardingSchema = z.object({
  legal_name: z.string().min(2, "Company name is required"),
  gstin: z.string().length(15, "GSTIN must be 15 characters").optional().or(z.literal("")),
  address: z.string().min(10, "Full address is required"),
  state: z.string().min(2, "State is required"),
  state_code: z.string().min(1, "State code is required"),
  email: z.string().email("Valid business email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
})

export default function OnboardingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const form = useForm<z.infer<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      legal_name: "",
      gstin: "",
      address: "",
      state: "",
      state_code: "",
      email: "",
      phone: "",
    },
  })

  async function onSubmit(values: z.infer<typeof onboardingSchema>) {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Authentication session not found")

      // 1. Create the Company Settings
      const { data: company, error: companyError } = await supabase
        .from('company_settings')
        .insert([{
          ...values,
          country: 'India',
          created_by: user.id,
          updated_at: new Date().toISOString()
        }])
        .select()
        .single()

      if (companyError) throw companyError

      // 2. Ensure Profile exists and Link to Company
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ 
          id: user.id,
          email: user.email,
          company_id: company.id,
          updated_at: new Date().toISOString()
        })

      if (profileError) throw profileError

      toast.success("Company registered successfully!")
      router.push("/dashboard")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 shadow-inner mb-6">
            <Building2 className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            Register Your Company
          </h1>
          <p className="mt-2 text-muted-foreground">
            Complete your business profile to start generating GST compliant invoices.
          </p>
        </div>

        <Card className="border-border/50 shadow-2xl bg-card">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-emerald-500" />
              <CardTitle>Business Registration</CardTitle>
            </div>
            <CardDescription>All details provided here will appear on your tax invoices.</CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="legal_name"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Legal Company Name (as per GST/PAN)</FormLabel>
                        <FormControl><Input placeholder="ERJ Softwares Private Limited" {...field} className="h-11 bg-muted/50 border-border focus-visible:ring-emerald-500" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="gstin"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>GSTIN (Optional)</FormLabel>
                        <FormControl><Input placeholder="29XXXXX0000X1Z1" {...field} className="h-11 bg-muted/50 border-border focus-visible:ring-emerald-500" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business Phone</FormLabel>
                        <FormControl><Input placeholder="+91 9876543210" {...field} className="h-11 bg-muted/50 border-border focus-visible:ring-emerald-500" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Business Email Address</FormLabel>
                        <FormControl><Input placeholder="billing@company.com" {...field} className="h-11 bg-muted/50 border-border focus-visible:ring-emerald-500" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Full Registered Address</FormLabel>
                        <FormControl><Textarea placeholder="Floor, Building, Area, City..." {...field} className="bg-muted/50 border-border focus-visible:ring-emerald-500 min-h-[100px]" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>State {"&"} GST Code</FormLabel>
                        <Select 
                          onValueChange={(val) => {
                            const stateObj = INDIAN_STATES.find(s => s.name === val)
                            form.setValue("state", stateObj?.name || "")
                            form.setValue("state_code", stateObj?.code || "")
                          }}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="h-11 bg-muted/50 border-border focus-visible:ring-emerald-500">
                              <SelectValue placeholder="Select your state" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {INDIAN_STATES.map(s => (
                              <SelectItem key={s.code} value={s.name}>
                                {s.name} ({s.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {/* Hidden field for state_code as it's set by the state select */}
                  <Input type="hidden" {...form.register("state_code")} />
                </div>

                <div className="pt-4">
                  <Button type="submit" className="w-full h-12 text-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl gap-2" disabled={loading}>
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                    {loading ? "Registering..." : "Finalize Registration"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          &copy; 2026 ERJ Softwares Private Limited. Registered under Companies Act, Govt of India.
        </p>
      </div>
    </div>
  )
}
