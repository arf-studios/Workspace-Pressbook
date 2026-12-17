import * as THREE from 'three';
import {
  AGENCY_CONTACT,
  type JournalistDossier,
  type LogbookEntry,
} from '../data/dossiers';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 8,
): number {
  const words = text.split(' ');
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      linesDrawn += 1;
      if (linesDrawn >= maxLines) return y;
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y);
  }
  return y;
}

export function createLinenBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, 0, 1, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 4);
  return tex;
}

export function createPaperEdgeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE3D3';
    ctx.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 128; x += 3) {
      ctx.fillStyle =
        x % 6 === 0 ? 'rgba(54, 46, 36, 0.14)' : 'rgba(255, 252, 244, 0.25)';
      ctx.fillRect(x, 0, 1, 256);
    }
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, 'rgba(30,24,18,0.12)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(30,24,18,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createCoverTexture(
  item: JournalistDossier,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bgGrad = ctx.createLinearGradient(0, 0, 640, 920);
    bgGrad.addColorStop(0, item.theme.clothAccent);
    bgGrad.addColorStop(0.45, item.theme.coverBg);
    bgGrad.addColorStop(1, '#12100E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 640, 920);

    const spineCrease = ctx.createLinearGradient(0, 0, 52, 0);
    spineCrease.addColorStop(0, 'rgba(0,0,0,0.45)');
    spineCrease.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    spineCrease.addColorStop(0.75, 'rgba(255,255,255,0.08)');
    spineCrease.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineCrease;
    ctx.fillRect(0, 0, 52, 920);

    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 920; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }

    ctx.strokeStyle = item.theme.foil;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 44, 548, 832);
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1;
    ctx.strokeRect(58, 54, 528, 812);
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText(`${item.code}  ·  ${item.ph.toUpperCase()}`, 84, 114);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.72;
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.desk.toUpperCase(), 84, 148);
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(84, 182, 86, 2);

    ctx.fillStyle = item.theme.coverFg;
    ctx.font = 'italic 500 76px "Playfair Display", Georgia, serif';
    const nameWords = item.name.split(' ');
    let yPos = 352;
    nameWords.forEach((word) => {
      ctx.fillText(word, 84, yPos);
      yPos += 84;
    });

    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(84, yPos + 14, 130, 2);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.88;
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, item.role, 84, yPos + 58, 460, 34, 2);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = item.theme.foil;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(84, 774);
    ctx.lineTo(560, 774);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText(item.city.toUpperCase(), 84, 814);

    ctx.fillStyle = item.theme.coverFg;
    ctx.globalAlpha = 0.78;
    ctx.textAlign = 'right';
    ctx.fillText(
      `${item.coverage.length} LIPUTAN · ${item.experience.toUpperCase()}`,
      560,
      814,
    );
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createSpineTexture(
  item: JournalistDossier,
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = item.theme.coverBg;
    ctx.fillRect(0, 0, 160, 920);

    const grad = ctx.createLinearGradient(0, 0, 160, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.34)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 920);

    ctx.fillStyle = item.theme.foil;
    ctx.fillRect(18, 64, 124, 5);
    ctx.fillRect(18, 82, 124, 2);
    ctx.fillRect(18, 836, 124, 2);
    ctx.fillRect(18, 851, 124, 5);

    ctx.fillStyle = item.theme.foil;
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.code, 80, 134);

    ctx.save();
    ctx.translate(80, 470);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = item.theme.coverFg;
    ctx.font = 'italic 500 40px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.name, 0, -10);

    ctx.fillStyle = item.theme.foil;
    ctx.font = '400 18px "IBM Plex Mono", monospace';
    ctx.fillText(item.ph.toUpperCase(), 0, 28);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Draws a museum-grade monochrome/bronze studio editorial portrait on canvas
 * for the open book's right page ("Foto Jurnalis").
 */
