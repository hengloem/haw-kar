import { Injectable } from '@angular/core';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import { Guest } from '../models/guest.model';

export interface BatchProgress {
  current: number;
  total: number;
  percent: number;
  guestName: string;
}

@Injectable({
  providedIn: 'root'
})
export class QrGeneratorService {
  private fontLoaded = false;

  async ensureFontLoaded(): Promise<void> {
    if (this.fontLoaded) return;
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const testSpan = document.createElement('span');
      testSpan.style.fontFamily = '"Khmer OS Muol Light"';
      testSpan.style.position = 'absolute';
      testSpan.style.left = '-9999px';
      testSpan.textContent = 'ភ្ញៀវកិត្តិយស';
      document.body.appendChild(testSpan);
      await new Promise(resolve => setTimeout(resolve, 300));
      testSpan.remove();
      this.fontLoaded = true;
    } catch (e) {
      console.warn('Font loading check error', e);
    }
  }

  getGreeting(title?: string): string {
    const greetings: Record<string, string> = {
      'លោក': 'លោក',
      'លោកស្រី': 'លោកស្រី',
      'លោកគ្រូ': 'លោកគ្រូ',
      'កញ្ញា': 'កញ្ញា',
      'អ្នក': 'អ្នក',
      'សម្លាញ់': 'សម្លាញ់',
      'តេគុណ': 'តេគុណ',
      'ឯកឧត្តម': 'ឯកឧត្តម',
      'លោកជំទាវ': 'លោកជំទាវ'
    };
    return greetings[title || ''] || (title ? title : 'ភ្ញៀវកិត្តិយស');
  }

  getFullName(guest: Guest): string {
    const greeting = this.getGreeting(guest.title);
    return `${greeting} ${guest.name || ''}`.trim() || 'ភ្ញៀវកិត្តិយស';
  }

  /**
   * Generates a 2x retina PNG Blob of the personalized invitation card
   */
  async generateCardBlob(guest: Guest): Promise<{ blob: Blob; filename: string }> {
    await this.ensureFontLoaded();

    const canvas = document.createElement('canvas');
    canvas.width = 857 * 2;
    canvas.height = 450 * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot get canvas context');

    // 1. Draw Background Image
    const bg = new Image();
    bg.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      bg.onload = resolve;
      bg.onerror = () => {
        // Fallback drawing if image fails to load
        ctx.fillStyle = '#800020';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        resolve(null);
      };
      bg.src = 'assets/images/qr-code-cover.png';
    });

    if (bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    }

    // 2. Draw Guest Name
    const fullName = this.getFullName(guest);
    ctx.font = '32px "Khmer OS Muol Light", "Kantumruy Pro", sans-serif';
    ctx.fillStyle = 'rgb(245, 184, 15)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 0;

    const textX = (450 + 120) * 2;
    const textY = (90 + 33.5) * 2;
    ctx.fillText(fullName, textX, textY);
    ctx.shadowColor = 'transparent';

    // 3. Draw QR Code
    const qrUrl = guest.url || `https://engagement.loemheng.com/?gid=${guest.gid}`;
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, qrUrl, {
      width: 150 * 2,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#000000', light: '#ffffff' }
    });

    const qrX = 503 * 2;
    const qrY = 190 * 2;
    const qrSize = 150 * 2;

    // White backing box with border
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX, qrY, qrSize, qrSize);

    const qrPadding = 20;
    ctx.drawImage(
      qrCanvas,
      qrX + qrPadding,
      qrY + qrPadding,
      qrSize - (qrPadding * 2),
      qrSize - (qrPadding * 2)
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('Canvas blob failed')), 'image/png');
    });

    const filename = `${fullName.replace(/[/\\?%*:|"<>]/g, '_')}.png`;
    return { blob, filename };
  }

  /**
   * Triggers download of a single guest invitation card
   */
  async downloadSingle(guest: Guest): Promise<void> {
    const { blob, filename } = await this.generateCardBlob(guest);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Batch generates cards for all guests and downloads as a ZIP
   */
  async downloadBatchZip(
    guests: Guest[],
    onProgress?: (progress: BatchProgress) => void
  ): Promise<void> {
    const zip = new JSZip();
    const total = guests.length;

    for (let i = 0; i < total; i++) {
      const guest = guests[i];
      const { blob, filename } = await this.generateCardBlob(guest);
      zip.file(filename, blob);

      if (onProgress) {
        onProgress({
          current: i + 1,
          total,
          percent: Math.round(((i + 1) / total) * 100),
          guestName: this.getFullName(guest)
        });
      }
      // Small pause to prevent UI freezing
      await new Promise(r => setTimeout(r, 80));
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.download = `QR-Invitations-${dateStr}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
