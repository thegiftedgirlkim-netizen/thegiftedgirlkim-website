import site from '../data/site.json';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[char]);
}

export function linkifyEmails(text) {
  return escapeHtml(text).replace(
    /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    '<a href="mailto:$1">$1</a>'
  );
}

export function corporateContactHtml() {
  return `
          <p>Business inquiries: <a href="mailto:${escapeHtml(site.corporateEmail)}">${escapeHtml(site.corporateEmail)}</a></p>
          <p>Customer and app support: <a href="mailto:${escapeHtml(site.supportEmail)}">${escapeHtml(site.supportEmail)}</a></p>
  `;
}
