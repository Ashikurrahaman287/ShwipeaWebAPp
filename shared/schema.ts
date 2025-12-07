import { z } from "zod";

export const userRoles = ["admin", "moderator"] as const;
export type UserRole = (typeof userRoles)[number];

export const userSchema = z.object({
  id: z.string(),
  username: z.string().email("Invalid email format"),
  password_hash: z.string(),
  role: z.enum(userRoles),
  created_at: z.string(),
});

export const insertUserSchema = userSchema.omit({ id: true, created_at: true });
export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;

export const productSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Product name is required"),
  category: z.string().default(""),
  brand: z.string().default(""),
  buy_price: z.number().min(0, "Buy price must be positive"),
  sell_price: z.number().min(0, "Sell price must be positive"),
  stock_qty: z.number().int().min(0, "Stock cannot be negative"),
  reorder_level: z.number().int().min(0).default(10),
  unit: z.string().default("pcs"),
  image_url: z.string().default(""),
  barcode: z.string().default(""),
});

export const insertProductSchema = productSchema;
export type Product = z.infer<typeof productSchema>;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export const paymentMethods = ["cash", "card", "upi", "credit"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const saleSchema = z.object({
  invoice_no: z.string(),
  date: z.string(),
  customer_name: z.string().default("Walk-in Customer"),
  subtotal: z.number().min(0),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  grand_total: z.number().min(0),
  payment_method: z.enum(paymentMethods),
  due_amount: z.number().min(0).default(0),
  created_by: z.string(),
});

export const insertSaleSchema = saleSchema.omit({ invoice_no: true });
export type Sale = z.infer<typeof saleSchema>;
export type InsertSale = z.infer<typeof insertSaleSchema>;

export const saleItemSchema = z.object({
  invoice_no: z.string(),
  sku: z.string(),
  product_name: z.string(),
  quantity: z.number().int().min(1),
  unit_price: z.number().min(0),
  total: z.number().min(0),
});

export type SaleItem = z.infer<typeof saleItemSchema>;

export const expenseCategories = [
  "tea",
  "electricity",
  "salary",
  "rent",
  "transport",
  "supplies",
  "maintenance",
  "other",
] as const;
export type ExpenseCategory = (typeof expenseCategories)[number];

export const expenseSchema = z.object({
  id: z.string(),
  date: z.string(),
  category: z.enum(expenseCategories),
  description: z.string().default(""),
  amount: z.number().min(0, "Amount must be positive"),
  created_by: z.string(),
});

export const insertExpenseSchema = expenseSchema.omit({ id: true });
export type Expense = z.infer<typeof expenseSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

export const investorSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "Investor name is required"),
  phone: z.string().default(""),
  email: z.string().email().optional().or(z.literal("")),
  total_invested: z.number().default(0),
});

export const insertInvestorSchema = investorSchema.omit({ id: true, total_invested: true });
export type Investor = z.infer<typeof investorSchema>;
export type InsertInvestor = z.infer<typeof insertInvestorSchema>;

export const capitalTypes = ["deposit", "withdraw"] as const;
export type CapitalType = (typeof capitalTypes)[number];

export const capitalSchema = z.object({
  id: z.string(),
  investor_id: z.string(),
  date: z.string(),
  amount: z.number().min(0),
  type: z.enum(capitalTypes),
  note: z.string().default(""),
});

export const insertCapitalSchema = capitalSchema.omit({ id: true });
export type Capital = z.infer<typeof capitalSchema>;
export type InsertCapital = z.infer<typeof insertCapitalSchema>;

export const loginSchema = z.object({
  username: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});
export type LoginCredentials = z.infer<typeof loginSchema>;

export interface CartItem {
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  total: number;
  stock_qty: number;
}

export interface DashboardMetrics {
  totalSales: number;
  netProfit: number;
  cashFlow: number;
  stockValue: number;
  lowStockCount: number;
  todaySales: number;
  monthlyData: {
    month: string;
    sales: number;
    expenses: number;
    profit: number;
  }[];
  topProducts: {
    name: string;
    quantity: number;
    revenue: number;
  }[];
}

export interface InvestorWithCapital extends Investor {
  capitalEntries: Capital[];
  ownership_percentage: number;
}

