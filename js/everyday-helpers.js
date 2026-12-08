(() => {
  const tabs = [...document.querySelectorAll('[data-helper-tab]')];
  if (!tabs.length) return;

  const elements = {
    birthDate: document.querySelector('#age-birth-date'),
    asOfDate: document.querySelector('#age-as-of-date'),
    ageStatus: document.querySelector('#age-status'),
    ageYears: document.querySelector('#age-years'),
    ageMonths: document.querySelector('#age-months'),
    ageDays: document.querySelector('#age-days'),
    totalDays: document.querySelector('#age-total-days'),
    untilBirthday: document.querySelector('#age-next-birthday-days'),
    nextBirthdayDate: document.querySelector('#age-next-birthday-date'),
    percentModes: [...document.querySelectorAll('[data-percent-mode]')],
    percentPanels: [...document.querySelectorAll('[data-percent-panel]')],
    percentRate: document.querySelector('#percent-of-rate'),
    percentValue: document.querySelector('#percent-of-value'),
    percentResult: document.querySelector('#percent-of-result'),
    percentEquation: document.querySelector('#percent-of-equation'),
    percentStatus: document.querySelector('#percent-of-status'),
    discountPrice: document.querySelector('#discount-original-price'),
    discountRate: document.querySelector('#discount-rate'),
    discountFinal: document.querySelector('#discount-final-price'),
    discountSavings: document.querySelector('#discount-savings'),
    discountSavingsPercent: document.querySelector('#discount-savings-percent'),
    discountStatus: document.querySelector('#discount-status'),
    qrContent: document.querySelector('#qr-content'),
    qrCount: document.querySelector('#qr-character-count'),
    qrOutput: document.querySelector('#qr-code-output'),
    qrEmpty: document.querySelector('#qr-empty-state'),
    qrStatus: document.querySelector('#qr-status'),
    qrDownload: document.querySelector('#qr-download'),
    wordText: document.querySelector('#word-text'),
    wordCount: document.querySelector('#word-count'),
    characterCount: document.querySelector('#character-count'),
    noSpaceCount: document.querySelector('#character-no-spaces'),
    readingTime: document.querySelector('#reading-time'),
    wordStatus: document.querySelector('#word-status'),
    copyLabel: document.querySelector('#copy-button-label'),
  };

  let qrTimer = 0;
  let copyTimer = 0;
  let qrGeneration = 0;

  function todayString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function setStatus(element, message, type = '') {
    element.textContent = message;
    element.className = `helper-status${type ? ` ${type}` : ''}`;
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, month - 1, day);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return { year, month, day };
  }

  function utcDate(year, monthIndex, day) {
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, monthIndex, day);
    return date;
  }

  function dateToDayNumber({ year, month, day }) {
    return utcDate(year, month - 1, day).getTime() / 86_400_000;
  }

  function addCalendarMonths(dateParts, count) {
    const absoluteMonth = dateParts.year * 12 + dateParts.month - 1 + count;
    const year = Math.floor(absoluteMonth / 12);
    const monthIndex = ((absoluteMonth % 12) + 12) % 12;
    const month = monthIndex + 1;
    const day = Math.min(dateParts.day, utcDate(year, month, 0).getUTCDate());
    return { year, month, day };
  }

  function clearAgeResults() {
    elements.ageYears.textContent = '—';
    elements.ageMonths.textContent = '—';
    elements.ageDays.textContent = '—';
    elements.totalDays.textContent = '—';
    elements.untilBirthday.textContent = '—';
    elements.nextBirthdayDate.textContent = 'Add your birth date';
  }

  function calculateAge() {
    const birth = parseDate(elements.birthDate.value);
    const asOf = parseDate(elements.asOfDate.value);
    const today = parseDate(todayString());

    if (!elements.birthDate.value) {
      clearAgeResults();
      setStatus(elements.ageStatus, 'Enter your date of birth to calculate your age.');
      return;
    }
    if (!birth) {
      clearAgeResults();
      setStatus(elements.ageStatus, 'Enter a valid date of birth.', 'error');
      return;
    }
    if (dateToDayNumber(birth) > dateToDayNumber(today)) {
      clearAgeResults();
      setStatus(elements.ageStatus, 'Date of birth cannot be in the future.', 'error');
      return;
    }
    if (!asOf) {
      clearAgeResults();
      setStatus(elements.ageStatus, 'Choose a valid date to calculate age as of.', 'error');
      return;
    }
    if (dateToDayNumber(asOf) < dateToDayNumber(birth)) {
      clearAgeResults();
      setStatus(elements.ageStatus, 'Age as of date must be on or after the date of birth.', 'error');
      return;
    }

    let years = asOf.year - birth.year;
    let anniversary = addCalendarMonths(birth, years * 12);
    if (dateToDayNumber(anniversary) > dateToDayNumber(asOf)) {
      years -= 1;
      anniversary = addCalendarMonths(birth, years * 12);
    }
    let months = (asOf.year - anniversary.year) * 12 + asOf.month - anniversary.month;
    let monthAnchor = addCalendarMonths(anniversary, months);
    if (dateToDayNumber(monthAnchor) > dateToDayNumber(asOf)) {
      months -= 1;
      monthAnchor = addCalendarMonths(anniversary, months);
    }
    const days = dateToDayNumber(asOf) - dateToDayNumber(monthAnchor);

    let nextBirthday = addCalendarMonths(birth, (asOf.year - birth.year) * 12);
    if (dateToDayNumber(nextBirthday) <= dateToDayNumber(asOf)) {
      nextBirthday = addCalendarMonths(birth, (asOf.year - birth.year + 1) * 12);
    }
    const daysUntil = dateToDayNumber(nextBirthday) - dateToDayNumber(asOf);
    const birthdayLabel = utcDate(nextBirthday.year, nextBirthday.month - 1, nextBirthday.day).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
    const totalDays = dateToDayNumber(asOf) - dateToDayNumber(birth);

    elements.ageYears.textContent = String(years);
    elements.ageMonths.textContent = String(months);
    elements.ageDays.textContent = String(days);
    elements.totalDays.textContent = totalDays.toLocaleString();
    elements.untilBirthday.textContent = daysUntil.toLocaleString();
    elements.nextBirthdayDate.textContent = `Next birthday: ${birthdayLabel}`;
    const asOfLabel = utcDate(asOf.year, asOf.month - 1, asOf.day).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
    setStatus(elements.ageStatus, `Calculated for ${asOfLabel}.`, 'success');
  }

  elements.asOfDate.value = todayString();
  elements.birthDate.max = todayString();
  elements.birthDate.addEventListener('input', calculateAge);
  elements.asOfDate.addEventListener('input', calculateAge);

  function formatNumber(value) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }

  function calculatePercentOf() {
    const rawRate = elements.percentRate.value;
    const rawValue = elements.percentValue.value;
    if (!rawRate || !rawValue) {
      elements.percentResult.textContent = '—';
      elements.percentEquation.textContent = 'Enter both numbers to calculate.';
      setStatus(elements.percentStatus, 'Enter a percentage and a number.');
      return;
    }
    const rate = Number(rawRate);
    const value = Number(rawValue);
    if (!Number.isFinite(rate) || !Number.isFinite(value)) {
      elements.percentResult.textContent = '—';
      elements.percentEquation.textContent = 'Use valid numbers to calculate.';
      setStatus(elements.percentStatus, 'Check the values and enter valid numbers.', 'error');
      return;
    }
    const result = rate / 100 * value;
    elements.percentResult.textContent = formatNumber(result);
    elements.percentEquation.textContent = `${formatNumber(rate)}% × ${formatNumber(value)} = ${formatNumber(result)}`;
    setStatus(elements.percentStatus, 'Result updated instantly.', 'success');
  }

  function calculateDiscount() {
    const rawPrice = elements.discountPrice.value;
    const rawRate = elements.discountRate.value;
    if (!rawPrice || !rawRate) {
      elements.discountFinal.textContent = '—';
      elements.discountSavings.textContent = '—';
      elements.discountSavingsPercent.textContent = 'Enter a price and discount.';
      setStatus(elements.discountStatus, 'Enter an original price and discount percentage.');
      return;
    }
    const price = Number(rawPrice);
    const rate = Number(rawRate);
    if (!Number.isFinite(price) || !Number.isFinite(rate) || price < 0 || rate < 0 || rate > 100) {
      elements.discountFinal.textContent = '—';
      elements.discountSavings.textContent = '—';
      elements.discountSavingsPercent.textContent = 'Use a non-negative price and a discount from 0 to 100%.';
      setStatus(elements.discountStatus, 'Discount must be from 0% to 100%, and price cannot be negative.', 'error');
      return;
    }
    const saved = price * rate / 100;
    const finalPrice = price - saved;
    elements.discountFinal.textContent = formatNumber(finalPrice);
    elements.discountSavings.textContent = formatNumber(saved);
    elements.discountSavingsPercent.textContent = `${formatNumber(rate)}% off ${formatNumber(price)}`;
    setStatus(elements.discountStatus, 'Final price and savings updated instantly.', 'success');
  }

  elements.percentRate.addEventListener('input', calculatePercentOf);
  elements.percentValue.addEventListener('input', calculatePercentOf);
  elements.discountPrice.addEventListener('input', calculateDiscount);
  elements.discountRate.addEventListener('input', calculateDiscount);
  elements.percentModes.forEach((button) => {
    button.addEventListener('click', () => {
      const mode = button.dataset.percentMode;
      elements.percentModes.forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      elements.percentPanels.forEach((panel) => { panel.hidden = panel.dataset.percentPanel !== mode; });
    });
  });

  function qrCanvas() {
    return elements.qrOutput.querySelector('canvas');
  }

  function renderQrCode() {
    const request = ++qrGeneration;
    const text = elements.qrContent.value.trim();
    const qrLibrary = window.QRCode;
    elements.qrCount.textContent = `${Array.from(elements.qrContent.value).length.toLocaleString()} / 1,200`;
    elements.qrOutput.replaceChildren();
    elements.qrDownload.disabled = true;
    elements.qrEmpty.hidden = false;

    if (!text) {
      setStatus(elements.qrStatus, 'Type something to make your QR code.');
      return;
    }
    if (typeof qrLibrary !== 'function') {
      setStatus(elements.qrStatus, 'QR library did not load. Check your connection and reload this page.', 'error');
      return;
    }

    try {
      elements.qrEmpty.hidden = true;
      new qrLibrary(elements.qrOutput, {
        text,
        width: 220,
        height: 220,
        colorDark: '#1e2037',
        colorLight: '#ffffff',
        correctLevel: qrLibrary.CorrectLevel.M,
      });
      const canvas = qrCanvas();
      if (canvas && request === qrGeneration) {
        elements.qrDownload.disabled = false;
        setStatus(elements.qrStatus, 'QR code ready. Try scanning the preview before downloading.', 'success');
      } else {
        const image = elements.qrOutput.querySelector('img');
        if (image) {
          image.addEventListener('load', () => {
            if (request !== qrGeneration) return;
            elements.qrDownload.disabled = false;
            setStatus(elements.qrStatus, 'QR code ready. Try scanning the preview before downloading.', 'success');
          }, { once: true });
          image.addEventListener('error', () => {
            if (request === qrGeneration) setStatus(elements.qrStatus, 'Could not render this QR code. Try shorter text.', 'error');
          }, { once: true });
        } else {
          elements.qrEmpty.hidden = false;
          setStatus(elements.qrStatus, 'Could not render this QR code. Try shorter text.', 'error');
        }
      }
    } catch (error) {
      elements.qrEmpty.hidden = false;
      elements.qrOutput.replaceChildren();
      setStatus(elements.qrStatus, error.message || 'Could not create that QR code. Try shorter text.', 'error');
    }
  }

  elements.qrContent.addEventListener('input', () => {
    window.clearTimeout(qrTimer);
    qrTimer = window.setTimeout(renderQrCode, 120);
  });
  elements.qrDownload.addEventListener('click', () => {
    const canvas = qrCanvas();
    const image = elements.qrOutput.querySelector('img');
    let dataUrl = '';
    if (canvas) dataUrl = canvas.toDataURL('image/png');
    else if (image?.src.startsWith('data:image/')) dataUrl = image.src;
    if (!dataUrl) {
      setStatus(elements.qrStatus, 'The QR preview is not ready yet.', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'qr-code.png';
    document.body.append(link);
    link.click();
    link.remove();
    setStatus(elements.qrStatus, 'PNG downloaded. Scan it once before sharing.', 'success');
  });

  function updateWordCounts() {
    const text = elements.wordText.value;
    const characters = Array.from(text).length;
    const words = text.trim() ? (text.trim().match(/\S+/gu) || []).length : 0;
    const noSpaces = Array.from(text.replace(/\s/gu, '')).length;
    const minutes = words === 0 ? 0 : Math.ceil(words / 200);
    elements.wordCount.textContent = words.toLocaleString();
    elements.characterCount.textContent = characters.toLocaleString();
    elements.noSpaceCount.textContent = noSpaces.toLocaleString();
    elements.readingTime.textContent = `${minutes} min`;
    setStatus(elements.wordStatus, words ? `About ${minutes} minute${minutes === 1 ? '' : 's'} to read at 200 words per minute.` : 'Your counts update as you type.');
  }

  elements.wordText.addEventListener('input', updateWordCounts);
  document.querySelector('#text-uppercase').addEventListener('click', () => {
    elements.wordText.value = elements.wordText.value.toLocaleUpperCase();
    updateWordCounts();
  });
  document.querySelector('#text-lowercase').addEventListener('click', () => {
    elements.wordText.value = elements.wordText.value.toLocaleLowerCase();
    updateWordCounts();
  });
  document.querySelector('#text-titlecase').addEventListener('click', () => {
    elements.wordText.value = elements.wordText.value.toLocaleLowerCase().replace(/(^|\s)(\p{L})/gu, (_, separator, letter) => `${separator}${letter.toLocaleUpperCase()}`);
    updateWordCounts();
  });
  document.querySelector('#text-clear').addEventListener('click', () => {
    elements.wordText.value = '';
    updateWordCounts();
    elements.wordText.focus();
  });
  document.querySelector('#text-copy').addEventListener('click', async () => {
    const text = elements.wordText.value;
    if (!text) {
      setStatus(elements.wordStatus, 'Add some text before copying.', 'error');
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        const copied = document.execCommand('copy');
        helper.remove();
        if (!copied) throw new Error('Clipboard access is unavailable in this browser.');
      }
      elements.copyLabel.textContent = 'Copied!';
      setStatus(elements.wordStatus, 'Copied to clipboard.', 'success');
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => { elements.copyLabel.textContent = 'Copy Text'; }, 1600);
    } catch {
      setStatus(elements.wordStatus, 'Could not access the clipboard. Select and copy the text instead.', 'error');
    }
  });

  function activateTab(tab, focus = false) {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.querySelector(`[data-helper-panel="${item.dataset.helperTab}"]`).hidden = !active;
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
})();
