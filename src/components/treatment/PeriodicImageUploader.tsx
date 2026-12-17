"use client";

import React, { useEffect, useRef, useState } from "react";
import { deleteTreatmentImage, updateTreatmentImage, uploadDayProgressImage } from "@/api/treatment";
import { CustomerTreatment, TreatmentImage, TreatmentPackage } from "@/types/treatment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Calendar, Upload, Loader2, CheckCircle2, Trash2, Droplets, X, Save } from "lucide-react";

const PERIODIC_DAYS = [1, 4, 8, 12, 16, 20, 24, 28, 32];

interface Props {
  customer: CustomerTreatment;
  treatmentPackage: TreatmentPackage;
  onUpdate?: () => void;
}

const getApiErrorMessage = (error: any) => {
  const data = error?.response?.data;
  const detail = data?.oil_quantity_used || data?.detail || data?.message;
  if (typeof detail === "string") return detail;
  return error?.message || "The request could not be completed.";
};

export const PeriodicImageUploader: React.FC<Props> = ({ customer, treatmentPackage, onUpdate }) => {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const previewUrlsRef = useRef<string[]>([]);
  const [oilQuantityUsed, setOilQuantityUsed] = useState("0");
  const [isUploading, setIsUploading] = useState(false);
  const [busySessionId, setBusySessionId] = useState<number | null>(null);
  const [oilDrafts, setOilDrafts] = useState<Record<number, string>>({});
  const [sessionFileDrafts, setSessionFileDrafts] = useState<Record<number, File[]>>({});

  useEffect(() => () => previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const sessionsByDay = (treatmentPackage.images || []).reduce<Record<number, TreatmentImage[]>>((acc, session) => {
    if (session.day_number !== null) (acc[session.day_number] ||= []).push(session);
    return acc;
  }, {});

  const clearSelection = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current = [];
    setSelectedFiles([]);
    setPreviewUrls([]);
  };

  const handleNewFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length) {
      const urls = files.map((file) => URL.createObjectURL(file));
      setSelectedFiles((current) => [...current, ...files]);
      previewUrlsRef.current = [...previewUrlsRef.current, ...urls];
      setPreviewUrls((current) => [...current, ...urls]);
    }
    event.currentTarget.value = "";
  };

  const removeSelectedFile = (index: number) => {
    const url = previewUrlsRef.current[index];
    if (url) URL.revokeObjectURL(url);
    previewUrlsRef.current = previewUrlsRef.current.filter((_, itemIndex) => itemIndex !== index);
    setSelectedFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setPreviewUrls((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleUpload = async () => {
    if (!selectedFiles.length) {
      toast.error("Select at least one photo for this session.");
      return;
    }
    const oilAmount = Number(oilQuantityUsed);
    if (!Number.isFinite(oilAmount) || oilAmount < 0) {
      toast.error("Enter a valid oil quantity in milliliters.");
      return;
    }
    setIsUploading(true);
    try {
      await uploadDayProgressImage(treatmentPackage.id, selectedDay, selectedFiles, oilAmount);
      toast.success(`Day ${selectedDay} session saved with ${selectedFiles.length} photo${selectedFiles.length === 1 ? "" : "s"}.`);
      clearSelection();
      setOilQuantityUsed("0");
      onUpdate?.();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  };

  const saveSessionChanges = async (session: TreatmentImage) => {
    const files = sessionFileDrafts[session.id] || [];
    const oilValue = oilDrafts[session.id] ?? session.oil_quantity_used ?? "0";
    const oilAmount = Number(oilValue);
    if (!Number.isFinite(oilAmount) || oilAmount < 0) {
      toast.error("Enter a valid oil quantity in milliliters.");
      return;
    }
    const previousOilAmount = Number(session.oil_quantity_used || 0);
    const payload = {
      ...(oilAmount !== previousOilAmount ? { oil_quantity_used: oilAmount } : {}),
      ...(files.length ? { uploaded_images: files } : {}),
    };
    if (!payload.uploaded_images && payload.oil_quantity_used === undefined) return;
    setBusySessionId(session.id);
    try {
      await updateTreatmentImage(session.id, payload);
      setSessionFileDrafts((current) => ({ ...current, [session.id]: [] }));
      setOilDrafts((current) => ({ ...current, [session.id]: String(oilAmount) }));
      toast.success("Session updated.");
      onUpdate?.();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusySessionId(null);
    }
  };

  const removeSessionFile = async (session: TreatmentImage, fileId: number) => {
    if (!confirm("Remove this photo from the session?")) return;
    setBusySessionId(session.id);
    try {
      await updateTreatmentImage(session.id, { delete_files: [fileId] });
      toast.success("Photo removed.");
      onUpdate?.();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusySessionId(null);
    }
  };

  const removeSession = async (sessionId: number) => {
    if (!confirm("Delete this session and restore its oil usage to franchise inventory?")) return;
    setBusySessionId(sessionId);
    try {
      await deleteTreatmentImage(sessionId);
      toast.success("Session deleted and oil usage restored.");
      onUpdate?.();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusySessionId(null);
    }
  };

  const isPeriodicType = treatmentPackage.treatment_type === "package_member" || treatmentPackage.treatment_type === "bottle_member";
  if (!isPeriodicType) {
    return <Card className="border-amber-200 bg-amber-50/50"><CardContent className="flex items-center gap-2 p-4 text-sm text-amber-800"><Calendar className="h-4 w-4 flex-shrink-0 text-amber-600" /><span>Progress photo sessions are available for Package Member and Bottle Member treatments.</span></CardContent></Card>;
  }

  const selectedDaySessions = sessionsByDay[selectedDay] || [];
  const uploadedCount = (day: number) => (sessionsByDay[day] || []).reduce((count, session) => count + (session.files?.length || 0), 0);

  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-800"><Calendar className="h-5 w-5 text-teal-600" /> Treatment Progress Sessions</CardTitle>
        <CardDescription>Upload multiple photos per session and record the oil used for {customer.name}. Oil is deducted from your franchise inventory.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <p className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">Select day interval</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-9">
            {PERIODIC_DAYS.map((day) => {
              const count = uploadedCount(day);
              return <button key={day} type="button" onClick={() => { setSelectedDay(day); clearSelection(); setOilQuantityUsed("0"); }} className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${selectedDay === day ? "border-teal-600 bg-teal-50/80 font-bold text-teal-700 ring-2 ring-teal-500/20 shadow-sm" : count ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}>
                <span className="text-sm">Day {day}</span>
                {count ? <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-200/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-900"><CheckCircle2 className="h-2.5 w-2.5" />{count} photo{count === 1 ? "" : "s"}</span> : <span className="mt-1 text-[10px] text-gray-400">No photos</span>}
              </button>;
            })}
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-gray-900">Day {selectedDay} sessions</h3><p className="text-xs text-gray-500">{selectedDaySessions.length} session{selectedDaySessions.length === 1 ? "" : "s"} recorded</p></div></div>
          {selectedDaySessions.length ? <div className="space-y-4">{selectedDaySessions.map((session) => {
            const draftFiles = sessionFileDrafts[session.id] || [];
            const oilDraft = oilDrafts[session.id] ?? session.oil_quantity_used ?? "0";
            const hasChanges = draftFiles.length > 0 || Number(oilDraft) !== Number(session.oil_quantity_used || 0);
            return <Card key={session.id} className="bg-slate-50/70"><CardContent className="space-y-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium text-gray-900">Session #{session.id}</p><p className="text-xs text-gray-500">{new Date(session.created_at).toLocaleString()} · {session.files?.length || 0} photos</p></div><Button type="button" variant="outline" size="sm" disabled={busySessionId === session.id} onClick={() => removeSession(session.id)} className="gap-1.5 text-rose-600"><Trash2 className="h-3.5 w-3.5" /> Delete session</Button></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <div className="space-y-2"><Label htmlFor={`oil-used-${session.id}`} className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml)</Label><Input id={`oil-used-${session.id}`} type="number" min="0" step="0.01" value={oilDraft} onChange={(event) => setOilDrafts((current) => ({ ...current, [session.id]: event.target.value }))} /><label className="flex cursor-pointer items-center gap-2 rounded-md border bg-white px-3 py-2 text-xs font-medium text-gray-700"><Upload className="h-3.5 w-3.5 text-teal-600" /> Add more photos<input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { const files = Array.from(event.target.files || []); setSessionFileDrafts((current) => ({ ...current, [session.id]: [...(current[session.id] || []), ...files] })); event.currentTarget.value = ""; }} /></label>{draftFiles.length > 0 && <p className="text-xs text-gray-500">{draftFiles.length} new photo{draftFiles.length === 1 ? "" : "s"} selected</p>}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(session.files || []).map((file) => <div key={file.id} className="group relative overflow-hidden rounded-lg border bg-white"><a href={file.image} target="_blank" rel="noopener noreferrer" aria-label="Open progress photo in a new tab"><img src={file.image} alt={`Day ${selectedDay} session photo`} className="h-32 w-full object-cover" /></a><Button type="button" variant="destructive" size="icon" aria-label="Remove photo" disabled={busySessionId === session.id} onClick={() => removeSessionFile(session, file.id)} className="absolute right-1 top-1 h-7 w-7 opacity-90"><X className="h-3.5 w-3.5" /></Button></div>)}{!session.files?.length && <p className="col-span-full self-center text-sm text-gray-500">No photos in this session.</p>}</div>
              </div>
              <div className="flex justify-end"><Button type="button" size="sm" disabled={!hasChanges || busySessionId === session.id} onClick={() => saveSessionChanges(session)} className="gap-2 bg-teal-600 text-white">{busySessionId === session.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save session changes</Button></div>
            </CardContent></Card>;
          })}</div> : <div className="rounded-lg border border-dashed bg-white p-5 text-center text-sm text-gray-500">No session has been recorded for Day {selectedDay} yet.</div>}
        </section>

        <section className="space-y-4 rounded-xl border border-dashed bg-white p-4 sm:p-5">
          <div><h3 className="font-semibold text-gray-900">Add Day {selectedDay} session</h3><p className="text-xs text-gray-500">Select one or more photos. Oil use is recorded in milliliters.</p></div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(180px,1fr)]">
            <div className="space-y-2"><Label htmlFor="session-images">Session photos</Label><Input id="session-images" type="file" accept="image/*" multiple onChange={handleNewFiles} />{selectedFiles.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{previewUrls.map((url, index) => <div key={`${selectedFiles[index]?.name}-${index}`} className="relative overflow-hidden rounded-lg border"><img src={url} alt={`Selected photo ${index + 1}`} className="h-24 w-full object-cover" /><Button type="button" variant="destructive" size="icon" aria-label="Remove selected photo" onClick={() => removeSelectedFile(index)} className="absolute right-1 top-1 h-6 w-6"><X className="h-3 w-3" /></Button></div>)}</div>}</div>
            <div className="space-y-2"><Label htmlFor="new-session-oil" className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml)</Label><Input id="new-session-oil" type="number" min="0" step="0.01" value={oilQuantityUsed} onChange={(event) => setOilQuantityUsed(event.target.value)} /><p className="text-xs text-gray-500">This amount will be deducted from franchise oil inventory.</p></div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-gray-500">{selectedFiles.length} photo{selectedFiles.length === 1 ? "" : "s"} selected</p><Button type="button" disabled={!selectedFiles.length || isUploading} onClick={handleUpload} className="gap-2 bg-teal-600 text-white">{isUploading ? <><Loader2 className="h-4 w-4 animate-spin" />Uploading...</> : <><Upload className="h-4 w-4" />Save session</>}</Button></div>
        </section>
      </CardContent>
    </Card>
  );
};
