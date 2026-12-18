"use client";

import React, { useEffect, useRef, useState } from "react";
import { deleteTreatmentImage, updateTreatmentImage, uploadDayProgressImage } from "@/api/treatment";
import { CustomerTreatment, TreatmentImage, TreatmentPackage } from "@/types/treatment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Calendar, Upload, Camera, Loader2, CheckCircle2, Trash2, Droplets, X, Save, Plus, ChevronLeft, ChevronRight } from "lucide-react";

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
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const [busySessionId, setBusySessionId] = useState<number | null>(null);
  const [oilDrafts, setOilDrafts] = useState<Record<number, string>>({});
  const [sessionFileDrafts, setSessionFileDrafts] = useState<Record<number, { file: File; url: string }[]>>({});
  const sessionPreviewUrlsRef = useRef<Record<number, string[]>>({});
  const [isNewSessionOpen, setIsNewSessionOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [deleteSessionId, setDeleteSessionId] = useState<number | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    Object.values(sessionPreviewUrlsRef.current).flat().forEach((url) => URL.revokeObjectURL(url));
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!isCameraOpen) {
      setIsCameraReady(false);
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setIsCameraReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported by this browser.");
      return;
    }

    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        cameraStreamRef.current = stream;
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          void cameraVideoRef.current.play().catch(() => undefined);
        }
      })
      .catch(() => {
        if (!cancelled) setCameraError("Could not open the camera. Check camera permission and try again.");
      });

    return () => {
      cancelled = true;
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    };
  }, [isCameraOpen]);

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

  const appendSelectedFiles = (files: File[]) => {
    if (files.length) {
      const urls = files.map((file) => URL.createObjectURL(file));
      setSelectedFiles((current) => [...current, ...files]);
      previewUrlsRef.current = [...previewUrlsRef.current, ...urls];
      setPreviewUrls((current) => [...current, ...urls]);
    }
  };

  const handleNewFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    appendSelectedFiles(Array.from(event.target.files || []));
    event.currentTarget.value = "";
  };

  const captureCameraPhoto = () => {
    const video = cameraVideoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("The camera is not ready yet. Please wait a moment and try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("Could not capture the photo. Please try again.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setCameraError("Could not capture the photo. Please try again.");
        return;
      }
      const photo = new File([blob], `treatment-day-${selectedDay}-${Date.now()}.jpg`, { type: "image/jpeg" });
      appendSelectedFiles([photo]);
      setIsCameraOpen(false);
    }, "image/jpeg", 0.92);
  };

  const removeSelectedFile = (index: number) => {
    const url = previewUrlsRef.current[index];
    if (url) URL.revokeObjectURL(url);
    previewUrlsRef.current = previewUrlsRef.current.filter((_, itemIndex) => itemIndex !== index);
    setSelectedFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setPreviewUrls((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleAdditionalSessionFiles = (sessionId: number, files: File[]) => {
    const newDrafts = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    sessionPreviewUrlsRef.current[sessionId] = [
      ...(sessionPreviewUrlsRef.current[sessionId] || []),
      ...newDrafts.map((item) => item.url),
    ];
    setSessionFileDrafts((current) => ({ ...current, [sessionId]: [...(current[sessionId] || []), ...newDrafts] }));
  };

  const removeAdditionalSessionFile = (sessionId: number, index: number) => {
    const draft = sessionFileDrafts[sessionId] || [];
    const removed = draft[index];
    if (removed) URL.revokeObjectURL(removed.url);
    sessionPreviewUrlsRef.current[sessionId] = (sessionPreviewUrlsRef.current[sessionId] || []).filter((url) => url !== removed?.url);
    setSessionFileDrafts((current) => ({ ...current, [sessionId]: (current[sessionId] || []).filter((_, itemIndex) => itemIndex !== index) }));
  };

  const clearAdditionalSessionFiles = (sessionId: number) => {
    (sessionPreviewUrlsRef.current[sessionId] || []).forEach((url) => URL.revokeObjectURL(url));
    delete sessionPreviewUrlsRef.current[sessionId];
    setSessionFileDrafts((current) => ({ ...current, [sessionId]: [] }));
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
      setHasSavedSession(true);
      clearSelection();
      setOilQuantityUsed("0");
      setIsNewSessionOpen(false);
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
      ...(files.length ? { uploaded_images: files.map((item) => item.file) } : {}),
    };
    if (!payload.uploaded_images && payload.oil_quantity_used === undefined) return;
    setBusySessionId(session.id);
    try {
      await updateTreatmentImage(session.id, payload);
      clearAdditionalSessionFiles(session.id);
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
    setBusySessionId(sessionId);
    try {
      await deleteTreatmentImage(sessionId);
      clearAdditionalSessionFiles(sessionId);
      if (selectedDaySessions.length === 1) setHasSavedSession(false);
      setDeleteSessionId(null);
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
  const selectedDayGallery = selectedDaySessions.flatMap((session) => (session.files || []).map((file) => ({ file, sessionId: session.id })));
  const currentGalleryIndex = galleryIndex === null ? 0 : Math.max(0, Math.min(galleryIndex, selectedDayGallery.length - 1));
  const currentGalleryItem = selectedDayGallery[currentGalleryIndex];
  const sessionPendingDeletion = deleteSessionId === null
    ? null
    : selectedDaySessions.find((session) => session.id === deleteSessionId) || null;
  const uploadedCount = (day: number) => (sessionsByDay[day] || []).reduce((count, session) => count + (session.files?.length || 0), 0);

  const moveGallery = (direction: -1 | 1) => {
    if (!selectedDayGallery.length) return;
    setGalleryIndex((current) => ((current ?? 0) + direction + selectedDayGallery.length) % selectedDayGallery.length);
  };

  return (
    <>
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
              return <button key={day} type="button" onClick={() => { setSelectedDay(day); setGalleryIndex(null); setIsNewSessionOpen(false); setHasSavedSession(false); clearSelection(); setOilQuantityUsed("0"); }} className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${selectedDay === day ? "border-teal-600 bg-teal-50/80 font-bold text-teal-700 ring-2 ring-teal-500/20 shadow-sm" : count ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}>
                <span className="text-sm">Day {day}</span>
                {count ? <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-200/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-900"><CheckCircle2 className="h-2.5 w-2.5" />{count} photo{count === 1 ? "" : "s"}</span> : <span className="mt-1 text-[10px] text-gray-400">No photos</span>}
              </button>;
            })}
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-gray-900">Day {selectedDay} sessions</h3><p className="text-xs text-gray-500">{selectedDaySessions.length} session{selectedDaySessions.length === 1 ? "" : "s"} recorded</p></div>{selectedDaySessions.length > 0 && <Button type="button" variant="outline" size="sm" onClick={() => { if (isNewSessionOpen) { clearSelection(); setOilQuantityUsed("0"); } setIsNewSessionOpen((open) => !open); }} className="gap-1.5"><Plus className="h-4 w-4" />{isNewSessionOpen ? "Cancel new session" : "New session"}</Button>}</div>
          {selectedDaySessions.length > 0 && <div className="space-y-4">{selectedDaySessions.map((session) => {
              const draftFiles = sessionFileDrafts[session.id] || [];
            const oilDraft = oilDrafts[session.id] ?? session.oil_quantity_used ?? "0";
            const hasChanges = draftFiles.length > 0 || Number(oilDraft) !== Number(session.oil_quantity_used || 0);
            return <Card key={session.id} className="bg-slate-50/70"><CardContent className="space-y-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium text-gray-900">Session #{session.id}</p><p className="text-xs text-gray-500">{new Date(session.created_at).toLocaleString()} · {session.files?.length || 0} photos</p></div><Button type="button" variant="outline" size="sm" disabled={busySessionId === session.id} onClick={() => setDeleteSessionId(session.id)} className="gap-1.5 text-rose-600"><Trash2 className="h-3.5 w-3.5" /> Delete session</Button></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <div className="space-y-2"><Label htmlFor={`oil-used-${session.id}`} className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml)</Label><Input id={`oil-used-${session.id}`} type="number" min="0" step="0.01" value={oilDraft} onChange={(event) => setOilDrafts((current) => ({ ...current, [session.id]: event.target.value }))} /><label className="flex cursor-pointer items-center gap-2 rounded-md border bg-white px-3 py-2 text-xs font-medium text-gray-700"><Upload className="h-3.5 w-3.5 text-teal-600" /> Add more photos<input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { handleAdditionalSessionFiles(session.id, Array.from(event.target.files || [])); event.currentTarget.value = ""; }} /></label>{draftFiles.length > 0 && <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">{draftFiles.map((item, index) => <div key={`${item.file.name}-${index}`} className="relative overflow-hidden rounded-lg border bg-slate-100"><img src={item.url} alt={`New photo preview ${index + 1}`} className="h-28 w-full object-contain" /><Button type="button" variant="destructive" size="icon" aria-label="Remove selected photo" onClick={() => removeAdditionalSessionFile(session.id, index)} className="absolute right-1 top-1 h-6 w-6"><X className="h-3 w-3" /></Button></div>)}</div>}</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(session.files || []).map((file) => { const photoIndex = selectedDayGallery.findIndex((item) => item.file.id === file.id); return <div key={file.id} className="group relative overflow-hidden rounded-lg border bg-slate-100"><button type="button" onClick={() => setGalleryIndex(photoIndex)} aria-label={`View Day ${selectedDay} photo`} className="flex h-32 w-full items-center justify-center p-1"><img src={file.image} alt={`Day ${selectedDay} session photo`} className="max-h-full max-w-full object-contain" /></button><Button type="button" variant="destructive" size="icon" aria-label="Remove photo" disabled={busySessionId === session.id} onClick={() => removeSessionFile(session, file.id)} className="absolute right-1 top-1 h-7 w-7 opacity-90"><X className="h-3.5 w-3.5" /></Button></div>; })}{!session.files?.length && <p className="col-span-full self-center text-sm text-gray-500">No photos in this session.</p>}</div>
              </div>
              <div className="flex justify-end"><Button type="button" size="sm" disabled={!hasChanges || busySessionId === session.id} onClick={() => saveSessionChanges(session)} className="gap-2 bg-teal-600 text-white">{busySessionId === session.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save session changes</Button></div>
            </CardContent></Card>;
          })}</div>}
        </section>

        {(isNewSessionOpen || (selectedDaySessions.length === 0 && !hasSavedSession)) && <section className="space-y-4 rounded-xl border border-dashed bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-gray-900">Add Day {selectedDay} session</h3><p className="text-xs text-gray-500">Choose photos or take a photo, then record oil used.</p></div>{selectedDaySessions.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => { setIsNewSessionOpen(false); clearSelection(); setOilQuantityUsed("0"); }}>Cancel</Button>}</div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
            <div className="space-y-3"><Label>Session photos</Label><div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><label htmlFor="choose-session-images" className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"><Upload className="h-4 w-4 text-teal-600" />Choose photos{selectedFiles.length > 0 ? ` · ${selectedFiles.length} selected` : ""}<input id="choose-session-images" type="file" accept="image/*" multiple className="sr-only" onChange={handleNewFiles} /></label><Button type="button" variant="outline" onClick={() => setIsCameraOpen(true)} className="h-10 gap-2 border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"><Camera className="h-4 w-4" />Take photo</Button></div>{selectedFiles.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{previewUrls.map((url, index) => <div key={`${selectedFiles[index]?.name}-${index}`} className="relative overflow-hidden rounded-lg border bg-slate-100"><img src={url} alt={`Selected photo ${index + 1}`} className="h-24 w-full object-contain" /><Button type="button" variant="destructive" size="icon" aria-label="Remove selected photo" onClick={() => removeSelectedFile(index)} className="absolute right-1 top-1 h-6 w-6"><X className="h-3 w-3" /></Button></div>)}</div>}</div>
            <div className="flex flex-col gap-4"><div className="space-y-2"><Label htmlFor="new-session-oil" className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml)</Label><Input id="new-session-oil" type="number" min="0" step="0.01" value={oilQuantityUsed} onChange={(event) => setOilQuantityUsed(event.target.value)} /><p className="text-xs text-gray-500">This amount will be deducted from franchise oil inventory.</p></div><Button type="button" disabled={!selectedFiles.length || isUploading} onClick={handleUpload} className="mt-auto w-full gap-2 bg-teal-600 text-white">{isUploading ? <><Loader2 className="h-4 w-4 animate-spin" />Saving session...</> : <><Save className="h-4 w-4" />Save session</>}</Button></div>
          </div>
          {selectedFiles.length === 0 && <p className="text-xs text-gray-500">No photos selected yet.</p>}
        </section>}

      </CardContent>
    </Card>

    <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Take a session photo</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg bg-black">
            {cameraError ? <p className="max-w-sm px-6 text-center text-sm text-white">{cameraError}</p> : <video ref={cameraVideoRef} autoPlay playsInline muted onLoadedMetadata={() => setIsCameraReady(true)} className="max-h-[65vh] w-full object-contain" />}
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setIsCameraOpen(false)}>Cancel</Button><Button type="button" disabled={!isCameraReady || Boolean(cameraError)} onClick={captureCameraPhoto} className="gap-2 bg-teal-600 text-white"><Camera className="h-4 w-4" />Capture photo</Button></div>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={galleryIndex !== null && selectedDayGallery.length > 0} onOpenChange={(open) => { if (!open) setGalleryIndex(null); }}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Day {selectedDay} photos · {currentGalleryIndex + 1} of {selectedDayGallery.length}</DialogTitle>
        </DialogHeader>
        {currentGalleryItem && <div className="relative flex h-[70vh] min-h-[280px] items-center justify-center rounded-lg bg-slate-950 p-4">
          <img src={currentGalleryItem.file.image} alt={`Day ${selectedDay} session photo ${currentGalleryIndex + 1}`} className="max-h-full max-w-full object-contain" />
          {selectedDayGallery.length > 1 && <>
            <Button type="button" variant="secondary" size="icon" aria-label="Previous photo" onClick={() => moveGallery(-1)} className="absolute left-3 top-1/2 -translate-y-1/2"><ChevronLeft className="h-5 w-5" /></Button>
            <Button type="button" variant="secondary" size="icon" aria-label="Next photo" onClick={() => moveGallery(1)} className="absolute right-3 top-1/2 -translate-y-1/2"><ChevronRight className="h-5 w-5" /></Button>
          </>}
        </div>}
      </DialogContent>
    </Dialog>

    <AlertDialog open={deleteSessionId !== null} onOpenChange={(open) => { if (!open && busySessionId === null) setDeleteSessionId(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this session?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove {sessionPendingDeletion?.files?.length || 0} photo{sessionPendingDeletion?.files?.length === 1 ? "" : "s"} from this session and restore {Number(sessionPendingDeletion?.oil_quantity_used || 0).toFixed(2)} ml of oil to the franchise inventory.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busySessionId !== null}>Keep session</AlertDialogCancel>
          <AlertDialogAction
            className="bg-rose-600 hover:bg-rose-700"
            disabled={busySessionId !== null}
            onClick={(event) => {
              event.preventDefault();
              if (deleteSessionId !== null) void removeSession(deleteSessionId);
            }}
          >
            {busySessionId === deleteSessionId ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Deleting...</> : "Delete session"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};
