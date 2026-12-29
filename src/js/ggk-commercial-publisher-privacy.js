import { mountShell } from './layout.js';
import { supportEmail } from './support-hub.js';
import site from '../data/site.json';
import doc from '../data/ggk-commercial-publisher-privacy.json';
import { corporateContactHtml, escapeHtml, linkifyEmails } from './contact-links.js';

function renderBlocks(blocks = []) {
  return blocks.map((block) => {
    if (block.type === 'h3') {
      return `<h3>${escapeHtml(block.text)}</h3>`;
    }
    if (block.type === 'ul') {
      const items = (block.items || []).map((item) => `<li>${linkifyEmails(item)}</li>`).join('');
      return `<ul>${items}</ul>`;
    }
    if (block.type === 'a' && block.href) {
      return `<p><a href="${escapeHtml(block.href)}" rel="noopener noreferrer">${escapeHtml(block.text)}</a></p>`;
    }
    return `<p>${linkifyEmails(block.text)}</p>`;
  }).join('\n');
}

function mountPolicy() {
  const mount = document.querySelector('[data-ggk-publisher-privacy]');
  if (!mount) return;

  const sections = (doc.sections || []).map((section) => `
        <h2>${escapeHtml(section.heading)}</h2>
        ${renderBlocks(section.blocks)}
  `).join('\n');

  mount.innerHTML = `
    <section class="page-hero page-hero--compact">
      <div class="container">
        <p class="eyebrow">Privacy Policy</p>
        <h1 class="page-hero__title">GGK Commercial Publisher</h1>
        <p class="page-hero__lead">Effective date: ${escapeHtml(doc.effectiveDate)}</p>
        ${doc.lastUpdated ? `<p class="page-hero__lead">Last updated: ${escapeHtml(doc.lastUpdated)}</p>` : ''}
      </div>
    </section>

    <section class="section" style="padding-top:0;">
      <div class="container prose support-privacy-prose">
        <p>${escapeHtml(doc.intro)}</p>
        ${sections}
        ${corporateContactHtml()}

        <div class="hero__actions support-privacy-actions">
          <a href="/ggk-commercial-publisher.html" class="btn btn-primary">GGK Commercial Publisher</a>
          <a href="/ggk-commercial-publisher-terms.html" class="btn btn-secondary">Terms of Service</a>
          <a href="mailto:${escapeHtml(supportEmail())}" class="btn btn-secondary">Email ${escapeHtml(site.company)}</a>
        </div>
      </div>
    </section>
  `;
}

mountShell();
mountPolicy();
