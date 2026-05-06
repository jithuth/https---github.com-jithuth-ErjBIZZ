"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { 
  ChevronLeft, 
  Download, 
  Printer, 
  Mail, 
  Edit,
  CheckCircle2,
  Building2,
  FileText,
  Loader2,
  ClipboardList
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { numberToWords } from "@/lib/utils"
import { toast } from "sonner"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { format } from "date-fns"

export default function QuotationDetailsPage() {
  const { id } = useParams()
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [quote, setQuote] = useState<any>(null)
  const [company, setCompany] = useState<any>(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const { data: quoteData, error: quoteError } = await supabase
          .from('quotations')
          .select(`
            *,
            customers (*),
            quotation_items (*, products (*))
          `)
          .eq('id', id)
          .single()

        if (quoteError) throw quoteError
        setQuote(quoteData)

        const { data: compData } = await supabase
          .from('company_settings')
          .select('*')
          .eq('id', quoteData.company_id)
          .single()
        
        setCompany(compData)
      } catch (err: any) {
        toast.error(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  const [isConverting, setIsConverting] = useState(false)

  const handleConvertToJobOrder = async () => {
    if (!quote) return
    setIsConverting(true)
    try {
      // 1. Get next sequence number
      const currentYear = new Date().getFullYear().toString()
      const { data: seq } = await supabase
        .from('document_sequences')
        .select('*')
        .eq('company_id', quote.company_id)
        .eq('type', 'job_order')
        .eq('year', currentYear)
        .single()
      
      const nextNum = (seq?.last_number || 0) + 1
      const joNumber = `${seq?.prefix || 'JO-'}${String(nextNum).padStart(4, '0')}`

      // 2. Create Job Order
      const { data: jo, error: joErr } = await supabase
        .from('job_orders')
        .insert([{
          company_id: quote.company_id,
          customer_id: quote.customer_id,
          quotation_id: quote.id,
          number: joNumber,
          description: quote.subject || `Job for ${quote.number}`,
          status: 'Pending',
          workflow_stage: 'Director',
          selling_price: quote.total_amount,
          budget_enabled: true
        }])
        .select()
        .single()

      if (joErr) {
        console.error("Job Creation Error:", joErr)
        throw new Error(`Failed to create Job Order: ${joErr.message}`)
      }

      // 3. Create initial Approval record for Director
      const { error: appErr } = await supabase.from('job_order_approvals').insert({
        job_order_id: jo.id,
        stage: 'Director',
        status: 'Pending',
        due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      })
      if (appErr) {
        console.error("Approval Record Error:", appErr)
        throw new Error(`Failed to initialize workflow: ${appErr.message}`)
      }

      // 4. Copy items
      const joItems = quote.quotation_items.map((item: any) => ({
        job_order_id: jo.id,
        product_id: item.product_id,
        description: item.description,
        quantity: item.quantity,
        unit: item.products?.unit || 'pcs',
        status: 'Pending'
      }))

      const { error: itemErr } = await supabase.from('job_order_items').insert(joItems)
      if (itemErr) {
        console.error("Job Items Error:", itemErr)
        throw new Error(`Failed to copy line items: ${itemErr.message}`)
      }

      // 5. Update quotation status
      const { error: quoteErr } = await supabase
        .from('quotations')
        .update({ status: 'Converted' })
        .eq('id', quote.id)
      
      if (quoteErr) {
        console.error("Quotation Status Error:", quoteErr)
        throw new Error(`Failed to update quotation status: ${quoteErr.message}`)
      }

      // 6. Update document sequence
      await supabase
        .from('document_sequences')
        .update({ last_number: nextNum })
        .eq('company_id', quote.company_id)
        .eq('type', 'job_order')
        .eq('year', currentYear)

      toast.success(`Job Order ${joNumber} generated successfully!`)
      router.push(`/dashboard/jobs/${jo.id}`)
    } catch (err: any) {
      toast.error(err.message || "Failed to convert to Job Order")
      console.error(err)
    } finally {
      setIsConverting(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = async () => {
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const margin = 15
    let currentY = 15
    
    // helper to load image
    const loadImage = (url: string): Promise<HTMLImageElement | null> => {
      return new Promise((resolve) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.src = url
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
      })
    }

    // 0. Elegant Outer Border
    doc.setDrawColor(30, 58, 138)
    doc.setLineWidth(0.5)
    doc.rect(margin - 5, margin - 5, pageWidth - (margin * 2) + 10, pageHeight - (margin * 2) + 10)

    // 1. Header Section
    if (company?.logo_url) {
      const logoImg = await loadImage(company.logo_url)
      if (logoImg) {
        doc.addImage(logoImg, 'PNG', margin, currentY, 25, 25)
      }
    }

    doc.setFontSize(22)
    doc.setTextColor(30, 58, 138)
    doc.setFont("helvetica", "bold")
    doc.text(company?.legal_name || "ERJ GLOBAL CONNECT", margin + 30, currentY + 10)
    
    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.setFont("helvetica", "normal")
    doc.text("QUOTATION", pageWidth - margin, currentY + 10, { align: 'right' })
    
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    const companyInfo = [
      company?.address || "",
      `T: ${company?.phone || ""} | E: ${company?.email || ""}`,
      `GSTIN: ${company?.gstin || ""}`
    ].filter(Boolean)
    doc.text(companyInfo, margin + 30, currentY + 18)

    doc.setDrawColor(226, 232, 240)
    doc.line(margin, currentY + 30, pageWidth - margin, currentY + 30)
    currentY += 40

    // 2. Metadata Grid
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      body: [
        ["QUOTE NUMBER", quote.number, "IECODE", company?.iec_code || "-"],
        ["QUOTE DATE", format(new Date(quote.date), 'dd-MMM-yyyy'), "PAN", company?.pan || "-"],
        ["EXPIRY DATE", quote.expiry_date ? format(new Date(quote.expiry_date), 'dd-MMM-yyyy') : "N/A", "CURRENCY", quote.currency || "INR"]
      ],
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2, lineColor: [226, 232, 240] },
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 35 },
        1: { textColor: [30, 58, 138], fontStyle: 'bold', cellWidth: 55 },
        2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 35 },
        3: { cellWidth: 55 }
      }
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 3. Billing & Shipping
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['BILL TO', 'SHIP TO']],
      body: [[
        `${quote.customers?.legal_name}\n${quote.customers?.address || ""}\n${quote.customers?.state || ""}, ${quote.customers?.country || ""}\nGSTIN: ${quote.customers?.gstin || "N/A"}`,
        `${quote.customers?.legal_name}\n${quote.customers?.shipping_address || quote.customers?.address || ""}\n${quote.customers?.state || ""}, ${quote.customers?.country || ""}`
      ]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], fontSize: 9, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 4, minCellHeight: 20 },
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 4. Subject
    if (quote.subject) {
      doc.setFontSize(9)
      doc.setTextColor(30, 58, 138)
      doc.setFont("helvetica", "bold")
      doc.text("SUBJECT:", margin, currentY)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(0)
      doc.text(quote.subject, margin + 20, currentY)
      currentY += 8
    }

    // 5. Items Table
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['#', 'ITEM & DESCRIPTION', 'HSN', 'QTY', 'RATE', 'AMOUNT']],
      body: quote.quotation_items.map((item: any, i: number) => [
        (i + 1),
        `${item.description}${item.products?.brand ? '\nBrand: ' + item.products.brand : ''}`,
        item.hsn_sac || '-',
        `${item.quantity}\n${item.products?.unit || 'NOS'}`,
        item.rate.toLocaleString(),
        item.total.toLocaleString()
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 58, 138], fontSize: 8, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        2: { cellWidth: 20, halign: 'center' },
        3: { cellWidth: 20, halign: 'center' },
        4: { cellWidth: 30, halign: 'right' },
        5: { cellWidth: 35, halign: 'right' }
      },
      styles: { fontSize: 8, cellPadding: 3 }
    })

    currentY = (doc as any).lastAutoTable.finalY + 10

    // 6. Summary & Bank Details
    const totalsY = currentY
    doc.setFontSize(8)
    doc.setFont("helvetica", "bold")
    doc.text(`TOTAL IN WORDS: ${quote.currency} ${numberToWords(quote.total).toUpperCase()} ONLY`, margin, totalsY)
    
    // Totals Box
    doc.setDrawColor(226, 232, 240)
    doc.setFillColor(248, 250, 252)
    doc.rect(pageWidth - margin - 60, totalsY - 4, 60, 20, 'F')
    doc.rect(pageWidth - margin - 60, totalsY - 4, 60, 20, 'S')
    doc.setFontSize(8)
    doc.text("SUB TOTAL:", pageWidth - margin - 55, totalsY + 3)
    doc.text(quote.subtotal.toLocaleString(), pageWidth - margin - 5, totalsY + 3, { align: 'right' })
    doc.setFontSize(10)
    doc.text("TOTAL:", pageWidth - margin - 55, totalsY + 11)
    doc.text(`${quote.currency} ${quote.total.toLocaleString()}`, pageWidth - margin - 5, totalsY + 11, { align: 'right' })

    currentY += 25

    // 7. Bank & Terms
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      body: [[
        `TERMS & CONDITIONS:\n${quote.terms_conditions || "Standard terms apply."}`,
        `BANK DETAILS:\nAccount Name: ${company?.legal_name}\nBank: ${company?.bank_name}\nA/C No: ${company?.account_no}\nIFSC: ${company?.ifsc_code}`
      ]],
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 3 },
      columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 90 } }
    })

    // 8. Signature
    const finalY = pageHeight - 40
    if (company?.signature_url) {
      const sigImg = await loadImage(company.signature_url)
      if (sigImg) {
        doc.addImage(sigImg, 'PNG', pageWidth - margin - 60, finalY - 15, 40, 15)
      }
    }
    doc.setDrawColor(200)
    doc.line(pageWidth - margin - 70, finalY, pageWidth - margin, finalY)
    doc.setFontSize(8)
    doc.text("AUTHORIZED SIGNATORY", pageWidth - margin - 35, finalY + 5, { align: 'center' })

    doc.save(`Quotation_${quote.number}.pdf`)
    toast.success("Professional Quotation Exported")
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    )
  }

  if (!quote) return <div>Quotation not found.</div>

  return (
    <div className="space-y-6">
      {/* Action Bar - Hidden on Print */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Quotation {quote.number}</h1>
            <div className="text-muted-foreground flex items-center gap-2 mt-1">
              Status: 
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 border-none">
                {quote.status}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => router.push(`/dashboard/quotations/${id}/edit`)} className="gap-2">
            <Edit className="h-4 w-4" /> Edit
          </Button>
          <Button variant="outline" onClick={handleDownloadPDF} className="gap-2">
            <Download className="h-4 w-4" /> Download PDF
          </Button>
          <Button 
            className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg"
            onClick={handleConvertToJobOrder}
            disabled={isConverting || quote.status === 'Accepted'}
          >
            {isConverting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
            {quote.status === 'Accepted' ? 'Job In Progress' : 'Generate Job Order'}
          </Button>
          <Button variant="outline" onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg">
            <Mail className="h-4 w-4" /> Send Email
          </Button>
        </div>
      </div>

      {/* Professional Quotation Document */}
      <Card className="mx-auto max-w-[900px] border-none shadow-2xl overflow-hidden bg-white text-slate-900 print:shadow-none print:m-0 print:max-w-none relative">
        {/* Draft Watermark */}
        {quote.status === 'Draft' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">
            <span className="text-[200px] font-black text-slate-100/50 -rotate-45 uppercase select-none tracking-tighter">
              Draft
            </span>
          </div>
        )}
        
        <CardContent className="p-12 print:p-8 relative z-10">
          
          {/* Header Section */}
          <div className="flex justify-between items-start mb-10">
            <div className="flex gap-6 items-center">
              {company?.logo_url ? (
                <img src={company.logo_url} alt="Logo" className="h-24 w-24 object-contain" />
              ) : (
                <div className="h-24 w-24 bg-slate-100 flex items-center justify-center rounded-xl border-2 border-dashed border-slate-200">
                  <Building2 className="h-10 w-10 text-slate-400" />
                </div>
              )}
              <div className="space-y-1">
                <h2 className="text-2xl font-black uppercase text-slate-800 tracking-tighter leading-none">{company?.legal_name}</h2>
                <div className="text-sm text-slate-500 leading-relaxed font-medium">
                  {company?.address && <p>{company.address}</p>}
                  <p>{company?.state}, {company?.country} {company?.zip_code}</p>
                  <p>Ph: {company?.phone} | Email: {company?.email}</p>
                  {company?.gstin && <p className="font-bold text-slate-700 mt-1 uppercase">GSTIN: {company.gstin}</p>}
                </div>
              </div>
            </div>
            <div className="text-right">
              <h1 className="text-6xl font-black text-slate-200 uppercase tracking-tighter -mt-2">Quote</h1>
            </div>
          </div>

          <Separator className="bg-slate-200 mb-8" />

          {/* Metadata Block */}
          <div className="grid grid-cols-2 gap-12 mb-10">
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <div className="text-slate-400 font-semibold uppercase">Quote #</div>
              <div className="text-slate-800 font-bold">: {quote.number}</div>
              <div className="text-slate-400 font-semibold uppercase">Quote Date</div>
              <div className="text-slate-800">: {new Date(quote.date).toLocaleDateString()}</div>
              {quote.expiry_date && (
                <>
                  <div className="text-slate-400 font-semibold uppercase">Expiry Date</div>
                  <div className="text-slate-800">: {new Date(quote.expiry_date).toLocaleDateString()}</div>
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-y-2 text-sm text-right md:text-left">
              {company?.iec_code && (
                <>
                  <div className="text-slate-400 font-semibold uppercase">IECODE</div>
                  <div className="text-slate-800">: {company.iec_code}</div>
                </>
              )}
              {company?.pan && (
                <>
                  <div className="text-slate-400 font-semibold uppercase">PAN</div>
                  <div className="text-slate-800">: {company.pan}</div>
                </>
              )}
            </div>
          </div>

          {/* Billing/Shipping Block */}
          <div className="grid grid-cols-2 gap-12 mb-10 bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <div>
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-4 border-b border-slate-200 pb-2">Bill To</h3>
              <div className="text-sm space-y-1">
                <p className="text-lg font-black text-slate-800">{quote.customers?.legal_name}</p>
                <p className="text-slate-600 whitespace-pre-wrap">{quote.customers?.address}</p>
                <p className="text-slate-600">{quote.customers?.state}, {quote.customers?.country}</p>
                {quote.customers?.gstin && <p className="font-bold text-slate-700 pt-2 uppercase">GSTIN: {quote.customers.gstin}</p>}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest mb-4 border-b border-slate-200 pb-2">Ship To</h3>
              <div className="text-sm space-y-1">
                <p className="text-lg font-black text-slate-800">{quote.customers?.legal_name}</p>
                <p className="text-slate-600 whitespace-pre-wrap">{quote.customers?.shipping_address || quote.customers?.address}</p>
                <p className="text-slate-600">{quote.customers?.state}, {quote.customers?.country}</p>
              </div>
            </div>
          </div>

          {/* Subject Block */}
          {quote.subject && (
            <div className="mb-10 p-6 bg-emerald-50/50 border-l-4 border-emerald-500 rounded-r-2xl">
              <p className="text-sm font-black text-emerald-800 uppercase mb-1">Subject:</p>
              <p className="text-slate-700 italic font-medium">{quote.subject}</p>
            </div>
          )}

          {/* Intro Text */}
          <div className="mb-8 text-sm text-slate-600 leading-relaxed max-w-2xl">
            We are thankful to you for referring us and evincing interest in our products. We studied your requirement carefully. Please find here with our revised offer as per our management decision. we are glad to submit our offer.
          </div>

          {/* Items Table */}
          <div className="mb-10 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-800 text-white text-xs uppercase tracking-widest">
                  <th className="px-6 py-4 w-12 border-r border-slate-700/50">#</th>
                  <th className="px-6 py-4 border-r border-slate-700/50">Item & Description</th>
                  <th className="px-6 py-4 text-center w-32 border-r border-slate-700/50">HSN Code</th>
                  <th className="px-6 py-4 text-center w-24 border-r border-slate-700/50">Qty</th>
                  <th className="px-6 py-4 text-right w-32 border-r border-slate-700/50">Rate</th>
                  <th className="px-6 py-4 text-right w-36">Amount</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-slate-100">
                {quote.quotation_items?.map((item: any, index: number) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-slate-400 font-medium border-r border-slate-100">{index + 1}</td>
                    <td className="px-6 py-4 border-r border-slate-100">
                      <p className="font-black text-slate-800">{item.description}</p>
                      {item.products?.brand && <p className="text-xs text-slate-400 mt-0.5">Brand : {item.products.brand}</p>}
                    </td>
                    <td className="px-6 py-4 text-center font-mono text-slate-500 border-r border-slate-100">{item.hsn_sac || '-'}</td>
                    <td className="px-6 py-4 text-center border-r border-slate-100">
                      <p className="font-bold">{item.quantity.toLocaleString()}</p>
                      <p className="text-[10px] uppercase text-slate-400 font-black">{item.products?.unit || 'pcs'}</p>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-600 border-r border-slate-100">
                      {quote.currency === 'INR' ? '₹' : quote.currency} {item.rate.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right font-black text-slate-800">
                      {quote.currency === 'INR' ? '₹' : quote.currency} {item.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Word Value Block */}
          <div className="flex justify-between items-start mb-12">
            <div className="max-w-md space-y-4">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Total In Words</p>
                <p className="text-sm font-black italic text-slate-800 leading-tight underline decoration-emerald-500/30 underline-offset-4">
                  {quote.currency} {numberToWords(quote.total)} Only
                </p>
              </div>
              <div className="pt-2">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Total Quantity</p>
                <p className="text-sm font-bold text-slate-600">
                  {quote.quotation_items?.reduce((acc: any, i: any) => acc + i.quantity, 0).toLocaleString()} Items
                </p>
              </div>
            </div>
            
            <div className="w-72 bg-slate-50 rounded-2xl p-6 border border-slate-100 space-y-3">
              <div className="flex justify-between text-sm text-slate-500 font-medium">
                <span>Sub Total</span>
                <span>{quote.currency} {quote.subtotal.toLocaleString()}</span>
              </div>
              {quote.tax_amount > 0 && (
                <div className="flex justify-between text-sm text-slate-500 font-medium">
                  <span>Tax Amount</span>
                  <span>{quote.currency} {quote.tax_amount.toLocaleString()}</span>
                </div>
              )}
              <Separator className="bg-slate-200" />
              <div className="flex justify-between items-center pt-1">
                <span className="text-sm font-black uppercase tracking-widest text-slate-800">Total</span>
                <span className="text-2xl font-black text-emerald-600">{quote.currency} {quote.total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Terms & Bank Details Block */}
          <div className="grid grid-cols-2 gap-12 text-xs border-t border-slate-100 pt-8">
            <div className="space-y-4">
              <div>
                <h4 className="font-black text-slate-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                  <FileText className="h-3 w-3 text-emerald-500" /> Terms & Conditions
                </h4>
                <div className="text-slate-500 leading-relaxed whitespace-pre-wrap">
                  {quote.terms_conditions || "50% advance payment along with the Purchase Order, and the remaining 50% against the proof of shipment.\nDelivery Timeline: 4-7 weeks from the date of receipt of advance payment."}
                </div>
              </div>
              {quote.customer_notes && (
                <div>
                  <h4 className="font-black text-slate-800 uppercase tracking-widest mb-1">Customer Notes</h4>
                  <p className="text-slate-500 italic">{quote.customer_notes}</p>
                </div>
              )}
            </div>
            <div className="space-y-4 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
              <h4 className="font-black text-slate-800 uppercase tracking-widest mb-3 border-b border-slate-200 pb-2">Bank Details</h4>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                <span className="text-slate-400 font-bold uppercase">Account Name</span>
                <span className="text-slate-700 font-black truncate">: {company?.legal_name}</span>
                <span className="text-slate-400 font-bold uppercase">A/C Number</span>
                <span className="text-slate-700 font-black">: {company?.account_no || '-'}</span>
                <span className="text-slate-400 font-bold uppercase">Bank Name</span>
                <span className="text-slate-700 font-black">: {company?.bank_name || '-'}</span>
                <span className="text-slate-400 font-bold uppercase">IFSC Code</span>
                <span className="text-slate-700 font-black">: {company?.ifsc_code || '-'}</span>
                {company?.swift_code && (
                  <>
                    <span className="text-slate-400 font-bold uppercase">SWIFT Code</span>
                    <span className="text-slate-700 font-black">: {company.swift_code}</span>
                  </>
                )}
                {company?.upi_id && (
                  <>
                    <span className="text-slate-400 font-bold uppercase">UPI ID</span>
                    <span className="text-slate-700 font-black">: {company.upi_id}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Footer Signature Block */}
          <div className="mt-20 flex justify-end">
            <div className="text-center w-64 space-y-2">
              <div className="h-20 flex items-center justify-center border-b border-slate-200 mb-2">
                {company?.signature_url && <img src={company.signature_url} alt="Signature" className="h-16 object-contain" />}
              </div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Authorized Signatory</p>
              <p className="text-sm font-black text-slate-800">{company?.legal_name}</p>
            </div>
          </div>

        </CardContent>
      </Card>
    </div>
  )
}
