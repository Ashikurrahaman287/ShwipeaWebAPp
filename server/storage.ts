import {
  type User,
  type InsertUser,
  type Product,
  type InsertProduct,
  type Sale,
  type InsertSale,
  type SaleItem,
  type Expense,
  type InsertExpense,
  type Investor,
  type InsertInvestor,
  type Capital,
  type InsertCapital,
  type DashboardMetrics,
  type InvestorWithCapital,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { getSheetData, appendSheetData, updateSheetData, deleteSheetRow, ensureSheetsExist } from "./lib/sheets";
import { getCached, setCache, invalidatePattern } from "./lib/cache";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getProducts(): Promise<Product[]>;
  getProduct(sku: string): Promise<Product | undefined>;
  getProductByBarcode(barcode: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(sku: string, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(sku: string): Promise<void>;
  updateStock(sku: string, quantityChange: number): Promise<void>;
  
  getSales(): Promise<Sale[]>;
  getSale(invoiceNo: string): Promise<Sale | undefined>;
  createSale(sale: InsertSale, items: Omit<SaleItem, "invoice_no">[]): Promise<Sale>;
  getSaleItems(invoiceNo: string): Promise<SaleItem[]>;
  
  getExpenses(): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  
  getInvestors(): Promise<Investor[]>;
  getInvestorsWithCapital(): Promise<InvestorWithCapital[]>;
  createInvestor(investor: InsertInvestor): Promise<Investor>;
  deleteInvestor(id: string): Promise<void>;
  
  getCapital(): Promise<Capital[]>;
  getCapitalByInvestor(investorId: string): Promise<Capital[]>;
  createCapital(capital: InsertCapital): Promise<Capital>;
  
  getDashboardMetrics(): Promise<DashboardMetrics>;
  
  seedUsers(): Promise<void>;
  initialize(): Promise<void>;
}

export class SheetsStorage implements IStorage {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await ensureSheetsExist();
    await this.seedUsers();
    this.initialized = true;
  }

  async seedUsers(): Promise<void> {
    const users = await this.getAllUsers();

    const adminPassword = "Admin@shwipea2872004$Ashik#12345678#2872004#";
    const modPassword = "Shezan#vai#2025#";

    const adminExists = users.some(u => u.username.toLowerCase() === "admin@shwipea.com");
    const modExists = users.some(u => u.username.toLowerCase() === "moderator@shwipea.com");

    if (!adminExists) {
      const adminHash = await bcrypt.hash(adminPassword, 10);
      await this.createUser({
        username: "admin@shwipea.com",
        password_hash: adminHash,
        role: "admin",
      });
    }

    if (!modExists) {
      const modHash = await bcrypt.hash(modPassword, 10);
      await this.createUser({
        username: "moderator@shwipea.com", 
        password_hash: modHash,
        role: "moderator",
      });
    }
  }

  private async getAllUsers(): Promise<User[]> {
    const cached = getCached<User[]>("users");
    if (cached) return cached;

    const data = await getSheetData("Users!A2:E");
    const users = data.map((row) => ({
      id: row[0],
      username: row[1],
      password_hash: row[2],
      role: row[3] as "admin" | "moderator",
      created_at: row[4],
    }));
    
    setCache("users", users);
    return users;
  }

  async getUser(id: string): Promise<User | undefined> {
    const users = await this.getAllUsers();
    return users.find((u) => u.id === id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const users = await this.getAllUsers();
    return users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const created_at = new Date().toISOString();
    const user: User = { ...insertUser, id, created_at };
    
    await appendSheetData("Users!A:E", [
      [user.id, user.username, user.password_hash, user.role, user.created_at],
    ]);
    
    invalidatePattern("users");
    return user;
  }

  async getProducts(): Promise<Product[]> {
    const cached = getCached<Product[]>("products");
    if (cached) return cached;

    const data = await getSheetData("Products!A2:K");
    const products = data.map((row) => ({
      sku: row[0] || "",
      name: row[1] || "",
      category: row[2] || "",
      brand: row[3] || "",
      buy_price: parseFloat(row[4]) || 0,
      sell_price: parseFloat(row[5]) || 0,
      stock_qty: parseInt(row[6]) || 0,
      reorder_level: parseInt(row[7]) || 10,
      unit: row[8] || "pcs",
      image_url: row[9] || "",
      barcode: row[10] || "",
    }));
    
    setCache("products", products, 60);
    return products;
  }

  async getProduct(sku: string): Promise<Product | undefined> {
    const products = await this.getProducts();
    return products.find((p) => p.sku === sku);
  }

  async getProductByBarcode(barcode: string): Promise<Product | undefined> {
    if (!barcode) return undefined;
    const products = await this.getProducts();
    return products.find((p) => p.barcode === barcode);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    await appendSheetData("Products!A:K", [
      [
        product.sku,
        product.name,
        product.category || "",
        product.brand || "",
        product.buy_price,
        product.sell_price,
        product.stock_qty,
        product.reorder_level || 10,
        product.unit || "pcs",
        product.image_url || "",
        product.barcode || "",
      ],
    ]);
    
    invalidatePattern("products");
    return product;
  }

  async updateProduct(sku: string, updates: Partial<InsertProduct>): Promise<Product> {
    const products = await this.getProducts();
    const index = products.findIndex((p) => p.sku === sku);
    if (index === -1) throw new Error("Product not found");

    const updated = { ...products[index], ...updates };
    const rowNum = index + 2;
    
    await updateSheetData(`Products!A${rowNum}:K${rowNum}`, [
      [
        updated.sku,
        updated.name,
        updated.category,
        updated.brand,
        updated.buy_price,
        updated.sell_price,
        updated.stock_qty,
        updated.reorder_level,
        updated.unit,
        updated.image_url,
        updated.barcode,
      ],
    ]);
    
    invalidatePattern("products");
    return updated;
  }

  async deleteProduct(sku: string): Promise<void> {
    const products = await this.getProducts();
    const index = products.findIndex((p) => p.sku === sku);
    if (index === -1) throw new Error("Product not found");
    
    await deleteSheetRow("Products", index + 1);
    invalidatePattern("products");
  }

  async updateStock(sku: string, quantityChange: number): Promise<void> {
    const product = await this.getProduct(sku);
    if (!product) throw new Error("Product not found");
    
    const newQty = product.stock_qty + quantityChange;
    await this.updateProduct(sku, { stock_qty: Math.max(0, newQty) });
  }

  async getSales(): Promise<Sale[]> {
    const cached = getCached<Sale[]>("sales");
    if (cached) return cached;

    const data = await getSheetData("Sales!A2:J");
    const sales = data.map((row) => ({
      invoice_no: row[0],
      date: row[1],
      customer_name: row[2] || "Walk-in Customer",
      subtotal: parseFloat(row[3]) || 0,
      discount: parseFloat(row[4]) || 0,
      tax: parseFloat(row[5]) || 0,
      grand_total: parseFloat(row[6]) || 0,
      payment_method: row[7] as "cash" | "card" | "upi" | "credit",
      due_amount: parseFloat(row[8]) || 0,
      created_by: row[9],
    }));
    
    setCache("sales", sales, 60);
    return sales;
  }

  async getSale(invoiceNo: string): Promise<Sale | undefined> {
    const sales = await this.getSales();
    return sales.find((s) => s.invoice_no === invoiceNo);
  }

  async createSale(
    saleData: InsertSale,
    items: Omit<SaleItem, "invoice_no">[]
  ): Promise<Sale> {
    const invoice_no = `INV-${Date.now()}`;
    const sale: Sale = { ...saleData, invoice_no };
    
    await appendSheetData("Sales!A:J", [
      [
        sale.invoice_no,
        sale.date,
        sale.customer_name,
        sale.subtotal,
        sale.discount,
        sale.tax,
        sale.grand_total,
        sale.payment_method,
        sale.due_amount,
        sale.created_by,
      ],
    ]);

    const saleItems = items.map((item) => [
      invoice_no,
      item.sku,
      item.product_name,
      item.quantity,
      item.unit_price,
      item.total,
    ]);
    
    if (saleItems.length > 0) {
      await appendSheetData("SaleItems!A:F", saleItems);
    }

    for (const item of items) {
      await this.updateStock(item.sku, -item.quantity);
    }
    
    invalidatePattern("sales");
    invalidatePattern("products");
    return sale;
  }

  async getSaleItems(invoiceNo: string): Promise<SaleItem[]> {
    const data = await getSheetData("SaleItems!A2:F");
    return data
      .filter((row) => row[0] === invoiceNo)
      .map((row) => ({
        invoice_no: row[0],
        sku: row[1],
        product_name: row[2],
        quantity: parseInt(row[3]) || 0,
        unit_price: parseFloat(row[4]) || 0,
        total: parseFloat(row[5]) || 0,
      }));
  }

  async getExpenses(): Promise<Expense[]> {
    const cached = getCached<Expense[]>("expenses");
    if (cached) return cached;

    const data = await getSheetData("Expenses!A2:F");
    const expenses = data.map((row) => ({
      id: row[0],
      date: row[1],
      category: row[2] as Expense["category"],
      description: row[3] || "",
      amount: parseFloat(row[4]) || 0,
      created_by: row[5],
    }));
    
    setCache("expenses", expenses, 60);
    return expenses;
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const id = randomUUID();
    const newExpense: Expense = { ...expense, id };
    
    await appendSheetData("Expenses!A:F", [
      [
        newExpense.id,
        newExpense.date,
        newExpense.category,
        newExpense.description,
        newExpense.amount,
        newExpense.created_by,
      ],
    ]);
    
    invalidatePattern("expenses");
    return newExpense;
  }

  async deleteExpense(id: string): Promise<void> {
    const expenses = await this.getExpenses();
    const index = expenses.findIndex((e) => e.id === id);
    if (index === -1) throw new Error("Expense not found");
    
    await deleteSheetRow("Expenses", index + 1);
    invalidatePattern("expenses");
  }

  async getInvestors(): Promise<Investor[]> {
    const cached = getCached<Investor[]>("investors");
    if (cached) return cached;

    const data = await getSheetData("Investors!A2:E");
    const investors = data.map((row) => ({
      id: row[0],
      name: row[1],
      phone: row[2] || "",
      email: row[3] || "",
      total_invested: parseFloat(row[4]) || 0,
    }));
    
    setCache("investors", investors, 60);
    return investors;
  }

  async getInvestorsWithCapital(): Promise<InvestorWithCapital[]> {
    const investors = await this.getInvestors();
    const capital = await this.getCapital();
    
    const totalInvested = investors.reduce((sum, inv) => sum + inv.total_invested, 0);
    
    return investors.map((investor) => ({
      ...investor,
      capitalEntries: capital.filter((c) => c.investor_id === investor.id),
      ownership_percentage: totalInvested > 0 
        ? (investor.total_invested / totalInvested) * 100 
        : 0,
    }));
  }

  async createInvestor(investor: InsertInvestor): Promise<Investor> {
    const id = randomUUID();
    const newInvestor: Investor = { ...investor, id, total_invested: 0 };
    
    await appendSheetData("Investors!A:E", [
      [newInvestor.id, newInvestor.name, newInvestor.phone, newInvestor.email || "", newInvestor.total_invested],
    ]);
    
    invalidatePattern("investors");
    return newInvestor;
  }

  async deleteInvestor(id: string): Promise<void> {
    const investors = await this.getInvestors();
    const index = investors.findIndex((i) => i.id === id);
    if (index === -1) throw new Error("Investor not found");
    
    await deleteSheetRow("Investors", index + 1);
    invalidatePattern("investors");
    invalidatePattern("capital");
  }

  async getCapital(): Promise<Capital[]> {
    const cached = getCached<Capital[]>("capital");
    if (cached) return cached;

    const data = await getSheetData("Capital!A2:F");
    const capital = data.map((row) => ({
      id: row[0],
      investor_id: row[1],
      date: row[2],
      amount: parseFloat(row[3]) || 0,
      type: row[4] as "deposit" | "withdraw",
      note: row[5] || "",
    }));
    
    setCache("capital", capital, 60);
    return capital;
  }

  async getCapitalByInvestor(investorId: string): Promise<Capital[]> {
    const capital = await this.getCapital();
    return capital.filter((c) => c.investor_id === investorId);
  }

  async createCapital(capital: InsertCapital): Promise<Capital> {
    const id = randomUUID();
    const newCapital: Capital = { ...capital, id };
    
    await appendSheetData("Capital!A:F", [
      [newCapital.id, newCapital.investor_id, newCapital.date, newCapital.amount, newCapital.type, newCapital.note],
    ]);

    const investors = await this.getInvestors();
    const investorIndex = investors.findIndex((i) => i.id === capital.investor_id);
    
    if (investorIndex !== -1) {
      const investor = investors[investorIndex];
      const change = capital.type === "deposit" ? capital.amount : -capital.amount;
      const newTotal = Math.max(0, investor.total_invested + change);
      
      await updateSheetData(`Investors!E${investorIndex + 2}`, [[newTotal]]);
    }
    
    invalidatePattern("capital");
    invalidatePattern("investors");
    return newCapital;
  }

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const cached = getCached<DashboardMetrics>("dashboard");
    if (cached) return cached;

    const [products, sales, expenses, saleItems] = await Promise.all([
      this.getProducts(),
      this.getSales(),
      this.getExpenses(),
      getSheetData("SaleItems!A2:F"),
    ]);

    const today = new Date().toISOString().split("T")[0];
    const todaySales = sales
      .filter((s) => s.date.startsWith(today))
      .reduce((sum, s) => sum + s.grand_total, 0);

    const totalSales = sales.reduce((sum, s) => sum + s.grand_total, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

    const productCostMap = new Map(products.map((p) => [p.sku, p.buy_price]));
    let totalCost = 0;
    const allSaleItems = saleItems.map((row) => ({
      sku: row[1],
      quantity: parseInt(row[3]) || 0,
    }));
    
    for (const item of allSaleItems) {
      const buyPrice = productCostMap.get(item.sku) || 0;
      totalCost += buyPrice * item.quantity;
    }

    const netProfit = totalSales - totalCost - totalExpenses;
    const cashFlow = totalSales - totalExpenses;
    const stockValue = products.reduce((sum, p) => sum + p.buy_price * p.stock_qty, 0);
    const lowStockCount = products.filter((p) => p.stock_qty <= p.reorder_level).length;

    const monthlyMap = new Map<string, { sales: number; expenses: number }>();
    for (const sale of sales) {
      const month = sale.date.substring(0, 7);
      const current = monthlyMap.get(month) || { sales: 0, expenses: 0 };
      current.sales += sale.grand_total;
      monthlyMap.set(month, current);
    }
    for (const expense of expenses) {
      const month = expense.date.substring(0, 7);
      const current = monthlyMap.get(month) || { sales: 0, expenses: 0 };
      current.expenses += expense.amount;
      monthlyMap.set(month, current);
    }

    const monthlyData = Array.from(monthlyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([month, data]) => ({
        month,
        sales: data.sales,
        expenses: data.expenses,
        profit: data.sales - data.expenses,
      }));

    const productSalesMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const row of saleItems) {
      const sku = row[1];
      const productName = row[2];
      const quantity = parseInt(row[3]) || 0;
      const total = parseFloat(row[5]) || 0;
      
      const current = productSalesMap.get(sku) || { name: productName, quantity: 0, revenue: 0 };
      current.quantity += quantity;
      current.revenue += total;
      productSalesMap.set(sku, current);
    }

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const metrics: DashboardMetrics = {
      totalSales,
      netProfit,
      cashFlow,
      stockValue,
      lowStockCount,
      todaySales,
      monthlyData,
      topProducts,
    };

    setCache("dashboard", metrics, 120);
    return metrics;
  }
}

export const storage = new SheetsStorage();
