import { forwardRef } from "react";
import type { Sale, SaleItem } from "@shared/schema";
import { useLanguage } from "@/lib/language-context";

interface InvoiceTemplateProps {
  sale: Sale;
  items: SaleItem[];
  shopName?: string;
  shopAddress?: string;
  shopPhone?: string;
}

export const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceTemplateProps>(
  ({ sale, items, shopName = "Shwipea Store", shopAddress, shopPhone }, ref) => {
    const { t, language } = useLanguage();
    const currencySymbol = language === "bn" ? "৳" : "$";

    const formatPrice = (price: number) => {
      return `${currencySymbol}${price.toFixed(2)}`;
    };

    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString(language === "bn" ? "bn-BD" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    return (
      <div
        ref={ref}
        className="invoice-template bg-white text-black p-4 font-mono text-sm"
        style={{ width: "80mm", maxWidth: "80mm" }}
      >
        <style>
          {`
            @media print {
              @page {
                size: 80mm auto;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
              }
              .invoice-template {
                width: 80mm !important;
                max-width: 80mm !important;
                padding: 8mm 4mm !important;
                font-size: 12px !important;
                background: white !important;
                color: black !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}
        </style>

        <div className="text-center mb-4">
          <h1 className="text-lg font-bold">{shopName}</h1>
          {shopAddress && <p className="text-xs">{shopAddress}</p>}
          {shopPhone && <p className="text-xs">Tel: {shopPhone}</p>}
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        <div className="flex justify-between text-xs mb-2">
          <span>{t("invoice")}: #{sale.invoice_no}</span>
          <span>{formatDate(sale.date)}</span>
        </div>
        
        {sale.customer_name !== "Walk-in Customer" && (
          <div className="text-xs mb-2">
            {t("customerName")}: {sale.customer_name}
          </div>
        )}

        <div className="border-t border-dashed border-gray-400 my-2" />

        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-300">
              <th className="text-left py-1">{t("name")}</th>
              <th className="text-center py-1">{t("quantity")}</th>
              <th className="text-right py-1">{t("total")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index} className="border-b border-gray-200">
                <td className="py-1 pr-2 max-w-[120px] truncate">
                  {item.product_name}
                </td>
                <td className="text-center py-1">
                  {item.quantity} x {formatPrice(item.unit_price)}
                </td>
                <td className="text-right py-1">{formatPrice(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-gray-400 my-2" />

        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span>{t("subtotal")}:</span>
            <span>{formatPrice(sale.subtotal)}</span>
          </div>
          {sale.discount > 0 && (
            <div className="flex justify-between">
              <span>{t("discount")}:</span>
              <span>-{formatPrice(sale.discount)}</span>
            </div>
          )}
          {sale.tax > 0 && (
            <div className="flex justify-between">
              <span>{t("tax")}:</span>
              <span>{formatPrice(sale.tax)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base pt-1 border-t border-gray-300">
            <span>{t("grandTotal")}:</span>
            <span>{formatPrice(sale.grand_total)}</span>
          </div>
          <div className="flex justify-between text-xs pt-1">
            <span>{t("paymentMethod")}:</span>
            <span className="capitalize">{t(sale.payment_method as any)}</span>
          </div>
          {sale.due_amount > 0 && (
            <div className="flex justify-between text-xs text-red-600">
              <span>Due:</span>
              <span>{formatPrice(sale.due_amount)}</span>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-gray-400 my-4" />

        <div className="text-center text-xs">
          <p className="font-medium">Thank you for your purchase!</p>
          <p className="text-gray-500 mt-1">Please visit again</p>
        </div>
      </div>
    );
  }
);

InvoiceTemplate.displayName = "InvoiceTemplate";

export function generateWhatsAppLink(sale: Sale, items: SaleItem[], shopName = "Shwipea Store"): string {
  const currencySymbol = "$";
  
  let message = `*${shopName}*\n`;
  message += `Invoice #${sale.invoice_no}\n`;
  message += `Date: ${new Date(sale.date).toLocaleDateString()}\n\n`;
  
  message += `*Items:*\n`;
  items.forEach((item) => {
    message += `${item.product_name} x${item.quantity} = ${currencySymbol}${item.total.toFixed(2)}\n`;
  });
  
  message += `\n*Subtotal:* ${currencySymbol}${sale.subtotal.toFixed(2)}`;
  if (sale.discount > 0) {
    message += `\n*Discount:* -${currencySymbol}${sale.discount.toFixed(2)}`;
  }
  if (sale.tax > 0) {
    message += `\n*Tax:* ${currencySymbol}${sale.tax.toFixed(2)}`;
  }
  message += `\n*Total:* ${currencySymbol}${sale.grand_total.toFixed(2)}`;
  message += `\n*Payment:* ${sale.payment_method}`;
  
  if (sale.due_amount > 0) {
    message += `\n*Due:* ${currencySymbol}${sale.due_amount.toFixed(2)}`;
  }
  
  message += `\n\nThank you for your purchase!`;
  
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
