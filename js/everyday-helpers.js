(() => {
  const tabs = [...document.querySelectorAll('[data-helper-tab]')];
  if (!tabs.length) return;

  const elements = {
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
    wordText: document.querySelector('#word-text'),
    wordCount: document.querySelector('#word-count'),
    characterCount: document.querySelector('#character-count'),
    noSpaceCount: document.querySelector('#character-no-spaces'),
    readingTime: document.querySelector('#reading-time'),
    wordStatus: document.querySelector('#word-status'),
    copyLabel: document.querySelector('#copy-button-label'),
  };
  let copyTimer = 0;

  function setStatus(element, message, type = '') {
    element.textContent = message;
    element.className = `helper-status${type ? ` ${type}` : ''}`;
  }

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
