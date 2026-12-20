"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import {
  createTreatmentReport,
  deleteTreatmentReport,
  downloadTreatmentReport,
  getTreatmentReports,
  updateTreatmentReport,
} from "@/api/treatment";
import type { TreatmentReport, TreatmentReportPayload } from "@/types/treatmentReport";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import DateRangePicker from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { ArrowLeft, Download, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";

const toYmd = (d?: Date) =>
  d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    : undefined;

interface TreatmentReportsPageProps {
  showFranchiseColumn?: boolean;
}

const emptyForm = (): TreatmentReportPayload => ({
  date: new Date().toISOString().split("T")[0],
  pm: 0,
  bm: 0,
  bbs: 0,
  oh: 0,
  fs: 0,
  ots: 0,
  regular_customer: 0,
  new_customer: 0,
  today_amount: 0,
  total_amount: 0,
});

export default function TreatmentReportsPage({
  showFranchiseColumn = false,
}: TreatmentReportsPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return { from: today, to: today };
  });
  const [page, setPage] = useState(1);

  const startDate = toYmd(dateRange?.from);
  const endDate = toYmd(dateRange?.to);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<TreatmentReport | null>(null);
  const [form, setForm] = useState<TreatmentReportPayload>(emptyForm);
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["treatment-reports", { search, startDate, endDate, page }],
    queryFn: () =>
      getTreatmentReports({
        search: search.trim() || undefined,
        date_gte: startDate || undefined,
        date_lte: endDate || undefined,
        ordering: "-total_amount",
        page,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editingReport
        ? updateTreatmentReport(editingReport.id, form)
        : createTreatmentReport(form),
    onSuccess: () => {
      toast.success(editingReport ? "Report updated." : "Report created.");
      setIsDialogOpen(false);
      setEditingReport(null);
      setForm(emptyForm());
      void queryClient.invalidateQueries({ queryKey: ["treatment-reports"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to save report.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTreatmentReport(id),
    onSuccess: () => {
      toast.success("Report deleted.");
      void queryClient.invalidateQueries({ queryKey: ["treatment-reports"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to delete report.");
    },
  });

  const reports = data?.results ?? [];

  const openCreate = () => {
    setEditingReport(null);
    setForm(emptyForm());
    setIsDialogOpen(true);
  };

  const openEdit = (report: TreatmentReport) => {
    setEditingReport(report);
    setForm({
      date: report.date,
      pm: report.pm,
      bm: report.bm,
      bbs: report.bbs,
      oh: report.oh,
      fs: report.fs,
      ots: report.ots,
      regular_customer: report.regular_customer,
      new_customer: report.new_customer,
      today_amount: Number(report.today_amount),
      total_amount: Number(report.total_amount),
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date) {
      toast.error("Date is required.");
      return;
    }
    saveMutation.mutate();
  };

  const setNum = (field: keyof TreatmentReportPayload, value: string) => {
    const num = value === "" ? 0 : Math.max(0, Number(value));
    setForm((prev) => ({ ...prev, [field]: Number.isFinite(num) ? num : 0 }));
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadTreatmentReport({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      toast.success("Report exported.");
    } catch {
      toast.error("Failed to export report.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Treatment Reports
          </h1>
          <p className="text-xs text-gray-500 sm:text-sm">
            Daily treatment service counts and revenue reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!pathname.startsWith("/admin/treatments") && (
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/treatment-admin/dashboard")}
              className="cursor-pointer gap-2"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={handleExport}
            disabled={isExporting}
            className="cursor-pointer gap-2"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Export Excel
          </Button>
          <Button
            onClick={openCreate}
            className="cursor-pointer gap-2 bg-teal-600 text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Add Report
          </Button>
        </div>
      </div>

      <Card className="border-gray-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {showFranchiseColumn && (
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search franchise..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
            )}
            <div className="flex items-center gap-2">
              <DateRangePicker
                value={dateRange}
                onChange={(range) => {
                  setDateRange(range);
                  setPage(1);
                }}
              />
              {dateRange && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDateRange(undefined);
                    setPage(1);
                  }}
                  className="cursor-pointer"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
          Loading reports...
        </div>
      ) : reports.length === 0 ? (
        <Card className="border-gray-200 shadow-sm">
          <CardContent className="py-12 text-center text-sm text-gray-500">
            No treatment reports found.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-gray-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="border-b bg-slate-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  {showFranchiseColumn && <th className="px-4 py-3.5">Franchise</th>}
                  <th className="px-3 py-3.5">PM</th>
                  <th className="px-3 py-3.5">BM</th>
                  <th className="px-3 py-3.5">BBS</th>
                  <th className="px-3 py-3.5">OH</th>
                  <th className="px-3 py-3.5">FS</th>
                  <th className="px-3 py-3.5">OTS</th>
                  <th className="px-3 py-3.5">Regular Customer</th>
                  <th className="px-3 py-3.5">New Customer</th>
                  <th className="px-3 py-3.5">Total Customer</th>
                  <th className="px-4 py-3.5">Today Amount</th>
                  <th className="px-4 py-3.5">Total Amount</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 text-gray-900">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-900">
                          {r.date}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(r.created_at).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </span>
                      </div>
                    </td>
                    {showFranchiseColumn && (
                      <td className="whitespace-nowrap px-4 py-3.5 text-gray-800">
                        {r.franchise_details?.name || "—"}
                      </td>
                    )}
                    <td className="px-3 py-3.5">{r.pm}</td>
                    <td className="px-3 py-3.5">{r.bm}</td>
                    <td className="px-3 py-3.5">{r.bbs}</td>
                    <td className="px-3 py-3.5">{r.oh}</td>
                    <td className="px-3 py-3.5">{r.fs}</td>
                    <td className="px-3 py-3.5">{r.ots}</td>
                    <td className="px-3 py-3.5">{r.regular_customer}</td>
                    <td className="px-3 py-3.5">{r.new_customer}</td>
                    <td className="px-3 py-3.5 font-semibold text-gray-900">
                      {r.total_customer}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-emerald-700">
                      Rs. {Number(r.today_amount).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-gray-900">
                      Rs. {Number(r.total_amount).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="cursor-pointer rounded p-1.5 text-gray-500 hover:bg-slate-100 hover:text-gray-800"
                          title="Edit report"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(r.id)}
                          disabled={deleteMutation.isPending}
                          className="cursor-pointer rounded p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete report"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(data?.previous || data?.next) && (
            <div className="flex items-center justify-between border-t bg-slate-50/60 px-4 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!data?.previous}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer"
              >
                Previous
              </Button>
              <span className="text-xs text-gray-500">Page {page}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!data?.next}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer"
              >
                Next
              </Button>
            </div>
          )}
        </Card>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingReport ? "Edit Treatment Report" : "Add Treatment Report"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-date">Date *</Label>
              <Input
                id="report-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="rep-pm">Package Member (PM)</Label>
                <Input id="rep-pm" type="number" min="0" value={form.pm ?? 0} onChange={(e) => setNum("pm", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-bm">Bottle Member (BM)</Label>
                <Input id="rep-bm" type="number" min="0" value={form.bm ?? 0} onChange={(e) => setNum("bm", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-bbs">Bottle By Service (BBS)</Label>
                <Input id="rep-bbs" type="number" min="0" value={form.bbs ?? 0} onChange={(e) => setNum("bbs", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-oh">Home Oil (OH)</Label>
                <Input id="rep-oh" type="number" min="0" value={form.oh ?? 0} onChange={(e) => setNum("oh", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-fs">Free Service (FS)</Label>
                <Input id="rep-fs" type="number" min="0" value={form.fs ?? 0} onChange={(e) => setNum("fs", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-ots">One Time Service (OTS)</Label>
                <Input id="rep-ots" type="number" min="0" value={form.ots ?? 0} onChange={(e) => setNum("ots", e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="rep-reg">Regular Customer</Label>
                <Input id="rep-reg" type="number" min="0" value={form.regular_customer ?? 0} onChange={(e) => setNum("regular_customer", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-new">New Customer</Label>
                <Input id="rep-new" type="number" min="0" value={form.new_customer ?? 0} onChange={(e) => setNum("new_customer", e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="rep-today">Today Amount (Rs.)</Label>
                <Input id="rep-today" type="number" min="0" step="0.01" value={form.today_amount ?? 0} onChange={(e) => setNum("today_amount", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rep-total">Total Amount (Rs.)</Label>
                <Input id="rep-total" type="number" min="0" step="0.01" value={form.total_amount ?? 0} onChange={(e) => setNum("total_amount", e.target.value)} />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={saveMutation.isPending}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                className="cursor-pointer bg-teal-600 text-white hover:bg-teal-700"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingReport ? (
                  "Update Report"
                ) : (
                  "Save Report"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
