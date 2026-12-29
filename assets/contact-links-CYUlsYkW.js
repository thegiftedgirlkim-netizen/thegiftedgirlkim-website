import{s as t}from"./layout-nkr_mpDX.js";function a(r){return String(r??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[e])}function p(r){return a(r).replace(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,'<a href="mailto:$1">$1</a>')}function i(){return`
          <p>Business inquiries: <a href="mailto:${a(t.corporateEmail)}">${a(t.corporateEmail)}</a></p>
          <p>Customer and app support: <a href="mailto:${a(t.supportEmail)}">${a(t.supportEmail)}</a></p>
  `}export{i as c,a as e,p as l};
