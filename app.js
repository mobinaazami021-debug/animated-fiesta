// app.js — تعاملی برای حل معادله و رسم خط (فارسی، RTL)
// کوچک و بدون وابستگی به لایبرری خارجی تا راحت روی GitHub Pages اجرا شود.

(() => {
  // المان‌ها
  const tutorialModal = document.getElementById('tutorial-modal');
  document.getElementById('open-tutorial').onclick = () => tutorialModal.style.display = 'flex';
  document.getElementById('close-tutorial').onclick = () => tutorialModal.style.display = 'none';
  window.onclick = (e) => { if (e.target === tutorialModal) tutorialModal.style.display = 'none'; };

  // حل معادله
  const eqInput = document.getElementById('equation-input');
  const solveBtn = document.getElementById('solve-btn');
  const stepsDiv = document.getElementById('steps');
  const randomBtn = document.getElementById('random-btn');

  function parseLinearEquation(s) {
    // پاکسازی و استانداردسازی
    s = s.replace(/\s+/g, '').toLowerCase();
    // شکل مورد انتظار: ax + b = c یا ax - b = c
    const m = s.match(/^([+-]?\d*\.?\d*)x([+-]\d*\.?\d*)?=([+-]?\d*\.?\d*)$/);
    if (!m) return null;
    // ضریب a
    let a = m[1];
    if (a === '' || a === '+') a = 1;
    if (a === '-') a = -1;
    a = parseFloat(a);
    let b = m[2] ? parseFloat(m[2]) : 0;
    const c = parseFloat(m[3]);
    return {a,b,c};
  }

  function solveLinear(a,b,c){
    // حل ax + b = c => ax = c - b => x = (c-b)/a
    const steps = [];
    steps.push(معادلهٔ اولیه: ${a}x ${b>=0?'+':''}${b} = ${c});
    steps.push(ابتدا دو طرف معادله را ساده می‌کنیم: ax = c - b);
    const right = (c - b);
    steps.push(مقدار سمت راست: ${c} - (${b}) = ${right});
    if (a === 0) {
      if (Math.abs(right) < 1e-9) {
        steps.push('a = 0 و سمت راست صفر است → نامتناهی جواب (هر x).');
        return {steps, x: null, note: 'بی‌نهایت جواب'};
      } else {
        steps.push('a = 0 اما سمت راست صفر نیست → هیچ جوابی ندارد.');
        return {steps, x: null, note: 'بدون جواب'};
      }
    }
    const x = right / a;
    steps.push(تقسیم دو طرف بر ${a}: x = ${right} / ${a} = ${x});
    return {steps, x, note: null};
  }

  solveBtn.onclick = () => {
    const txt = eqInput.value.trim();
    if (!txt) { stepsDiv.textContent = 'لطفاً معادله را وارد کنید.'; return; }
    const parsed = parseLinearEquation(txt);
    if (!parsed) { stepsDiv.textContent = 'معادله را در فرمت درست وارد کنید: مثال: 2x+3=11'; return; }
    const res = solveLinear(parsed.a, parsed.b, parsed.c);
    if (res.note) {
      stepsDiv.textContent = res.steps.join('\n') + '\n\n' + res.note;
    } else {
      stepsDiv.textContent = res.steps.join('\n') + \n\nجواب: x = ${res.x};
    }
  };

  randomBtn.onclick = () => {
    // تولید یک معادله تصادفی: a در [-5..5] (غیر صفر)، b و c در [-10..10]
    function rnd(min,max,step=1){
      const cnt = Math.round((max-min)/step);
      return min + Math.floor(Math.random()*(cnt+1))*step;
    }
    let a = 0;
    while (a === 0) a = rnd(-5,5);
    const b = rnd(-10,10);
    const c = rnd(-10,10);
    const s = ${a}x${b>=0?'+':''}${b}=${c};
    eqInput.value = s;
    solveBtn.click();
  };

  // رسم گراف
  const canvas = document.getElementById('graph-canvas');
  const ctx = canvas.getContext('2d');
  const mRange = document.getElementById('m-range');
  const bRange = document.getElementById('b-range');
  const mVal = document.getElementById('m-val');
  const bVal = document.getElementById('b-val');
  const plotBtn = document.getElementById('plot-btn');
  const animateBtn = document.getElementById('animate-btn');
  const yInt = document.getElementById('y-int');
  const xInt = document.getElementById('x-int');

  function resizeCanvasToDisplaySize() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = Math.max(260, canvas.clientHeight || 320);
    if (canvas.width !== Math.floor(w*ratio) || canvas.height !== Math.floor(h*ratio)) {
      canvas.width = Math.floor(w*ratio);
      canvas.height = Math.floor(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
  }

  function drawGrid() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    // white background is in css; draw axes in center
    const padding = 20;
    const width = w - padding*2;
    const height = h - padding*2;
    const originX = padding + width/2;
    const originY = padding + height/2;

    // grid lines
    ctx.strokeStyle = '#e6eefc';
    ctx.lineWidth = 1;
    for (let x = originX % 25; x < w; x += 25){
      ctx.beginPath(); ctx.moveTo(x,padding); ctx.lineTo(x,h-padding); ctx.stroke();
    }
    for (let y = originY % 25; y < h; y += 25){
      ctx.beginPath(); ctx.moveTo(padding,y); ctx.lineTo(w-padding,y); ctx.stroke();
    }

    // axes
    ctx.strokeStyle = '#9fb6e9';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padding, originY); ctx.lineTo(w-padding, originY); ctx.stroke(); // x-axis
    ctx.beginPath(); ctx.moveTo(originX, padding); ctx.lineTo(originX, h-padding); ctx.stroke(); // y-axis
    return {padding,width,height,originX,originY};
  }

  function plotLine(m,b) {
    resizeCanvasToDisplaySize();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cfg = drawGrid();
    const {originX, originY, width, height, padding} = cfg;
    // نقشه برداری: هر 25 پیکسل = 1 واحد در هر جهت
    const scale = 25;
    // محاسبه نقاط روی تصویر برای x در بازه [-N,N]
    const leftUnits = -Math.round((originX - padding)/scale);
    const rightUnits = Math.round(( (padding + width) - originX)/scale);
    const px = (unitX) => originX + unitX*scale;
    const py = (unitY) => originY - unitY*scale;

    ctx.strokeStyle = '#0b63d6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let ux = leftUnits; ux <= rightUnits; ux+=0.5){
      const uy = m*ux + b;
      const x = px(ux), y = py(uy);
      if (!started){ ctx.moveTo(x,y); started = true; } else ctx.lineTo(x,y);
    }
    ctx.stroke();

    // نقاط تقاطع
    const yIntersection = b;
    const xIntersection = (Math.abs(m) < 1e-9) ? null : (-b/m);
    yInt.textContent = Number(yIntersection.toFixed(3));
    xInt.textContent = xIntersection === null ? 'وجود ندارد' : Number(xIntersection.toFixed(3));

    // نشانه‌گذاری نقاط تقاطع روی گراف
    ctx.fillStyle = '#ff6b6b';
    // y intercept
    ctx.beginPath(); ctx.arc(px(0), py(yIntersection), 5, 0, Math.PI*2); ctx.fill();
    if (xIntersection !== null) {
      ctx.beginPath(); ctx.arc(px(xIntersection), py(0), 5, 0, Math.PI*2); ctx.fill();
    }

    // برچسب معادله
    ctx.fillStyle = '#062b5a';
    ctx.font = '14px Vazirmatn, sans-serif';
    ctx.fillText(y = ${m}x + ${b}, padding + 6, padding + 18);
  }

  function updateRangeLabels(){
    mVal.textContent = parseFloat(mRange.value).toFixed(1);
    bVal.textContent = parseFloat(bRange.value).toFixed(1);
  }

  mRange.oninput = () => { updateRangeLabels(); };
  bRange.oninput = () => { updateRangeLabels(); };

  plotBtn.onclick = () => {
    const m = parseFloat(mRange.value);
    const b = parseFloat(bRange.value);
    plotLine(m,b);
  };

  // انیمیشن تغییر شیب
  let animId = null;
  animateBtn.onclick = () => {
    if (animId) { cancelAnimationFrame(animId); animId = null; animateBtn.textContent = 'انیمیشن شیب'; return; }
    let m = parseFloat(mRange.value);
    let dir = 1;
    const step = 0.05;
    function frame(){
      m += dir * step;
      if (m > 5) { m = 5; dir = -1; }
      if (m < -5) { m = -5; dir = 1; }
      mRange.value = m.toFixed(2);
      updateRangeLabels();
      plotLine(m, parseFloat(bRange.value));
      animId = requestAnimationFrame(frame);
    }
    animateBtn.textContent = 'توقف انیمیشن';
    frame();
  }

  // راه‌اندازی اولیه
  function init(){
    eqInput.value = '2x+3=11';
    document.getElementById('steps').textContent = 'مثال: 2x+3=11 را وارد کنید و روی «حل کن» بزنید.';
    updateRangeLabels();
    // اندازه‌ی مناسب کانواس
    window.addEventListener('resize', () => { resizeCanvasToDisplaySize(); plotBtn.click(); });
    // رسم اولیه
    plotBtn.click();
  }

  init();
})();