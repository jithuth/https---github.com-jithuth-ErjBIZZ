-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ROLES & PERMISSIONS
-- Distinguishes between system roles and custom business roles
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID, -- NULL for global system roles
    name TEXT NOT NULL,
    permissions JSONB DEFAULT '{}'::jsonb,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(company_id, name)
);

-- Seed Standard Roles
INSERT INTO roles (name, permissions, is_system) VALUES 
('Super Admin', '{"all": true}', true),
('Admin', '{"manage_company": true, "manage_users": true, "manage_billing": true, "manage_inventory": true}', true),
('Accountant', '{"manage_billing": true, "view_reports": true}', true),
('Sales Executive', '{"manage_quotations": true, "manage_customers": true, "view_inventory": true}', true),
('Purchase Executive', '{"manage_purchases": true, "manage_vendors": true, "view_inventory": true}', true),
('Viewer', '{"view_reports": true, "view_inventory": true}', true);

-- 3. COMPANY & TENANCY
CREATE TABLE company_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    legal_name TEXT NOT NULL,
    brand_name TEXT,
    cin TEXT,
    gstin TEXT,
    pan TEXT,
    tan TEXT,
    iec_code TEXT,
    lut_details TEXT,
    address TEXT,
    state TEXT,
    state_code TEXT,
    country TEXT DEFAULT 'India',
    phone TEXT,
    email TEXT,
    website TEXT,
    bank_name TEXT,
    account_no TEXT,
    ifsc_code TEXT,
    swift_code TEXT,
    micr_code TEXT,
    upi_id TEXT,
    logo_url TEXT,
    signature_url TEXT,
    terms_conditions TEXT,
    footer_notes TEXT,
    default_currency TEXT DEFAULT 'INR',
    default_tax_mode TEXT DEFAULT 'GST',
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. USER PROFILES
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role_id UUID REFERENCES roles(id),
    company_id UUID REFERENCES company_settings(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. MASTER DATA (Isolation: company_id)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    type TEXT CHECK (type IN ('Business', 'Individual', 'Foreign')),
    legal_name TEXT NOT NULL,
    contact_person TEXT,
    gstin TEXT,
    pan TEXT,
    address TEXT,
    shipping_address TEXT,
    state TEXT,
    state_code TEXT,
    country TEXT DEFAULT 'India',
    email TEXT,
    phone TEXT,
    whatsapp TEXT,
    currency TEXT DEFAULT 'INR',
    payment_terms TEXT,
    opening_balance DECIMAL(15,2) DEFAULT 0,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE vendors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    name TEXT NOT NULL,
    gstin TEXT,
    pan TEXT,
    address TEXT,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    type TEXT CHECK (type IN ('Indian', 'Foreign')),
    payment_terms TEXT,
    opening_balance DECIMAL(15,2) DEFAULT 0,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    type TEXT CHECK (type IN ('Goods', 'Service')),
    name TEXT NOT NULL,
    description TEXT,
    sku TEXT,
    hsn_sac TEXT,
    unit TEXT DEFAULT 'Units',
    selling_price DECIMAL(15,2) DEFAULT 0,
    purchase_price DECIMAL(15,2) DEFAULT 0,
    gst_rate INTEGER DEFAULT 18,
    cess_rate DECIMAL(5,2) DEFAULT 0,
    inventory_enabled BOOLEAN DEFAULT FALSE,
    opening_stock DECIMAL(15,2) DEFAULT 0,
    reorder_level DECIMAL(15,2) DEFAULT 0,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. DOCUMENT SEQUENCING
CREATE TABLE document_sequences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    type TEXT NOT NULL, -- 'quotation', 'invoice', 'proforma', 'purchase_order'
    prefix TEXT NOT NULL,
    year TEXT NOT NULL, -- e.g., '2026-27'
    last_number INTEGER DEFAULT 0,
    UNIQUE(company_id, type, year)
);

-- 7. TRANSACTIONS
CREATE TABLE quotations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    customer_id UUID REFERENCES customers(id),
    number TEXT NOT NULL,
    reference_no TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE,
    salesperson TEXT,
    currency TEXT DEFAULT 'INR',
    exchange_rate DECIMAL(15,6) DEFAULT 1,
    status TEXT CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected', 'Expired', 'Converted')) DEFAULT 'Draft',
    subtotal DECIMAL(15,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    total DECIMAL(15,2) DEFAULT 0,
    subject TEXT,
    terms_conditions TEXT,
    customer_notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(company_id, number)
);

