(() => {
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const MIN_TARGET_KB = 1;
  const MAX_TARGET_KB = 2048;
  const MAX_EDGE = 3200;
  const MIN_EDGE = 96;
  const JPEG_TYPE = 'image/jpeg';

  const elements = {
    fileInput: document.querySelector('#file-input'),
    browseButton: document.querySelector('#browse-button'),
    dropZone: document.querySelector('#drop-zone'),
    selectedFile: document.querySelector('#selected-file'),
    fileName: document.querySelector('#file-name'),
    fileSize: document.querySelector('#file-size'),
    removeFile: document.querySelector('#remove-file'),
    customKb: document.querySelector('#custom-kb'),
    targetHint: document.querySelector('#target-hint'),
    downloadButton: document.querySelector('#download-button'),
    downloadLabel: document.querySelector('#download-label'),
    processStatus: document.querySelector('#process-status'),
    originalPreview: document.querySelector('#original-preview'),
    resultPreview: document.querySelector('#result-preview'),
    originalMeta: document.querySelector('#original-meta'),
    resultMeta: document.querySelector('#result-meta'),
    previewBadge: document.querySelector('#preview-badge'),
    processingOverlay: document.querySelector('#processing-overlay'),
    originalStage: document.querySelector('#original-stage'),
    resultStage: document.querySelector('#result-stage'),
    presetButtons: [...document.querySelectorAll('.preset-button')],
  };

  let sourceFile = null;
  let originalUrl = null;
  let resultUrl = null;
  let targetKb = 30;
  let generation = 0;

  const formatBytes = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  };

  function setStatus(message, type = '') {
    elements.processStatus.textContent = message;
    elements.processStatus.className = `process-status${type ? ` ${type}` : ''}`;
  }

  function updateTarget(nextTarget) {
    targetKb = nextTarget;
    elements.presetButtons.forEach((button) => {
      const isSelected = Number(button.dataset.kb) === targetKb && !elements.customKb.value;
      button.classList.toggle('selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    elements.targetHint.textContent = `Your image will be compressed to ${targetKb} KB or less.`;
    if (sourceFile) processImage();
  }

  function setProcessing(isProcessing) {
    elements.processingOverlay.hidden = !isProcessing;
    elements.downloadButton.disabled = isProcessing || !resultUrl;
    if (isProcessing) {
      elements.previewBadge.textContent = 'PROCESSING';
      elements.previewBadge.classList.remove('ready');
    }
  }

  function revokeResultUrl() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
  }

  function clearImage() {
    generation += 1;
    sourceFile = null;
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    originalUrl = null;
    revokeResultUrl();
    elements.fileInput.value = '';
    elements.selectedFile.hidden = true;
    elements.originalPreview.hidden = true;
    elements.resultPreview.hidden = true;
    elements.originalMeta.textContent = '—';
    elements.resultMeta.textContent = '—';
    elements.originalStage.querySelector('.empty-preview').hidden = false;
    elements.resultStage.querySelector('.empty-preview').hidden = false;
    elements.previewBadge.textContent = 'WAITING FOR IMAGE';
    elements.previewBadge.classList.remove('ready');
    elements.downloadLabel.textContent = 'Download your image';
    elements.processingOverlay.hidden = true;
    elements.downloadButton.disabled = true;
    setStatus('Add an image to get started.');
  }

  function showFile(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus('Please choose a JPG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setStatus('This image is over 20 MB. Choose a smaller file to continue.', 'error');
      return;
    }
    if (!file.size) {
      setStatus('This file appears to be empty. Choose another image.', 'error');
      return;
    }

    generation += 1;
    sourceFile = file;
    revokeResultUrl();
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    originalUrl = URL.createObjectURL(file);
    elements.originalPreview.src = originalUrl;
    elements.originalPreview.hidden = false;
    elements.originalStage.querySelector('.empty-preview').hidden = true;
    elements.resultPreview.hidden = true;
    elements.resultStage.querySelector('.empty-preview').hidden = true;
    elements.selectedFile.hidden = false;
    elements.fileName.textContent = file.name;
    elements.fileSize.textContent = formatBytes(file.size);
    elements.originalMeta.textContent = formatBytes(file.size);
    elements.resultMeta.textContent = 'Working…';
    elements.previewBadge.textContent = 'WORKING ON IT';
    elements.previewBadge.classList.remove('ready');
    elements.downloadButton.disabled = true;
    setStatus('Preparing your image…');
    processImage();
  }

  function canvasToBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Your browser could not create the resized image.'));
      }, JPEG_TYPE, quality);
    });
  }

  async function loadImage(file) {
    if ('createImageBitmap' in window) {
      try {
        return await createImageBitmap(file);
      } catch {
        // Fall back to an image element for browsers or files without bitmap support.
      }
    }

    return new Promise((resolve, reject) => {
      const image = new Image();
      const temporaryUrl = URL.createObjectURL(file);
      image.onload = () => {
        URL.revokeObjectURL(temporaryUrl);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(temporaryUrl);
        reject(new Error('We could not read this image. Try another file.'));
      };
      image.src = temporaryUrl;
    });
  }

  async function makeUnderLimit(file, targetBytes) {
    const image = await loadImage(file);
    const originalWidth = image.width;
    const originalHeight = image.height;
    if (!originalWidth || !originalHeight) throw new Error('This image has invalid dimensions.');

    const initialScale = Math.min(1, MAX_EDGE / Math.max(originalWidth, originalHeight));
    let width = Math.max(1, Math.round(originalWidth * initialScale));
    let height = Math.max(1, Math.round(originalHeight * initialScale));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas is not available in this browser.');

    let smallestBlob = null;
    for (let resizePass = 0; resizePass < 15; resizePass += 1) {
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      const lowestQualityBlob = await canvasToBlob(canvas, 0.18);
      smallestBlob = lowestQualityBlob;
      if (lowestQualityBlob.size <= targetBytes) {
        let bestBlob = lowestQualityBlob;
        let low = 0.18;
        let high = 0.94;
        for (let attempt = 0; attempt < 9; attempt += 1) {
          const quality = (low + high) / 2;
          const candidate = await canvasToBlob(canvas, quality);
          if (candidate.size <= targetBytes) {
            bestBlob = candidate;
            low = quality;
          } else {
            high = quality;
          }
        }
        if (image.close) image.close();
        return { blob: bestBlob, width, height };
      }

      const longestEdge = Math.max(width, height);
      const nextLongestEdge = Math.max(MIN_EDGE, Math.floor(longestEdge * 0.82));
      if (nextLongestEdge === longestEdge) break;
      const scale = nextLongestEdge / longestEdge;
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    if (image.close) image.close();
    if (smallestBlob && smallestBlob.size <= targetBytes) {
      return { blob: smallestBlob, width, height };
    }
    throw new Error('Could not reach that size without making the image too small. Try a higher KB limit.');
  }

  async function processImage() {
    if (!sourceFile) return;
    const thisGeneration = ++generation;
    const file = sourceFile;
    const budget = targetKb * 1024;
    revokeResultUrl();
    elements.resultPreview.hidden = true;
    elements.resultMeta.textContent = 'Working…';
    elements.downloadLabel.textContent = 'Preparing download…';
    setProcessing(true);
    setStatus('Optimizing your image in this browser…');

    try {
      const { blob, width, height } = await makeUnderLimit(file, budget);
      if (thisGeneration !== generation) return;
      resultUrl = URL.createObjectURL(blob);
      elements.resultPreview.src = resultUrl;
      elements.resultPreview.hidden = false;
      elements.resultStage.querySelector('.empty-preview').hidden = true;
      elements.resultMeta.textContent = `${formatBytes(blob.size)} · ${width} × ${height}`;
      elements.downloadLabel.textContent = 'Download your image';
      elements.previewBadge.textContent = 'READY TO USE';
      elements.previewBadge.classList.add('ready');
      elements.downloadButton.disabled = false;
      setStatus(`Ready — ${formatBytes(blob.size)} of ${targetKb} KB maximum.`, 'success');
    } catch (error) {
      if (thisGeneration !== generation) return;
      elements.resultMeta.textContent = 'Not available';
      elements.downloadLabel.textContent = 'Download your image';
      elements.previewBadge.textContent = 'NEEDS ATTENTION';
      elements.previewBadge.classList.remove('ready');
      elements.downloadButton.disabled = true;
      setStatus(error.message || 'Something went wrong while resizing this image.', 'error');
    } finally {
      if (thisGeneration === generation) elements.processingOverlay.hidden = true;
    }
  }

  elements.browseButton.addEventListener('click', (event) => {
    event.stopPropagation();
    elements.fileInput.click();
  });
  elements.dropZone.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    elements.fileInput.click();
  });
  elements.dropZone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      elements.fileInput.click();
    }
  });
  elements.fileInput.addEventListener('change', (event) => showFile(event.target.files[0]));
  elements.removeFile.addEventListener('click', clearImage);

  for (const button of elements.presetButtons) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.kb) === targetKb));
    button.addEventListener('click', () => {
      elements.customKb.value = '';
      updateTarget(Number(button.dataset.kb));
    });
  }

  elements.customKb.addEventListener('input', () => {
    const value = Number(elements.customKb.value);
    if (!elements.customKb.value) {
      elements.presetButtons.forEach((button) => {
        const selected = Number(button.dataset.kb) === targetKb;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      elements.targetHint.textContent = `Your image will be compressed to ${targetKb} KB or less.`;
      return;
    }
    if (!Number.isInteger(value) || value < MIN_TARGET_KB || value > MAX_TARGET_KB) {
      elements.targetHint.textContent = `Enter a whole number from ${MIN_TARGET_KB} to ${MAX_TARGET_KB} KB.`;
      return;
    }
    elements.presetButtons.forEach((button) => {
      button.classList.remove('selected');
      button.setAttribute('aria-pressed', 'false');
    });
    updateTarget(value);
  });

  elements.dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    elements.dropZone.classList.add('drag-over');
  });
  elements.dropZone.addEventListener('dragleave', (event) => {
    if (!elements.dropZone.contains(event.relatedTarget)) elements.dropZone.classList.remove('drag-over');
  });
  elements.dropZone.addEventListener('drop', (event) => {
    event.preventDefault();
    elements.dropZone.classList.remove('drag-over');
    showFile(event.dataTransfer.files[0]);
  });
  window.addEventListener('dragover', (event) => event.preventDefault());
  window.addEventListener('drop', (event) => event.preventDefault());

  elements.downloadButton.addEventListener('click', () => {
    if (!resultUrl || !sourceFile) return;
    const link = document.createElement('a');
    const baseName = sourceFile.name.replace(/\.[^.]+$/, '') || 'image';
    link.href = resultUrl;
    link.download = `${baseName}-${targetKb}kb.jpg`;
    document.body.append(link);
    link.click();
    link.remove();
  });
})();
