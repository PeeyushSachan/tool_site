(() => {
  const path = window.location.pathname;
  const isNestedPage = /\/(tools|pages)\//.test(path);
  const base = isNestedPage ? '../' : './';
  const homeUrl = `${base}index.html`;
  const normalizedPath = decodeURI(path).replace(/\/+$/, '') || '/';
  const tools = [
    { label: 'Photo Resizer', href: 'tools/photo-resizer.html' },
    { label: 'PDF Toolkit', href: 'tools/pdf-toolkit.html' },
    { label: 'Image Tools', href: 'tools/image-tools.html' },
    { label: 'Everyday Helpers', href: 'tools/everyday-helpers.html' },
  ];
  const legalPages = [
    { label: 'About', href: 'pages/about.html' },
    { label: 'Contact', href: 'pages/contact.html' },
    { label: 'Privacy Policy', href: 'pages/privacy-policy.html' },
    { label: 'Terms of Use', href: 'pages/terms.html' },
    { label: 'Disclaimer', href: 'pages/disclaimer.html' },
  ];
  const brandMark = '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/><path d="m5 16 4.5-4 3 2.5 2.5-2 4 3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  const linkList = (items, className = '') => items.map((item) => `<a class="${className}" href="${base}${item.href}">${item.label}</a>`).join('');
  const currentPage = normalizedPath === '/' || normalizedPath.endsWith('/index.html')
    ? 'home'
    : tools.find((item) => normalizedPath.endsWith(`/${item.href}`))?.href;
  const navigationItems = [
    { label: 'Home', href: 'index.html', key: 'home' },
    ...tools.map((item) => ({ ...item, key: item.href })),
  ];
  const header = document.querySelector('[data-site-header]');
  const footer = document.querySelector('[data-site-footer]');

  if (header) {
    header.innerHTML = `
      <header class="site-header">
        <div class="shell header-inner">
          <a class="brand" href="${homeUrl}" aria-label="PixelPrep home">
            ${brandMark}<span>pixelprep<span class="brand-period">.</span></span>
          </a>
          <nav class="header-nav" id="primary-navigation" aria-label="Main navigation">
            ${navigationItems.map((item) => {
              const active = item.key === currentPage;
              const href = item.key === 'home' ? homeUrl : `${base}${item.href}`;
              return `<a class="header-tool-link${active ? ' is-active' : ''}" href="${href}"${active ? ' aria-current="page"' : ''}>${item.label}</a>`;
            }).join('')}
          </nav>
          <button class="menu-toggle" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="primary-navigation">
            <span></span><span></span><span></span>
          </button>
        </div>
      </header>`;

    const menuButton = header.querySelector('.menu-toggle');
    const navigation = header.querySelector('.header-nav');
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation menu');
      navigation.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    };
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      navigation.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
    });
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!header.contains(event.target)) closeMenu();
    });
  }

  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="shell footer-main">
          <div class="footer-about">
            <a class="brand footer-brand" href="${homeUrl}" aria-label="PixelPrep home">
              ${brandMark}<span>pixelprep<span class="brand-period">.</span></span>
            </a>
            <p>Little tools for your next big step. Simple utilities, made with your privacy in mind.</p>
            <span class="footer-privacy"><i></i>100% Browser-Based &amp; Free</span>
          </div>
          <div class="footer-column"><h2>Our tools</h2>${linkList(tools, 'footer-link')}</div>
          <div class="footer-column"><h2>About &amp; policies</h2>${linkList(legalPages, 'footer-link')}</div>
        </div>
        <div class="footer-bottom"><div class="shell footer-bottom-inner"><span>© ${new Date().getFullYear()} PixelPrep. All rights reserved.</span><span>Made for useful little moments.</span></div></div>
      </footer>`;
  }

  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    const status = contactForm.querySelector('[data-form-status]');
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const formData = new FormData(contactForm);
      const subject = encodeURIComponent(`PixelPrep contact: ${formData.get('subject')}`);
      const body = encodeURIComponent(`From: ${formData.get('name')} (${formData.get('email')})\n\n${formData.get('message')}`);
      status.textContent = 'Your email app should open with the message ready to send. This form does not submit data to a server.';
      status.className = 'contact-form-status success';
      window.location.href = `mailto:hello@pixelprep.tech?subject=${subject}&body=${body}`;
    });
  }
})();
