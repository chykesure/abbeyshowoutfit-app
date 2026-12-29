/* Abbeyshowoutfit rich seed, 2 branches, full staff per role, 30+ customers,
   fabrics, 36 products (10 signature shirts with real photos), 49 orders across all stages, payments, production, blog, academy */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

// deterministic RNG
let seedState = 42;
function rand() {
  seedState = (seedState * 1103515245 + 12345) % 2147483648;
  return seedState / 2147483648;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randInt(min: number, max: number) {
  return Math.floor(rand() * (max - min + 1)) + min;
}
function daysAgo(n: number, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}
function daysAhead(n: number, hour = 11, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const PASSWORD = bcrypt.hashSync("abbey2025", 10);

async function main() {
  console.log("Seeding Abbeyshowoutfit ecosystem...");

  // ---------- BRANCHES (the two real Abbeyshow Outfit locations) ----------
  const hq = await db.branch.create({
    data: { name: "Show Room, Otapete", code: "SHOWROOM", address: "Adjacent to Otapete Church, Otapete", city: "Ilesa", state: "Osun", phone: "+234 703 318 5865", email: "hello@abbeyshowoutfit.com", isHeadQuarter: true },
  });

  const ilesa = await db.branch.create({
    data: { name: "Production Office, Oko-Oye", code: "PROD-OFFICE", address: "Beside the Apostelic Church, Oko-Oye", city: "Ilesa", state: "Osun", phone: "+234 703 318 5865", email: "production@abbeyshowoutfit.com" },
  });
  const branches = [hq, ilesa];

  // ---------- STAFF ----------
  const md = await db.user.create({
    data: { email: "md@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Adewale Abiodun", phone: "+234 703 318 5865", role: "MANAGING_DIRECTOR", branchId: hq.id, avatarColor: "#C8102E" },
  });
  const gm = await db.user.create({
    data: { email: "gm@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Chidera Okafor", phone: "+234 803 555 0101", role: "GENERAL_MANAGER", branchId: hq.id, avatarColor: "#D4A017" },
  });
  const bmAba = await db.user.create({
    data: { email: "aba.bm@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Funmi Adeleke", phone: "+234 803 555 0102", role: "BRANCH_MANAGER", branchId: hq.id, avatarColor: "#8E44AD" },
  });
  const bmIlesa = await db.user.create({
    data: { email: "ilesa.bm@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Musa Ibrahim", phone: "+234 803 555 0103", role: "BRANCH_MANAGER", branchId: ilesa.id, avatarColor: "#8E44AD" },
  });
  const accountant = await db.user.create({
    data: { email: "accounts@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Ngozi Eze", phone: "+234 803 555 0105", role: "ACCOUNTANT", branchId: hq.id, avatarColor: "#27AE60" },
  });
  const salesAba = await db.user.create({
    data: { email: "sales.aba@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Tolu Bajulaiye", phone: "+234 803 555 0106", role: "SALES_OFFICER", branchId: hq.id, avatarColor: "#2980B9" },
  });
  const salesIlesa = await db.user.create({
    data: { email: "sales.ilesa@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Amina Yusuf", phone: "+234 803 555 0107", role: "SALES_OFFICER", branchId: ilesa.id, avatarColor: "#2980B9" },
  });
  const prodMgr = await db.user.create({
    data: { email: "production@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Kofi Mensah", phone: "+234 803 555 0108", role: "PRODUCTION_MANAGER", branchId: hq.id, avatarColor: "#E67E22" },
  });
  const tailor1 = await db.user.create({
    data: { email: "tailor.ibrahim@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Ibrahim Sule", phone: "+234 803 555 0109", role: "TAILOR", branchId: hq.id, avatarColor: "#16A085" },
  });
  const tailor2 = await db.user.create({
    data: { email: "tailor.grace@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Grace Effiong", phone: "+234 803 555 0110", role: "TAILOR", branchId: hq.id, avatarColor: "#16A085" },
  });
  const tailor3 = await db.user.create({
    data: { email: "tailor.yusuf@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Yusuf Danjuma", phone: "+234 803 555 0111", role: "TAILOR", branchId: ilesa.id, avatarColor: "#16A085" },
  });
  const storekeeper = await db.user.create({
    data: { email: "store@abbeyshowoutfit.com", passwordHash: PASSWORD, name: "Bola Ogundipo", phone: "+234 803 555 0112", role: "STOREKEEPER", branchId: hq.id, avatarColor: "#7F8C8D" },
  });
  const tailors = [tailor1, tailor2, tailor3];

  // ---------- DEMO CUSTOMER ACCOUNT ----------
  const demoUser = await db.user.create({
    data: { email: "customer@demo.com", passwordHash: PASSWORD, name: "Emeka Obinna", phone: "+234 806 341 2299", role: "CUSTOMER", avatarColor: "#C8102E" },
  });

  // ---------- SUPPLIERS ----------
  const sup1 = await db.supplier.create({ data: { name: "Kano Textile House", contact: "Alhaji Bello", phone: "+234 802 111 2233", email: "sales@kanotextile.ng", address: "Kantin Kwari Market, Kano" } });
  const sup2 = await db.supplier.create({ data: { name: "Lagos Lace Boutique", contact: "Mrs Adenike", phone: "+234 803 444 5566", email: "info@lagoslace.ng", address: "Balogun Market, Lagos Island" } });
  const sup3 = await db.supplier.create({ data: { name: "Abengo Fabrics Ltd", contact: "Mr Abbey", phone: "+234 805 999 8877", email: "orders@abengo.ng", address: "Wuse Market, Abuja" } });
  const sup4 = await db.supplier.create({ data: { name: "Vlisco Nigeria Distributor", contact: "Chuka", phone: "+234 809 222 3344", email: "vlisco@abengo.ng", address: "Apapa, Lagos" } });
  const suppliers = [sup1, sup2, sup3, sup4];

  // ---------- FABRICS ----------
  const fabricDefs: Array<[string, string, string, string, number, number, number, number]> = [
    ["Royal Guara Brocade, Gold", "FB-GUA-001", "DAMASK", "Gold", 86, 15, 9500, 0],
    ["Royal Guara Brocade, Wine", "FB-GUA-002", "DAMASK", "Wine", 42, 15, 9500, 0],
    ["Swiss Voile Lace, Ivory", "FB-LAC-003", "LACE", "Ivory", 120, 20, 18500, 1],
    ["French Net Lace, Burgundy", "FB-LAC-004", "LACE", "Burgundy", 18, 20, 22000, 1],
    ["Chantilly Lace, Black", "FB-LAC-005", "LACE", "Black", 64, 20, 21000, 1],
    ["Premium Aso-Oke, Emerald", "FB-ASO-006", "ASO_OKE", "Emerald", 55, 10, 32000, 0],
    ["Premium Aso-Oke, Purple Haze", "FB-ASO-007", "ASO_OKE", "Purple", 8, 10, 32000, 0],
    ["Hollandais Wax Print, Sunset", "FB-ANK-008", "ANKARA", "Multicolor", 210, 40, 7800, 3],
    ["Hollandais Wax Print, Royal Blue", "FB-ANK-009", "ANKARA", "Royal Blue", 178, 40, 7800, 3],
    ["Ankara Adire Pattern, Indigo", "FB-ANK-010", "ANKARA", "Indigo", 95, 40, 6500, 0],
    ["Italian Silk Satin, Champagne", "FB-SLK-011", "SILK", "Champagne", 36, 12, 28000, 2],
    ["Mulberry Silk, Crimson", "FB-SLK-012", "SILK", "Crimson", 6, 12, 31000, 2],
    ["George Fabric, Gold Sequin", "FB-GEA-013", "GEORGE", "Gold", 48, 10, 42000, 2],
    ["Super 150s Suiting Wool, Charcoal", "FB-WOL-014", "WOOL", "Charcoal", 30, 8, 38000, 3],
    ["Suiting Wool Herringbone, Navy", "FB-WOL-015", "WOOL", "Navy", 24, 8, 36000, 3],
    ["Cotton Poplin, White", "FB-COT-016", "COTTON", "White", 150, 30, 4200, 0],
    ["Linen Blend, Sand", "FB-LIN-017", "LINEN", "Sand", 72, 20, 9800, 0],
    ["Chiffon Overlay, Blush", "FB-CHF-018", "CHIFFON", "Blush", 40, 15, 8500, 1],
  ];
  const fabrics: Record<string, { id: string; name: string; unitPrice: number }> = {};
  for (const [name, code, type, color, qty, reorder, price, supIdx] of fabricDefs) {
    const f = await db.fabric.create({
      data: { name, code, type, color, quantity: qty, reorderLevel: reorder, unitPrice: price, branchId: hq.id, supplierId: suppliers[supIdx].id },
    });
    fabrics[code] = { id: f.id, name, unitPrice: price };
  }

  // ---------- PRODUCTS ----------
  const productDefs: Array<[string, string, string, number, number | null, number, boolean, string, string, string, number?]> = [
    ["Royal Wedding Agbada, 3 Piece Gold Embroidery", "ASO-AGB-001", "AGBADA", 245000, 280000, 14, true, "Guara brocade with hand-guided gold embroidery", "S,M,L,XL,XXL", "Gold,Wine,Emerald"],
    ["Executive Agbada, Silver Thread", "ASO-AGB-002", "AGBADA", 220000, null, 9, true, "Dashboard-grey brocade, silver hand embroidery", "M,L,XL", "Grey,White"],
    ["Ovation-Style Grand Boubou", "ASO-AGB-003", "AGBADA", 185000, 210000, 11, false, "Flowing grand boubou with chest plate embroidery", "L,XL,XXL", "White,Blue"],
    ["Elder Kaftan, Chikkan Embroidery", "ASO-KFT-001", "KAFTAN", 78000, null, 26, true, "Breathable kaftan, mandarin collar, chikkan chest embroidery", "S,M,L,XL,XXL", "White,Sand,Navy"],
    ["Casual Linen Kaftan, Sand", "ASO-KFT-002", "KAFTAN", 55000, 65000, 34, false, "Pure linen blend, relaxed cut", "M,L,XL", "Sand,Olive"],
    ["Senator Full Set, Premium Wear", "ASO-SEN-001", "SENATOR", 95000, 110000, 22, true, "Two-piece senator suit, peak lapel, invisible zip", "S,M,L,XL,XXL", "Black,Navy,Wine"],
    ["Senator Slim Fit, Cocktail", "ASO-SEN-002", "SENATOR", 88000, null, 18, false, "Slim-cut senator, matte finish fabric", "M,L,XL", "Black,Forest"],
    ["Bridal Gown, Ivory Pearl Detail", "ASO-GWN-001", "GOWN", 350000, 395000, 5, true, "Hand-beaded ivory bridal gown with detachable train", "S,M,L", "Ivory"],
    ["Evening Gown, Crimson Silk", "ASO-GWN-002", "GOWN", 210000, null, 8, true, "Mulberry silk evening gown, cowl drape", "S,M,L,XL", "Crimson,Emerald"],
    ["Ankara Midi Gown, Sunset Wax", "ASO-GWN-003", "GOWN", 68000, 78000, 20, false, "Structured midi with puff sleeves", "S,M,L,XL", "Sunset Print"],
    ["Aso-Ebi Ankara Set, Skirt & Blouse", "ASO-ANK-001", "ANKARA_SET", 62000, null, 30, true, "Coordinated skirt-and-blouse with detachable sash", "S,M,L,XL,XXL", "Royal Blue,Peach"],
    ["Aso-Ebi Family Bundle (5 Pieces)", "ASO-ANK-002", "ANKARA_SET", 265000, 295000, 12, false, "Five coordinated family outfits, one fabric story", "Mixed", "Custom"],
    ["Navy Herringbone 2-Piece Suit", "ASO-SUT-001", "SUIT", 185000, null, 10, true, "Half-canvas construction, functional cuffs", "S,M,L,XL", "Navy,Charcoal"],
    ["Black Tie Tuxedo, Shawl Lapel", "ASO-SUT-002", "SUIT", 240000, 268000, 6, true, "Midnight barathea, satin shawl lapel", "M,L,XL", "Black"],
    ["Royal Boubou, Sequin Neckline", "ASO-BOB-001", "BOUBOU", 125000, null, 14, false, "Flowing boubou, hand-set sequin neckline", "XL,Free", "Gold,Teal"],
    ["Ankara Two-Piece Crop Set", "ASO-TWP-001", "TWO_PIECE", 48000, 56000, 24, true, "Crop jacket + high-waist trousers", "S,M,L,XL", "Adire Indigo"],
    ["Ladies Silk Co-ord, Champagne", "ASO-TWP-002", "TWO_PIECE", 88000, null, 15, false, "Silk shirt + pleated trousers co-ord", "S,M,L", "Champagne"],
    ["Kids Agbada, Mini Royalty", "ASO-KID-001", "KIDS", 45000, null, 20, true, "Children's agbada, matching cap included", "Ages 2-10", "Gold,Wine"],
    ["Kids Ankara Dress", "ASO-KID-002", "KIDS", 22000, 28000, 30, false, "Twirl-friendly Ankara dress", "Ages 2-10", "Sunset Print"],
    ["Hand-Woven Aso-Oke Cap (Fila)", "ASO-ACC-001", "ACCESSORIES", 18000, null, 40, false, "Traditional hand-woven fila", "Free", "Emerald,Purple"],
    ["Gele Headwrap, Premium Damask", "ASO-ACC-002", "ACCESSORIES", 15000, null, 60, true, "Stiff damask gele, easy sculpt", "Free", "Gold,Royal Blue,Wine"],
    ["Beaded Neckpiece, Royal Edition", "ASO-ACC-003", "ACCESSORIES", 35000, 42000, 18, false, "Hand-strung coral-inspired bead set", "Free", "Gold,Red"],
    ["Leather Paparazzi Shoe, Oxblood", "ASO-ACC-004", "ACCESSORIES", 65000, null, 12, false, "Hand-finished leather loafer", "40-45", "Oxblood,Black"],
    ["Embroidered Senator Kaftan Set", "ASO-SEN-003", "SENATOR", 105000, 120000, 16, true, "Kaftan + trouser, tone-on-tone embroidery", "M,L,XL,XXL", "Navy,Grey"],
    ["Peplum Ankara Blouse & Wrap", "ASO-ANK-003", "ANKARA_SET", 54000, null, 26, false, "Peplum top with structured wrap skirt", "S,M,L,XL", "Multicolor"],
    ["Weekend Cotton Boubou", "ASO-BOB-002", "BOUBOU", 42000, 48000, 28, false, "Everyday free-flow boubou", "XL,Free", "White,Grey"],
    // ---- SIGNATURE SHIRT LINE (real Abbeyshow ready-to-wear photos) ----
    ["Tropical Leaf Print Shirt, Green", "ASO-SHT-001", "SHIRT", 18500, 22000, 42, true, "Signature ready-to-wear shirt, bold tropical leaf print on premium cotton", "S,M,L,XL,XXL", "Green,Black", 44],
    ["Palm Print Resort Shirt, Orange", "ASO-SHT-002", "SHIRT", 18500, null, 36, true, "Vacation-ready palm print shirt, breathable cotton poplin", "S,M,L,XL,XXL", "Orange,Black", 43],
    ["Sunset Plaid Shirt, Coral", "ASO-SHT-003", "SHIRT", 16500, null, 38, false, "Soft-washed plaid in sunset coral, relaxed weekend cut", "S,M,L,XL,XXL", "Coral,Black", 42],
    ["Midnight Pinstripe Shirt, Black", "ASO-SHT-004", "SHIRT", 17500, null, 30, true, "Black-on-black pinstripe, tonal buttons, evening-ready", "S,M,L,XL,XXL", "Black", 41],
    ["Harbour Stripe Shirt, Multi", "ASO-SHT-005", "SHIRT", 16500, null, 34, false, "Nautical multi-stripe, crisp collar, straight hem", "S,M,L,XL,XXL", "Blue,Pink,White", 40],
    ["Golden Feather Print Shirt, Signature", "ASO-SHT-006", "SHIRT", 24500, 28000, 26, true, "The Abbeyshow signature piece, gold feather motif on deep black", "S,M,L,XL,XXL", "Gold,Black", 39],
    ["Grey Tartan Ready Shirt", "ASO-SHT-007", "SHIRT", 15500, null, 45, false, "Grey tartan check, brushed cotton, everyday sharp", "S,M,L,XL,XXL", "Grey,White", 38],
    ["Ash Check Ready Shirt", "ASO-SHT-008", "SHIRT", 15500, null, 40, false, "Ash-and-white check, mid-weight cotton flannel", "S,M,L,XL,XXL", "Ash,White", 37],
    ["Blossom Floral Shirt, Pink", "ASO-SHT-009", "SHIRT", 16500, null, 32, false, "Ditsy blossom floral on blush ground, resort collar", "S,M,L,XL,XXL", "Pink,White", 36],
    ["Royal Check Shirt, Blue", "ASO-SHT-010", "SHIRT", 16500, null, 35, false, "Bold royal-blue check with chest pocket, monogram option", "S,M,L,XL,XXL", "Blue,White", 35],
  ];
  // Real brand photos mapped to matching catalogue pieces
  const productImages: Record<string, string> = {
    "ASO-SEN-001": "/img/senator-white-cap.jpg",
    "ASO-SHT-001": "/img/shirt-green-tropical.jpg",
    "ASO-SHT-002": "/img/shirt-orange-palm.jpg",
    "ASO-SHT-003": "/img/shirt-coral-plaid.jpg",
    "ASO-SHT-004": "/img/shirt-black-pinstripe.jpg",
    "ASO-SHT-005": "/img/shirt-harbour-stripe.jpg",
    "ASO-SHT-006": "/img/shirt-gold-feather.jpg",
    "ASO-SHT-007": "/img/fold-grey-tartan.jpg",
    "ASO-SHT-008": "/img/fold-ash-check.jpg",
    "ASO-SHT-009": "/img/fold-blossom-floral.jpg",
    "ASO-SHT-010": "/img/fold-royal-check.jpg",
  };
  const products: Array<{ id: string; name: string; price: number; category: string }> = [];
  for (let i = 0; i < productDefs.length; i++) {
    const [name, sku, category, price, comparePrice, stock, featured, description, sizes, colors, createdDaysAgo] = productDefs[i];
    const branch = i % 5 === 0 ? ilesa : hq;
    const p = await db.product.create({
      data: { name, sku, category, price, comparePrice, stock, featured, description, sizes, colors, image: productImages[sku] ?? null, branchId: branch.id, ...(createdDaysAgo != null ? { createdAt: daysAgo(createdDaysAgo, 11, i % 50) } : {}) },
    });
    products.push({ id: p.id, name, price, category });
  }

  // ---------- CUSTOMERS (30+) ----------
  const customerDefs: Array<[string, string, string, "MALE" | "FEMALE", string, string]> = [
    ["Emeka Obinna", "customer@demo.com", "+234 806 341 2299", "MALE", "Lekki, Lagos", "Chief Technology Partner, Zenith Labs. Prefers slim senator cuts. Allergic to rough lace."],
    ["Adebola Williams", "adebola.w@gmail.com", "+234 802 553 1188", "MALE", "Ikoyi, Lagos", "Media entrepreneur; orders 3 agbadas yearly for Ojude Oba festival."],
    ["Fatima Bello-Ruqayyah", "fatima.bello@outlook.com", "+234 805 722 6644", "FEMALE", "Maitama, Abuja", "Estate developer; loves emerald and gold palettes."],
    ["Chukwuemeka Anyanwu", "chukwuka.a@yahoo.com", "+234 807 118 9021", "MALE", "GRA, Port Harcourt", "Oil & gas exec; wedding season client."],
    ["Ololade Adeyemi", "lolade.adeyemi@gmail.com", "+234 810 990 3312", "FEMALE", "Yaba, Lagos", "Lawyer; aso-ebi coordinator for her family association."],
    ["Sanusi Danladi", "sanusi.danladi@gmail.com", "+234 806 007 4412", "MALE", "Gwarinpa, Abuja", "Traditional title holder; orders kaftans monthly."],
    ["Blessing Etim", "blessing.etim@gmail.com", "+234 813 452 7788", "FEMALE", "Lekki, Lagos", "Brand influencer; refers 5+ customers quarterly."],
    ["Ifeanyi Uche", "ifeanyi.uche@protonmail.com", "+234 803 221 4455", "MALE", "Ikeja, Lagos", "Import/export mogul."],
    ["Halima Suleiman", "halima.sule@gmail.com", "+234 809 664 2211", "FEMALE", "Wuse II, Abuja", "Pharmacist; prefers lace gowns."],
    ["Tunde Bakare", "tunde.bakare@gmail.com", "+234 812 336 9977", "MALE", "Surulere, Lagos", "Football academy owner; team outfits client."],
    ["Amara Nwachukwu", "amara.nw@gmail.com", "+234 805 118 3344", "FEMALE", "Rumuokoro, PH", "Bakery owner; bridal party referrals."],
    ["Yemi Cardoso-Ogun", "yemi.ogun@gmail.com", "+234 811 552 0099", "MALE", "Victoria Island, Lagos", "Banker; strict on suit finishing."],
    ["Zainab Idris", "zainab.idris@outlook.com", "+234 806 990 1122", "FEMALE", "Kubwa, Abuja", "Lecturer; academic guild regalia orders."],
    ["Segun Olatunji", "segun.tunji@gmail.com", "+234 814 771 5533", "MALE", "Magodo, Lagos", "Real estate; birthday agbada tradition."],
    ["Ngozi Bright", "ngozi.bright@gmail.com", "+234 802 884 6655", "FEMALE", "Trans Amadi, PH", "Event planner; bulk aso-ebi contracts."],
    ["Abiodun Ogunlesi", "abiola.ogunlesi@gmail.com", "+234 803 447 8899", "MALE", "Ikorodu, Lagos", "Retired civil servant; kaftan collector."],
    ["Aisha Mohammed", "aisha.mohd@gmail.com", "+234 806 220 1177", "FEMALE", "Garki, Abuja", "Civil service director."],
    ["Damola Adeoye", "damola.adeoye@gmail.com", "+234 810 334 9911", "MALE", "Ikeja GRA, Lagos", "Pilot; express orders only."],
    ["Temi Ogunbanjo", "temi.ogb@gmail.com", "+234 807 553 2211", "FEMALE", "Oniru, Lagos", "Makeup artist; looks book shoots with us."],
    ["Obinna Eze", "obinna.eze@gmail.com", "+234 813 990 4455", "MALE", "Ajah, Lagos", "Gym owner; bulk senator for staff."],
    ["Bilkisu Abubakar", "bilkisu.abubakar@gmail.com", "+234 805 663 7788", "FEMALE", "Asokoro, Abuja", "Ministry director; modest-wear specialist client."],
    ["Femi Adeyanju", "femi.deyanju@gmail.com", "+234 809 224 3366", "MALE", "Gbagada, Lagos", "Tech founder; wedding client (Dec 2026)."],
    ["Uchechi Maduka", "uchechi.maduka@gmail.com", "+234 811 778 0099", "FEMALE", "Rumuibekwe, PH", "Bank operations manager."],
    ["Kabiru Lawal", "kabiru.lawal@gmail.com", "+234 806 887 1122", "MALE", "Nassarawa, Kano", "Textile trader; ships to Kano monthly."],
    ["Funke Akindele-Ojo", "funke.ojo@gmail.com", "+234 802 114 5566", "FEMALE", "Maryland, Lagos", "Nollywood producer; costume contracts."],
    ["Emmanuel Bassey", "emma.bassey@gmail.com", "+234 810 445 7788", "MALE", "Old GRA, PH", "Hotelier; staff uniforms annual."],
    ["Rukayat Balogun", "rukayat.balogun@gmail.com", "+234 803 990 2288", "FEMALE", "Ikorodu, Lagos", "Peptide beauty brand owner."],
    ["Osaze Igbinedion", "osaze.igb@gmail.com", "+234 806 331 4499", "MALE", "Benin City, Edo", "Duke of Benin's aide; ceremonial wears."],
    ["Chiamaka Okoro", "chiamaka.okoro@gmail.com", "+234 812 776 3311", "FEMALE", "Lekki Phase 1, Lagos", "Fintech PM; referred by Blessing Etim."],
    ["Bashir Aliyu", "bashir.aliyu@gmail.com", "+234 805 227 6622", "MALE", "Garki II, Abuja", "Import merchant."],
    ["Damilola Ajayi", "damilola.ajayi@gmail.com", "+234 811 220 8833", "FEMALE", "Ikate, Lagos", "Paediatrician; kids wear for clinic party."],
    ["Victor Chukwu", "victor.chukwu@gmail.com", "+234 807 664 9944", "MALE", "Woji, PH", "Marine engineer."],
  ];
  const customers: Array<{ id: string; name: string; email: string; phone: string }> = [];
  {
    let i = 0;
    for (const [name, email, phone, gender, city, notes] of customerDefs) {
      const branch = i % 3 === 0 ? ilesa : hq;
      let userId: string | undefined;
      if (email === "customer@demo.com") userId = demoUser.id;
      const c = await db.customer.create({
        data: { name, email, phone, whatsapp: phone, gender, city, address: `${city}`, notes, branchId: branch.id, userId, createdAt: daysAgo(200 - i * 4, 9, i * 3 % 50) },
      });
      customers.push({ id: c.id, name, email, phone });
      i++;
    }
  }

  // ---------- MEASUREMENTS (18) ----------
  const measTemplates: Array<[string, string]> = [
    ["Agbada Set", "AGBADA"], ["Senator Two-Piece", "SUIT"], ["Bridal Gown", "GOWN"],
    ["Kaftan", "SHIRT_ONLY"], ["Aso-Ebi Skirt & Blouse", "SKIRT_BLOUSE"], ["Evening Gown", "GOWN"],
    ["Tuxedo", "SUIT"], ["Boubou", "GOWN"], ["Ankara Two-Piece", "SKIRT_BLOUSE"],
  ];
  for (let i = 0; i < 18; i++) {
    const cust = customers[i];
    const [label, template] = measTemplates[i % measTemplates.length];
    const female = cust.name.match(/Fatima|Ololade|Blessing|Halima|Amara|Zainab|Ngozi|Aisha|Temi|Bilkisu|Uchechi|Funke|Rukayat|Chiamaka|Damilola/);
    await db.measurement.create({
      data: {
        customerId: cust.id, label, template, unit: "inches",
        neck: female ? 13.5 + rand() * 2 : 15 + rand() * 2,
        shoulder: female ? 15 + rand() * 1.5 : 17.5 + rand() * 2,
        chest: female ? 34 + rand() * 6 : 38 + rand() * 6,
        bust: female ? 35 + rand() * 7 : null,
        underBust: female ? 30 + rand() * 5 : null,
        sleeveLength: female ? 22 + rand() * 2 : 24 + rand() * 2,
        armLength: female ? 23 + rand() * 2 : 25 + rand() * 2,
        bicep: female ? 11 + rand() * 2 : 12.5 + rand() * 2.5,
        shirtLength: female ? 38 + rand() * 6 : 40 + rand() * 4,
        waist: female ? 27 + rand() * 6 : 32 + rand() * 6,
        hips: female ? 38 + rand() * 6 : 38 + rand() * 4,
        thigh: female ? 22 + rand() * 4 : 22 + rand() * 3,
        inseam: female ? 28 + rand() * 2 : 30 + rand() * 2,
        trouserLength: female ? 40 + rand() * 2 : 42 + rand() * 2,
        gownLength: female ? 54 + rand() * 8 : null,
        takenBy: "Tolu Bajulaiye",
        takenById: salesAba.id,
        notes: i % 4 === 0 ? "Prefers snug cuff. Slight right-shoulder drop noted." : null,
        createdAt: daysAgo(160 - i * 7, 12, 0),
      },
    });
  }

  // ---------- ORDERS (44) ----------
  type OrderSpec = {
    custIdx: number; type: "READY_MADE" | "CUSTOM"; status: string; channel: string;
    daysBack: number; depositPct: number; items: Array<{ prodIdx?: number; name: string; qty: number; price: number; size?: string; color?: string }>;
    occasion?: string; clothingType?: string; fabric?: string; deliveryInDays?: number;
    branchIdx?: number; priority?: string; paymentStatus?: string;
  };

  const orderSpecs: OrderSpec[] = [
    // ---- DELIVERED (14), spread over past 90 days for trend charts
    { custIdx: 1, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 88, depositPct: 100, items: [{ name: "Royal Wedding Agbada, 3 Piece Gold Embroidery (Custom)", qty: 1, price: 268000 }], occasion: "Ojude Oba Festival", clothingType: "Agbada", fabric: "Royal Guara Brocade, Gold", branchIdx: 0 },
    { custIdx: 4, type: "CUSTOM", status: "DELIVERED", channel: "ONLINE", daysBack: 82, depositPct: 100, items: [{ name: "Aso-Ebi Ankara Set, Skirt & Blouse", qty: 6, price: 62000, color: "Royal Blue" }], occasion: "Family Thanksgiving", clothingType: "Skirt & Blouse", branchIdx: 0 },
    { custIdx: 3, type: "READY_MADE", status: "DELIVERED", channel: "WALKIN", daysBack: 74, depositPct: 100, items: [{ prodIdx: 0, name: "Royal Wedding Agbada, 3 Piece Gold Embroidery", qty: 1, price: 245000 }, { prodIdx: 19, name: "Hand-Woven Aso-Oke Cap (Fila)", qty: 1, price: 18000 }], branchIdx: 2 },
    { custIdx: 8, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 66, depositPct: 100, items: [{ name: "Swiss Lace Bridal Reception Gown (Custom)", qty: 1, price: 320000 }], occasion: "Wedding Reception", clothingType: "Gown", fabric: "Swiss Voile Lace, Ivory", branchIdx: 1 },
    { custIdx: 11, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 58, depositPct: 100, items: [{ prodIdx: 12, name: "Navy Herringbone 2-Piece Suit", qty: 1, price: 185000, size: "L" }], branchIdx: 0 },
    { custIdx: 5, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 52, depositPct: 100, items: [{ name: "Executive Kaftan Bundle (Custom, 3 pcs)", qty: 3, price: 78000 }], occasion: "Sallah Wardrobe", clothingType: "Kaftan", branchIdx: 1 },
    { custIdx: 2, type: "READY_MADE", status: "DELIVERED", channel: "WALKIN", daysBack: 45, depositPct: 100, items: [{ prodIdx: 8, name: "Evening Gown, Crimson Silk", qty: 1, price: 210000, size: "M" }], branchIdx: 1 },
    { custIdx: 14, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 40, depositPct: 100, items: [{ name: "Bulk Aso-Ebi, 12 Sets (Custom)", qty: 12, price: 58000 }], occasion: "Client Wedding (Planner)", clothingType: "Skirt & Blouse", branchIdx: 2 },
    { custIdx: 9, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 33, depositPct: 100, items: [{ prodIdx: 5, name: "Senator Full Set, Premium Wear", qty: 2, price: 95000, size: "XL" }, { prodIdx: 23, name: "Embroidered Senator Kaftan Set", qty: 1, price: 105000, size: "XL" }], branchIdx: 0 },
    { custIdx: 12, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 27, depositPct: 100, items: [{ name: "Guild Regalia Gown, Damask (Custom)", qty: 2, price: 145000 }], occasion: "Convocation", clothingType: "Regalia", fabric: "Royal Guara Brocade, Wine", branchIdx: 1 },
    { custIdx: 6, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 21, depositPct: 100, items: [{ prodIdx: 10, name: "Aso-Ebi Ankara Set, Skirt & Blouse", qty: 3, price: 62000 }], branchIdx: 0 },
    { custIdx: 16, type: "READY_MADE", status: "DELIVERED", channel: "WALKIN", daysBack: 14, depositPct: 100, items: [{ prodIdx: 3, name: "Elder Kaftan, Chikkan Embroidery", qty: 2, price: 78000, size: "L" }], branchIdx: 1 },
    { custIdx: 21, type: "CUSTOM", status: "DELIVERED", channel: "WALKIN", daysBack: 9, depositPct: 100, items: [{ name: "Nikkah Modest Gown, Champagne Silk (Custom)", qty: 1, price: 265000 }], occasion: "Nikkah", clothingType: "Gown", fabric: "Italian Silk Satin, Champagne", branchIdx: 1 },
    { custIdx: 10, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 4, depositPct: 100, items: [{ prodIdx: 16, name: "Ladies Silk Co-ord, Champagne", qty: 1, price: 88000, size: "M" }], branchIdx: 2 },
    // ---- DELIVERED, signature shirt line (real ready-to-wear) ----
    { custIdx: 6, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 7, depositPct: 100, items: [{ prodIdx: 31, name: "Golden Feather Print Shirt, Signature", qty: 2, price: 24500, size: "L" }, { prodIdx: 26, name: "Tropical Leaf Print Shirt, Green", qty: 1, price: 18500, size: "M" }], branchIdx: 0 },
    { custIdx: 17, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 6, depositPct: 100, items: [{ prodIdx: 27, name: "Palm Print Resort Shirt, Orange", qty: 3, price: 18500, size: "XL" }], branchIdx: 0 },
    { custIdx: 23, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 5, depositPct: 100, items: [{ prodIdx: 28, name: "Sunset Plaid Shirt, Coral", qty: 2, price: 16500, size: "L" }, { prodIdx: 30, name: "Harbour Stripe Shirt, Multi", qty: 1, price: 16500, size: "L" }], branchIdx: 1 },
    { custIdx: 12, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 3, depositPct: 100, items: [{ prodIdx: 35, name: "Royal Check Shirt, Blue", qty: 4, price: 16500, size: "M" }], branchIdx: 0 },
    { custIdx: 0, type: "READY_MADE", status: "DELIVERED", channel: "ONLINE", daysBack: 2, depositPct: 100, items: [{ prodIdx: 29, name: "Midnight Pinstripe Shirt, Black", qty: 1, price: 17500, size: "L" }], branchIdx: 0 },
    // ---- IN PRODUCTION (8), active production tasks
    { custIdx: 0, type: "CUSTOM", status: "IN_PRODUCTION", channel: "ONLINE", daysBack: 6, depositPct: 60, items: [{ name: "Wedding Agbada, Gold Embroidery (Custom Fit)", qty: 1, price: 275000 }], occasion: "Traditional Wedding", clothingType: "Agbada", fabric: "Royal Guara Brocade, Gold", branchIdx: 0, priority: "EXPRESS" },
    { custIdx: 22, type: "CUSTOM", status: "IN_PRODUCTION", channel: "WALKIN", daysBack: 8, depositPct: 50, items: [{ name: "Bridal Gown, Ivory Pearl Detail (Custom)", qty: 1, price: 380000 }], occasion: "White Wedding", clothingType: "Gown", fabric: "Swiss Voile Lace, Ivory", branchIdx: 0 },
    { custIdx: 13, type: "CUSTOM", status: "IN_PRODUCTION", channel: "WALKIN", daysBack: 10, depositPct: 50, items: [{ name: "Birthday Grand Agbada, Silver Thread (Custom)", qty: 1, price: 232000 }], occasion: "50th Birthday", clothingType: "Agbada", fabric: "Royal Guara Brocade, Gold", branchIdx: 0 },
    { custIdx: 7, type: "CUSTOM", status: "IN_PRODUCTION", channel: "WALKIN", daysBack: 12, depositPct: 50, items: [{ name: "Senator Set, Monogrammed (Custom)", qty: 4, price: 98000 }], occasion: "Staff Uniforms", clothingType: "Senator", branchIdx: 2 },
    { custIdx: 17, type: "CUSTOM", status: "IN_PRODUCTION", channel: "ONLINE", daysBack: 5, depositPct: 50, items: [{ name: "Express Senator, Airport Grey (Custom)", qty: 2, price: 102000 }], occasion: "Conference", clothingType: "Senator", branchIdx: 0, priority: "EXPRESS" },
    { custIdx: 25, type: "CUSTOM", status: "IN_PRODUCTION", channel: "WALKIN", daysBack: 15, depositPct: 50, items: [{ name: "Movie Costume, Royal Court Set (Custom)", qty: 5, price: 185000 }], occasion: "Nollywood Production", clothingType: "Costume", fabric: "Premium Aso-Oke, Emerald", branchIdx: 0 },
    { custIdx: 28, type: "CUSTOM", status: "IN_PRODUCTION", channel: "WALKIN", daysBack: 9, depositPct: 50, items: [{ name: "Ceremonial Robe, Benin Bronze Motif (Custom)", qty: 1, price: 310000 }], occasion: "Royal Ceremony", clothingType: "Robe", fabric: "Premium Aso-Oke, Purple Haze", branchIdx: 1 },
    { custIdx: 30, type: "CUSTOM", status: "IN_PRODUCTION", channel: "ONLINE", daysBack: 3, depositPct: 50, items: [{ name: "Clinic Party Kids Agbada (Custom, 8 pcs)", qty: 8, price: 46000 }], occasion: "Children's Day Party", clothingType: "Kids Agbada", branchIdx: 0 },
    // ---- QUALITY CHECK (3)
    { custIdx: 19, type: "READY_MADE", status: "QUALITY_CHECK", channel: "WALKIN", daysBack: 18, depositPct: 100, items: [{ prodIdx: 12, name: "Navy Herringbone 2-Piece Suit", qty: 3, price: 185000, size: "L" }], branchIdx: 0 },
    { custIdx: 23, type: "CUSTOM", status: "QUALITY_CHECK", channel: "WALKIN", daysBack: 20, depositPct: 100, items: [{ name: "Kano Trade Boubou, Damask (Custom)", qty: 2, price: 132000 }], occasion: "Business Debut", clothingType: "Boubou", fabric: "Royal Guara Brocade, Wine", branchIdx: 1 },
    { custIdx: 26, type: "CUSTOM", status: "QUALITY_CHECK", channel: "WALKIN", daysBack: 16, depositPct: 100, items: [{ name: "Beauty Brand Launch Gown (Custom)", qty: 1, price: 198000 }], occasion: "Brand Launch", clothingType: "Gown", fabric: "Italian Silk Satin, Champagne", branchIdx: 0 },
    // ---- READY (5), awaiting pickup/delivery
    { custIdx: 2, type: "CUSTOM", status: "READY", channel: "WALKIN", daysBack: 24, depositPct: 100, items: [{ name: "Emerald Kaftan Set, Event Ready (Custom)", qty: 2, price: 86000 }], occasion: "Dinner Gala", clothingType: "Kaftan", branchIdx: 1 },
    { custIdx: 6, type: "READY_MADE", status: "READY", channel: "ONLINE", daysBack: 11, depositPct: 100, items: [{ prodIdx: 0, name: "Royal Wedding Agbada, 3 Piece Gold Embroidery", qty: 1, price: 245000, size: "XL" }], branchIdx: 0 },
    { custIdx: 31, type: "READY_MADE", status: "READY", channel: "WALKIN", daysBack: 7, depositPct: 100, items: [{ prodIdx: 24, name: "Peplum Ankara Blouse & Wrap", qty: 2, price: 54000, size: "M" }], branchIdx: 2 },
    { custIdx: 20, type: "CUSTOM", status: "READY", channel: "WALKIN", daysBack: 13, depositPct: 100, items: [{ name: "Modest Abaya Set, Damask (Custom)", qty: 3, price: 92000 }], occasion: "Eid Wardrobe", clothingType: "Abaya", branchIdx: 1 },
    { custIdx: 15, type: "READY_MADE", status: "READY", channel: "WALKIN", daysBack: 5, depositPct: 100, items: [{ prodIdx: 14, name: "Royal Boubou, Sequin Neckline", qty: 1, price: 125000 }], branchIdx: 2 },
    // ---- CONFIRMED (6), paid deposit or full, awaiting production start
    { custIdx: 21, type: "CUSTOM", status: "CONFIRMED", channel: "ONLINE", daysBack: 3, depositPct: 50, items: [{ name: "Wedding Suit, Midnight Tuxedo (Custom)", qty: 1, price: 255000 }], occasion: "White Wedding", clothingType: "Tuxedo", fabric: "Super 150s Suiting Wool, Charcoal", branchIdx: 0 },
    { custIdx: 24, type: "CUSTOM", status: "CONFIRMED", channel: "WALKIN", daysBack: 2, depositPct: 50, items: [{ name: "Film Wardrobe, Village Scene (Custom, 10 pcs)", qty: 10, price: 62000 }], occasion: "Nollywood Production", clothingType: "Costume", branchIdx: 0 },
    { custIdx: 1, type: "READY_MADE", status: "CONFIRMED", channel: "ONLINE", daysBack: 2, depositPct: 100, items: [{ prodIdx: 1, name: "Executive Agbada, Silver Thread", qty: 1, price: 220000, size: "L" }], branchIdx: 0 },
    { custIdx: 27, type: "CUSTOM", status: "CONFIRMED", channel: "WALKIN", daysBack: 1, depositPct: 50, items: [{ name: "Ceremonial Agbada, Bronze Motif (Custom)", qty: 1, price: 288000 }], occasion: "Royal Ceremony", clothingType: "Agbada", branchIdx: 1 },
    { custIdx: 29, type: "READY_MADE", status: "CONFIRMED", channel: "ONLINE", daysBack: 1, depositPct: 100, items: [{ prodIdx: 5, name: "Senator Full Set, Premium Wear", qty: 3, price: 95000, size: "M" }, { prodIdx: 3, name: "Elder Kaftan, Chikkan Embroidery", qty: 2, price: 78000, size: "XL" }], branchIdx: 1 },
    { custIdx: 8, type: "CUSTOM", status: "CONFIRMED", channel: "ONLINE", daysBack: 1, depositPct: 50, items: [{ name: "Anniversary Lace Gown, Ivory (Custom)", qty: 1, price: 240000 }], occasion: "Church Anniversary", clothingType: "Gown", fabric: "French Net Lace, Burgundy", branchIdx: 1 },
    // ---- PENDING (5), awaiting confirmation/quote approval/deposit
    { custIdx: 4, type: "CUSTOM", status: "PENDING", channel: "ONLINE", daysBack: 1, depositPct: 0, items: [{ name: "Aso-Ebi Bundle, 8 Sets (Custom)", qty: 8, price: 60000 }], occasion: "Association Convention", clothingType: "Skirt & Blouse", branchIdx: 0 },
    { custIdx: 18, type: "CUSTOM", status: "PENDING", channel: "ONLINE", daysBack: 0, depositPct: 0, items: [{ name: "Lookbook Shoot Set, Editorial (Custom, 6 looks)", qty: 6, price: 78000 }], occasion: "Fashion Editorial", clothingType: "Editorial", branchIdx: 0 },
    { custIdx: 3, type: "READY_MADE", status: "PENDING", channel: "ONLINE", daysBack: 0, depositPct: 0, items: [{ prodIdx: 13, name: "Black Tie Tuxedo, Shawl Lapel", qty: 1, price: 240000, size: "L" }], branchIdx: 2 },
    { custIdx: 31, type: "CUSTOM", status: "PENDING", channel: "ONLINE", daysBack: 0, depositPct: 0, items: [{ name: "Marine Ball Dinner Jacket (Custom)", qty: 1, price: 210000 }], occasion: "Marine Corps Ball", clothingType: "Suit", branchIdx: 2 },
    { custIdx: 9, type: "CUSTOM", status: "PENDING", channel: "WALKIN", daysBack: 0, depositPct: 0, items: [{ name: "Team Jerseys-Style Ankara Tracksuits (Custom, 15 pcs)", qty: 15, price: 38000 }], occasion: "Academy Anniversary", clothingType: "Tracksuit", branchIdx: 0 },
    // ---- CANCELLED (3)
    { custIdx: 12, type: "CUSTOM", status: "CANCELLED", channel: "ONLINE", daysBack: 30, depositPct: 0, items: [{ name: "Conference Agbada (Custom)", qty: 1, price: 195000 }], occasion: "Conference", clothingType: "Agbada", branchIdx: 1 },
    { custIdx: 24, type: "READY_MADE", status: "CANCELLED", channel: "ONLINE", daysBack: 22, depositPct: 0, items: [{ prodIdx: 22, name: "Leather Paparazzi Shoe, Oxblood", qty: 2, price: 65000 }], branchIdx: 0 },
    { custIdx: 26, type: "CUSTOM", status: "CANCELLED", channel: "ONLINE", daysBack: 18, depositPct: 0, items: [{ name: "Launch Gown, Alternative (Custom)", qty: 1, price: 178000 }], occasion: "Brand Launch", clothingType: "Gown", branchIdx: 0 },
  ];

  let orderCounter = 1;
  const productionPlan: Array<{ orderNo: string; stage: string; status: string; tailorIdx: number; daysBack: number }> = [];
  const createdOrders: Array<{ id: string; orderNo: string; customerId: string; total: number; amountPaid: number; status: string }> = [];

  for (const spec of orderSpecs) {
    const cust = customers[spec.custIdx];
    const branch = [hq, ilesa, hq][spec.branchIdx ?? 0];
    const subtotal = spec.items.reduce((s, it) => s + it.qty * it.price, 0);
    const discount = spec.type === "CUSTOM" && subtotal > 200000 ? Math.round(subtotal * 0.05) : 0;
    const deliveryFee = spec.channel === "ONLINE" ? (subtotal > 150000 ? 0 : 3500) : 0;
    const total = subtotal - discount + deliveryFee;
    const amountPaid = Math.round((total * spec.depositPct) / 100);
    const paymentStatus = amountPaid === 0 ? "UNPAID" : amountPaid >= total ? "PAID" : spec.depositPct === 50 ? "DEPOSIT" : "PARTIAL";
    const orderNo = `ASO-${spec.daysBack >= 30 ? "25" : "26"}${String(((12 - Math.floor(spec.daysBack / 30)) % 12) + 1).padStart(2, "0")}-${String(orderCounter).padStart(4, "0")}`;
    orderCounter++;

    const order = await db.order.create({
      data: {
        orderNo, type: spec.type, channel: spec.channel, customerId: cust.id, branchId: branch.id,
        status: spec.status,
        occasion: spec.occasion, clothingType: spec.clothingType, fabricChoice: spec.fabric,
        designNotes: spec.type === "CUSTOM" ? `Bespoke fitting required. ${spec.clothingType ?? "Outfit"} to match brand-standard Abbeyshow finishing. Reference shared on WhatsApp.` : null,
        subtotal, discount, deliveryFee, total, amountPaid, paymentStatus,
        deliveryDate: daysAhead(Math.max(2, 21 - spec.daysBack), 16, 0),
        deliveryAddress: spec.channel === "ONLINE" ? `${cust.name.split(" ")[0]}'s address on file` : null,
        priority: spec.priority ?? "NORMAL",
        createdAt: daysAgo(spec.daysBack, 10, orderCounter % 60),
        updatedAt: daysAgo(Math.max(0, spec.daysBack - 2), 14, 0),
        items: {
          create: spec.items.map((it) => ({
            productId: it.prodIdx != null ? products[it.prodIdx].id : null,
            name: it.name, quantity: it.qty, unitPrice: it.price, size: it.size, color: it.color,
            description: it.prodIdx != null ? products[it.prodIdx].category : "Bespoke tailoring",
          })),
        },
      },
    });
    createdOrders.push({ id: order.id, orderNo, customerId: cust.id, total, amountPaid, status: spec.status });

    // payments
    if (amountPaid > 0) {
      await db.payment.create({
        data: {
          orderId: order.id, amount: amountPaid,
          method: spec.channel === "WALKIN" ? pick(["CASH", "POS"]) : "BANK_TRANSFER",
          reference: `TRF-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          status: "CONFIRMED", confirmedById: accountant.id, confirmedAt: daysAgo(spec.daysBack, 12, 0),
          createdAt: daysAgo(spec.daysBack, 11, 30),
        },
      });
    } else if (spec.status === "PENDING" && rand() > 0.4) {
      // customer says they've transferred, awaiting confirmation
      await db.payment.create({
        data: {
          orderId: order.id, amount: Math.round(total * 0.5), method: "BANK_TRANSFER",
          reference: `TRF-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          status: "PENDING", proofNote: "Customer sent transfer receipt via WhatsApp",
          createdAt: daysAgo(0, 9, 15),
        },
      });
    }

    // production tasks for active orders
    if (["IN_PRODUCTION", "QUALITY_CHECK", "READY"].includes(spec.status)) {
      const stagePlan = spec.status === "IN_PRODUCTION"
        ? pick([["CUTTING", "IN_PROGRESS"], ["STITCHING", "IN_PROGRESS"], ["FINISHING", "IN_PROGRESS"]])
        : spec.status === "QUALITY_CHECK"
          ? ["QUALITY_CHECK", "IN_PROGRESS"]
          : ["READY", "COMPLETED"];
      productionPlan.push({
        orderNo, stage: stagePlan[0], status: stagePlan[1],
        tailorIdx: randInt(0, tailors.length - 1),
        daysBack: spec.daysBack,
      });
      // completed earlier stages
      const stageOrder = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"];
      const currentIdx = stageOrder.indexOf(stagePlan[0]);
      for (let s = 0; s < currentIdx; s++) {
        await db.productionTask.create({
          data: {
            orderId: order.id, stage: stageOrder[s], status: "COMPLETED",
            tailorId: tailors[randInt(0, tailors.length - 1)].id, assignedById: prodMgr.id,
            deadline: daysAgo(spec.daysBack - 4, 17, 0), startedAt: daysAgo(spec.daysBack - 1, 9, 0),
            completedAt: daysAgo(Math.max(0, spec.daysBack - 2 - s), 16, 30),
            createdAt: daysAgo(spec.daysBack - 1, 9, 0),
          },
        });
      }
      await db.productionTask.create({
        data: {
          orderId: order.id, stage: stagePlan[0], status: stagePlan[1],
          tailorId: tailors[productionPlan[productionPlan.length - 1].tailorIdx].id,
          assignedById: prodMgr.id,
          notes: stagePlan[0] === "STITCHING" ? "Hand embroidery in progress, keep grain aligned." : null,
          deadline: daysAhead(Math.max(1, 14 - spec.daysBack), 17, 0),
          startedAt: stagePlan[1] !== "PENDING" ? daysAgo(Math.max(0, spec.daysBack - 2), 9, 0) : null,
          createdAt: daysAgo(spec.daysBack, 15, 0),
        },
      });
    }
  }

  // ---------- EXPENSES ----------
  const expenseDefs: Array<[string, string, number, number]> = [
    ["RENT", "Head office rent, St Michaels Road", 450000, 90], ["RENT", "Ilesa showroom rent", 600000, 89],
    ["SALARIES", "Aba head office staff salaries, Nov", 1450000, 84], ["SALARIES", "Ilesa showroom salaries, Nov", 780000, 83],
    ["MATERIALS", "Fabric restock, Kano Textile House", 920000, 78], ["UTILITIES", "Generator diesel + power", 215000, 76],
    ["MARKETING", "Instagram ads, December campaign", 180000, 70], ["EQUIPMENT", "Industrial embroidery machine service", 145000, 65],
    ["MATERIALS", "Lace restock, Lagos Lace Boutique", 640000, 60], ["TRANSPORT", "Fabric haulage Kano-Lagos", 96000, 55],
    ["SALARIES", "December salaries, all branches", 2680000, 52], ["RENT", "Head office rent, Dec", 850000, 50],
    ["RENT", "Ilesa showroom rent, Dec", 600000, 49],
    ["UTILITIES", "Electricity + water, all branches", 186000, 44], ["MATERIALS", "Ankara bulk purchase, Vlisco", 480000, 38],
    ["MARKETING", "Influencer collab, 2 creators", 250000, 34], ["EQUIPMENT", "New sewing machines x3", 540000, 30],
    ["MISC", "Store branding refresh", 120000, 26], ["SALARIES", "Tailor overtime, express orders", 165000, 20],
    ["MATERIALS", "Accessories restock (gele, caps, beads)", 210000, 15], ["UTILITIES", "Diesel top-up", 98000, 10],
    ["TRANSPORT", "Order deliveries, December", 84000, 6], ["MISC", "Packaging & branded bags", 76000, 3],
  ];
  for (const [category, description, amount, daysBack] of expenseDefs) {
    await db.expense.create({
      data: {
        category, description, amount,
        branchId: description.includes("Ilesa") ? ilesa.id : hq.id,
        date: daysAgo(daysBack, 9, 30), createdById: accountant.id,
      },
    });
  }

  // ---------- APPOINTMENTS ----------
  const apptDefs: Array<[number, number, string]> = [
    [0, 0, "FITTING"], [1, 0, "MEASUREMENT"], [2, 1, "DELIVERY"], [3, 2, "FITTING"],
    [4, 4, "CONSULTATION"], [5, 6, "FITTING"], [-2, 0, "FITTING"], [-4, 2, "CONSULTATION"],
  ];
  for (const [offset, custIdx, type] of apptDefs) {
    await db.appointment.create({
      data: {
        customerId: customers[custIdx].id, type,
        date: offset >= 0 ? daysAhead(offset * 2 + 1, 11, 0) : daysAgo(-offset * 2, 11, 0),
        time: pick(["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM"]),
        branchId: branches[custIdx % 2].id,
        status: offset >= 0 ? "SCHEDULED" : "COMPLETED",
      },
    });
  }

  // ---------- BLOG ----------
  const posts: Array<[string, string, string, string, string]> = [
    ["The Royal Return of Agbada: Why Grand Boubou Owns 2026 Celebrations", "STYLE_GUIDE", "From Ojude Oba to society weddings, the three-piece agbada is back, and bolder. Here is how Abbeyshowoutfit cuts, embroiders and finishes the season's most commanding silhouette.", "Earlier this century, the agbada was reserved for chiefs and grand ceremonies. Today, it commands every red carpet worth watching.\n\nAt Abbeyshowoutfit, our agbada begins with fabric selection, guara brocade and premium aso-oke woven for structure. The embroidery is guided by hand, sometimes taking 40 hours for a single chest plate.\n\nOur tailoring formula is simple: structure in the shoulder, drape in the flare, discipline in the sleeve. A royal agbada should stand in a doorway before the man wearing it does.\n\nFor 2026 we are seeing deeper jewel tones, emerald, oxblood, and midnight, threaded with antique gold. The monogram return is real: initials are now embroidered into the inner lapel like a signature.", "Funmi Adeleke"],
    ["Inside the Atelier: How a Custom Suit Comes to Life in 21 Days", "BEHIND_SCENES", "Twenty-one days. Nine pairs of hands. One suit. We walk you through the Abbeyshowoutfit production line from measurement to final press.", "Day 1-2: Measurement & consultation. Our senior sales officer records 24 data points, from neck to inseam, noting posture and shoulder slope.\n\nDay 3-5: Pattern drafting. Every client has a paper block stored in our archive, some spanning a decade of revisions.\n\nDay 6-9: Cutting & canvassing. Fabric is rested, then cut single-ply.\n\nDay 10-16: Stitching. Hand-padded lapels, functional cuffs, and our signature gold-threaded interior taping.\n\nDay 17-19: Finishing. Buttonholes by hand, press under 120 degrees.\n\nDay 20-21: Quality check and final fitting. Nothing leaves the atelier unless the mirror test passes, when you forget you are wearing it.", "Kofi Mensah"],
    ["Fabric Spotlight: Identifying Genuine Swiss Voile Lace", "FABRIC_SPOTLIGHT", "Swiss voile lace is the crown of Nigerian occasion-wear, and the most counterfeited fabric in the market. Here is our buyer's checklist.", "Genuine Swiss voile lace carries a crisp, dry hand-feel and a clean reverse side. Hold it to light: the cotton ground should weave evenly with no clouding.\n\nStretch test: real voile recovers without distortion. Burn test (on a thread): cotton smells like paper; polyester melts into beads.\n\nWe source directly through two vetted distributors and reject any batch failing our three-point inspection. When you order a lace gown from Abbeyshowoutfit, you are buying verified fabric, our batch codes are sewn into your garment's inner seam.", "Ngozi Eze"],
    ["Lookbook: The Emerald Hour, Evening Collection 2026", "LOOKBOOK", "Shot at dusk in the heart of Aba, our evening collection explores emerald, champagne and midnight silk under city light.", "The Emerald Hour collection is our love letter to the golden hour over St Michaels Road. Champagne silk co-ords catch the last light; crimson gowns hold it after dark.\n\nEvery piece is cut for movement, dinner-to-dance transition built into the lining. The collection drops in our Aba head office, the Ilesa showroom and online this December, with made-to-measure slots opening on the platform.", "Tolu Bajulaiye"],
    ["Five Measurement Mistakes That Ruin a Perfect Outfit", "STYLE_GUIDE", "Even premium fabric cannot save a suit built on bad measurements. Our head tailor lists the five errors we see most, and how we correct them.", "1. Measuring over thick clothing. We measure over a light shirt, bulk adds phantom inches.\n2. The 'temporary waist'. Clients hold their breath and pull in. Your outfit should fit the real you.\n3. Ignoring shoulder slope. One centimeter of drop changes the whole drape.\n4. Guessing inseam from old trousers. Trousers stretch; our tape does not lie.\n5. Skipping the re-measure. Bodies change. We re-measure every returning client after 12 months, it is free, and it is why our refit rate is under 2%.", "Ibrahim Sule"],
    ["Abbeyshowoutfit Opens Scholarship Slots at the Fashion Academy", "NEWS", "Ten full scholarship slots for the 2026 Pattern Drafting & Illustration cohort, applications open this January.", "Our academy has trained over 400 tailors since 2019. This year, the Managing Director approved ten full scholarships for the flagship Pattern Drafting & Illustration course.\n\nApplicants aged 16-35 from any state may apply. Selection is need-and-merit based, with interviews in January and classes beginning March at the Aba head office.\n\nGod is the Great Designer, and we believe the next great designers are already among us, waiting for a chance.", "Adewale Abiodun"],
  ];
  for (let i = 0; i < posts.length; i++) {
    const [title, category, excerpt, content, author] = posts[i];
    await db.blogPost.create({
      data: {
        title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60),
        excerpt, content, category, author,
        tags: category === "NEWS" ? "academy,scholarship" : "fashion,abbeyshowoutfit",
        published: true, publishedAt: daysAgo(60 - i * 9, 9, 0), views: randInt(180, 2400),
      },
    });
  }

  // ---------- TESTIMONIALS ----------
  const testimonialDefs: Array<[string, string, string, number]> = [
    ["Adebola Williams", "Media Entrepreneur, Lagos", "The gold agbada Abbeyshow made for Ojude Oba stopped traffic. Three people at the festival collected their card details from me on the spot.", 5],
    ["Fatima Bello-Ruqayyah", "Estate Developer, Abuja", "Their measurement discipline is unmatched. My gown fit like it was poured on me. This is my third year, six outfits, zero complaints.", 5],
    ["Chukwuemeka Anyanwu", "Oil & Gas Executive, PH", "From quote to delivery, everything lived on their platform. I could see my suit moving from cutting to stitching on my phone. Game changer.", 5],
    ["Ololade Adeyemi", "Legal Practitioner, Lagos", "Coordinated aso-ebi for 60 family members through them. Not one mismatched fabric batch. Professionalism at a royal standard.", 5],
    ["Tunde Bakare", "Football Academy Owner, Lagos", "They dressed our entire academy for our anniversary. Express timeline, honest pricing, premium finish.", 4],
    ["Halima Suleiman", "Pharmacist, Abuja", "The Swiss lace they used for my Nikkah was verified original, they even showed me the batch test. Trust earned.", 5],
    ["Femi Adeyanju", "Tech Founder, Lagos", "Deposit, balance, production progress, all visible in my dashboard. I have never had this much visibility with a tailor.", 5],
    ["Funke Akindele-Ojo", "Nollywood Producer, Lagos", "Costume contracts are stressful. Abbeyshow delivered 47 period pieces on a schedule we thought was impossible.", 5],
  ];
  for (const [name, role, content, rating] of testimonialDefs) {
    await db.testimonial.create({ data: { name, role, content, rating, approved: true } });
  }

  // ---------- ACADEMY ----------
  const ev1 = await db.academyEvent.create({
    data: {
      title: "Fashion Illustration Fundamentals, Weekend Intensive", type: "WORKSHOP", mode: "PHYSICAL",
      description: "Two-day intensive on fashion figure drawing, croquis construction and colour rendering with gouache. All materials included.",
      facilitator: "Temi Ogunbanjo (Guest) + Abbeyshow Design Team", fee: 45000, capacity: 30,
      startDate: daysAhead(18, 10, 0), endDate: daysAhead(19, 16, 0), location: "Lekki Flagship Studio, Lagos",
    },
  });
  const ev2 = await db.academyEvent.create({
    data: {
      title: "Pattern Drafting & Garment Construction, 12-Week Course", type: "COURSE", mode: "HYBRID",
      description: "Flagship academy programme. Blocks, slopers, dart manipulation and full garment construction with production-floor practice.",
      facilitator: "Kofi Mensah & Senior Tailors", fee: 180000, capacity: 20,
      startDate: daysAhead(45, 9, 0), endDate: daysAhead(129, 16, 0), location: "Aba Head Office + Virtual",
    },
  });
  const ev3 = await db.academyEvent.create({
    data: {
      title: "Fashion Business & Pricing Masterclass (Virtual)", type: "SEMINAR", mode: "VIRTUAL",
      description: "Costing, pricing psychology, client management and building a fashion brand that scales. Live on Zoom with replay access.",
      facilitator: "Adebayo Abiodun (MD)", fee: 15000, capacity: 200,
      startDate: daysAhead(9, 18, 0), endDate: daysAhead(9, 20, 0), location: "Zoom",
    },
  });
  const regNames = ["Chiamaka Okoro", "Rukayat Balogun", "Blessing Etim", "Ibrahim Danladi", "Adaeze Kalu", "Moses Ette", "Fatima Bello-Ruqayyah", "Damilola Ajayi", "Kelechi Nwafor", "Halima Suleiman", "Grace Udom", "Samuel Ojo"];
  for (let i = 0; i < regNames.length; i++) {
    const ev = i < 5 ? ev1 : i < 9 ? ev2 : ev3;
    await db.academyRegistration.create({
      data: { eventId: ev.id, name: regNames[i], email: `${regNames[i].toLowerCase().replace(/ /g, ".")}@gmail.com`, phone: `+234 80${randInt(10, 99)} ${randInt(100, 999)} ${randInt(1000, 9999)}`, paid: i % 3 !== 0, status: i % 3 === 0 ? "REGISTERED" : "CONFIRMED" },
    });
  }

  // ---------- CONTACT MESSAGES ----------
  const contactDefs: Array<[string, string, string, string]> = [
    ["Miriam Ojo", "miriam.ojo@gmail.com", "+234 803 123 4567", "I need 20 aso-ebi sets for a March wedding in Ibadan. Do you handle out-of-state delivery?"],
    ["Dan Princewill", "dan.prince@outlook.com", "+234 812 987 6543", "Corporate uniforms for our 40-man hotel staff. Can you visit our site in PH for measurements?"],
    ["Halima Bala", "halimabala@gmail.com", "+234 806 456 7890", "What is the price range for a custom bridal gown with lace supplied by us?"],
  ];
  for (const [name, email, phone, message] of contactDefs) {
    await db.contactMessage.create({ data: { name, email, phone, subject: "Enquiry from website", message, createdAt: daysAgo(randInt(1, 6), 12, 0) } });
  }

  // ---------- NOTIFICATIONS ----------
  await db.notification.createMany({
    data: [
      { userId: md.id, title: "Bank transfer awaiting confirmation", message: "2 pending bank-transfer payments need confirmation before production starts.", type: "WARNING", link: "/admin/orders", createdAt: daysAgo(0, 9, 20) },
      { userId: md.id, title: "Weekly performance ready", message: "Revenue is up 23% week-over-week across all branches.", type: "SUCCESS", link: "/admin/reports", createdAt: daysAgo(0, 8, 0) },
      { role: "PRODUCTION_MANAGER", title: "Express order assigned", message: "ASO-2602-0009 (Express) needs staging, delivery promise in 12 days.", type: "WARNING", link: "/admin/production", createdAt: daysAgo(1, 10, 0) },
      { role: "STOREKEEPER", title: "Low stock alert", message: "Mulberry Silk, Crimson (6yds) and Premium Aso-Oke, Purple Haze (8yds) below reorder level.", type: "DANGER", link: "/admin/inventory", createdAt: daysAgo(0, 7, 45) },
      { userId: demoUser.id, title: "Your outfit is in stitching", message: "Your Wedding Agbada is being hand-embroidered. Fitting appointment invite follows on WhatsApp.", type: "INFO", link: "/account", createdAt: daysAgo(1, 15, 0) },
    ],
  });

  // ---------- STOCK MOVEMENTS ----------
  await db.stockMovement.createMany({
    data: [
      { fabricId: fabrics["FB-ANK-008"].id, type: "IN", quantity: 100, reference: "PO-8891", note: "Vlisco December batch", createdById: storekeeper.id, createdAt: daysAgo(30, 10, 0) },
      { fabricId: fabrics["FB-LAC-003"].id, type: "OUT", quantity: 24, reference: "ASO-2511-0002", note: "Bridal party production", createdById: storekeeper.id, createdAt: daysAgo(20, 11, 0) },
      { fabricId: fabrics["FB-GUA-001"].id, type: "OUT", quantity: 14, reference: "ASO-2601-0001", note: "Gold agbada commission", createdById: storekeeper.id, createdAt: daysAgo(6, 12, 0) },
      { fabricId: fabrics["FB-LAC-004"].id, type: "ADJUSTMENT", quantity: -4, reference: "ADJ-2231", note: "Cutting floor reconciliation", createdById: storekeeper.id, createdAt: daysAgo(8, 17, 0) },
    ],
  });

  // ---------- CUSTOMER SPEND STATS ----------
  for (const c of customers) {
    const delivered = await db.order.findMany({
      where: { customerId: c.id, status: { in: ["DELIVERED", "READY"] } },
      select: { total: true, amountPaid: true },
    });
    const totalSpent = delivered.reduce((s, o) => s + o.amountPaid, 0);
    const points = Math.round(totalSpent / 1000);
    const tier = points >= 500 ? "PLATINUM" : points >= 250 ? "GOLD" : points >= 100 ? "SILVER" : "BRONZE";
    await db.customer.update({ where: { id: c.id }, data: { totalSpent, loyaltyPoints: points, loyaltyTier: tier } });
  }

  const counts = {
    branches: await db.branch.count(), users: await db.user.count(), customers: await db.customer.count(),
    products: await db.product.count(), fabrics: await db.fabric.count(), orders: await db.order.count(),
    payments: await db.payment.count(), production: await db.productionTask.count(),
    posts: await db.blogPost.count(), testimonials: await db.testimonial.count(), events: await db.academyEvent.count(),
  };
  console.log("Seed complete:", JSON.stringify(counts));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
