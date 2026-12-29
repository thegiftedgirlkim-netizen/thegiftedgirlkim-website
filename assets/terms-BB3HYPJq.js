import{m as a}from"./layout-nkr_mpDX.js";import{b as r}from"./support-hub-CBW001z8.js";import{l as s,c as i}from"./contact-links-CYUlsYkW.js";function n(){const{terms:t}=r(),e=document.querySelector("[data-terms-content]");e&&(e.innerHTML=`
    <section class="page-hero page-hero--compact">
      <div class="container">
        <p class="eyebrow">Legal</p>
        <h1 class="page-hero__title">Terms &amp; Conditions</h1>
        <p class="page-hero__lead">Effective date: ${t.effectiveDate}</p>
      </div>
    </section>

    <section class="section" style="padding-top:0;">
      <div class="container prose">
        <p>${s(t.intro)}</p>
        ${t.sections.map(o=>`
          <h2>${o.title}</h2>
          <p>${s(o.body)}</p>
        `).join("")}
        ${i()}
        <div class="hero__actions" style="margin-top:1.5rem;">
          <a href="/support.html" class="btn btn-primary">Support Home →</a>
          <a href="/privacy.html" class="btn btn-secondary">Privacy Policies</a>
        </div>
      </div>
    </section>
  `)}a();n();