CREATE TABLE quotation_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quotation_id UUID REFERENCES quotations(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    description TEXT,
    hsn_sac TEXT,
    quantity DECIMAL(15,2) DEFAULT 1,
    rate DECIMAL(15,2) DEFAULT 0,
    discount DECIMAL(15,2) DEFAULT 0,
    taxable_value DECIMAL(15,2) DEFAULT 0,
    gst_rate INTEGER DEFAULT 18,
    cgst DECIMAL(15,2) DEFAULT 0,
    sgst DECIMAL(15,2) DEFAULT 0,
    igst DECIMAL(15,2) DEFAULT 0,
    cess DECIMAL(15,2) DEFAULT 0,
    total DECIMAL(15,2) DEFAULT 0
);

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    customer_id UUID REFERENCES customers(id),
    number TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    type TEXT CHECK (type IN ('Tax Invoice', 'Proforma Invoice', 'Export Invoice')) DEFAULT 'Tax Invoice',
    currency TEXT DEFAULT 'INR',
    exchange_rate DECIMAL(15,6) DEFAULT 1,
    status TEXT CHECK (status IN ('Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Cancelled', 'Overdue')) DEFAULT 'Draft',
    subtotal DECIMAL(15,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    total DECIMAL(15,2) DEFAULT 0,
    balance_due DECIMAL(15,2) DEFAULT 0,
    terms_conditions TEXT,
    customer_notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(company_id, number)
);

CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    description TEXT,
    hsn_sac TEXT,
    quantity DECIMAL(15,2) DEFAULT 1,
    rate DECIMAL(15,2) DEFAULT 0,
    discount DECIMAL(15,2) DEFAULT 0,
    taxable_value DECIMAL(15,2) DEFAULT 0,
    gst_rate INTEGER DEFAULT 18,
    cgst DECIMAL(15,2) DEFAULT 0,
    sgst DECIMAL(15,2) DEFAULT 0,
    igst DECIMAL(15,2) DEFAULT 0,
    cess DECIMAL(15,2) DEFAULT 0,
    total DECIMAL(15,2) DEFAULT 0
);

-- 8. FINANCE & PAYMENTS
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    type TEXT CHECK (type IN ('Receipt', 'Payment')),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    customer_id UUID REFERENCES customers(id),
    vendor_id UUID REFERENCES vendors(id),
    amount DECIMAL(15,2) NOT NULL,
    mode TEXT NOT NULL,
    reference_no TEXT,
    tds_amount DECIMAL(15,2) DEFAULT 0,
    bank_charges DECIMAL(15,2) DEFAULT 0,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE payment_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payment_id UUID REFERENCES payments(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES invoices(id),
    amount DECIMAL(15,2) NOT NULL
);

CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    category TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount DECIMAL(15,2) NOT NULL,
    gst_amount DECIMAL(15,2) DEFAULT 0,
    vendor_id UUID REFERENCES vendors(id),
    description TEXT,
    attachment_url TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. AUDIT & ACTIVITY
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id) NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION get_user_company_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT company_id FROM public.profiles WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE FUNCTION check_item_access(doc_id UUID, table_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  comp_id UUID;
BEGIN
  comp_id := get_user_company_id();
  IF comp_id IS NULL THEN RETURN FALSE; END IF;
  
  IF table_name = 'quotations' THEN
    RETURN EXISTS (SELECT 1 FROM public.quotations WHERE id = doc_id AND company_id = comp_id);
  ELSIF table_name = 'invoices' THEN
    RETURN EXISTS (SELECT 1 FROM public.invoices WHERE id = doc_id AND company_id = comp_id);
  END IF;
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 11. ROW LEVEL SECURITY (RLS)
-- Enable RLS
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- 12. POLICIES

-- Roles Policies: Standardized
CREATE POLICY "Roles: System are public" ON roles FOR SELECT USING (company_id IS NULL);
CREATE POLICY "Roles: Company isolation" ON roles FOR ALL USING (company_id = get_user_company_id());

-- Profiles Policies: FIXED RECURSION
-- A user can always see and manage their own profile
CREATE POLICY "Profiles: Self access" ON profiles FOR ALL USING (id = auth.uid());
-- Admins can see their team members (bypasses recursion via get_user_company_id())
CREATE POLICY "Profiles: Admin view company team" ON profiles FOR SELECT USING (company_id = get_user_company_id());

-- Master Data Isolation: Standardized
CREATE POLICY "Customers: Company isolation" ON customers FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Vendors: Company isolation" ON vendors FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Products: Company isolation" ON products FOR ALL USING (company_id = get_user_company_id());

-- Transaction Isolation: Standardized
CREATE POLICY "Quotations: Company isolation" ON quotations FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Quotation Items: Company isolation" ON quotation_items FOR ALL USING (
    check_item_access(quotation_id, 'quotations')
);

CREATE POLICY "Invoices: Company isolation" ON invoices FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Invoice Items: Company isolation" ON invoice_items FOR ALL USING (
    check_item_access(invoice_id, 'invoices')
);

