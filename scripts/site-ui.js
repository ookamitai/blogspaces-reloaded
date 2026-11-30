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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,500;0,8..60,600;1,8..60,500&display=swap">
<link rel="stylesheet" href="https://fontsapi.zeoseven.com/2416/medium/result.css">
<link rel="stylesheet" href="https://fontsapi.zeoseven.com/2416/semi-bold/result.css">`;

const brandSlashSvg =
  '<svg class="brand-slash" viewBox="0 0 11 14" aria-hidden="true"><polygon points="0.6,0 3.4,0 10.4,14 7.6,14" fill="currentColor"/></svg>';

const brandWordmarkHtml = `<span class="brand-main">OOKAMITA${brandSlashSvg}</span><span class="brand-sep" aria-hidden="true">::</span><span class="brand-sub">BLOGSPACES</span>`;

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

  if (isPost && html.includes('article-with-titlenum')) {
    classes.push('has-titlenum');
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
      `$1\n    <a class="site-brand" href="/" aria-label="ookamitai::blogspaces">${brandWordmarkHtml}</a>\n    <div class="nav-spacer"></div>`
    );
  }

  result = result.replace(/\s*<nav\s+id="article-nav"[\s\S]*?<\/nav>/i, '');

  if (bodyClasses.includes('page-post') && !result.includes('class="post-back-wrap"')) {
    result = result.replace(
      /(<header\s+class="article-header">)/i,
      '<div class="post-back-wrap"><a class="post-back-link" href="/"><span class="post-back-arrow" aria-hidden="true">&larr;</span><span>Back</span></a></div>\n    $1'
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
        <span class="footer-brand">${brandWordmarkHtml}</span>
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
