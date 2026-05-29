/**
 * Hook to render a QR code onto a canvas element.
 *
 * Watches the source value and re-renders the QR code whenever it changes.
 * Falls back to an error message if the value cannot be encoded.
 */

import { useEffect, type RefObject } from "react";
import QRCode from "qrcode";
import { COLORS, QR_SIZE } from "../constants";

export const useQrCanvas = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  sourceValue: string
): void => {
  useEffect(() => {
    let isCancelled = false;

    const renderQr = async (): Promise<void> => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const context = canvas.getContext("2d");
      if (!context) return;

      /* Clear to white */
      context.fillStyle = COLORS.qrLight;
      context.fillRect(0, 0, QR_SIZE, QR_SIZE);

      if (!sourceValue) return;

      try {
        await QRCode.toCanvas(canvas, sourceValue, {
          width: QR_SIZE,
          margin: 2,
          errorCorrectionLevel: "M",
          color: {
            dark: COLORS.qrDark,
            light: COLORS.qrLight,
          },
        });
      } catch {
        if (!isCancelled) {
          context.fillStyle = COLORS.canvasErrorText;
          context.font = "600 14px Inter, system-ui, sans-serif";
          context.textAlign = "center";
          context.fillText("Could not generate QR", QR_SIZE / 2, QR_SIZE / 2);
        }
      }
    };

    void renderQr();
    return () => {
      isCancelled = true;
    };
  }, [canvasRef, sourceValue]);
};
