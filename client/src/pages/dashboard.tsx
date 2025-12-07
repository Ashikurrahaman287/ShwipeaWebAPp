import { useQuery } from "@tanstack/react-query";
import {
  DollarSign,
  TrendingUp,
  Wallet,
  Package,
  AlertTriangle,
  ShoppingBag,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/header";
import { MetricCard } from "@/components/metric-card";
import { DashboardSkeleton } from "@/components/skeleton-loaders";
import { useLanguage } from "@/lib/language-context";
import type { DashboardMetrics } from "@shared/schema";

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(271, 81%, 42%)",
  "hsl(43, 96%, 42%)",
  "hsl(9, 92%, 45%)",
];

export default function DashboardPage() {
  const { t, language } = useLanguage();
  const currencySymbol = language === "bn" ? "৳" : "$";

  const { data: metrics, isLoading, error } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard/metrics"],
  });

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <Header title={t("dashboard")} />
        <main className="flex-1 overflow-auto p-6">
          <DashboardSkeleton />
        </main>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="flex flex-col h-full">
        <Header title={t("dashboard")} />
        <main className="flex-1 overflow-auto p-6">
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <AlertTriangle className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">{t("error")}</p>
          </div>
        </main>
      </div>
    );
  }

  const formatCurrency = (value: number) => `${currencySymbol}${value.toLocaleString()}`;

  return (
    <div className="flex flex-col h-full">
      <Header title={t("dashboard")} />
      <main className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title={t("totalSales")}
              value={formatCurrency(metrics.totalSales)}
              icon={DollarSign}
              trend={{ value: 12.5, isPositive: true }}
            />
            <MetricCard
              title={t("netProfit")}
              value={formatCurrency(metrics.netProfit)}
              icon={TrendingUp}
              trend={{ value: 8.2, isPositive: true }}
            />
            <MetricCard
              title={t("cashFlow")}
              value={formatCurrency(metrics.cashFlow)}
              icon={Wallet}
            />
            <MetricCard
              title={t("stockValue")}
              value={formatCurrency(metrics.stockValue)}
              icon={Package}
              subtitle={`${metrics.lowStockCount} ${t("lowStock")}`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <MetricCard
              title={t("todaySales")}
              value={formatCurrency(metrics.todaySales)}
              icon={ShoppingBag}
            />
            <MetricCard
              title={t("lowStock")}
              value={metrics.lowStockCount}
              icon={AlertTriangle}
              className={metrics.lowStockCount > 0 ? "border-orange-500/50" : ""}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">
                  {t("monthlySalesVsExpenses")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics.monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12 }}
                        className="fill-muted-foreground"
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `${currencySymbol}${value}`}
                        className="fill-muted-foreground"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "6px",
                        }}
                        formatter={(value: number) => [formatCurrency(value)]}
                      />
                      <Legend />
                      <Bar
                        dataKey="sales"
                        name={t("totalSales")}
                        fill={CHART_COLORS[0]}
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="expenses"
                        name={t("expenses")}
                        fill={CHART_COLORS[4]}
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="profit"
                        name={t("netProfit")}
                        fill={CHART_COLORS[1]}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">
                  {t("topSellingProducts")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  {metrics.topProducts.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={metrics.topProducts}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="quantity"
                          nameKey="name"
                        >
                          {metrics.topProducts.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                          }}
                          formatter={(value: number, name: string) => [
                            `${value} units`,
                            name,
                          ]}
                        />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      {t("noData")}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
