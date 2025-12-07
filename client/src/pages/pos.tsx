import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Minus, Trash2, Printer, MessageCircle, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Header } from "@/components/header";
import { BarcodeScanner } from "@/components/barcode-scanner";
import { InvoiceTemplate, generateWhatsAppLink } from "@/components/invoice-template";
import { POSSkeleton } from "@/components/skeleton-loaders";
import { useLanguage } from "@/lib/language-context";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Product, CartItem, Sale, SaleItem, PaymentMethod, paymentMethods } from "@shared/schema";

export default function POSPage() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const currencySymbol = language === "bn" ? "৳" : "$";
  const invoiceRef = useRef<HTMLDivElement>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [customerName, setCustomerName] = useState("");
  const [showCheckout, setShowCheckout] = useState(false);
  const [completedSale, setCompletedSale] = useState<{ sale: Sale; items: SaleItem[] } | null>(null);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const checkoutMutation = useMutation({
    mutationFn: async (data: { sale: Omit<Sale, "invoice_no">; items: Omit<SaleItem, "invoice_no">[] }) => {
      const response = await apiRequest("POST", "/api/sales", data);
      return response.json();
    },
    onSuccess: (data) => {
      setCompletedSale(data);
      setCart([]);
      setDiscount(0);
      setTax(0);
      setCustomerName("");
      setShowCheckout(false);
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sales"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      toast({
        title: t("success"),
        description: `Invoice #${data.sale.invoice_no} created successfully`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.sku === product.sku);
      if (existing) {
        if (existing.quantity >= product.stock_qty) {
          toast({
            title: t("error"),
            description: "Insufficient stock",
            variant: "destructive",
          });
          return prev;
        }
        return prev.map((item) =>
          item.sku === product.sku
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.unit_price }
            : item
        );
      }
      if (product.stock_qty < 1) {
        toast({
          title: t("error"),
          description: "Out of stock",
          variant: "destructive",
        });
        return prev;
      }
      return [
        ...prev,
        {
          sku: product.sku,
          name: product.name,
          quantity: 1,
          unit_price: product.sell_price,
          total: product.sell_price,
          stock_qty: product.stock_qty,
        },
      ];
    });
  }, [toast, t]);

  const handleBarcodeScan = useCallback((barcode: string) => {
    const product = products.find(
      (p) => p.barcode === barcode || p.sku === barcode
    );
    if (product) {
      addToCart(product);
      setSearchQuery("");
    } else {
      toast({
        title: t("error"),
        description: "Product not found",
        variant: "destructive",
      });
    }
  }, [products, addToCart, toast, t]);

  const updateQuantity = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.sku !== sku) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.stock_qty) {
            toast({
              title: t("error"),
              description: "Insufficient stock",
              variant: "destructive",
            });
            return item;
          }
          return { ...item, quantity: newQty, total: newQty * item.unit_price };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (sku: string) => {
    setCart((prev) => prev.filter((item) => item.sku !== sku));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const grandTotal = subtotal - discount + tax;

  const handleCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: t("error"),
        description: "Cart is empty",
        variant: "destructive",
      });
      return;
    }

    const saleData = {
      date: new Date().toISOString(),
      customer_name: customerName || "Walk-in Customer",
      subtotal,
      discount,
      tax,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      due_amount: paymentMethod === "credit" ? grandTotal : 0,
      created_by: user?.username || "",
    };

    const itemsData = cart.map((item) => ({
      sku: item.sku,
      product_name: item.name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: item.total,
    }));

    checkoutMutation.mutate({ sale: saleData, items: itemsData });
  };

  const handlePrint = () => {
    if (invoiceRef.current) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Invoice</title>
              <style>
                body { margin: 0; padding: 0; font-family: monospace; }
              </style>
            </head>
            <body>${invoiceRef.current.innerHTML}</body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const handleWhatsApp = () => {
    if (completedSale) {
      window.open(generateWhatsAppLink(completedSale.sale, completedSale.items), "_blank");
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <Header title={t("pos")} />
        <main className="flex-1 overflow-hidden p-6">
          <POSSkeleton />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <Header title={t("pos")} />
      <main className="flex-1 overflow-hidden p-6">
        <div className="flex h-full gap-6">
          <div className="flex-1 flex flex-col gap-4 min-w-0">
            <div className="flex gap-4">
              <div className="flex-1">
                <BarcodeScanner onScan={handleBarcodeScan} />
              </div>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("search")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-product-search"
                />
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredProducts.map((product) => (
                  <Card
                    key={product.sku}
                    className="cursor-pointer hover-elevate active-elevate-2"
                    onClick={() => addToCart(product)}
                    data-testid={`card-product-${product.sku}`}
                  >
                    <CardContent className="p-3">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="aspect-square w-full rounded-md object-cover mb-2"
                        />
                      ) : (
                        <div className="aspect-square w-full rounded-md bg-muted flex items-center justify-center mb-2">
                          <span className="text-2xl font-mono text-muted-foreground">
                            {product.name.charAt(0)}
                          </span>
                        </div>
                      )}
                      <h3 className="font-medium text-sm truncate">{product.name}</h3>
                      <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-semibold text-sm">
                          {currencySymbol}{product.sell_price.toFixed(2)}
                        </span>
                        <Badge
                          variant={product.stock_qty <= product.reorder_level ? "destructive" : "secondary"}
                          className="text-xs"
                        >
                          {product.stock_qty} {product.unit}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </div>

          <Card className="w-80 flex flex-col shrink-0">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg">{t("cart")}</CardTitle>
                {cart.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCart([])}
                    data-testid="button-clear-cart"
                  >
                    {t("clearCart")}
                  </Button>
                )}
              </div>
            </CardHeader>
            <Separator />
            <ScrollArea className="flex-1 p-4">
              {cart.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  {t("noData")}
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.sku}
                      className="flex items-start gap-3 p-2 rounded-md bg-muted/50"
                      data-testid={`cart-item-${item.sku}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {currencySymbol}{item.unit_price.toFixed(2)} x {item.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.sku, -1)}
                          data-testid={`button-decrease-${item.sku}`}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.sku, 1)}
                          data-testid={`button-increase-${item.sku}`}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => removeFromCart(item.sku)}
                          data-testid={`button-remove-${item.sku}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      <span className="font-medium text-sm w-16 text-right">
                        {currencySymbol}{item.total.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            <Separator />
            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{t("subtotal")}</span>
                  <span>{currencySymbol}{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm w-20">{t("discount")}</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="h-8"
                    data-testid="input-discount"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm w-20">{t("tax")}</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={tax}
                    onChange={(e) => setTax(Number(e.target.value))}
                    className="h-8"
                    data-testid="input-tax"
                  />
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>{t("grandTotal")}</span>
                  <span>{currencySymbol}{grandTotal.toFixed(2)}</span>
                </div>
              </div>
              <Button
                className="w-full"
                size="lg"
                disabled={cart.length === 0}
                onClick={() => setShowCheckout(true)}
                data-testid="button-checkout"
              >
                {t("checkout")}
              </Button>
            </div>
          </Card>
        </div>
      </main>

      <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("checkout")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("customerName")}</label>
              <Input
                placeholder={t("walkInCustomer")}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                data-testid="input-customer-name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("paymentMethod")}</label>
              <Select
                value={paymentMethod}
                onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
              >
                <SelectTrigger data-testid="select-payment-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method} value={method}>
                      {t(method as any)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="bg-muted p-4 rounded-md">
              <div className="flex justify-between text-lg font-bold">
                <span>{t("grandTotal")}</span>
                <span>{currencySymbol}{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCheckout(false)}>
              {t("cancel")}
            </Button>
            <Button
              onClick={handleCheckout}
              disabled={checkoutMutation.isPending}
              data-testid="button-confirm-checkout"
            >
              {checkoutMutation.isPending ? t("loading") : t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!completedSale} onOpenChange={() => setCompletedSale(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              {t("invoice")} #{completedSale?.sale.invoice_no}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCompletedSale(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {completedSale && (
              <InvoiceTemplate
                ref={invoiceRef}
                sale={completedSale.sale}
                items={completedSale.items}
              />
            )}
          </ScrollArea>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handlePrint} data-testid="button-print">
              <Printer className="h-4 w-4 mr-2" />
              {t("print")}
            </Button>
            <Button onClick={handleWhatsApp} data-testid="button-whatsapp">
              <MessageCircle className="h-4 w-4 mr-2" />
              {t("sendWhatsApp")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
