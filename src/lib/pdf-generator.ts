import jsPDF from "jspdf"
import "jspdf-autotable"

interface InvoiceData {
  number: string
  date: string
  customer: {
    legal_name: string
    address: string
    gstin: string
  }
  company: {
    legal_name: string
    address: string
    gstin: string
  }
  items: any[]
  totals: {
    taxable: number
    cgst: number
    sgst: number
    igst: number
    grandTotal: number
  }
}

export function generateInvoicePDF(data: InvoiceData) {
  const doc = new jsPDF() as any

  // Header
  doc.setFontSize(20)
  doc.setTextColor(16, 185, 129) // Emerald
  doc.text("TAX INVOICE", 14, 22)
  
  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(`Invoice #: ${data.number}`, 140, 20)
  doc.text(`Date: ${data.date}`, 140, 25)

  // Company Details (From)
  doc.setTextColor(0)
  doc.setFontSize(12)
  doc.text(data.company.legal_name, 14, 40)
  doc.setFontSize(9)
  doc.text(data.company.address, 14, 45, { maxWidth: 80 })
  doc.text(`GSTIN: ${data.company.gstin}`, 14, 55)

  // Customer Details (To)
  doc.setFontSize(12)
  doc.text("Bill To:", 120, 40)
  doc.text(data.customer.legal_name, 120, 45)
  doc.setFontSize(9)
  doc.text(data.customer.address, 120, 50, { maxWidth: 80 })
  doc.text(`GSTIN: ${data.customer.gstin}`, 120, 60)

  // Items Table
  doc.autoTable({
    startY: 70,
    head: [['Description', 'HSN/SAC', 'Qty', 'Rate', 'GST %', 'Total']],
    body: data.items.map(item => [
      item.description,
      item.hsn_sac || '-',
      item.quantity,
      item.rate.toLocaleString(),
      `${item.taxRate || item.gst_rate}%`,
      item.total.toLocaleString()
    ]),
    headStyles: { fillColor: [16, 185, 129] },
    alternateRowStyles: { fillColor: [245, 253, 250] },
  })

  const finalY = doc.lastAutoTable.finalY + 10

  // Totals
  doc.setFontSize(10)
  doc.text(`Taxable Value:`, 140, finalY)
  doc.text(`₹${data.totals.taxable.toLocaleString()}`, 180, finalY, { align: 'right' })
  
  doc.text(`CGST:`, 140, finalY + 5)
  doc.text(`₹${data.totals.cgst.toLocaleString()}`, 180, finalY + 5, { align: 'right' })
  
  doc.text(`SGST:`, 140, finalY + 10)
  doc.text(`₹${data.totals.sgst.toLocaleString()}`, 180, finalY + 10, { align: 'right' })
  
  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text(`Grand Total:`, 140, finalY + 20)
  doc.text(`₹${data.totals.grandTotal.toLocaleString()}`, 180, finalY + 20, { align: 'right' })

  // Footer
  doc.setFontSize(8)
  doc.setFont(undefined, 'normal')
  doc.text("Computer generated invoice. No signature required.", 14, 280)
  
  doc.save(`Invoice_${data.number}.pdf`)
}