CREATE POLICY "Payments: Company isolation" ON payments FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Expenses: Company isolation" ON expenses FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Sequences: Company isolation" ON document_sequences FOR ALL USING (company_id = get_user_company_id());
CREATE POLICY "Audit: Company isolation" ON audit_logs FOR SELECT USING (company_id = get_user_company_id());

-- Company Settings: Onboarding & Management
-- Users can see their own company or companies they created
CREATE POLICY "Company: View own" ON company_settings FOR SELECT USING (
    id = get_user_company_id() OR created_by = auth.uid()
);
-- Allow authenticated users to create a company record (bootstrap)
CREATE POLICY "Company: Bootstrap" ON company_settings FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND (created_by = auth.uid() OR created_by IS NULL)
);
-- Only admins/owners can update company settings
CREATE POLICY "Company: Update own" ON company_settings FOR UPDATE USING (
    id = get_user_company_id() OR created_by = auth.uid()
);

-- 13. TRIGGERS

-- Drop existing triggers to avoid conflicts
DROP TRIGGER IF EXISTS update_company_updated_at ON company_settings;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
DROP TRIGGER IF EXISTS update_vendors_updated_at ON vendors;
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
DROP TRIGGER IF EXISTS update_quotations_updated_at ON quotations;
DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Updated At Triggers
CREATE TRIGGER update_company_updated_at BEFORE UPDATE ON company_settings FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_vendors_updated_at BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_quotations_updated_at BEFORE UPDATE ON quotations FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- New User Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    super_admin_role_id UUID;
BEGIN
    SELECT id INTO super_admin_role_id FROM public.roles WHERE name = 'Super Admin' AND company_id IS NULL;

    INSERT INTO public.profiles (id, email, full_name, role_id)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name', super_admin_role_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_company ON products(company_id);
CREATE INDEX IF NOT EXISTS idx_customers_company ON customers(company_id);
CREATE INDEX IF NOT EXISTS idx_quotations_company ON quotations(company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_company ON invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_profiles_company ON profiles(company_id);

-- 14. SCHEMA ALTERATIONS (Incremental Changes)
-- Add logo_url to customers
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='logo_url') THEN
    ALTER TABLE customers ADD COLUMN logo_url TEXT;
  END IF;
END $$;

-- Standardize Quotation/Invoice Fields (Professional Documents)
DO $$ 
BEGIN 
  -- Quotations
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='expiry_date') THEN
    ALTER TABLE quotations ADD COLUMN expiry_date DATE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='reference_no') THEN
    ALTER TABLE quotations ADD COLUMN reference_no TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='salesperson') THEN
    ALTER TABLE quotations ADD COLUMN salesperson TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='quotations' AND column_name='subject') THEN
    ALTER TABLE quotations ADD COLUMN subject TEXT;
  END IF;
  
  -- Bank Details (Company Settings)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_settings' AND column_name='swift_code') THEN
    ALTER TABLE company_settings ADD COLUMN swift_code TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='company_settings' AND column_name='micr_code') THEN
    ALTER TABLE company_settings ADD COLUMN micr_code TEXT;
  END IF;
END $$;

-- 15. JOB MANAGEMENT
CREATE TABLE IF NOT EXISTS job_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID REFERENCES company_settings(id),
    customer_id UUID REFERENCES customers(id),
    quotation_id UUID REFERENCES quotations(id),
    number TEXT NOT NULL,
    date DATE DEFAULT CURRENT_DATE,
    expected_completion DATE,
    status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Cancelled')),
    priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    description TEXT,
    internal_notes TEXT,
    assigned_to UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(company_id, number)
);

CREATE TABLE IF NOT EXISTS job_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    description TEXT,
    quantity DECIMAL(15,2) NOT NULL,
    unit TEXT,
    status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Done')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS for Job Orders
ALTER TABLE job_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company job orders" ON job_orders
    FOR SELECT USING (company_id = get_user_company_id());

CREATE POLICY "Users can manage their company job orders" ON job_orders
    FOR ALL USING (company_id = get_user_company_id());

CREATE POLICY "Users can manage job order items" ON job_order_items
    FOR ALL USING (EXISTS (
        SELECT 1 FROM job_orders 
        WHERE job_orders.id = job_order_items.job_order_id 
        AND job_orders.company_id = get_user_company_id()
    ));

