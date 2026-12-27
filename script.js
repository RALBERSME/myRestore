const photoUpload = document.getElementById("photoUpload");

if (photoUpload) {
  const dropZone = document.getElementById("dropZone");
  const placeholder = document.getElementById("placeholder");
  const compareWrapper = document.getElementById("compareWrapper");
  const originalClip = document.getElementById("originalClip");
  const splitLine = document.getElementById("splitLine");
  const splitBar = document.getElementById("splitBar");
  const splitSlider = document.getElementById("splitSlider");

  const originalCanvas = document.getElementById("originalCanvas");
  const origCtx = originalCanvas.getContext("2d", { willReadFrequently: true });
  const restoredCanvas = document.getElementById("restoredCanvas");
  const resCtx = restoredCanvas.getContext("2d", { willReadFrequently: true });
  const paintInteractCanvas = document.getElementById("paintInteractCanvas");
  const interactCtx = paintInteractCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  const autoRestoreBtn = document.getElementById("autoRestoreBtn");
  const colorPresetSelect = document.getElementById("colorPresetSelect");
  const cropBorderBtn = document.getElementById("cropBorderBtn");
  const undoRepairBtn = document.getElementById("undoRepairBtn");
  const resetAllBtn = document.getElementById("resetAllBtn");
  const exportFormat = document.getElementById("exportFormat");
  const downloadBtn = document.getElementById("downloadBtn");
  const zoomSlider = document.getElementById("zoomSlider");
  const zoomVal = document.getElementById("zoomVal");
  const statusText = document.getElementById("statusText");

  const modeCompareBtn = document.getElementById("modeCompareBtn");
  const modeHealBtn = document.getElementById("modeHealBtn");
  const modeWandColorBtn = document.getElementById("modeWandColorBtn");
  const modeColorPaintBtn = document.getElementById("modeColorPaintBtn");
  const modeColorEraseBtn = document.getElementById("modeColorEraseBtn");

  const straightenSlider = document.getElementById("straightenSlider");
  const straightenVal = document.getElementById("straightenVal");
  const dustSlider = document.getElementById("dustSlider");
  const dustVal = document.getElementById("dustVal");
  const deyellowSlider = document.getElementById("deyellowSlider");
  const deyellowVal = document.getElementById("deyellowVal");
  const contrastSlider = document.getElementById("contrastSlider");
  const contrastVal = document.getElementById("contrastVal");
  const brightSlider = document.getElementById("brightSlider");
  const brightVal = document.getElementById("brightVal");
  const sharpenSlider = document.getElementById("sharpenSlider");
  const sharpenVal = document.getElementById("sharpenVal");
  const vibranceSlider = document.getElementById("vibranceSlider");
  const vibranceVal = document.getElementById("vibranceVal");

  const swatches = document.querySelectorAll(".swatch");
  const customColorPicker = document.getElementById("customColorPicker");
  const brushSizeSlider = document.getElementById("brushSizeSlider");
  const brushSizeVal = document.getElementById("brushSizeVal");
  const wandTolSlider = document.getElementById("wandTolSlider");
  const wandTolVal = document.getElementById("wandTolVal");
  const paintOpacitySlider = document.getElementById("paintOpacitySlider");
  const paintOpacityVal = document.getElementById("paintOpacityVal");
  const clearColorLayerBtn = document.getElementById("clearColorLayerBtn");

  const baseSourceCanvas = document.createElement("canvas");
  const baseSourceCtx = baseSourceCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  const manualColorCanvas = document.createElement("canvas");
  const manualColorCtx = manualColorCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  let rawLoadedImg = null;
  let interactMode = "compare";
  let activePaintColor = "#e0a986";
  let isPointerActive = false;
  let lastPaintPt = null;
  let baseDisplayWidth = 0;
  let baseDisplayHeight = 0;
  let repairHistory = [];

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        rawLoadedImg = img;
        initWorkspaceFromImage(img);
        enableControls();
        resetParameters();
        setSplitPosition(50);
        renderRestoredPhoto();
        statusText.textContent =
          "Foto geladen! Nutze „1-Klick Auto-Restaurierung“ oder repariere Kratzer & SW-Farben.";
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function initWorkspaceFromImage(img) {
    const maxDim = 1200;
    let w = img.width;
    let h = img.height;
    if (w > maxDim || h > maxDim) {
      if (w > h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }

    resizeAllCanvases(w, h);
    origCtx.drawImage(img, 0, 0, w, h);
    baseSourceCtx.drawImage(img, 0, 0, w, h);
    manualColorCtx.clearRect(0, 0, w, h);
    repairHistory = [];
    undoRepairBtn.disabled = true;

    placeholder.hidden = true;
    compareWrapper.hidden = false;
    splitBar.hidden = false;

    calculateBaseDisplaySize(w, h);
  }

  function resizeAllCanvases(w, h) {
    [
      originalCanvas,
      restoredCanvas,
      paintInteractCanvas,
      baseSourceCanvas,
      manualColorCanvas,
    ].forEach((c) => {
      c.width = w;
      c.height = h;
    });
  }

  function calculateBaseDisplaySize(imgW, imgH) {
    const maxW = dropZone.clientWidth - 40;
    const maxH = dropZone.clientHeight - 40;
    const ratio = Math.min(maxW / imgW, maxH / imgH, 1);
    baseDisplayWidth = Math.round(imgW * ratio);
    baseDisplayHeight = Math.round(imgH * ratio);
    zoomSlider.value = 100;
    applyZoom();
  }

  function applyZoom() {
    const zoomPct = parseInt(zoomSlider.value, 10);
    zoomVal.textContent = zoomPct;
    const factor = zoomPct / 100;
    compareWrapper.style.width = Math.round(baseDisplayWidth * factor) + "px";
    compareWrapper.style.height = Math.round(baseDisplayHeight * factor) + "px";
    dropZone.classList.toggle("zoomed", zoomPct > 100);
  }

  zoomSlider.addEventListener("input", applyZoom);

  dropZone.addEventListener(
    "wheel",
    (e) => {
      if (!rawLoadedImg) return;
      if (e.ctrlKey || e.altKey) {
        e.preventDefault();
        const cur = parseInt(zoomSlider.value, 10);
        const next = Math.min(
          300,
          Math.max(100, cur + (e.deltaY < 0 ? 25 : -25)),
        );
        zoomSlider.value = next;
        applyZoom();
      }
    },
    { passive: false },
  );

  function enableControls() {
    [
      autoRestoreBtn,
      colorPresetSelect,
      cropBorderBtn,
      resetAllBtn,
      exportFormat,
      downloadBtn,
      zoomSlider,
      modeCompareBtn,
      modeHealBtn,
      modeWandColorBtn,
      modeColorPaintBtn,
      modeColorEraseBtn,
      straightenSlider,
      dustSlider,
      deyellowSlider,
      contrastSlider,
      brightSlider,
      sharpenSlider,
      vibranceSlider,
      customColorPicker,
      brushSizeSlider,
      wandTolSlider,
      paintOpacitySlider,
      clearColorLayerBtn,
    ].forEach((el) => {
      el.disabled = false;
    });
  }

  function resetParameters() {
    colorPresetSelect.value = "none";
    straightenSlider.value = 0;
    dustSlider.value = 0;
    deyellowSlider.value = 0;
    contrastSlider.value = 100;
    brightSlider.value = 100;
    sharpenSlider.value = 0;
    vibranceSlider.value = 100;
    paintOpacitySlider.value = 65;
    updateLabels();
  }

  photoUpload.addEventListener("change", (e) => {
    handleFile(e.target.files[0]);
    photoUpload.value = "";
  });

  placeholder.addEventListener("click", () => photoUpload.click());

  ["dragenter", "dragover"].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });

  dropZone.addEventListener("drop", (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  function setSplitPosition(percent) {
    const p = Math.max(0, Math.min(100, percent));
    originalClip.style.width = p + "%";
    splitLine.style.left = p + "%";
    splitSlider.value = p;
  }

  splitSlider.addEventListener("input", () => {
    setSplitPosition(parseInt(splitSlider.value, 10));
  });

  function setInteractMode(mode) {
    interactMode = mode;
    modeCompareBtn.classList.toggle("active", mode === "compare");
    modeHealBtn.classList.toggle("active", mode === "heal");
    modeWandColorBtn.classList.toggle("active", mode === "wand");
    modeColorPaintBtn.classList.toggle("active", mode === "paint");
    modeColorEraseBtn.classList.toggle("active", mode === "erase");
    paintInteractCanvas.classList.toggle("paint-cursor", mode !== "compare");
    if (mode === "compare") {
      statusText.textContent =
        "Vergleichs-Slider: Ziehe den Trennbalken im Bild hin und her.";
    } else if (mode === "heal") {
      setSplitPosition(0);
      statusText.textContent =
        "Kratzer-Reparatur: Übermale Risse, Knicke oder Flecken – beim Loslassen werden sie automatisch gefüllt.";
    } else if (mode === "wand") {
      setSplitPosition(0);
      statusText.textContent =
        "Zauberstab-Farbe: Klicke in den Himmel oder auf Kleidung, um die gesamte Fläche einzufärben.";
    } else if (mode === "paint") {
      setSplitPosition(0);
      statusText.textContent =
        "Farb-Pinsel: Male mit der gewählten Farbe über Bereiche des Schwarz-Weiß-Fotos.";
    } else if (mode === "erase") {
      setSplitPosition(0);
      statusText.textContent =
        "Farb-Radierer: Entferne aufgemalte Farbe wieder von unerwünschten Stellen.";
    }
  }
  modeCompareBtn.addEventListener("click", () => setInteractMode("compare"));
  modeHealBtn.addEventListener("click", () => setInteractMode("heal"));
  modeWandColorBtn.addEventListener("click", () => setInteractMode("wand"));
  modeColorPaintBtn.addEventListener("click", () => setInteractMode("paint"));
  modeColorEraseBtn.addEventListener("click", () => setInteractMode("erase"));

  swatches.forEach((btn) => {
    btn.addEventListener("click", () => {
      swatches.forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      activePaintColor = btn.getAttribute("data-color");
      customColorPicker.value = activePaintColor;
      if (
        rawLoadedImg &&
        (interactMode === "compare" || interactMode === "heal")
      ) {
        setInteractMode("paint");
      }
    });
  });
  customColorPicker.addEventListener("input", () => {
    activePaintColor = customColorPicker.value;
    swatches.forEach((s) => s.classList.remove("active"));
  });
  clearColorLayerBtn.addEventListener("click", () => {
    manualColorCtx.clearRect(
      0,
      0,
      manualColorCanvas.width,
      manualColorCanvas.height,
    );
    if (rawLoadedImg) renderRestoredPhoto();
    statusText.textContent = "Aufgemalte Farben wurden entfernt.";
  });

  function pushRepairHistory() {
    if (repairHistory.length >= 10) repairHistory.shift();
    repairHistory.push({
      w: baseSourceCanvas.width,
      h: baseSourceCanvas.height,
      origData: origCtx.getImageData(
        0,
        0,
        originalCanvas.width,
        originalCanvas.height,
      ),
      baseData: baseSourceCtx.getImageData(
        0,
        0,
        baseSourceCanvas.width,
        baseSourceCanvas.height,
      ),
      colorData: manualColorCtx.getImageData(
        0,
        0,
        manualColorCanvas.width,
        manualColorCanvas.height,
      ),
    });
    undoRepairBtn.disabled = false;
  }
  function undoRepairAction() {
    if (repairHistory.length === 0) return;
    const prev = repairHistory.pop();
    if (
      baseSourceCanvas.width !== prev.w ||
      baseSourceCanvas.height !== prev.h
    ) {
      resizeAllCanvases(prev.w, prev.h);
      calculateBaseDisplaySize(prev.w, prev.h);
    }
    origCtx.putImageData(prev.origData, 0, 0);
    baseSourceCtx.putImageData(prev.baseData, 0, 0);
    manualColorCtx.putImageData(prev.colorData, 0, 0);
    undoRepairBtn.disabled = repairHistory.length === 0;
    renderRestoredPhoto();
    statusText.textContent =
      "Letzter Reparatur-/Zuschnitt-Schritt rückgängig gemacht.";
  }
  undoRepairBtn.addEventListener("click", undoRepairAction);
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      undoRepairAction();
    }
  });

  cropBorderBtn.addEventListener("click", () => {
    if (!rawLoadedImg) return;
    const w = baseSourceCanvas.width;
    const h = baseSourceCanvas.height;
    const data = baseSourceCtx.getImageData(0, 0, w, h).data;
    function isBorderRow(y) {
      let brightPixels = 0;
      for (let x = 0; x < w; x += 2) {
        const idx = (y * w + x) * 4;
        const luma =
          0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (luma > 218) brightPixels++;
      }
      return brightPixels / (w / 2) > 0.85;
    }
    function isBorderCol(x) {
      let brightPixels = 0;
      for (let y = 0; y < h; y += 2) {
        const idx = (y * w + x) * 4;
        const luma =
          0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (luma > 218) brightPixels++;
      }
      return brightPixels / (h / 2) > 0.85;
    }
    const maxCropX = Math.floor(w * 0.2);
    const maxCropY = Math.floor(h * 0.2);
    let top = 0;
    while (top < maxCropY && isBorderRow(top)) top++;
    let bottom = h - 1;
    while (bottom > h - maxCropY && isBorderRow(bottom)) bottom--;
    let left = 0;
    while (left < maxCropX && isBorderCol(left)) left++;
    let right = w - 1;
    while (right > w - maxCropX && isBorderCol(right)) right--;
    const newW = right - left + 1;
    const newH = bottom - top + 1;
    if (newW >= w - 4 && newH >= h - 4) {
      statusText.textContent = "Kein ausgeprägter weißer Papierrand erkannt.";
      return;
    }
    pushRepairHistory();
    const origCrop = origCtx.getImageData(left, top, newW, newH);
    const baseCrop = baseSourceCtx.getImageData(left, top, newW, newH);
    const colorCrop = manualColorCtx.getImageData(left, top, newW, newH);
    resizeAllCanvases(newW, newH);
    origCtx.putImageData(origCrop, 0, 0);
    baseSourceCtx.putImageData(baseCrop, 0, 0);
    manualColorCtx.putImageData(colorCrop, 0, 0);
    calculateBaseDisplaySize(newW, newH);
    renderRestoredPhoto();
    statusText.textContent =
      "Alter Papierrand wurde automatisch abgeschnitten.";
  });

  function getCanvasCoords(e) {
    const rect = paintInteractCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * paintInteractCanvas.width) / rect.width,
      y: ((e.clientY - rect.top) * paintInteractCanvas.height) / rect.height,
      percentX: ((e.clientX - rect.left) / rect.width) * 100,
    };
  }
  paintInteractCanvas.addEventListener("pointerdown", (e) => {
    if (!rawLoadedImg) return;
    e.preventDefault();
    const pos = getCanvasCoords(e);
    if (interactMode === "compare") {
      isPointerActive = true;
      setSplitPosition(pos.percentX);
    } else if (interactMode === "wand") {
      const x = Math.floor(pos.x);
      const y = Math.floor(pos.y);
      if (
        x >= 0 &&
        x < baseSourceCanvas.width &&
        y >= 0 &&
        y < baseSourceCanvas.height
      ) {
        pushRepairHistory();
        magicWandColorize(x, y, parseInt(wandTolSlider.value, 10));
        renderRestoredPhoto();
        statusText.textContent = "Fläche mit Zauberstab eingefärbt.";
      }
    } else if (interactMode === "heal") {
      isPointerActive = true;
      interactCtx.clearRect(
        0,
        0,
        paintInteractCanvas.width,
        paintInteractCanvas.height,
      );
      lastPaintPt = pos;
      drawHealMaskStroke(pos.x, pos.y, pos.x, pos.y);
    } else if (interactMode === "paint" || interactMode === "erase") {
      isPointerActive = true;
      lastPaintPt = pos;
      paintColorStroke(pos.x, pos.y, pos.x, pos.y);
      renderRestoredPhoto();
    }
  });
  paintInteractCanvas.addEventListener("pointermove", (e) => {
    if (!isPointerActive || !rawLoadedImg) return;
    e.preventDefault();
    const pos = getCanvasCoords(e);
    if (interactMode === "compare") {
      setSplitPosition(pos.percentX);
    } else if (interactMode === "heal" && lastPaintPt) {
      drawHealMaskStroke(lastPaintPt.x, lastPaintPt.y, pos.x, pos.y);
      lastPaintPt = pos;
    } else if (
      (interactMode === "paint" || interactMode === "erase") &&
      lastPaintPt
    ) {
      paintColorStroke(lastPaintPt.x, lastPaintPt.y, pos.x, pos.y);
      lastPaintPt = pos;
      renderRestoredPhoto();
    }
  });
  window.addEventListener("pointerup", () => {
    if (isPointerActive && interactMode === "heal") {
      pushRepairHistory();
      executeScratchInpainting();
      interactCtx.clearRect(
        0,
        0,
        paintInteractCanvas.width,
        paintInteractCanvas.height,
      );
      renderRestoredPhoto();
      statusText.textContent = "Kratzer/Riss repariert!";
    }
    isPointerActive = false;
    lastPaintPt = null;
  });
  function drawHealMaskStroke(x1, y1, x2, y2) {
    const rect = paintInteractCanvas.getBoundingClientRect();
    const scale = paintInteractCanvas.width / rect.width;
    const radius = parseInt(brushSizeSlider.value, 10) * scale;
    interactCtx.save();
    interactCtx.strokeStyle = "rgba(225, 29, 72, 0.75)";
    interactCtx.lineWidth = radius;
    interactCtx.lineCap = "round";
    interactCtx.lineJoin = "round";
    interactCtx.beginPath();
    interactCtx.moveTo(x1, y1);
    interactCtx.lineTo(x2, y2);
    interactCtx.stroke();
    interactCtx.restore();
  }

  function executeScratchInpainting() {
    const w = baseSourceCanvas.width;
    const h = baseSourceCanvas.height;
    const imgData = baseSourceCtx.getImageData(0, 0, w, h);
    const maskData = interactCtx.getImageData(0, 0, w, h);
    const pixels = imgData.data;
    const mPixels = maskData.data;
    const mask = new Uint8Array(w * h);
    const origMask = new Uint8Array(w * h);
    let remaining = 0;
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (mPixels[idx * 4 + 3] > 20) {
          mask[idx] = 1;
          origMask[idx] = 1;
          remaining++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (remaining === 0) return;
    minX = Math.max(0, minX - 2);
    minY = Math.max(0, minY - 2);
    maxX = Math.min(w - 1, maxX + 2);
    maxY = Math.min(h - 1, maxY + 2);
    const dx = [-1, 0, 1, -1, 1, -1, 0, 1];
    const dy = [-1, -1, -1, 0, 0, 1, 1, 1];
    const weights = [0.7, 1.0, 0.7, 1.0, 1.0, 0.7, 1.0, 0.7];
    let guard = 0;
    while (remaining > 0 && guard < Math.max(w, h) * 2) {
      guard++;
      const nextMask = new Uint8Array(mask);
      const updates = [];
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * w + x;
          if (mask[idx] === 1) {
            let rSum = 0;
            let gSum = 0;
            let bSum = 0;
            let wSum = 0;
            for (let n = 0; n < 8; n++) {
              const nx = x + dx[n];
              const ny = y + dy[n];
              if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                const nIdx = ny * w + nx;
                if (mask[nIdx] === 0) {
                  const pIdx = nIdx * 4;
                  const wt = weights[n];
                  rSum += pixels[pIdx] * wt;
                  gSum += pixels[pIdx + 1] * wt;
                  bSum += pixels[pIdx + 2] * wt;
                  wSum += wt;
                }
              }
            }
            if (wSum > 0) {
              updates.push({
                idx: idx,
                r: rSum / wSum,
                g: gSum / wSum,
                b: bSum / wSum,
              });
              nextMask[idx] = 0;
              remaining--;
            }
          }
        }
      }
      if (updates.length === 0) break;
      for (let i = 0; i < updates.length; i++) {
        const u = updates[i];
        const pIdx = u.idx * 4;
        pixels[pIdx] = u.r;
        pixels[pIdx + 1] = u.g;
        pixels[pIdx + 2] = u.b;
      }
      mask.set(nextMask);
    }

    for (let pass = 0; pass < 8; pass++) {
      const copy = new Uint8ClampedArray(pixels);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const idx = y * w + x;
          if (origMask[idx] === 1) {
            let r = 0;
            let g = 0;
            let b = 0;
            let count = 0;
            for (let n = 0; n < 8; n++) {
              const nx = x + dx[n];
              const ny = y + dy[n];
              if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                const pIdx = (ny * w + nx) * 4;
                r += copy[pIdx];
                g += copy[pIdx + 1];
                b += copy[pIdx + 2];
                count++;
              }
            }
            const tIdx = idx * 4;
            pixels[tIdx] = r / count;
            pixels[tIdx + 1] = g / count;
            pixels[tIdx + 2] = b / count;
          }
        }
      }
    }
    baseSourceCtx.putImageData(imgData, 0, 0);
  }
  function paintColorStroke(x1, y1, x2, y2) {
    const rect = paintInteractCanvas.getBoundingClientRect();
    const scale = paintInteractCanvas.width / rect.width;
    const radius = parseInt(brushSizeSlider.value, 10) * scale;
    manualColorCtx.save();
    if (interactMode === "paint") {
      manualColorCtx.globalCompositeOperation = "source-over";
      manualColorCtx.strokeStyle = activePaintColor;
    } else {
      manualColorCtx.globalCompositeOperation = "destination-out";
      manualColorCtx.strokeStyle = "rgba(0,0,0,1)";
    }
    manualColorCtx.lineWidth = radius;
    manualColorCtx.lineCap = "round";
    manualColorCtx.lineJoin = "round";
    manualColorCtx.beginPath();
    manualColorCtx.moveTo(x1, y1);
    manualColorCtx.lineTo(x2, y2);
    manualColorCtx.stroke();
    manualColorCtx.restore();
  }

  function magicWandColorize(startX, startY, tolerance) {
    const w = baseSourceCanvas.width;
    const h = baseSourceCanvas.height;
    const srcData = baseSourceCtx.getImageData(0, 0, w, h).data;
    const colorImgData = manualColorCtx.getImageData(0, 0, w, h);
    const cData = colorImgData.data;
    const hex = activePaintColor.replace("#", "");
    const fillR = parseInt(hex.substring(0, 2), 16);
    const fillG = parseInt(hex.substring(2, 4), 16);
    const fillB = parseInt(hex.substring(4, 6), 16);
    const startIdx = (startY * w + startX) * 4;
    const targetR = srcData[startIdx];
    const targetG = srcData[startIdx + 1];
    const targetB = srcData[startIdx + 2];
    const visited = new Uint8Array(w * h);
    const stack = [startY * w + startX];
    visited[startY * w + startX] = 1;
    const maxDistSq = tolerance * tolerance * 3;
    while (stack.length > 0) {
      const idx = stack.pop();
      const pIdx = idx * 4;
      const dr = srcData[pIdx] - targetR;
      const dg = srcData[pIdx + 1] - targetG;
      const db = srcData[pIdx + 2] - targetB;
      const distSq = dr * dr + dg * dg + db * db;
      if (distSq <= maxDistSq) {
        cData[pIdx] = fillR;
        cData[pIdx + 1] = fillG;
        cData[pIdx + 2] = fillB;
        cData[pIdx + 3] = 255;
        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0 && !visited[idx - 1]) {
          visited[idx - 1] = 1;
          stack.push(idx - 1);
        }
        if (x < w - 1 && !visited[idx + 1]) {
          visited[idx + 1] = 1;
          stack.push(idx + 1);
        }
        if (y > 0 && !visited[idx - w]) {
          visited[idx - w] = 1;
          stack.push(idx - w);
        }
        if (y < h - 1 && !visited[idx + w]) {
          visited[idx + w] = 1;
          stack.push(idx + w);
        }
      }
    }
    manualColorCtx.putImageData(colorImgData, 0, 0);
  }

  autoRestoreBtn.addEventListener("click", () => {
    if (!rawLoadedImg) return;
    const w = baseSourceCanvas.width;
    const h = baseSourceCanvas.height;
    const data = baseSourceCtx.getImageData(0, 0, w, h).data;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let minLuma = 255;
    let maxLuma = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      rSum += r;
      gSum += g;
      bSum += b;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luma < minLuma) minLuma = luma;
      if (luma > maxLuma) maxLuma = luma;
      count++;
    }
    const avgR = rSum / count;
    const avgG = gSum / count;
    const avgB = bSum / count;
    const yellowCast = (avgR + avgG) / 2 - avgB;
    deyellowSlider.value =
      yellowCast > 8 ? Math.min(100, Math.round(yellowCast * 1.8)) : 15;
    const dynamicRange = maxLuma - minLuma;
    if (dynamicRange < 210) {
      const boost = Math.round(100 + (220 - dynamicRange) * 0.35);
      contrastSlider.value = Math.min(165, Math.max(110, boost));
    } else {
      contrastSlider.value = 115;
    }
    dustSlider.value = 1;
    sharpenSlider.value = 35;
    updateLabels();
    renderRestoredPhoto();
    statusText.textContent =
      "Auto-Restaurierung angewendet: Gelbstich neutralisiert, Staub geglättet & Kontrast optimiert.";
  });

  colorPresetSelect.addEventListener("change", () => {
    if (!rawLoadedImg) return;
    const preset = colorPresetSelect.value;
    if (preset !== "none") {
      deyellowSlider.value = 90;
      vibranceSlider.value = 125;
      statusText.textContent =
        "Szenen-Kolorierung aktiv! Nutze Zauberstab oder Pinsel für weitere Details.";
    }
    updateLabels();
    renderRestoredPhoto();
  });
  resetAllBtn.addEventListener("click", () => {
    if (!rawLoadedImg) return;
    initWorkspaceFromImage(rawLoadedImg);
    resetParameters();
    setSplitPosition(50);
    renderRestoredPhoto();
    statusText.textContent =
      "Bild und alle Einstellungen wurden vollständig zurückgesetzt.";
  });

  [
    straightenSlider,
    dustSlider,
    deyellowSlider,
    contrastSlider,
    brightSlider,
    sharpenSlider,
    vibranceSlider,
    brushSizeSlider,
    wandTolSlider,
    paintOpacitySlider,
  ].forEach((slider) => {
    slider.addEventListener("input", () => {
      updateLabels();
      if (rawLoadedImg) renderRestoredPhoto();
    });
  });
  function updateLabels() {
    straightenVal.textContent = parseFloat(straightenSlider.value).toFixed(1);
    dustVal.textContent = dustSlider.value;
    deyellowVal.textContent = deyellowSlider.value;
    contrastVal.textContent = contrastSlider.value;
    brightVal.textContent = brightSlider.value;
    sharpenVal.textContent = sharpenSlider.value;
    vibranceVal.textContent = vibranceSlider.value;
    brushSizeVal.textContent = brushSizeSlider.value;
    wandTolVal.textContent = wandTolSlider.value;
    paintOpacityVal.textContent = paintOpacitySlider.value;
  }

  function applyMedianFilter(imgData, w, h) {
    const src = imgData.data;
    const out = new Uint8ClampedArray(src);
    const rArr = new Uint8Array(9);
    const gArr = new Uint8Array(9);
    const bArr = new Uint8Array(9);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        let k = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const idx = ((y + dy) * w + (x + dx)) * 4;
            rArr[k] = src[idx];
            gArr[k] = src[idx + 1];
            bArr[k] = src[idx + 2];
            k++;
          }
        }
        rArr.sort();
        gArr.sort();
        bArr.sort();
        const target = (y * w + x) * 4;
        out[target] = rArr[4];
        out[target + 1] = gArr[4];
        out[target + 2] = bArr[4];
      }
    }
    src.set(out);
  }

  function renderRestoredPhoto() {
    const w = baseSourceCanvas.width;
    const h = baseSourceCanvas.height;
    const angleDeg = parseFloat(straightenSlider.value);
    const dustLevel = parseInt(dustSlider.value, 10);
    const deyellow = parseInt(deyellowSlider.value, 10) / 100;
    const contrast = parseInt(contrastSlider.value, 10);
    const brightness = parseInt(brightSlider.value, 10);
    const sharpen = parseInt(sharpenSlider.value, 10) / 100;
    const vibrance = parseInt(vibranceSlider.value, 10);
    const colorPreset = colorPresetSelect.value;

    const workCanvas = document.createElement("canvas");
    workCanvas.width = w;
    workCanvas.height = h;
    const wCtx = workCanvas.getContext("2d", { willReadFrequently: true });
    let filterStr =
      "brightness(" + brightness + "%) contrast(" + contrast + "%)";
    if (colorPreset === "none") {
      filterStr += " saturate(" + vibrance + "%)";
    }
    wCtx.save();
    wCtx.filter = filterStr;
    if (angleDeg !== 0) {
      const rad = (angleDeg * Math.PI) / 180;

      const zoomFix = 1 + Math.abs(Math.sin(rad)) * 0.45;
      wCtx.translate(w / 2, h / 2);
      wCtx.rotate(rad);
      wCtx.scale(zoomFix, zoomFix);
      wCtx.drawImage(baseSourceCanvas, -w / 2, -h / 2);
    } else {
      wCtx.drawImage(baseSourceCanvas, 0, 0);
    }
    wCtx.restore();
    const imgData = wCtx.getImageData(0, 0, w, h);

    for (let d = 0; d < dustLevel; d++) {
      applyMedianFilter(imgData, w, h);
    }
    const p = imgData.data;

    for (let i = 0; i < p.length; i += 4) {
      let r = p[i];
      let g = p[i + 1];
      let b = p[i + 2];
      if (deyellow > 0) {
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        r = r + (luma - r) * deyellow;
        g = g + (luma - g) * deyellow;
        b = b + (luma - b) * deyellow;
      }
      if (colorPreset !== "none") {
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const norm = luma / 255;
        const satBoost = vibrance / 100;
        if (colorPreset === "portrait") {
          const warm = Math.sin(norm * Math.PI) * 30 * satBoost;
          const cool = (1 - norm) * 14 * satBoost;
          r = luma + warm * 1.15 - cool * 0.4;
          g = luma + warm * 0.35;
          b = luma - warm * 0.75 + cool;
        } else if (colorPreset === "landscape") {
          const skyFactor = Math.max(0, (norm - 0.55) / 0.45) * 34 * satBoost;
          const natureFactor = Math.sin(norm * Math.PI) * 24 * satBoost;
          r = luma - skyFactor * 0.6 + natureFactor * 0.15;
          g = luma + natureFactor * 0.65 + skyFactor * 0.15;
          b = luma + skyFactor * 1.1 - natureFactor * 0.45;
        } else if (colorPreset === "vintage") {
          const mid = Math.sin(norm * Math.PI) * 22 * satBoost;
          r = luma + mid * 0.9;
          g = luma + mid * 0.55;
          b = luma - mid * 0.3 + (1 - norm) * 18 * satBoost;
        }
      }
      p[i] = Math.min(255, Math.max(0, r));
      p[i + 1] = Math.min(255, Math.max(0, g));
      p[i + 2] = Math.min(255, Math.max(0, b));
    }

    if (sharpen > 0) {
      const copy = new Uint8ClampedArray(p);
      const strength = sharpen * 0.75;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          const up = ((y - 1) * w + x) * 4;
          const down = ((y + 1) * w + x) * 4;
          const left = (y * w + (x - 1)) * 4;
          const right = (y * w + (x + 1)) * 4;
          for (let c = 0; c < 3; c++) {
            const center = copy[idx + c];
            const neighbors =
              (copy[up + c] +
                copy[down + c] +
                copy[left + c] +
                copy[right + c]) /
              4;
            const detail = center - neighbors;
            p[idx + c] = Math.min(255, Math.max(0, center + detail * strength));
          }
        }
      }
    }
    wCtx.putImageData(imgData, 0, 0);

    resCtx.clearRect(0, 0, w, h);
    resCtx.drawImage(workCanvas, 0, 0);

    resCtx.save();
    resCtx.globalCompositeOperation = "color";
    resCtx.globalAlpha = parseInt(paintOpacitySlider.value, 10) / 100;
    resCtx.filter = "blur(3px)";
    resCtx.drawImage(manualColorCanvas, 0, 0);
    resCtx.restore();
  }

  downloadBtn.addEventListener("click", () => {
    if (!rawLoadedImg) return;
    const format = exportFormat.value;
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const ext = format === "jpeg" ? "jpg" : "png";
    const link = document.createElement("a");
    link.download = "foto-restauriert." + ext;
    link.href = restoredCanvas.toDataURL(mime, 0.92);
    link.click();
    statusText.textContent = "Restauriertes Foto erfolgreich gespeichert!";
  });
}
