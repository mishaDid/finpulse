const INCOME_COLOR = '#2ee6a8';
const EXPENSE_COLOR = '#ff5c7a';
const GRID_COLOR = 'rgba(140,150,180,.16)';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

export function drawGroupedBars(canvas, labels, incomeValues, expenseValues, opts = {}) {
  const animate = opts.animate !== false;
  const duration = opts.duration ?? 620;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const W = rect.width || 320;
  const H = rect.height || 176;

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const maxVal = Math.max(1, ...incomeValues, ...expenseValues);
  const padTop = 10;
  const padBottom = 24;
  const chartH = H - padTop - padBottom;
  const n = labels.length || 1;
  const groupW = W / n;
  const barW = Math.max(3, Math.min(11, (groupW * 0.58) / 2));
  const gap = 2.5;

  function paint(progress) {
    ctx.clearRect(0, 0, W, H);

    // сетка
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const y = padTop + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    for (let i = 0; i < n; i++) {
      const cx = groupW * i + groupW / 2;
      const inc = (incomeValues[i] || 0) / maxVal;
      const exp = (expenseValues[i] || 0) / maxVal;

      const incH = Math.max(inc > 0 ? 3 : 0, inc * chartH) * progress;
      const expH = Math.max(exp > 0 ? 3 : 0, exp * chartH) * progress;

      // доход
      ctx.fillStyle = INCOME_COLOR;
      roundRect(ctx, cx - barW - gap / 2, padTop + chartH - incH, barW, incH, barW / 2);

      // расход
      ctx.fillStyle = EXPENSE_COLOR;
      roundRect(ctx, cx + gap / 2, padTop + chartH - expH, barW, expH, barW / 2);
    }

    // подписи
    ctx.fillStyle = 'rgba(140,150,180,.85)';
    ctx.font = '600 9.5px -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const every = n > 14 ? Math.ceil(n / 7) : 1;
    for (let i = 0; i < n; i++) {
      if (i % every !== 0 && i !== n - 1) continue;
      const cx = groupW * i + groupW / 2;
      ctx.fillText(labels[i], cx, padTop + chartH + 7);
    }
  }

  if (!animate || document.documentElement.dataset.anim === 'off') {
    paint(1);
    return;
  }

  cancelAnimationFrame(canvas._raf);
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    paint(eased);
    if (t < 1) canvas._raf = requestAnimationFrame(step);
  };
  canvas._raf = requestAnimationFrame(step);
}
