"use client";

import { useEffect, useRef, useState } from "react";

const FRAME = 256;

export function AvatarCropDialog({
  imageData,
  onCancel,
  onConfirm,
}: {
  imageData: string;
  onCancel: () => void;
  onConfirm: (imageData: string) => void;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const baseScale = size.width && size.height ? Math.max(FRAME / size.width, FRAME / size.height) : 1;
  const renderedWidth = size.width * baseScale * zoom;
  const renderedHeight = size.height * baseScale * zoom;
  const maxX = Math.max(0, (renderedWidth - FRAME) / 2);
  const maxY = Math.max(0, (renderedHeight - FRAME) / 2);

  function clamp(next: { x: number; y: number }) {
    return { x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) };
  }

  useEffect(() => {
    const image = new Image();
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = imageData;
  }, [imageData]);

  function onZoom(value: number) {
    setZoom(value);
    const width = size.width * baseScale * value;
    const height = size.height * baseScale * value;
    const limitX = Math.max(0, (width - FRAME) / 2);
    const limitY = Math.max(0, (height - FRAME) / 2);
    setPan((current) => ({ x: Math.max(-limitX, Math.min(limitX, current.x)), y: Math.max(-limitY, Math.min(limitY, current.y)) }));
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setPan(clamp({ x: drag.current.panX + event.clientX - drag.current.x, y: drag.current.panY + event.clientY - drag.current.y }));
  }

  function crop() {
    if (!size.width || !size.height) return;
    const scale = baseScale * zoom;
    const cropSize = FRAME / scale;
    const sx = Math.max(0, Math.min(size.width - cropSize, (size.width - cropSize) / 2 - pan.x / scale));
    const sy = Math.max(0, Math.min(size.height - cropSize, (size.height - cropSize) / 2 - pan.y / scale));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, sx, sy, cropSize, cropSize, 0, 0, 512, 512);
      onConfirm(canvas.toDataURL("image/jpeg", 0.88));
    };
    image.src = imageData;
  }

  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-navy/55 p-3 sm:items-center" role="presentation">
    <section role="dialog" aria-modal="true" aria-labelledby="avatar-crop-title" className="w-full max-w-[430px] rounded-[24px] bg-white p-5 shadow-2xl">
      <p className="section-kicker">Foto profil</p>
      <h2 id="avatar-crop-title" className="mt-1 text-xl font-semibold text-navy">Atur foto kamu</h2>
      <p className="mt-1 text-xs leading-5 text-muted">Geser foto dan atur zoom. Area lingkaran akan menjadi foto profil.</p>
      <div
        className="avatar-crop-frame mx-auto mt-5"
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y }; }}
        onPointerMove={onPointerMove}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        {size.width ? (
          // Preview uses a client-side data URL so image optimization is not applicable.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageData} alt="Pratinjau crop foto profil" draggable={false} style={{ width: renderedWidth, height: renderedHeight, transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))` }} />
        ) : null}
      </div>
      <label className="mt-5 block text-xs font-medium text-muted">Zoom
        <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => onZoom(Number(event.target.value))} className="mt-2 w-full accent-teal" />
      </label>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className="h-11 rounded-full border border-line text-sm font-medium text-navy">Batal</button>
        <button type="button" disabled={!size.width} onClick={crop} className="h-11 rounded-full bg-brown text-sm font-medium text-white disabled:opacity-50">Pakai foto</button>
      </div>
    </section>
  </div>;
}
