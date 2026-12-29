import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, X } from "lucide-react";

function cameraError(e: unknown) {
  if (e instanceof DOMException) {
    if (e.name === "NotAllowedError")
      return "Kamerazugriff abgelehnt. Erlaube die Kamera im Browser oder wähle ein Foto.";
    if (e.name === "NotFoundError")
      return "Keine Kamera gefunden. Wähle ein Foto oder gib den Barcode ein.";
    if (e.name === "NotReadableError")
      return "Die Kamera ist belegt. Schließe andere Kamera-Apps und versuche es erneut.";
  }
  return "Kamera konnte nicht gestartet werden. Wähle ein Foto oder gib den Barcode ein.";
}

export function BarcodeScanner({
  close,
  found,
}: {
  close: () => void;
  found: (code: string) => void;
}) {
  const { t: tr } = useLanguage();

  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const running = useRef(0);
  const stream = useRef<MediaStream>();
  const timer = useRef<number>();
  const [error, fail] = useState("");
  const [status, set] = useState("");
  const [photo, reading] = useState(false);
  const available =
    window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  function stop() {
    running.current++;
    window.clearTimeout(timer.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = undefined;
    if (video.current) video.current.srcObject = null;
  }
  function finish(code: string) {
    stop();
    found(code);
  }
  async function start() {
    stop();
    const id = running.current;
    set("Kamera wird gestartet …");
    fail("");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      if (id !== running.current || !video.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const preview = video.current;
      preview.srcObject = media;
      await preview.play();
      const { createScanner } = await import("../lib/barcode");
      if (id !== running.current) return;
      const scan = createScanner();
      set(
        "Halte den Strichcode waagerecht in die Mitte. Lass links und rechts etwas Platz.",
      );
      let frames = 0;
      function frame() {
        if (id !== running.current) return;
        if (media.getVideoTracks()[0]?.readyState === "ended") {
          stop();
          set("");
          fail("Die Kamera wurde getrennt.");
          return;
        }
        const code = preview.readyState >= 2 ? scan(preview) : null;
        if (code) {
          finish(code);
          return;
        }
        if (++frames === 45)
          set(
            "Noch kein Treffer. Vermeide Spiegelungen und ändere langsam den Abstand.",
          );
        timer.current = window.setTimeout(frame, 200);
      }
      frame();
    } catch (e) {
      if (id === running.current) {
        stop();
        set("");
        fail(cameraError(e));
      }
    }
  }
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const pause = () => {
      if (document.hidden) {
        stop();
        set("");
        reading(false);
        fail("Scanner pausiert. Starte die Kamera erneut oder wähle ein Foto.");
      }
    };
    document.addEventListener("visibilitychange", pause);
    const request = available ? window.setTimeout(start, 0) : undefined;
    if (!available)
      fail(
        window.isSecureContext
          ? "Dieser Browser unterstützt keine Live-Kamera. Wähle ein Foto."
          : "Live-Scans benötigen HTTPS. Du kannst ein Barcode-Foto auswählen oder die Nummer eingeben.",
      );
    return () => {
      window.clearTimeout(request);
      stop();
      modal.close();
      document.removeEventListener("visibilitychange", pause);
    };
  }, []);
  async function readPhoto(file: File) {
    stop();
    const id = running.current;
    fail("");
    reading(true);
    set("Foto wird gelesen …");
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      const [, decoder] = await Promise.all([
        img.decode(),
        import("../lib/barcode"),
      ]);
      if (id !== running.current) return;
      const scan = decoder.createScanner();
      const code = scan(img) || scan(img, true);
      if (code) {
        finish(code);
        return;
      }
      fail(
        "Kein Barcode erkannt. Wähle ein scharfes Foto mit dem vollständigen Strichcode in der Mitte.",
      );
    } catch {
      if (id === running.current)
        fail("Foto konnte nicht gelesen werden. Versuche ein anderes Bild.");
    } finally {
      URL.revokeObjectURL(url);
      if (id === running.current) {
        reading(false);
        set("");
      }
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-labelledby="scan-title"
      className="m-auto max-h-[92dvh] w-[94vw] max-w-lg overflow-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 backdrop:bg-black/80"
    >
      <div className="row">
        <h2 id="scan-title">{tr("Barcode scannen")}</h2>
        <button
          className="secondary"
          type="button"
          aria-label={tr("Scanner schließen")}
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      <div
        className={
          !status || photo
            ? "hidden"
            : "relative mt-3 overflow-hidden rounded-xl bg-black"
        }
      >
        <video
          ref={video}
          muted
          playsInline
          autoPlay
          className="max-h-[42dvh] w-full object-contain"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-[6%] top-1/2 h-1/3 -translate-y-1/2 rounded-lg border-2 border-brand-500"
        />
      </div>
      <p role="status" className="my-3 text-sm">
        {tr(status)}
      </p>
      {error && (
        <p role="alert" className="mb-3 text-sm text-amber-200">
          {tr(error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {available && error && (
          <button type="button" className="action" onClick={start}>
            <Camera size={18} />
            {tr("Kamera starten")}
          </button>
        )}
        <button
          type="button"
          className="secondary gap-2"
          disabled={photo}
          onClick={() => {
            stop();
            set("");
            fail("Wähle ein Bild oder gib die Nummer ein.");
            dialog.current?.querySelector("input")?.click();
          }}
        >
          <ImagePlus size={18} />
          {tr("Foto auswählen")}
        </button>
        <input
          hidden
          className="!hidden"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void readPhoto(file);
          }}
        />
        <button type="button" className="secondary" onClick={close}>
          {tr("Nummer eingeben")}
        </button>
      </div>
      <p className="muted mt-3">
        {tr(
          "Das Bild bleibt auf deinem Gerät. Nur die erkannte Nummer geht an die Produktsuche.",
        )}
      </p>
    </dialog>
  );
}
