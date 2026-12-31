"use client";
import { useState, useRef, useEffect } from "react";

type Status = "idle" | "processing" | "done" | "error";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = status === "processing";

  // Create and clean up the thumbnail URL
  useEffect(() => {
    if (!file) return setPreviewUrl(null);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Free the old result when it is replaced
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  function pickFile(next: File | null) {
    if (busy || !next) return;
    setResultUrl(null);
    if (!["image/png", "image/jpeg"].includes(next.type)) {
      setFile(null);
      setError("That file type isn't supported. Choose a PNG or JPEG.");
      setStatus("error");
      return;
    }
    setFile(next);
    setError("");
    setStatus("idle");
  }

  async function handleProcess() {
    if (!file) return;
    setStatus("processing");
    setError("");
    setResultUrl(null);

    const form = new FormData();
    form.append("file", file);
    form.append("user_id", "demo-user"); // Replace with the logged-in user's ID later.

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/process`, { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `HTTP ${res.status}`);
      }
      const blob = await res.blob();
      setResultUrl(URL.createObjectURL(blob));
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Processing failed");
      setStatus("error");
    }
  }

  return (
    <main className="stage">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="flare" aria-hidden="true" />

      <section className="shell">
        <h1>AI Image Metadata Cleaner</h1>
        <p className="lead">Remove C2PA metadata from images made with ChatGPT or Gemini.</p>

        <button
          type="button"
          className={`drop ${dragging ? "over" : ""} ${busy ? "scanning" : ""}`}
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files?.[0] || null);
          }}
        >
          {previewUrl ? (
            <>
              <img src={previewUrl} alt="Selected image preview" />
              <span className="name">{file?.name}</span>
              <span className="hint">Click or drop to replace</span>
            </>
          ) : (
            <>
              <span className="big">Drop your image here</span>
              <span className="hint">or click to browse. PNG or JPEG.</span>
            </>
          )}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          hidden
          onChange={(e) => {
            pickFile(e.target.files?.[0] || null);
            e.target.value = ""; // lets the same file be picked again
          }}
        />

        <button type="button" className="action" onClick={handleProcess} disabled={!file || busy}>
          {busy ? "Removing metadata…" : "Remove metadata"}
        </button>

        <div aria-live="polite">
          {status === "error" && <p className="error">{error}</p>}
          {status === "done" && resultUrl && (
            <div className="done">
              <p>Metadata removed</p>
              <a href={resultUrl} download={`cleaned-${file?.name}`}>
                Download cleaned image
              </a>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800&family=Barlow:wght@400;500;600&display=swap');

body { margin: 0; background: #01030f; }
.stage * { box-sizing: border-box; }
.stage {
  position: relative; overflow: hidden; min-height: 100vh;
  display: grid; place-items: center; padding: 48px 20px;
  font-family: 'Barlow', system-ui, sans-serif; color: #d8ecff;
  background:
    radial-gradient(ellipse 80% 50% at 50% -5%, #0a3cff88, transparent 70%),
    radial-gradient(ellipse 60% 35% at 50% 108%, #00c8ff55, transparent 70%),
    #01030f;
}
/* rain */
.stage::before {
  content: ""; position: absolute; inset: -100% 0 0; pointer-events: none; opacity: .13;
  background: repeating-linear-gradient(105deg, transparent 0 23px, #7fd4ff 23px 24px, transparent 24px 61px);
  -webkit-mask: repeating-linear-gradient(#000 0 30px, transparent 30px 110px);
          mask: repeating-linear-gradient(#000 0 30px, transparent 30px 110px);
  animation: rain 1.1s linear infinite;
}
/* anamorphic lens streak */
.flare {
  position: absolute; left: 0; right: 0; top: 22%; height: 2px; pointer-events: none;
  background: linear-gradient(90deg, transparent, #1f6bff 30%, #bff0ff 50%, #1f6bff 70%, transparent);
  box-shadow: 0 0 18px 4px #0066ffaa, 0 0 70px 14px #0044ff55;
  opacity: .55;
}
.shell { position: relative; width: 100%; max-width: 560px; text-align: center; }
.stage h1 {
  margin: 0 0 12px; font-family: 'Big Shoulders Display', Impact, sans-serif;
  font-size: clamp(2.6rem, 9vw, 4.5rem); line-height: .95; color: #f2fbff;
  text-shadow: 0 0 6px #7fe3ff, 0 0 22px #0a84ff, 0 0 60px #003cff;
}
.lead { margin: 0 0 36px; color: #8fb4e8; line-height: 1.5; }
.drop {
  position: relative; overflow: hidden; width: 100%; min-height: 230px; padding: 24px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  font: inherit; color: inherit; cursor: pointer;
  background: #030a26cc; border: 2px solid #38b6ff; border-radius: 4px;
  box-shadow: 0 0 8px #38b6ff, 0 0 32px #0055ff99, inset 0 0 40px #0047ff55;
  transition: box-shadow .2s, background .2s;
}
.drop:hover:not(:disabled), .drop.over {
  background: #06154acc;
  box-shadow: 0 0 14px #7fe3ff, 0 0 55px #0066ff, inset 0 0 70px #0066ff88;
}
.drop:disabled { cursor: wait; }
.drop img { max-height: 150px; max-width: 100%; border-radius: 2px; }
.big { font-size: 1.35rem; font-weight: 600; }
.name { font-weight: 500; overflow-wrap: anywhere; }
.hint { color: #7fa6de; font-size: .9rem; }
.scanning::after {
  content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px;
  background: #bff0ff; box-shadow: 0 0 20px 8px #008cff;
  animation: scan 1.4s ease-in-out infinite alternate;
}
.action, .done a {
  display: block; width: 100%; margin-top: 20px; padding: 16px;
  font: 600 1.05rem 'Barlow', system-ui, sans-serif; text-align: center; text-decoration: none;
  border-radius: 4px; cursor: pointer; transition: box-shadow .2s, filter .2s;
}
.action {
  border: 0; color: #fff; background: linear-gradient(90deg, #0030d9, #0077ff, #0030d9);
  box-shadow: 0 0 22px #0066ffaa;
}
.action:hover:not(:disabled) { filter: brightness(1.2); box-shadow: 0 0 40px #0088ff; }
.action:disabled { cursor: not-allowed; color: #6f8cc0; background: #0a1640; box-shadow: none; }
.done p { margin: 24px 0 0; color: #7fe3ff; }
.done a { margin-top: 10px; color: #01030f; background: #7fe3ff; box-shadow: 0 0 30px #38b6ff; }
.error { color: #ff7a93; text-shadow: 0 0 12px #ff2d5588; }
.stage button:focus-visible, .stage a:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }

@keyframes rain { to { transform: translateY(50%); } }
@keyframes scan { to { top: calc(100% - 3px); } }
@media (prefers-reduced-motion: reduce) {
  .stage::before, .scanning::after { animation: none; }
}
`;