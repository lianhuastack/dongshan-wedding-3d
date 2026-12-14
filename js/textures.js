import * as THREE from 'three';

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Weathered grey-green flagstone pavers (青石板路)
 */
export function createFlagstoneTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4e504b';
    ctx.fillRect(0, 0, w, h);

    const rows = 4;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? 3 : 4;
      const offset = r % 2 === 0 ? 0 : -36;
      const colW = w / cols;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const shade = 86 + ((r * 17 + c * 31) % 24) - 12;
        const greenTint = ((r * 13 + c * 7) % 10);
        ctx.fillStyle = `rgb(${shade - 3}, ${shade + greenTint * 0.4}, ${shade - 6})`;
        ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

        // Subtle stone speckle
        for (let i = 0; i < 45; i++) {
          const sx = x + 4 + ((i * 73 + r * 19) % Math.max(10, colW - 8));
          const sy = y + 4 + ((i * 41 + c * 23) % Math.max(10, rowH - 8));
          ctx.fillStyle = i % 3 === 0 ? 'rgba(30,36,28,0.18)' : 'rgba(215,212,200,0.1)';
          ctx.fillRect(sx, sy, 3 + (i % 4), 2 + (i % 3));
        }
      }
    }
    // Subtle damp moss along joints
    ctx.strokeStyle = 'rgba(54, 68, 42, 0.35)';
    ctx.lineWidth = 4;
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rowH);
      ctx.lineTo(w, r * rowH);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Dark antique Chinese timber woodgrain (古建深色木柱/梁架)
 */
