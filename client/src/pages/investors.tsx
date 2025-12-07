import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus, Trash2, Users, Wallet, TrendingUp } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Header } from "@/components/header";
import { MetricCard } from "@/components/metric-card";
import { TableSkeleton } from "@/components/skeleton-loaders";
import { useLanguage } from "@/lib/language-context";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  insertInvestorSchema,
  insertCapitalSchema,
  capitalTypes,
  type Investor,
  type Capital,
  type InsertInvestor,
  type InsertCapital,
  type InvestorWithCapital,
} from "@shared/schema";

const CHART_COLORS = [
  "hsl(217, 91%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(271, 81%, 42%)",
  "hsl(43, 96%, 42%)",
  "hsl(9, 92%, 45%)",
];

export default function InvestorsPage() {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const currencySymbol = language === "bn" ? "৳" : "$";

  const [activeTab, setActiveTab] = useState("investors");
  const [showInvestorForm, setShowInvestorForm] = useState(false);
  const [showCapitalForm, setShowCapitalForm] = useState(false);
  const [selectedInvestor, setSelectedInvestor] = useState<Investor | null>(null);
  const [deleteInvestor, setDeleteInvestor] = useState<Investor | null>(null);

  const { data: investors = [], isLoading: investorsLoading } = useQuery<InvestorWithCapital[]>({
    queryKey: ["/api/investors"],
  });

  const { data: capital = [], isLoading: capitalLoading } = useQuery<Capital[]>({
    queryKey: ["/api/capital"],
  });

  const investorForm = useForm<InsertInvestor>({
    resolver: zodResolver(insertInvestorSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
    },
  });

  const capitalForm = useForm<InsertCapital>({
    resolver: zodResolver(insertCapitalSchema),
    defaultValues: {
      investor_id: "",
      date: format(new Date(), "yyyy-MM-dd"),
      amount: 0,
      type: "deposit",
      note: "",
    },
  });

  const createInvestorMutation = useMutation({
    mutationFn: async (data: InsertInvestor) => {
      const response = await apiRequest("POST", "/api/investors", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investors"] });
      setShowInvestorForm(false);
      investorForm.reset();
      toast({ title: t("success"), description: "Investor added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: t("error"), description: error.message, variant: "destructive" });
    },
  });

  const deleteInvestorMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/investors/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investors"] });
      setDeleteInvestor(null);
      toast({ title: t("success"), description: "Investor deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: t("error"), description: error.message, variant: "destructive" });
    },
  });

  const createCapitalMutation = useMutation({
    mutationFn: async (data: InsertCapital) => {
      const response = await apiRequest("POST", "/api/capital", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investors"] });
      queryClient.invalidateQueries({ queryKey: ["/api/capital"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/metrics"] });
      setShowCapitalForm(false);
      capitalForm.reset({
        investor_id: "",
        date: format(new Date(), "yyyy-MM-dd"),
        amount: 0,
        type: "deposit",
        note: "",
      });
      toast({ title: t("success"), description: "Capital entry added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: t("error"), description: error.message, variant: "destructive" });
    },
  });

  const totalInvested = investors.reduce((sum, i) => sum + i.total_invested, 0);
  const ownershipData = investors
    .filter((i) => i.total_invested > 0)
    .map((i) => ({
      name: i.name,
      value: i.total_invested,
      percentage: totalInvested > 0 ? ((i.total_invested / totalInvested) * 100).toFixed(1) : 0,
    }));

  const isLoading = investorsLoading || capitalLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <Header title={t("investors")} />
        <main className="flex-1 overflow-auto p-6">
          <TableSkeleton columns={5} rows={8} />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <Header title={t("investors")} />
      <main className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <MetricCard
              title={t("totalInvested")}
              value={`${currencySymbol}${totalInvested.toFixed(2)}`}
              icon={Wallet}
            />
            <MetricCard
              title="Total Investors"
              value={investors.length}
              icon={Users}
            />
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t("ownership")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {ownershipData.length > 0 ? (
                  <div className="h-[120px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={ownershipData}
                          cx="50%"
                          cy="50%"
                          innerRadius={30}
                          outerRadius={50}
                          dataKey="value"
                          nameKey="name"
                        >
                          {ownershipData.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => [`${currencySymbol}${value.toFixed(2)}`]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("noData")}</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex items-center justify-between gap-4">
              <TabsList>
                <TabsTrigger value="investors" data-testid="tab-investors">
                  Investors ({investors.length})
                </TabsTrigger>
                <TabsTrigger value="ledger" data-testid="tab-ledger">
                  Capital Ledger ({capital.length})
                </TabsTrigger>
              </TabsList>
              <div className="flex gap-2">
                {activeTab === "investors" && (
                  <Button onClick={() => setShowInvestorForm(true)} data-testid="button-add-investor">
                    <Plus className="h-4 w-4 mr-2" />
                    {t("addInvestor")}
                  </Button>
                )}
                {activeTab === "ledger" && (
                  <Button onClick={() => setShowCapitalForm(true)} data-testid="button-add-capital">
                    <Plus className="h-4 w-4 mr-2" />
                    {t("addCapital")}
                  </Button>
                )}
              </div>
            </div>

            <TabsContent value="investors" className="mt-4">
              {investors.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Users className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">{t("noData")}</p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setShowInvestorForm(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t("addInvestor")}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("name")}</TableHead>
                        <TableHead>{t("phone")}</TableHead>
                        <TableHead>{t("email")}</TableHead>
                        <TableHead className="text-right">{t("totalInvested")}</TableHead>
                        <TableHead className="text-right">{t("ownership")}</TableHead>
                        <TableHead className="text-right">{t("actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {investors.map((investor, index) => (
                        <TableRow key={investor.id} data-testid={`row-investor-${investor.id}`}>
                          <TableCell className="font-medium">{investor.name}</TableCell>
                          <TableCell>{investor.phone || "-"}</TableCell>
                          <TableCell>{investor.email || "-"}</TableCell>
                          <TableCell className="text-right font-mono">
                            {currencySymbol}{investor.total_invested.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              style={{
                                backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                                color: "white",
                              }}
                            >
                              {totalInvested > 0
                                ? ((investor.total_invested / totalInvested) * 100).toFixed(1)
                                : 0}
                              %
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              onClick={() => setDeleteInvestor(investor)}
                              data-testid={`button-delete-investor-${investor.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="ledger" className="mt-4">
              {capital.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Wallet className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">{t("noData")}</p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => setShowCapitalForm(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t("addCapital")}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("date")}</TableHead>
                        <TableHead>Investor</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">{t("amount")}</TableHead>
                        <TableHead>{t("note")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {capital.map((entry) => {
                        const investor = investors.find((i) => i.id === entry.investor_id);
                        return (
                          <TableRow key={entry.id} data-testid={`row-capital-${entry.id}`}>
                            <TableCell className="font-mono text-sm">
                              {format(new Date(entry.date), "MMM dd, yyyy")}
                            </TableCell>
                            <TableCell className="font-medium">
                              {investor?.name || "Unknown"}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={entry.type === "deposit" ? "default" : "destructive"}
                                className="capitalize"
                              >
                                {t(entry.type as any)}
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={`text-right font-mono font-medium ${
                                entry.type === "withdraw" ? "text-red-600" : "text-green-600"
                              }`}
                            >
                              {entry.type === "withdraw" ? "-" : "+"}
                              {currencySymbol}{entry.amount.toFixed(2)}
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate">
                              {entry.note || "-"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Dialog open={showInvestorForm} onOpenChange={setShowInvestorForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addInvestor")}</DialogTitle>
          </DialogHeader>
          <Form {...investorForm}>
            <form onSubmit={investorForm.handleSubmit((data) => createInvestorMutation.mutate(data))} className="space-y-4">
              <FormField
                control={investorForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("name")}</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-investor-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={investorForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("phone")}</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-investor-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={investorForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("email")}</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} data-testid="input-investor-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowInvestorForm(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={createInvestorMutation.isPending} data-testid="button-save-investor">
                  {createInvestorMutation.isPending ? t("loading") : t("save")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={showCapitalForm} onOpenChange={setShowCapitalForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addCapital")}</DialogTitle>
          </DialogHeader>
          <Form {...capitalForm}>
            <form onSubmit={capitalForm.handleSubmit((data) => createCapitalMutation.mutate(data))} className="space-y-4">
              <FormField
                control={capitalForm.control}
                name="investor_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Investor</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-capital-investor">
                          <SelectValue placeholder="Select investor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {investors.map((inv) => (
                          <SelectItem key={inv.id} value={inv.id}>
                            {inv.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={capitalForm.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("date")}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} data-testid="input-capital-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={capitalForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-capital-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {capitalTypes.map((type) => (
                          <SelectItem key={type} value={type} className="capitalize">
                            {t(type as any)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={capitalForm.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("amount")}</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-capital-amount"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={capitalForm.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("note")}</FormLabel>
                    <FormControl>
                      <Textarea {...field} data-testid="input-capital-note" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowCapitalForm(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={createCapitalMutation.isPending} data-testid="button-save-capital">
                  {createCapitalMutation.isPending ? t("loading") : t("save")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteInvestor} onOpenChange={() => setDeleteInvestor(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Investor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteInvestor?.name}"? This will also remove all
              their capital entries. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteInvestor && deleteInvestorMutation.mutate(deleteInvestor.id)}
              className="bg-destructive text-destructive-foreground"
            >
              {deleteInvestorMutation.isPending ? t("loading") : t("confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