function drawEditorialPortrait(
  ctx: CanvasRenderingContext2D,
  item: JournalistDossier,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Normalize coordinate system to 600x680 studio portrait canvas so any box size renders crisply
  ctx.translate(x, y);
  ctx.scale(w / 600, h / 680);
  const bx = 0;
  const by = 0;
  const bw = 600;
  const bh = 680;

  // Studio backdrop gradient
  const bg = ctx.createRadialGradient(
    bx + bw * 0.5,
    by + bh * 0.36,
    24,
    bx + bw * 0.5,
    by + bh * 0.5,
    bw * 0.85,
  );
  bg.addColorStop(0, item.portrait.backdrop);
  bg.addColorStop(0.65, '#191714');
  bg.addColorStop(1, '#0F0E0C');
  ctx.fillStyle = bg;
  ctx.fillRect(bx, by, bw, bh);

  // Warm key studio rim glow behind shoulders
  const rim = ctx.createRadialGradient(
    bx + bw * 0.52,
    by + bh * 0.34,
    20,
    bx + bw * 0.52,
    by + bh * 0.34,
    bw * 0.44,
  );
  rim.addColorStop(0, `${item.portrait.accent}44`);
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(bx, by, bw, bh);

  // Subtle architectural studio lines
  ctx.strokeStyle = 'rgba(232,213,183,0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.14, by);
  ctx.lineTo(bx + bw * 0.14, by + bh);
  ctx.moveTo(bx + bw * 0.86, by);
  ctx.lineTo(bx + bw * 0.86, by + bh);
  ctx.stroke();

  const cx = bx + bw * 0.5;
  const headY = by + bh * 0.36;

  // Shoulders / Editorial Blazer silhouette
  ctx.fillStyle = item.portrait.blazer;
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.42, by + bh + 10);
  ctx.quadraticCurveTo(cx - bw * 0.36, by + bh * 0.65, cx - bw * 0.14, by + bh * 0.58);
  ctx.lineTo(cx + bw * 0.14, by + bh * 0.58);
  ctx.quadraticCurveTo(cx + bw * 0.36, by + bh * 0.65, cx + bw * 0.42, by + bh + 10);
  ctx.closePath();
  ctx.fill();

  // Blazer lapel highlight
  ctx.strokeStyle = `${item.portrait.accent}55`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 42, by + bh * 0.6);
  ctx.lineTo(cx, by + bh * 0.78);
  ctx.lineTo(cx + 42, by + bh * 0.6);
  ctx.stroke();

  // Inner shirt / collar
  ctx.fillStyle = '#E8E1D5';
  ctx.beginPath();
  ctx.moveTo(cx - 34, by + bh * 0.58);
  ctx.lineTo(cx, by + bh * 0.75);
  ctx.lineTo(cx + 34, by + bh * 0.58);
  ctx.closePath();
  ctx.fill();

  // Optional press lanyard / lapel mic accent
  ctx.strokeStyle = item.portrait.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 24, by + bh * 0.62);
  ctx.lineTo(cx - 10, by + bh * 0.92);
  ctx.moveTo(cx + 24, by + bh * 0.62);
  ctx.lineTo(cx + 10, by + bh * 0.92);
  ctx.stroke();

  // Neck
  ctx.fillStyle = '#C7A98F';
  ctx.fillRect(cx - 24, headY + 62, 48, 66);

  // Back hair / headscarf drape for female portraits
  if (item.portrait.gender === 'female') {
    ctx.fillStyle = item.portrait.scarf ? item.theme.coverBg : '#1A1614';
    ctx.beginPath();
    ctx.ellipse(cx, headY + 18, 92, 114, 0, 0, Math.PI * 2);
    ctx.fill();
    if (item.portrait.scarf) {
      ctx.fillStyle = item.theme.coverBg;
      ctx.beginPath();
      ctx.moveTo(cx - 88, headY + 46);
      ctx.quadraticCurveTo(cx, headY + 148, cx + 88, headY + 46);
      ctx.lineTo(cx + 105, by + bh * 0.72);
      ctx.lineTo(cx - 105, by + bh * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `${item.portrait.accent}55`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // Head / Warm documentary skin tone with studio lighting shading
  const faceGrad = ctx.createRadialGradient(
    cx - 20,
    headY - 18,
    12,
    cx,
    headY + 8,
    92,
  );
  faceGrad.addColorStop(0, '#E3C6AB');
  faceGrad.addColorStop(0.7, '#C4A082');
  faceGrad.addColorStop(1, '#8E6E54');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, headY, 68, 84, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top Hair contour (non-scarf)
  if (!item.portrait.scarf) {
    ctx.fillStyle = '#181412';
    ctx.beginPath();
    ctx.ellipse(cx, headY - 46, 70, 46, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 69, headY - 38);
    ctx.quadraticCurveTo(cx - 16, headY - 66, cx + 69, headY - 30);
    ctx.lineTo(cx + 68, headY - 56);
    ctx.quadraticCurveTo(cx, headY - 102, cx - 68, headY - 56);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle editorial facial features
  ctx.strokeStyle = 'rgba(28, 22, 18, 0.55)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 40, headY - 14);
  ctx.quadraticCurveTo(cx - 24, headY - 20, cx - 10, headY - 14);
  ctx.moveTo(cx + 10, headY - 14);
  ctx.quadraticCurveTo(cx + 24, headY - 20, cx + 40, headY - 14);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#241D18';
  ctx.beginPath();
  ctx.ellipse(cx - 24, headY - 2, 5.5, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 24, headY - 2, 5.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional glasses
  if (item.portrait.glasses) {
    ctx.strokeStyle = item.portrait.accent;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(cx - 44, headY - 14, 34, 24);
    ctx.strokeRect(cx + 10, headY - 14, 34, 24);
    ctx.beginPath();
    ctx.moveTo(cx - 10, headY - 3);
    ctx.lineTo(cx + 10, headY - 3);
    ctx.stroke();
  }

  // Nose & calm confident smile
  ctx.strokeStyle = 'rgba(72, 50, 36, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, headY - 2);
  ctx.lineTo(cx - 3, headY + 22);
  ctx.lineTo(cx + 4, headY + 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(66, 42, 32, 0.65)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx - 18, headY + 42);
  ctx.quadraticCurveTo(cx, headY + 50, cx + 18, headY + 42);
  ctx.stroke();

  // Press accreditation badge in bottom-right of portrait
  ctx.fillStyle = 'rgba(14, 13, 11, 0.84)';
  ctx.fillRect(bx + bw - 192, by + bh - 62, 168, 42);
  ctx.strokeStyle = `${item.portrait.accent}99`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + bw - 192, by + bh - 62, 168, 42);
  ctx.fillStyle = item.portrait.accent;
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`PERS · ${item.code}`, bx + bw - 108, by + bh - 35);
  ctx.textAlign = 'left';

  // Photographic viewfinder corner marks
  ctx.strokeStyle = `${item.portrait.accent}88`;
  ctx.lineWidth = 2;
  const m = 22;
  const l = 24;
  ctx.beginPath();
  ctx.moveTo(bx + m, by + m + l); ctx.lineTo(bx + m, by + m); ctx.lineTo(bx + m + l, by + m);
  ctx.moveTo(bx + bw - m - l, by + m); ctx.lineTo(bx + bw - m, by + m); ctx.lineTo(bx + bw - m, by + m + l);
  ctx.moveTo(bx + m, by + bh - m - l); ctx.lineTo(bx + m, by + bh - m); ctx.lineTo(bx + m + l, by + bh - m);
  ctx.stroke();

  ctx.restore();
}

export function drawInnerPageToCanvas(
  canvas: HTMLCanvasElement,
  item: JournalistDossier,
  side: 'left' | 'right',
  pageIndex: number,
  relatedLogs: LogbookEntry[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#F5F0E4';
  ctx.fillRect(0, 0, W, H);

  const paperGrad = ctx.createLinearGradient(0, 0, 0, H);
  paperGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  paperGrad.addColorStop(1, 'rgba(180,165,140,0.14)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  if (side === 'left') {
    const gutter = ctx.createLinearGradient(W - 74, 0, W, 0);
    gutter.addColorStop(0, 'rgba(0,0,0,0)');
    gutter.addColorStop(1, 'rgba(28,22,16,0.24)');
    ctx.fillStyle = gutter;
    ctx.fillRect(W - 74, 0, 74, H);
  } else {
    const gutter = ctx.createLinearGradient(0, 0, 74, 0);
    gutter.addColorStop(0, 'rgba(28,22,16,0.24)');
    gutter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, 74, H);
  }

  const padX = 64;
  const contentW = W - padX * 2;

  if (pageIndex === 0 && side === 'left') {
    ctx.fillStyle = '#7A6146';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(`BIODATA JURNALIS  ·  ${item.code}`, padX, 78);

    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 98);
    ctx.lineTo(W - padX, 98);
    ctx.stroke();

    ctx.fillStyle = '#1C1915';
    ctx.font = 'italic 500 58px "Playfair Display", Georgia, serif';
    ctx.fillText(item.name, padX, 178);

    ctx.fillStyle = '#7A6146';
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText(`${item.ph.toUpperCase()}  ·  ${item.desk.toUpperCase()}`, padX, 218);

    const rows: Array<[string, string]> = [
      ['JABATAN', item.role],
      ['MEDIA / PH', item.ph],
      ['BIDANG LIPUTAN', item.desk],
      ['BASIS KOTA', item.city],
      ['PENGALAMAN', item.experience],
      ['ARSIP LIPUTAN', `${item.coverage.length} Dokumen Terkurasi`],
    ];

    let ry = 278;
    rows.forEach(([label, value]) => {
      ctx.strokeStyle = 'rgba(29,26,22,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, ry - 26);
      ctx.lineTo(W - padX, ry - 26);
      ctx.stroke();

      ctx.fillStyle = '#6D655A';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText(label, padX, ry + 4);

      ctx.fillStyle = '#1C1915';
      ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(value, padX + 210, ry + 4);
      ry += 62;
    });

    ctx.fillStyle = '#6D655A';
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText('01', padX, H - 48);
    ctx.textAlign = 'right';
    ctx.fillText('BIODATA', W - padX, H - 48);
    ctx.textAlign = 'left';
  } else if (pageIndex === 0 && side === 'right') {
    ctx.fillStyle = '#7A6146';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText('FOTO JURNALIS  ·  DOKUMENTASI REDAKSI', padX, 78);

    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 98);
    ctx.lineTo(W - padX, 98);
    ctx.stroke();

    const frameX = padX + 12;
    const frameY = 136;
    const frameW = contentW - 24;
    const frameH = 684;

    ctx.strokeStyle = 'rgba(29,26,22,0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(frameX - 10, frameY - 10, frameW + 20, frameH + 20);

    drawEditorialPortrait(ctx, item, frameX, frameY, frameW, frameH);

    ctx.fillStyle = '#1C1915';
    ctx.font = 'italic 500 32px "Playfair Display", Georgia, serif';
    ctx.fillText(item.name, padX + 4, frameY + frameH + 58);

    ctx.fillStyle = '#6D655A';
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText('FOTO JURNALIS', padX, H - 48);
    ctx.textAlign = 'right';
    ctx.fillText('02', W - padX, H - 48);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#7A6146';
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(`RIWAYAT LIPUTAN  ·  ${item.name.toUpperCase()}`, padX, 78);
    let y = 160;
    item.coverage.slice(0, 4).forEach((entry) => {
      ctx.fillStyle = '#1C1915';
      ctx.font = '500 26px "Playfair Display", Georgia, serif';
      y = wrapCanvasText(ctx, entry.title, padX, y, contentW, 34, 2) + 42;
    });
    if (relatedLogs.length > 0) {
      ctx.fillStyle = '#7A6146';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText(`LOGBOOK TERHUBUNG: ${relatedLogs.length}`, padX, H - 90);
    }
  }
}

