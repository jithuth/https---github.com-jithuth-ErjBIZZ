# IT Company Billing & Management System

A production-ready, mobile-responsive business billing, accounting, and export management web application designed for Indian registered IT companies.

## Features

- **Dashboard**: Real-time business insights, sales trends, and outstanding tracking.
- **GST Invoicing**: Professional GST-compliant tax invoices with automatic CGST/SGST/IGST calculations.
- **Export Management**: Foreign currency billing, LUT export support, and shipping details.
- **Customer & Vendor Master**: Centralized directory for all business contacts.
- **Inventory & Services**: Manage Goods and Services with HSN/SAC and SKU tracking.
- **Payments & Receipts**: Track cash flow, bank transfers, and foreign remittances.
- **GST Reporting**: Automated summaries for GSTR-1 and GSTR-3B filings.
- **Company Settings**: CIN, GSTIN, PAN, IEC Code, Bank details, and Branding.

## Tech Stack

- **Frontend**: Next.js (App Router), TypeScript
- **UI**: Tailwind CSS v4, shadcn/ui, Lucide Icons
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **State/Forms**: React Hook Form, Zod
- **Charts**: Recharts
- **PDF**: jsPDF (Logic included in UI placeholders)

## Getting Started

1. **Clone the repository** and install dependencies:
   ```bash
   npm install
   ```

2. **Supabase Setup**:
   - Create a new project on [Supabase](https://supabase.com).
   - Go to the **SQL Editor** and run the contents of `supabase/schema.sql`.
   - This will create all necessary tables, roles, and RLS policies.

3. **Environment Variables**:
   - Copy `.env.example` to `.env.local`.
   - Add your Supabase URL and API keys.

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Authentication**:
   - The app uses Supabase Auth.
   - Initial roles are seeded (Super Admin, Accountant, etc.).
   - Secure your routes via the included `middleware.ts`.

## Project Structure

- `src/app/(dashboard)`: Main application modules protected by auth.
- `src/components`: Reusable UI components and layout elements.
- `src/lib/supabase`: Supabase client configurations.
- `supabase/schema.sql`: Master database schema.

## Indian Compliance Details

The system handles:
- **Place of Supply**: Automatic switching between Intra-state and Inter-state taxes.
- **Export under LUT**: Zero-rated tax for export invoices.
- **HSN/SAC Tracking**: Mandatory for GST invoices.
- **Company Identity**: Includes CIN, PAN, TAN, and IEC Code fields.

---
Built with ❤️ for Indian IT Enterprises.
