import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  loginSchema,
  insertProductSchema,
  insertExpenseSchema,
  insertInvestorSchema,
  insertCapitalSchema,
  insertSaleSchema,
  saleItemSchema,
} from "@shared/schema";
import { z } from "zod";

const JWT_SECRET = process.env.SESSION_SECRET || "shwipea-secret-key-2024";

interface AuthRequest extends Request {
  user?: { id: string; username: string; role: string };
}

function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; username: string; role: string };
    req.user = decoded;
    next();
  } catch {
    return res.status(403).json({ error: "Invalid token" });
  }
}

function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied" });
    }
    next();
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await storage.initialize();

  app.post("/api/auth/login", async (req, res) => {
    try {
      const credentials = loginSchema.parse(req.body);
      const user = await storage.getUserByUsername(credentials.username);
      
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(credentials.password, user.password_hash);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      const { password_hash, ...userWithoutPassword } = user;
      res.json({ token, user: userWithoutPassword });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const { password_hash, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  app.get("/api/products", authenticateToken, async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      console.error("Get products error:", error);
      res.status(500).json({ error: "Failed to get products" });
    }
  });

  app.get("/api/products/barcode/:barcode", authenticateToken, async (req, res) => {
    try {
      const product = await storage.getProductByBarcode(req.params.barcode);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to get product" });
    }
  });

  app.get("/api/products/:sku", authenticateToken, async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.sku);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to get product" });
    }
  });

  app.post("/api/products", authenticateToken, requireRole("admin", "moderator"), async (req, res) => {
    try {
      const product = insertProductSchema.parse(req.body);
      const existing = await storage.getProduct(product.sku);
      if (existing) {
        return res.status(400).json({ error: "Product with this SKU already exists" });
      }
      const created = await storage.createProduct(product);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create product error:", error);
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.put("/api/products/:sku", authenticateToken, requireRole("admin", "moderator"), async (req, res) => {
    try {
      const updates = insertProductSchema.partial().parse(req.body);
      const updated = await storage.updateProduct(req.params.sku, updates);
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Update product error:", error);
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/products/:sku", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      await storage.deleteProduct(req.params.sku);
      res.status(204).send();
    } catch (error) {
      console.error("Delete product error:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  app.get("/api/sales", authenticateToken, async (req, res) => {
    try {
      const sales = await storage.getSales();
      res.json(sales);
    } catch (error) {
      console.error("Get sales error:", error);
      res.status(500).json({ error: "Failed to get sales" });
    }
  });

  app.get("/api/sales/:invoiceNo", authenticateToken, async (req, res) => {
    try {
      const sale = await storage.getSale(req.params.invoiceNo);
      if (!sale) {
        return res.status(404).json({ error: "Sale not found" });
      }
      const items = await storage.getSaleItems(req.params.invoiceNo);
      res.json({ ...sale, items });
    } catch (error) {
      res.status(500).json({ error: "Failed to get sale" });
    }
  });

  const createSaleSchema = z.object({
    sale: insertSaleSchema,
    items: z.array(saleItemSchema.omit({ invoice_no: true })),
  });

  app.post("/api/sales", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { sale, items } = createSaleSchema.parse(req.body);
      const saleWithUser = { ...sale, created_by: req.user!.username };
      const created = await storage.createSale(saleWithUser, items);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create sale error:", error);
      res.status(500).json({ error: "Failed to create sale" });
    }
  });

  app.get("/api/expenses", authenticateToken, async (req, res) => {
    try {
      const expenses = await storage.getExpenses();
      res.json(expenses);
    } catch (error) {
      console.error("Get expenses error:", error);
      res.status(500).json({ error: "Failed to get expenses" });
    }
  });

  app.post("/api/expenses", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const expense = insertExpenseSchema.parse({
        ...req.body,
        created_by: req.user!.username,
      });
      const created = await storage.createExpense(expense);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create expense error:", error);
      res.status(500).json({ error: "Failed to create expense" });
    }
  });

  app.delete("/api/expenses/:id", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      await storage.deleteExpense(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete expense error:", error);
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  app.get("/api/investors", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      const investors = await storage.getInvestorsWithCapital();
      res.json(investors);
    } catch (error) {
      console.error("Get investors error:", error);
      res.status(500).json({ error: "Failed to get investors" });
    }
  });

  app.post("/api/investors", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      const investor = insertInvestorSchema.parse(req.body);
      const created = await storage.createInvestor(investor);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create investor error:", error);
      res.status(500).json({ error: "Failed to create investor" });
    }
  });

  app.delete("/api/investors/:id", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      await storage.deleteInvestor(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete investor error:", error);
      res.status(500).json({ error: "Failed to delete investor" });
    }
  });

  app.get("/api/capital", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      const capital = await storage.getCapital();
      res.json(capital);
    } catch (error) {
      res.status(500).json({ error: "Failed to get capital" });
    }
  });

  app.post("/api/capital", authenticateToken, requireRole("admin"), async (req, res) => {
    try {
      const capital = insertCapitalSchema.parse(req.body);
      const created = await storage.createCapital(capital);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create capital error:", error);
      res.status(500).json({ error: "Failed to create capital" });
    }
  });

  app.get("/api/dashboard/metrics", authenticateToken, async (req, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Get dashboard metrics error:", error);
      res.status(500).json({ error: "Failed to get dashboard metrics" });
    }
  });

  return httpServer;
}
