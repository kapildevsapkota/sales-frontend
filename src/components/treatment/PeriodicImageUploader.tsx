"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTreatmentOilInventory, updateTreatmentImage, uploadDayProgressImage } from "@/api/treatment";
import { CustomerTreatment, TreatmentImage, TreatmentPackage } from "@/types/treatment";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Calendar, Upload, Camera, Loader2, CheckCircle2, Droplets, X, Save, ChevronLeft, ChevronRight } from "lucide-react";

const EXPLICIT_IMAGE_REQUIRED_SESSIONS = new Set([1, 4, 6, 8, 14]);

function getNextSessionNumber(existingSessions: Pick<TreatmentImage, "session_number">[]): number {
  const maxSession = existingSessions.reduce((max, item) => Math.max(max, item.session_number ?? 0), 0);
  return maxSession + 1;
}

function isSessionImageRequired(sessionNumber: number | null | undefined): boolean {
  if (!sessionNumber || sessionNumber < 1) return false;
  return EXPLICIT_IMAGE_REQUIRED_SESSIONS.has(sessionNumber) || sessionNumber % 4 === 0;
}

interface Props {
  customer: CustomerTreatment;
  treatmentPackage: TreatmentPackage;
  images?: TreatmentImage[];
  onUpdate?: () => void;
}

const getApiErrorMessage = (error: any) => {
  const data = error?.response?.data;
  const detail = data?.oil_quantity_used || data?.detail || data?.message;
  if (typeof detail === "string") return detail;
  return error?.message || "The request could not be completed.";
};

