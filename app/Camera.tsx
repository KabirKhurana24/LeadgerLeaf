import { Camera as Icon, X, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
export function Camera({ upload }: { upload: (f: File) => void }) {
  const [shown, set] = useState(false),
    [error, fail] = useState(""),
    [photo, snap] = useState<Blob>(),
    [url, preview] = useState("");
  const native = useRef<HTMLInputElement>(null),
    video = useRef<HTMLVideoElement>(null);
  function close() {
    set(false);
    snap(undefined);
    fail("");
  }
  useEffect(() => {
    if (photo) {
      const u = URL.createObjectURL(photo);
      preview(u);
      return () => URL.revokeObjectURL(u);
    }
    if (!shown) return;
    let stopped = false,
      stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 2560 },
            height: { ideal: 1920 },
          },
        });
        if (stopped || !video.current) {
          stop();
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
      } catch {
        if (!stopped)
          fail(
            "Camera unavailable. Allow camera access on HTTPS or localhost, or choose a photo.",
          );
      }
    }
    start();
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", escape);
    return () => {
      stopped = true;
      stop();
      window.removeEventListener("keydown", escape);
    };
  }, [shown, photo]);
  function capture() {
    const el = video.current;
    if (!el?.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = el.videoWidth;
    c.height = el.videoHeight;
    c.getContext("2d")!.drawImage(el, 0, 0);
    c.toBlob(
      (b) => {
        if (b) snap(b);
      },
      "image/jpeg",
      0.96,
    );
  }
  return (
    <>
      <button className="cameraBtn" onClick={() => set(true)}>
        <Icon />
        Camera
      </button>
      <input
        ref={native}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            close();
            upload(file);
          }
          e.target.value = "";
        }}
      />
      {shown && (
        <div className="cameraShade">
          <div
            className="cameraBox"
            role="dialog"
            aria-modal="true"
            aria-label="Scan invoice"
          >
            <button onClick={close} aria-label="Close camera">
              <X />
            </button>
            <h2>Scan invoice</h2>
            <p>
              {error ||
                "Fit all four corners in the frame and keep the text sharp."}
            </p>
            {photo ? (
              <img alt="Invoice preview" src={url || undefined} />
            ) : (
              !error && <video ref={video} autoPlay muted playsInline />
            )}
            <div>
              {photo ? (
                <>
                  <button onClick={() => snap(undefined)}>
                    <RefreshCw />
                    Retake
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      upload(
                        new File([photo], "Scan-" + Date.now() + ".jpg", {
                          type: "image/jpeg",
                        }),
                      );
                      close();
                    }}
                  >
                    Use photo
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => native.current?.click()}>
                    Choose photo
                  </button>
                  {!error && (
                    <button className="primary" onClick={capture}>
                      <Icon />
                      Take photo
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
