/**
 * ZIGVIN Corporate & Support Hub (info.js)
 * Clean, human-written information pages matching the ZIGVIN support layout.
 */

const SECTIONS = {
  about: {
    title: 'About ZIGVIN',
    eyebrow: 'OUR STORY & STORE',
    subtitle: 'ZIGVIN is an electronics store based in Accra, Ghana. We supply genuine smartphones, computers, audio equipment, smartwatches, and accessories with verified manufacturer warranties and direct customer support.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">OUR PROMISE</p>
        <h2 class="support-section-title">How we source and sell</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Genuine products only</h2>
            <ul class="check-list">
              <li>Sourced directly through authorized brand channels</li>
              <li>Factory-sealed boxes with original manufacturer serial numbers</li>
              <li>Proper regional voltage and power plug standards</li>
              <li>Manufacturer warranty documentation with every purchase</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Physical store & support</h2>
            <ul class="check-list">
              <li>Physical presence at Accra Mall, Spintex Road, Accra</li>
              <li>In-person customer assistance and technical collections</li>
              <li>Dedicated local dispatch team for Greater Accra and regional deliveries</li>
              <li>Fully registered business under the laws of Ghana</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">ORDERING & DELIVERY</p>
        <h2 class="support-section-title">How your order gets to you</h2>
        <div class="process-grid">
          <article class="process-step">
            <span class="step-number">1</span>
            <h3>Place your order</h3>
            <p>Select your item with clear prices in Ghanaian Cedis. Pay securely with Mobile Money, debit card, or cash on delivery in Accra.</p>
          </article>
          <article class="process-step">
            <span class="step-number">2</span>
            <h3>Fast dispatch</h3>
            <p>Orders in Greater Accra are delivered within 1 to 2 business days. Deliveries to Kumasi and other regions take 2 to 4 days.</p>
          </article>
          <article class="process-step">
            <span class="step-number">3</span>
            <h3>Warranty support</h3>
            <p>Every product is backed by warranty. If you experience any technical fault, our Accra support team helps you get it serviced.</p>
          </article>
        </div>
      </section>

      <section class="support-cta container">
        <div>
          <h2>Have questions about a product?</h2>
          <p>Our team is available Monday to Saturday to help you find the right device.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="contact.html">Contact Us</a>
      </section>
    `
  },

  careers: {
    title: 'Careers at ZIGVIN',
    eyebrow: 'WORK WITH US',
    subtitle: 'We are growing our retail, logistics, and customer care operations in Accra. If you are dependable, detail-oriented, and enjoy working with technology, consider joining our team.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">WHAT WE VALUE</p>
        <h2 class="support-section-title">Working at ZIGVIN</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Our workplace standards</h2>
            <ul class="check-list">
              <li>Fair, competitive monthly compensation paid on time</li>
              <li>Practical training on electronics hardware and logistics operations</li>
              <li>Safe, organized working environment at our store and dispatch hub</li>
              <li>Open, direct communication between team members and management</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>What we look for</h2>
            <ul class="check-list">
              <li>Punctuality, reliability, and respect for customers</li>
              <li>Clear spoken and written English</li>
              <li>Basic familiarity with smartphones, computers, and consumer electronics</li>
              <li>Willingness to learn inventory and order processing systems</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">CURRENT VACANCIES</p>
        <h2 class="support-section-title">Open positions in Accra</h2>

        <div class="job-listing">
          <div class="job-listing-header">
            <h3>Retail Sales Associate</h3>
            <span class="job-listing-meta">Accra Mall Store · Full-time</span>
          </div>
          <p>Assist customers with product advice, explain specifications on headphones, laptops, and phones, process in-store sales, and maintain product displays.</p>
          <a class="job-apply-link" href="mailto:careers@zigvin.com?subject=Application%20for%20Retail%20Sales%20Associate">Apply by email: careers@zigvin.com &rarr;</a>
        </div>

        <div class="job-listing">
          <div class="job-listing-header">
            <h3>Logistics & Fulfillment Assistant</h3>
            <span class="job-listing-meta">Spintex Road Hub · Full-time</span>
          </div>
          <p>Inspect incoming stock for intact seals, prepare and securely pack daily courier dispatches, maintain accurate stock records, and assist with inventory counts.</p>
          <a class="job-apply-link" href="mailto:careers@zigvin.com?subject=Application%20for%20Logistics%20Assistant">Apply by email: careers@zigvin.com &rarr;</a>
        </div>

        <div class="job-listing">
          <div class="job-listing-header">
            <h3>Customer Service Representative</h3>
            <span class="job-listing-meta">Accra Office · Full-time</span>
          </div>
          <p>Answer incoming calls and WhatsApp messages, respond to order tracking queries, help customers initiate warranty claims, and resolve delivery questions.</p>
          <a class="job-apply-link" href="mailto:careers@zigvin.com?subject=Application%20for%20Customer%20Service%20Rep">Apply by email: careers@zigvin.com &rarr;</a>
        </div>
      </section>

      <section class="support-cta container">
        <div>
          <h2>Want to send a speculative application?</h2>
          <p>Send your CV and a brief introduction to our hiring team.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="mailto:careers@zigvin.com">Email Your CV</a>
      </section>
    `
  },

  press: {
    title: 'Press & Media',
    eyebrow: 'COMPANY INFORMATION',
    subtitle: 'Official company details, media inquiries, and brand information for journalists, writers, and industry publications.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">OVERVIEW</p>
        <h2 class="support-section-title">About ZIGVIN Electronics Ltd</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Company profile</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 12px;">ZIGVIN is an electronics retailer based in Accra, Ghana. We sell consumer electronics across audio, computers, smartwatches, smartphones, and portable speakers through our online store and retail channels.</p>
            <p style="color: var(--color-text-secondary); line-height: 1.7;"><strong>Official spelling:</strong> ZIGVIN (all capital letters) or Zigvin.<br><strong>Head office:</strong> Accra Mall, Spintex Road, Accra, Ghana.</p>
          </article>
          <article class="policy-card">
            <h2>Media contact</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 12px;">For interview requests, product photography, or corporate statements, contact our communications desk:</p>
            <p style="color: var(--color-text-secondary); line-height: 1.7;">
              <strong>Email:</strong> <a href="mailto:press@zigvin.com" style="color: var(--color-primary);">press@zigvin.com</a><br>
              <strong>Phone:</strong> <a href="tel:+233550000000" style="color: inherit;">+233 55 000 0000</a><br>
              <strong>Hours:</strong> Monday to Friday, 8:30am to 5:00pm GMT
            </p>
          </article>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">RECENT ANNOUNCEMENTS</p>
        <h2 class="support-section-title">Store notices & updates</h2>
        <div class="table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Topic</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>October 2026</strong></td>
                <td>Ashanti & Western Delivery</td>
                <td>Next-day delivery coverage expanded for customers in Kumasi, Takoradi, and surrounding areas.</td>
              </tr>
              <tr>
                <td><strong>August 2026</strong></td>
                <td>Authorized Audio Distribution</td>
                <td>Direct brand supply channels established for genuine JBL, Sony, and Anker speaker products.</td>
              </tr>
              <tr>
                <td><strong>May 2026</strong></td>
                <td>Online Order Tracking</td>
                <td>Live package tracking portal launched allowing customers to verify delivery status with their order number.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    `
  },

  blog: {
    title: 'Tech Advice & Buyer Guides',
    eyebrow: 'HELPFUL INFORMATION',
    subtitle: 'Practical advice and tips from our team to help you select, set up, and look after your electronics.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">GUIDES</p>
        <h2 class="support-section-title">Popular articles</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>In-ear vs. Over-ear headphones</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 14px;">In-ear earphones (like AirPods Pro or Galaxy Buds) are compact and ideal for travel, walking, and gym sessions. Over-ear headphones (like Sony WH-1000XM5) offer thicker ear cushions, longer battery life (often 30+ hours), and more comfortable wear for long workdays at a desk.</p>
            <a class="job-apply-link" href="shop.html?category=headphones">View headphones &rarr;</a>
          </article>

          <article class="policy-card">
            <h2>Understanding water resistance ratings</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 14px;">An IPX4 rating protects against sweat and light rain splashes, which is sufficient for daily gym use. An IP67 rating means the device is fully dust-tight and can survive temporary water immersion up to 1 meter. No consumer rating covers high-velocity jets or sea water.</p>
            <a class="job-apply-link" href="shop.html?category=speakers">View water-resistant speakers &rarr;</a>
          </article>

          <article class="policy-card">
            <h2>How to choose a laptop for office or school</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 14px;">For general office work, browsing, and coursework, 16GB of RAM and a 512GB SSD provide a smooth experience for years. If you do graphic design, video editing, or programming, prioritize a modern multi-core processor (such as Apple M-series or Intel Core Ultra) and high-brightness screen.</p>
            <a class="job-apply-link" href="shop.html?category=laptops">View laptop collection &rarr;</a>
          </article>

          <article class="policy-card">
            <h2>Looking after your device battery in warm weather</h2>
            <p style="color: var(--color-text-secondary); line-height: 1.7; margin-bottom: 14px;">Avoid leaving phones, laptops, or earbuds in direct sunlight or inside parked cars during hot afternoons. Heat degrades lithium-ion cells faster than heavy use. When possible, keep your device between 20% and 80% charge rather than leaving it on charger overnight.</p>
            <a class="job-apply-link" href="shop.html">Browse all devices &rarr;</a>
          </article>
        </div>
      </section>
    `
  },

  partners: {
    title: 'Business & Corporate Sales',
    eyebrow: 'B2B & WHOLESALE',
    subtitle: 'We help companies, startups, and institutions in Ghana equip their teams with laptops, audio equipment, phones, and accessories at volume pricing.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">WHAT WE OFFER</p>
        <h2 class="support-section-title">Services for businesses</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Corporate benefits</h2>
            <ul class="check-list">
              <li>Discounted volume pricing on laptops, headphones, and phones</li>
              <li>Official GRA VAT invoices and commercial receipts</li>
              <li>Full manufacturer warranty documentation for every unit</li>
              <li>Direct delivery to your office premises across Ghana</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Ordering process</h2>
            <ul class="check-list">
              <li>Share your equipment requirements and required quantities</li>
              <li>Receive a formal written proforma invoice within 24 hours</li>
              <li>Payment by bank transfer, corporate cheque, or Mobile Money</li>
              <li>Scheduled delivery with inspection and sign-off</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="support-cta container">
        <div>
          <h2>Need a corporate quote?</h2>
          <p>Contact our business team with your list of required equipment.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="mailto:business@zigvin.com?subject=Corporate%20Procurement%20Inquiry">Request Quote</a>
      </section>
    `
  },

  affiliate: {
    title: 'ZIGVIN Affiliate Program',
    eyebrow: 'PARTNER WITH US',
    subtitle: 'Recommend genuine electronics from ZIGVIN to your followers, audience, or contacts and earn a commission on completed sales.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">HOW IT WORKS</p>
        <h2 class="support-section-title">Three straightforward steps</h2>
        <div class="process-grid">
          <article class="process-step">
            <span class="step-number">1</span>
            <h3>Register</h3>
            <p>Send your name, contact phone number, and channel details (social media, website, or community) to our affiliate desk.</p>
          </article>
          <article class="process-step">
            <span class="step-number">2</span>
            <h3>Share links</h3>
            <p>Receive your custom referral link to any product in our catalogue and share it with your audience.</p>
          </article>
          <article class="process-step">
            <span class="step-number">3</span>
            <h3>Get paid</h3>
            <p>Earn a percentage of each delivered purchase. Commissions are transferred monthly to your Mobile Money account or bank.</p>
          </article>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">COMMISSION RATES</p>
        <h2 class="support-section-title">Standard category percentages</h2>
        <div class="table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Commission Rate</th>
                <th>Payout Terms</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Headphones & Earphones</td>
                <td>5%</td>
                <td>30 days after completed delivery</td>
              </tr>
              <tr>
                <td>Smartwatches & Wearables</td>
                <td>4%</td>
                <td>30 days after completed delivery</td>
              </tr>
              <tr>
                <td>Laptops & Computers</td>
                <td>3%</td>
                <td>30 days after completed delivery</td>
              </tr>
              <tr>
                <td>Smartphones (iPhones)</td>
                <td>2.5%</td>
                <td>30 days after completed delivery</td>
              </tr>
              <tr>
                <td>Accessories & Chargers</td>
                <td>7%</td>
                <td>30 days after completed delivery</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="support-cta container">
        <div>
          <h2>Ready to register as an affiliate?</h2>
          <p>Email your details to our team to get your unique referral link.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="mailto:affiliates@zigvin.com?subject=Affiliate%20Registration">Register Now</a>
      </section>
    `
  },

  sell: {
    title: 'Sell on ZIGVIN',
    eyebrow: 'MERCHANT PARTNERS',
    subtitle: 'Information for licensed electronics distributors and importers interested in supplying products through the ZIGVIN storefront.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">STANDARDS</p>
        <h2 class="support-section-title">Seller criteria</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Merchant requirements</h2>
            <ul class="check-list">
              <li>Registered business entity with the Registrar General's Department</li>
              <li>Verifiable proof of authorized manufacturer supply chain</li>
              <li>Brand-new, factory-sealed goods only (no open-box or refurbished items)</li>
              <li>Minimum 6-month warranty provided for all supplied electronics</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Strict authenticity policy</h2>
            <ul class="cross-list">
              <li>No counterfeit, cloned, or grey-market copy products permitted</li>
              <li>No mismatched or altered serial numbers</li>
              <li>Any supplier found with non-original goods is permanently removed</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="support-cta container">
        <div>
          <h2>Interested in partnering as a supplier?</h2>
          <p>Send your company profile, business registration certificate, and brand catalogue to our team.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="mailto:merchants@zigvin.com?subject=Merchant%20Supplier%20Application">Contact Merchant Desk</a>
      </section>
    `
  },

  'size-guide': {
    title: 'Size & Compatibility Guide',
    eyebrow: 'FIT & MEASUREMENTS',
    subtitle: 'Measurements and sizing details for smartwatch bands, earbud tips, and laptop sleeves to help you pick the right size.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">SMARTWATCHES</p>
        <h2 class="support-section-title">Wrist sizing chart</h2>
        <div class="table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>Case Size</th>
                <th>Wrist Circumference</th>
                <th>Fit Guidance</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>40mm / 41mm / 42mm</strong></td>
                <td>130mm – 180mm (13cm – 18cm)</td>
                <td>Recommended for smaller to medium wrists. Lightweight and low-profile.</td>
              </tr>
              <tr>
                <td><strong>44mm / 45mm / 46mm</strong></td>
                <td>150mm – 200mm (15cm – 20cm)</td>
                <td>Standard fit for most adults. Provides larger screen area for notifications.</td>
              </tr>
              <tr>
                <td><strong>49mm (Ultra)</strong></td>
                <td>165mm – 210mm (16.5cm – 21cm)</td>
                <td>Designed for larger wrists or rugged outdoor and sports use.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">EARPHONES</p>
        <h2 class="support-section-title">Ear tip selection</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Small (S) & Medium (M)</h2>
            <ul class="check-list">
              <li><strong>Small (10mm):</strong> Best if earbuds cause pressure soreness or feel like they are being pushed out.</li>
              <li><strong>Medium (12mm):</strong> The default size pre-installed on most earbuds. Fits the majority of users comfortably.</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Large (L) & Seal check</h2>
            <ul class="check-list">
              <li><strong>Large (14mm):</strong> Recommended if the earbuds feel loose or you notice outside street noise leaking in.</li>
              <li><strong>Acoustic seal:</strong> A proper snug fit is necessary for full bass response and active noise cancellation.</li>
            </ul>
          </article>
        </div>
      </section>

      <section class="container support-section">
        <p class="section-eyebrow">COMPUTERS</p>
        <h2 class="support-section-title">Laptop sleeve sizes</h2>
        <div class="table-wrap">
          <table class="support-table">
            <thead>
              <tr>
                <th>Laptop Category</th>
                <th>Typical Dimensions</th>
                <th>Recommended Sleeve</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>13" to 14" Laptops</strong> (e.g. MacBook Pro 14", ThinkPad X1)</td>
                <td>Up to 32.0cm x 22.5cm x 1.6cm</td>
                <td>Standard 13.3" or 14" slim padded sleeve</td>
              </tr>
              <tr>
                <td><strong>15" to 16" Laptops</strong> (e.g. Dell XPS 15, ASUS ROG 16)</td>
                <td>Up to 36.0cm x 25.0cm x 2.0cm</td>
                <td>Standard 15.6" or 16" protective sleeve or backpack compartment</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    `
  },

  privacy: {
    title: 'Privacy Policy',
    eyebrow: 'DATA & PRIVACY',
    subtitle: 'How ZIGVIN handles and protects customer information in accordance with Ghanaian data protection principles.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">DATA PROTECTION</p>
        <h2 class="support-section-title">How we use your information</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>What we collect</h2>
            <ul class="check-list">
              <li>Contact details (name, delivery address, phone number, email)</li>
              <li>Order history and transaction records</li>
              <li>Delivery location details for dispatch riders</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>How your data is protected</h2>
            <ul class="check-list">
              <li>We never sell or rent customer data to third parties</li>
              <li>Payment details are handled securely by regulated payment partners</li>
              <li>Information is retained only as long as necessary for order fulfilment and warranty records</li>
            </ul>
          </article>
        </div>
      </section>
    `
  },

  terms: {
    title: 'Terms of Service',
    eyebrow: 'TERMS & CONDITIONS',
    subtitle: 'Standard conditions governing purchases, deliveries, and warranties on the ZIGVIN storefront.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">TERMS OVERVIEW</p>
        <h2 class="support-section-title">Purchase conditions</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Orders and pricing</h2>
            <ul class="check-list">
              <li>All product prices are quoted in Ghanaian Cedis (GH₵)</li>
              <li>Orders are confirmed once payment is approved or cash-on-delivery is verified</li>
              <li>We make every effort to maintain accurate inventory levels on the site</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Delivery and inspection</h2>
            <ul class="check-list">
              <li>Customers should inspect the outer package seal upon receiving delivery</li>
              <li>Any visible transit damage should be reported to our team within 24 hours</li>
              <li>Products carry official manufacturer warranty against factory defects</li>
            </ul>
          </article>
        </div>
      </section>
    `
  },

  cookies: {
    title: 'Cookie Policy',
    eyebrow: 'BROWSER STORAGE',
    subtitle: 'Information about how this website uses cookies and browser storage to function properly.',
    render: () => `
      <section class="container support-section">
        <p class="section-eyebrow">COOKIES</p>
        <h2 class="support-section-title">Essential storage</h2>
        <div class="policy-grid">
          <article class="policy-card">
            <h2>Why cookies are used</h2>
            <ul class="check-list">
              <li>To maintain items in your shopping cart between visits</li>
              <li>To remember your wishlist items while you browse</li>
              <li>To keep you signed in to your account</li>
            </ul>
          </article>
          <article class="policy-card">
            <h2>Managing preferences</h2>
            <ul class="check-list">
              <li>You can clear cookies at any time through your browser settings</li>
              <li>Disabling cookies will prevent the shopping cart from retaining your items</li>
            </ul>
          </article>
        </div>
      </section>
    `
  }
};

