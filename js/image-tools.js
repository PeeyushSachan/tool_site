(() => {
  const MAX_FILE_BYTES = 30 * 1024 * 1024;
  const MAX_CANVAS_EDGE = 8192;
  const SUPPORTED_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif',
  ]);
  const TYPE_BY_EXTENSION = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif',
  };
  const panels = ['compress', 'convert', 'edit'];
  const tabs = [...document.querySelectorAll('[data-image-tab]')];
  if (!tabs.length) return;

  const elements = {
    fileInput: document.querySelector('#image-tools-file'),
    dropZone: document.querySelector('#image-tools-drop'),
    browse: document.querySelector('#image-tools-browse'),
    fileCard: document.querySelector('#image-selected-file'),
    fileName: document.querySelector('#image-file-name'),
    fileSize: document.querySelector('#image-file-size'),
    remove: document.querySelector('#image-remove-file'),
    uploadStatus: document.querySelector('#image-upload-status'),
    quality: document.querySelector('#compress-quality'),
    qualityValue: document.querySelector('#quality-value'),
    compressOriginalSize: document.querySelector('#compress-original-size'),
    compressResultSize: document.querySelector('#compress-result-size'),
    compressSaved: document.querySelector('#compress-saved'),
    compressFormat: document.querySelector('#compress-format-chip'),
    compressOriginalDimensions: document.querySelector('#compress-original-dimensions'),
    compressResultDimensions: document.querySelector('#compress-result-dimensions'),
    compressOriginalPreview: document.querySelector('#compress-original-preview'),
    compressResultPreview: document.querySelector('#compress-result-preview'),
    compressStatus: document.querySelector('#compress-status'),
    compressLoading: document.querySelector('#compress-loading'),
    compressDownload: document.querySelector('#compress-download'),
    convertFormat: document.querySelector('#convert-format'),
    convertNote: document.querySelector('#convert-note'),
    convertPreview: document.querySelector('#convert-preview'),
    convertMeta: document.querySelector('#convert-preview-meta'),
    convertLoading: document.querySelector('#convert-loading'),
    convertStatus: document.querySelector('#convert-status'),
    convertDownload: document.querySelector('#convert-download'),
    rotateLeft: document.querySelector('#rotate-left'),
    rotateRight: document.querySelector('#rotate-right'),
    flipHorizontal: document.querySelector('#flip-horizontal'),
    flipVertical: document.querySelector('#flip-vertical'),
    resizeWidth: document.querySelector('#resize-width'),
    resizeHeight: document.querySelector('#resize-height'),
    lockAspect: document.querySelector('#lock-aspect'),
    editPreview: document.querySelector('#edit-preview'),
    editMeta: document.querySelector('#edit-preview-meta'),
    editLoading: document.querySelector('#edit-loading'),
    editStatus: document.querySelector('#edit-status'),
    editDownload: document.querySelector('#edit-download'),
  };

  let sourceFile = null;
  let sourceImage = null;
  let sourceUrl = null;
  let sourceType = '';
  let sourceWidth = 0;
  let sourceHeight = 0;
  let outputUrls = {};
  let outputBlobs = {};
  let renderTokens = { compress: 0, convert: 0, edit: 0 };
  let rotation = 0;
  let flipX = false;
  let flipY = false;
  let resizeWidth = 0;
  let resizeHeight = 0;
  let compressTimer = 0;
  let loadRequest = 0;

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function setStatus(element, message, type = '') {
    element.textContent = message;
    element.className = `image-action-status${type ? ` ${type}` : ''}`;
  }

  function setUploadStatus(message, type = '') {
    elements.uploadStatus.textContent = message;
    elements.uploadStatus.className = `image-upload-status${type ? ` ${type}` : ''}`;
  }

  function replacePreviewUrl(key, imageElement, blob) {
    if (outputUrls[key]) URL.revokeObjectURL(outputUrls[key]);
    const url = URL.createObjectURL(blob);
    outputUrls[key] = url;
    outputBlobs[key] = blob;
    imageElement.src = url;
    imageElement.hidden = false;
    imageElement.closest('.image-preview-frame').querySelector('.image-preview-empty').hidden = true;
  }

  function setLoading(key, loading) {
    const loadingElement = elements[`${key}Loading`];
    if (loadingElement) loadingElement.hidden = !loading;
    elements[`${key}Download`].disabled = loading || !outputBlobs[key];
  }

  function getExtension(type) {
    if (type === 'image/jpeg') return 'jpg';
    if (type === 'image/png') return 'png';
    if (type === 'image/webp') return 'webp';
    return 'png';
  }

  function getOutputTypeForCompress() {
    return sourceType === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
  }

  function getOutputTypeForEdit() {
    return ['image/jpeg', 'image/png', 'image/webp'].includes(sourceType) ? sourceType : 'image/png';
  }

  function makeCanvas(width, height, type = '') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    if (type === 'image/jpeg') {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
    }
    return { canvas, context };
  }

  function canvasToBlob(canvas, type, quality = 0.92) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Your browser could not export this image. Try another format.'));
      }, type, quality);
    });
  }

  function downloadOutput(key, suffix) {
    const blob = outputBlobs[key];
    if (!blob || !sourceFile) return;
    const baseName = sourceFile.name.replace(/\.[^.]+$/, '') || 'image';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${baseName}-${suffix}.${getExtension(blob.type)}`;
    document.body.append(link);
    link.click();
    link.remove();
    const url = link.href;
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function clearOutputs() {
    for (const key of panels) {
      renderTokens[key] += 1;
      if (outputUrls[key]) URL.revokeObjectURL(outputUrls[key]);
    }
    outputUrls = {};
    outputBlobs = {};
    elements.compressOriginalPreview.hidden = true;
    elements.compressResultPreview.hidden = true;
    elements.convertPreview.hidden = true;
    elements.editPreview.hidden = true;
    document.querySelectorAll('.image-preview-empty').forEach((item) => { item.hidden = false; });
    elements.compressOriginalSize.textContent = '—';
    elements.compressResultSize.textContent = '—';
    elements.compressSaved.textContent = '—';
    elements.compressOriginalDimensions.textContent = '—';
    elements.compressResultDimensions.textContent = '—';
    elements.convertMeta.textContent = '—';
    elements.editMeta.textContent = '—';
    elements.compressLoading.hidden = true;
    elements.convertLoading.hidden = true;
    elements.editLoading.hidden = true;
    for (const key of panels) elements[`${key}Download`].disabled = true;
    setStatus(elements.compressStatus, 'Upload an image to get started.');
    setStatus(elements.convertStatus, 'Choose an image format to convert.');
    setStatus(elements.editStatus, 'Choose an image to start editing.');
  }

  function supportedImageType(file) {
    if (SUPPORTED_TYPES.has(file.type)) return file.type;
    const extension = file.name.split('.').pop().toLowerCase();
    return TYPE_BY_EXTENSION[extension] || '';
  }

  function boundedDimensions(width, height) {
    const scale = Math.min(1, MAX_CANVAS_EDGE / Math.max(width, height));
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
  }

  function resetEditor() {
    const dimensions = boundedDimensions(sourceWidth, sourceHeight);
    resizeWidth = dimensions.width;
    resizeHeight = dimensions.height;
    rotation = 0;
    flipX = false;
    flipY = false;
    elements.resizeWidth.value = String(resizeWidth);
    elements.resizeHeight.value = String(resizeHeight);
    elements.resizeWidth.disabled = false;
    elements.resizeHeight.disabled = false;
    elements.lockAspect.disabled = false;
    elements.rotateLeft.disabled = false;
    elements.rotateRight.disabled = false;
    elements.flipHorizontal.disabled = false;
    elements.flipVertical.disabled = false;
  }

  function loadImageFile(file) {
    if (!file) return;
    const type = supportedImageType(file);
    if (!type) {
      setUploadStatus('That does not look like a supported image. Choose a JPG, PNG, WebP, GIF, BMP, or AVIF file.', 'error');
      return;
    }
    if (!file.size) {
      setUploadStatus('This file is empty. Choose another image.', 'error');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadStatus('Images must be 30 MB or smaller.', 'error');
      return;
    }

    const request = ++loadRequest;
    const candidateUrl = URL.createObjectURL(file);
    const candidateImage = new Image();
    candidateImage.onload = () => {
      if (request !== loadRequest) {
        URL.revokeObjectURL(candidateUrl);
        return;
      }
      if (!candidateImage.naturalWidth || !candidateImage.naturalHeight) {
        URL.revokeObjectURL(candidateUrl);
        setUploadStatus('We could not read this image. Try another file.', 'error');
        return;
      }
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      sourceFile = file;
      sourceImage = candidateImage;
      sourceUrl = candidateUrl;
      sourceType = type;
      sourceWidth = candidateImage.naturalWidth;
      sourceHeight = candidateImage.naturalHeight;
      clearOutputs();
      elements.fileCard.hidden = false;
      elements.fileName.textContent = file.name;
      elements.fileName.title = file.name;
      elements.fileSize.textContent = `${formatBytes(file.size)} · ${sourceWidth} × ${sourceHeight}`;
      elements.compressOriginalPreview.src = sourceUrl;
      elements.compressOriginalPreview.hidden = false;
      elements.compressOriginalPreview.closest('.image-preview-frame').querySelector('.image-preview-empty').hidden = true;
      elements.compressOriginalSize.textContent = formatBytes(file.size);
      elements.compressOriginalDimensions.textContent = `${sourceWidth} × ${sourceHeight}`;
      const preferredFormat = ['image/jpeg', 'image/png', 'image/webp'].includes(type) ? type : 'image/png';
      elements.convertFormat.value = preferredFormat;
      elements.convertFormat.disabled = false;
      elements.quality.disabled = false;
      elements.rotateLeft.disabled = false;
      elements.rotateRight.disabled = false;
      elements.flipHorizontal.disabled = false;
      elements.flipVertical.disabled = false;
      elements.resizeWidth.disabled = false;
      elements.resizeHeight.disabled = false;
      elements.lockAspect.disabled = false;
      resetEditor();
      setUploadStatus('Image loaded. Pick a tool below to start editing.', 'success');
      renderCompressor();
      renderConverter();
      renderEditor();
    };
    candidateImage.onerror = () => {
      URL.revokeObjectURL(candidateUrl);
      if (request !== loadRequest) return;
      setUploadStatus('This file could not be decoded as an image. Try a different file.', 'error');
    };
    candidateImage.src = candidateUrl;
  }

  async function renderCompressor() {
    if (!sourceImage) return;
    const token = ++renderTokens.compress;
    const image = sourceImage;
    const quality = Number(elements.quality.value) / 100;
    const type = getOutputTypeForCompress();
    const dimensions = boundedDimensions(image.naturalWidth, image.naturalHeight);
    elements.qualityValue.textContent = `${Math.round(quality * 100)}%`;
    elements.compressFormat.textContent = `${type === 'image/jpeg' ? 'JPG' : 'WEBP'} OUTPUT`;
    elements.compressResultSize.textContent = 'Preparing…';
    elements.compressSaved.textContent = '—';
    elements.compressResultDimensions.textContent = `${dimensions.width} × ${dimensions.height}`;
    elements.compressLoading.hidden = false;
    elements.compressDownload.disabled = true;
    setStatus(elements.compressStatus, 'Compressing locally…', 'processing');
    try {
      const { canvas, context } = makeCanvas(dimensions.width, dimensions.height, type);
      context.drawImage(image, 0, 0, dimensions.width, dimensions.height);
      const blob = await canvasToBlob(canvas, type, quality);
      if (token !== renderTokens.compress) return;
      replacePreviewUrl('compress', elements.compressResultPreview, blob);
      elements.compressResultSize.textContent = formatBytes(blob.size);
      elements.compressFormat.textContent = `${blob.type === 'image/jpeg' ? 'JPG' : blob.type === 'image/webp' ? 'WEBP' : 'PNG'} OUTPUT`;
      if (sourceFile.size) {
        const difference = sourceFile.size - blob.size;
        elements.compressSaved.textContent = difference >= 0
          ? `${Math.round((difference / sourceFile.size) * 100)}% smaller`
          : `${Math.round((Math.abs(difference) / sourceFile.size) * 100)}% larger`;
      }
      elements.compressDownload.disabled = false;
      setStatus(elements.compressStatus, `Preview ready at ${Math.round(quality * 100)}% quality.`, 'success');
    } catch (error) {
      if (token === renderTokens.compress) setStatus(elements.compressStatus, error.message || 'Could not compress this image.', 'error');
    } finally {
      if (token === renderTokens.compress) elements.compressLoading.hidden = true;
    }
  }

  async function renderConverter() {
    if (!sourceImage) return;
    const token = ++renderTokens.convert;
    const image = sourceImage;
    const type = elements.convertFormat.value;
    const dimensions = boundedDimensions(image.naturalWidth, image.naturalHeight);
    elements.convertPreview.hidden = true;
    elements.convertMeta.textContent = 'Preparing…';
    elements.convertLoading.hidden = false;
    elements.convertDownload.disabled = true;
    setStatus(elements.convertStatus, 'Converting in your browser…', 'processing');
    try {
      const { canvas, context } = makeCanvas(dimensions.width, dimensions.height, type);
      context.drawImage(image, 0, 0, dimensions.width, dimensions.height);
      const blob = await canvasToBlob(canvas, type, 0.92);
      if (token !== renderTokens.convert) return;
      replacePreviewUrl('convert', elements.convertPreview, blob);
      elements.convertMeta.textContent = `${formatBytes(blob.size)} · ${dimensions.width} × ${dimensions.height}`;
      elements.convertNote.textContent = type === 'image/jpeg'
        ? 'JPG does not support transparency, so transparent areas have been filled with solid white.'
        : 'Transparency is preserved in PNG and WebP when present in the original image.';
      elements.convertDownload.disabled = false;
      setStatus(elements.convertStatus, `Ready to download as ${getExtension(blob.type).toUpperCase()}.`, 'success');
    } catch (error) {
      if (token === renderTokens.convert) setStatus(elements.convertStatus, error.message || 'Could not convert this image.', 'error');
    } finally {
      if (token === renderTokens.convert) elements.convertLoading.hidden = true;
    }
  }

  async function renderEditor() {
    if (!sourceImage) return;
    const token = ++renderTokens.edit;
    const image = sourceImage;
    const width = Math.max(1, Math.min(MAX_CANVAS_EDGE, Number(resizeWidth) || 1));
    const height = Math.max(1, Math.min(MAX_CANVAS_EDGE, Number(resizeHeight) || 1));
    const outputWidth = rotation % 180 === 0 ? width : height;
    const outputHeight = rotation % 180 === 0 ? height : width;
    const type = getOutputTypeForEdit();
    elements.editPreview.hidden = true;
    elements.editMeta.textContent = 'Preparing…';
    elements.editLoading.hidden = false;
    elements.editDownload.disabled = true;
    setStatus(elements.editStatus, 'Applying edits in your browser…', 'processing');
    try {
      const { canvas, context } = makeCanvas(outputWidth, outputHeight, type);
      context.translate(outputWidth / 2, outputHeight / 2);
      context.rotate((rotation * Math.PI) / 180);
      context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      context.drawImage(image, -width / 2, -height / 2, width, height);
      const blob = await canvasToBlob(canvas, type, 0.92);
      if (token !== renderTokens.edit) return;
      replacePreviewUrl('edit', elements.editPreview, blob);
      elements.editMeta.textContent = `${formatBytes(blob.size)} · ${outputWidth} × ${outputHeight}`;
      elements.editDownload.disabled = false;
      setStatus(elements.editStatus, 'Preview ready. Your original file is unchanged.', 'success');
    } catch (error) {
      if (token === renderTokens.edit) setStatus(elements.editStatus, error.message || 'Could not apply those edits.', 'error');
    } finally {
      if (token === renderTokens.edit) elements.editLoading.hidden = true;
    }
  }

  function activateTab(tab, focus = false) {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.querySelector(`[data-image-panel="${item.dataset.imageTab}"]`).hidden = !active;
    });
    if (focus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      activateTab(tabs[next], true);
    });
  });

  elements.browse.addEventListener('click', (event) => {
    event.stopPropagation();
    elements.fileInput.click();
  });
  elements.dropZone.addEventListener('click', (event) => {
    if (!event.target.closest('button')) elements.fileInput.click();
  });
  elements.dropZone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      elements.fileInput.click();
    }
  });
  elements.fileInput.addEventListener('change', (event) => {
    loadImageFile(event.target.files[0]);
    event.target.value = '';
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
    loadImageFile(event.dataTransfer.files[0]);
  });
  window.addEventListener('dragover', (event) => event.preventDefault());
  window.addEventListener('drop', (event) => event.preventDefault());

  elements.remove.addEventListener('click', () => {
    loadRequest += 1;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl = null;
    sourceFile = null;
    sourceImage = null;
    sourceType = '';
    sourceWidth = 0;
    sourceHeight = 0;
    elements.fileCard.hidden = true;
    elements.fileInput.value = '';
    elements.convertFormat.disabled = true;
    elements.quality.disabled = true;
    elements.rotateLeft.disabled = true;
    elements.rotateRight.disabled = true;
    elements.flipHorizontal.disabled = true;
    elements.flipVertical.disabled = true;
    elements.resizeWidth.disabled = true;
    elements.resizeHeight.disabled = true;
    elements.lockAspect.disabled = true;
    clearOutputs();
    setUploadStatus('Add an image to unlock the editing tools.');
  });

  elements.quality.addEventListener('input', () => {
    elements.qualityValue.textContent = `${elements.quality.value}%`;
    window.clearTimeout(compressTimer);
    compressTimer = window.setTimeout(renderCompressor, 100);
  });
  elements.convertFormat.addEventListener('change', renderConverter);

  function syncDimensions(changed) {
    const width = Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(Number(elements.resizeWidth.value) || 1)));
    const height = Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(Number(elements.resizeHeight.value) || 1)));
    if (changed === 'width' && elements.lockAspect.checked) {
      resizeWidth = width;
      resizeHeight = Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(width * sourceHeight / sourceWidth)));
      elements.resizeHeight.value = String(resizeHeight);
    } else if (changed === 'height' && elements.lockAspect.checked) {
      resizeHeight = height;
      resizeWidth = Math.max(1, Math.min(MAX_CANVAS_EDGE, Math.round(height * sourceWidth / sourceHeight)));
      elements.resizeWidth.value = String(resizeWidth);
    } else {
      resizeWidth = width;
      resizeHeight = height;
    }
    renderEditor();
  }

  elements.resizeWidth.addEventListener('input', () => syncDimensions('width'));
  elements.resizeHeight.addEventListener('input', () => syncDimensions('height'));
  elements.rotateLeft.addEventListener('click', () => { rotation = (rotation + 270) % 360; renderEditor(); });
  elements.rotateRight.addEventListener('click', () => { rotation = (rotation + 90) % 360; renderEditor(); });
  elements.flipHorizontal.addEventListener('click', () => { flipX = !flipX; renderEditor(); });
  elements.flipVertical.addEventListener('click', () => { flipY = !flipY; renderEditor(); });

  elements.compressDownload.addEventListener('click', () => downloadOutput('compress', 'compressed'));
  elements.convertDownload.addEventListener('click', () => downloadOutput('convert', 'converted'));
  elements.editDownload.addEventListener('click', () => downloadOutput('edit', 'edited'));
})();
