(() => {
  const MAX_PDF_BYTES = 100 * 1024 * 1024;
  const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
  const tabs = [...document.querySelectorAll('[data-pdf-tab]')];
  if (!tabs.length) return;

  const imageInput = document.querySelector('#pdf-image-files');
  const imageDrop = document.querySelector('#pdf-image-drop');
  const imageList = document.querySelector('#pdf-image-list');
  const imageAction = document.querySelector('#pdf-image-action');
  const imageStatus = document.querySelector('#pdf-image-status');
  const imageClear = document.querySelector('#pdf-image-clear');
  const mergeInput = document.querySelector('#pdf-merge-files');
  const mergeDrop = document.querySelector('#pdf-merge-drop');
  const mergeList = document.querySelector('#pdf-merge-list');
  const mergeAction = document.querySelector('#pdf-merge-action');
  const mergeStatus = document.querySelector('#pdf-merge-status');
  const mergeClear = document.querySelector('#pdf-merge-clear');
  const splitInput = document.querySelector('#pdf-split-file');
  const splitDrop = document.querySelector('#pdf-split-drop');
  const splitDocument = document.querySelector('#pdf-split-document');
  const splitName = document.querySelector('#pdf-split-name');
  const splitCount = document.querySelector('#pdf-split-page-count');
  const splitRange = document.querySelector('#pdf-split-range');
  const splitAction = document.querySelector('#pdf-split-action');
  const splitStatus = document.querySelector('#pdf-split-status');
  const splitRemove = document.querySelector('#pdf-split-remove');

  let images = [];
  let mergeFiles = [];
  let splitFile = null;
  let splitPageCount = 0;
  let splitRequest = 0;

  const pdfLibrary = () => {
    if (!window.PDFLib?.PDFDocument) throw new Error('The PDF library could not be loaded. Check your internet connection and reload the page.');
    return window.PDFLib.PDFDocument;
  };

  function setPdfStatus(element, message, type = '') {
    element.textContent = message;
    element.className = `pdf-status${type ? ` ${type}` : ''}`;
  }

  function readableSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }

  function validatePdfFile(file) {
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) return 'Please choose a PDF file.';
    if (!file.size) return 'That file is empty. Choose another PDF.';
    if (file.size > MAX_PDF_BYTES) return 'PDF files must be 100 MB or smaller.';
    return '';
  }

  function validateImageFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const validExt = ['jpg', 'jpeg', 'png'].includes(ext);
    const validType = ['image/jpeg', 'image/png'].includes(file.type);
    if (!validExt && !validType) return 'Only JPG and PNG images are supported.';
    if (!file.size) return 'One of those images is empty.';
    if (file.size > MAX_IMAGE_BYTES) return 'Images must be 20 MB or smaller each.';
    return '';
  }

  function setBusy(button, busy, label, idleDisabled = false) {
    if (busy) {
      button.dataset.idleLabel = button.querySelector('span').textContent;
      button.querySelector('span').textContent = label;
      button.disabled = true;
      button.classList.add('is-processing');
      button.closest('[data-pdf-panel]')?.classList.add('is-processing');
    } else {
      button.querySelector('span').textContent = button.dataset.idleLabel || label;
      button.disabled = idleDisabled;
      button.classList.remove('is-processing');
      button.closest('[data-pdf-panel]')?.classList.remove('is-processing');
    }
  }

  function downloadPdf(bytes, filename) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function activateTab(tab, focus = false) {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.querySelector(`[data-pdf-panel="${item.dataset.pdfTab}"]`).hidden = !active;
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

  function configureDropZone(zone, input, onFiles, multiple = true) {
    zone.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      input.click();
    });
    zone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        input.click();
      }
    });
    zone.addEventListener('dragover', (event) => {
      event.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', (event) => {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove('drag-over');
    });
    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      zone.classList.remove('drag-over');
      const files = [...event.dataTransfer.files];
      onFiles(multiple ? files : files.slice(0, 1));
    });
    input.addEventListener('change', (event) => {
      const files = [...event.target.files];
      onFiles(multiple ? files : files.slice(0, 1));
      input.value = '';
    });
  }

  document.querySelector('#pdf-image-browse').addEventListener('click', (event) => {
    event.stopPropagation();
    imageInput.click();
  });
  document.querySelector('#pdf-merge-browse').addEventListener('click', (event) => {
    event.stopPropagation();
    mergeInput.click();
  });
  document.querySelector('#pdf-split-browse').addEventListener('click', (event) => {
    event.stopPropagation();
    splitInput.click();
  });

  function addImages(files) {
    let rejected = '';
    for (const file of files) {
      const issue = validateImageFile(file);
      if (issue) {
        rejected = issue;
        continue;
      }
      images.push({ file, url: URL.createObjectURL(file) });
    }
    renderImages();
    if (rejected) setPdfStatus(imageStatus, `${rejected} Supported images were added.`, 'error');
    else if (images.length) setPdfStatus(imageStatus, `${images.length} image${images.length === 1 ? '' : 's'} ready. Drag thumbnails to change their order.`, 'success');
  }

  function moveItem(items, from, to) {
    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
    items.splice(to, 0, items.splice(from, 1)[0]);
  }

  function renderImages() {
    imageList.replaceChildren();
    images.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'pdf-image-card';
      card.draggable = true;
      card.dataset.index = String(index);
      const thumb = document.createElement('div');
      thumb.className = 'pdf-thumb';
      const img = document.createElement('img');
      img.src = item.url;
      img.alt = `Preview of ${item.file.name}`;
      thumb.append(img);
      const name = document.createElement('span');
      name.className = 'pdf-image-name';
      name.textContent = item.file.name;
      name.title = item.file.name;
      const size = document.createElement('span');
      size.className = 'pdf-image-size';
      size.textContent = readableSize(item.file.size);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'pdf-item-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${item.file.name}`);
      remove.addEventListener('click', () => {
        URL.revokeObjectURL(item.url);
        images.splice(index, 1);
        renderImages();
        setPdfStatus(imageStatus, images.length ? `${images.length} image${images.length === 1 ? '' : 's'} ready.` : 'Add one or more images to begin.');
      });
      card.append(thumb, name, size, remove);
      attachSortHandlers(card, images, renderImages);
      imageList.append(card);
    });
    imageClear.hidden = images.length === 0;
    imageAction.disabled = images.length === 0;
  }

  function attachSortHandlers(element, items, render) {
    let startIndex = -1;
    element.addEventListener('dragstart', (event) => {
      startIndex = Number(element.dataset.index);
      element.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(startIndex));
    });
    element.addEventListener('dragend', () => {
      element.classList.remove('dragging');
      document.querySelectorAll('.drag-target').forEach((item) => item.classList.remove('drag-target'));
    });
    element.addEventListener('dragover', (event) => {
      event.preventDefault();
      element.classList.add('drag-target');
    });
    element.addEventListener('dragleave', () => element.classList.remove('drag-target'));
    element.addEventListener('drop', (event) => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData('text/plain'));
      const to = Number(element.dataset.index);
      element.classList.remove('drag-target');
      moveItem(items, from >= 0 ? from : startIndex, to);
      render();
    });
  }

  configureDropZone(imageDrop, imageInput, addImages);

  imageClear.addEventListener('click', () => {
    images.forEach((item) => URL.revokeObjectURL(item.url));
    images = [];
    renderImages();
    setPdfStatus(imageStatus, 'Add one or more images to begin.');
  });

  imageAction.addEventListener('click', async () => {
    if (!images.length) return;
    const selectedImages = [...images];
    try {
      const PDFDocument = pdfLibrary();
      setBusy(imageAction, true, 'Creating PDF…');
      setPdfStatus(imageStatus, 'Building your PDF locally…', 'processing');
      const output = await PDFDocument.create();
      for (const { file } of selectedImages) {
        const bytes = await file.arrayBuffer();
        const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
        const embedded = isPng ? await output.embedPng(bytes) : await output.embedJpg(bytes);
        const scale = Math.min(1, 960 / embedded.width, 1200 / embedded.height);
        const width = embedded.width * scale;
        const height = embedded.height * scale;
        const page = output.addPage([width, height]);
        page.drawImage(embedded, { x: 0, y: 0, width, height });
      }
      downloadPdf(await output.save(), 'images-to-pdf.pdf');
      setPdfStatus(imageStatus, `Done — created a PDF with ${selectedImages.length} page${selectedImages.length === 1 ? '' : 's'}.`, 'success');
    } catch (error) {
      setPdfStatus(imageStatus, error.message || 'Could not create a PDF from those images.', 'error');
    } finally {
      setBusy(imageAction, false, 'Create PDF', images.length === 0);
    }
  });

  function addPdfs(files) {
    let rejected = '';
    for (const file of files) {
      const issue = validatePdfFile(file);
      if (issue) {
        rejected = issue;
        continue;
      }
      mergeFiles.push(file);
    }
    renderMergeFiles();
    if (rejected) setPdfStatus(mergeStatus, `${rejected} Valid PDFs were added.`, 'error');
    else if (mergeFiles.length) setPdfStatus(mergeStatus, `${mergeFiles.length} PDF${mergeFiles.length === 1 ? '' : 's'} added. Arrange the order, then merge.`, 'success');
  }

  function renderMergeFiles() {
    mergeList.replaceChildren();
    mergeFiles.forEach((file, index) => {
      const row = document.createElement('div');
      row.className = 'pdf-file-row';
      row.draggable = true;
      row.dataset.index = String(index);
      const order = document.createElement('span');
      order.className = 'pdf-file-order';
      order.textContent = String(index + 1).padStart(2, '0');
      const icon = document.createElement('span');
      icon.className = 'pdf-file-icon';
      icon.textContent = 'PDF';
      const info = document.createElement('span');
      info.className = 'pdf-file-info';
      const name = document.createElement('strong');
      name.textContent = file.name;
      name.title = file.name;
      const size = document.createElement('small');
      size.textContent = readableSize(file.size);
      info.append(name, size);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-file';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `Remove ${file.name}`);
      remove.addEventListener('click', () => {
        mergeFiles.splice(index, 1);
        renderMergeFiles();
        setPdfStatus(mergeStatus, mergeFiles.length >= 2 ? `${mergeFiles.length} PDFs ready to merge.` : 'Add at least two PDFs to begin.');
      });
      row.append(order, icon, info, remove);
      attachSortHandlers(row, mergeFiles, renderMergeFiles);
      mergeList.append(row);
    });
    mergeClear.hidden = mergeFiles.length === 0;
    mergeAction.disabled = mergeFiles.length < 2;
  }

  configureDropZone(mergeDrop, mergeInput, addPdfs);
  mergeClear.addEventListener('click', () => {
    mergeFiles = [];
    renderMergeFiles();
    setPdfStatus(mergeStatus, 'Add at least two PDFs to begin.');
  });

  mergeAction.addEventListener('click', async () => {
    if (mergeFiles.length < 2) return;
    const selectedPdfs = [...mergeFiles];
    try {
      const PDFDocument = pdfLibrary();
      setBusy(mergeAction, true, 'Merging PDFs…');
      setPdfStatus(mergeStatus, 'Reading and combining your PDFs…', 'processing');
      const output = await PDFDocument.create();
      for (const file of selectedPdfs) {
        const source = await PDFDocument.load(await file.arrayBuffer());
        const pages = await output.copyPages(source, source.getPageIndices());
        pages.forEach((page) => output.addPage(page));
      }
      downloadPdf(await output.save(), 'merged-document.pdf');
      setPdfStatus(mergeStatus, `Done — combined ${selectedPdfs.length} PDFs into one file.`, 'success');
    } catch (error) {
      setPdfStatus(mergeStatus, error.message || 'Could not merge these PDF files. Check that they are valid and unlocked.', 'error');
    } finally {
      setBusy(mergeAction, false, 'Merge PDFs', mergeFiles.length < 2);
    }
  });

  async function loadSplitFile(file) {
    const issue = validatePdfFile(file);
    if (issue) {
      setPdfStatus(splitStatus, issue, 'error');
      return;
    }
    const request = ++splitRequest;
    splitFile = file;
    splitPageCount = 0;
    splitDocument.hidden = false;
    splitName.textContent = file.name;
    splitName.title = file.name;
    splitCount.querySelector('.count-number').textContent = '…';
    splitRange.value = '';
    splitRange.disabled = true;
    splitAction.disabled = true;
    setPdfStatus(splitStatus, 'Reading PDF and counting pages…', 'processing');
    try {
      const PDFDocument = pdfLibrary();
      const parsed = await PDFDocument.load(await file.arrayBuffer());
      if (request !== splitRequest) return;
      splitPageCount = parsed.getPageCount();
      if (!splitPageCount) throw new Error('This PDF does not contain any pages.');
      splitCount.querySelector('.count-number').textContent = String(splitPageCount);
      splitRange.disabled = false;
      splitAction.disabled = false;
      setPdfStatus(splitStatus, `${splitPageCount} pages found. Enter the pages you want to extract.`, 'success');
    } catch (error) {
      if (request !== splitRequest) return;
      splitFile = null;
      splitCount.querySelector('.count-number').textContent = '—';
      setPdfStatus(splitStatus, error.message || 'Could not read this PDF. It may be damaged or password-protected.', 'error');
    }
  }

  configureDropZone(splitDrop, splitInput, (files) => {
    if (files[0]) loadSplitFile(files[0]);
  }, false);

  function clearSplitFile() {
    splitRequest += 1;
    splitFile = null;
    splitPageCount = 0;
    splitInput.value = '';
    splitDocument.hidden = true;
    splitCount.querySelector('.count-number').textContent = '—';
    splitRange.value = '';
    splitRange.disabled = true;
    splitAction.disabled = true;
    setPdfStatus(splitStatus, 'Choose a PDF to see its page count.');
  }

  splitRemove.addEventListener('click', clearSplitFile);
  splitRange.addEventListener('input', () => {
    splitAction.disabled = !splitFile || !splitRange.value.trim();
    if (splitRange.value.trim()) setPdfStatus(splitStatus, 'Page numbers will be checked when you extract.', '');
  });

  function parsePageSelection(value, pageCount) {
    const parts = value.split(',').map((part) => part.trim());
    if (!parts.length || parts.some((part) => !part)) throw new Error('Enter page numbers or ranges, for example 1-2, 4.');
    const pages = [];
    for (const part of parts) {
      const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error(`“${part}” is not a valid page number or range. Try 1-2, 4.`);
      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;
      if (start < 1 || end < 1 || start > pageCount || end > pageCount) throw new Error(`Page numbers must be between 1 and ${pageCount}.`);
      if (end < start) throw new Error(`The range “${part}” goes backwards. Use a start page before the end page.`);
      for (let page = start; page <= end; page += 1) {
        if (pages.includes(page)) throw new Error(`Page ${page} is included more than once.`);
        pages.push(page);
      }
    }
    return pages;
  }

  splitAction.addEventListener('click', async () => {
    if (!splitFile || !splitRange.value.trim()) return;
    let selectedPages;
    try {
      selectedPages = parsePageSelection(splitRange.value, splitPageCount);
    } catch (error) {
      setPdfStatus(splitStatus, error.message, 'error');
      return;
    }
    try {
      const PDFDocument = pdfLibrary();
      setBusy(splitAction, true, 'Extracting pages…');
      setPdfStatus(splitStatus, 'Creating your selected pages…', 'processing');
      const source = await PDFDocument.load(await splitFile.arrayBuffer());
      const output = await PDFDocument.create();
      const copied = await output.copyPages(source, selectedPages.map((page) => page - 1));
      copied.forEach((page) => output.addPage(page));
      downloadPdf(await output.save(), 'extracted-pages.pdf');
      setPdfStatus(splitStatus, `Done — extracted ${selectedPages.length} page${selectedPages.length === 1 ? '' : 's'}.`, 'success');
    } catch (error) {
      setPdfStatus(splitStatus, error.message || 'Could not extract pages from this PDF.', 'error');
    } finally {
      setBusy(splitAction, false, 'Extract pages', !splitFile || !splitRange.value.trim());
    }
  });
})();
