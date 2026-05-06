import { createClient } from "./supabase/client"
import { toast } from "sonner"

export async function deleteInvoice(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('invoices').delete().eq('id', id)
  if (error) throw error
  return true
}

export async function deleteQuotation(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('quotations').delete().eq('id', id)
  if (error) throw error
  return true
}

export async function deleteProduct(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('products').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}

export async function deleteCustomer(id: string) {
  const supabase = createClient()
  const { error } = await supabase.from('customers').update({ is_deleted: true }).eq('id', id)
  if (error) throw error
  return true
}
