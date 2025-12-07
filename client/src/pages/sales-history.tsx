import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Search, CalendarIcon, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/language-context";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import type { Sale, SaleItem, PaymentMethod, paymentMethods } from "@shared/schema";

interface SaleWithItems extends Sale {
  items: SaleItem[];
}

export default function SalesHistoryPage() {
  const { t, language } = useLanguage();
  const { token } = useAuth();
  const currencySymbol = language === "bn" ? "৳" : "$";

  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "all">("all");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const { data: sales = [], isLoading } = useQuery<Sale[]>({
    queryKey: ["/api/sales"],
  });

  const { data: saleDetails, isLoading: isLoadingDetails } = useQuery<SaleWithItems>({
    queryKey: ["/api/sales", selectedSale?.invoice_no],
    enabled: !!selectedSale,
  });

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const saleDate = new Date(sale.date);
      
      if (fromDate && saleDate < fromDate) return false;
      if (toDate) {
        const endOfDay = new Date(toDate);
        endOfDay.setHours(23, 59, 59, 999);
        if (saleDate > endOfDay) return false;
      }
      
      if (paymentFilter !== "all" && sale.payment_method !== paymentFilter) return false;
      
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          sale.invoice_no.toLowerCase().includes(query) ||
          sale.customer_name.toLowerCase().includes(query)
        );
      }
      
      return true;
    });
  }, [sales, fromDate, toDate, paymentFilter, searchQuery]);

  const getPaymentBadgeVariant = (method: PaymentMethod) => {
    switch (method) {
      case "cash":
        return "default";
      case "card":
        return "secondary";
      case "upi":
        return "outline";
      case "credit":
        return "destructive";
      default:
        return "default";
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setFromDate(undefined);
    setToDate(undefined);
    setPaymentFilter("all");
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <Skeleton className="h-9 flex-1" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-9 w-32" />
            </div>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>{t("salesHistory")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("search")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-sales"
              />
            </div>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-40 justify-start text-left font-normal",
                    !fromDate && "text-muted-foreground"
                  )}
                  data-testid="button-from-date"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {fromDate ? format(fromDate, "PP") : t("date")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={fromDate}
                  onSelect={setFromDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-40 justify-start text-left font-normal",
                    !toDate && "text-muted-foreground"
                  )}
                  data-testid="button-to-date"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {toDate ? format(toDate, "PP") : t("date")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={toDate}
                  onSelect={setToDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Select
              value={paymentFilter}
              onValueChange={(v) => setPaymentFilter(v as PaymentMethod | "all")}
            >
              <SelectTrigger className="w-32" data-testid="select-payment-filter">
                <SelectValue placeholder={t("paymentMethod")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("all")}</SelectItem>
                {(["cash", "card", "upi", "credit"] as const).map((method) => (
                  <SelectItem key={method} value={method}>
                    {t(method)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(searchQuery || fromDate || toDate || paymentFilter !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                data-testid="button-clear-filters"
              >
                <X className="h-4 w-4 mr-1" />
                {t("clearFilters")}
              </Button>
            )}
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead data-testid="th-invoice">{t("invoice")}</TableHead>
                  <TableHead data-testid="th-date">{t("date")}</TableHead>
                  <TableHead data-testid="th-customer">{t("customerName")}</TableHead>
                  <TableHead data-testid="th-total">{t("grandTotal")}</TableHead>
                  <TableHead data-testid="th-payment">{t("paymentMethod")}</TableHead>
                  <TableHead data-testid="th-due">{t("dueAmount")}</TableHead>
                  <TableHead className="text-right" data-testid="th-actions">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {t("noData")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSales.map((sale) => (
                    <TableRow
                      key={sale.invoice_no}
                      className="cursor-pointer hover-elevate"
                      onClick={() => setSelectedSale(sale)}
                      data-testid={`row-sale-${sale.invoice_no}`}
                    >
                      <TableCell className="font-mono font-medium" data-testid={`text-invoice-${sale.invoice_no}`}>
                        #{sale.invoice_no}
                      </TableCell>
                      <TableCell data-testid={`text-date-${sale.invoice_no}`}>
                        {format(new Date(sale.date), "PP p")}
                      </TableCell>
                      <TableCell data-testid={`text-customer-${sale.invoice_no}`}>
                        {sale.customer_name}
                      </TableCell>
                      <TableCell className="font-medium" data-testid={`text-total-${sale.invoice_no}`}>
                        {currencySymbol}{sale.grand_total.toFixed(2)}
                      </TableCell>
                      <TableCell data-testid={`text-payment-${sale.invoice_no}`}>
                        <Badge variant={getPaymentBadgeVariant(sale.payment_method)}>
                          {t(sale.payment_method)}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-due-${sale.invoice_no}`}>
                        {sale.due_amount > 0 ? (
                          <span className="text-destructive font-medium">
                            {currencySymbol}{sale.due_amount.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSale(sale);
                          }}
                          data-testid={`button-view-${sale.invoice_no}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="text-sm text-muted-foreground">
            {t("total")}: {filteredSales.length} {filteredSales.length === 1 ? "sale" : "sales"}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedSale} onOpenChange={() => setSelectedSale(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2">
              {t("invoice")} #{selectedSale?.invoice_no}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedSale(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          {isLoadingDetails ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : saleDetails ? (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">{t("date")}:</span>
                    <p className="font-medium">{format(new Date(saleDetails.date), "PPP p")}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{t("customerName")}:</span>
                    <p className="font-medium">{saleDetails.customer_name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{t("paymentMethod")}:</span>
                    <p>
                      <Badge variant={getPaymentBadgeVariant(saleDetails.payment_method)}>
                        {t(saleDetails.payment_method)}
                      </Badge>
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{t("createdBy")}:</span>
                    <p className="font-medium">{saleDetails.created_by}</p>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-3">{t("items")}</h4>
                  <div className="space-y-2">
                    {saleDetails.items?.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 rounded-md bg-muted/50"
                        data-testid={`dialog-item-${item.sku}`}
                      >
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.product_name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{item.sku}</p>
                        </div>
                        <div className="text-sm text-right">
                          <p className="text-muted-foreground">
                            {currencySymbol}{item.unit_price.toFixed(2)} x {item.quantity}
                          </p>
                          <p className="font-medium">{currencySymbol}{item.total.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>{t("subtotal")}</span>
                    <span>{currencySymbol}{saleDetails.subtotal.toFixed(2)}</span>
                  </div>
                  {saleDetails.discount > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t("discount")}</span>
                      <span>-{currencySymbol}{saleDetails.discount.toFixed(2)}</span>
                    </div>
                  )}
                  {saleDetails.tax > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>{t("tax")}</span>
                      <span>+{currencySymbol}{saleDetails.tax.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>{t("grandTotal")}</span>
                    <span>{currencySymbol}{saleDetails.grand_total.toFixed(2)}</span>
                  </div>
                  {saleDetails.due_amount > 0 && (
                    <div className="flex justify-between text-destructive font-medium">
                      <span>{t("dueAmount")}</span>
                      <span>{currencySymbol}{saleDetails.due_amount.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>
            </ScrollArea>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
