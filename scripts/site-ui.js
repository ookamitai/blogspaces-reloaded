'use strict';

const themeDetection = `
<meta name="color-scheme" content="light dark">
<script data-site-theme-detection>
  (function () {
    if (window.__siteThemeDetectionInitialized) return;
    window.__siteThemeDetectionInitialized = true;

    var root = document.documentElement;
    var media = window.matchMedia('(prefers-color-scheme: dark)');
    var saved;

    try {
      saved = localStorage.getItem('color-scheme');
    } catch (error) {
      saved = null;
    }

    function applyTheme(prefersDark) {
      var useDark = saved === 'dark' || (saved !== 'light' && prefersDark);
      root.classList.toggle('dark', useDark);
      root.style.colorScheme = useDark ? 'dark' : 'light';
    }

    applyTheme(media.matches);

    function handleChange(event) {
      if (saved !== 'dark' && saved !== 'light') applyTheme(event.matches);
    }

    if (media.addEventListener) media.addEventListener('change', handleChange);
    else if (media.addListener) media.addListener(handleChange);
  })();
</script>`;

const editorialFonts = `
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://fontsapi.zeoseven.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap">
<link rel="stylesheet" href="https://fontsapi.zeoseven.com/2416/main/result.css">
<link rel="stylesheet" href="https://fontsapi.zeoseven.com/2416/semi-bold/result.css">`;

const brandMarkSvg = `
<svg viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="2.25" y="2.25" width="19.5" height="19.5" stroke="currentColor" stroke-width="1.2" class="brand-mark-frame"/>
  <path d="M7.2 16.4L12 6.8L16.8 16.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter"/>
  <circle cx="12" cy="14.3" r="1.45" class="brand-mark-dot"/>
</svg>`.trim();

const footerMarkSvg = `
<svg viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="2.25" y="2.25" width="19.5" height="19.5" stroke="currentColor" stroke-width="1.3" class="brand-mark-frame"/>
  <path d="M7.2 16.4L12 6.8L16.8 16.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/>
  <circle cx="12" cy="14.3" r="1.5" class="brand-mark-dot"/>
</svg>`.trim();

function detectBodyClasses(html, data) {
  const routePath = (data && data.path ? String(data.path) : '').replace(/^\/+/, '');
  const classes = [];

  const isHome =
    routePath === 'index.html' ||
    /^page\/\d+\/index\.html$/.test(routePath);
  const isAbout =
    /^about\//.test(routePath) ||
    html.includes('id="about-inner"');
  const isArchive =
    /^(archives|tags|categories)\//.test(routePath) ||
    html.includes('class="archives-wrap"');
  const isPost =
    !isHome &&
    !isAbout &&
    !isArchive &&
    (/^\d{4}\//.test(routePath) || html.includes('id="article-nav"'));

  if (isHome) classes.push('page-home');
  else if (isAbout) classes.push('page-about');
  else if (isArchive) classes.push('page-archive');
  else if (isPost) classes.push('page-post');

  if (html.includes('id="article-toc"')) {
    classes.push('has-toc');
  }

  return classes;
}

hexo.extend.filter.register('after_render:html', (html, data) => {
  let result = html;

  if (!result.includes('data-site-theme-detection')) {
    result = result.replace(/<head(.*?)>/i, `<head$1>${themeDetection}`);
  }

  if (!result.includes('fonts.googleapis.com/css2?family=Inter')) {
    result = result.replace('</head>', `${editorialFonts}\n</head>`);
  }

  if (!result.includes('href="/css/custom.css"')) {
    result = result.replace('</head>', '  <link rel="stylesheet" href="/css/custom.css">\n</head>');
  }

  const bodyClasses = detectBodyClasses(result, data);
  if (bodyClasses.length > 0) {
    result = result.replace(/<body([^>]*)>/i, (match, attrs) => {
      const classMatch = attrs.match(/\bclass=["']([^"']*)["']/i);
      if (classMatch) {
        const existing = classMatch[1].split(/\s+/).filter(Boolean);
        const merged = Array.from(new Set(existing.concat(bodyClasses))).join(' ');
        return `<body${attrs.replace(classMatch[0], `class="${merged}"`)}>`;
      }
      return `<body${attrs} class="${bodyClasses.join(' ')}">`;
    });
  }

  if (!result.includes('class="site-brand"')) {
    result = result.replace(
      /(<a\s+id="main-nav-toggle"[^>]*><\/a>)/i,
      `$1
    <a class="site-brand" href="/" aria-label="ookamitai::blogspaces">
      <span class="brand-mark" aria-hidden="true">${brandMarkSvg}</span>
      <span class="brand-wordmark">
        <span class="brand-ns">ookamitai</span><span class="brand-op" aria-hidden="true">::</span><span class="brand-name">blogspaces</span>
      </span>
    </a>
    <div class="nav-spacer"></div>`
    );
  }

  if (!result.includes('class="masthead-meta"')) {
    result = result.replace(
      /(<div\s+id="header-title">)/i,
      `$1\n  <div class="masthead-meta"><span>FIELD NOTES &amp; ESSAYS</span><span>EST. 2025 &middot; ARS GRATIA ARTIS</span></div>`
    );
  }

  if (!result.includes('class="hero-ns"')) {
    result = result.replace(
      /(<a\b[^>]*id="logo"[^>]*>)([\s\S]*?)(<\/a>)/i,
      '$1<span class="hero-ns">ookamitai</span><span class="hero-op" aria-hidden="true">::</span><span class="hero-name">blogspaces</span>$3'
    );
  }

  if (!result.includes('id="theme-toggle"')) {
    result = result.replace(
      /(<nav\s+id="main-nav"[\s\S]*?)(<\/nav>)/i,
      '$1    <button id="theme-toggle" type="button" aria-label="Toggle dark mode" title="Toggle theme"></button>\n  $2'
    );
  }

  if (!result.includes('id="back-to-top"')) {
    result = result.replace(
      /<div\s+id="footer-info"\s+class="inner">([\s\S]*?)<\/div>/i,
      (_, innerHtml) => {
        const cleaned = innerHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const motto = cleaned ? cleaned.replace(/^-\s*|\s*-$/g, '').trim() : 'Ars gratia artis.';
        return `<div id="footer-info" class="inner">
      <div class="footer-left">
        <span class="footer-mark" aria-hidden="true">${footerMarkSvg}</span>
        <span class="footer-brand"><span class="brand-ns">ookamitai</span><span class="brand-op" aria-hidden="true">::</span><span class="brand-name">blogspaces</span></span>
        <span class="footer-sep">&middot;</span>
        <span class="footer-motto">${motto}</span>
      </div>
      <button id="back-to-top" type="button" aria-label="Back to top">Back to top &uarr;</button>
    </div>`;
      }
    );
  }

  if (!result.includes('/js/editorial.js')) {
    result = result.replace('</body>', '  <script defer src="/js/editorial.js"></script>\n</body>');
  }

  return result;
});
