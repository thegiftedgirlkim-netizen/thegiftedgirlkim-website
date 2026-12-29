import { mountShell } from './layout.js';
import termsDoc from '../data/word-builder-411-terms.json';
import licensesDoc from '../data/word-builder-411-licenses.json';
import { corporateContactHtml, escapeHtml, linkifyEmails } from './contact-links.js';

const DOCS = {
  terms: termsDoc,
  licenses: licensesDoc,
};

function renderBlocks(blocks = []) {
  return blocks.map((block) => {
    if (block.type === 'ul') {
      const items = (block.items || []).map((item) => `<li>${linkifyEmails(item)}</li>`).join('');
      return `<ul>${items}</ul>`;
    }
    return `<p>${linkifyEmails(block.text)}</p>`;
  }).join('\n');
}

function mountDoc() {
  const mount = document.querySelector('[data-word-builder-doc]');
  const doc = DOCS[document.body.dataset.docType];
  if (!mount || !doc) {
    if (mount) mount.innerHTML = '<div class="container"><p>Document not found. <a href="/support.html">Return to Support</a></p></div>';
    return;
  }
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
      </div>
    </section>
    <section class="section" style="padding-top:0;">
      <div class="container prose">
        <p>${escapeHtml(doc.intro)}</p>
        ${sections}
        ${corporateContactHtml()}
        <div class="hero__actions">
          <a href="/privacy/word-builder-411.html" class="btn btn-primary">Privacy Policy</a>
          <a href="/support/word-builder-411.html" class="btn btn-secondary">Support</a>
          <a href="/word-builder-411-delete-account.html" class="btn btn-secondary">Delete Account</a>
        </div>
      </div>
    </section>
  `;
}

mountShell();
mountDoc();
