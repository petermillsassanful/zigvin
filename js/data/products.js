// ZIGVIN Product Database | Phase 3
// 43 Products | 7 Categories | Version 1.3

const categoryLabels = {
  headphones: 'Headphones',
  earphones: 'Earphones',
  smartwatches: 'Smartwatches',
  laptops: 'Laptops',
  gaming: 'Gaming',
  speakers: 'Speakers',
  iphones: 'iPhones',
  smartphones: 'Smartphones',
  cameras: 'Cameras',
  tvs: 'TVs & Projectors',
  monitors: 'Monitors',
  tablets: 'Tablets'
};

const jijiPricesGHS = {
  'zgv-001': 3900, 'zgv-002': 3600, 'zgv-003': 1675, 'zgv-004': 5990,
  'zgv-005': 3290, 'zgv-006': 2000, 'zgv-007': 3200, 'zgv-008': 1500,
  'zgv-009': 4500, 'zgv-010': 3800, 'zgv-011': 9000, 'zgv-012': 3000,
  'zgv-013': 17800, 'zgv-014': 12500, 'zgv-015': 20000, 'zgv-016': 17500,
  'zgv-017': 8500, 'zgv-018': 7500, 'zgv-019': 6500, 'zgv-020': 13000,
  'zgv-021': 4900, 'zgv-022': 2300, 'zgv-023': 4500, 'zgv-024': 6500,
  'zgv-025': 8500, 'zgv-026': 9400, 'zgv-029': 5800, 'zgv-030': 4200,
  'zgv-031': 4650, 'zgv-032': 8525, 'zgv-033': 54250, 'zgv-034': 4600,
  'zgv-035': 3700, 'zgv-036': 3450, 'zgv-037': 2500, 'zgv-038': 2300,
  'zgv-058': 8800, 'zgv-059': 6000, 'zgv-060': 5000, 'zgv-061': 8999,
  'zgv-062': 3450, 'zgv-063': 3750, 'zgv-064': 2150, 'zgv-065': 1400,
  'zgv-066': 22500, 'zgv-067': 25200, 'zgv-068': 23000, 'zgv-069': 16200,
  'zgv-070': 6800, 'zgv-071': 5800, 'zgv-072': 4900, 'zgv-073': 1350,
  'zgv-074': 15200, 'zgv-075': 34500, 'zgv-076': 7599, 'zgv-077': 4500,
  'zgv-078': 8200, 'zgv-079': 5400, 'zgv-080': 9500,
  'zgv-081': 32000, 'zgv-082': 2950, 'zgv-083': 2899, 'zgv-084': 6699,
  'zgv-085': 20500, 'zgv-086': 16500, 'zgv-087': 11500, 'zgv-088': 15800,
  'zgv-089': 7800, 'zgv-090': 3600, 'zgv-091': 3400, 'zgv-092': 4800,
  'zgv-093': 17500, 'zgv-094': 12500, 'zgv-095': 12200, 'zgv-096': 6200,
  'zgv-097': 4800, 'zgv-098': 20500, 'zgv-099': 8500, 'zgv-100': 2150,
  'zgv-101': 13400, 'zgv-102': 10500, 'zgv-103': 6599
};

const mappedImages = {
  'zgv-002': ['Amazon_com_ Bose QuietComfort 45 Wireless….jpeg'],
  'zgv-003': ['JBL Tune 770NC _ Wireless Headphone with….jpeg'],
  'zgv-004': ['AirPods Max 2♡.jpeg'],
  'zgv-005': ['Apple Airpods Pro (2nd Generation).jpeg'],
  'zgv-008': ['JBL Vibe Beam 2 Wireless In-the-Ear Earbuds - Black _ Curacao.jpeg'],
  'zgv-009': [
    'Apple Watch Series 10 [GPS 42mm case] Smartwatch with Rose Gold Aluminum Case with Light Blush Sport Band - S_M_ Fitness Tracker, ECG App, Always-On Retina Display, Water Resistant.jpeg',
    'Apple Watch Series 10 [GPS 42mm] with Silver Aluminium Case + Denim Sport Band (M_L).jpeg'
  ],
  'zgv-010': ['Samsung Galaxy Watch 7 44mm Bluetooth AI Smartwatch w_Energy Score, Wellness Tips, Heart Rate Tracking, Sleep Monitor, Fitness Tracker, 2024, Green [US Version, 1Yr Manufacturer Warranty].jpeg'],
  'zgv-011': [
    'Garmin fēnix 8 - 47 mm, AMOLED, Sapphire, Premium Multisport GPS Smartwatch, Long-Lasting Battery Life, Dive-Rated, Built-in LED Flashlight, Carbon Gray DLC Titanium with Pebble Gray Band.jpeg',
    'Garmin fenix 8 47 mm, AMOLED Smart Watch - Sapphire, Carbon Gray DLC Titanium with Black_Pebble Silicone Band, Watches _ 010-02904-20 _ P_C. Richard & Son',
    'Garmin fenix 8 AMOLED GPS Watch Long-term Review.jpeg'
  ],
  'zgv-012': [
    'Fitbit Sense 2.jpeg',
    'Fitbit Sense 2 Advanced Health Smartwatch - Shadow Grey_Graphite.jpeg',
    'Fitbit Sense 2 Health & Fitness Watch.jpeg'
  ],
  'zgv-013': [
    'space black M3 Pro MacBook.jpeg',
    'Apple MacBook Pro 14_ (512GB SSD, M1 Pro, 16GB) Laptop - Space Grey - MKGP3B_A (October, 2021) for sale online _ eBay UK.jpeg'
  ],
  'zgv-014': [
    'Macbook Pro M1.jpeg',
    'Macbook Pro M1 (1).jpeg'
  ],
  'zgv-015': [
    'ASUS ROG Zephyrus G16   U9-386H   32 1 5080   GU606AW-TB009W W11H.jpeg',
    'ASUS ROG Strix G16 (2025) _ Ryzen 9, RTX 5070 Ti Gaming Laptop For Gamers, Designers & Architects.jpeg'
  ],
  'zgv-016': [
    'Lenovo ThinkPad X1 Carbon Gen 12 Laptop (14 Inch) Brand New Sealed.jpeg',
    'Lenovo ThinkPad X1 Carbon Gen 12 Review.jpeg'
  ],
  'zgv-019': ['Beats Solo3 Wireless On-Ear Headphones - Black_Red.jpeg']
};

const discountsFor = (price, discount) => Math.round((price * (1 + discount / 100)) / 5) * 5;

const makeProduct = ({
  id, name, slug, category, brand, price, originalPrice, discount, rating,
  reviewCount, stock, isNew, isFeatured, isBestSeller, description,
  shortDescription, specs, variants, tags, weight, dateAdded,
  images: customImages, thumbnail: customThumbnail, shipping: customShipping, warranty: customWarranty, returnPolicy: customReturnPolicy
}) => {
  const images = customImages ?? mappedImages[id]?.map((filename) => filename.startsWith('assets/') ? filename : `assets/products/${filename}`)
    ?? ['assets/images/product-unavailable.svg'];
  const ghPrice = jijiPricesGHS[id] ?? Number(price);
  const ghOriginalPrice = (originalPrice !== undefined && Number(originalPrice) > 0) ? Number(originalPrice) : (discount > 0 ? discountsFor(ghPrice, discount) : ghPrice);
  return {
    id,
    name,
    slug,
    category,
    categoryLabel: categoryLabels[category],
    brand,
    price: ghPrice,
    originalPrice: ghOriginalPrice,
    discount,
    rating,
    reviewCount,
    stock,
    isNew,
    isFeatured,
    isBestSeller,
    images,
    thumbnail: images[0],
    description,
    shortDescription,
    specs,
    variants,
    tags,
    shipping: customShipping ?? { free: true, estimatedDays: '2-4 business days', weight: weight || '0.2kg' },
    warranty: customWarranty ?? '1 Year Apple Warranty',
    returnPolicy: customReturnPolicy ?? '30-day free returns',
    dateAdded
  };
};

