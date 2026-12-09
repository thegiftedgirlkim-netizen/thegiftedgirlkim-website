import { mountShell } from './layout.js';
import { supportEmail } from './support-hub.js';
import site from '../data/site.json';
import termsDoc from '../data/word-search-411-terms.json';
import aiDoc from '../data/word-search-411-ai-disclosure.json';
import licensesDoc from '../data/word-search-411-licenses.json';

const DOCS = {
  terms: termsDoc,
  'ai-disclosure': aiDoc,
  licenses: licensesDoc,
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[char]);
}

function renderBlocks(blocks = []) {
  return blocks.map((block) => {
    if (block.type === 'ul') {
      const items = (block.items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
      return `<ul>${items}</ul>`;
    }
    if (block.type === 'a' && block.href) {
      return `<p><a href="${escapeHtml(block.href)}" rel="noopener noreferrer">${escapeHtml(block.text)}</a></p>`;
    }
    return `<p>${escapeHtml(block.text)}</p>`;
  }).join('\n');
}

function mountWordSearchDoc() {
  const mount = document.querySelector('[data-word-search-doc]');
  const docType = document.body.dataset.docType;
  const doc = DOCS[docType];
  if (!mount || !doc) return;

  const sections = (doc.sections || []).map((section) => `
        <h2>${escapeHtml(section.heading)}</h2>
        ${renderBlocks(section.blocks)}
  `).join('\n');

  mount.innerHTML = `
    <section class="page-hero page-hero--compact">
      <div class="container">
        <p class="eyebrow">${escapeHtml(doc.eyebrow)}</p>
        <h1 class="page-hero__title">${escapeHtml(doc.title)}</h1>
        <p class="page-hero__lead">Effective date: ${escapeHtml(doc.effectiveDate)}</p>
        ${doc.lastUpdated ? `<p class="page-hero__lead">Last updated: ${escapeHtml(doc.lastUpdated)}</p>` : ''}
      </div>
    </section>

    <section class="section" style="padding-top:0;">
      <div class="container prose support-privacy-prose">
        <p>${escapeHtml(doc.intro)}</p>
        ${sections}

        <div class="hero__actions support-privacy-actions">
          <a href="/marketing/word-search-411.html" class="btn btn-primary">Word Search 411 Overview</a>
          <a href="/privacy/word-search-411.html" class="btn btn-secondary">Privacy Policy</a>
          <a href="/word-search-411-terms.html" class="btn btn-secondary">Terms of Use</a>
          <a href="/support/word-search-411.html" class="btn btn-secondary">Support</a>
          <a href="/word-search-411-ai-disclosure.html" class="btn btn-secondary">AI &amp; Content Disclosure</a>
          <a href="/word-search-411-licenses.html" class="btn btn-secondary">Third-Party Licenses</a>
          <a href="mailto:${escapeHtml(supportEmail())}" class="btn btn-secondary">Email ${escapeHtml(site.company)}</a>
        </div>
      </div>
    </section>
  `;
}

mountShell();
mountWordSearchDoc();
