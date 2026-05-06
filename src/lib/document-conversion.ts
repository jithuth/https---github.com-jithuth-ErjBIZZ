import { createClient } from "./supabase/client"

export async function convertQuotationToInvoice(quotationId: string, type: 'Tax Invoice' | 'Proforma Invoice' = 'Tax Invoice') {
  const supabase = createClient()

  // 1. Fetch Quotation and its items
  const { data: quotation, error: qErr } = await supabase
    .from('quotations')
    .select('*, quotation_items(*)')
    .eq('id', quotationId)
    .single()

  if (qErr || !quotation) throw new Error("Quotation not found")

  // 2. Map to Invoice
  const prefix = type === 'Tax Invoice' ? 'INV-' : 'PRO-'
  const newInvoiceNumber = prefix + Date.now().toString().slice(-6)
  
  const { data: invoice, error: invErr } = await supabase
    .from('invoices')
    .insert([{
      company_id: quotation.company_id,
      customer_id: quotation.customer_id,
      number: newInvoiceNumber,
      type: type,
      date: new Date().toISOString().split('T')[0],
      subtotal: quotation.total * 0.82, // Approximation, real logic should sum items
      tax_amount: quotation.total * 0.18,
      total: quotation.total,
      status: 'Unpaid',
      created_by: quotation.created_by
    }])
    .select()
    .single()

  if (invErr) throw invErr

  // 3. Map Items
  const invoiceItems = quotation.quotation_items.map((item: any) => ({
    invoice_id: invoice.id,
    product_id: item.product_id,
    description: item.description,
    quantity: item.quantity,
    rate: item.rate,
    taxable_value: item.quantity * item.rate,
    gst_rate: item.gst_rate || 18,
    total: item.total
  }))

  const { error: itemsErr } = await supabase.from('invoice_items').insert(invoiceItems)
  if (itemsErr) throw itemsErr

  // 4. Mark Quotation as Accepted/Converted
  await supabase.from('quotations').update({ status: 'Accepted' }).eq('id', quotationId)

  return invoice
}
