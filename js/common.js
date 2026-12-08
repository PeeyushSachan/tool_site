(() => {
  const onToolPage = window.location.pathname.includes('/tools/');
  const homeUrl = onToolPage ? '../index.html' : './index.html';
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');
  const brandMark = '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/><path d="m5 16 4.5-4 3 2.5 2.5-2 4 3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

  if (header) {
    header.innerHTML = `
      <header class="site-header">
        <div class="shell header-inner">
          <a class="brand" href="${homeUrl}" aria-label="PixelPrep home">
            ${brandMark}<span>pixelprep<span class="brand-period">.</span></span>
          </a>
          <nav class="header-nav" aria-label="Main navigation">
            ${onToolPage
              ? `<a class="back-home-link" href="${homeUrl}">← <span>Back to Home</span></a>`
              : '<a href="#tools">Tools</a>'}
            <span class="privacy-pill"><span class="privacy-dot"></span>Private by design</span>
          </nav>
        </div>
      </header>`;
  }

  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="shell footer-inner">
          <a class="brand footer-brand" href="${homeUrl}" aria-label="PixelPrep home">
            ${brandMark}<span>pixelprep<span class="brand-period">.</span></span>
          </a>
          <span>Little tools for your next big step.</span>
          <span>© ${new Date().getFullYear()} PixelPrep</span>
        </div>
      </footer>`;
  }
})();
