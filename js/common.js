(() => {
  const path = window.location.pathname;
  const isNestedPage = /\/(tools|pages)\//.test(path);
  const base = isNestedPage ? '../' : './';
  const homeUrl = `${base}index.html`;
  const normalizedPath = (decodeURI(path).replace(/\/+$/, '') || '/').toLowerCase();
  const tools = [
    { label: 'Photo Resizer', href: 'tools/photo-resizer.html' },
    { label: 'PDF Toolkit', href: 'tools/pdf-toolkit.html' },
    { label: 'Image Tools', href: 'tools/image-tools.html' },
    { label: 'Age Calculator', href: 'tools/age-calculator.html' },
    { label: 'QR Code Generator', href: 'tools/qr-code-generator.html' },
    { label: 'Percentage & Word Tools', href: 'tools/everyday-helpers.html' },
    { label: 'Invoice Generator', href: 'tools/invoice-generator.html' },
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
  const helperItems = tools.filter((item) => [
    'tools/age-calculator.html',
    'tools/qr-code-generator.html',
    'tools/everyday-helpers.html',
  ].includes(item.href));
  const navigationItems = [
    { label: 'Home', href: 'index.html', key: 'home' },
    ...tools.filter((item) => ['tools/photo-resizer.html', 'tools/pdf-toolkit.html', 'tools/image-tools.html'].includes(item.href)),
    { label: 'Everyday Helpers', key: 'everyday-helpers', children: helperItems },
    ...tools.filter((item) => item.href === 'tools/invoice-generator.html'),
  ];
  const helperPageIsActive = helperItems.some((item) => normalizedPath.endsWith(`/${item.href}`));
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
              if (item.children) {
                const active = helperPageIsActive;
                return `<div class="nav-dropdown${active ? ' is-active' : ''}" data-nav-dropdown>
                  <button class="header-tool-link nav-dropdown-toggle${active ? ' is-active' : ''}" type="button" aria-expanded="false" aria-controls="everyday-helper-submenu" data-nav-dropdown-toggle>${item.label}<span class="nav-chevron" aria-hidden="true">▾</span></button>
                  <div class="nav-submenu" id="everyday-helper-submenu" data-nav-submenu>
                    ${item.children.map((child) => {
                      const childActive = child.href === currentPage;
                      return `<a class="nav-submenu-link${childActive ? ' is-active' : ''}" href="${base}${child.href}"${childActive ? ' aria-current="page"' : ''}>${child.label}</a>`;
                    }).join('')}
                  </div>
                </div>`;
              }
              const active = item.key ? item.key === currentPage : item.href === currentPage;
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
    const dropdown = header.querySelector('[data-nav-dropdown]');
    const dropdownButton = header.querySelector('[data-nav-dropdown-toggle]');
    const setDropdownOpen = (open) => {
      if (!dropdown || !dropdownButton) return;
      dropdown.classList.toggle('is-open', open);
      dropdownButton.setAttribute('aria-expanded', String(open));
      const submenu = dropdown.querySelector('[data-nav-submenu]');
      if (window.matchMedia('(max-width: 700px)').matches) {
        submenu.style.maxHeight = open ? `${submenu.scrollHeight}px` : '0px';
        submenu.style.visibility = open ? 'visible' : 'hidden';
      } else {
        submenu.style.removeProperty('max-height');
        submenu.style.removeProperty('visibility');
      }
    };
    const closeMenu = () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation menu');
      navigation.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      setDropdownOpen(false);
    };
    dropdownButton?.addEventListener('click', () => {
      setDropdownOpen(dropdownButton.getAttribute('aria-expanded') !== 'true');
    });
    window.addEventListener('resize', () => {
      if (dropdownButton) setDropdownOpen(dropdownButton.getAttribute('aria-expanded') === 'true');
    });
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
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        closeMenu();
      }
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
          <div class="footer-column"><h2>Our tools</h2>${linkList(tools.map((item) => item.href === 'tools/everyday-helpers.html' ? { ...item, label: 'Everyday Helpers' } : item), 'footer-link')}</div>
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