const formatUpdatedAt = (value: string) => new Date(value).toLocaleString("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const PeriodicImageUploader: React.FC<Props> = ({ customer, treatmentPackage, images = [], onUpdate }) => {
  const queryClient = useQueryClient();
  const { data: oilInventory = [], isLoading: oilInventoryLoading, isError: oilInventoryError } = useQuery({
    queryKey: ["oil-inventory", customer.franchise ?? "current"],
    queryFn: () => getTreatmentOilInventory(customer.franchise ?? undefined),
  });
  const nextSessionNumber = useMemo(() => getNextSessionNumber(images), [images]);
  const imageRequired = isSessionImageRequired(nextSessionNumber);
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isAddSessionOpen, setIsAddSessionOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const previewUrlsRef = useRef<string[]>([]);
  const [oilQuantityUsed, setOilQuantityUsed] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [savedSessionDays, setSavedSessionDays] = useState<number[]>([]);
  const [busySessionId, setBusySessionId] = useState<number | null>(null);
  const [oilDrafts, setOilDrafts] = useState<Record<number, string>>({});
  const [sessionFileDrafts, setSessionFileDrafts] = useState<Record<number, { file: File; url: string }[]>>({});
  const sessionPreviewUrlsRef = useRef<Record<number, string[]>>({});
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraSessionId, setCameraSessionId] = useState<number | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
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

  const sortedSessions = useMemo(
    () => [...images].sort((a, b) => (a.session_number ?? 0) - (b.session_number ?? 0)),
    [images],
  );
  const activeSession = sortedSessions.find((s) => s.id === selectedSessionId) || sortedSessions[0] || null;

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
      const photo = new File([blob], `treatment-session-${nextSessionNumber}-${Date.now()}.jpg`, { type: "image/jpeg" });
      if (cameraSessionId !== null) handleAdditionalSessionFiles(cameraSessionId, [photo]);
      else appendSelectedFiles([photo]);
      setIsCameraOpen(false);
      setCameraSessionId(null);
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
    if (imageRequired && selectedFiles.length === 0) {
      toast.error(`Please upload at least one image for session ${nextSessionNumber}.`);
      return;
    }
    const oilAmount = oilQuantityUsed.trim() === "" ? 0 : Number(oilQuantityUsed);
    if (!Number.isFinite(oilAmount) || oilAmount < 0) {
      toast.error("Enter a valid oil quantity in milliliters.");
      return;
    }
    setIsUploading(true);
    try {
      await uploadDayProgressImage(treatmentPackage.id, undefined, selectedFiles, oilAmount, sessionDate || undefined);
      toast.success(selectedFiles.length
        ? `Session ${nextSessionNumber} saved with ${selectedFiles.length} photo${selectedFiles.length === 1 ? "" : "s"}.`
        : `Session ${nextSessionNumber} saved.`);
      clearSelection();
      setOilQuantityUsed("");
      setSessionDate(new Date().toISOString().slice(0, 10));
      setIsAddSessionOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["oil-inventory"] });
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
      await queryClient.invalidateQueries({ queryKey: ["oil-inventory"] });
      toast.success("Session updated.");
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

  const allGallery = sortedSessions.flatMap((session) =>
    (session.files || []).map((file) => ({ file, sessionId: session.id, sessionNumber: session.session_number })),
  );
  const currentGalleryIndex = galleryIndex === null ? 0 : Math.max(0, Math.min(galleryIndex, allGallery.length - 1));
  const currentGalleryItem = allGallery[currentGalleryIndex];
  const customerOilBalance = oilInventory.find((item) => item.franchise === customer.franchise) || oilInventory[0];

  const moveGallery = (direction: -1 | 1) => {
    if (!allGallery.length) return;
    setGalleryIndex((current) => ((current ?? 0) + direction + allGallery.length) % allGallery.length);
  };

  return (
    <>
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-800"><Calendar className="h-5 w-5 text-teal-600" /> Treatment Progress Sessions</CardTitle>
          <CardDescription>Record sessions, oil used, and progress photos for {customer.name}.</CardDescription>
        </div>
        <Button type="button" size="sm" onClick={() => setIsAddSessionOpen(true)} className="gap-2 bg-teal-600 text-white">
          <Calendar className="h-4 w-4" /> Add Session
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="flex items-center gap-1.5 text-sm font-medium text-teal-700"><Droplets className="h-4 w-4" />Oil available: {oilInventoryLoading ? "Loading..." : oilInventoryError ? "Unavailable" : customerOilBalance ? `${Number(customerOilBalance.quantity_ml).toLocaleString()} ml` : "No inventory record"}</p>
        {sortedSessions.length > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-8">
              {sortedSessions.map((session) => {
                const count = session.files?.length || 0;
                const isSelected = activeSession?.id === session.id;
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => { setSelectedSessionId(session.id); setGalleryIndex(null); }}
                    className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${
                      isSelected
                        ? "border-teal-600 bg-teal-50/80 font-bold text-teal-700 ring-2 ring-teal-500/20 shadow-sm"
                        : count
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70"
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span className="text-sm">Session {session.session_number ?? "—"}</span>
                    {count ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-200/70 px-1.5 py-0.5 text-[10px] font-medium text-emerald-900">
                        <CheckCircle2 className="h-2.5 w-2.5" />{count} photo{count === 1 ? "" : "s"}
                      </span>
                    ) : (
                      <span className="mt-1 text-[10px] text-gray-400">No photos</span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeSession && (() => {
              const draftFiles = sessionFileDrafts[activeSession.id] || [];
              const oilDraft = oilDrafts[activeSession.id] ?? activeSession.oil_quantity_used ?? "0";
              const hasChanges = draftFiles.length > 0 || Number(oilDraft) !== Number(activeSession.oil_quantity_used || 0);
              return (
                <Card key={activeSession.id} className="bg-slate-50/70">
                  <CardContent className="space-y-4 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">Session #{activeSession.session_number ?? "—"}</span>
                        {activeSession.date && <span className="text-xs font-medium text-gray-700">{activeSession.date}</span>}
                      </div>
                      <p className="text-xs text-gray-500">
                        Updated {formatUpdatedAt(activeSession.updated_at || activeSession.created_at)} · {activeSession.files?.length || 0} photos
                        {activeSession.service_by_details ? ` · Service by: ${activeSession.service_by_details.full_name || `${activeSession.service_by_details.first_name} ${activeSession.service_by_details.last_name}`.trim()}` : ""}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                      <div className="space-y-2">
                        <Label htmlFor={`oil-used-${activeSession.id}`} className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml)</Label>
                        <Input id={`oil-used-${activeSession.id}`} type="number" min="0" step="0.01" value={oilDraft} onChange={(event) => setOilDrafts((current) => ({ ...current, [activeSession.id]: event.target.value }))} />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"><Upload className="h-3.5 w-3.5 text-teal-600" /> Upload photos<input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => { handleAdditionalSessionFiles(activeSession.id, Array.from(event.target.files || [])); event.currentTarget.value = ""; }} /></label>
                          <Button type="button" variant="outline" size="sm" disabled={busySessionId === activeSession.id} onClick={() => { setCameraSessionId(activeSession.id); setIsCameraOpen(true); }} className="gap-2 border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"><Camera className="h-3.5 w-3.5" /> Take photo</Button>
                        </div>
                        {draftFiles.length > 0 && <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3">{draftFiles.map((item, index) => <div key={`${item.file.name}-${index}`} className="relative overflow-hidden rounded-lg border"><img src={item.url} alt={`New photo preview ${index + 1}`} className="h-28 w-full object-contain" /><Button type="button" variant="destructive" size="icon" aria-label="Remove selected photo" onClick={() => removeAdditionalSessionFile(activeSession.id, index)} className="absolute right-1 top-1 h-6 w-6"><X className="h-3 w-3" /></Button></div>)}</div>}
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {(activeSession.files || []).map((file) => {
                          const photoIndex = allGallery.findIndex((item) => item.file.id === file.id);
                          return (
                            <div key={file.id} className="overflow-hidden rounded-lg border">
                              <button type="button" onClick={() => setGalleryIndex(photoIndex)} aria-label={`View Session ${activeSession.session_number ?? ""} photo`} className="flex h-32 w-full items-center justify-center p-1">
                                <img src={file.image} alt={`Session ${activeSession.session_number ?? ""} photo`} className="max-h-full max-w-full object-contain" />
                              </button>
                            </div>
                          );
                        })}
                        {!activeSession.files?.length && <p className="col-span-full self-center text-sm text-gray-500">No photos in this session.</p>}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button type="button" size="sm" disabled={!hasChanges || busySessionId === activeSession.id} onClick={() => saveSessionChanges(activeSession)} className="gap-2 bg-teal-600 text-white">
                        {busySessionId === activeSession.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save session changes
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })()}
          </>
        ) : (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-gray-500">No sessions recorded yet. Click &ldquo;Add Session&rdquo; to create one.</p>
        )}
      </CardContent>
    </Card>

    <Dialog open={isAddSessionOpen} onOpenChange={setIsAddSessionOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Session #{nextSessionNumber}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="flex items-center gap-1.5 text-sm font-medium text-teal-700"><Droplets className="h-4 w-4" />Oil available: {oilInventoryLoading ? "Loading..." : oilInventoryError ? "Unavailable" : customerOilBalance ? `${Number(customerOilBalance.quantity_ml).toLocaleString()} ml` : "No inventory record"}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-session-date">Date</Label>
              <Input id="new-session-date" type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-session-oil" className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-teal-600" /> Oil used (ml) <span className="text-rose-600">*</span></Label>
              <Input id="new-session-oil" type="number" min="0" step="0.01" required value={oilQuantityUsed} onChange={(event) => setOilQuantityUsed(event.target.value)} />
            </div>
          </div>
          <div className="space-y-3">
            <Label>
              Session photos{" "}
              {imageRequired ? (
                <span className="text-rose-600">* (Required for session {nextSessionNumber})</span>
              ) : (
                <span className="font-normal text-gray-500">(optional)</span>
              )}
            </Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label htmlFor="choose-session-images" className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"><Upload className="h-4 w-4 text-teal-600" />Choose photos{selectedFiles.length > 0 ? ` · ${selectedFiles.length} selected` : ""}<input id="choose-session-images" type="file" accept="image/*" multiple className="sr-only" onChange={handleNewFiles} /></label>
              <Button type="button" variant="outline" onClick={() => { setCameraSessionId(null); setIsCameraOpen(true); }} className="h-10 gap-2 border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"><Camera className="h-4 w-4" />Take photo</Button>
            </div>
            {selectedFiles.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{previewUrls.map((url, index) => <div key={`${selectedFiles[index]?.name}-${index}`} className="relative overflow-hidden rounded-lg border"><img src={url} alt={`Selected photo ${index + 1}`} className="h-24 w-full object-contain" /><Button type="button" variant="destructive" size="icon" aria-label="Remove selected photo" onClick={() => removeSelectedFile(index)} className="absolute right-1 top-1 h-6 w-6"><X className="h-3 w-3" /></Button></div>)}</div>}
            {selectedFiles.length === 0 && (
              <p className={`text-xs ${imageRequired ? "font-medium text-rose-600" : "text-gray-500"}`}>
                {imageRequired ? `Images are required for session ${nextSessionNumber}.` : "Photos are optional. You can add them later."}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setIsAddSessionOpen(false)} disabled={isUploading}>Cancel</Button>
            <Button type="button" disabled={!oilQuantityUsed.trim() || isUploading} onClick={handleUpload} className="gap-2 bg-teal-600 text-white">{isUploading ? <><Loader2 className="h-4 w-4 animate-spin" />Saving...</> : <><Save className="h-4 w-4" />Save session</>}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={isCameraOpen} onOpenChange={(open) => { setIsCameraOpen(open); if (!open) setCameraSessionId(null); }}>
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

    <Dialog open={galleryIndex !== null && allGallery.length > 0} onOpenChange={(open) => { if (!open) setGalleryIndex(null); }}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Session {currentGalleryItem?.sessionNumber ?? ""} photos · {currentGalleryIndex + 1} of {allGallery.length}</DialogTitle>
        </DialogHeader>
        {currentGalleryItem && <div className="relative flex h-[70vh] min-h-[280px] items-center justify-center rounded-lg p-4">
          <img src={currentGalleryItem.file.image} alt={`Session ${currentGalleryItem.sessionNumber ?? ""} photo ${currentGalleryIndex + 1}`} className="max-h-full max-w-full object-contain" />
          {allGallery.length > 1 && <>
            <Button type="button" variant="secondary" size="icon" aria-label="Previous photo" onClick={() => moveGallery(-1)} className="absolute left-3 top-1/2 -translate-y-1/2"><ChevronLeft className="h-5 w-5" /></Button>
            <Button type="button" variant="secondary" size="icon" aria-label="Next photo" onClick={() => moveGallery(1)} className="absolute right-3 top-1/2 -translate-y-1/2"><ChevronRight className="h-5 w-5" /></Button>
          </>}
        </div>}
      </DialogContent>
    </Dialog>

    </>
  );
};