export function createInnerPageTexture(
  item: JournalistDossier,
  side: 'left' | 'right',
  anisotropy: number,
  pageIndex = 0,
  relatedLogs: LogbookEntry[] = [],
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1080;
  drawInnerPageToCanvas(canvas, item, side, pageIndex, relatedLogs);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return { texture, canvas };
}

// ============================================================================
// MEDIA LOG BOOK 3D TEXTURES (16 Flagship Media Books · 5 Journalists Each)
// Classic PressBook Media Directory hardcover design matching reference visuals
// ============================================================================

export function drawMediaCoverToCanvas(
  canvas: HTMLCanvasElement,
  book: {
    code: string;
    name: string;
    shortName: string;
    mediaType: string;
    mediaCategory?: string;
    tagline: string;
    theme: {
      coverBg: string;
      coverFg: string;
      foil: string;
      clothAccent: string;
    };
    journalists: ReadonlyArray<unknown>;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  ctx.save();
  // Normalize drawing coordinate space to 640x920 regardless of backing resolution
  ctx.scale(W / 640, H / 920);
  const NW = 640;
  const NH = 920;

  // Rich editorial bookcloth base (subtle depth gradient while preserving authentic hue)
  const bgGrad = ctx.createLinearGradient(64, 0, NW, NH);
  bgGrad.addColorStop(0, book.theme.coverBg);
  bgGrad.addColorStop(0.72, book.theme.coverBg);
  bgGrad.addColorStop(1, book.theme.clothAccent);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, NW, NH);

  // Classic left spine band & recessed hinge groove (matches reference books)
  ctx.fillStyle = book.theme.clothAccent;
  ctx.fillRect(0, 0, 62, NH);

  const grooveGrad = ctx.createLinearGradient(54, 0, 76, 0);
  grooveGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  grooveGrad.addColorStop(0.45, 'rgba(0,0,0,0.18)');
  grooveGrad.addColorStop(0.7, 'rgba(255,255,255,0.12)');
  grooveGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grooveGrad;
  ctx.fillRect(54, 0, 22, NH);

  // Subtle woven linen grain
  ctx.strokeStyle = 'rgba(255,255,255,0.024)';
  ctx.lineWidth = 1;
  for (let y = 0; y < NH; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(NW, y);
    ctx.stroke();
  }

  // Editorial gold rectangular border frame (centered in the right cover field)
  const frameLeft = 104;
  const frameTop = 62;
  const frameW = NW - frameLeft - 52;
  const frameH = NH - frameTop * 2;
  const centerX = frameLeft + frameW / 2;

  ctx.strokeStyle = book.theme.foil;
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(frameLeft, frameTop, frameW, frameH);
  ctx.globalAlpha = 1;

  // Top Header: PRESSBOOK + classic double gold divider hairlines
  ctx.fillStyle = book.theme.foil;
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('P R E S S B O O K', centerX, frameTop + 86);

  ctx.strokeStyle = book.theme.foil;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(centerX - 108, frameTop + 148);
  ctx.lineTo(centerX + 108, frameTop + 148);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(centerX - 46, frameTop + 170);
  ctx.lineTo(centerX + 46, frameTop + 170);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Centered Bold Serif Media House Title (auto-wrapped & auto-sized to stay crisp inside frame)
  ctx.fillStyle = book.theme.coverFg;
  const maxTitleW = frameW - 44;
  const rawWords = book.name.split(' ');
  const lines: string[] =
    rawWords.length === 3
      ? [rawWords[0], rawWords[1], rawWords[2]]
      : rawWords.length === 2
        ? [rawWords[0], rawWords[1]]
        : [book.name];

  let fontSize = lines.length === 1 ? 66 : lines.length === 2 ? 64 : 58;
  while (fontSize > 34) {
    ctx.font = `700 ${fontSize}px "Playfair Display", Georgia, serif`;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxTitleW) break;
    fontSize -= 2;
  }

  const lineGap = Math.round(fontSize * 1.18);
  const blockCenterY = NH * 0.49;
  const startY =
    blockCenterY - ((lines.length - 1) * lineGap) / 2 + fontSize * 0.32;

  lines.forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * lineGap);
  });

  // Bottom Gold Divider + MEDIA DIRECTORY + Journalist count
  const footerLineY = frameTop + frameH - 170;
  ctx.strokeStyle = book.theme.foil;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(centerX - 104, footerLineY);
  ctx.lineTo(centerX + 104, footerLineY);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = book.theme.foil;
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('MEDIA DIRECTORY', centerX, footerLineY + 56);

  ctx.fillStyle = book.theme.coverFg;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${book.journalists.length} JURNALIS  ·  ${book.code}`,
    centerX,
    footerLineY + 98,
  );
  ctx.globalAlpha = 1;

  ctx.restore();
}

export function createMediaCoverTexture(
  book: Parameters<typeof drawMediaCoverToCanvas>[1],
  anisotropy: number,
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 736;
  drawMediaCoverToCanvas(canvas, book);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return { texture, canvas };
}

export function createMediaSpineTexture(
  book: Parameters<typeof drawMediaCoverToCanvas>[1],
  anisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = book.theme.coverBg;
    ctx.fillRect(0, 0, 160, 920);

    const grad = ctx.createLinearGradient(0, 0, 160, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.36)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.36)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 920);

    ctx.fillStyle = book.theme.foil;
    ctx.fillRect(18, 64, 124, 5);
    ctx.fillRect(18, 82, 124, 2);
    ctx.fillRect(18, 836, 124, 2);
    ctx.fillRect(18, 851, 124, 5);

    ctx.fillStyle = book.theme.foil;
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(book.code, 80, 134);

    ctx.save();
    ctx.translate(80, 470);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = book.theme.coverFg;
    ctx.font = 'italic 600 42px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(book.name, 0, -12);

    ctx.fillStyle = book.theme.foil;
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(`${book.journalists.length} JURNALIS`, 0, 28);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export interface MediaBookSpreadJournalist extends JournalistDossier {
  pov?: string;
  verified?: boolean;
  mediaType?: string;
}

/**
 * Draws the open Media Log Book spread matching the user's PDF mockup:
 * - Left page: Foto Jurnalis portrait box, Nama Jurnalis, Media + ✓ Terverifikasi TMC,
 *   Tagar (#...), Spesialisasi, and Preferensi Liputan (POV).
 * - Right page: Riwayat Liputan structured cards with dates & topics + connected Logbook info +
 *   bottom folio ("Jurnalis XX / 10" and "hal. 2").
 */
export function drawMediaBookSpreadToCanvas(
  canvas: HTMLCanvasElement,
  bookName: string,
  journalists: ReadonlyArray<MediaBookSpreadJournalist>,
  side: 'left' | 'right',
  journalistIndex: number,
  relatedLogs: LogbookEntry[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Logical coordinate system 768x1080 supersampled cleanly onto high-DPI canvas (1152x1620)
  const W = 768;
  const H = 1080;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const total = Math.max(1, journalists.length);
  const safeIdx = Math.max(0, Math.min(total - 1, journalistIndex));
  const j = journalists[safeIdx];

  // Crisp bright archival ivory paper base for high readability
  ctx.fillStyle = '#F8F4EA';
  ctx.fillRect(0, 0, W, H);

  const paperGrad = ctx.createLinearGradient(0, 0, 0, H);
  paperGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
  paperGrad.addColorStop(1, 'rgba(182,165,138,0.14)');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal notebook archival paper lines
  ctx.strokeStyle = 'rgba(122, 97, 70, 0.045)';
  ctx.lineWidth = 1;
  for (let y = 120; y < H - 70; y += 36) {
    ctx.beginPath();
    ctx.moveTo(46, y);
    ctx.lineTo(W - 46, y);
    ctx.stroke();
  }

  // Spine gutter shadow
  if (side === 'left') {
    const gutter = ctx.createLinearGradient(W - 76, 0, W, 0);
    gutter.addColorStop(0, 'rgba(0,0,0,0)');
    gutter.addColorStop(1, 'rgba(28,18,16,0.26)');
    ctx.fillStyle = gutter;
    ctx.fillRect(W - 76, 0, 76, H);
  } else {
    const gutter = ctx.createLinearGradient(0, 0, 76, 0);
    gutter.addColorStop(0, 'rgba(28,18,16,0.26)');
    gutter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, 76, H);
  }

  const padX = 56;
  const contentW = W - padX * 2;

  if (!j) {
    ctx.fillStyle = '#4A433B';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Belum ada data jurnalis pada Log Book Media ini.', padX, 180);
    return;
  }

  if (side === 'left') {
    // =========================================================================
    // LEFT PAGE (hal. 1): FOTO JURNALIS + PROFIL + TERVERIFIKASI + TAGAR + POV
    // =========================================================================
    ctx.fillStyle = '#7A6146';
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText(`KATALOG: ${bookName.toUpperCase()}  ·  ${j.code}`, padX, 68);

    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 86);
    ctx.lineTo(W - padX, 86);
    ctx.stroke();

    // Framed Foto Jurnalis Box (top-left, matching mockup)
    const frameX = padX;
    const frameY = 114;
    const frameW = 288;
    const frameH = 330;

    ctx.fillStyle = '#EAE2D2';
    ctx.fillRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);
    ctx.strokeStyle = 'rgba(29,26,22,0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(frameX - 6, frameY - 6, frameW + 12, frameH + 12);

    drawEditorialPortrait(ctx, j, frameX, frameY, frameW, frameH);

    // Label pill top-left on frame ("Foto Jurnalis" matching mockup)
    ctx.fillStyle = 'rgba(245, 240, 228, 0.92)';
    ctx.fillRect(frameX + 10, frameY + 10, 128, 28);
    ctx.fillStyle = '#3B1319';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillText('Foto Jurnalis', frameX + 20, frameY + 29);

    // Quick Metadata beside portrait (right half of top block)
    const metaX = frameX + frameW + 28;
    const metaW = W - padX - metaX;

    ctx.fillStyle = '#6D5339';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('BIDANG / DESK', metaX, frameY + 24);
    ctx.fillStyle = '#14110E';
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, j.desk, metaX, frameY + 58, metaW, 30, 2);

    ctx.fillStyle = '#6D5339';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('JABATAN', metaX, frameY + 136);
    ctx.fillStyle = '#14110E';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, j.role, metaX, frameY + 168, metaW, 28, 3);

    ctx.fillStyle = '#6D5339';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('BASIS & PENGALAMAN', metaX, frameY + 266);
    ctx.fillStyle = '#14110E';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${j.city} · ${j.experience}`, metaX, frameY + 298);

    // Journalist Name (Prominent below portrait, matching mockup)
    const nameY = frameY + frameH + 64;
    ctx.fillStyle = '#14110E';
    ctx.font = 'italic 700 52px "Playfair Display", Georgia, serif';
    ctx.fillText(j.name, padX, nameY);

    // Media + ✓ Terverifikasi TMC row
    const mediaY = nameY + 42;
    ctx.fillStyle = '#3B1319';
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(j.ph, padX, mediaY);

    if (j.verified !== false) {
      const phWidth = ctx.measureText(j.ph).width;
      const badgeX = padX + phWidth + 18;
      const badgeY = mediaY - 24;
      ctx.fillStyle = 'rgba(44, 89, 71, 0.14)';
      ctx.fillRect(badgeX, badgeY, 224, 32);
      ctx.strokeStyle = 'rgba(44, 89, 71, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(badgeX, badgeY, 224, 32);
      ctx.fillStyle = '#1B4B37';
      ctx.font = '600 16px "IBM Plex Mono", monospace';
      ctx.fillText('✓ Terverifikasi TMC', badgeX + 12, badgeY + 21);
    }

    // Tagar badges row (matching mockup #Ekonomi #KebijakanPublik #Pendidikan)
    let tagX = padX;
    const tagY = mediaY + 28;
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    j.tags.slice(0, 3).forEach((tag) => {
      const tw = ctx.measureText(tag).width + 24;
      if (tagX + tw > W - padX) return;
      ctx.fillStyle = 'rgba(59, 19, 25, 0.08)';
      ctx.fillRect(tagX, tagY, tw, 34);
      ctx.strokeStyle = 'rgba(59, 19, 25, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tagX, tagY, tw, 34);
      ctx.fillStyle = '#3B1319';
      ctx.fillText(tag, tagX + 12, tagY + 22);
      tagX += tw + 10;
    });

    // Preferensi Liputan (POV) Section (matching mockup bottom-left)
    const povY = tagY + 74;
    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padX, povY - 24);
    ctx.lineTo(W - padX, povY - 24);
    ctx.stroke();

    ctx.fillStyle = '#3B1319';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Preferensi Liputan (POV)', padX, povY + 4);

    ctx.fillStyle = '#1A1613';
    ctx.font = '500 21px "Plus Jakarta Sans", sans-serif';
    const povText =
      j.pov ||
      'Fokus data riset & infografis; terbuka wawancara daring dan narasumber resmi.';
    const afterPov = wrapCanvasText(
      ctx,
      `•  ${povText}`,
      padX,
      povY + 42,
      contentW,
      31,
      3,
    );

    ctx.fillStyle = '#3B342D';
    ctx.font = '500 19.5px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, `•  ${j.summary}`, padX, afterPov + 40, contentW, 29, 3);

    // Footer Folio
    ctx.fillStyle = '#6D655A';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText(`hal. ${safeIdx * 2 + 1}`, padX, H - 42);
    ctx.textAlign = 'right';
    ctx.fillText(`PROFIL · ${bookName.toUpperCase()}`, W - padX, H - 42);
    ctx.textAlign = 'left';
  } else {
    // =========================================================================
    // RIGHT PAGE (hal. 2): RIWAYAT LIPUTAN + LOGBOOK & FOLIO JURNALIS XX / 10
    // =========================================================================
    ctx.fillStyle = '#7A6146';
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    ctx.fillText(
      `JURNALIS ${String(safeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}  ·  ${j.name.toUpperCase()}`,
      padX,
      68,
    );

    ctx.strokeStyle = 'rgba(29,26,22,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 86);
    ctx.lineTo(W - padX, 86);
    ctx.stroke();

    // Big heading "Riwayat Liputan" matching mockup
    ctx.fillStyle = '#1C1915';
    ctx.font = 'italic 600 42px "Playfair Display", Georgia, serif';
    ctx.fillText('Riwayat Liputan', padX, 148);

    // Coverage cards list (up to 3 items styled cleanly like the mockup cards)
    let cy = 182;
    const entries = j.coverage.slice(0, 3);
    entries.forEach((entry, idx) => {
      const cardH = 158;
      ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
      ctx.fillRect(padX, cy, contentW, cardH);
      ctx.strokeStyle = 'rgba(59, 19, 25, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(padX, cy, contentW, cardH);

      // Left accent bar
      ctx.fillStyle = '#8D3A3C';
      ctx.fillRect(padX, cy, 6, cardH);

      // Format & Date header
      ctx.fillStyle = '#6D5339';
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.fillText(
        `0${idx + 1} · ${entry.format.toUpperCase()}`,
        padX + 20,
        cy + 32,
      );
      ctx.textAlign = 'right';
      ctx.fillText(entry.date, padX + contentW - 18, cy + 32);
      ctx.textAlign = 'left';

      // Title
      ctx.fillStyle = '#14110E';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(
        ctx,
        entry.title,
        padX + 20,
        cy + 68,
        contentW - 38,
        30,
        2,
      );

      // Topic / Note
      ctx.fillStyle = '#423A32';
      ctx.font = '500 18.5px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(
        ctx,
        entry.note,
        padX + 20,
        cy + 132,
        contentW - 38,
        25,
        1,
      );

      cy += cardH + 18;
    });

    // Bottom Liaison & Connected PressCon Block
    const boxY = Math.max(cy + 10, 728);
    ctx.fillStyle = 'rgba(59, 19, 25, 0.065)';
    ctx.fillRect(padX, boxY, contentW, 212);
    ctx.strokeStyle = 'rgba(59, 19, 25, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(padX, boxY, contentW, 212);

    ctx.fillStyle = '#6D5339';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText(
      `KOORDINASI AGENSI TMC  ·  ${relatedLogs.length} AGENDA TERHUBUNG`,
      padX + 20,
      boxY + 38,
    );

    if (relatedLogs.length > 0) {
      const log = relatedLogs[0];
      ctx.fillStyle = '#14110E';
      ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(ctx, log.title, padX + 20, boxY + 76, contentW - 40, 28, 2);
      ctx.fillStyle = '#3B342D';
      ctx.font = '500 17px "IBM Plex Mono", monospace';
      ctx.fillText(
        `${log.date} ${log.time} WIB · ${log.status.toUpperCase()}`,
        padX + 20,
        boxY + 136,
      );
    } else {
      ctx.fillStyle = '#1F1B17';
      ctx.font = '500 19.5px "Plus Jakarta Sans", sans-serif';
      wrapCanvasText(
        ctx,
        `Seluruh permintaan wawancara, rilis pers, & undangan PressCon bersama ${j.name} dikoordinasikan resmi melalui meja Temu Media Corp. (TMC).`,
        padX + 20,
        boxY + 74,
        contentW - 40,
        28,
        3,
      );
    }

    ctx.fillStyle = '#3B1319';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText(
      `PIC: ${AGENCY_CONTACT.pic} · ${AGENCY_CONTACT.whatsapp}`,
      padX + 20,
      boxY + 188,
    );

    // Footer Folio
    ctx.fillStyle = '#5D544A';
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Jurnalis ${String(safeIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
      padX,
      H - 42,
    );
    ctx.textAlign = 'right';
    ctx.fillText(`hal. ${safeIdx * 2 + 2}`, W - padX, H - 42);
    ctx.textAlign = 'left';
  }
}

export function createMediaBookSpreadTexture(
  bookName: string,
  journalists: ReadonlyArray<MediaBookSpreadJournalist>,
  side: 'left' | 'right',
  anisotropy: number,
  journalistIndex = 0,
  relatedLogs: LogbookEntry[] = [],
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas');
  canvas.width = 1152;
  canvas.height = 1620;
  drawMediaBookSpreadToCanvas(
    canvas,
    bookName,
    journalists,
    side,
    journalistIndex,
    relatedLogs,
  );
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(4, anisotropy);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return { texture, canvas };
}

