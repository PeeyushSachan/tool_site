(() => {
  const content = document.querySelector('#qr-content');
  if (!content) return;

  const elements = {
    content,
    count: document.querySelector('#qr-character-count'),
    output: document.querySelector('#qr-code-output'),
    empty: document.querySelector('#qr-empty-state'),
    status: document.querySelector('#qr-status'),
    download: document.querySelector('#qr-download'),
  };
  let timer = 0;
  let generation = 0;

  function setStatus(message, type = '') {
    elements.status.textContent = message;
    elements.status.className = `helper-status${type ? ` ${type}` : ''}`;
  }

  function renderQrCode() {
    const request = ++generation;
    const text = elements.content.value.trim();
    const qrLibrary = window.QRCode;
    elements.count.textContent = `${Array.from(elements.content.value).length.toLocaleString()} / 1,200`;
    elements.output.replaceChildren();
    elements.download.disabled = true;
    elements.empty.hidden = false;

    if (!text) {
      setStatus('Type something to make your QR code.');
      return;
    }
    if (typeof qrLibrary !== 'function') {
      setStatus('QR library did not load. Check your connection and reload this page.', 'error');
      return;
    }

    try {
      elements.empty.hidden = true;
      new qrLibrary(elements.output, {
        text,
        width: 220,
        height: 220,
        colorDark: '#1e2037',
        colorLight: '#ffffff',
        correctLevel: qrLibrary.CorrectLevel.M,
      });
      const canvas = elements.output.querySelector('canvas');
      if (canvas && request === generation) {
        elements.download.disabled = false;
        setStatus('QR code ready. Try scanning the preview before downloading.', 'success');
        return;
      }
      const image = elements.output.querySelector('img');
      if (!image) {
        elements.empty.hidden = false;
        setStatus('Could not render this QR code. Try shorter text.', 'error');
        return;
      }
      image.addEventListener('load', () => {
        if (request !== generation) return;
        elements.download.disabled = false;
        setStatus('QR code ready. Try scanning the preview before downloading.', 'success');
      }, { once: true });
      image.addEventListener('error', () => {
        if (request === generation) setStatus('Could not render this QR code. Try shorter text.', 'error');
      }, { once: true });
    } catch (error) {
      elements.empty.hidden = false;
      elements.output.replaceChildren();
      setStatus(error.message || 'Could not create that QR code. Try shorter text.', 'error');
    }
  }

  elements.content.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(renderQrCode, 120);
  });
  elements.download.addEventListener('click', () => {
    const canvas = elements.output.querySelector('canvas');
    const image = elements.output.querySelector('img');
    let dataUrl = '';
    if (canvas) dataUrl = canvas.toDataURL('image/png');
    else if (image?.src.startsWith('data:image/')) dataUrl = image.src;
    if (!dataUrl) {
      setStatus('The QR preview is not ready yet.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'qr-code.png';
    document.body.append(link);
    link.click();
    link.remove();
    setStatus('PNG downloaded. Scan it once before sharing.', 'success');
  });
})();
