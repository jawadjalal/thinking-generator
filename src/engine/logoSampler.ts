/**
 * Client-side logo-to-matrix sampler.
 * Accepts any SVG, PNG, JPG, or WebP file, auto-crops its bounding box,
 * centers it with breathing room, and samples a clean boolean matrix at any grid resolution.
 */
export interface SampledLogo {
  name: string;
  image: HTMLImageElement;
}

export function loadLogoFile(file: File): Promise<SampledLogo> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Brand';
        resolve({ name: cleanName, image: img });
      };
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function sampleImageToMask(
  image: HTMLImageElement,
  gridSize: number,
  threshold: number, // 0.05 to 0.95
  invert: boolean
): boolean[][] {
  // 1. Render at 128x128 to detect bounding box and alpha vs opaque background
  const S = 128;
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = S;
  rawCanvas.height = S;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  if (!rawCtx) {
    return Array.from({ length: gridSize }, () => Array.from({ length: gridSize }, () => true));
  }

  rawCtx.clearRect(0, 0, S, S);
  const aspect = image.naturalWidth / Math.max(1, image.naturalHeight);
  let drawW = S;
  let drawH = S;
  if (aspect > 1) drawH = S / aspect;
  else drawW = S * aspect;
  rawCtx.drawImage(image, (S - drawW) / 2, (S - drawH) / 2, drawW, drawH);

  const imgData = rawCtx.getImageData(0, 0, S, S).data;

  // Detect whether image has meaningful transparency
  let transparentCount = 0;
  for (let i = 3; i < imgData.length; i += 4) {
    if (imgData[i] < 220) transparentCount++;
  }
  const hasAlpha = transparentCount > S * S * 0.08;

  // Estimate corner background brightness for opaque logos (e.g. black logo on white JPG)
  const cornerLuma =
    (0.299 * imgData[0] + 0.587 * imgData[1] + 0.114 * imgData[2]) / 255;

  const scoreAt = (x: number, y: number): number => {
    const idx = (y * S + x) * 4;
    const r = imgData[idx] / 255;
    const g = imgData[idx + 1] / 255;
    const b = imgData[idx + 2] / 255;
    const a = imgData[idx + 3] / 255;
    if (hasAlpha) {
      return a;
    }
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    // Distance from corner background brightness
    return Math.abs(luma - cornerLuma);
  };

  // Find tight bounding box of active pixels so logos fill the matrix cleanly
  let minX = S;
  let minY = S;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (scoreAt(x, y) > 0.12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = S - 1;
    maxY = S - 1;
  }

  // Make bounding box square around its center
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const boxX0 = cx - side / 2;
  const boxY0 = cy - side / 2;

  // 2. Super-sample each grid cell
  const mask: boolean[][] = [];
  for (let r = 0; r < gridSize; r++) {
    const rowArr: boolean[] = [];
    for (let c = 0; c < gridSize; c++) {
      let sum = 0;
      let samples = 0;
      const sub = 4;
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const u = (c + (sx + 0.5) / sub) / gridSize;
          const v = (r + (sy + 0.5) / sub) / gridSize;
          const px = Math.round(boxX0 + u * side);
          const py = Math.round(boxY0 + v * side);
          if (px >= 0 && px < S && py >= 0 && py < S) {
            sum += scoreAt(px, py);
          }
          samples++;
        }
      }
      const avg = sum / Math.max(1, samples);
      const active = avg >= threshold;
      rowArr.push(invert ? !active : active);
    }
    mask.push(rowArr);
  }

  // Ensure at least one cell is active so the canvas never goes blank
  const anyActive = mask.some((row) => row.some(Boolean));
  if (!anyActive) {
    const mid = Math.floor(gridSize / 2);
    mask[mid][mid] = true;
  }

  return mask;
}