const products = [
  makeProduct({
    id: 'zgv-025',
    name: 'Apple iPhone 16',
    slug: 'apple-iphone-16',
    category: 'iphones',
    brand: 'Apple',
    price: 8500,
    originalPrice: 8500,
    discount: 0,
    rating: 4.8,
    reviewCount: 2841,
    stock: 25,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/iphones/Apple iPhone 16, iPhone 16 Plus, iPhone 16 Pro and iPhone 16 Pro Max launched, Price and Specifications.jpeg',
      'assets/products/iphones/iPhone 16.jpeg'
    ],
    thumbnail: 'assets/products/iphones/Apple iPhone 16, iPhone 16 Plus, iPhone 16 Pro and iPhone 16 Pro Max launched, Price and Specifications.jpeg',
    description: 'The Apple iPhone 16 features the A18 chip engineered for Apple Intelligence, a 6.1-inch Super Retina XDR OLED display, and the versatile 48MP Fusion dual-camera system with 2x optical-quality telephoto. The tactile Camera Control button offers immediate access to photographic tools, while the Action button brings customizable shortcuts. Built with an aerospace-grade aluminum enclosure and durable color-infused back glass.',
    shortDescription: 'A18 chip, 6.1-inch Super Retina XDR, dual 48MP cameras, Camera Control',
    specs: {
      Display: '6.1-inch Super Retina XDR OLED (2556 x 1179 at 460 ppi), Dynamic Island, 2000 nits peak',
      Chip: 'Apple A18 chip - 6-core CPU, 5-core GPU, 16-core Neural Engine',
      'Storage Options': '128GB, 256GB, 512GB',
      'Main Camera': '48MP Fusion (26 mm, f/1.6, sensor-shift OIS)',
      'Ultra Wide': '12MP (13 mm, f/2.2, 120° FOV, Macro support)',
      Telephoto: '2x optical-quality via 48MP quad-pixel sensor',
      'Front Camera': '12MP TrueDepth (f/1.9)',
      'Camera Control': 'Tactile switch with high-precision force sensor and capacitive sensor',
      'Action Button': 'Customizable shortcut button',
      Battery: 'Up to 22 hours video playback',
      Connectivity: '5G, Wi-Fi 7, Bluetooth 5.3, USB-C',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68 (6m up to 30 minutes)',
      'Operating System': 'iOS 18, upgradeable to iOS 27',
      Build: 'Aerospace-grade aluminum frame, latest-gen Ceramic Shield, color-infused glass back'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 },
      { id: 'pink', label: 'Pink', type: 'color', available: true, priceModifier: 0 },
      { id: 'teal', label: 'Teal', type: 'color', available: true, priceModifier: 0 },
      { id: 'ultramarine', label: 'Ultramarine', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 600 },
      { id: '512gb', label: '512GB', type: 'storage', available: true, priceModifier: 1200 }
    ],
    tags: ['iphone', 'apple', '5g', 'new', 'camera-control', 'a18'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.170kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-11-01'
  }),
  makeProduct({
    id: 'zgv-002', name: 'Bose QuietComfort 45', slug: 'bose-quietcomfort-45', category: 'headphones', brand: 'Bose',
    price: 279.99, originalPrice: 3600, discount: 0, rating: 4.7, reviewCount: 2187, stock: 31,
    isNew: false, isFeatured: true, isBestSeller: true,
    description: 'Comfortable over-ear headphones with quiet and aware listening modes, balanced sound and a lightweight fit. Enjoy up to 24 hours of listening and simple Bluetooth pairing for work or travel.',
    shortDescription: 'All-day comfort with quiet and aware modes',
    specs: { 'Driver Size': '40mm', 'Frequency Response': '20Hz - 20,000Hz', 'Battery Life': '24 hours', 'Charging Time': '2.5 hours', Weight: '238g', Connectivity: 'Bluetooth 5.1, 3.5mm', 'Noise Cancellation': 'Active noise cancellation', Microphone: 'Built-in voice pickup system' },
    variants: [
      { id: 'triple-black', label: 'Triple Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'white-smoke', label: 'White Smoke', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['wireless', 'noise-canceling', 'comfortable', 'premium'], weight: '0.24kg', dateAdded: '2024-08-20'
  }),
  makeProduct({
    id: 'zgv-003', name: 'JBL Tune 770NC', slug: 'jbl-tune-770nc', category: 'headphones', brand: 'JBL',
    price: 99.99, originalPrice: 1675, discount: 0, rating: 4.3, reviewCount: 876, stock: 58,
    isNew: true, isFeatured: false, isBestSeller: false,
    description: 'Lightweight wireless headphones with JBL Pure Bass sound, adaptive noise cancelling and an impressive battery for long listening sessions. Ambient Aware and TalkThru help you stay connected to your surroundings.',
    shortDescription: 'JBL Pure Bass sound with up to 70-hour playtime',
    specs: { 'Driver Size': '40mm', 'Frequency Response': '20Hz - 20,000Hz', 'Battery Life': 'Up to 70 hours', 'Charging Time': '2 hours', Weight: '221g', Connectivity: 'Bluetooth 5.3, USB-C audio', 'Noise Cancellation': 'Adaptive noise cancelling', Microphone: 'Built-in microphone with VoiceAware' },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'pink', label: 'Pink', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['wireless', 'noise-canceling', 'budget', 'colorful'], weight: '0.22kg', dateAdded: '2025-02-10'
  }),
  makeProduct({
    id: 'zgv-004', name: 'Apple AirPods Max', slug: 'apple-airpods-max', category: 'headphones', brand: 'Apple',
    price: 5990, originalPrice: 5990, discount: 0, rating: 4.6, reviewCount: 1893, stock: 12,
    isNew: false, isFeatured: true, isBestSeller: false,
    description: 'Premium over-ear headphones with high-fidelity audio, active noise cancellation and spatial audio with dynamic head tracking. The knit mesh canopy and memory foam ear cushions are designed for a close, comfortable fit.',
    shortDescription: 'High-fidelity listening with immersive spatial audio',
    specs: { 'Driver Size': '40mm Apple-designed dynamic driver', Processor: 'Apple H1 chip in each ear cup', 'Battery Life': 'Up to 20 hours', 'Charging Time': 'About 2 hours', Weight: '385g', Connectivity: 'Bluetooth 5.0, USB-C', 'Noise Cancellation': 'Active noise cancellation with Transparency mode', Microphone: 'Nine microphones total' },
    variants: [
      { id: 'midnight', label: 'Midnight', type: 'color', available: true, priceModifier: 0 },
      { id: 'starlight', label: 'Starlight', type: 'color', available: true, priceModifier: 0 },
      { id: 'space-gray', label: 'Space Gray', type: 'color', available: true, priceModifier: 0 },
      { id: 'sky-blue', label: 'Sky Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'pink', label: 'Pink', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['wireless', 'noise-canceling', 'apple', 'premium', 'luxury'], weight: '0.90kg', dateAdded: '2024-10-01'
  }),
  makeProduct({
    id: 'zgv-005', name: 'Apple AirPods Pro (2nd Gen)', slug: 'apple-airpods-pro-2nd-gen', category: 'earphones', brand: 'Apple',
    price: 3290, originalPrice: 3290, discount: 0, rating: 4.9, reviewCount: 4800, stock: 43,
    isNew: false, isFeatured: true, isBestSeller: true,
    description: 'Compact wireless earbuds with Apple H2-powered noise cancellation, adaptive audio and a MagSafe USB-C charging case. Personalized Spatial Audio and multiple ear tips help make everyday listening feel tailored.',
    shortDescription: 'Adaptive audio, powerful ANC and a USB-C case',
    specs: { Processor: 'Apple H2 chip', 'Battery Life': '6 hours (up to 30 hours with case)', 'Noise Cancellation': 'Active noise cancellation and Transparency', 'Water Resistance': 'IPX4 earbuds and case', Charging: 'USB-C MagSafe charging case', Connectivity: 'Bluetooth 5.3', Microphone: 'Dual beamforming microphones', Weight: '5.3g per earbud' },
    variants: [{ id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 }],
    tags: ['wireless', 'earbuds', 'apple', 'noise-canceling', 'bestseller'], weight: '0.06kg', dateAdded: '2024-09-20'
  }),
  makeProduct({
    id: 'zgv-026',
    name: 'Apple iPhone 16 Pro',
    slug: 'apple-iphone-16-pro',
    category: 'iphones',
    brand: 'Apple',
    price: 9400,
    originalPrice: 9400,
    discount: 0,
    rating: 4.8,
    reviewCount: 1923,
    stock: 18,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/iphones/Apple iPhone 16 Pro 256 GB_.jpeg'],
    thumbnail: 'assets/products/iphones/Apple iPhone 16 Pro 256 GB_.jpeg',
    description: 'iPhone 16 Pro features the A18 Pro chip, a 6.3-inch Super Retina XDR ProMotion display with always-on capability, and a titanium design. The triple camera system includes a 48MP Fusion camera, 48MP Ultra Wide, and 12MP 5x Telephoto. Camera Control gives you an intuitive new way to use the camera. Up to 27 hours video playback.',
    shortDescription: 'A18 Pro chip, 6.3-inch ProMotion, 48MP triple camera, titanium',
    specs: {
      Display: '6.3-inch Super Retina XDR ProMotion',
      Chip: 'A18 Pro - 6-core CPU, 6-core GPU',
      'Storage Options': '128GB, 256GB, 512GB, 1TB',
      'Main Camera': '48MP Fusion (f/1.78)',
      'Ultra Wide': '48MP (f/2.2)',
      Telephoto: '12MP 5x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 27 hours video playback',
      Connectivity: '5G, Wi-Fi 7, Bluetooth 5.3',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68 - 6m for 30 minutes',
      'Operating System': 'iOS 18, upgradeable to iOS 27',
      Build: 'Titanium frame, textured matte glass'
    },
    variants: [
      { id: 'black-titanium', label: 'Black Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: 'white-titanium', label: 'White Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: 'natural-titanium', label: 'Natural Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: 'desert-titanium', label: 'Desert Titanium', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/Apple iPhone 16 Pro 256 GB_.jpeg' },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 300 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 },
      { id: '1tb', label: '1TB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro', 'new', 'camera'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.199kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-11-01'
  }),
  makeProduct({
    id: 'zgv-008', name: 'JBL Vibe Beam 2 Wireless Earbuds', slug: 'jbl-vibe-beam-2', category: 'earphones', brand: 'JBL',
    price: 1500, originalPrice: 1500, discount: 0, rating: 4.5, reviewCount: 634, stock: 41,
    isNew: true, isFeatured: false, isBestSeller: false,
    description: 'True wireless earbuds with JBL Deep Bass Sound, ergonomic stick-closed design, up to 32 hours total playtime, and IP54 dust and water resistance. Hands-free stereo calls with VoiceAware.',
    shortDescription: 'JBL Deep Bass sound, 32-hour total battery, IP54 dust and water resistance',
    specs: { 'Driver Size': '8mm dynamic drivers', 'Sound': 'JBL Deep Bass Sound', 'Battery Life': 'Up to 8 hours (earbuds) + 24 hours (charging case)', 'Charging Time': '2 hours via USB-C (10-min fast charge gives 2 hours)', 'Water & Dust Resistance': 'IP54 earbuds, IPX2 charging case', 'Bluetooth': 'Bluetooth 5.2', 'Microphone': 'Built-in microphone with VoiceAware', 'Weight': '4.4g per earbud, 39.5g case' },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['wireless', 'earbuds', 'jbl', 'deep-bass'], weight: '0.06kg', dateAdded: '2025-03-05'
  }),
  makeProduct({
    id: 'zgv-009', name: 'Apple Watch Series 10', slug: 'apple-watch-series-10', category: 'smartwatches', brand: 'Apple',
    price: 399.99, originalPrice: 4500, discount: 0, rating: 4.8, reviewCount: 3102, stock: 22,
    isNew: true, isFeatured: true, isBestSeller: true,
    description: 'A thinner Apple Watch with a wide-angle Always-On Retina display, advanced workout features and health insights. Track heart health, sleep and activity, then stay connected with calls, messages and apps from your wrist.',
    shortDescription: 'A brighter display with advanced health and fitness tools',
    specs: { Processor: 'S10 SiP', Display: 'Always-On Retina LTPO3 OLED', Sensors: 'ECG, heart rate, temperature, depth and water temperature', GPS: 'Built-in GPS', 'Battery Life': 'Up to 18 hours', 'Water Resistance': 'WR50, swimproof', Connectivity: 'Bluetooth 5.3, Wi-Fi, NFC', Sizes: '42mm and 46mm' },
    variants: [
      { id: '42mm', label: '42mm', type: 'size', available: true, priceModifier: 0 },
      { id: '46mm', label: '46mm', type: 'size', available: true, priceModifier: 450 },
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'rose-gold', label: 'Rose Gold', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['smartwatch', 'apple', 'health', 'premium', 'new'], weight: '0.04kg', dateAdded: '2025-01-12'
  }),
  makeProduct({
    id: 'zgv-010', name: 'Samsung Galaxy Watch 7', slug: 'samsung-galaxy-watch-7', category: 'smartwatches', brand: 'Samsung',
    price: 3800, originalPrice: 3800, discount: 0, rating: 4.6, reviewCount: 1478, stock: 35,
    isNew: true, isFeatured: true, isBestSeller: false,
    description: 'A versatile Galaxy smartwatch with a fast processor, personalized wellness insights and daily sleep coaching. Track workouts, heart rate and body composition, with built-in GPS and a durable water-resistant design.',
    shortDescription: 'Daily wellness insights and accurate workout tracking',
    specs: { Processor: 'Exynos W1000', 'Battery Life': 'Up to 40 hours', Sensors: 'BioActive sensor with BIA', GPS: 'Built-in dual-frequency GPS', 'Water Resistance': '5ATM + IP68', Health: 'Sleep tracking and coaching', Display: 'Super AMOLED sapphire crystal', Connectivity: 'Bluetooth 5.3, Wi-Fi, NFC' },
    variants: [
      { id: '40mm', label: '40mm', type: 'size', available: true, priceModifier: 0 },
      { id: '44mm', label: '44mm', type: 'size', available: true, priceModifier: 450 },
      { id: 'green', label: 'Green', type: 'color', available: true, priceModifier: 0 },
      { id: 'cream', label: 'Cream', type: 'color', available: true, priceModifier: 0 },
      { id: 'graphite', label: 'Graphite', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['smartwatch', 'samsung', 'health', 'android', 'new'], weight: '0.03kg', dateAdded: '2025-02-04'
  }),
  makeProduct({
    id: 'zgv-011', name: 'Garmin Fenix 8', slug: 'garmin-fenix-8', category: 'smartwatches', brand: 'Garmin',
    price: 799.99, originalPrice: 9000, discount: 0, rating: 4.7, reviewCount: 892, stock: 9,
    isNew: false, isFeatured: false, isBestSeller: false,
    description: 'A rugged multisport watch built for demanding training and outdoor navigation. Multi-band GPS, an AMOLED display, advanced performance tools and a dive-rated case support long expeditions and everyday fitness alike.',
    shortDescription: 'Rugged GPS watch with AMOLED and dive features',
    specs: { GPS: 'Multi-band GNSS with SatIQ', 'Battery Life': 'Up to 16 days in smartwatch mode', Display: 'AMOLED touchscreen', Navigation: 'Multi-band GPS, ABC sensors and maps', Bezel: 'Stainless steel or titanium by configuration', 'Water Resistance': '10 ATM, dive-rated', Connectivity: 'Bluetooth, ANT+, Wi-Fi', Weight: '80g with silicone band' },
    variants: [
      { id: 'carbon-gray', label: 'Carbon Gray', type: 'color', available: true, priceModifier: 0 },
      { id: 'slate-gray', label: 'Slate Gray', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['smartwatch', 'garmin', 'outdoor', 'premium', 'fitness', 'gps'], weight: '0.08kg', dateAdded: '2024-11-08'
  }),
  makeProduct({
    id: 'zgv-012', name: 'Fitbit Sense 2', slug: 'fitbit-sense-2', category: 'smartwatches', brand: 'Fitbit',
    price: 199.99, originalPrice: 3000, discount: 0, rating: 4.1, reviewCount: 1203, stock: 47,
    isNew: false, isFeatured: false, isBestSeller: false,
    description: 'A health-focused smartwatch with continuous stress tracking, ECG, sleep insights and built-in GPS. Its lightweight design and multi-day battery make it a practical daily companion for building healthier routines.',
    shortDescription: 'Stress, sleep and heart-health insights in one watch',
    specs: { Sensors: 'cEDA, ECG, optical heart rate and SpO2', 'Battery Life': 'Up to 6 days', GPS: 'Built-in GPS', Health: 'Stress management and sleep tracking', Display: 'AMOLED touchscreen', Connectivity: 'Bluetooth 5.0, NFC', 'Water Resistance': '50m', Weight: '37g' },
    variants: [
      { id: 'shadow-gray', label: 'Shadow Gray', type: 'color', available: true, priceModifier: 0 },
      { id: 'lunar-white', label: 'Lunar White', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue-mist', label: 'Blue Mist', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['smartwatch', 'fitbit', 'health', 'budget', 'fitness'], weight: '0.04kg', dateAdded: '2024-07-18'
  }),
  makeProduct({
    id: 'zgv-013', name: 'Apple MacBook Pro 14-inch (M3 Pro)', slug: 'apple-macbook-pro-14-m3-pro', category: 'laptops', brand: 'Apple',
    price: 17800, originalPrice: 17800, discount: 0, rating: 4.9, reviewCount: 2341, stock: 8,
    isNew: true, isFeatured: true, isBestSeller: true,
    description: 'A powerful 14-inch MacBook Pro engineered for demanding creative workflows. Powered by the Apple M3 Pro chip with an advanced Liquid Retina XDR display, pro connectivity, and up to 18 hours of battery life.',
    shortDescription: 'Apple M3 Pro chip, 14.2-inch Liquid Retina XDR, Space Black',
    specs: { Processor: 'Apple M3 Pro, 11-core CPU and 14-core GPU', Memory: '18GB unified memory', Display: '14.2-inch Liquid Retina XDR (3024 x 1964), ProMotion 120Hz', 'Battery Life': 'Up to 18 hours video playback', Ports: '3x Thunderbolt 4, MagSafe 3, HDMI, SDXC, headphone jack', 'Operating System': 'macOS Sequoia', Storage: '512GB SSD base', Weight: '1.61kg' },
    variants: [
      { id: '512gb-18gb', label: '512GB SSD · 18GB RAM', type: 'configuration', available: true, priceModifier: 0 },
      { id: '1tb-18gb', label: '1TB SSD · 18GB RAM', type: 'configuration', available: true, priceModifier: 3000 },
      { id: '1tb-36gb', label: '1TB SSD · 36GB RAM', type: 'configuration', available: true, priceModifier: 6000 }
    ],
    tags: ['laptop', 'apple', 'macbook', 'premium', 'professional', 'new'], weight: '1.61kg', dateAdded: '2025-01-22'
  }),
  makeProduct({
    id: 'zgv-014', name: 'Apple MacBook Pro 13-inch (M1)', slug: 'apple-macbook-pro-13-m1', category: 'laptops', brand: 'Apple',
    price: 12500, originalPrice: 13800, discount: 9, rating: 4.7, reviewCount: 987, stock: 14,
    isNew: false, isFeatured: true, isBestSeller: false,
    description: 'The 13-inch MacBook Pro with the Apple M1 chip delivers remarkable speed and efficiency. Featuring a brilliant 13.3-inch Retina display with P3 wide color, active cooling system for sustained performance, Magic Keyboard with Touch Bar and Touch ID, and up to 20 hours of battery life.',
    shortDescription: 'Apple M1 chip, 13.3-inch Retina display, Touch Bar, up to 20-hour battery',
    specs: { Processor: 'Apple M1 chip - 8-core CPU, 8-core GPU, 16-core Neural Engine', Display: '13.3-inch Retina display (2560 x 1600), 500 nits, P3 wide color', Memory: '8GB unified memory', Storage: '256GB / 512GB SSD', Battery: 'Up to 20 hours video playback', Keyboard: 'Magic Keyboard with Touch Bar and Touch ID', Ports: 'Two Thunderbolt / USB 4 ports, 3.5mm headphone jack', 'Operating System': 'macOS Sequoia', Weight: '1.4kg' },
    variants: [
      { id: 'space-gray', label: 'Space Gray', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB SSD', type: 'storage', available: true, priceModifier: 0 },
      { id: '512gb', label: '512GB SSD', type: 'storage', available: true, priceModifier: 1500 }
    ],
    tags: ['laptop', 'apple', 'macbook', 'm1', 'retina'], weight: '1.40kg', dateAdded: '2024-10-17'
  }),
  makeProduct({
    id: 'zgv-015', name: 'ASUS ROG Zephyrus G16', slug: 'asus-rog-zephyrus-g16', category: 'laptops', brand: 'ASUS',
    price: 20000, originalPrice: 20000, discount: 0, rating: 4.7, reviewCount: 743, stock: 11,
    isNew: true, isFeatured: false, isBestSeller: false,
    description: 'A slim gaming laptop pairing high-refresh OLED visuals with dedicated graphics and fast AMD processing. Customizable per-key lighting, a MUX switch and a portable chassis suit competitive play and demanding creative sessions.',
    shortDescription: 'High-refresh OLED gaming in a slim 16-inch chassis',
    specs: { Processor: 'AMD Ryzen 9 8945HS', Graphics: 'NVIDIA GeForce RTX 4080', Display: '16-inch QHD+ OLED, 240Hz', Battery: '90Wh battery', Memory: '16GB DDR5 base', Storage: '1TB PCIe SSD base', Connectivity: 'Wi-Fi 6E, Bluetooth 5.3', 'Operating System': 'Windows 11' },
    variants: [
      { id: '1tb-16gb', label: '1TB SSD · 16GB RAM', type: 'configuration', available: true, priceModifier: 0 },
      { id: '2tb-16gb', label: '2TB SSD · 16GB RAM', type: 'configuration', available: true, priceModifier: 3000 },
      { id: '1tb-32gb', label: '1TB SSD · 32GB RAM', type: 'configuration', available: true, priceModifier: 2250 }
    ],
    tags: ['laptop', 'asus', 'gaming', 'rog', 'rtx', 'amd'], weight: '2.40kg', dateAdded: '2025-02-22'
  }),
  makeProduct({
    id: 'zgv-016', name: 'Lenovo ThinkPad X1 Carbon Gen 12', slug: 'lenovo-thinkpad-x1-carbon-gen-12', category: 'laptops', brand: 'Lenovo',
    price: 17500, originalPrice: 17500, discount: 0, rating: 4.5, reviewCount: 612, stock: 19,
    isNew: false, isFeatured: false, isBestSeller: false,
    description: 'A lightweight business laptop with a durable carbon-fiber chassis, comfortable keyboard and strong security features. The 14-inch display and Intel Core Ultra platform make it a capable companion for travel and office work.',
    shortDescription: 'An ultralight business laptop built for travel',
    specs: { Processor: 'Intel Core Ultra 7 165U', Graphics: 'Intel Arc integrated graphics', Display: '14-inch 2.8K OLED option', Battery: '57Wh, up to 15 hours', Connectivity: 'Wi-Fi 6E, optional 4G LTE', Durability: 'MIL-STD-810H tested', 'Operating System': 'Windows 11 Pro', Weight: '1.12kg' },
    variants: [
      { id: '512gb-16gb', label: '512GB SSD · 16GB RAM', type: 'configuration', available: true, priceModifier: 0 },
      { id: '1tb-16gb', label: '1TB SSD · 16GB RAM', type: 'configuration', available: true, priceModifier: 1500 },
      { id: '512gb-32gb', label: '512GB SSD · 32GB RAM', type: 'configuration', available: true, priceModifier: 3000 }
    ],
    tags: ['laptop', 'lenovo', 'thinkpad', 'business', 'ultralight', 'professional'], weight: '1.50kg', dateAdded: '2024-09-05'
  }),


  makeProduct({
    id: 'zgv-029',
    name: 'Apple iPhone 15',
    slug: 'apple-iphone-15',
    category: 'iphones',
    brand: 'Apple',
    price: 5800,
    originalPrice: 5800,
    discount: 0,
    rating: 4.6,
    reviewCount: 3102,
    stock: 32,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/iphones/Apple iPhone 15 (256 GB) - Blue.jpeg'],
    thumbnail: 'assets/products/iphones/Apple iPhone 15 (256 GB) - Blue.jpeg',
    description: 'iPhone 15 features the A16 Bionic chip, a 6.1-inch Super Retina XDR display, and a 48MP main camera that captures stunning photos and video. USB-C connector. Dynamic Island. All-day battery life. Available in five beautiful colors.',
    shortDescription: 'A16 Bionic, 48MP camera, USB-C, Dynamic Island',
    specs: {
      Display: '6.1-inch Super Retina XDR',
      Chip: 'A16 Bionic',
      'Storage Options': '128GB, 256GB, 512GB',
      'Main Camera': '48MP (f/1.6)',
      'Ultra Wide': '12MP (f/2.4)',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 20 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3, USB-C',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 17, upgradeable to iOS 27',
      Build: 'Aluminum frame, color-infused glass'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'yellow', label: 'Yellow', type: 'color', available: true, priceModifier: 0 },
      { id: 'green', label: 'Green', type: 'color', available: true, priceModifier: 0 },
      { id: 'pink', label: 'Pink', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/Apple iPhone 15 (256 GB) - Blue.jpeg' },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: false, priceModifier: 0 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'usb-c', 'camera'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.171kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-09-20'
  }),
  makeProduct({
    id: 'zgv-030',
    name: 'Apple iPhone 14',
    slug: 'apple-iphone-14',
    category: 'iphones',
    brand: 'Apple',
    price: 4200,
    originalPrice: 4200,
    discount: 0,
    rating: 4.5,
    reviewCount: 4201,
    stock: 41,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/iphones/Apple iPhone 14.jpeg'],
    thumbnail: 'assets/products/iphones/Apple iPhone 14.jpeg',
    description: 'iPhone 14 features the A15 Bionic chip, a 6.1-inch Super Retina XDR display, and an advanced dual camera system. Crash Detection and Emergency SOS via satellite. All-day battery life with up to 20 hours video playback.',
    shortDescription: 'A15 Bionic, 12MP dual camera, Crash Detection, all-day battery',
    specs: {
      Display: '6.1-inch Super Retina XDR',
      Chip: 'A15 Bionic',
      'Storage Options': '128GB, 256GB, 512GB',
      'Main Camera': '12MP (f/1.5)',
      'Ultra Wide': '12MP (f/2.4)',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 20 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Crash Detection': 'Yes',
      'Emergency SOS': 'Via satellite',
      'Operating System': 'iOS 16, upgradeable to iOS 27',
      Build: 'Aerospace-grade aluminum, glass back'
    },
    variants: [
      { id: 'midnight', label: 'Midnight', type: 'color', available: true, priceModifier: 0 },
      { id: 'starlight', label: 'Starlight', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'purple', label: 'Purple', type: 'color', available: true, priceModifier: 0 },
      { id: 'product-red', label: 'Product Red', type: 'color', available: true, priceModifier: 0 },
      { id: 'yellow', label: 'Yellow', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 300 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'value'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.172kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-05-10'
  }),

  makeProduct({
    id: 'zgv-031',
    name: 'Meta Quest 3S',
    slug: 'meta-quest-3s',
    category: 'gaming',
    categoryLabel: 'Gaming & VR',
    brand: 'Meta',
    price: 4650,
    originalPrice: 4650,
    discount: 0,
    rating: 4.5,
    reviewCount: 743,
    stock: 14,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/VR/Meta Quest 3S.jpeg'],
    thumbnail: 'assets/VR/Meta Quest 3S.jpeg',
    description: "The Quest 3S is Meta's most affordable mixed reality headset. It runs the full Meta Horizon Store library - thousands of games, apps and fitness titles. The Snapdragon XR2 Gen 2 chip keeps things smooth, and mixed reality lets you see your room while virtual objects sit in it. Battery lasts about 2.5 hours of gaming before you need a break. Comes with two Touch Plus controllers. Good starting point if you want to try VR without spending a lot.",
    shortDescription: 'Affordable VR headset. Full game library access. Mixed reality. 128GB or 256GB.',
    specs: {
      'Processor': 'Snapdragon XR2 Gen 2',
      'Resolution': '1832 x 1920 per eye',
      'Refresh Rate': '90Hz (120Hz experimental)',
      'Storage': '128GB / 256GB',
      'Battery': 'Approx. 2.2 - 2.5 hrs gaming',
      'Weight': '514g',
      'Controllers': 'Touch Plus (2 included)',
      'Mixed Reality': 'Full colour passthrough',
      'Hand Tracking': 'Yes (no controller needed)',
      'Audio': 'Built-in speakers + 3.5mm jack',
      'Requires': 'Wi-Fi, Meta account'
    },
    variants: [
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 400 }
    ],
    tags: ['vr', 'gaming', 'meta', 'mixed-reality', 'affordable', 'new'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '0.72kg' },
    warranty: '1 Year Manufacturer Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-10-01'
  }),

  makeProduct({
    id: 'zgv-032',
    name: 'Sony PlayStation VR2',
    slug: 'sony-playstation-vr2',
    category: 'gaming',
    categoryLabel: 'Gaming & VR',
    brand: 'Sony',
    price: 8525,
    originalPrice: 9472,
    discount: 10,
    rating: 4.6,
    reviewCount: 892,
    stock: 8,
    isNew: false,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/VR/Sony PlayStation VR2img1.jpeg'],
    thumbnail: 'assets/VR/Sony PlayStation VR2img1.jpeg',
    description: 'PS VR2 is built specifically for PlayStation 5 - one USB-C cable connects it and that is all the setup you need. The OLED display runs at 4K HDR and the field of view feels wide enough that you stop thinking about the headset after a few minutes. Eye tracking works well for menu navigation. The Sense controllers have haptic feedback and adaptive triggers, same as the DualSense. Only works with PS5, not PC or mobile.',
    shortDescription: 'PS5-only VR. 4K HDR OLED. One cable setup. Sense controllers included.',
    specs: {
      'Display': 'OLED, 2000 x 2040 per eye',
      'HDR': 'Yes - 4K HDR',
      'Refresh Rate': '90Hz / 120Hz',
      'Field of View': '110 degrees',
      'Eye Tracking': 'Yes',
      'Connection': 'Single USB-C to PS5',
      'Controllers': 'PS VR2 Sense (2 included)',
      'Haptic Feedback': 'Yes - headset + controllers',
      'Adaptive Triggers': 'Yes',
      'Compatible With': 'PlayStation 5 only',
      'Weight': '560g',
      'Requires': 'PlayStation 5'
    },
    variants: [
      { id: 'standard', label: 'Standard Edition', type: 'edition', available: true, priceModifier: 0 },
      { id: 'horizon', label: 'Horizon Bundle', type: 'edition', available: true, priceModifier: 800 }
    ],
    tags: ['vr', 'gaming', 'sony', 'ps5', 'playstation', '4k'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '1.2kg' },
    warranty: '1 Year Sony Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-09-15'
  }),

  makeProduct({
    id: 'zgv-033',
    name: 'Apple Vision Pro',
    slug: 'apple-vision-pro',
    category: 'gaming',
    categoryLabel: 'Gaming & VR',
    brand: 'Apple',
    price: 54250,
    originalPrice: 54250,
    discount: 0,
    rating: 4.7,
    reviewCount: 412,
    stock: 3,
    isNew: false,
    isFeatured: true,
    isBestSeller: false,
    images: [
      'assets/VR/Apple Vision Pro img1.jpeg',
      'assets/VR/Apple Vision Pro img2.jpeg'
    ],
    thumbnail: 'assets/VR/Apple Vision Pro img1.jpeg',
    description: "Vision Pro is Apple's spatial computer. You wear it on your face and your Mac apps, photos, and videos float in the space around you. The micro-OLED screens are genuinely sharp - watching a film on it feels like sitting in front of a large screen. You control everything with your eyes, hands, and voice - no controller. Battery lasts about 2 hours from the external pack. It is expensive, it is heavy after an hour, and the app library is still growing. But nothing else feels like this yet.",
    shortDescription: 'Spatial computer. Eye, hand and voice control. No controller needed. M2 + R1 chips.',
    specs: {
      'Chips': 'M2 + R1 co-processor',
      'Display': 'Micro-OLED, 23 million pixels per eye',
      'Input': 'Eyes, hands, voice - no controller',
      'Eye Tracking': 'Yes - high precision',
      'Audio': 'Spatial Audio, works with AirPods',
      'Battery': 'Approx. 2 hrs (external pack included)',
      'Storage': '256GB / 512GB / 1TB',
      'Operating System': 'visionOS 2',
      'Weight': '600 - 650g with Light Seal',
      'Compatible Apps': 'visionOS + iPad apps',
      'Requires': 'Wi-Fi, Apple ID'
    },
    variants: [
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '512gb', label: '512GB', type: 'storage', available: true, priceModifier: 4000 },
      { id: '1tb', label: '1TB', type: 'storage', available: true, priceModifier: 8000 }
    ],
    tags: ['vr', 'spatial-computing', 'apple', 'premium', 'vision-pro', 'no-controller'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '0.65kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '14-day returns (opened)',
    dateAdded: '2026-07-01'
  }),

  makeProduct({
    id: 'zgv-061',
    name: 'Sony PlayStation 5 Slim',
    slug: 'sony-playstation-5-slim',
    category: 'gaming',
    categoryLabel: 'Gaming & VR',
    brand: 'Sony',
    price: 8999,
    originalPrice: 8999,
    discount: 0,
    rating: 4.9,
    reviewCount: 1540,
    stock: 12,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/Sony PlayStation 5 Slim Digital Edition 1TB with DualSense Wireless Controller – PS5 Console -Int_.jpeg',
      'assets/products/hero-ps5.jpg'
    ],
    thumbnail: 'assets/products/Sony PlayStation 5 Slim Digital Edition 1TB with DualSense Wireless Controller – PS5 Console -Int_.jpeg',
    description: 'The PlayStation 5 Slim gives you next-gen console gaming in a sleeker, more compact design. Built with an ultra-fast 1TB custom SSD and 10.3 TFLOPS AMD RDNA 2 graphics, games load almost instantly with smooth 4K 120fps visuals, Ray Tracing, and 3D audio. Includes the DualSense wireless controller with adaptive triggers and haptic feedback.',
    shortDescription: '1TB SSD storage. 4K 120fps gaming. DualSense wireless controller. Slim compact build.',
    specs: {
      'Storage': '1TB Custom SSD',
      'Resolution': '4K up to 120Hz, 8K output support',
      'Processor': 'AMD Zen 2, 8 cores / 16 threads at 3.5GHz',
      'Graphics': 'AMD RDNA 2, 10.3 TFLOPS',
      'Audio': 'Tempest 3D AudioTech',
      'Controller': 'DualSense Wireless Controller included',
      'Connectivity': 'Wi-Fi 6, Bluetooth 5.1, Gigabit Ethernet, HDMI 2.1',
      'Ports': '2x USB Type-C, 2x USB Type-A, HDMI 2.1',
      'In The Box': 'PS5 Console, DualSense Controller, HDMI cable, Power cord, Base'
    },
    variants: [
      { id: 'digital', label: 'Digital Edition 1TB', type: 'edition', available: true, priceModifier: 0 },
      { id: 'disc', label: 'Disc Edition 1TB', type: 'edition', available: true, priceModifier: 1200 }
    ],
    tags: ['ps5', 'playstation', 'gaming', 'console', 'sony', '4k', 'bestseller'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.6kg' },
    warranty: '1 Year Sony Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-10-15'
  }),

  makeProduct({
    id: 'zgv-058',
    name: 'Apple iPhone 15 Pro Max',
    slug: 'apple-iphone-15-pro-max',
    category: 'iphones',
    brand: 'Apple',
    price: 8800,
    originalPrice: 8800,
    discount: 0,
    rating: 4.8,
    reviewCount: 2450,
    stock: 14,
    isNew: false,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/iphones/Apple iPhone 15 Pro Max (256 GB) - Black Titanium.jpeg'],
    thumbnail: 'assets/products/iphones/Apple iPhone 15 Pro Max (256 GB) - Black Titanium.jpeg',
    description: 'iPhone 15 Pro Max forged in aerospace-grade titanium, featuring the groundbreaking A17 Pro chip, customizable Action button, and a versatile 5x Telephoto camera. USB 3 speeds for lightning-fast transfers.',
    shortDescription: 'A17 Pro chip, titanium design, 5x Telephoto, Action button',
    specs: {
      Display: '6.7-inch Super Retina XDR ProMotion',
      Chip: 'A17 Pro - 6-core CPU, 6-core GPU',
      'Storage Options': '256GB, 512GB, 1TB',
      'Main Camera': '48MP (f/1.78)',
      'Ultra Wide': '12MP (f/2.2)',
      Telephoto: '12MP 5x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 29 hours video playback',
      Connectivity: '5G, Wi-Fi 6E, Bluetooth 5.3, USB-C 3.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 17, upgradeable to iOS 27',
      Build: 'Titanium frame, textured matte glass back'
    },
    variants: [
      { id: 'black-titanium', label: 'Black Titanium', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/Apple iPhone 15 Pro Max (256 GB) - Black Titanium.jpeg' },
      { id: 'white-titanium', label: 'White Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: 'natural-titanium', label: 'Natural Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 },
      { id: '1tb', label: '1TB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro', 'flagship'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.221kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-09-20'
  }),
  makeProduct({
    id: 'zgv-059',
    name: 'Apple iPhone 14 Pro',
    slug: 'apple-iphone-14-pro',
    category: 'iphones',
    brand: 'Apple',
    price: 6000,
    originalPrice: 6000,
    discount: 0,
    rating: 4.7,
    reviewCount: 3120,
    stock: 22,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: [
      'assets/products/iphones/iPhone 14 pro black.jpeg',
      'assets/products/iphones/iPhone 14 Pro, iPhone 14 Pro Max.jpeg'
    ],
    thumbnail: 'assets/products/iphones/iPhone 14 pro black.jpeg',
    description: 'iPhone 14 Pro introduces the Dynamic Island, an innovative way to interact with activities and alerts. Featuring a 48MP Main camera for breathtaking detail and the superfast A16 Bionic chip.',
    shortDescription: 'A16 Bionic, 48MP pro camera, Dynamic Island, Always-On display',
    specs: {
      Display: '6.1-inch Super Retina XDR ProMotion Always-On',
      Chip: 'A16 Bionic',
      'Storage Options': '128GB, 256GB, 512GB, 1TB',
      'Main Camera': '48MP (f/1.78)',
      'Ultra Wide': '12MP (f/2.2)',
      Telephoto: '12MP 3x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 23 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.3',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 16, upgradeable to iOS 27',
      Build: 'Surgical-grade stainless steel, textured matte glass'
    },
    variants: [
      { id: 'space-gray', label: 'Space Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'gold', label: 'Gold', type: 'color', available: true, priceModifier: 0 },
      { id: 'purple', label: 'Deep Purple', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 400 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro', 'dynamic-island'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.206kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-04-15'
  }),
  makeProduct({
    id: 'zgv-060',
    name: 'Apple iPhone 13 Pro Max',
    slug: 'apple-iphone-13-pro-max',
    category: 'iphones',
    brand: 'Apple',
    price: 5000,
    originalPrice: 5000,
    discount: 0,
    rating: 4.7,
    reviewCount: 3950,
    stock: 19,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/iphones/iPhone 13 Pro Max - Starter Pack - Blue _ 128GB _ Excellent.jpeg'],
    thumbnail: 'assets/products/iphones/iPhone 13 Pro Max - Starter Pack - Blue _ 128GB _ Excellent.jpeg',
    description: 'iPhone 13 Pro Max features the largest camera sensor upgrade ever, a 6.7-inch Super Retina XDR display with ProMotion 120Hz, lightning-fast A15 Bionic chip, and incredible battery life.',
    shortDescription: 'A15 Bionic, 6.7-inch ProMotion 120Hz, triple pro cameras',
    specs: {
      Display: '6.7-inch Super Retina XDR ProMotion',
      Chip: 'A15 Bionic with 5-core GPU',
      'Storage Options': '128GB, 256GB, 512GB, 1TB',
      'Main Camera': '12MP (f/1.5)',
      'Ultra Wide': '12MP (f/1.8)',
      Telephoto: '12MP 3x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 28 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 15, upgradeable to iOS 27',
      Build: 'Stainless steel frame, ceramic shield front'
    },
    variants: [
      { id: 'sierra-blue', label: 'Sierra Blue', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/iPhone 13 Pro Max - Starter Pack - Blue _ 128GB _ Excellent.jpeg' },
      { id: 'graphite', label: 'Graphite', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'gold', label: 'Gold', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 500 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro-max', 'camera'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.240kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-03-01'
  }),
  makeProduct({
    id: 'zgv-034',
    name: 'Apple iPhone 13 Pro',
    slug: 'apple-iphone-13-pro',
    category: 'iphones',
    brand: 'Apple',
    price: 4600,
    originalPrice: 4600,
    discount: 0,
    rating: 4.6,
    reviewCount: 2780,
    stock: 16,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/iphones/iPhone 13 Pro, Sierra Blue, 128gb.jpeg'],
    thumbnail: 'assets/products/iphones/iPhone 13 Pro, Sierra Blue, 128gb.jpeg',
    description: 'iPhone 13 Pro delivers ProMotion 120Hz display refresh, macro photography, Cinematic mode in 1080p 30fps, and massive leaps in battery life powered by the A15 Bionic chip.',
    shortDescription: 'A15 Bionic, 6.1-inch ProMotion, pro camera system with Macro',
    specs: {
      Display: '6.1-inch Super Retina XDR ProMotion',
      Chip: 'A15 Bionic with 5-core GPU',
      'Storage Options': '128GB, 256GB, 512GB, 1TB',
      'Main Camera': '12MP (f/1.5)',
      'Ultra Wide': '12MP (f/1.8)',
      Telephoto: '12MP 3x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 22 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 15, upgradeable to iOS 27',
      Build: 'Stainless steel frame, textured matte glass'
    },
    variants: [
      { id: 'sierra-blue', label: 'Sierra Blue', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/iPhone 13 Pro, Sierra Blue, 128gb.jpeg' },
      { id: 'graphite', label: 'Graphite', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 250 },
      { id: '512gb', label: '512GB', type: 'storage', available: true, priceModifier: 300 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro', 'compact-pro'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.204kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-03-01'
  }),
  makeProduct({
    id: 'zgv-035',
    name: 'Apple iPhone 13',
    slug: 'apple-iphone-13',
    category: 'iphones',
    brand: 'Apple',
    price: 3700,
    originalPrice: 3700,
    discount: 0,
    rating: 4.6,
    reviewCount: 3890,
    stock: 28,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/iphones/Apple iPhone 13 and iPhone 13 Mini.jpeg'],
    thumbnail: 'assets/products/iphones/Apple iPhone 13 and iPhone 13 Mini.jpeg',
    description: 'iPhone 13 features Apple’s dual-camera system in a diagonal arrangement, Ceramic Shield front, Cinematic mode for depth-of-field video, and the high-performance A15 Bionic chip.',
    shortDescription: 'A15 Bionic, dual 12MP cameras, Cinematic mode, all-day battery',
    specs: {
      Display: '6.1-inch Super Retina XDR OLED',
      Chip: 'A15 Bionic 4-core GPU',
      'Storage Options': '128GB, 256GB, 512GB',
      'Main Camera': '12MP (f/1.6)',
      'Ultra Wide': '12MP (f/2.4)',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 19 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 15, upgradeable to iOS 27',
      Build: 'Aluminum frame, glass back'
    },
    variants: [
      { id: 'midnight', label: 'Midnight', type: 'color', available: true, priceModifier: 0 },
      { id: 'starlight', label: 'Starlight', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'pink', label: 'Pink', type: 'color', available: true, priceModifier: 0 },
      { id: 'product-red', label: 'Product Red', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 150 },
      { id: '512gb', label: '512GB', type: 'storage', available: true, priceModifier: 300 }
    ],
    tags: ['iphone', 'apple', '5g', 'popular'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.174kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-02-10'
  }),
  makeProduct({
    id: 'zgv-036',
    name: 'Apple iPhone 12 Pro',
    slug: 'apple-iphone-12-pro',
    category: 'iphones',
    brand: 'Apple',
    price: 3450,
    originalPrice: 3450,
    discount: 0,
    rating: 4.5,
    reviewCount: 3410,
    stock: 24,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/iphones/Apple-iPhone 12 Pro, 128 Go, 256 Go.jpeg'],
    thumbnail: 'assets/products/iphones/Apple-iPhone 12 Pro, 128 Go, 256 Go.jpeg',
    description: 'iPhone 12 Pro with 5G speed, A14 Bionic chip, LiDAR scanner for enhanced AR and Night mode portraits, and triple camera system with Dolby Vision HDR recording.',
    shortDescription: 'A14 Bionic, LiDAR scanner, triple cameras, MagSafe',
    specs: {
      Display: '6.1-inch Super Retina XDR OLED',
      Chip: 'A14 Bionic',
      'Storage Options': '128GB, 256GB, 512GB',
      'Main Camera': '12MP (f/1.6)',
      'Ultra Wide': '12MP (f/2.4)',
      Telephoto: '12MP 2x optical zoom',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 17 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 14, upgradeable to iOS 27',
      Build: 'Stainless steel frame, textured matte glass'
    },
    variants: [
      { id: 'graphite', label: 'Graphite', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'gold', label: 'Gold', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Pacific Blue', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 150 },
      { id: '512gb', label: '512GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'pro', 'lidar'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.189kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-01-15'
  }),
  makeProduct({
    id: 'zgv-037',
    name: 'Apple iPhone 12',
    slug: 'apple-iphone-12',
    category: 'iphones',
    brand: 'Apple',
    price: 2500,
    originalPrice: 2500,
    discount: 0,
    rating: 4.5,
    reviewCount: 4620,
    stock: 35,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/iphones/iPhone 12 - Like New - The iOutlet - Ireland.jpeg'],
    thumbnail: 'assets/products/iphones/iPhone 12 - Like New - The iOutlet - Ireland.jpeg',
    description: 'iPhone 12 features a flat-edge aerospace-grade aluminum design, 6.1-inch Super Retina XDR display, A14 Bionic processor, 5G cellular speed, and MagSafe accessory compatibility.',
    shortDescription: 'A14 Bionic, 5G speed, Super Retina XDR OLED, MagSafe',
    specs: {
      Display: '6.1-inch Super Retina XDR OLED',
      Chip: 'A14 Bionic',
      'Storage Options': '64GB, 128GB, 256GB',
      'Main Camera': '12MP (f/1.6)',
      'Ultra Wide': '12MP (f/2.4)',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 17 hours video playback',
      Connectivity: '5G, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 14, upgradeable to iOS 27',
      Build: 'Aluminum frame, glass back'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/iPhone 12 - Like New - The iOutlet - Ireland.jpeg' },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'green', label: 'Green', type: 'color', available: true, priceModifier: 0 },
      { id: 'product-red', label: 'Product Red', type: 'color', available: true, priceModifier: 0 },
      { id: 'purple', label: 'Purple', type: 'color', available: true, priceModifier: 0 },
      { id: '64gb', label: '64GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 450 },
      { id: '256gb', label: '256GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', '5g', 'magsafe', 'value'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.164kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2024-01-10'
  }),
  makeProduct({
    id: 'zgv-038',
    name: 'Apple iPhone 11',
    slug: 'apple-iphone-11',
    category: 'iphones',
    brand: 'Apple',
    price: 2300,
    originalPrice: 2300,
    discount: 0,
    rating: 4.5,
    reviewCount: 5210,
    stock: 30,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: [
      'assets/products/iphones/256GB iPhone 11 Teal.jpeg',
      'assets/products/iphones/pple iPhone 11 (64 GB).jpeg'
    ],
    thumbnail: 'assets/products/iphones/256GB iPhone 11 Teal.jpeg',
    description: 'iPhone 11 features a 6.1-inch Liquid Retina HD display, dual 12MP Ultra Wide and Wide cameras with Night mode, 4K video recording, and the capable A13 Bionic chip.',
    shortDescription: 'A13 Bionic, 6.1-inch Liquid Retina, dual 12MP cameras with Night mode',
    specs: {
      Display: '6.1-inch Liquid Retina HD',
      Chip: 'A13 Bionic',
      'Storage Options': '64GB, 128GB, 256GB',
      'Main Camera': '12MP (f/1.8)',
      'Ultra Wide': '12MP (f/2.4)',
      'Front Camera': '12MP TrueDepth',
      Battery: 'Up to 17 hours video playback',
      Connectivity: '4G LTE, Wi-Fi 6, Bluetooth 5.0',
      'Face ID': 'Yes',
      'Water Resistance': 'IP68',
      'Operating System': 'iOS 13, upgradeable to iOS 27',
      Build: 'Aluminum and glass design'
    },
    variants: [
      { id: 'teal', label: 'Green (Teal)', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/256GB iPhone 11 Teal.jpeg' },
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/pple iPhone 11 (64 GB).jpeg' },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 },
      { id: 'purple', label: 'Purple', type: 'color', available: true, priceModifier: 0 },
      { id: 'yellow', label: 'Yellow', type: 'color', available: true, priceModifier: 0 },
      { id: 'red', label: 'Product Red', type: 'color', available: true, priceModifier: 0 },
      { id: '64gb', label: '64GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 200 },
      { id: '256gb', label: '256GB', type: 'storage', available: false, priceModifier: 0 }
    ],
    tags: ['iphone', 'apple', 'affordable', 'popular', 'camera'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.194kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2023-11-01'
  }),

  /* ── SONY SPEAKERS ──────────────────────────────── */
  makeProduct({
    id: 'zgv-039', name: 'Sony SRS-XB100', slug: 'sony-srs-xb100',
    category: 'speakers', brand: 'Sony',
    price: 420, originalPrice: 480, discount: 12,
    rating: 4.4, reviewCount: 1832, stock: 28,
    isNew: false, isFeatured: false, isBestSeller: true,
    images: ['assets/SONY/Sony SRS-XB100 Bluetooth Speaker.jpeg'],
    thumbnail: 'assets/SONY/Sony SRS-XB100 Bluetooth Speaker.jpeg',
    description: 'Compact and colourful, the Sony SRS-XB100 punches above its size with 16 hours of battery life, IP67 dust and water resistance, and a hands-free calling mic. Pairs wirelessly over Bluetooth 5.3.',
    shortDescription: 'Compact IP67 speaker, 16-hour battery, Bluetooth 5.3',
    specs: {
      'Driver': '46mm full-range',
      'Battery Life': 'Up to 16 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.3',
      'Charging': 'USB-C',
      'Weight': '162g',
      'Dimensions': '78.4 × 78.4 × 78.2mm'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'bluetooth', 'waterproof', 'compact'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.25kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-06-01'
  }),

  makeProduct({
    id: 'zgv-040', name: 'Sony SRS-XB33', slug: 'sony-srs-xb33',
    category: 'speakers', brand: 'Sony',
    price: 1100, originalPrice: 1350, discount: 18,
    rating: 4.5, reviewCount: 3410, stock: 20,
    isNew: false, isFeatured: true, isBestSeller: true,
    images: ['assets/SONY/Sony SRS-XB33 — Extra Bass, 24H Battery, Party Lights, IP67.jpeg'],
    thumbnail: 'assets/SONY/Sony SRS-XB33 — Extra Bass, 24H Battery, Party Lights, IP67.jpeg',
    description: 'The SRS-XB33 delivers Extra Bass sound, colourful party lights, and up to 24 hours of battery life. IP67 waterproof and shockproof casing makes it ideal for outdoor use.',
    shortDescription: 'Extra Bass, party lights, 24-hour battery, IP67',
    specs: {
      'Battery Life': 'Up to 24 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.0',
      'Party Lights': 'Multi-colour line light + speaker light',
      'Charging': 'Micro-USB',
      'Weight': '680g'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'extra-bass', 'party', 'waterproof', 'lights'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.85kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-04-15'
  }),

  makeProduct({
    id: 'zgv-041', name: 'Sony SRS-XG300', slug: 'sony-srs-xg300',
    category: 'speakers', brand: 'Sony',
    price: 2100, originalPrice: 2400, discount: 12,
    rating: 4.6, reviewCount: 1245, stock: 14,
    isNew: false, isFeatured: true, isBestSeller: false,
    images: ['assets/SONY/Sony SRS-XG300 - Tragbarer kabelloser Bluetooth-Lautsprecher.jpeg'],
    thumbnail: 'assets/SONY/Sony SRS-XG300 - Tragbarer kabelloser Bluetooth-Lautsprecher.jpeg',
    description: 'The Sony SRS-XG300 is a large portable speaker with X-Balanced Speaker Unit, 25 hours battery, IP67, Party Connect for up to 100 speakers, and Ambient Sound Mode for outdoor awareness.',
    shortDescription: 'Large portable speaker, 25-hour battery, IP67, Party Connect',
    specs: {
      'Driver': 'X-Balanced Speaker Unit',
      'Battery Life': 'Up to 25 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.0',
      'Party Connect': 'Up to 100 speakers',
      'Charging': 'USB-C',
      'Weight': '1.7kg'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'large', 'party', 'waterproof'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.0kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-03-10'
  }),

  makeProduct({
    id: 'zgv-042', name: 'Sony SRS-XB Portable Speaker', slug: 'sony-srs-xb-portable',
    category: 'speakers', brand: 'Sony',
    price: 680, originalPrice: 680, discount: 0,
    rating: 4.3, reviewCount: 872, stock: 22,
    isNew: false, isFeatured: false, isBestSeller: false,
    images: ['assets/SONY/Sony Portable Bluetooth Wireless Speaker, IP67, Shock Resistant, 12H Battery, Black.jpeg'],
    thumbnail: 'assets/SONY/Sony Portable Bluetooth Wireless Speaker, IP67, Shock Resistant, 12H Battery, Black.jpeg',
    description: 'A rugged Sony portable speaker with IP67 waterproofing and shock resistance built for rough outdoor conditions. 12-hour battery and simple Bluetooth pairing.',
    shortDescription: 'IP67, shock resistant, 12-hour battery',
    specs: {
      'Battery Life': 'Up to 12 hours',
      'Waterproof': 'IP67',
      'Shock Resistant': 'Yes',
      'Bluetooth': 'Yes',
      'Charging': 'USB-C',
      'Weight': '320g'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'rugged', 'waterproof', 'shockproof'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.45kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-05-01'
  }),

  makeProduct({
    id: 'zgv-043', name: 'Sony ULT FIELD 5', slug: 'sony-ult-field-5',
    category: 'speakers', brand: 'Sony',
    price: 2800, originalPrice: 3100, discount: 10,
    rating: 4.7, reviewCount: 654, stock: 10,
    isNew: true, isFeatured: true, isBestSeller: false,
    images: ['assets/SONY/Sony Speaker – ULT FIELD 5 Bluetooth Speaker for Classrooms.jpeg'],
    thumbnail: 'assets/SONY/Sony Speaker – ULT FIELD 5 Bluetooth Speaker for Classrooms.jpeg',
    description: 'The Sony ULT FIELD 5 features ULT POWER SOUND technology for deep bass, IP67 waterproofing, 30-hour battery, and multi-device pairing. Designed for big sound outdoors.',
    shortDescription: 'ULT POWER SOUND, 30-hour battery, IP67, multi-device pairing',
    specs: {
      'Battery Life': 'Up to 30 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.3',
      'ULT Button': 'Enhanced deep bass mode',
      'Charging': 'USB-C',
      'Weight': '1.9kg'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'ult', 'deep-bass', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.2kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-09-01'
  }),

  makeProduct({
    id: 'zgv-044', name: 'Sony ULT FIELD 7', slug: 'sony-ult-field-7',
    category: 'speakers', brand: 'Sony',
    price: 4200, originalPrice: 4700, discount: 10,
    rating: 4.8, reviewCount: 421, stock: 8,
    isNew: true, isFeatured: true, isBestSeller: true,
    images: [
      'assets/SONY/SONY ULT FIELD 7 Portable Bluetooth Speaker - Black - 4548736157323.jpeg',
      'assets/SONY/Sony ULT Field 7.jpeg'
    ],
    thumbnail: 'assets/SONY/SONY ULT FIELD 7 Portable Bluetooth Speaker - Black - 4548736157323.jpeg',
    description: 'Sony\'s flagship portable speaker. ULT POWER SOUND with dual passive radiators, 30-hour battery, IP67 waterproofing, and shoulder strap carry. Delivers concert-level bass in a portable form.',
    shortDescription: 'Flagship portable speaker, dual passive radiators, 30-hour battery, IP67',
    specs: {
      'Battery Life': 'Up to 30 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.3',
      'Passive Radiators': 'Dual',
      'Charging': 'USB-C',
      'Weight': '3.3kg'
    },
    variants: [],
    tags: ['speaker', 'sony', 'portable', 'ult', 'flagship', 'deep-bass', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '3.8kg' },
    warranty: '1 Year Sony Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-10-01'
  }),

  /* ── JBL SPEAKERS ───────────────────────────────── */
  makeProduct({
    id: 'zgv-045', name: 'JBL Flip 6', slug: 'jbl-flip-6',
    category: 'speakers', brand: 'JBL',
    price: 1750, originalPrice: 1750, discount: 0,
    rating: 4.6, reviewCount: 7820, stock: 30,
    isNew: false, isFeatured: true, isBestSeller: true,
    images: [
      'assets/JBL/JBL Flip 6.jpeg',
      'assets/JBL/Bocina Jbl Flip 6 Bluetooth Ip67 Negro _ Coppel_com.jpeg'
    ],
    thumbnail: 'assets/JBL/JBL Flip 6.jpeg',
    description: 'The JBL Flip 6 produces powerful JBL Original Pro Sound with a 2-way speaker system and separate tweeters. IP67 waterproof and dustproof, 12-hour battery, and PartyBoost for speaker pairing.',
    shortDescription: 'JBL Pro Sound, IP67, 12-hour battery, PartyBoost',
    specs: {
      'Driver': '2-way speaker with separate tweeters',
      'Battery Life': 'Up to 12 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.1',
      'PartyBoost': 'Yes - pair with compatible JBL speakers',
      'Charging': 'USB-C',
      'Weight': '550g'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'portable', 'waterproof', 'partyboost', 'compact'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.7kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-02-15'
  }),

  makeProduct({
    id: 'zgv-046', name: 'JBL Charge 5', slug: 'jbl-charge-5-portable',
    category: 'speakers', brand: 'JBL',
    price: 1450, originalPrice: 1650, discount: 12,
    rating: 4.7, reviewCount: 9340, stock: 25,
    isNew: false, isFeatured: true, isBestSeller: true,
    images: ['assets/JBL/JBL Charge 5 Portable Bluetooth Speaker – Deep Bass, 20-Hour Playtime & IP67 Waterproof.jpeg'],
    thumbnail: 'assets/JBL/JBL Charge 5 Portable Bluetooth Speaker – Deep Bass, 20-Hour Playtime & IP67 Waterproof.jpeg',
    description: 'The JBL Charge 5 brings 20 hours of deep bass sound, IP67 waterproof, built-in power bank to charge your devices, and PartyBoost for connecting multiple speakers.',
    shortDescription: 'Deep bass, 20-hour battery, IP67, built-in power bank',
    specs: {
      'Battery Life': 'Up to 20 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.1',
      'Power Bank': 'USB-A output for device charging',
      'PartyBoost': 'Yes',
      'Charging': 'USB-C',
      'Weight': '960g'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'portable', 'power-bank', 'waterproof', 'deep-bass'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '1.2kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-03-01'
  }),

  makeProduct({
    id: 'zgv-047', name: 'JBL Xtreme 4', slug: 'jbl-xtreme-4',
    category: 'speakers', brand: 'JBL',
    price: 3599, originalPrice: 3599, discount: 0,
    rating: 4.7, reviewCount: 2180, stock: 12,
    isNew: true, isFeatured: true, isBestSeller: false,
    images: ['assets/JBL/Open Box JBL Xtreme 4 Portable Speaker With Bluetooth, Built-in Battery, IP67 and Charge Out Black _ Guitar Center.jpeg'],
    thumbnail: 'assets/JBL/Open Box JBL Xtreme 4 Portable Speaker With Bluetooth, Built-in Battery, IP67 and Charge Out Black _ Guitar Center.jpeg',
    description: 'The JBL Xtreme 4 delivers powerful audio with Auracast broadcast audio, 24-hour playtime, IP67 waterproofing, and a built-in shoulder strap for easy carrying. Charge Out function lets you charge other devices.',
    shortDescription: 'Powerful sound, Auracast, 24-hour battery, IP67, Charge Out',
    specs: {
      'Battery Life': 'Up to 24 hours',
      'Waterproof': 'IP67',
      'Bluetooth': '5.3 with Auracast',
      'Charge Out': 'USB-A charge port',
      'Charging': 'USB-C',
      'Weight': '1.82kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'portable', 'xtreme', 'auracast', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.2kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-09-15'
  }),

  makeProduct({
    id: 'zgv-048', name: 'JBL Boombox 3', slug: 'jbl-boombox-3',
    category: 'speakers', brand: 'JBL',
    price: 3900, originalPrice: 4400, discount: 11,
    rating: 4.8, reviewCount: 3760, stock: 9,
    isNew: false, isFeatured: true, isBestSeller: true,
    images: ['assets/JBL/Caixa de Som JBL Boombox 3, Wi-Fi e Bluetooth, Preto.jpeg'],
    thumbnail: 'assets/JBL/Caixa de Som JBL Boombox 3, Wi-Fi e Bluetooth, Preto.jpeg',
    description: 'The JBL Boombox 3 offers 24 hours of deep bass sound with Wi-Fi and Bluetooth connectivity. IP67 waterproof, USB charging output, and support for streaming over Wi-Fi make it a premium home and outdoor speaker.',
    shortDescription: 'Wi-Fi + Bluetooth, 24-hour battery, IP67, USB charge out',
    specs: {
      'Battery Life': 'Up to 24 hours',
      'Waterproof': 'IP67',
      'Connectivity': 'Wi-Fi + Bluetooth 5.3',
      'Charging': 'DC power',
      'USB Charge Out': 'Yes',
      'Weight': '5.25kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'boombox', 'wifi', 'bluetooth', 'portable', 'deep-bass'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '6.0kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-01-20'
  }),

  makeProduct({
    id: 'zgv-049', name: 'JBL PartyBox 310', slug: 'jbl-partybox-310',
    category: 'speakers', brand: 'JBL',
    price: 4800, originalPrice: 5500, discount: 13,
    rating: 4.7, reviewCount: 2940, stock: 7,
    isNew: false, isFeatured: false, isBestSeller: true,
    images: ['assets/JBL/Jbl Speaker party box 310.jpeg'],
    thumbnail: 'assets/JBL/Jbl Speaker party box 310.jpeg',
    description: 'The JBL PartyBox 310 delivers 240W of powerful JBL Original Pro Sound with stunning built-in light effects. 18-hour battery, mic and guitar inputs, and IPX4 splashproof design.',
    shortDescription: '240W, light show, 18-hour battery, mic and guitar inputs',
    specs: {
      'Output Power': '240W RMS',
      'Battery Life': 'Up to 18 hours',
      'Splashproof': 'IPX4',
      'Inputs': '3.5mm aux, mic, guitar',
      'Light Show': 'Built-in dynamic light show',
      'Bluetooth': '4.2',
      'Weight': '16.8kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'partybox', 'party', 'powerful', 'lights', 'mic-input'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '18kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-02-01'
  }),

  makeProduct({
    id: 'zgv-050', name: 'JBL PartyBox 330', slug: 'jbl-partybox-330',
    category: 'speakers', brand: 'JBL',
    price: 5500, originalPrice: 6200, discount: 11,
    rating: 4.7, reviewCount: 1680, stock: 6,
    isNew: false, isFeatured: false, isBestSeller: false,
    images: ['assets/JBL/JBL PartyBox 330 Portable Party Speaker with AI Sound Boost _ Curacao.jpeg'],
    thumbnail: 'assets/JBL/JBL PartyBox 330 Portable Party Speaker with AI Sound Boost _ Curacao.jpeg',
    description: 'JBL PartyBox 330 with AI Sound Boost automatically optimises sound for your environment. 240W output, built-in light show, mic and guitar inputs, and up to 18 hours of playtime.',
    shortDescription: '240W, AI Sound Boost, light show, 18-hour battery',
    specs: {
      'Output Power': '240W RMS',
      'Battery Life': 'Up to 18 hours',
      'AI Sound Boost': 'Yes - auto-optimises sound',
      'Splashproof': 'IPX4',
      'Inputs': '3.5mm aux, mic, guitar',
      'Weight': '17.1kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'partybox', 'party', 'ai', 'powerful', 'lights'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '19kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-04-10'
  }),

  makeProduct({
    id: 'zgv-051', name: 'JBL PartyBox Stage 320', slug: 'jbl-partybox-stage-320',
    category: 'speakers', brand: 'JBL',
    price: 6749, originalPrice: 6749, discount: 0,
    rating: 4.8, reviewCount: 890, stock: 5,
    isNew: true, isFeatured: false, isBestSeller: false,
    images: ['assets/JBL/JBL PartyBox Stage 320 Portable Party Speaker with Wheels.jpeg'],
    thumbnail: 'assets/JBL/JBL PartyBox Stage 320 Portable Party Speaker with Wheels.jpeg',
    description: 'The JBL PartyBox Stage 320 is a pole-mountable DJ speaker with built-in wheels, 240W, dynamic light show, 18-hour battery, and Bluetooth. Move the party anywhere.',
    shortDescription: '240W, wheels, pole-mountable, 18-hour battery, DJ-ready',
    specs: {
      'Output Power': '240W RMS',
      'Battery Life': 'Up to 18 hours',
      'Transport': 'Built-in wheels and retractable handle',
      'Pole Mount': 'Yes',
      'Splashproof': 'IPX4',
      'Bluetooth': '5.1',
      'Weight': '20.5kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'partybox', 'stage', 'dj', 'powerful', 'wheels', 'new'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '22kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-08-20'
  }),

  makeProduct({
    id: 'zgv-052', name: 'JBL PartyBox 720', slug: 'jbl-partybox-720',
    category: 'speakers', brand: 'JBL',
    price: 9500, originalPrice: 10800, discount: 12,
    rating: 4.9, reviewCount: 1120, stock: 4,
    isNew: true, isFeatured: true, isBestSeller: false,
    images: ['assets/JBL/JBL JBL PartyBox 720 Portable Bluetooth Speaker, 800W Powerful Sound, Dynamic Light Show, IPX4 Splashproof, 15H Battery, Black JBLPARTYBOX720BLK Black _ Best Price Egypt _ Cairo, Giza.jpeg'],
    thumbnail: 'assets/JBL/JBL JBL PartyBox 720 Portable Bluetooth Speaker, 800W Powerful Sound, Dynamic Light Show, IPX4 Splashproof, 15H Battery, Black JBLPARTYBOX720BLK Black _ Best Price Egypt _ Cairo, Giza.jpeg',
    description: 'The JBL PartyBox 720 delivers an earth-shaking 800W of JBL Original Pro Sound with a full-panel light show. 15-hour battery, IPX4 splashproof, dual mic and guitar inputs for professional performance.',
    shortDescription: '800W, full-panel light show, 15-hour battery, dual inputs',
    specs: {
      'Output Power': '800W RMS',
      'Battery Life': 'Up to 15 hours',
      'Splashproof': 'IPX4',
      'Light Show': 'Full-panel dynamic light show',
      'Inputs': 'Dual mic, guitar, 3.5mm aux',
      'Bluetooth': '5.1',
      'Weight': '44kg'
    },
    variants: [],
    tags: ['speaker', 'jbl', 'partybox', 'party', '800w', 'powerful', 'lights', 'new'],
    shipping: { free: true, estimatedDays: '3-5 business days', weight: '46kg' },
    warranty: '1 Year JBL Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-10-01'
  }),


  /* ── ANKER SPEAKERS ─────────────────────────────── */
  makeProduct({
    id: 'zgv-054', name: 'Anker Soundcore Motion B', slug: 'anker-soundcore-motion-b',
    category: 'speakers', brand: 'Anker',
    price: 580, originalPrice: 680, discount: 15,
    rating: 4.4, reviewCount: 4820, stock: 24,
    isNew: false, isFeatured: false, isBestSeller: true,
    images: ['assets/ANKER/Anker SoundCore Motion B Bluetooth Speaker 12 W, IPX7.jpeg'],
    thumbnail: 'assets/ANKER/Anker SoundCore Motion B Bluetooth Speaker 12 W, IPX7.jpeg',
    description: 'The Anker Soundcore Motion B delivers 12W stereo sound with BassUp technology. IPX7 waterproof for full submersion protection. 12-hour battery life and a compact build make it easy to take anywhere.',
    shortDescription: '12W BassUp stereo, IPX7, 12-hour battery',
    specs: {
      'Output Power': '12W',
      'BassUp': 'Yes',
      'Waterproof': 'IPX7',
      'Battery Life': 'Up to 12 hours',
      'Bluetooth': '5.0',
      'Charging': 'Micro-USB',
      'Weight': '500g'
    },
    variants: [],
    tags: ['speaker', 'anker', 'soundcore', 'portable', 'waterproof', 'bass'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.65kg' },
    warranty: '18-Month Anker Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-02-10'
  }),

  makeProduct({
    id: 'zgv-055', name: 'Anker Soundcore Rave Mini', slug: 'anker-soundcore-rave-mini',
    category: 'speakers', brand: 'Anker',
    price: 850, originalPrice: 1000, discount: 15,
    rating: 4.5, reviewCount: 3120, stock: 18,
    isNew: false, isFeatured: false, isBestSeller: true,
    images: ['assets/ANKER/Anker Soundcore Rave Mini Bluetooth Party Speaker _ Gadgetsin.jpeg'],
    thumbnail: 'assets/ANKER/Anker Soundcore Rave Mini Bluetooth Party Speaker _ Gadgetsin.jpeg',
    description: 'The Soundcore Rave Mini brings party energy with colour-changing lighting modes, 50W total output, and a durable IPX7 waterproof build. 18 hours of playtime keeps the music going all day.',
    shortDescription: '50W, colour-changing lights, IPX7, 18-hour battery',
    specs: {
      'Output Power': '50W',
      'Waterproof': 'IPX7',
      'Battery Life': 'Up to 18 hours',
      'Bluetooth': '5.0',
      'Lights': 'Multi-colour LED party lights',
      'Charging': 'USB-C',
      'Weight': '1.4kg'
    },
    variants: [],
    tags: ['speaker', 'anker', 'soundcore', 'rave', 'party', 'lights', 'waterproof'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '1.7kg' },
    warranty: '18-Month Anker Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-03-25'
  }),

  makeProduct({
    id: 'zgv-056', name: 'Anker Soundcore Rave Neo SE', slug: 'anker-soundcore-rave-neo-se',
    category: 'speakers', brand: 'Anker',
    price: 1200, originalPrice: 1400, discount: 14,
    rating: 4.6, reviewCount: 1840, stock: 14,
    isNew: true, isFeatured: false, isBestSeller: false,
    images: ['assets/ANKER/Anker Soundcore Rave Neo Se Bluetooth speakers - Black _ Back Market.jpeg'],
    thumbnail: 'assets/ANKER/Anker Soundcore Rave Neo Se Bluetooth speakers - Black _ Back Market.jpeg',
    description: 'The Soundcore Rave Neo SE delivers 60W output with PartyCast 2.0 to sync up to 100 speakers. IPX7 waterproof, BassUp technology, and 18-hour battery for non-stop outdoor parties.',
    shortDescription: '60W, PartyCast 2.0, IPX7, BassUp, 18-hour battery',
    specs: {
      'Output Power': '60W',
      'Waterproof': 'IPX7',
      'Battery Life': 'Up to 18 hours',
      'PartyCast 2.0': 'Sync up to 100 speakers',
      'BassUp': 'Yes',
      'Bluetooth': '5.3',
      'Charging': 'USB-C',
      'Weight': '1.9kg'
    },
    variants: [],
    tags: ['speaker', 'anker', 'soundcore', 'rave', 'party', 'partycast', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.3kg' },
    warranty: '18-Month Anker Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-07-12'
  }),

  makeProduct({
    id: 'zgv-057', name: 'Anker Soundcore Boom 2', slug: 'anker-soundcore-boom-2',
    category: 'speakers', brand: 'Anker',
    price: 2200, originalPrice: 2600, discount: 15,
    rating: 4.7, reviewCount: 2410, stock: 10,
    isNew: true, isFeatured: true, isBestSeller: false,
    images: ['assets/ANKER/Anker soundcore Boom 2 80W Outdoor Portable Bluetooth Speaker Strong Bass IPX7 Waterproof 24H Playtime A3138.jpeg'],
    thumbnail: 'assets/ANKER/Anker soundcore Boom 2 80W Outdoor Portable Bluetooth Speaker Strong Bass IPX7 Waterproof 24H Playtime A3138.jpeg',
    description: 'The Soundcore Boom 2 is an 80W outdoor speaker built for serious bass. IPX7 waterproof, 24-hour playtime, PartyCast 2.0 to chain up to 100 speakers, and BassUp 3.0 for thumping low-end performance.',
    shortDescription: '80W, BassUp 3.0, IPX7, 24-hour battery, PartyCast 2.0',
    specs: {
      'Output Power': '80W',
      'Waterproof': 'IPX7',
      'Battery Life': 'Up to 24 hours',
      'BassUp 3.0': 'Yes',
      'PartyCast 2.0': 'Sync up to 100 speakers',
      'Bluetooth': '5.3',
      'Charging': 'USB-C',
      'Weight': '3.8kg'
    },
    variants: [],
    tags: ['speaker', 'anker', 'soundcore', 'boom', 'outdoor', 'bass', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '4.5kg' },
    warranty: '18-Month Anker Warranty', returnPolicy: '30-day free returns',
    dateAdded: '2024-10-10'
  }),

  makeProduct({
    id: 'zgv-062',
    name: 'Tecno POVA 7 Pro 5G',
    slug: 'tecno-pova-7-pro-5g',
    category: 'smartphones',
    brand: 'Tecno',
    price: 3450,
    originalPrice: 3450,
    discount: 0,
    rating: 4.6,
    reviewCount: 412,
    stock: 18,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/tecno/tecno-pova-7-pro-5g.jpeg'],
    thumbnail: 'assets/products/tecno/tecno-pova-7-pro-5g.jpeg',
    description: 'Tecno POVA 7 Pro 5G pairs a 6.78-inch 1.5K 144Hz AMOLED display with the MediaTek Dimensity 7300 Ultimate processor, 64MP Sony IMX682 main camera, and a 6000mAh battery supporting 45W wired and 30W wireless magnetic fast charging.',
    shortDescription: 'Dimensity 7300 Ultimate 5G, 6.78" 144Hz AMOLED, 6000mAh battery',
    specs: {
      Display: '6.78-inch 1.5K AMOLED, 144Hz, Gorilla Glass 7i',
      Processor: 'MediaTek Dimensity 7300 Ultimate (4nm)',
      'Memory & Storage': '8GB / 12GB RAM, 128GB / 256GB UFS 2.2',
      'Rear Camera': '64MP Sony IMX682 + 8MP Ultra-Wide',
      'Front Camera': '13MP',
      Battery: '6000mAh, 45W wired + 30W wireless charging',
      Connectivity: '5G, Dual SIM, Wi-Fi, Bluetooth, NFC',
      'Operating System': 'Android with HiOS'
    },
    variants: [
      { id: '128gb-8gb', label: '8GB / 128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb-12gb', label: '12GB / 256GB', type: 'storage', available: true, priceModifier: 450 }
    ],
    tags: ['tecno', 'pova', '5g', 'smartphone', 'gaming', 'amoled'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.195kg' },
    warranty: '1 Year Tecno Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-10'
  }),

  makeProduct({
    id: 'zgv-063',
    name: 'Tecno Camon 50',
    slug: 'tecno-camon-50',
    category: 'smartphones',
    brand: 'Tecno',
    price: 3750,
    originalPrice: 3750,
    discount: 0,
    rating: 4.7,
    reviewCount: 386,
    stock: 15,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/tecno/tecno-camon-50.jpeg'],
    thumbnail: 'assets/products/tecno/tecno-camon-50.jpeg',
    description: 'Tecno Camon 50 is built for photography with a 50MP Sony LYTIA LYT-700C OIS main camera, 8MP ultra-wide lens, and 32MP front camera. Powered by the MediaTek Helio G200 Ultimate on a 6.78-inch 144Hz 1.5K AMOLED display with IP68/IP69K protection.',
    shortDescription: '50MP Sony LYTIA OIS camera, 144Hz 1.5K AMOLED, IP68/IP69K',
    specs: {
      Display: '6.78-inch 1.5K AMOLED, 144Hz',
      Processor: 'MediaTek Helio G200 Ultimate (6nm)',
      'Memory & Storage': '8GB / 12GB RAM, 256GB Storage',
      'Rear Camera': '50MP Sony LYT-700C OIS + 8MP Ultra-Wide',
      'Front Camera': '32MP',
      Battery: '6150mAh, 45W Fast Charging',
      Durability: 'IP68 / IP69K dust and water resistance',
      'Operating System': 'Android 16, HiOS 16'
    },
    variants: [
      { id: 'moonlight-black', label: 'Moonlight Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'malachite-green', label: 'Malachite Green', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb-8gb', label: '8GB / 256GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb-12gb', label: '12GB / 256GB', type: 'storage', available: true, priceModifier: 500 }
    ],
    tags: ['tecno', 'camon', 'camera-phone', 'smartphone', 'amoled'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.195kg' },
    warranty: '1 Year Tecno Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-10'
  }),

  makeProduct({
    id: 'zgv-064',
    name: 'Tecno Spark 50',
    slug: 'tecno-spark-50',
    category: 'smartphones',
    brand: 'Tecno',
    price: 2150,
    originalPrice: 2150,
    discount: 0,
    rating: 4.5,
    reviewCount: 528,
    stock: 26,
    isNew: true,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/tecno/tecno-spark-50.jpeg'],
    thumbnail: 'assets/products/tecno/tecno-spark-50.jpeg',
    description: 'Tecno Spark 50 delivers multi-day endurance with a massive 7000mAh battery, 6.78-inch 120Hz smooth display, 50MP AI camera with FlashSnap, and IP64 dust and splash resistance.',
    shortDescription: '7000mAh mega battery, 6.78" 120Hz display, 50MP AI camera, IP64',
    specs: {
      Display: '6.78-inch 120Hz HD+ Smooth Display',
      Processor: 'MediaTek Helio G81',
      'Memory & Storage': '4GB / 6GB / 8GB RAM, 128GB (expandable)',
      'Rear Camera': '50MP AI Camera with FlashSnap',
      'Front Camera': '8MP with dual flash',
      Battery: '7000mAh Mega Battery',
      Durability: 'IP64 dust and splash resistance',
      'Operating System': 'Android 16, HiOS 16'
    },
    variants: [
      { id: 'titanium-grey', label: 'Titanium Grey', type: 'color', available: true, priceModifier: 0 },
      { id: '4gb-128gb', label: '4GB / 128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '6gb-128gb', label: '6GB / 128GB', type: 'storage', available: true, priceModifier: 200 },
      { id: '8gb-128gb', label: '8GB / 128GB', type: 'storage', available: true, priceModifier: 350 }
    ],
    tags: ['tecno', 'spark', 'battery', 'smartphone', 'budget'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.205kg' },
    warranty: '1 Year Tecno Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-10'
  }),

  makeProduct({
    id: 'zgv-065',
    name: 'Tecno Spark 40 Pro',
    slug: 'tecno-spark-40-pro',
    category: 'smartphones',
    brand: 'Tecno',
    price: 1400,
    originalPrice: 1400,
    discount: 0,
    rating: 4.4,
    reviewCount: 640,
    stock: 30,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/tecno/tecno-spark-40-pro.jpeg'],
    thumbnail: 'assets/products/tecno/tecno-spark-40-pro.jpeg',
    description: 'Tecno Spark 40 Pro features a slim 6.7mm profile with a 6.78-inch 144Hz AMOLED screen, MediaTek Helio G100 Ultimate chipset, 50MP main camera, stereo speakers, and 5200mAh battery with 45W fast charging.',
    shortDescription: '6.78" 144Hz AMOLED, Helio G100 Ultimate, 50MP camera, 45W charge',
    specs: {
      Display: '6.78-inch 1.5K AMOLED, 144Hz, Gorilla Glass 7i',
      Processor: 'MediaTek Helio G100 Ultimate (6nm)',
      'Memory & Storage': '8GB RAM, 128GB / 256GB',
      'Rear Camera': '50MP f/1.6 PDAF',
      'Front Camera': '13MP f/2.2',
      Battery: '5200mAh, 45W wired + 10W reverse charging',
      Durability: 'IP64 dust and splash resistance',
      'Operating System': 'Android 15, HIOS 15.1'
    },
    variants: [
      { id: 'ink-black', label: 'Ink Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'moon-titanium', label: 'Moon Titanium', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 250 }
    ],
    tags: ['tecno', 'spark', 'amoled', 'smartphone'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.170kg' },
    warranty: '1 Year Tecno Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-07-15'
  }),

  makeProduct({
    id: 'zgv-066',
    name: 'Fujifilm X-H2 Mirrorless Camera (XF 16-80mm Kit)',
    slug: 'fujifilm-x-h2-xf-16-80mm-kit',
    category: 'cameras',
    brand: 'Fujifilm',
    price: 22500,
    originalPrice: 22500,
    discount: 0,
    rating: 4.9,
    reviewCount: 284,
    stock: 6,
    isNew: false,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/fujifilm/fujifilm-x-h2-kit.jpeg'],
    thumbnail: 'assets/products/fujifilm/fujifilm-x-h2-kit.jpeg',
    description: 'Fujifilm X-H2 (Renewed) paired with the versatile XF 16-80mm f/4 R OIS WR lens delivers 40.2MP APS-C stills, 8K/30p ProRes video, 7-stop in-body image stabilization, and dual CFexpress Type B / UHS-II SD card slots.',
    shortDescription: '40.2MP X-Trans CMOS 5 HR, 8K/30p video, XF 16-80mm f/4 kit',
    specs: {
      Sensor: '40.2MP APS-C X-Trans CMOS 5 HR',
      Processor: 'X-Processor 5',
      Lens: 'FUJINON XF 16-80mm f/4 R OIS WR',
      Video: '8K/30p, 4K/60p 10-bit 4:2:2 internal',
      Stabilization: '7-stop 5-axis IBIS',
      Viewfinder: '5.76M-dot OLED EVF, 120fps',
      Storage: '1x CFexpress Type B, 1x UHS-II SD',
      Condition: 'Renewed / Certified'
    },
    variants: [
      { id: 'black-kit', label: 'Black + XF 16-80mm Kit', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['fujifilm', 'camera', 'mirrorless', 'x-h2', '8k', '40mp'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '1.10kg' },
    warranty: '1 Year Seller Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-06-15'
  }),

  makeProduct({
    id: 'zgv-067',
    name: 'Fujifilm X-T6 Mirrorless Camera',
    slug: 'fujifilm-x-t6-mirrorless-camera',
    category: 'cameras',
    brand: 'Fujifilm',
    price: 25200,
    originalPrice: 25200,
    discount: 0,
    rating: 4.9,
    reviewCount: 142,
    stock: 5,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/fujifilm/fujifilm-x-t6.jpeg'],
    thumbnail: 'assets/products/fujifilm/fujifilm-x-t6.jpeg',
    description: 'Fujifilm X-T6 introduces the 40.2MP X-Trans CMOS 6 HR sensor and X-Processor 6, Distance Mapping autofocus down to -8 EV, 8-stop IBIS, 8K/30p video, and 21 Film Simulations including FORTE CHROME, housed in classic tactile dial ergonomics.',
    shortDescription: '40.2MP X-Trans CMOS 6 HR, X-Processor 6, 8-stop IBIS, 8K/30p',
    specs: {
      Sensor: '40.2MP APS-C X-Trans CMOS 6 HR',
      Processor: 'X-Processor 6',
      Autofocus: 'Distance Mapping AF, -8 EV sensitivity',
      Video: '8K/30p 4:2:2 10-bit, 4K/60p, Full HD 240fps',
      Stabilization: 'Up to 8-stop 5-axis IBIS',
      'Film Simulations': '21 modes including FORTE CHROME',
      Storage: 'Dual UHS-II SD card slots',
      Battery: 'NP-W255 (up to 770 shots economy)'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'body-only', label: 'Body Only', type: 'edition', available: true, priceModifier: 0 },
      { id: 'xf-16-50-kit', label: 'With XF 16-50mm f/2.8-4.8 Kit', type: 'edition', available: true, priceModifier: 4800 }
    ],
    tags: ['fujifilm', 'camera', 'mirrorless', 'x-t6', '40mp', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.62kg' },
    warranty: '1 Year Fujifilm Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-17'
  }),

  makeProduct({
    id: 'zgv-068',
    name: 'Fujifilm X-T5 Mirrorless Camera',
    slug: 'fujifilm-x-t5-mirrorless-camera',
    category: 'cameras',
    brand: 'Fujifilm',
    price: 23000,
    originalPrice: 23000,
    discount: 0,
    rating: 4.8,
    reviewCount: 735,
    stock: 8,
    isNew: false,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/fujifilm/fujifilm-x-t5.jpeg'],
    thumbnail: 'assets/products/fujifilm/fujifilm-x-t5.jpeg',
    description: 'Fujifilm X-T5 puts photography first with a 40.2MP X-Trans CMOS 5 HR sensor, 7-stop IBIS, 160MP Pixel Shift Multi-Shot, 3-way tilting LCD, and classic top-plate ISO, shutter speed, and exposure dials.',
    shortDescription: '40.2MP X-Trans CMOS 5 HR, 7-stop IBIS, 6.2K/30p, classic dials',
    specs: {
      Sensor: '40.2MP APS-C X-Trans CMOS 5 HR',
      Processor: 'X-Processor 5',
      Video: '6.2K/30p, 4K/60p 10-bit 4:2:2',
      Stabilization: '7-stop 5-axis IBIS',
      Shutter: 'Up to 1/180,000s electronic shutter',
      Screen: '3-inch 3-way tilting touchscreen LCD',
      Storage: 'Dual UHS-II SD card slots',
      Weight: '557g (with battery and card)'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'body-only', label: 'Body Only', type: 'edition', available: true, priceModifier: 0 },
      { id: 'xf-16-50-kit', label: 'With XF 16-50mm Kit', type: 'edition', available: true, priceModifier: 3900 }
    ],
    tags: ['fujifilm', 'camera', 'mirrorless', 'x-t5', '40mp'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.56kg' },
    warranty: '1 Year Fujifilm Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-11-20'
  }),

  makeProduct({
    id: 'zgv-069',
    name: 'Fujifilm X-S20 Mirrorless Camera',
    slug: 'fujifilm-x-s20-mirrorless-camera',
    category: 'cameras',
    brand: 'Fujifilm',
    price: 16200,
    originalPrice: 16200,
    discount: 0,
    rating: 4.8,
    reviewCount: 498,
    stock: 10,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/fujifilm/fujifilm-x-s20.jpeg'],
    thumbnail: 'assets/products/fujifilm/fujifilm-x-s20.jpeg',
    description: 'Fujifilm X-S20 combines a 26.1MP X-Trans CMOS 4 sensor and X-Processor 5 with a deep ergonomic grip, dedicated Vlog mode, 6.2K/30p open-gate video, 7-stop IBIS, and an all-day NP-W235 battery.',
    shortDescription: '26.1MP X-Trans 4, X-Processor 5, 6.2K/30p open-gate, 7-stop IBIS',
    specs: {
      Sensor: '26.1MP APS-C X-Trans CMOS 4',
      Processor: 'X-Processor 5 with AI Subject Detection',
      Video: '6.2K/30p 4:2:2 10-bit open-gate, 4K/60p',
      Stabilization: '7-stop 5-axis IBIS',
      Screen: '3-inch vari-angle touchscreen LCD',
      Battery: 'NP-W235 (up to 750 shots)',
      Connectivity: 'Wi-Fi, Bluetooth, USB-C webcam/streaming',
      Weight: '491g'
    },
    variants: [
      { id: 'body-only', label: 'Body Only', type: 'edition', available: true, priceModifier: 0 },
      { id: 'xc-15-45-kit', label: 'With XC 15-45mm f/3.5-5.6 Kit', type: 'edition', available: true, priceModifier: 1800 }
    ],
    tags: ['fujifilm', 'camera', 'mirrorless', 'x-s20', 'vlog', 'creator'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.49kg' },
    warranty: '1 Year Fujifilm Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-08-10'
  }),

  makeProduct({
    id: 'zgv-070',
    name: 'Fujifilm X-H1 Mirrorless Camera',
    slug: 'fujifilm-x-h1-mirrorless-camera',
    category: 'cameras',
    brand: 'Fujifilm',
    price: 6800,
    originalPrice: 6800,
    discount: 0,
    rating: 4.6,
    reviewCount: 315,
    stock: 4,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/fujifilm/fujifilm-x-h1.jpeg'],
    thumbnail: 'assets/products/fujifilm/fujifilm-x-h1.jpeg',
    description: 'Fujifilm X-H1 (Pre-Owned / Certified) is a rugged magnesium-alloy mirrorless body with 5.5-stop 5-axis IBIS, ETERNA cinema film simulation, feather-touch shutter button, top sub-LCD status screen, and DCI 4K video.',
    shortDescription: '24.3MP X-Trans III, 5.5-stop IBIS, ETERNA film sim, DCI 4K',
    specs: {
      Sensor: '24.3MP APS-C X-Trans CMOS III',
      Processor: 'X-Processor Pro',
      Video: 'DCI 4K/24p, UHD 4K/30p, F-Log internal',
      Stabilization: '5.5-stop 5-axis IBIS',
      Build: 'Weather-sealed magnesium alloy, top sub-LCD',
      Storage: 'Dual UHS-II SD card slots',
      Condition: 'Pre-Owned / Certified'
    },
    variants: [
      { id: 'body-only', label: 'Body Only', type: 'edition', available: true, priceModifier: 0 },
      { id: 'vpb-xh1-kit', label: 'With VPB-XH1 Vertical Grip', type: 'edition', available: true, priceModifier: 1200 }
    ],
    tags: ['fujifilm', 'camera', 'mirrorless', 'x-h1', 'cinema'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.67kg' },
    warranty: '6-Month Seller Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-05-01'
  }),

  makeProduct({
    id: 'zgv-071',
    name: 'GoPro HERO13 Black (2-Battery Bundle)',
    slug: 'gopro-hero13-black-bundle',
    category: 'cameras',
    brand: 'GoPro',
    price: 5800,
    originalPrice: 5800,
    discount: 0,
    rating: 4.9,
    reviewCount: 518,
    stock: 12,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/gopro/gopro-hero13-black-bundle.jpeg'],
    thumbnail: 'assets/products/gopro/gopro-hero13-black-bundle.jpeg',
    description: 'GoPro HERO13 Black 2-Battery Bundle (CHDCB-131-RT) captures 5.3K60 HDR video and 27MP photos with HyperSmooth 6.0 stabilization, 360-degree Horizon Lock, HB-Series Lens auto-detection, built-in GPS, Wi-Fi 6, magnetic latch mounting, and upgraded 1900mAh Enduro batteries.',
    shortDescription: '5.3K60 HDR, 27MP, HyperSmooth 6.0, 2x 1900mAh Enduro batteries',
    specs: {
      Video: '5.3K60, 4K120, 2.7K240, 10-bit HLG HDR',
      Photo: '27MP with 24.7MP frame grabs',
      Stabilization: 'HyperSmooth 6.0 with 360 Horizon Lock',
      Waterproof: '33ft (10m) without housing',
      Battery: '2x 1900mAh Enduro batteries included',
      Connectivity: 'Wi-Fi 6, Bluetooth, GPS, USB-C',
      Mounting: 'Magnetic Latch + folding fingers + 1/4-20 thread'
    },
    variants: [
      { id: '2-battery-bundle', label: '2-Battery Bundle', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['gopro', 'hero13', 'action-camera', '5.3k', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.32kg' },
    warranty: '1 Year GoPro Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-10-01'
  }),

  makeProduct({
    id: 'zgv-072',
    name: 'GoPro HERO11 Black',
    slug: 'gopro-hero11-black',
    category: 'cameras',
    brand: 'GoPro',
    price: 4900,
    originalPrice: 4900,
    discount: 0,
    rating: 4.7,
    reviewCount: 1430,
    stock: 15,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/gopro/gopro-hero11-black.jpeg'],
    thumbnail: 'assets/products/gopro/gopro-hero11-black.jpeg',
    description: 'GoPro HERO11 Black features an 8:7 1/1.9-inch CMOS sensor for 5.3K60 video and 27MP 10-bit photos, HyperSmooth 5.0 stabilization with 360-degree Horizon Lock, dual front and rear screens, 1720mAh Enduro battery, and 33ft waterproofing.',
    shortDescription: '5.3K60 video, 27MP 10-bit photo, HyperSmooth 5.0, waterproof 33ft',
    specs: {
      Sensor: '1/1.9-inch 8:7 CMOS',
      Video: '5.3K60, 4K120, 2.7K240',
      Photo: '27MP 10-bit color',
      Stabilization: 'HyperSmooth 5.0 with Horizon Lock',
      Waterproof: '33ft (10m) without housing',
      Battery: '1720mAh Enduro battery',
      Weight: '153g'
    },
    variants: [
      { id: 'standard', label: 'Standard Camera', type: 'edition', available: true, priceModifier: 0 },
      { id: 'accessory-bundle', label: 'With Extra Battery & Mounts', type: 'edition', available: true, priceModifier: 600 }
    ],
    tags: ['gopro', 'hero11', 'action-camera', '5.3k', 'waterproof'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.24kg' },
    warranty: '1 Year GoPro Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-04-12'
  }),

  makeProduct({
    id: 'zgv-073',
    name: 'GoPro Ultra Wide Lens Mod (HERO13 Black)',
    slug: 'gopro-ultra-wide-lens-mod-hero13',
    category: 'cameras',
    brand: 'GoPro',
    price: 1350,
    originalPrice: 1350,
    discount: 0,
    rating: 4.8,
    reviewCount: 196,
    stock: 14,
    isNew: true,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/gopro/gopro-ultra-wide-lens-mod.jpeg'],
    thumbnail: 'assets/products/gopro/gopro-ultra-wide-lens-mod.jpeg',
    description: 'GoPro HB-Series Ultra Wide Lens Mod expands the HERO13 Black field of view to 177 degrees (36% wider and 48% taller), adds 1:1 aspect ratio capture and 4K60 HyperSmooth stabilization with 360 Horizon Lock, and auto-detects when attached.',
    shortDescription: '177-degree FOV, 4K60 HyperSmooth, 1:1 capture, HERO13 Black auto-detect',
    specs: {
      Compatibility: 'GoPro HERO13 Black',
      'Field of View': 'Up to 177 degrees (36% wider, 48% taller)',
      Stabilization: 'Up to 4K60 HyperSmooth + 360 Horizon Lock',
      'Aspect Ratio': 'Supports 1:1, 16:9, and 9:16',
      Durability: 'Scratch-resistant, hydrophobic, waterproof when mounted',
      Included: 'Lens Mod, front/rear caps, microfiber cloth'
    },
    variants: [
      { id: 'hb-series', label: 'HB-Series Lens Mod', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['gopro', 'hero13', 'lens-mod', 'ultra-wide', 'accessory'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.12kg' },
    warranty: '1 Year GoPro Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-10-01'
  }),

  makeProduct({
    id: 'zgv-074',
    name: 'DJI Mini 5 Pro Fly More Combo (DJI RC 2)',
    slug: 'dji-mini-5-pro-fly-more-combo',
    category: 'cameras',
    brand: 'DJI',
    price: 15200,
    originalPrice: 15200,
    discount: 0,
    rating: 4.9,
    reviewCount: 264,
    stock: 7,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/dji/dji-mini-5-pro.jpeg'],
    thumbnail: 'assets/products/dji/dji-mini-5-pro.jpeg',
    description: 'DJI Mini 5 Pro Fly More Combo weighs under 250g while packing a 50MP 1-inch CMOS sensor, 4K/60fps HDR and 4K/120fps video, Nightscape omnidirectional obstacle sensing with forward LiDAR, ActiveTrack 360, O4+ 20km transmission, 42GB internal storage, and the DJI RC 2 screen controller.',
    shortDescription: 'Sub-250g, 50MP 1-inch CMOS, 4K/120fps, LiDAR obstacle sensing, RC 2',
    specs: {
      Weight: '249.9g',
      Sensor: '50MP 1-inch CMOS, f/1.8',
      Video: '4K/60fps HDR, 4K/120fps, 10-bit D-Log M',
      'Flight Time': 'Up to 36 min (52 min with Battery Plus)',
      'Obstacle Sensing': 'Nightscape Omnidirectional + forward LiDAR',
      Transmission: 'DJI O4+ up to 20km',
      Storage: '42GB built-in + microSD',
      Controller: 'DJI RC 2 with 5.5-inch FHD screen'
    },
    variants: [
      { id: 'fly-more-combo', label: 'Fly More Combo (RC 2)', type: 'edition', available: true, priceModifier: 0 },
      { id: 'fly-more-plus', label: 'Fly More Combo Plus', type: 'edition', available: true, priceModifier: 800 }
    ],
    tags: ['dji', 'drone', 'mini-5-pro', '4k', 'camera', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '1.35kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-11-15'
  }),

  makeProduct({
    id: 'zgv-075',
    name: 'DJI Mavic 4 Pro',
    slug: 'dji-mavic-4-pro',
    category: 'cameras',
    brand: 'DJI',
    price: 34500,
    originalPrice: 34500,
    discount: 0,
    rating: 4.9,
    reviewCount: 189,
    stock: 4,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/dji/dji-mavic-4-pro.jpeg'],
    thumbnail: 'assets/products/dji/dji-mavic-4-pro.jpeg',
    description: 'DJI Mavic 4 Pro features a 100MP 4/3-inch Hasselblad main camera with f/2.0-f/11 adjustable aperture and 6K/60fps HDR video, dual telephoto cameras, a 360-degree Infinity Gimbal, 51-minute flight time, 0.1-Lux Nightscape LiDAR obstacle sensing, and O4+ 30km transmission.',
    shortDescription: '100MP 4/3 Hasselblad triple camera, 360 Infinity Gimbal, 6K/60fps',
    specs: {
      'Main Camera': '100MP 4/3 CMOS Hasselblad, f/2.0-f/11, 6K/60fps HDR',
      Telephoto: '48MP 70mm + 50MP 168mm cameras',
      Gimbal: '360-degree Infinity Gimbal (70-degree upward)',
      'Flight Time': 'Up to 51 minutes',
      'Obstacle Sensing': '0.1-Lux Nightscape Omnidirectional + LiDAR',
      Transmission: 'DJI O4+ up to 30km'
    },
    variants: [
      { id: 'standard-rc2', label: 'Standard (DJI RC 2)', type: 'edition', available: true, priceModifier: 0 },
      { id: 'fly-more-combo', label: 'Fly More Combo', type: 'edition', available: true, priceModifier: 4500 },
      { id: 'creator-combo-512gb', label: 'Creator Combo (512GB)', type: 'edition', available: true, priceModifier: 13500 }
    ],
    tags: ['dji', 'drone', 'mavic-4-pro', 'hasselblad', '6k', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '2.20kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-11-20'
  }),

  makeProduct({
    id: 'zgv-076',
    name: 'DJI Osmo Action 6 Adventure Combo',
    slug: 'dji-osmo-action-6-adventure-combo',
    category: 'cameras',
    brand: 'DJI',
    price: 7599,
    originalPrice: 7599,
    discount: 0,
    rating: 4.9,
    reviewCount: 312,
    stock: 11,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/dji/dji-osmo-action-6-1.jpeg',
      'assets/products/dji/dji-osmo-action-6-2.jpeg'
    ],
    thumbnail: 'assets/products/dji/dji-osmo-action-6-1.jpeg',
    description: 'DJI Osmo Action 6 Adventure Combo introduces a 1/1.1-inch square CMOS sensor with variable f/2.0-f/4.0 aperture, 13.5 stops of dynamic range, 4K/120fps video, 50GB built-in storage, 20m bare waterproofing, and 3x 1950mAh Extreme Battery Plus units with a 1.5m extension rod.',
    shortDescription: '1/1.1" CMOS, variable f/2.0-f/4.0 aperture, 4K/120fps, 3x batteries',
    specs: {
      Sensor: '1/1.1-inch Square CMOS, 13.5 stops dynamic range',
      Aperture: 'Variable f/2.0 - f/4.0',
      Video: '4K/120fps, SuperNight 4K/60fps, 10-bit D-Log M',
      Stabilization: 'RockSteady 3.0+, 360 HorizonSteady',
      Waterproof: '20m (65.6ft) bare, IP68',
      Storage: '50GB built-in + microSD',
      Battery: '3x 1950mAh Extreme Battery Plus + Battery Case 3'
    },
    variants: [
      { id: 'adventure-combo', label: 'Adventure Combo', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['dji', 'osmo-action-6', 'action-camera', '4k', 'waterproof', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.55kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-01'
  }),

  makeProduct({
    id: 'zgv-077',
    name: 'DJI Osmo Action 4 Adventure Combo',
    slug: 'dji-osmo-action-4-adventure-combo',
    category: 'cameras',
    brand: 'DJI',
    price: 4500,
    originalPrice: 4500,
    discount: 0,
    rating: 4.8,
    reviewCount: 845,
    stock: 14,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/dji/dji-osmo-action-4.jpeg'],
    thumbnail: 'assets/products/dji/dji-osmo-action-4.jpeg',
    description: 'DJI Osmo Action 4 Adventure Combo pairs a 1/1.3-inch low-light CMOS sensor with 4K/120fps 10-bit D-Log M recording, magnetic quick-release mounting, 18m waterproofing, RockSteady 3.0, 3x Extreme Batteries, battery case, and a 1.5m extension rod.',
    shortDescription: '1/1.3" CMOS, 4K/120fps, 10-bit D-Log M, 18m waterproof, 3x batteries',
    specs: {
      Sensor: '1/1.3-inch CMOS',
      Video: '4K/120fps, 155-degree FOV, 10-bit D-Log M',
      Stabilization: 'RockSteady 3.0, 360 HorizonSteady',
      Waterproof: '18m without housing',
      Battery: '3x Extreme Batteries + Multifunctional Battery Case'
    },
    variants: [
      { id: 'adventure-combo-black', label: 'Adventure Combo - Black', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['dji', 'osmo-action-4', 'action-camera', '4k', 'waterproof'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.52kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-09-10'
  }),

  makeProduct({
    id: 'zgv-078',
    name: 'DJI Osmo Pocket 4',
    slug: 'dji-osmo-pocket-4',
    category: 'cameras',
    brand: 'DJI',
    price: 8200,
    originalPrice: 8200,
    discount: 0,
    rating: 4.9,
    reviewCount: 228,
    stock: 9,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/dji/dji-osmo-pocket-4-1.jpeg',
      'assets/products/dji/dji-osmo-pocket-4-2.jpeg',
      'assets/products/dji/dji-osmo-pocket-4-3.jpeg'
    ],
    thumbnail: 'assets/products/dji/dji-osmo-pocket-4-1.jpeg',
    description: 'DJI Osmo Pocket 4 delivers 3-axis stabilized cinematic video from a 1-inch CMOS sensor with 14 stops of dynamic range, 4K/240fps slow motion, 2x lossless zoom, 107GB built-in storage, OsmoAudio 4-channel support, and a rotating 1000-nit OLED touchscreen.',
    shortDescription: '1-inch CMOS, 4K/240fps, 3-axis gimbal, 107GB storage, ActiveTrack',
    specs: {
      Sensor: '1-inch CMOS, 20mm f/2.0 lens, 14 stops dynamic range',
      Video: 'Up to 4K/240fps, 10-bit D-Log M, 2x lossless zoom',
      Stabilization: '3-axis mechanical gimbal',
      Screen: '1.3-inch rotating OLED (1000 nits)',
      Storage: '107GB built-in',
      Battery: '1545mAh (up to 240 min)'
    },
    variants: [
      { id: 'standard', label: 'Standard Combo', type: 'edition', available: true, priceModifier: 0 },
      { id: 'creator-combo', label: 'Creator Combo (with DJI Mic)', type: 'edition', available: true, priceModifier: 1800 }
    ],
    tags: ['dji', 'osmo-pocket-4', 'gimbal', 'vlog', '4k', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.25kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-05'
  }),

  makeProduct({
    id: 'zgv-079',
    name: 'DJI Osmo Pocket 3',
    slug: 'dji-osmo-pocket-3',
    category: 'cameras',
    brand: 'DJI',
    price: 5400,
    originalPrice: 5400,
    discount: 0,
    rating: 4.9,
    reviewCount: 1640,
    stock: 16,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/dji/dji-osmo-pocket-3.jpeg'],
    thumbnail: 'assets/products/dji/dji-osmo-pocket-3.jpeg',
    description: 'DJI Osmo Pocket 3 packs a 1-inch CMOS sensor, 3-axis mechanical gimbal, 2-inch rotatable touchscreen for horizontal or vertical shooting, 4K/120fps 10-bit D-Log M video, ActiveTrack 6.0, and direct DJI Mic 2 compatibility into a 179g pocket body.',
    shortDescription: '1-inch CMOS, 4K/120fps, 2" rotating screen, ActiveTrack 6.0',
    specs: {
      Sensor: '1-inch CMOS, 20mm f/2.0',
      Video: '4K/120fps, 10-bit D-Log M & HLG',
      Stabilization: '3-axis mechanical gimbal',
      Screen: '2-inch rotatable OLED touchscreen',
      Battery: 'Up to 166 min, 80% fast charge in 16 min',
      Weight: '179g'
    },
    variants: [
      { id: 'standard', label: 'Standard', type: 'edition', available: true, priceModifier: 0 },
      { id: 'creator-combo', label: 'Creator Combo (DJI Mic 2)', type: 'edition', available: true, priceModifier: 1100 }
    ],
    tags: ['dji', 'osmo-pocket-3', 'gimbal', 'vlog', '4k'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.24kg' },
    warranty: '1 Year DJI Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-10-10'
  }),

  makeProduct({
    id: 'zgv-080',
    name: 'DJI Osmo Pro / RAW Handheld Gimbal',
    slug: 'dji-osmo-pro-raw-gimbal',
    category: 'cameras',
    brand: 'DJI',
    price: 9500,
    originalPrice: 9500,
    discount: 0,
    rating: 4.6,
    reviewCount: 148,
    stock: 3,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/dji/dji-osmo-pro-raw.jpeg'],
    thumbnail: 'assets/products/dji/dji-osmo-pro-raw.jpeg',
    description: 'DJI Osmo Pro / RAW (Pre-Owned / Certified) pairs a 3-axis handheld gimbal handle with a Micro Four Thirds Zenmuse X5 / X5R cinema camera for 4K CinemaDNG RAW or 4K H.264 production with interchangeable MFT lenses.',
    shortDescription: 'Micro Four Thirds Zenmuse X5/X5R 4K cinema gimbal (Certified)',
    specs: {
      Sensor: 'Micro Four Thirds (16MP Zenmuse X5 / X5R)',
      Video: 'DCI 4K/24p, UHD 4K/30p (CinemaDNG RAW on RAW edition)',
      'Lens Mount': 'Interchangeable Micro Four Thirds',
      Stabilization: '3-axis handheld gimbal',
      Condition: 'Pre-Owned / Certified'
    },
    variants: [
      { id: 'osmo-pro', label: 'Osmo Pro (Zenmuse X5)', type: 'edition', available: true, priceModifier: 0 },
      { id: 'osmo-raw', label: 'Osmo RAW (Zenmuse X5R)', type: 'edition', available: true, priceModifier: 4500 }
    ],
    tags: ['dji', 'osmo-pro', 'osmo-raw', 'gimbal', 'cinema'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.95kg' },
    warranty: '6-Month Seller Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-04-20'
  }),

  makeProduct({
    id: 'zgv-081',
    name: 'HUAWEI Mate XT ULTIMATE DESIGN',
    slug: 'huawei-mate-xt-ultimate-design',
    category: 'smartphones',
    brand: 'Huawei',
    price: 32000,
    originalPrice: 32000,
    discount: 0,
    rating: 4.9,
    reviewCount: 168,
    stock: 4,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/huawei/huawei-mate-xt-ultimate.jpeg'],
    thumbnail: 'assets/products/huawei/huawei-mate-xt-ultimate.jpeg',
    description: 'HUAWEI Mate XT ULTIMATE DESIGN is a commercial tri-fold smartphone expanding to a 10.2-inch 3K 120Hz LTPO OLED display, featuring a 50MP variable-aperture XMAGE main camera, 5.5x periscope telephoto, 16GB RAM, and a 5600mAh silicon-carbon battery with 66W wired and 50W wireless charging.',
    shortDescription: '10.2" 3K tri-fold OLED, 16GB RAM, 50MP XMAGE camera, 66W SuperCharge',
    specs: {
      Display: '10.2-inch 3K LTPO OLED 120Hz (6.4" folded)',
      Processor: 'Kirin 9010 (7nm)',
      'Memory & Storage': '16GB RAM, 256GB / 512GB / 1TB',
      'Rear Camera': '50MP f/1.4-f/4.0 OIS + 12MP 5.5x Periscope + 12MP Ultra-Wide',
      'Front Camera': '8MP',
      Battery: '5600mAh, 66W wired + 50W wireless charging',
      'Operating System': 'HarmonyOS / EMUI'
    },
    variants: [
      { id: 'red-512gb', label: 'Red / 16GB / 512GB', type: 'edition', available: true, priceModifier: 0 },
      { id: 'black-512gb', label: 'Black / 16GB / 512GB', type: 'edition', available: true, priceModifier: 0 },
      { id: '1tb', label: '16GB / 1TB', type: 'storage', available: true, priceModifier: 4000 }
    ],
    tags: ['huawei', 'mate-xt', 'foldable', 'tri-fold', 'flagship', 'smartphone', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.298kg' },
    warranty: '1 Year Huawei Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-10-15'
  }),

  makeProduct({
    id: 'zgv-082',
    name: 'HUAWEI nova 14i',
    slug: 'huawei-nova-14i',
    category: 'smartphones',
    brand: 'Huawei',
    price: 2950,
    originalPrice: 2950,
    discount: 0,
    rating: 4.6,
    reviewCount: 310,
    stock: 20,
    isNew: true,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/huawei/huawei-nova-14i.jpeg'],
    thumbnail: 'assets/products/huawei/huawei-nova-14i.jpeg',
    description: 'HUAWEI nova 14i pairs a large 6.95-inch FHD+ 90Hz display with a massive 7000mAh battery, 22.5W Huawei SuperCharge, 50MP AI main camera, Snapdragon 680 processor, and dual stereo speakers.',
    shortDescription: '6.95" FHD+ 90Hz, 7000mAh battery, 50MP camera, Snapdragon 680',
    specs: {
      Display: '6.95-inch FHD+ 90Hz (1080 x 2376)',
      Processor: 'Qualcomm Snapdragon 680 (6nm)',
      'Memory & Storage': '8GB RAM, 128GB / 256GB',
      'Rear Camera': '50MP f/1.8 PDAF + depth sensor',
      'Front Camera': '8MP',
      Battery: '7000mAh, 22.5W Huawei SuperCharge',
      'Operating System': 'EMUI 14.2'
    },
    variants: [
      { id: 'black-128gb', label: 'Black / 8GB / 128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: 'black-256gb', label: 'Black / 8GB / 256GB', type: 'storage', available: true, priceModifier: 350 }
    ],
    tags: ['huawei', 'nova-14i', 'smartphone', '7000mah', 'battery'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.216kg' },
    warranty: '1 Year Huawei Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-11-01'
  }),

  makeProduct({
    id: 'zgv-083',
    name: 'HUAWEI Nova Y74',
    slug: 'huawei-nova-y74',
    category: 'smartphones',
    brand: 'Huawei',
    price: 2899,
    originalPrice: 2899,
    discount: 0,
    rating: 4.6,
    reviewCount: 245,
    stock: 22,
    isNew: true,
    isFeatured: false,
    isBestSeller: true,
    images: [
      'assets/products/huawei/huawei-nova-y74-1.jpeg',
      'assets/products/huawei/huawei-nova-y74-2.jpeg'
    ],
    thumbnail: 'assets/products/huawei/huawei-nova-y74-1.jpeg',
    description: 'HUAWEI Nova Y74 features a 6620mAh silicon-carbon battery with 40W fast charging, 6.67-inch 90Hz display, 8GB RAM, 256GB storage, 50MP PDAF camera, and 1.8m drop-resistant durability.',
    shortDescription: '8GB/256GB, 6620mAh battery, 40W fast charge, 50MP camera',
    specs: {
      Display: '6.67-inch IPS LCD, 90Hz',
      'Memory & Storage': '8GB RAM, 256GB Storage',
      'Rear Camera': '50MP f/1.8 PDAF',
      'Front Camera': '8MP f/2.0',
      Battery: '6620mAh Si/C, 40W wired + 5W reverse charging',
      Durability: 'Drop resistant up to 1.8m',
      'Operating System': 'EMUI'
    },
    variants: [
      { id: 'black-256gb', label: 'Black / 8GB / 256GB', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue-256gb', label: 'Blue / 8GB / 256GB', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['huawei', 'nova-y74', 'smartphone', '256gb', 'battery'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.210kg' },
    warranty: '1 Year Huawei Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-11-18'
  }),

  makeProduct({
    id: 'zgv-084',
    name: 'HUAWEI Nova 16S',
    slug: 'huawei-nova-16s',
    category: 'smartphones',
    brand: 'Huawei',
    price: 6699,
    originalPrice: 6699,
    discount: 0,
    rating: 4.8,
    reviewCount: 194,
    stock: 12,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/huawei/huawei-nova-16s.jpeg'],
    thumbnail: 'assets/products/huawei/huawei-nova-16s.jpeg',
    description: 'HUAWEI Nova 16S combines a 6.68-inch 120Hz OLED display, Kirin 8020 5G chipset, dual 50MP Ultra Vision + 50MP 3.3x RYYB periscope telephoto rear cameras, 50MP 4K selfie camera, 12GB/256GB memory, IP65 rating, and a 7000mAh battery with 100W SuperCharge Turbo.',
    shortDescription: '6.68" 120Hz OLED, 12GB/256GB, 50MP 3.3x telephoto, 7000mAh 100W',
    specs: {
      Display: '6.68-inch OLED, 120Hz, 2800 x 1280',
      Processor: 'HiSilicon Kirin 8020 (5G)',
      'Memory & Storage': '12GB RAM, 256GB Storage',
      'Rear Camera': '50MP Ultra Vision + 50MP 3.3x RYYB Periscope Telephoto OIS',
      'Front Camera': '50MP Ultra Portrait (4K)',
      Battery: '7000mAh, 100W HUAWEI SuperCharge Turbo',
      Connectivity: '5G, Wi-Fi 7, Bluetooth 6.0, NFC, IP65',
      'Operating System': 'EMUI 16.0'
    },
    variants: [
      { id: 'crystal-12-256', label: 'Crystal / 12GB / 256GB', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['huawei', 'nova-16s', '5g', 'oled', '100w', 'smartphone', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.199kg' },
    warranty: '1 Year Huawei Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-12'
  }),

  makeProduct({
    id: 'zgv-085',
    name: 'LG OLED evo G4 Series 65" 4K Smart TV',
    slug: 'lg-oled-evo-g4-65-4k-tv',
    category: 'tvs',
    brand: 'LG',
    price: 20500,
    originalPrice: 20500,
    discount: 0,
    rating: 4.9,
    reviewCount: 428,
    stock: 5,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/lg/lg-oled-g4-65.jpeg'],
    thumbnail: 'assets/products/lg/lg-oled-g4-65.jpeg',
    description: 'LG OLED evo G4 65-inch 4K Smart TV delivers Brightness Booster Max with Micro Lens Array technology, the Alpha 11 AI Processor 4K, 144Hz native refresh rate, Dolby Vision, 4.2ch 60W Dolby Atmos audio, and a flush One-Wall design.',
    shortDescription: '65" 4K OLED evo, Alpha 11 AI, 144Hz, Brightness Booster Max, webOS',
    specs: {
      Display: '65-inch 4K OLED evo (3840 x 2160), Brightness Booster Max',
      Processor: 'Alpha 11 AI Processor 4K',
      'Refresh Rate': '144Hz Native (G-Sync, FreeSync Premium, VRR)',
      HDR: 'Dolby Vision, HDR10, HLG',
      Audio: '4.2ch 60W with Dolby Atmos',
      'Smart Platform': 'LG webOS with ThinQ AI'
    },
    variants: [
      { id: '65-inch', label: '65-inch', type: 'size', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'oled', 'g4', 'tv', '4k', '144hz', 'smart-tv', 'new'],
    shipping: { free: true, estimatedDays: '2-5 business days', weight: '24.5kg' },
    warranty: '2 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-08-15'
  }),

  makeProduct({
    id: 'zgv-086',
    name: 'LG OLED evo C4 55" 4K 144Hz Smart TV',
    slug: 'lg-oled-evo-c4-55-4k-tv',
    category: 'tvs',
    brand: 'LG',
    price: 16500,
    originalPrice: 16500,
    discount: 0,
    rating: 4.9,
    reviewCount: 615,
    stock: 7,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/lg/lg-oled-c4-55.jpeg'],
    thumbnail: 'assets/products/lg/lg-oled-c4-55.jpeg',
    description: 'LG OLED evo C4 55-inch 4K Smart TV pairs self-lit OLED pixels with the Alpha 9 AI Processor Gen-7, 144Hz Game Mode with 0.1ms response time, 4x HDMI 2.1 ports, Dolby Vision, Dolby Atmos, and webOS 24 with Magic Remote.',
    shortDescription: '55" 4K OLED evo, Alpha 9 Gen-7, 144Hz, 4x HDMI 2.1, Dolby Vision',
    specs: {
      Display: '55-inch 4K OLED evo (3840 x 2160)',
      Processor: 'Alpha 9 AI Processor 4K Gen-7',
      'Refresh Rate': '120Hz Native / 144Hz Game Mode (0.1ms)',
      Ports: '4x HDMI 2.1 (eARC, VRR, ALLM), 3x USB',
      Audio: '2.2ch 40W with Dolby Atmos',
      'Smart Platform': 'webOS 24 with LG Magic Remote'
    },
    variants: [
      { id: '55-inch', label: '55-inch', type: 'size', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'oled', 'c4', 'tv', '4k', '144hz', 'gaming-tv'],
    shipping: { free: true, estimatedDays: '2-5 business days', weight: '16.0kg' },
    warranty: '2 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-07-20'
  }),

  makeProduct({
    id: 'zgv-087',
    name: 'LG 65" 4K UHD AI Smart TV (65UN85C)',
    slug: 'lg-65-4k-uhd-ai-smart-tv',
    category: 'tvs',
    brand: 'LG',
    price: 11500,
    originalPrice: 11500,
    discount: 0,
    rating: 4.6,
    reviewCount: 289,
    stock: 9,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/lg/lg-uhd-65un85c.jpeg'],
    thumbnail: 'assets/products/lg/lg-uhd-65un85c.jpeg',
    description: 'LG 65-inch 4K Ultra HD AI Smart TV delivers crisp 4K resolution with AI Picture & Sound upscaling, HDR10 and HLG support, webOS smart apps, built-in Wi-Fi and Bluetooth, and a sleek narrow-bezel design.',
    shortDescription: '65" 4K UHD LED, AI Upscaling, HDR10, webOS Smart TV',
    specs: {
      Display: '65-inch 4K Ultra HD (3840 x 2160)',
      HDR: 'HDR10, HLG',
      'Smart Platform': 'LG webOS ThinQ AI',
      Connectivity: 'HDMI, USB, Wi-Fi, Bluetooth',
      Audio: 'AI Sound Pro, 20W Stereo'
    },
    variants: [
      { id: '65-inch', label: '65-inch', type: 'size', available: true, priceModifier: 0 }
    ],
    tags: ['lg', '4k', 'smart-tv', 'uhd', '65-inch'],
    shipping: { free: true, estimatedDays: '2-5 business days', weight: '21.5kg' },
    warranty: '2 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-11-10'
  }),

  makeProduct({
    id: 'zgv-088',
    name: 'LG CineBeam Q HU710PB 4K Laser Mini Projector',
    slug: 'lg-cinebeam-q-hu710pb-4k-projector',
    category: 'tvs',
    brand: 'LG',
    price: 15800,
    originalPrice: 15800,
    discount: 0,
    rating: 4.8,
    reviewCount: 174,
    stock: 6,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/lg/lg-cinebeam-q-hu710pb.jpeg'],
    thumbnail: 'assets/products/lg/lg-cinebeam-q-hu710pb.jpeg',
    description: 'LG CineBeam Q (HU710PB) is a compact 4K UHD RGB laser projector projecting 50 to 120 inches with 500 ANSI lumens, 450,000:1 contrast ratio, webOS streaming apps, AirPlay 2, Auto Focus/Keystone, and a 360-degree rotating handle stand.',
    shortDescription: '4K UHD RGB Laser, 50-120" screen, 450,000:1 contrast, webOS, AirPlay 2',
    specs: {
      Resolution: '4K UHD (3840 x 2160)',
      'Light Source': '3-Channel RGB Laser (20,000 hrs), 500 ANSI Lumens',
      'Screen Size': '50 to 120 inches (1.2:1 throw ratio)',
      Contrast: '450,000:1',
      'Smart Platform': 'LG webOS (Netflix, YouTube, Prime Video, AirPlay 2)',
      Ports: '1x HDMI eARC, 1x USB-C (data & power)',
      Weight: '1.49kg'
    },
    variants: [
      { id: 'standard', label: 'HU710PB Silver/Black', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'cinebeam', 'projector', '4k', 'laser', 'portable', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '1.65kg' },
    warranty: '1 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-09-01'
  }),

  makeProduct({
    id: 'zgv-089',
    name: 'LG SC9S 3.1.3ch Dolby Atmos Soundbar',
    slug: 'lg-sc9s-313ch-dolby-atmos-soundbar',
    category: 'speakers',
    brand: 'LG',
    price: 7800,
    originalPrice: 7800,
    discount: 0,
    rating: 4.8,
    reviewCount: 236,
    stock: 8,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/lg/lg-sc9s-soundbar.jpeg'],
    thumbnail: 'assets/products/lg/lg-sc9s-soundbar.jpeg',
    description: 'LG SC9S 3.1.3-channel 400W soundbar with wireless subwoofer delivers triple up-firing channels, Dolby Atmos, DTS:X, IMAX Enhanced, WOW Orchestra, and an included synergy bracket built to mount seamlessly under LG OLED C-series TVs.',
    shortDescription: '3.1.3ch 400W, Dolby Atmos, DTS:X, IMAX Enhanced, OLED C synergy bracket',
    specs: {
      Channels: '3.1.3ch with Wireless Subwoofer',
      Power: '400W Total Output',
      Audio: 'Dolby Atmos, DTS:X, IMAX Enhanced, Hi-Res Audio',
      Features: 'WOW Orchestra, WOW Interface, LG OLED C Synergy Bracket',
      Connectivity: 'HDMI eARC/In, Optical, USB, Wi-Fi, Bluetooth'
    },
    variants: [
      { id: 'black', label: 'Matte Black', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'soundbar', 'dolby-atmos', 'sc9s', 'speaker', 'home-theater'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '10.2kg' },
    warranty: '1 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-10-05'
  }),

  makeProduct({
    id: 'zgv-090',
    name: 'LG S65TR 5.1ch Soundbar System',
    slug: 'lg-s65tr-51ch-soundbar-system',
    category: 'speakers',
    brand: 'LG',
    price: 3600,
    originalPrice: 3600,
    discount: 0,
    rating: 4.7,
    reviewCount: 412,
    stock: 12,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/lg/lg-s65tr-soundbar.jpeg'],
    thumbnail: 'assets/products/lg/lg-s65tr-soundbar.jpeg',
    description: 'LG S65TR 5.1-channel 600W home theater soundbar system includes a wireless subwoofer and two wireless rear surround speakers, featuring AI Sound Pro, Clear Voice Pro, Dolby Digital, DTS Digital Surround, and Bluetooth 5.3.',
    shortDescription: '5.1ch 600W, wireless subwoofer + rear speakers, AI Sound Pro',
    specs: {
      Channels: '5.1ch (Soundbar + Wireless Subwoofer + 2x Wireless Rear Speakers)',
      Power: '600W Total Output',
      Audio: 'Dolby Digital, DTS Digital Surround, AI Sound Pro, Clear Voice Pro',
      Connectivity: 'HDMI ARC, Optical, USB, Bluetooth 5.3'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'soundbar', 's65tr', '5.1', 'surround', 'speaker'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '9.8kg' },
    warranty: '1 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-09-18'
  }),

  makeProduct({
    id: 'zgv-091',
    name: 'LG UltraGear 27GS60F-B 27" 180Hz Gaming Monitor',
    slug: 'lg-ultragear-27gs60f-27-180hz-monitor',
    category: 'monitors',
    brand: 'LG',
    price: 3400,
    originalPrice: 3400,
    discount: 0,
    rating: 4.7,
    reviewCount: 340,
    stock: 11,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/lg/lg-ultragear-27gs60f.jpeg'],
    thumbnail: 'assets/products/lg/lg-ultragear-27gs60f.jpeg',
    description: 'LG UltraGear 27GS60F-B 27-inch Full HD IPS gaming monitor delivers a 180Hz refresh rate, 1ms (GtG) response time, sRGB 99% color coverage, HDR10, NVIDIA G-Sync compatibility, and AMD FreeSync.',
    shortDescription: '27" FHD IPS, 180Hz, 1ms GtG, G-Sync & FreeSync, HDR10',
    specs: {
      Display: '27-inch IPS Full HD (1920 x 1080), sRGB 99%',
      'Refresh Rate': '180Hz',
      'Response Time': '1ms (GtG)',
      Sync: 'NVIDIA G-Sync Compatible, AMD FreeSync',
      Ports: 'HDMI 2.0, DisplayPort 1.4, Headphone Out'
    },
    variants: [
      { id: '27-fhd-180hz', label: '27" FHD 180Hz', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'ultragear', 'monitor', 'gaming', '180hz', 'ips'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '5.9kg' },
    warranty: '1 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-11-25'
  }),

  makeProduct({
    id: 'zgv-092',
    name: 'LG UltraGear 27GR83Q-B 27" QHD 240Hz Gaming Monitor',
    slug: 'lg-ultragear-27gr83q-27-qhd-240hz-monitor',
    category: 'monitors',
    brand: 'LG',
    price: 4800,
    originalPrice: 4800,
    discount: 0,
    rating: 4.9,
    reviewCount: 504,
    stock: 9,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/lg/lg-ultragear-27gr83q.jpeg'],
    thumbnail: 'assets/products/lg/lg-ultragear-27gr83q.jpeg',
    description: 'LG UltraGear 27GR83Q-B 27-inch QHD (2560x1440) IPS gaming monitor features a 240Hz refresh rate, 1ms (GtG) response time, VESA DisplayHDR 400, DCI-P3 95% color gamut, 2x HDMI 2.1 ports, USB hub, and a height/tilt/pivot ergonomic stand.',
    shortDescription: '27" QHD 1440p IPS, 240Hz, 1ms GtG, 2x HDMI 2.1, DisplayHDR 400',
    specs: {
      Display: '27-inch IPS QHD (2560 x 1440), DCI-P3 95%, DisplayHDR 400',
      'Refresh Rate': '240Hz',
      'Response Time': '1ms (GtG)',
      Sync: 'NVIDIA G-Sync Compatible, AMD FreeSync Premium',
      Ports: '2x HDMI 2.1, 1x DisplayPort 1.4, USB 3.0 Hub, 4-pole Audio',
      Stand: 'Height, Tilt, Pivot adjustable'
    },
    variants: [
      { id: '27-qhd-240hz', label: '27" QHD 240Hz', type: 'edition', available: true, priceModifier: 0 }
    ],
    tags: ['lg', 'ultragear', 'monitor', 'gaming', '240hz', 'qhd', 'hdmi-2.1', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '6.8kg' },
    warranty: '1 Year LG Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-06-10'
  }),

  makeProduct({
    id: 'zgv-093',
    name: 'Samsung Galaxy S25 Ultra',
    slug: 'samsung-galaxy-s25-ultra',
    category: 'smartphones',
    brand: 'Samsung',
    price: 17500,
    originalPrice: 17500,
    discount: 0,
    rating: 4.9,
    reviewCount: 742,
    stock: 10,
    isNew: true,
    isFeatured: true,
    isBestSeller: true,
    images: ['assets/products/samsung/samsung-galaxy-s25-ultra.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-galaxy-s25-ultra.jpeg',
    description: 'Samsung Galaxy S25 Ultra features a 6.9-inch QHD+ Dynamic AMOLED 2X 120Hz display with Gorilla Armor, Snapdragon 8 Elite for Galaxy, a 200MP quad camera system with 5x periscope zoom, built-in S Pen, Galaxy AI, and a 5000mAh battery.',
    shortDescription: '6.9" QHD+ AMOLED 120Hz, 200MP quad camera, S Pen, Snapdragon 8 Elite',
    specs: {
      Display: '6.9-inch QHD+ Dynamic AMOLED 2X, 120Hz',
      Processor: 'Qualcomm Snapdragon 8 Elite for Galaxy',
      'Memory & Storage': '12GB RAM, 256GB / 512GB / 1TB',
      'Rear Camera': '200MP OIS + 50MP 5x Periscope + 10MP 3x Telephoto + 50MP Ultra-Wide',
      Battery: '5000mAh, 45W fast charging',
      Features: 'Built-in S Pen, Galaxy AI, IP68'
    },
    variants: [
      { id: 'titanium-black-512', label: 'Titanium Black / 512GB', type: 'edition', available: true, priceModifier: 0 },
      { id: 'titanium-gray-512', label: 'Titanium Gray / 512GB', type: 'edition', available: true, priceModifier: 0 },
      { id: 'titanium-silverblue-256', label: 'Titanium Silverblue / 256GB', type: 'edition', available: true, priceModifier: -1200 }
    ],
    tags: ['samsung', 'galaxy-s25-ultra', 'smartphone', '200mp', 's-pen', '5g', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.218kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-02-15'
  }),

  makeProduct({
    id: 'zgv-094',
    name: 'Samsung Galaxy S25 5G',
    slug: 'samsung-galaxy-s25-5g',
    category: 'smartphones',
    brand: 'Samsung',
    price: 12500,
    originalPrice: 12500,
    discount: 0,
    rating: 4.8,
    reviewCount: 418,
    stock: 14,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/samsung/samsung-galaxy-s25.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-galaxy-s25.jpeg',
    description: 'Samsung Galaxy S25 5G packs flagship Snapdragon 8 Elite power into a sleek 6.2-inch 120Hz Dynamic LTPO AMOLED 2X display with 12GB RAM, 256GB storage, a 50MP triple camera with 3x optical zoom, and Galaxy AI on One UI 7.',
    shortDescription: '6.2" 120Hz AMOLED, Snapdragon 8 Elite, 12GB/256GB, 50MP triple camera',
    specs: {
      Display: '6.2-inch FHD+ Dynamic LTPO AMOLED 2X, 120Hz',
      Processor: 'Qualcomm Snapdragon 8 Elite (3nm)',
      'Memory & Storage': '12GB RAM, 128GB / 256GB UFS 4.0',
      'Rear Camera': '50MP OIS + 10MP 3x Telephoto + 12MP Ultra-Wide',
      Battery: '4000mAh',
      'Operating System': 'Android 15, One UI 7'
    },
    variants: [
      { id: 'silver-shadow-256', label: 'Silver Shadow / 256GB', type: 'color', available: true, priceModifier: 0 },
      { id: 'navy-256', label: 'Navy / 256GB', type: 'color', available: true, priceModifier: 0 },
      { id: 'icyblue-128', label: 'Icyblue / 128GB', type: 'color', available: true, priceModifier: -800 }
    ],
    tags: ['samsung', 'galaxy-s25', '5g', 'smartphone', 'galaxy-ai', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.162kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-02-15'
  }),

  makeProduct({
    id: 'zgv-095',
    name: 'Samsung Galaxy Z Flip 6',
    slug: 'samsung-galaxy-z-flip-6',
    category: 'smartphones',
    brand: 'Samsung',
    price: 12200,
    originalPrice: 12200,
    discount: 0,
    rating: 4.8,
    reviewCount: 536,
    stock: 11,
    isNew: false,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/samsung/samsung-z-flip-6-mint.jpeg',
      'assets/products/samsung/samsung-z-flip-6-black.jpeg',
      'assets/products/samsung/samsung-z-flip-6-blue.jpeg',
      'assets/products/samsung/samsung-z-flip-6-colors.jpeg'
    ],
    thumbnail: 'assets/products/samsung/samsung-z-flip-6-mint.jpeg',
    description: 'Samsung Galaxy Z Flip 6 folds into your pocket and opens to a 6.7-inch 120Hz Dynamic AMOLED 2X display, paired with a 3.4-inch FlexWindow cover screen, 50MP FlexCam, Snapdragon 8 Gen 3, 12GB RAM, and IP48 durability across multiple color finishes.',
    shortDescription: 'Foldable 6.7" 120Hz AMOLED, 50MP FlexCam, 12GB RAM, multiple colors',
    specs: {
      Display: '6.7-inch Dynamic AMOLED 2X 120Hz + 3.4-inch Super AMOLED Cover',
      Processor: 'Snapdragon 8 Gen 3 for Galaxy',
      'Memory & Storage': '12GB RAM, 256GB / 512GB',
      'Rear Camera': '50MP OIS + 12MP Ultra-Wide',
      Battery: '4000mAh, 25W wired + 15W wireless',
      Durability: 'Armor Aluminum, IP48 water resistance'
    },
    variants: [
      { id: 'mint', label: 'Mint', type: 'color', available: true, priceModifier: 0 },
      { id: 'crafted-black', label: 'Crafted Black', type: 'color', available: true, priceModifier: 0 },
      { id: 'blue', label: 'Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'yellow', label: 'Yellow', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver-shadow', label: 'Silver Shadow', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '512gb', label: '512GB', type: 'storage', available: true, priceModifier: 1000 }
    ],
    tags: ['samsung', 'z-flip-6', 'foldable', 'smartphone', '5g', 'flexcam'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.187kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-08-20'
  }),

  makeProduct({
    id: 'zgv-096',
    name: 'Samsung Galaxy A55 5G',
    slug: 'samsung-galaxy-a55-5g',
    category: 'smartphones',
    brand: 'Samsung',
    price: 6200,
    originalPrice: 6200,
    discount: 0,
    rating: 4.7,
    reviewCount: 892,
    stock: 18,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/samsung/samsung-galaxy-a55.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-galaxy-a55.jpeg',
    description: 'Samsung Galaxy A55 5G combines a metal frame and Gorilla Glass Victus+ with a 6.6-inch 120Hz Super AMOLED display, Exynos 1480 processor, 50MP OIS triple camera, 32MP selfie camera, IP67 rating, and a 5000mAh battery.',
    shortDescription: '6.6" 120Hz Super AMOLED, 50MP OIS camera, metal frame, IP67',
    specs: {
      Display: '6.6-inch FHD+ Super AMOLED, 120Hz',
      Processor: 'Exynos 1480 (4nm)',
      'Memory & Storage': '8GB RAM, 128GB / 256GB (microSD)',
      'Rear Camera': '50MP OIS + 12MP Ultra-Wide + 5MP Macro',
      Battery: '5000mAh, 25W fast charging',
      Durability: 'IP67 water and dust resistance'
    },
    variants: [
      { id: 'awesome-iceblue', label: 'Awesome Iceblue', type: 'color', available: true, priceModifier: 0 },
      { id: 'awesome-navy', label: 'Awesome Navy', type: 'color', available: true, priceModifier: 0 },
      { id: 'awesome-lilac', label: 'Awesome Lilac', type: 'color', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 500 }
    ],
    tags: ['samsung', 'galaxy-a55', '5g', 'smartphone', 'amoled'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.213kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-06-15'
  }),

  makeProduct({
    id: 'zgv-097',
    name: 'Samsung Galaxy A35 5G',
    slug: 'samsung-galaxy-a35-5g',
    category: 'smartphones',
    brand: 'Samsung',
    price: 4800,
    originalPrice: 4800,
    discount: 0,
    rating: 4.6,
    reviewCount: 645,
    stock: 22,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: ['assets/products/samsung/samsung-galaxy-a35.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-galaxy-a35.jpeg',
    description: 'Samsung Galaxy A35 5G features a 6.6-inch 120Hz Super AMOLED display, 50MP OIS main camera, 8GB RAM, 256GB expandable storage, IP67 water resistance, Knox Vault security, and a 5000mAh battery.',
    shortDescription: '6.6" 120Hz Super AMOLED, 50MP OIS, 8GB/256GB, IP67',
    specs: {
      Display: '6.6-inch FHD+ Super AMOLED, 120Hz',
      Processor: 'Exynos 1380 (5nm)',
      'Memory & Storage': '8GB RAM, 128GB / 256GB (microSD)',
      'Rear Camera': '50MP OIS + 8MP Ultra-Wide + 5MP Macro',
      Battery: '5000mAh, 25W fast charging',
      Durability: 'IP67 water and dust resistance'
    },
    variants: [
      { id: 'awesome-navy', label: 'Awesome Navy', type: 'color', available: true, priceModifier: 0 },
      { id: 'awesome-iceblue', label: 'Awesome Iceblue', type: 'color', available: true, priceModifier: 0 },
      { id: 'awesome-lilac', label: 'Awesome Lilac', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'galaxy-a35', '5g', 'smartphone', 'amoled'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.209kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-05-20'
  }),

  makeProduct({
    id: 'zgv-098',
    name: 'Samsung Galaxy Tab S10 Ultra',
    slug: 'samsung-galaxy-tab-s10-ultra',
    category: 'tablets',
    brand: 'Samsung',
    price: 20500,
    originalPrice: 20500,
    discount: 0,
    rating: 4.9,
    reviewCount: 312,
    stock: 6,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: [
      'assets/products/samsung/samsung-tab-s10-ultra-1.jpeg',
      'assets/products/samsung/samsung-tab-s10-ultra-2.jpeg'
    ],
    thumbnail: 'assets/products/samsung/samsung-tab-s10-ultra-1.jpeg',
    description: 'Samsung Galaxy Tab S10 Ultra is an ultra-thin 14.6-inch Dynamic AMOLED 2X anti-reflective tablet powered by MediaTek Dimensity 9300+, featuring an included S Pen, Galaxy AI, IP68 protection, quad AKG speakers, and an 11,200mAh battery.',
    shortDescription: '14.6" Dynamic AMOLED 2X 120Hz, S Pen included, IP68, 11,200mAh',
    specs: {
      Display: '14.6-inch Dynamic AMOLED 2X, 120Hz, Anti-Reflective',
      Processor: 'MediaTek Dimensity 9300+',
      'Memory & Storage': '12GB RAM, 256GB / 512GB (microSD)',
      Battery: '11,200mAh, 45W fast charging',
      Durability: 'IP68 Armor Aluminum (Tablet & S Pen)',
      Included: 'S Pen in the box'
    },
    variants: [
      { id: 'moonstone-gray-256', label: 'Moonstone Gray / 256GB', type: 'edition', available: true, priceModifier: 0 },
      { id: 'platinum-silver-512', label: 'Platinum Silver / 512GB', type: 'edition', available: true, priceModifier: 2200 }
    ],
    tags: ['samsung', 'tab-s10-ultra', 'tablet', 's-pen', 'amoled', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.718kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-03-10'
  }),

  makeProduct({
    id: 'zgv-099',
    name: 'Samsung Galaxy Watch Ultra (47mm LTE)',
    slug: 'samsung-galaxy-watch-ultra-47mm',
    category: 'smartwatches',
    brand: 'Samsung',
    price: 8500,
    originalPrice: 8500,
    discount: 0,
    rating: 4.8,
    reviewCount: 468,
    stock: 9,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/samsung/samsung-galaxy-watch-ultra.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-galaxy-watch-ultra.jpeg',
    description: 'Samsung Galaxy Watch Ultra 47mm LTE pairs a Grade 4 Titanium cushion case and Sapphire Crystal glass with 10ATM waterproofing, dual-frequency GPS, Galaxy AI Energy Score, Quick Button siren, and up to 100 hours battery life.',
    shortDescription: '47mm Titanium LTE, 10ATM, Dual-Frequency GPS, up to 100h battery',
    specs: {
      Case: '47mm Grade 4 Titanium, Sapphire Crystal',
      Waterproof: '10ATM + IP68 (MIL-STD-810H)',
      Connectivity: 'LTE, Dual-Frequency L1+L5 GPS, Bluetooth 5.3',
      Sensors: 'BioActive Sensor, ECG, Body Composition, Skin Temp',
      Battery: '590mAh (up to 100 hours Power Saving)'
    },
    variants: [
      { id: 'titanium-gray', label: 'Titanium Gray', type: 'color', available: true, priceModifier: 0 },
      { id: 'titanium-silver', label: 'Titanium Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'titanium-white', label: 'Titanium White', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'galaxy-watch-ultra', 'smartwatch', 'titanium', 'lte', 'new'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.18kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-01-20'
  }),

  makeProduct({
    id: 'zgv-100',
    name: 'Samsung Galaxy Buds 3 Pro',
    slug: 'samsung-galaxy-buds-3-pro',
    category: 'earphones',
    brand: 'Samsung',
    price: 2150,
    originalPrice: 2150,
    discount: 0,
    rating: 4.8,
    reviewCount: 620,
    stock: 20,
    isNew: false,
    isFeatured: false,
    isBestSeller: true,
    images: [
      'assets/products/samsung/samsung-galaxy-buds-3-pro-1.jpeg',
      'assets/products/samsung/samsung-galaxy-buds-3-pro-2.jpeg'
    ],
    thumbnail: 'assets/products/samsung/samsung-galaxy-buds-3-pro-1.jpeg',
    description: 'Samsung Galaxy Buds 3 Pro deliver dual-amp 2-way planar + dynamic drivers, 24-bit Hi-Fi audio, Adaptive ANC with Blade Lights, real-time Galaxy AI Interpreter, and IP57 sweat and water resistance.',
    shortDescription: 'Dual-amp 2-way drivers, Adaptive ANC, Blade Lights, IP57',
    specs: {
      Drivers: '10.5mm Dynamic + 6.1mm Planar 2-way',
      Audio: '24-bit/96kHz SSC Hi-Fi, 360 Audio',
      'Noise Cancellation': 'Adaptive ANC & Ambient Sound',
      Durability: 'IP57 dust and water resistance',
      Battery: 'Up to 6h ANC On (26h with case)'
    },
    variants: [
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'galaxy-buds-3-pro', 'earbuds', 'anc', 'wireless'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '0.12kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-10-12'
  }),

  makeProduct({
    id: 'zgv-101',
    name: 'Samsung 55" QLED 4K Smart TV (Q60D)',
    slug: 'samsung-55-qled-4k-smart-tv-q60d',
    category: 'tvs',
    brand: 'Samsung',
    price: 13400,
    originalPrice: 13400,
    discount: 0,
    rating: 4.8,
    reviewCount: 384,
    stock: 7,
    isNew: false,
    isFeatured: true,
    isBestSeller: true,
    images: [
      'assets/products/samsung/samsung-q60d-55-1.jpeg',
      'assets/products/samsung/samsung-q60d-55-2.jpeg'
    ],
    thumbnail: 'assets/products/samsung/samsung-q60d-55-1.jpeg',
    description: 'Samsung 55-inch Q60D QLED 4K Smart TV uses 100% Color Volume with Quantum Dot technology, Dual LED backlighting, Quantum Processor Lite 4K, Object Tracking Sound Lite, AirSlim design, and Tizen OS.',
    shortDescription: '55" 4K QLED, 100% Color Volume, Dual LED, AirSlim, Tizen Smart TV',
    specs: {
      Display: '55-inch QLED 4K (3840 x 2160), 100% Color Volume',
      Processor: 'Quantum Processor Lite 4K',
      HDR: 'Quantum HDR, HDR10+',
      Audio: 'OTS Lite, Q-Symphony',
      Design: 'AirSlim profile, SolarCell Remote',
      'Smart Platform': 'Samsung Tizen OS'
    },
    variants: [
      { id: '55-inch', label: '55-inch', type: 'size', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'qled', 'q60d', 'tv', '4k', 'smart-tv'],
    shipping: { free: true, estimatedDays: '2-5 business days', weight: '15.8kg' },
    warranty: '2 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-11-05'
  }),

  makeProduct({
    id: 'zgv-102',
    name: 'Samsung HW-Q990D 11.1.4ch Dolby Atmos Soundbar',
    slug: 'samsung-hw-q990d-1114ch-soundbar',
    category: 'speakers',
    brand: 'Samsung',
    price: 10500,
    originalPrice: 10500,
    discount: 0,
    rating: 4.9,
    reviewCount: 412,
    stock: 5,
    isNew: false,
    isFeatured: true,
    isBestSeller: false,
    images: ['assets/products/samsung/samsung-hw-q990d.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-hw-q990d.jpeg',
    description: 'Samsung HW-Q990D flagship 11.1.4-channel soundbar system includes an 8-inch wireless subwoofer and wireless up-firing rear speakers, Wireless Dolby Atmos, SpaceFit Sound Pro, Q-Symphony, and HDMI 2.1 4K/120Hz passthrough.',
    shortDescription: '11.1.4ch, Wireless Dolby Atmos, HDMI 2.1 4K/120Hz, rear speakers',
    specs: {
      Channels: '11.1.4ch (Soundbar + Wireless Sub + 2x Rear Speakers)',
      Audio: 'Wireless Dolby Atmos, DTS:X, SpaceFit Sound Pro',
      Ports: '2x HDMI 2.1 In (4K/120Hz), 1x HDMI eARC, Optical',
      Connectivity: 'Wi-Fi, Bluetooth, AirPlay 2, Chromecast'
    },
    variants: [
      { id: 'titan-black', label: 'Titan Black', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'soundbar', 'q990d', 'dolby-atmos', 'hdmi-2.1', 'speaker'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '20.5kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2025-11-12'
  }),

  makeProduct({
    id: 'zgv-103',
    name: 'Samsung HW-Q600F 3.1.2ch Dolby Atmos Soundbar',
    slug: 'samsung-hw-q600f-312ch-soundbar',
    category: 'speakers',
    brand: 'Samsung',
    price: 6599,
    originalPrice: 6599,
    discount: 0,
    rating: 4.7,
    reviewCount: 228,
    stock: 9,
    isNew: true,
    isFeatured: false,
    isBestSeller: false,
    images: ['assets/products/samsung/samsung-hw-q600f.jpeg'],
    thumbnail: 'assets/products/samsung/samsung-hw-q600f.jpeg',
    description: 'Samsung HW-Q600F 3.1.2-channel 360W soundbar with wireless subwoofer delivers Acoustic Beam overhead audio, Dolby Atmos, DTS:X, Q-Symphony, Adaptive Sound, and Game Mode Pro.',
    shortDescription: '3.1.2ch 360W, Dolby Atmos, DTS:X, Acoustic Beam, wireless sub',
    specs: {
      Channels: '3.1.2ch with Wireless Subwoofer',
      Power: '360W Total Output',
      Audio: 'Dolby Atmos, DTS:X, Acoustic Beam, Q-Symphony',
      Connectivity: 'HDMI eARC, HDMI In, Optical, USB, Bluetooth'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0 }
    ],
    tags: ['samsung', 'soundbar', 'q600f', 'dolby-atmos', 'speaker'],
    shipping: { free: true, estimatedDays: '2-4 business days', weight: '9.2kg' },
    warranty: '1 Year Samsung Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-04-01'
  }),

  makeProduct({
    id: 'zgv-104',
    name: 'Apple iPhone XR',
    slug: 'apple-iphone-xr',
    category: 'iphones',
    brand: 'Apple',
    price: 1950,
    originalPrice: 1950,
    discount: 0,
    rating: 0,
    reviewCount: 0,
    stock: 10,
    isNew: false,
    isFeatured: false,
    isBestSeller: false,
    images: [
      'assets/products/iphones/xr black.jpeg',
      'assets/products/iphones/xr White.jpeg'
    ],
    thumbnail: 'assets/products/iphones/xr black.jpeg',
    description: 'Apple iPhone XR features a 6.1-inch Liquid Retina HD display, A12 Bionic chip, 12MP Wide camera with Portrait mode, Face ID, and all-day battery life.',
    shortDescription: '6.1-inch Liquid Retina, A12 Bionic, 12MP camera, Face ID',
    specs: {
      Chip: 'A12 Bionic',
      Display: '6.1-inch Liquid Retina HD',
      Camera: '12MP Wide camera',
      'Operating System': 'iOS 18'
    },
    variants: [
      { id: 'black', label: 'Black', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/xr black.jpeg' },
      { id: 'white', label: 'White', type: 'color', available: true, priceModifier: 0, image: 'assets/products/iphones/xr White.jpeg' },
      { id: '64gb', label: '64GB', type: 'storage', available: true, priceModifier: 0 },
      { id: '128gb', label: '128GB', type: 'storage', available: true, priceModifier: 250 }
    ],
    tags: ['iphone', 'xr', 'apple', 'smartphone'],
    shipping: { free: true, estimatedDays: '1-2 business days', weight: '0.19kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-31'
  }),

  makeProduct({
    id: 'zgv-105',
    name: 'Apple iPhone 17 Pro',
    slug: 'apple-iphone-17-pro',
    category: 'iphones',
    brand: 'Apple',
    price: 14000,
    originalPrice: 14000,
    discount: 0,
    rating: 0,
    reviewCount: 0,
    stock: 6,
    isNew: true,
    isFeatured: false,
    isBestSeller: false,
    images: [
      'assets/products/iphones/Apple iPhone 17 Pro _ Next-Generation Smartphone.jpeg',
      'assets/products/iphones/iPhone 17 Pro, iPhone 17 Pro Max.jpeg'
    ],
    thumbnail: 'assets/products/iphones/Apple iPhone 17 Pro _ Next-Generation Smartphone.jpeg',
    description: 'Apple iPhone 17 Pro (Non-Active) with A19 Pro chip, ProMotion 120Hz Super Retina XDR display, and pro triple-camera system.',
    shortDescription: '256GB Non-Active, A19 Pro, 120Hz ProMotion, Pro camera',
    specs: {
      Chip: 'Apple A19 Pro',
      Display: '6.3-inch Super Retina XDR OLED, 120Hz ProMotion',
      Condition: 'Non-Active',
      'Operating System': 'iOS 26, upgradeable to iOS 27'
    },
    variants: [
      { id: 'cosmic-orange', label: 'Cosmic Orange', type: 'color', available: true, priceModifier: 0 },
      { id: 'deep-blue', label: 'Deep Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 }
    ],
    tags: ['iphone', '17-pro', 'apple', 'smartphone', 'non-active'],
    shipping: { free: true, estimatedDays: '1-2 business days', weight: '0.20kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-31'
  }),

  makeProduct({
    id: 'zgv-106',
    name: 'Apple iPhone 17 Pro Max',
    slug: 'apple-iphone-17-pro-max',
    category: 'iphones',
    brand: 'Apple',
    price: 16500,
    originalPrice: 16500,
    discount: 0,
    rating: 0,
    reviewCount: 0,
    stock: 5,
    isNew: true,
    isFeatured: true,
    isBestSeller: false,
    images: [
      'assets/products/iphones/iPhone 17 Pro, iPhone 17 Pro Max.jpeg',
      'assets/products/iphones/iPhone 17 Pro, iPhone 17 Pro Max (1).jpeg'
    ],
    thumbnail: 'assets/products/iphones/iPhone 17 Pro, iPhone 17 Pro Max.jpeg',
    description: 'Apple iPhone 17 Pro Max (Non-Active) with 6.9-inch Super Retina XDR ProMotion display, A19 Pro chip, and flagship pro camera system.',
    shortDescription: '256GB Non-Active, 6.9-inch 120Hz ProMotion, A19 Pro',
    specs: {
      Chip: 'Apple A19 Pro',
      Display: '6.9-inch Super Retina XDR OLED, 120Hz ProMotion',
      Condition: 'Non-Active',
      'Operating System': 'iOS 26, upgradeable to iOS 27'
    },
    variants: [
      { id: 'cosmic-orange', label: 'Cosmic Orange', type: 'color', available: true, priceModifier: 0 },
      { id: 'deep-blue', label: 'Deep Blue', type: 'color', available: true, priceModifier: 0 },
      { id: 'silver', label: 'Silver', type: 'color', available: true, priceModifier: 0 },
      { id: '256gb', label: '256GB', type: 'storage', available: true, priceModifier: 0 }
    ],
    tags: ['iphone', '17-pro-max', 'apple', 'smartphone', 'non-active'],
    shipping: { free: true, estimatedDays: '1-2 business days', weight: '0.23kg' },
    warranty: '1 Year Apple Warranty',
    returnPolicy: '30-day free returns',
    dateAdded: '2026-12-31'
  })

];

// Get all products
function getAllProducts() {
  return products;
}

// Get product by ID
function getProductById(id) {
  return products.find((product) => product.id === id) || null;
}

// Get product by slug
function getProductBySlug(slug) {
  return products.find((product) => product.slug === slug) || null;
}

// Get products by category
function getProductsByCategory(category) {
  return products.filter((product) => product.category === category);
}

// Get featured products (for homepage)
function getFeaturedProducts(limit = 8) {
  return products.filter((product) => product.isFeatured).slice(0, limit);
}

// Get best sellers (with category diversity and top review prioritization)
function getBestSellers(limit = 8) {
  const best = products
    .filter((product) => product.isBestSeller)
    .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
  const selected = [];
  const categoriesSeen = new Set();
  
  // First pass: 1 top best seller from each distinct category
  for (const product of best) {
    if (!categoriesSeen.has(product.category)) {
      selected.push(product);
      categoriesSeen.add(product.category);
      if (selected.length >= limit) return selected;
    }
  }
  // Second pass: fill remaining slots with highest-reviewed best sellers
  for (const product of best) {
    if (!selected.includes(product)) {
      selected.push(product);
      if (selected.length >= limit) return selected;
    }
  }
  return selected.slice(0, limit);
}

// Get new arrivals (with category diversity and recency prioritization)
function getNewArrivals(limit = 8) {
  const newProds = products
    .filter((product) => product.isNew)
    .sort((a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0));
  const selected = [];
  const categoriesSeen = new Set();
  
  // First pass: 1 newest arrival from each distinct category
  for (const product of newProds) {
    if (!categoriesSeen.has(product.category)) {
      selected.push(product);
      categoriesSeen.add(product.category);
      if (selected.length >= limit) return selected;
    }
  }
  // Second pass: fill remaining slots with newest items
  for (const product of newProds) {
    if (!selected.includes(product)) {
      selected.push(product);
      if (selected.length >= limit) return selected;
    }
  }
  return selected.slice(0, limit);
}

// Get on-sale products
function getOnSale(limit = 8) {
  return products.filter((product) => product.discount > 0).slice(0, limit);
}

// Get related products (same category, exclude self)
function getRelatedProducts(productId, limit = 4) {
  const product = getProductById(productId);
  if (!product) return [];
  return products
    .filter((item) => item.category === product.category && item.id !== productId)
    .slice(0, limit);
}

// Search products by query
function searchProducts(query) {
  const normalizedQuery = String(query ?? '').toLowerCase().trim();
  if (!normalizedQuery) return [];
  return products.filter((product) =>
    product.name.toLowerCase().includes(normalizedQuery)
    || product.brand.toLowerCase().includes(normalizedQuery)
    || product.category.toLowerCase().includes(normalizedQuery)
    || product.tags.some((tag) => tag.includes(normalizedQuery))
    || product.description.toLowerCase().includes(normalizedQuery)
  );
}

// Filter and sort products
function filterProducts({ category, minPrice, maxPrice, brand, minRating, onSale, isNew, sort } = {}) {
  let result = [...products];
  if (category && category !== 'all') result = result.filter((product) => product.category === category);
  if (minPrice !== undefined) result = result.filter((product) => product.price >= minPrice);
  if (maxPrice !== undefined) result = result.filter((product) => product.price <= maxPrice);
  if (brand) result = result.filter((product) => product.brand.toLowerCase() === brand.toLowerCase());
  if (minRating !== undefined) result = result.filter((product) => product.rating >= minRating);
  if (onSale) result = result.filter((product) => product.discount > 0);
  if (isNew) result = result.filter((product) => product.isNew);

  switch (sort) {
    case 'price-asc': result.sort((a, b) => a.price - b.price); break;
    case 'price-desc': result.sort((a, b) => b.price - a.price); break;
    case 'rating': result.sort((a, b) => b.rating - a.rating); break;
    case 'newest': result.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded)); break;
    case 'popular': result.sort((a, b) => b.reviewCount - a.reviewCount); break;
    case 'discount': result.sort((a, b) => b.discount - a.discount); break;
    default: result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }
  return result;
}

// Get all unique brands
function getAllBrands() {
  return [...new Set(products.map((product) => product.brand))].sort();
}

// Get all unique categories
function getAllCategories() {
  return [...new Set(products.map((product) => product.category))];
}

// Get price range
function getPriceRange() {
  const prices = products.map((product) => product.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

// Paginate results
function paginate(array, page = 1, perPage = 12) {
  const safePerPage = Math.max(1, Math.floor(Number(perPage) || 12));
  const total = array.length;
  const totalPages = Math.ceil(total / safePerPage);
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const start = (safePage - 1) * safePerPage;
  const end = start + safePerPage;
  return {
    data: array.slice(start, end),
    page: safePage,
    perPage: safePerPage,
    total,
    totalPages,
    hasNext: safePage < totalPages,
    hasPrev: safePage > 1
  };
}

const ZigvinProducts = {
  getAllProducts,
  getProductById,
  getProductBySlug,
  getProductsByCategory,
  getFeaturedProducts,
  getBestSellers,
  getNewArrivals,
  getOnSale,
  getRelatedProducts,
  searchProducts,
  filterProducts,
  getAllBrands,
  getAllCategories,
  getPriceRange,
  paginate
};

export {
  products,
  getAllProducts,
  getProductById,
  getProductBySlug,
  getProductsByCategory,
  getFeaturedProducts,
  getBestSellers,
  getNewArrivals,
  getOnSale,
  getRelatedProducts,
  searchProducts,
  filterProducts,
  getAllBrands,
  getAllCategories,
  getPriceRange,
  paginate
};
export default products;

if (typeof window !== 'undefined') window.ZigvinProducts = ZigvinProducts;
