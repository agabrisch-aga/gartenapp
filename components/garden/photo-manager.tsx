"use client";

import Image from "next/image";
import { Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { formatDate, today } from "@/lib/dates";
import { isSupportedImageType } from "@/lib/analyse";
import { isValidPhotoSize } from "@/lib/photos";
import { useResource } from "@/lib/use-resource";
import type { PhotoWithPlant, Plant } from "@/types";

export function PhotoManager() {
  const {
    data: photos,
    error: photosError,
    loading: photosLoading,
    reload: reloadPhotos,
  } = useResource<PhotoWithPlant[]>("/api/photos");
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<Plant[]>("/api/plants");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [plantId, setPlantId] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!cameraActive) {
      return;
    }

    const video = videoRef.current;
    const stream = streamRef.current;

    if (video && stream) {
      video.srcObject = stream;
      void video.play();
    }

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraActive]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError(null);

    if (file && !isSupportedImageType(file.type)) {
      setImage(null);
      setPreviewUrl(null);
      setError("Nur JPEG-, PNG- und WebP-Bilder werden unterstützt.");
      event.target.value = "";
      return;
    }

    if (file && !isValidPhotoSize(file.size)) {
      setImage(null);
      setPreviewUrl(null);
      setError("Das Bild ist größer als 2 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Kamera wird von diesem Browser nicht unterstützt. Du kannst auch eine Datei auswählen.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraReady(false);
      setCameraActive(true);
      setError(null);
    } catch {
      setError("Kamera konnte nicht geöffnet werden. Bitte Berechtigung erteilen.");
    }
  }

  function closeCamera() {
    setCameraActive(false);
    setCameraReady(false);
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError("Kamera ist noch nicht bereit.");
      return;
    }

    const maxDimension = 1280;
    const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");

    if (!context) {
      setError("Foto konnte nicht aufgenommen werden.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );

    if (!blob || !isValidPhotoSize(blob.size)) {
      setError("Foto ist zu groß oder konnte nicht erstellt werden.");
      return;
    }

    const file = new File([blob], `garten-${Date.now()}.jpg`, { type: "image/jpeg" });
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    closeCamera();
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!image) {
      setError("Bitte ein Bild auswählen.");
      return;
    }

    setSaving(true);
    setError(null);

    const formData = new FormData();
    formData.append("image", image);
    formData.append("plantId", plantId);
    formData.append("date", date);
    formData.append("note", note);

    try {
      const response = await fetch("/api/photos", { method: "POST", body: formData });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "Upload fehlgeschlagen.");
      }

      setImage(null);
      setPreviewUrl(null);
      setPlantId("");
      setDate(today());
      setNote("");
      await reloadPhotos();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(photo: PhotoWithPlant) {
    if (!window.confirm("Dieses Foto löschen?")) {
      return;
    }

    setError(null);

    try {
      await apiRequest("/api/photos", "DELETE", { id: photo.id });
      await reloadPhotos();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Löschen fehlgeschlagen.");
    }
  }

  const loading = photosLoading || plantsLoading;
  const loadError = photosError ?? plantsError;

  return (
    <div className="space-y-5">
      <Panel>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Bild">
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleImageChange}
              />
            </Field>
            <Field label="Pflanze (optional)">
              <Select value={plantId} onChange={(event) => setPlantId(event.target.value)}>
                <option value="">Keine Pflanze</option>
                {plants?.map((plant) => (
                  <option key={plant.id} value={plant.id}>
                    {plant.emoji} {plant.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Datum">
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Notiz (optional)">
              <Textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                placeholder="Was ist auf dem Foto zu sehen?"
              />
            </Field>
          </div>
          {cameraActive && (
            <div className="mt-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => setCameraReady(true)}
                className="w-full rounded-xl bg-forest"
              />
              <div className="mt-3 flex flex-wrap gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
                <Button type="button" onClick={capturePhoto} disabled={!cameraReady}>
                  Foto aufnehmen
                </Button>
                <Button type="button" variant="secondary" onClick={closeCamera}>
                  Kamera schließen
                </Button>
              </div>
            </div>
          )}

          {previewUrl && (
            <Image
              src={previewUrl}
              alt="Vorschau des Fotos"
              width={512}
              height={384}
              unoptimized
              className="mt-4 h-auto max-h-64 w-auto max-w-full rounded-xl object-cover"
            />
          )}
          <div className="mt-4 flex flex-wrap gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
            <Button type="button" variant="secondary" onClick={startCamera} disabled={cameraActive}>
              Kamera öffnen
            </Button>
            <Button type="submit" disabled={saving || !image}>
              {saving ? "Lade hoch …" : "Foto hochladen"}
            </Button>
          </div>
          {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
        </form>
      </Panel>

      {loading && <p className="text-sm text-muted">Fotos werden geladen …</p>}
      {loadError && <p className="text-sm text-terracotta">{loadError}</p>}
      {!loading && !loadError && photos?.length === 0 && (
        <p className="text-sm text-muted">Noch keine Fotos im Photo-Journal.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {photos?.map((photo) => (
          <Panel key={photo.id} className="p-4">
            <Image
              src={photo.url}
              alt={photo.note ?? "Pflanzenfoto"}
              width={400}
              height={300}
              unoptimized
              className="h-48 w-full rounded-xl object-cover"
            />
            <div className="mt-3 flex items-start justify-between gap-3">
              <div>
                {photo.plant && (
                  <p className="font-semibold text-forest">
                    {photo.plant.emoji} {photo.plant.name}
                  </p>
                )}
                <p className="text-xs text-muted">{formatDate(photo.date)}</p>
                {photo.note && <p className="mt-2 text-sm text-ink">{photo.note}</p>}
              </div>
              <Button
                variant="danger"
                className="px-2 py-1"
                onClick={() => void remove(photo)}
                aria-label="Foto löschen"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