ON CONFLICT DO NOTHING;

    -- 16. ADVANCED WORKFLOW & BUDGETING
    CREATE TABLE IF NOT EXISTS job_order_budgets (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        estimated_cost DECIMAL(15,2) NOT NULL,
        actual_cost DECIMAL(15,2) DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_order_approvals (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        stage TEXT NOT NULL, -- 'Director', 'Finance', 'R&D'
        approver_id UUID REFERENCES profiles(id),
        status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
        comments TEXT,
        due_date DATE,
        action_date TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_order_comments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        user_id UUID REFERENCES profiles(id),
        content TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_order_attachments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        user_id UUID REFERENCES profiles(id),
        file_name TEXT NOT NULL,
        file_url TEXT NOT NULL,
        file_type TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Alter job_orders for extended workflow
    DO $$ 
    BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='job_orders' AND column_name='budget_enabled') THEN
        ALTER TABLE job_orders ADD COLUMN budget_enabled BOOLEAN DEFAULT FALSE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='job_orders' AND column_name='budget_approved') THEN
        ALTER TABLE job_orders ADD COLUMN budget_approved BOOLEAN DEFAULT FALSE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='job_orders' AND column_name='selling_price') THEN
        ALTER TABLE job_orders ADD COLUMN selling_price DECIMAL(15,2);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='job_orders' AND column_name='workflow_stage') THEN
        ALTER TABLE job_orders ADD COLUMN workflow_stage TEXT DEFAULT 'Draft';
    END IF;
    END $$;

    -- Alter quotations for won/non-won status
    DO $$ 
    BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'quotation_status') THEN
        -- Existing status logic in schema might need update or check
    END IF;
    -- Add specific statuses to quotations if not already covered by constraints
    END $$;

    -- Enable RLS for new tables
    ALTER TABLE job_order_budgets ENABLE ROW LEVEL SECURITY;
    ALTER TABLE job_order_approvals ENABLE ROW LEVEL SECURITY;
    ALTER TABLE job_order_comments ENABLE ROW LEVEL SECURITY;
    ALTER TABLE job_order_attachments ENABLE ROW LEVEL SECURITY;

    CREATE TABLE IF NOT EXISTS cost_codes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        company_id UUID REFERENCES company_settings(id),
        code TEXT NOT NULL,
        description TEXT,
        category TEXT CHECK (category IN ('Labor', 'Material', 'Overhead', 'Service', 'Other')),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(company_id, code)
    );

    ALTER TABLE cost_codes ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Users can manage their company cost codes" ON cost_codes;
    CREATE POLICY "Users can manage their company cost codes" ON cost_codes FOR ALL USING (company_id = get_user_company_id());

    -- Add cost_code_id to budgets
    DO $$ 
    BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='job_order_budgets' AND column_name='cost_code_id') THEN
        ALTER TABLE job_order_budgets ADD COLUMN cost_code_id UUID REFERENCES cost_codes(id);
    END IF;
    END $$;

    DROP POLICY IF EXISTS "Users can manage budgets" ON job_order_budgets;
    CREATE POLICY "Users can manage budgets" ON job_order_budgets
        FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_budgets.job_order_id AND company_id = get_user_company_id()));

    DROP POLICY IF EXISTS "Users can manage approvals" ON job_order_approvals;
    CREATE POLICY "Users can manage approvals" ON job_order_approvals
        FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_approvals.job_order_id AND company_id = get_user_company_id()));

    DROP POLICY IF EXISTS "Users can manage comments" ON job_order_comments;
    CREATE POLICY "Users can manage comments" ON job_order_comments
        FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_comments.job_order_id AND company_id = get_user_company_id()));

    DROP POLICY IF EXISTS "Users can manage attachments" ON job_order_attachments;
    CREATE POLICY "Users can manage attachments" ON job_order_attachments
        FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_attachments.job_order_id AND company_id = get_user_company_id()));

    -- 17. EXPENSES & TIMESHEETS
    CREATE TABLE IF NOT EXISTS job_order_expenses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        cost_code_id UUID REFERENCES cost_codes(id),
        description TEXT NOT NULL,
        amount DECIMAL(15,2) NOT NULL,
        expense_date DATE DEFAULT CURRENT_DATE,
        user_id UUID REFERENCES profiles(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_order_timesheets (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
        user_id UUID REFERENCES profiles(id),
        cost_code_id UUID REFERENCES cost_codes(id),
        hours DECIMAL(5,2) NOT NULL,
        hourly_rate DECIMAL(15,2) NOT NULL,
        description TEXT,
        work_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE job_order_expenses ENABLE ROW LEVEL SECURITY;
    ALTER TABLE job_order_timesheets ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can manage expenses" ON job_order_expenses;
    CREATE POLICY "Users can manage expenses" ON job_order_expenses FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_expenses.job_order_id AND company_id = get_user_company_id()));

    DROP POLICY IF EXISTS "Users can manage timesheets" ON job_order_timesheets;
    CREATE POLICY "Users can manage timesheets" ON job_order_timesheets FOR ALL USING (EXISTS (SELECT 1 FROM job_orders WHERE id = job_order_timesheets.job_order_id AND company_id = get_user_company_id()));