/**
 * Switch Active Section
 */
function switchSection(sectionKey, pushHistory = true) {
  const targetKey = SECTIONS[sectionKey] ? sectionKey : 'about';
  const data = SECTIONS[targetKey];

  if (pushHistory) {
    const newUrl = targetKey === 'about' ? 'about.html' : `about.html?section=${targetKey}`;
    window.history.pushState({ section: targetKey }, '', newUrl);
  }

  const titleEl = document.querySelector('[data-info-title]');
  const eyebrowEl = document.querySelector('[data-info-eyebrow]');
  const subtitleEl = document.querySelector('[data-info-subtitle]');
  const contentEl = document.querySelector('[data-info-content]');

  if (titleEl) titleEl.textContent = data.title;
  if (eyebrowEl) eyebrowEl.textContent = data.eyebrow;
  if (subtitleEl) subtitleEl.textContent = data.subtitle;
  if (contentEl) contentEl.innerHTML = data.render();

  document.title = `${data.title} | ZIGVIN`;

  document.querySelectorAll('.info-nav-pill').forEach(pill => {
    const pillSection = pill.getAttribute('data-section');
    pill.classList.toggle('active', pillSection === targetKey);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const initialSection = new URLSearchParams(window.location.search).get('section') || 'about';
  switchSection(initialSection, false);

  document.querySelectorAll('[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const sectionKey = link.getAttribute('data-section');
      switchSection(sectionKey);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  window.addEventListener('popstate', (e) => {
    const section = e.state?.section || new URLSearchParams(window.location.search).get('section') || 'about';
    switchSection(section, false);
  });
});
