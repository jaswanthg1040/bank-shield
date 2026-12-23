import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { ImageUp, X } from 'lucide-react';

interface QRScannerModalProps {
  onClose: () => void;
  onScan: (value: string) => void;
}

export function QRScannerModal({ onClose, onScan }: QRScannerModalProps) {
  const [cameraError, setCameraError] = useState('');
  const onCloseRef = useRef(onClose);
  const onScanRef = useRef(onScan);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
    onScanRef.current = onScan;
  }, [onClose, onScan]);

  useEffect(() => {
    let cancelled = false;
    const scanner = new Html5Qrcode('bankshield-qr-reader', {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    });
    scannerRef.current = scanner;

    const startScanner = async () => {
      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (!cancelled) {
              onScanRef.current(decodedText);
              onCloseRef.current();
            }
          },
          () => {},
        );
        if (cancelled && scanner.isScanning) {
          await scanner.stop();
          scanner.clear();
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Could not start the camera. Allow camera access, or upload an image containing the QR code.',
          );
        }
      }
    };

    void startScanner();
    return () => {
      cancelled = true;
      if (scanner.isScanning) {
        void scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
  }, []);

  const handleQRImage = async (file?: File) => {
    if (!file) return;
    const scanner = scannerRef.current;
    if (!scanner) {
      setCameraError('The QR scanner is still starting. Try again in a moment.');
      return;
    }

    setCameraError('');
    try {
      if (scanner.isScanning) await scanner.stop();
      const contents = await scanner.scanFile(file, false);
      onScanRef.current(contents);
      onCloseRef.current();
    } catch {
      setCameraError('Could not find a readable QR code in that image.');
    } finally {
      if (qrImageInputRef.current) qrImageInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-scanner-title"
        className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="qr-scanner-title" className="text-lg font-semibold text-[#0B1E3A]">
              Scan a QR code
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Point your camera at a banking link QR code.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR scanner"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0B1E3A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div id="bankshield-qr-reader" className="overflow-hidden rounded-xl" />
        {cameraError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {cameraError}
          </p>
        )}
        <button
          type="button"
          onClick={() => qrImageInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-[#0B1E3A] hover:bg-slate-50"
        >
          <ImageUp className="h-4 w-4" aria-hidden="true" />
          Upload QR image
        </button>
        <input
          ref={qrImageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Choose an image containing a QR code"
          onChange={(event) => void handleQRImage(event.target.files?.[0])}
        />
        <p className="mt-3 text-xs text-slate-500">
          Scanned content will be added to the link field for review before checking.
        </p>
      </section>
    </div>
  );
}
