/* Explicit, tab-local launch context for shared Career Tree activities.
 * No arbitrary return URLs, storage, authentication or progress changes. */
(() => {
  'use strict';
  const source = document.currentScript?.src;
  if (!source) return;
  const root = new URL('./', source);
  const raw = new URLSearchParams(window.location.search).get('careerFrom');
  const context = raw === 'plaza' || raw === 'city' ? raw : null;
  const returnUrl = context ? new URL(root.href) : null;
  if (returnUrl) {
    returnUrl.searchParams.set('view', 'city');
    if (context === 'plaza') returnUrl.searchParams.set('plaza', 'career-exploration');
  }
  const label = context === 'plaza' ? 'Career Exploration' : 'Opportunity City';
  const allowed = new Set(['discover-me', 'explore-careers', 'work-life-plan', 'my-path-forward']
    .map(name => new URL('career-tree-next/' + name + '/', root).pathname));
  window.LevelUpCareerEntry = Object.freeze({ context, returnUrl: returnUrl?.href || null });
  if (!context || !returnUrl) return;

  function patchReturn(link, inFrame = false) {
    link.href = returnUrl.href;
    link.textContent = link.textContent.replace(/Career Tree(?: Map)?/i, label);
    if (inFrame) link.target = '_top';
  }
  document.querySelectorAll('a[data-career-return]').forEach(link => patchReturn(link));
  document.querySelectorAll('a[data-career-next]').forEach(link => {
    const target = new URL(link.getAttribute('href'), document.baseURI);
    if (target.origin !== root.origin || !allowed.has(target.pathname)) return;
    target.searchParams.set('careerFrom', context);
    link.href = target.href;
  });

  // Work + Life Plan is a same-origin iframe. Return links must navigate the
  // top-level portal, not load Opportunity City inside the activity iframe.
  const frame = document.getElementById('experience');
  if (frame instanceof HTMLIFrameElement) {
    const patchFrame = () => {
      try {
        const doc = frame.contentDocument;
        if (!doc || !frame.contentWindow.location.pathname.endsWith('/career-skill-tree/life-plan-completion.html')) return;
        doc.querySelectorAll('a.career-tree-return, .topline-tools a[href="index.html#tree"]').forEach(link => patchReturn(link, true));
      } catch { /* Leave existing navigation intact if the frame is inaccessible. */ }
    };
    frame.addEventListener('load', patchFrame);
    patchFrame();
  }
})();