export function createDarkWoodTexture() {
  const tex = makeCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2d1f18';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = (i / 90) * w;
      const alpha = 0.06 + (i % 5) * 0.025;
      ctx.fillStyle = i % 2 === 0 ? `rgba(14, 9, 6, ${alpha})` : `rgba(82, 56, 40, ${alpha})`;
      ctx.fillRect(x, 0, 2 + (i % 4), h);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Traditional wooden lattice doors (中式格扇门冰裂纹/万字纹)
 */
export function createLatticeDoorTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    // Dark wood base
    ctx.fillStyle = '#261a14';
    ctx.fillRect(0, 0, w, h);

    // 4 door leaf panels
    const panels = 4;
    const pw = w / panels;
    for (let p = 0; p < panels; p++) {
      const x0 = p * pw;
      ctx.strokeStyle = '#3d2a20';
      ctx.lineWidth = 6;
      ctx.strokeRect(x0 + 5, 8, pw - 10, h - 16);

      // Upper lattice window (top 52%)
      const winX = x0 + 14;
      const winY = 20;
      const winW = pw - 28;
      const winH = h * 0.48;

      // Subtle warm interior backing behind lattice
      ctx.fillStyle = '#18110d';
      ctx.fillRect(winX, winY, winW, winH);

      // Lattice criss-cross geometric mullions
      ctx.strokeStyle = '#4a3528';
      ctx.lineWidth = 2.5;
      const step = 18;
      for (let x = winX; x <= winX + winW; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, winY);
        ctx.lineTo(x, winY + winH);
        ctx.stroke();
      }
      for (let y = winY; y <= winY + winH; y += step) {
        ctx.beginPath();
        ctx.moveTo(winX, y);
        ctx.lineTo(winX + winW, y);
        ctx.stroke();
      }
      // Diagonal diamond accents
      ctx.strokeStyle = '#3c291f';
      ctx.lineWidth = 1.6;
      for (let y = winY; y < winY + winH; y += step * 2) {
        ctx.beginPath();
        ctx.moveTo(winX, y);
        ctx.lineTo(winX + winW, y + step * 2);
        ctx.stroke();
      }

      // Lower carved solid wood apron panels
      ctx.strokeStyle = '#3f2b20';
      ctx.lineWidth = 3;
      ctx.strokeRect(winX, winY + winH + 16, winW, 42);
      ctx.strokeRect(winX, winY + winH + 72, winW, h - (winY + winH + 92));
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Weathered white Jiangnan lime plaster wall (江南斑驳粉墙)
 */
export function createPlasterWallTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ddd9cf';
    ctx.fillRect(0, 0, w, h);

    // Subtle warm/grey weathering patches
    for (let i = 0; i < 65; i++) {
      const x = (i * 97) % w;
      const y = (i * 131) % h;
      const r = 18 + (i % 55);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const isWarm = i % 3 === 0;
      grad.addColorStop(0, isWarm ? 'rgba(176,164,142,0.16)' : 'rgba(120,124,116,0.14)');
      grad.addColorStop(1, 'rgba(220,216,206,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lower damp base stain
    const baseGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    baseGrad.addColorStop(0, 'rgba(90, 92, 82, 0)');
    baseGrad.addColorStop(1, 'rgba(82, 84, 74, 0.35)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Woven bamboo strip texture (竹编飘带质感)
 */
export function createBambooRibbonTexture() {
  const tex = makeCanvas(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const strips = 7;
    const sh = h / strips;
    for (let s = 0; s < strips; s++) {
      const y = s * sh;
      const g = ctx.createLinearGradient(0, y, 0, y + sh);
      g.addColorStop(0, '#c8a56e');
      g.addColorStop(0.45, '#e2c58e');
      g.addColorStop(0.85, '#b68d54');
      g.addColorStop(1, 'rgba(90, 62, 30, 0.25)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 2, w, sh - 4);

      // Subtle bamboo nodes along length
      ctx.fillStyle = 'rgba(104, 74, 38, 0.25)';
      for (let x = 20 + s * 17; x < w; x += 96) {
        ctx.fillRect(x, y + 2, 3, sh - 4);
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

/**
 * Black Chinese roof tile ridges (小青瓦屋面)
 */
export function createRoofTileTexture() {
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#252729';
    ctx.fillRect(0, 0, w, h);
    const cols = 10;
    const cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const grad = ctx.createLinearGradient(x, 0, x + cw, 0);
      grad.addColorStop(0, '#191b1d');
      grad.addColorStop(0.35, '#3b3e42');
      grad.addColorStop(0.6, '#2a2d30');
      grad.addColorStop(1, '#151719');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, cw, h);
    }
    // Horizontal tile overlap lines
    ctx.strokeStyle = 'rgba(12, 13, 15, 0.55)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

/**
 * Sign: 制香囊 white tent card
 */
export function createSachetSignTexture() {
  return makeCanvas(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f8f4ec';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d86c3b';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = '#cf5a2e';
    ctx.font = 'bold 34px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('制 香 囊', w / 2, 62);

    // Simple sachet line-art motif
    ctx.beginPath();
    ctx.arc(w / 2, 134, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, 168);
    ctx.lineTo(w / 2, 206);
    ctx.stroke();

    ctx.fillStyle = '#b4532b';
    ctx.font = '16px "Noto Serif SC", serif';
    ctx.fillText('寓意求吉祈福', w / 2, 240);
    ctx.fillText('制作一份小香包带走吧', w / 2, 270);
  });
}

/**
 * Sign: 東山書院 brass plaque
 */
export function createDongshanPlaqueTexture() {
  return makeCanvas(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#9d8350');
    g.addColorStop(0.5, '#c4a66a');
    g.addColorStop(1, '#7c653b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(40, 32, 20, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = '#23201c';
    ctx.font = 'bold 88px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('東 山 書 院', w / 2, h / 2 + 4);
  });
}

/**
 * Sign: 墨池 Tea house vertical black sign
 */
export function createMochiSignTexture() {
  return makeCanvas(220, 420, (ctx, w, h) => {
    ctx.fillStyle = '#18191b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f3eee4';
    ctx.font = 'bold 82px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('墨', w / 2, 145);
    ctx.fillText('池', w / 2, 250);

    ctx.strokeStyle = 'rgba(243,238,228,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, 305);
    ctx.lineTo(w - 34, 305);
    ctx.stroke();

    ctx.font = '24px Georgia, serif';
    ctx.fillText('Tea house', w / 2, 355);
  });
}

/**
 * Sign: 捕捉你眼中的婚礼瞬间 yellow floral sign on Fan Wall console table
 */
export function createMomentSignTexture() {
  return makeCanvas(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2b82e';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#d96926';
    ctx.font = 'bold 28px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('捕捉你眼中的', w / 2, 118);
    ctx.fillText('婚礼瞬间', w / 2, 162);

    ctx.strokeStyle = '#d96926';
    ctx.lineWidth = 2;
    ctx.strokeRect(w / 2 - 34, 200, 68, 68);
  });
}

/**
 * Hand-painted Chinese Oil-Paper Umbrella Canopy Texture (中式手绘油纸伞面图案)
 * ConeGeometry UVs map U=[0..1] around circumference and V=[0..1] from rim (bottom) to apex (top)
 */
export function createOilPaperUmbrellaTexture(style = 'yellow') {
  const isYellow = style === 'yellow';
  return makeCanvas(1024, 512, (ctx, w, h) => {
    // 1. Warm oiled-paper radial base gradient (top of canvas = umbrella apex, bottom = outer rim)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isYellow) {
      grad.addColorStop(0.0, '#d9532b'); // vermilion apex cap
      grad.addColorStop(0.08, '#f5c230');
      grad.addColorStop(0.65, '#f9d448');
      grad.addColorStop(0.94, '#f2b824');
      grad.addColorStop(1.0, '#c9781a'); // oiled rim binding
    } else {
      grad.addColorStop(0.0, '#b54a28');
      grad.addColorStop(0.07, '#ead8a8');
      grad.addColorStop(0.75, '#f3e5be');
      grad.addColorStop(0.95, '#dfd0a0');
      grad.addColorStop(1.0, '#a68550');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle mulberry oiled-paper fiber grain
    for (let i = 0; i < 420; i++) {
      const fx = (i * 197) % w;
      const fy = (i * 89) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,230,0.08)' : 'rgba(130,85,25,0.06)';
      ctx.fillRect(fx, fy, 18 + (i % 24), 2);
    }

    // 3. 24 Radial bamboo rib shadow lines (伞骨透影)
    const ribs = 24;
    ctx.strokeStyle = isYellow ? 'rgba(166, 98, 18, 0.36)' : 'rgba(138, 102, 52, 0.34)';
    ctx.lineWidth = 2.5;
    for (let r = 0; r < ribs; r++) {
      const x = (r / ribs) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // 4. Concentric decorative Chinese border bands near outer rim & apex
    ctx.strokeStyle = isYellow ? 'rgba(196, 68, 24, 0.65)' : 'rgba(168, 92, 42, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.91);
    ctx.lineTo(w, h * 0.91);
    ctx.stroke();

    ctx.strokeStyle = isYellow ? 'rgba(255, 244, 196, 0.65)' : 'rgba(186, 142, 72, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.88);
    ctx.lineTo(w, h * 0.88);
    ctx.stroke();

    // 5. Hand-painted Chinese plum blossom & scrolling branch motifs around the canopy!
    const motifs = isYellow ? 6 : 8;
    for (let m = 0; m < motifs; m++) {
      const cx = ((m + 0.5) / motifs) * w;
      const cy = h * (isYellow ? 0.54 : 0.60);

      // Graceful ink-brown twisting plum branch
      ctx.strokeStyle = isYellow ? 'rgba(116, 62, 22, 0.68)' : 'rgba(98, 74, 48, 0.46)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 58, cy + 52);
      ctx.bezierCurveTo(cx - 24, cy + 12, cx + 14, cy + 18, cx + 54, cy - 36);
      ctx.stroke();

      // Secondary twig
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 18);
      ctx.quadraticCurveTo(cx + 22, cy + 32, cx + 48, cy + 20);
      ctx.stroke();

      // Painted 5-petal Chinese blossoms (朱红/暖橙/米白梅花)
      const flowerOffsets = [
        [-28, 22, 11],
        [4, 2, 13],
        [34, -22, 10],
        [24, 26, 9],
        [-4, -24, 8],
      ];
      for (const [ox, oy, rad] of flowerOffsets) {
        const fx = cx + ox;
        const fy = cy + oy;
        ctx.fillStyle = isYellow ? 'rgba(214, 72, 28, 0.78)' : 'rgba(196, 92, 46, 0.52)';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * rad * 0.72, fy + Math.sin(a) * rad * 0.72, rad * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        // Golden stamen center
        ctx.fillStyle = '#fff3b8';
        ctx.beginPath();
        ctx.arc(fx, fy, rad * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}
