import { mountShell } from './layout.js';
import { supportEmail } from './support-hub.js';
import site from '../data/site.json';
import doc from '../data/terms-of-use.json';
import { corporateContactHtml, escapeHtml, linkifyEmails } from './contact-links.js';

function renderBlocks(blocks = []) {
  return blocks.map((block) => {
    if (block.type === 'ul') {
      const items = (block.items || []).map((item) => `<li>${linkifyEmails(item)}</li>`).join('');
      return `<ul>${items}</ul>`;
    }
    if (block.type === 'a' && block.href) {
      return `<p><a href="${escapeHtml(block.href)}">${escapeHtml(block.text)}</a></p>`;
    }
    return `<p>${linkifyEmails(block.text)}</p>`;
  }).join('\n');
}

function mountTerms() {
  const mount = document.querySelector('[data-terms-of-use]');
  if (!mount) return;

  const sections = (doc.sections || []).map((section) => `
        <h2>${escapeHtml(section.heading)}</h2>
        ${renderBlocks(section.blocks)}
  `).join('\n');

  mount.innerHTML = `
    <section class="page-hero page-hero--compact">
      <div class="container">
        <p class="eyebrow">Terms of Use</p>
        <h1 class="page-hero__title">${escapeHtml(doc.title)}</h1>
        <p class="page-hero__lead">Effective date: ${escapeHtml(doc.effectiveDate)}</p>
      </div>
    </section>

    <section class="section" style="padding-top:0;">
      <div class="container prose support-privacy-prose">
        <p>${escapeHtml(doc.intro)}</p>
        ${sections}
        ${corporateContactHtml()}
        <div class="hero__actions support-privacy-actions">
          <a href="/privacy.html" class="btn btn-primary">Privacy Policies</a>
          <a href="/support.html" class="btn btn-secondary">Support</a>
          <a href="mailto:${escapeHtml(supportEmail())}" class="btn btn-secondary">Email ${escapeHtml(site.company)}</a>
        </div>
      </div>
    </section>
  `;
}

mountShell();
mountTerms();
