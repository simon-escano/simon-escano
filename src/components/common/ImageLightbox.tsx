import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZoomIn, ZoomOut, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';

export interface ImageLightboxProps {
  /** Image URLs; the arrows, keys and thumbnail strip appear only when there is more than one. */
  images: string[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Shown in the top bar and used as the image's alt text. */
  title: string;
}

/**
 * Full-screen pan & zoom viewer (rendered into document.body). Mount it only while it is open.
 * Keys: Esc closes, ←/→ change image, +/- zoom, 0 resets. Wheel zooms, drag pans, double-click toggles 2.5×.
 */
export const ImageLightbox: React.FC<ImageLightboxProps> = ({ images, index, onIndexChange, onClose, title }) => {
  const [zoomScale, setZoomScale] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const count = images.length;

  const resetZoomPan = () => {
    setZoomScale(1);
    setPanPosition({ x: 0, y: 0 });
    setIsDragging(false);
  };

  const zoomOut = () =>
    setZoomScale((prev) => {
      const next = Math.max(prev - 0.3, 1);
      if (next === 1) setPanPosition({ x: 0, y: 0 });
      return next;
    });

  const go = (delta: number) => {
    onIndexChange((index + delta + count) % count);
    resetZoomPan();
  };

  // Lock body scroll while open to prevent page interference
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && count > 1) go(-1);
      else if (e.key === 'ArrowRight' && count > 1) go(1);
      else if (e.key === '+' || e.key === '=') setZoomScale((prev) => Math.min(prev + 0.3, 4));
      else if (e.key === '-') zoomOut();
      else if (e.key === '0') resetZoomPan();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoomScale > 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      dragStartRef.current = { x: e.clientX - panPosition.x, y: e.clientY - panPosition.y };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging && zoomScale > 1) {
      setPanPosition({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch { }
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoomScale((prev) => {
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      const next = Math.min(Math.max(prev + delta, 1), 4);
      if (next === 1) setPanPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const handleDoubleClick = () => {
    if (zoomScale > 1) {
      resetZoomPan();
    } else {
      setZoomScale(2.5);
    }
  };

  if (typeof document === 'undefined' || !count) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-2xl flex flex-col justify-between select-none animate-in fade-in duration-200"
      onWheel={handleWheel}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Top Control Bar */}
      <div className="flex items-center justify-between text-white z-30 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/60 backdrop-blur-md gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="font-display text-sm sm:text-base font-medium truncate max-w-[180px] sm:max-w-md">{title}</span>
          {count > 1 && (
            <span className="text-xs font-mono text-white/50 flex-shrink-0">
              [{index + 1}/{count}]
            </span>
          )}
          <span className="hidden sm:inline-flex px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono text-brand-orange">
            {Math.round(zoomScale * 100)}%
          </span>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <button
            onClick={() => setZoomScale((prev) => Math.min(prev + 0.3, 4))}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={zoomOut}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Zoom Out (-)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={resetZoomPan}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Reset View (0)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/40 text-red-300 transition-colors ml-1 sm:ml-2"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Image Viewport with Pointer Drag Capture & Double Tap Zoom */}
      <div
        className={`relative flex-1 flex items-center justify-center overflow-hidden touch-none ${zoomScale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
          }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      >
        <img
          src={images[index] ?? images[0]}
          alt={title}
          style={{
            transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomScale})`,
            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
          }}
          className="max-h-[72vh] sm:max-h-[80vh] max-w-[92vw] object-contain pointer-events-none select-none rounded-xl shadow-2xl"
          draggable={false}
        />

        {/* Left/Right Floating Carousel Navigation */}
        {count > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 p-2.5 sm:p-3.5 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-lg transition-all shadow-xl hover:scale-105 z-30"
              title="Previous Image"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 p-2.5 sm:p-3.5 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-lg transition-all shadow-xl hover:scale-105 z-30"
              title="Next Image"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnails Carousel Strip */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-2 px-4 py-3 border-t border-white/10 bg-black/60 backdrop-blur-md z-30 overflow-x-auto max-w-full flex-shrink-0">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => {
                onIndexChange(idx);
                resetZoomPan();
              }}
              className={`w-14 sm:w-16 h-10 sm:h-11 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0 ${index === idx
                ? 'border-brand-orange ring-2 ring-brand-orange/40 scale-105 shadow-md'
                : 'border-white/20 opacity-50 hover:opacity-100'
                }`}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
};

export default ImageLightbox;