export const translations = {
  en: {
    dashboard: "Dashboard",
    pos: "Point of Sale",
    inventory: "Inventory",
    expenses: "Expenses",
    investors: "Investors",
    salesHistory: "Sales History",
    settings: "Settings",
    logout: "Logout",
    totalSales: "Total Sales",
    netProfit: "Net Profit",
    cashFlow: "Cash Flow",
    stockValue: "Stock Value",
    lowStock: "Low Stock",
    todaySales: "Today's Sales",
    addProduct: "Add Product",
    editProduct: "Edit Product",
    deleteProduct: "Delete Product",
    search: "Search",
    barcode: "Barcode",
    sku: "SKU",
    name: "Name",
    category: "Category",
    brand: "Brand",
    buyPrice: "Buy Price",
    sellPrice: "Sell Price",
    stock: "Stock",
    reorderLevel: "Reorder Level",
    unit: "Unit",
    actions: "Actions",
    addToCart: "Add to Cart",
    cart: "Cart",
    subtotal: "Subtotal",
    discount: "Discount",
    tax: "Tax",
    grandTotal: "Grand Total",
    checkout: "Checkout",
    clearCart: "Clear Cart",
    paymentMethod: "Payment Method",
    cash: "Cash",
    card: "Card",
    upi: "UPI",
    credit: "Credit",
    customerName: "Customer Name",
    walkInCustomer: "Walk-in Customer",
    invoice: "Invoice",
    print: "Print",
    sendWhatsApp: "Send via WhatsApp",
    date: "Date",
    description: "Description",
    amount: "Amount",
    addExpense: "Add Expense",
    investorName: "Investor Name",
    phone: "Phone",
    email: "Email",
    totalInvested: "Total Invested",
    addInvestor: "Add Investor",
    addCapital: "Add Capital",
    deposit: "Deposit",
    withdraw: "Withdraw",
    note: "Note",
    ownership: "Ownership",
    profitShare: "Profit Share",
    login: "Login",
    password: "Password",
    welcomeBack: "Welcome Back",
    signIn: "Sign In",
    monthlySalesVsExpenses: "Monthly Sales vs Expenses",
    topSellingProducts: "Top Selling Products",
    recentSales: "Recent Sales",
    quantity: "Quantity",
    total: "Total",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    loading: "Loading...",
    error: "Error",
    success: "Success",
    noData: "No data available",
    scanBarcode: "Scan Barcode",
    openCamera: "Open Camera",
    closeCamera: "Close Camera",
    all: "All",
    clearFilters: "Clear Filters",
    dueAmount: "Due Amount",
    createdBy: "Created By",
    items: "Items",
    fromDate: "From Date",
    toDate: "To Date",
  },
  bn: {
    dashboard: "ড্যাশবোর্ড",
    pos: "পয়েন্ট অফ সেল",
    inventory: "ইনভেন্টরি",
    expenses: "খরচ",
    investors: "বিনিয়োগকারী",
    salesHistory: "বিক্রয় ইতিহাস",
    settings: "সেটিংস",
    logout: "লগআউট",
    totalSales: "মোট বিক্রয়",
    netProfit: "নিট মুনাফা",
    cashFlow: "নগদ প্রবাহ",
    stockValue: "স্টক মূল্য",
    lowStock: "কম স্টক",
    todaySales: "আজকের বিক্রয়",
    addProduct: "পণ্য যোগ করুন",
    editProduct: "পণ্য সম্পাদনা",
    deleteProduct: "পণ্য মুছুন",
    search: "অনুসন্ধান",
    barcode: "বারকোড",
    sku: "এসকেইউ",
    name: "নাম",
    category: "ক্যাটাগরি",
    brand: "ব্র্যান্ড",
    buyPrice: "ক্রয় মূল্য",
    sellPrice: "বিক্রয় মূল্য",
    stock: "স্টক",
    reorderLevel: "রিঅর্ডার লেভেল",
    unit: "একক",
    actions: "অ্যাকশন",
    addToCart: "কার্টে যোগ করুন",
    cart: "কার্ট",
    subtotal: "সাবটোটাল",
    discount: "ছাড়",
    tax: "ট্যাক্স",
    grandTotal: "সর্বমোট",
    checkout: "চেকআউট",
    clearCart: "কার্ট খালি করুন",
    paymentMethod: "পেমেন্ট পদ্ধতি",
    cash: "নগদ",
    card: "কার্ড",
    upi: "ইউপিআই",
    credit: "বাকি",
    customerName: "গ্রাহকের নাম",
    walkInCustomer: "ওয়াক-ইন গ্রাহক",
    invoice: "চালান",
    print: "প্রিন্ট",
    sendWhatsApp: "হোয়াটসঅ্যাপে পাঠান",
    date: "তারিখ",
    description: "বিবরণ",
    amount: "পরিমাণ",
    addExpense: "খরচ যোগ করুন",
    investorName: "বিনিয়োগকারীর নাম",
    phone: "ফোন",
    email: "ইমেইল",
    totalInvested: "মোট বিনিয়োগ",
    addInvestor: "বিনিয়োগকারী যোগ করুন",
    addCapital: "মূলধন যোগ করুন",
    deposit: "জমা",
    withdraw: "উত্তোলন",
    note: "নোট",
    ownership: "মালিকানা",
    profitShare: "মুনাফা ভাগ",
    login: "লগইন",
    password: "পাসওয়ার্ড",
    welcomeBack: "স্বাগতম",
    signIn: "সাইন ইন",
    monthlySalesVsExpenses: "মাসিক বিক্রয় বনাম খরচ",
    topSellingProducts: "সেরা বিক্রিত পণ্য",
    recentSales: "সাম্প্রতিক বিক্রয়",
    quantity: "পরিমাণ",
    total: "মোট",
    save: "সংরক্ষণ",
    cancel: "বাতিল",
    confirm: "নিশ্চিত করুন",
    loading: "লোড হচ্ছে...",
    error: "ত্রুটি",
    success: "সফল",
    noData: "কোন তথ্য নেই",
    scanBarcode: "বারকোড স্ক্যান করুন",
    openCamera: "ক্যামেরা খুলুন",
    closeCamera: "ক্যামেরা বন্ধ করুন",
    all: "সব",
    clearFilters: "ফিল্টার মুছুন",
    dueAmount: "বকেয়া পরিমাণ",
    createdBy: "তৈরি করেছেন",
    items: "আইটেম",
    fromDate: "তারিখ থেকে",
    toDate: "তারিখ পর্যন্ত",
  },
} as const;

export type Language = keyof typeof translations;
export type TranslationKey = keyof typeof translations.en;
