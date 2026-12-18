// server.ts
import "dotenv/config";
import express from "express";
import fs3 from "node:fs";
import os2 from "node:os";
import path3 from "node:path";
import crypto3 from "node:crypto";
import { z as z2 } from "zod";

// server/auth.ts
import crypto from "node:crypto";

// server/cmsDefaults.ts
var ALL_PERMISSIONS = [
  "overview",
  "analytics",
  "operations",
  "kitchen",
  "menu",
  "inventory",
  "customers",
  "marketing",
  "cms",
  "design",
  "finance",
  "system",
  "users"
];
var ROLE_PERMISSIONS = {
  super_admin: [...ALL_PERMISSIONS],
  restaurant_manager: [
    "overview",
    "analytics",
    "operations",
    "kitchen",
    "menu",
    "inventory",
    "customers",
    "marketing",
    "cms",
    "design"
  ],
  order_manager: ["overview", "operations", "kitchen", "customers"],
  kitchen_staff: ["overview", "kitchen", "inventory"],
  marketing_manager: ["overview", "analytics", "customers", "marketing", "cms"],
  content_editor: ["overview", "cms", "design", "menu"],
  financial_manager: ["overview", "analytics", "finance"]
};
var ROLE_LABELS = {
  super_admin: "Super Admin",
  restaurant_manager: "Restaurant Manager",
  order_manager: "Order Manager",
  kitchen_staff: "Kitchen Staff",
  marketing_manager: "Marketing Manager",
  content_editor: "Content Editor",
  financial_manager: "Financial Manager"
};
var ASSETS = {
  heroSalon: "/src/assets/images/hero_dining_salon_1797610729444.jpg",
  pekingDuck: "/src/assets/images/dish_peking_duck_1797610728310.jpg",
  dimSum: "/src/assets/images/dish_dimsum_basket_1797610730242.jpg",
  wokNoodles: "/src/assets/images/dish_wok_noodles_1797610728102.jpg",
  spicyTofu: "/src/assets/images/dish_spicy_tofu_1797610731169.jpg",
  chefPortrait: "/src/assets/images/chef_plating_portrait_1797610731289.jpg"
};
function createDefaultDashboardLayout() {
  return [
    { id: "w-rev", type: "revenue_overview", title: "Revenue Overview", visible: true, span: 1 },
    { id: "w-orders", type: "today_orders", title: "Today's Orders", visible: true, span: 1 },
    { id: "w-pending", type: "pending_orders", title: "Pending Queue", visible: true, span: 1 },
    { id: "w-resv", type: "active_reservations", title: "Active Reservations", visible: true, span: 1 },
    { id: "w-sales", type: "sales_chart", title: "Revenue & Expense Trend", visible: true, span: 2 },
    { id: "w-status", type: "order_status", title: "Order Status Distribution", visible: true, span: 1 },
    { id: "w-pop", type: "popular_dishes", title: "Best-Selling Dishes", visible: true, span: 1 },
    { id: "w-tx", type: "recent_transactions", title: "Recent Transactions", visible: true, span: 2 },
    { id: "w-stock", type: "low_stock", title: "Low-Stock Alerts", visible: true, span: 1 },
    { id: "w-cust", type: "customer_activity", title: "Customer Activity", visible: true, span: 1 },
    { id: "w-reviews", type: "recent_reviews", title: "Recent Reviews", visible: true, span: 1 },
    { id: "w-perf", type: "business_performance", title: "Business Performance", visible: true, span: 1 }
  ];
}
function createDefaultWebsiteConfig(brandName = "QINGLAN", tagline = "Contemporary Jiangnan & Hearth Dining") {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    header: {
      showHeader: true,
      sticky: true,
      brandName,
      tagline,
      ctaText: "Reserve Table",
      ctaHref: "#reserve",
      navItems: [
        { id: "nav-home", label: "Home", href: "#top", type: "section", visible: true },
        { id: "nav-story", label: "Our Story", href: "#story", type: "section", visible: true },
        { id: "nav-menu", label: "Menu", href: "#menu", type: "section", visible: true },
        { id: "nav-signature", label: "Signatures", href: "#signature", type: "section", visible: true },
        { id: "nav-offers", label: "Special Offers", href: "#offers", type: "section", visible: true },
        { id: "nav-gallery", label: "Gallery", href: "#gallery", type: "section", visible: true },
        { id: "nav-visit", label: "Contact", href: "#visit", type: "section", visible: true }
      ]
    },
    footer: {
      description: "Contemporary Jiangnan dining, cedar-aged Peking duck, and single-origin teas served inside Mercer Courtyard.",
      copyright: `\xA9 ${(/* @__PURE__ */ new Date()).getFullYear()} ${brandName}. All rights reserved.`,
      newsletterEnabled: true,
      columns: [
        {
          id: "fc-dine",
          heading: "Dining",
          links: [
            { label: "Seasonal Menu", href: "#menu" },
            { label: "Signature Plates", href: "#signature" },
            { label: "Special Offers", href: "#offers" },
            { label: "Gallery", href: "#gallery" }
          ]
        },
        {
          id: "fc-visit",
          heading: "Visit",
          links: [
            { label: "Our Philosophy", href: "#story" },
            { label: "Reservations", href: "#reserve" },
            { label: "Private Dining", href: "#visit" },
            { label: "Admin Studio", href: "#/admin" }
          ]
        }
      ],
      socials: [
        { label: "Instagram", url: "https://instagram.com" },
        { label: "Resy", url: "https://resy.com" }
      ],
      paymentBadges: ["Visa", "Mastercard", "Apple Pay", "Amex"]
    },
    homepageSections: [
      {
        id: "sec-hero",
        type: "hero",
        title: "Still Water, Living Fire.",
        subtitle: "Contemporary Jiangnan & Hearth Dining \xB7 West SoHo",
        body: "Hand-pleated soup dumplings, 21-day cedar-aged Peking duck, and rare mountain teas presented inside a rain-misted bamboo courtyard.",
        ctaText: "Explore the Menu",
        ctaHref: "#menu",
        image: ASSETS.pekingDuck,
        backgroundStyle: "default",
        layoutVariant: "circular",
        visible: true
      },
      {
        id: "sec-atmo",
        type: "atmosphere",
        title: "Dining Room Atmosphere",
        subtitle: "Synced to your local time",
        body: "Shift effortlessly between Celadon Mist morning light, Terracotta afternoon warmth, Amber Lantern dusk, and Midnight Jade evenings.",
        ctaText: "",
        ctaHref: "",
        backgroundStyle: "surface",
        layoutVariant: "circular",
        visible: true
      },
      {
        id: "sec-sig",
        type: "signature",
        title: "Signatures From The Hearth",
        subtitle: "01. House Icons",
        body: "Our most celebrated courses, hand-pleated and fire-roasted fresh to order.",
        ctaText: "Browse Full Menu",
        ctaHref: "#menu",
        backgroundStyle: "default",
        layoutVariant: "circular",
        visible: true
      },
      {
        id: "sec-phil",
        type: "radial_philosophy",
        title: "Four Pillars of the Hearth",
        subtitle: "02. Craft & Origin",
        body: "Explore the four circular pillars behind Executive Chef Mei-Lin Zhou\u2019s kitchen.",
        ctaText: "View Signature",
        ctaHref: "#menu",
        image: ASSETS.chefPortrait,
        backgroundStyle: "surface",
        layoutVariant: "circular",
        visible: true
      },
      {
        id: "sec-offers",
        type: "promo_banner",
        title: "Seasonal Privileges & Offers",
        subtitle: "Direct Guest Invitations",
        body: "Copy any privilege code below and apply it inside your order bag during checkout.",
        ctaText: "Order Now",
        ctaHref: "#menu",
        backgroundStyle: "default",
        layoutVariant: "grid",
        visible: true
      },
      {
        id: "sec-menu",
        type: "menu_explorer",
        title: "Circular Category & Menu Explorer",
        subtitle: "03. Seasonal Repertoire",
        body: "Select a circular category below to explore handcrafted starters, soups, dumplings, hearth roasts, and single-origin teas.",
        ctaText: "",
        ctaHref: "",
        backgroundStyle: "default",
        layoutVariant: "circular",
        visible: true
      },
      {
        id: "sec-exp",
        type: "experiences",
        title: "Crafted for Every Gathering",
        subtitle: "Ways to Dine",
        body: "From candlelit tables for two to private tea-room banquets and doorstep dining.",
        ctaText: "Reserve Table",
        ctaHref: "#reserve",
        backgroundStyle: "surface",
        layoutVariant: "grid",
        visible: true
      },
      {
        id: "sec-gallery",
        type: "gallery",
        title: "Light Across Stone & Smoke",
        subtitle: "Inside Mercer Courtyard",
        body: "Architectural stillness paired with open carbon-steel flame.",
        ctaText: "Reserve Your Table",
        ctaHref: "#reserve",
        image: ASSETS.heroSalon,
        backgroundStyle: "default",
        layoutVariant: "editorial",
        visible: true
      },
      {
        id: "sec-voices",
        type: "testimonials",
        title: "Voices From the Dining Room",
        subtitle: "04. Guest Impressions",
        body: "Reflections from guests, critics, and regular patrons.",
        ctaText: "",
        ctaHref: "",
        backgroundStyle: "default",
        layoutVariant: "grid",
        visible: true
      },
      {
        id: "sec-visit",
        type: "contact",
        title: "Mercer Courtyard",
        subtitle: "05. Visit & Private Dining",
        body: "Inquire about Private Tea Room buyouts for up to 10 guests, bespoke tea flights, dietary menus, or media requests.",
        ctaText: "Send Inquiry",
        ctaHref: "#visit",
        backgroundStyle: "surface",
        layoutVariant: "editorial",
        visible: true
      }
    ],
    pages: [
      {
        id: "pg-home",
        slug: "home",
        title: "Home",
        metaTitle: `${brandName} \u2014 ${tagline}`,
        metaDescription: "Contemporary Jiangnan dining featuring cedar-aged Peking duck, truffle soup dumplings, and single-origin mountain teas.",
        heroHeading: "Still Water, Living Fire.",
        heroSubheading: "A contemporary Chinese dining room rooted in wood-fire restraint and seasonal Jiangnan ingredients.",
        layout: "wide",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-about",
        slug: "about",
        title: "About",
        metaTitle: `Our Story \u2014 ${brandName}`,
        metaDescription: "Learn about Chef Mei-Lin Zhou and our four culinary principles.",
        heroHeading: "Rooted in Jiangnan Craft",
        heroSubheading: "Over fourteen years shaping quiet hospitality, cedar-aging craft, and heirloom fermentation.",
        layout: "editorial",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [
          {
            id: "b-about-1",
            heading: "Our Courtyard Philosophy",
            body: "We source seasonal produce from Hudson Valley growers and rare single-origin teas directly from Hangzhou family terraces.",
            image: ASSETS.heroSalon
          }
        ],
        updatedAt: now
      },
      {
        id: "pg-menu",
        slug: "menu",
        title: "Menu",
        metaTitle: `Seasonal Menu \u2014 ${brandName}`,
        metaDescription: "Explore 12 curated Chinese dining categories crafted daily.",
        heroHeading: "Seasonal Repertoire",
        heroSubheading: "Hand-pleated dim sum, high-flame wok noodles, wood-fired duck, and rare teas.",
        layout: "wide",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-food-details",
        slug: "food-details",
        title: "Food Details",
        metaTitle: `Dish Craft & Ingredients \u2014 ${brandName}`,
        metaDescription: "Ingredient provenance, spice profiles, and chef notes.",
        heroHeading: "Craft, Origin & Pairing",
        heroSubheading: "Every dish lists preparation times, dietary notes, and customizable accompaniments.",
        layout: "standard",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-gallery",
        slug: "gallery",
        title: "Gallery",
        metaTitle: `Gallery \u2014 ${brandName}`,
        metaDescription: "Moments from Mercer Courtyard, the bamboo salon, and our hearth pass.",
        heroHeading: "Light Across Stone & Smoke",
        heroSubheading: "Captured during morning tea service and candlelit dinner.",
        layout: "wide",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-contact",
        slug: "contact",
        title: "Contact",
        metaTitle: `Visit & Contact \u2014 ${brandName}`,
        metaDescription: "Directions, hours, and private tea room inquiries.",
        heroHeading: "Visit Mercer Courtyard",
        heroSubheading: "48 Mercer Courtyard, West SoHo, New York.",
        layout: "standard",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-reservations",
        slug: "reservations",
        title: "Reservations",
        metaTitle: `Reservations \u2014 ${brandName}`,
        metaDescription: "Reserve the Main Salon, Bamboo Courtyard, Hearth Counter, or Private Tea Room.",
        heroHeading: "Reserve Your Evening",
        heroSubheading: "Live seating availability across four intimate dining zones.",
        layout: "standard",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-offers",
        slug: "offers",
        title: "Special Offers",
        metaTitle: `Special Offers \u2014 ${brandName}`,
        metaDescription: "Direct guest privileges, welcome credits, and seasonal tea-hour invitations.",
        heroHeading: "Seasonal Invitations",
        heroSubheading: "Exclusive privileges for online pickup, delivery, and courtyard dining.",
        layout: "standard",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [],
        updatedAt: now
      },
      {
        id: "pg-faq",
        slug: "faq",
        title: "FAQ",
        metaTitle: `Frequently Asked Questions \u2014 ${brandName}`,
        metaDescription: "Dietary accommodations, Peking duck pre-orders, private dining, and delivery coverage.",
        heroHeading: "Guest Guide & FAQ",
        heroSubheading: "Everything to know before visiting or ordering from Qinglan.",
        layout: "editorial",
        visible: true,
        published: true,
        isSystem: true,
        blocks: [
          {
            id: "b-faq-1",
            heading: "Do I need to pre-order the 21-Day Peking Duck?",
            body: "We roast limited batches each evening. Guests are welcome to note whole duck requests when booking a table."
          },
          {
            id: "b-faq-2",
            heading: "Do you accommodate vegetarian, vegan, and gluten-free guests?",
            body: "Yes. Dedicated Buddhist temple vegetarian plates, tamari preparations, and allergen customizations are available across the menu."
          }
        ],
        updatedAt: now
      }
    ],
    popup: {
      enabled: false,
      title: "Welcome to Qinglan",
      message: "Receive 15% off your first evening delivery or pickup order with code LANTERN15.",
      couponCode: "LANTERN15",
      ctaText: "Apply Privilege",
      delaySeconds: 5
    },
    seo: {
      defaultTitle: `${brandName} \u2014 ${tagline}`,
      defaultDescription: "Contemporary Chinese fine dining rooted in wood-fire restraint, cedar-aged Peking duck, hand-pleated dim sum, and single-origin teas.",
      ogImage: ASSETS.heroSalon,
      robotsIndex: true,
      keywords: "Jiangnan dining, Peking duck, soup dumplings, SoHo Chinese restaurant, private tea room"
    },
    design: {
      typography: {
        displayFont: "Cormorant Garamond",
        bodyFont: "Plus Jakarta Sans",
        baseScale: 1
      },
      components: {
        cardVariant: "circular",
        buttonShape: "pill",
        radiusScale: "generous",
        circularImageScale: "standard",
        showDecorativeRings: true,
        cardShadow: "subtle",
        hoverAnimation: "scale",
        spacingScale: "comfortable"
      },
      themeSchedule: {
        autoEnabled: true,
        morningStart: 5,
        afternoonStart: 12,
        eveningStart: 17,
        nightStart: 20,
        manualOverride: "none"
      },
      themes: {
        morning: {
          label: "Morning",
          edition: "Celadon Mist",
          isDark: false,
          bg: "#F5F4EE",
          surface: "#EAE8DF",
          elevated: "#FFFFFF",
          ink: "#1A2621",
          muted: "#56665E",
          border: "#D4D2C5",
          accent: "#275849",
          accentHover: "#1E4438",
          accentInk: "#F5F4EE",
          secondary: "#BA7752",
          photoBrightness: 1.03,
          photoSaturate: 0.96
        },
        afternoon: {
          label: "Afternoon",
          edition: "Terracotta Courtyard",
          isDark: false,
          bg: "#F7EFE5",
          surface: "#ECE0D1",
          elevated: "#FFFBF5",
          ink: "#2B1D17",
          muted: "#6E5447",
          border: "#DECBB7",
          accent: "#B34B2B",
          accentHover: "#943B20",
          accentInk: "#FFFBF5",
          secondary: "#485F40",
          photoBrightness: 1.02,
          photoSaturate: 1.1
        },
        evening: {
          label: "Evening",
          edition: "Amber Lantern",
          isDark: true,
          bg: "#21161B",
          surface: "#2C1E24",
          elevated: "#36252C",
          ink: "#F4EAE2",
          muted: "#BCA4A0",
          border: "#46313A",
          accent: "#D68A59",
          accentHover: "#E09B6D",
          accentInk: "#1D1216",
          secondary: "#B16468",
          photoBrightness: 0.95,
          photoSaturate: 1.08
        },
        night: {
          label: "Night",
          edition: "Midnight Jade",
          isDark: true,
          bg: "#0C1417",
          surface: "#131F24",
          elevated: "#1A2A30",
          ink: "#ECF1EE",
          muted: "#8FA4A0",
          border: "#233840",
          accent: "#52A48E",
          accentHover: "#67B7A1",
          accentInk: "#081214",
          secondary: "#CCA66B",
          photoBrightness: 0.9,
          photoSaturate: 1.03
        }
      }
    }
  };
}
function createDefaultWebsiteConfigStore(brandName = "QINGLAN", tagline = "Contemporary Jiangnan & Hearth Dining") {
  const initial = createDefaultWebsiteConfig(brandName, tagline);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    published: structuredClone(initial),
    draft: structuredClone(initial),
    versions: [
      {
        id: "ver-initial",
        label: "Initial Published Edition",
        author: "System",
        createdAt: now,
        content: structuredClone(initial)
      }
    ],
    lastPublishedAt: now,
    lastPublishedBy: "System"
  };
}
function isoDaysAgo(days) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}
function createSeedSuppliers() {
  return [
    { id: "sup-hudson", name: "Hudson Heritage Poultry", contactName: "Grace Lin", email: "orders@hudsonpoultry.example", phone: "(845) 555-0142", category: "Poultry & Duck", leadTimeDays: 2, active: true },
    { id: "sup-westlake", name: "West Lake Tea Co.", contactName: "David Chen", email: "trade@westlaketea.example", phone: "(212) 555-0194", category: "Single-Origin Tea", leadTimeDays: 5, active: true },
    { id: "sup-fulton", name: "Fulton Coastal Catch", contactName: "Marco Bellini", email: "dock@fultoncatch.example", phone: "(212) 555-0118", category: "Seafood", leadTimeDays: 1, active: true },
    { id: "sup-catskill", name: "Catskill Fungi & Greens", contactName: "Hana Sato", email: "harvest@catskillfungi.example", phone: "(607) 555-0177", category: "Mushrooms & Produce", leadTimeDays: 1, active: true }
  ];
}
function createSeedIngredients() {
  return [
    { id: "ing-duck", name: "Heritage Long Island Duck", sku: "POU-001", unit: "bird", stockQty: 18, reorderLevel: 8, unitCost: 24.5, supplierId: "sup-hudson", autoPauseDishes: true, lastRestockedAt: isoDaysAgo(2) },
    { id: "ing-truffle", name: "Black Winter Truffle", sku: "FUN-014", unit: "oz", stockQty: 6, reorderLevel: 5, unitCost: 42, supplierId: "sup-catskill", autoPauseDishes: true, lastRestockedAt: isoDaysAgo(3) },
    { id: "ing-pork", name: "Heritage Pork Shoulder", sku: "MEA-007", unit: "lb", stockQty: 34, reorderLevel: 12, unitCost: 6.8, supplierId: "sup-hudson", autoPauseDishes: true, lastRestockedAt: isoDaysAgo(1) },
    { id: "ing-seabass", name: "Line-Caught Sea Bass", sku: "SEA-003", unit: "fillet", stockQty: 11, reorderLevel: 10, unitCost: 14.2, supplierId: "sup-fulton", autoPauseDishes: true, lastRestockedAt: isoDaysAgo(1) },
    { id: "ing-maitake", name: "Wood-Roasted Maitake", sku: "FUN-009", unit: "lb", stockQty: 9, reorderLevel: 6, unitCost: 11.5, supplierId: "sup-catskill", autoPauseDishes: false, lastRestockedAt: isoDaysAgo(2) },
    { id: "ing-longjing", name: "Pre-Qingming Longjing Leaf", sku: "TEA-001", unit: "tin", stockQty: 4, reorderLevel: 5, unitCost: 28, supplierId: "sup-westlake", autoPauseDishes: false, lastRestockedAt: isoDaysAgo(8) },
    { id: "ing-tofu", name: "Organic Silken Tofu", sku: "PRO-021", unit: "block", stockQty: 28, reorderLevel: 10, unitCost: 2.2, supplierId: "sup-catskill", autoPauseDishes: false, lastRestockedAt: isoDaysAgo(1) }
  ];
}
function createSeedPurchases() {
  return [
    { id: "pur-1", supplierId: "sup-hudson", ingredientId: "ing-duck", quantity: 24, unitCost: 24.5, totalCost: 588, note: "Weekly cedar-aging batch", purchasedAt: isoDaysAgo(2) },
    { id: "pur-2", supplierId: "sup-fulton", ingredientId: "ing-seabass", quantity: 20, unitCost: 14.2, totalCost: 284, note: "Morning pier allocation", purchasedAt: isoDaysAgo(1) },
    { id: "pur-3", supplierId: "sup-westlake", ingredientId: "ing-longjing", quantity: 6, unitCost: 28, totalCost: 168, note: "Spring tea reserve", purchasedAt: isoDaysAgo(8) }
  ];
}
function createSeedExpenses() {
  const dayStr = (n) => isoDaysAgo(n).slice(0, 10);
  return [
    { id: "exp-1", title: "Mercer Courtyard Lease", category: "rent", amount: 4200, date: dayStr(12), vendor: "Mercer Properties LLC", notes: "Allocated biweekly portion" },
    { id: "exp-2", title: "Kitchen & Dining Staff Payroll", category: "payroll", amount: 3150, date: dayStr(6), vendor: "Internal Payroll", notes: "Front and hearth teams" },
    { id: "exp-3", title: "Jujube & Applewood Hearth Fuel", category: "ingredients", amount: 380, date: dayStr(4), vendor: "Hudson Heritage Poultry", notes: "Kiln-dried orchard wood" },
    { id: "exp-4", title: "Gas, Electric & Filtration", category: "utilities", amount: 460, date: dayStr(3), vendor: "ConEd NYC", notes: "Monthly utilities estimate" },
    { id: "exp-5", title: "Winter Tasting Campaign Print", category: "marketing", amount: 290, date: dayStr(2), vendor: "SoHo Fine Print", notes: "Menu cards & invitations" }
  ];
}
function createSeedCampaigns() {
  const dayStr = (n) => {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  return [
    { id: "cmp-lantern", title: "Evening Hearth Invitation", channel: "banner", couponCode: "LANTERN15", message: "15% off evening dining and courtyard takeout over $60.", status: "active", startDate: dayStr(-10), endDate: dayStr(180), clicks: 0, impressions: 0 },
    { id: "cmp-teahouse", title: "Midday Dumpling & Tea Hour", channel: "email", couponCode: "TEAHOUSE10", message: "10% off lunch dumplings, noodles, and single-origin teas.", status: "active", startDate: dayStr(-5), endDate: dayStr(120), clicks: 0, impressions: 0 },
    { id: "cmp-lunar", title: "New Season Banquet Launch", channel: "loyalty", couponCode: "FIRSTTABLE", message: "Double loyalty points on Private Tea Room reservations.", status: "scheduled", startDate: dayStr(7), endDate: dayStr(45), clicks: 0, impressions: 0 }
  ];
}
function createSeedMedia() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "med-salon", title: "Mercer Courtyard Salon", url: ASSETS.heroSalon, folder: "salon", uploadedAt: now },
    { id: "med-duck", title: "21-Day Peking Duck", url: ASSETS.pekingDuck, folder: "dishes", uploadedAt: now },
    { id: "med-dimsum", title: "Jade Truffle Soup Dumplings", url: ASSETS.dimSum, folder: "dishes", uploadedAt: now },
    { id: "med-noodles", title: "Charred Scallion Noodles", url: ASSETS.wokNoodles, folder: "dishes", uploadedAt: now },
    { id: "med-tofu", title: "Crispy Sea Bass & Mapo Tofu", url: ASSETS.spicyTofu, folder: "dishes", uploadedAt: now },
    { id: "med-chef", title: "Chef Mei-Lin Zhou Portrait", url: ASSETS.chefPortrait, folder: "chef", uploadedAt: now }
  ];
}
function createSeedNotifications() {
  return [
    { id: "ntf-1", type: "inventory", title: "Low Stock: Pre-Qingming Longjing", message: "4 tins remaining (reorder level: 5 tins).", read: false, createdAt: isoDaysAgo(0) },
    { id: "ntf-2", type: "reservation", title: "New Courtyard Booking", message: "Upcoming reservation awaiting seating allocation.", read: false, createdAt: isoDaysAgo(0) },
    { id: "ntf-3", type: "system", title: "CMS Ready for Publishing", message: "Draft and version history are active for all 9 storefront pages.", read: true, createdAt: isoDaysAgo(1) }
  ];
}
function ensureDatabaseUpgraded(db) {
  let changed = false;
  if (!Array.isArray(db.suppliers) || db.suppliers.length === 0) {
    db.suppliers = createSeedSuppliers();
    changed = true;
  }
  if (!Array.isArray(db.ingredients) || db.ingredients.length === 0) {
    db.ingredients = createSeedIngredients();
    changed = true;
  }
  if (!Array.isArray(db.purchases)) {
    db.purchases = createSeedPurchases();
    changed = true;
  }
  if (!Array.isArray(db.expenses)) {
    db.expenses = createSeedExpenses();
    changed = true;
  }
  if (!Array.isArray(db.refunds)) {
    db.refunds = [];
    changed = true;
  }
  if (!Array.isArray(db.campaigns)) {
    db.campaigns = createSeedCampaigns();
    changed = true;
  }
  if (!Array.isArray(db.subscribers)) {
    db.subscribers = [];
    changed = true;
  }
  if (!Array.isArray(db.notifications)) {
    db.notifications = createSeedNotifications();
    changed = true;
  }
  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.media) || db.media.length === 0) {
    db.media = createSeedMedia();
    changed = true;
  }
  if (!db.websiteConfig || !db.websiteConfig.published || !db.websiteConfig.draft) {
    db.websiteConfig = createDefaultWebsiteConfigStore(db.settings?.name || "QINGLAN", db.settings?.tagline || "Contemporary Jiangnan & Hearth Dining");
    changed = true;
  }
  if (!Array.isArray(db.dashboardLayout) || db.dashboardLayout.length === 0) {
    db.dashboardLayout = createDefaultDashboardLayout();
    changed = true;
  }
  for (const dish of db.dishes) {
    if (typeof dish.costPrice !== "number" || dish.costPrice <= 0) {
      dish.costPrice = Math.round(dish.price * 0.31 * 100) / 100;
      changed = true;
    }
    if (!dish.ingredientLinks) {
      if (dish.id === "dish-duck") {
        dish.ingredientLinks = [{ ingredientId: "ing-duck", quantityPerUnit: 0.5 }];
        changed = true;
      } else if (dish.id === "dish-jade-xlb") {
        dish.ingredientLinks = [
          { ingredientId: "ing-pork", quantityPerUnit: 0.3 },
          { ingredientId: "ing-truffle", quantityPerUnit: 0.15 }
        ];
        changed = true;
      } else if (dish.id === "dish-mapo-bass") {
        dish.ingredientLinks = [
          { ingredientId: "ing-seabass", quantityPerUnit: 1 },
          { ingredientId: "ing-tofu", quantityPerUnit: 0.5 }
        ];
        changed = true;
      } else if (dish.id === "dish-wok-noodles") {
        dish.ingredientLinks = [{ ingredientId: "ing-maitake", quantityPerUnit: 0.25 }];
        changed = true;
      }
    }
  }
  for (const tbl of db.tables) {
    if (!tbl.occupancyStatus) {
      tbl.occupancyStatus = "available";
      changed = true;
    }
  }
  for (const user of db.users) {
    if (user.role === "admin" && !user.adminRole) {
      user.adminRole = "super_admin";
      changed = true;
    }
    if (typeof user.loyaltyPoints !== "number" && user.role === "customer") {
      const spent = db.orders.filter((o) => o.customerEmail.toLowerCase() === user.email.toLowerCase() && o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
      user.loyaltyPoints = Math.round(spent * 2);
      changed = true;
    }
  }
  for (const rev of db.reviews) {
    if (rev.approved === void 0) {
      rev.approved = true;
      changed = true;
    }
  }
  if (!db.settings.notifications) {
    db.settings.notifications = {
      newOrders: true,
      lowStock: true,
      reservations: true,
      reviews: true,
      refunds: true
    };
    changed = true;
  }
  if (!db.settings.paymentMethods) {
    db.settings.paymentMethods = { card: true, applePay: true, cod: true };
    changed = true;
  }
  return changed;
}

// server/auth.ts
var EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  return fromEnv && fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SECRET;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}
function safeCompareStrings(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - input.length % 4);
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64").toString("utf8");
}
function getPermissionsForRole(role, adminRole) {
  if (role !== "admin") return [];
  return ROLE_PERMISSIONS[adminRole || "super_admin"] || [];
}
function hasPermission(user, perm) {
  if (!user || user.role !== "admin") return false;
  const effectiveRole = user.adminRole || "super_admin";
  return (ROLE_PERMISSIONS[effectiveRole] || []).includes(perm);
}
function signAuthToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    adminRole: user.role === "admin" ? user.adminRole || "super_admin" : void 0,
    exp: Date.now() + 1e3 * 60 * 60 * 24 * 7
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest();
  return `${encodedPayload}.${base64UrlEncode(signature)}`;
}
function verifyAuthToken(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encodedPayload, encodedSig] = parts;
    if (!encodedPayload || !encodedSig) return null;
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", getSessionSecret()).update(encodedPayload).digest()
    );
    if (!safeCompareStrings(encodedSig, expectedSig)) return null;
    const parsed = JSON.parse(base64UrlDecode(encodedPayload));
    if (!parsed.sub || !parsed.email || !parsed.role || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
function toPublicUser(user) {
  const { passwordHash: _ignored, ...rest } = user;
  return {
    ...rest,
    adminRole: user.role === "admin" ? user.adminRole || "super_admin" : void 0,
    permissions: getPermissionsForRole(user.role, user.adminRole)
  };
}
function extractBearerToken(authHeader) {
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token.trim();
}

// server/store.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// server/seedData.ts
var IMAGES = {
  heroSalon: "/src/assets/images/hero_dining_salon_1797610729444.jpg",
  pekingDuck: "/src/assets/images/dish_peking_duck_1797610728310.jpg",
  dimSum: "/src/assets/images/dish_dimsum_basket_1797610730242.jpg",
  wokNoodles: "/src/assets/images/dish_wok_noodles_1797610728102.jpg",
  spicyTofu: "/src/assets/images/dish_spicy_tofu_1797610731169.jpg",
  chefPortrait: "/src/assets/images/chef_plating_portrait_1797610731289.jpg"
};
function isoDaysAgo2(days, hour = 19, minute = 30) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}
function dateFromNow(days) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
var seedCategories = [
  { id: "cat-starters", slug: "signature-starters", name: "Signature Starters", chineseName: "\u524D\u83DC", description: "Chilled botanical plates and crisp first bites crafted to awaken the palate.", sortOrder: 1 },
  { id: "cat-soups", slug: "traditional-soups", name: "Traditional Soups", chineseName: "\u6C64\u54C1", description: "Slow-infused double-boiled broths clarified over bamboo charcoal.", sortOrder: 2 },
  { id: "cat-dumplings", slug: "handmade-dumplings", name: "Handmade Dumplings", chineseName: "\u70B9\u5FC3", description: "Hand-pleated skins filled to order and steamed in cedar and bamboo.", sortOrder: 3, featuredImage: IMAGES.dimSum },
  { id: "cat-noodles", slug: "wok-fried-noodles", name: "Wok-Fried Noodles", chineseName: "\u624B\u5DE5\u9762", description: "High-flame cast iron wok noodles with charred aromatics and house soy.", sortOrder: 4, featuredImage: IMAGES.wokNoodles },
  { id: "cat-rice", slug: "signature-fried-rice", name: "Signature Fried Rice", chineseName: "\u7092\u996D", description: "Wok-hei jasmine and heirloom black rice tossed with coastal delicacies.", sortOrder: 5 },
  { id: "cat-chicken", slug: "chinese-chicken", name: "Chinese Chicken", chineseName: "\u79BD\u80B4", description: "Heritage pasture-raised poultry lacquered with Shaoxing wine and tea smoke.", sortOrder: 6 },
  { id: "cat-beef", slug: "premium-beef", name: "Premium Beef", chineseName: "\u725B\u8089", description: "Dry-aged cuts seared with aged black pepper, tangerine peel, and red chilies.", sortOrder: 7 },
  { id: "cat-seafood", slug: "seafood-selection", name: "Seafood Selection", chineseName: "\u6D77\u5473", description: "Line-caught coastal fish and shellfish paired with ginger, scallion, and fermented bean.", sortOrder: 8, featuredImage: IMAGES.spicyTofu },
  { id: "cat-vegetarian", slug: "vegetarian-collection", name: "Vegetarian Collection", chineseName: "\u7D20\u81B3", description: "Mountain mushrooms, silken tofu, and seasonal greens honoring Buddhist temple cuisine.", sortOrder: 9 },
  { id: "cat-chef", slug: "chefs-signature", name: "Chef's Signature", chineseName: "\u4E3B\u53A8\u81FB\u9009", description: "Celebratory hearth masterpieces created by Chef Mei-Lin Zhou.", sortOrder: 10, featuredImage: IMAGES.pekingDuck },
  { id: "cat-desserts", slug: "desserts", name: "Desserts", chineseName: "\u751C\u54C1", description: "Delicate finishes perfumed with osmanthus blossom, black sesame, and lychee.", sortOrder: 11 },
  { id: "cat-beverages", slug: "beverages", name: "Beverages", chineseName: "\u8336\u996E", description: "Single-origin mountain teas, house botanical tonics, and Shaoxing pairings.", sortOrder: 12 }
];
var seedDishes = [
  {
    id: "dish-duck",
    categoryId: "cat-chef",
    name: "21-Day Lacquered Peking Duck",
    chineseName: "\u679C\u6728\u70E4\u9E2D",
    description: "Air-dried heritage duck glazed with maltose and aged Chinkiang vinegar, roasted over jujube and applewood until blistered amber. Served tableside with lotus-steamed pancakes, compressed cucumber, scallion curls, and fermented sweet bean sauce.",
    price: 98,
    compareAtPrice: 112,
    image: IMAGES.pekingDuck,
    ingredients: ["Heritage Long Island Duck", "Jujube Wood Smoke", "Maltose & Five-Spice", "Aged Plum Reduction", "Lotus Steamed Pancakes", "Heirloom Scallions"],
    dietary: ["Signature"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: false,
    featured: true,
    calories: 1180,
    prepMinutes: 35,
    visualTone: "copper",
    customizations: [
      { id: "duck-size", name: "Portion", required: true, multiSelect: false, options: [{ id: "half", label: "Half Duck (Serves 2)", priceDelta: 0 }, { id: "whole", label: "Whole Duck (Serves 4)", priceDelta: 68 }] },
      { id: "duck-add", name: "Accompaniments", required: false, multiSelect: true, options: [{ id: "caviar", label: "Oscietra Caviar Service", priceDelta: 45 }, { id: "pancakes", label: "Extra Steamed Pancakes (6 pcs)", priceDelta: 8 }] }
    ],
    createdAt: isoDaysAgo2(60)
  },
  {
    id: "dish-jade-xlb",
    categoryId: "cat-dumplings",
    name: "Jade Truffle Soup Dumplings",
    chineseName: "\u7FE1\u7FE0\u677E\u9732\u5C0F\u7B3C",
    description: "Hand-pleated spinach-tinted wrappers enclosing heritage pork and roasted chicken consomm\xE9, finished with shaved P\xE9rigord black truffle and aged Zhenjiang ginger vinegar.",
    price: 26,
    image: IMAGES.dimSum,
    ingredients: ["Heritage Pork", "Spinach Dough", "Black Winter Truffle", "12-Hour Broth Aspic", "Young Ginger"],
    dietary: ["House Made"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: true,
    featured: true,
    calories: 420,
    prepMinutes: 14,
    visualTone: "jade",
    customizations: [
      { id: "xlb-count", name: "Basket Size", required: true, multiSelect: false, options: [{ id: "6pc", label: "Six Pieces", priceDelta: 0 }, { id: "10pc", label: "Ten Pieces", priceDelta: 14 }] },
      { id: "xlb-dip", name: "Dipping Sauce", required: false, multiSelect: false, options: [{ id: "ginger-vin", label: "Aged Black Vinegar & Ginger", priceDelta: 0 }, { id: "chili-oil", label: "Smoked Red Chili Crisp", priceDelta: 2 }] }
    ],
    createdAt: isoDaysAgo2(58)
  },
  {
    id: "dish-wok-noodles",
    categoryId: "cat-noodles",
    name: "Charred Scallion & Maitake Noodles",
    chineseName: "\u7126\u8471\u821E\u8338\u624B\u5DE5\u9762",
    description: "Thick hand-pulled wheat noodles flash-tossed in a roaring carbon-steel wok with caramelized scallion oil, wood-roasted maitake and shiitake mushrooms, and 3-year dark soy.",
    price: 28,
    image: IMAGES.wokNoodles,
    ingredients: ["Hand-Pulled Wheat Noodles", "Roasted Maitake", "Shiitake Caps", "Charred Scallions", "Toasted Sesame", "Aged Dark Soy"],
    dietary: ["Vegetarian", "Dairy-Free"],
    spiceLevel: 1,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: true,
    calories: 640,
    prepMinutes: 16,
    visualTone: "sandstone",
    customizations: [
      { id: "noodle-protein", name: "Add Protein", required: false, multiSelect: false, options: [{ id: "none", label: "Keep Vegetarian", priceDelta: 0 }, { id: "prawns", label: "Charred Wild Prawns", priceDelta: 14 }, { id: "duck", label: "Confit Duck Shreds", priceDelta: 12 }] },
      { id: "noodle-spice", name: "Heat Level", required: false, multiSelect: false, options: [{ id: "mild", label: "No Heat", priceDelta: 0 }, { id: "med", label: "House Chili Oil", priceDelta: 0 }, { id: "hot", label: "Sichuan Peppercorn Fire", priceDelta: 1 }] }
    ],
    createdAt: isoDaysAgo2(55)
  },
  {
    id: "dish-mapo-bass",
    categoryId: "cat-seafood",
    name: "Crispy Sea Bass & Silken Mapo Tofu",
    chineseName: "\u8106\u76AE\u6D77\u9C88\u9EBB\u5A46\u8C46\u8150",
    description: "Wild line-caught sea bass seared skin-down until glass-crisp, crowned over heirloom silken tofu braised in fermented Pixian broad bean paste, green Sichuan peppercorn oil, and toasted sesame.",
    price: 46,
    image: IMAGES.spicyTofu,
    ingredients: ["Wild Sea Bass", "Silken Heirloom Tofu", "Pixian Doubanjiang", "Green Sichuan Peppercorns", "Micro Cilantro", "Sesame"],
    dietary: ["Gluten-Free Option", "Spicy"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: true,
    featured: true,
    calories: 560,
    prepMinutes: 22,
    visualTone: "obsidian",
    customizations: [
      { id: "bass-spice", name: "Spice Preference", required: true, multiSelect: false, options: [{ id: "classic", label: "Classic Numbing Medium", priceDelta: 0 }, { id: "gentle", label: "Gentle Warmth", priceDelta: 0 }, { id: "bold", label: "Extra Peppercorn Oil", priceDelta: 2 }] },
      { id: "bass-rice", name: "Rice Pairing", required: false, multiSelect: false, options: [{ id: "jasmine", label: "Steamed Wuchang Jasmine Rice", priceDelta: 4 }, { id: "black", label: "Heirloom Forbidden Rice", priceDelta: 5 }] }
    ],
    createdAt: isoDaysAgo2(52)
  },
  {
    id: "dish-drunken-crab",
    categoryId: "cat-starters",
    name: "Shaoxing Chilled Lotus & Radish",
    chineseName: "\u82B1\u96D5\u51B0\u5FC3\u83B2\u85D5",
    description: "Crisp winter lotus root and watermelon radish ribboned and marinated overnight in 12-year Shaoxing rice wine, white soy, and crushed citrus blossom.",
    price: 18,
    ingredients: ["Lotus Root", "Watermelon Radish", "12-Year Shaoxing", "White Soy", "Yuzu Peel"],
    dietary: ["Vegan", "Gluten-Free"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: true,
    featured: false,
    prepMinutes: 8,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(48)
  },
  {
    id: "dish-cucumber-jade",
    categoryId: "cat-starters",
    name: "Smashed Persian Cucumber & Perilla",
    chineseName: "\u7D2B\u82CF\u62CD\u9EC4\u74DC",
    description: "Crushed baby cucumbers dressed in cold-pressed perilla seed oil, charred garlic emulsion, black rice vinegar, and crispy puffed wild rice.",
    price: 16,
    ingredients: ["Persian Cucumber", "Red Perilla Leaf", "Black Vinegar", "Garlic Confit", "Puffed Wild Rice"],
    dietary: ["Vegan", "Dairy-Free"],
    spiceLevel: 1,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 6,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(48)
  },
  {
    id: "dish-smoked-duck-rolls",
    categoryId: "cat-starters",
    name: "Osmanthus Wood-Smoked Duck Rolls",
    chineseName: "\u6842\u82B1\u718F\u9E2D\u5377",
    description: "Delicate pastry cylinders layered with tea-smoked duck, roasted chestnut pur\xE9e, pickled pear, and dried osmanthus syrup.",
    price: 22,
    ingredients: ["Tea-Smoked Duck", "Roasted Chestnut", "Pickled Asian Pear", "Osmanthus Honey"],
    dietary: ["Dairy-Free"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 12,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(47)
  },
  {
    id: "dish-matsutake-broth",
    categoryId: "cat-soups",
    name: "Double-Boiled Matsutake Consomm\xE9",
    chineseName: "\u6E05\u7096\u677E\u8338\u6C64",
    description: "Crystal-clear poultry and wild matsutake broth steamed four hours inside a ceramic teapot, poured tableside over sliced bamboo pith and goji berries.",
    price: 24,
    ingredients: ["Wild Matsutake", "Free-Range Chicken", "Bamboo Pith", "Ningxia Goji Berry", "White Pepper"],
    dietary: ["Gluten-Free", "Dairy-Free"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: true,
    featured: false,
    prepMinutes: 10,
    visualTone: "sandstone",
    customizations: [],
    createdAt: isoDaysAgo2(45)
  },
  {
    id: "dish-hot-sour-crab",
    categoryId: "cat-soups",
    name: "Imperial Crab & Aged Vinegar Soup",
    chineseName: "\u9178\u8FA3\u87F9\u8089\u7FB9",
    description: "Velvety broth enriched with hand-picked Dungeness crab, wood-ear mushroom threads, silken tofu ribbons, and 8-year aged Shanxi vinegar.",
    price: 22,
    ingredients: ["Dungeness Crab", "Wood-Ear Mushroom", "Silken Tofu", "Shanxi Vinegar", "White Pepper"],
    dietary: ["Dairy-Free", "Spicy"],
    spiceLevel: 2,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 12,
    visualTone: "obsidian",
    customizations: [],
    createdAt: isoDaysAgo2(44)
  },
  {
    id: "dish-har-gow",
    categoryId: "cat-dumplings",
    name: "Crystal Wild Prawn Har Gow",
    chineseName: "\u6C34\u6676\u9C9C\u867E\u997A",
    description: "Four translucent twelve-pleat wheat-starch dumplings bursting with wild sweet prawn, winter bamboo shoot, and cold-pressed sesame.",
    price: 19,
    ingredients: ["Wild Sweet Prawn", "Bamboo Shoot", "Wheat Starch Skin", "Toasted Sesame Oil"],
    dietary: ["Dairy-Free"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 12,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(42)
  },
  {
    id: "dish-chili-wontons",
    categoryId: "cat-dumplings",
    name: "Red Oil Heirloom Pork Wontons",
    chineseName: "\u7EA2\u6CB9\u6284\u624B",
    description: "Feather-light folded wontons bathed in aromatic house-roasted chili oil, caramelized shallot soy, crushed peanut, and preserved mustard stem.",
    price: 20,
    ingredients: ["Heritage Pork", "Roasted Chili Oil", "Sweet Soy", "Ya Cai", "Crushed Peanut"],
    dietary: ["Spicy"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 12,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(41)
  },
  {
    id: "dish-dan-dan",
    categoryId: "cat-noodles",
    name: "Stone-Ground Sesame Dan Dan",
    chineseName: "\u77F3\u78E8\u62C5\u62C5\u9762",
    description: "Alkaline springy noodles crowned with crisp spiced Kurobuta pork ragu, toasted white sesame emulsion, bok choy hearts, and fragrant chili broth.",
    price: 25,
    ingredients: ["Alkaline Wheat Noodles", "Kurobuta Pork", "White Sesame Paste", "Chili Oil", "Baby Bok Choy"],
    dietary: ["Spicy"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 15,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(40)
  },
  {
    id: "dish-lobster-efu",
    categoryId: "cat-noodles",
    name: "Ginger Scallion Lobster E-Fu Noodles",
    chineseName: "\u59DC\u8471\u9F99\u867E\u4F0A\u9762",
    description: "Braised golden E-Fu noodles infused with sweet Maine lobster bisque, young ginger ribbons, chives, and aged yellow wine.",
    price: 54,
    ingredients: ["Maine Lobster", "Golden E-Fu Noodles", "Young Ginger", "Yellow Chives", "Shaoxing Wine"],
    dietary: ["Signature"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: true,
    seasonal: false,
    featured: false,
    prepMinutes: 22,
    visualTone: "sandstone",
    customizations: [],
    createdAt: isoDaysAgo2(38)
  },
  {
    id: "dish-crab-rice",
    categoryId: "cat-rice",
    name: "Golden Crab Roe Fried Rice",
    chineseName: "\u87F9\u7C89\u9EC4\u91D1\u7092\u996D",
    description: "Fluffy Wuchang jasmine grains coated in organic duck egg yolk, folded with sweet lump crab meat, crisp tobiko, and emerald scallion tops.",
    price: 34,
    ingredients: ["Wuchang Jasmine Rice", "Lump Crab Meat", "Organic Egg Yolk", "Tobiko", "Scallion"],
    dietary: ["Gluten-Free Option"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: false,
    featured: false,
    prepMinutes: 16,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(36)
  },
  {
    id: "dish-truffle-rice",
    categoryId: "cat-rice",
    name: "Claypot Wild Mushroom & Black Rice",
    chineseName: "\u7802\u9505\u677E\u9732\u9ED1\u7C73\u996D",
    description: "Heirloom forbidden black rice finished inside a blistering claypot with caramelized crispy edges, king oyster cubes, and white truffle soy.",
    price: 29,
    ingredients: ["Forbidden Black Rice", "King Oyster Mushroom", "White Truffle Oil", "Baby Greens"],
    dietary: ["Vegan", "Gluten-Free"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: true,
    featured: false,
    prepMinutes: 20,
    visualTone: "obsidian",
    customizations: [],
    createdAt: isoDaysAgo2(35)
  },
  {
    id: "dish-tea-chicken",
    categoryId: "cat-chicken",
    name: "Longjing Smoked Three-Cup Chicken",
    chineseName: "\u9F99\u4E95\u70DF\u718F\u4E09\u676F\u9E21",
    description: "Organic chicken thigh glazed in equal measures of aged sesame oil, rice wine, and first-press soy, finished over smoldering West Lake Longjing tea leaves.",
    price: 36,
    ingredients: ["Pasture-Raised Chicken", "Longjing Tea Leaves", "Thai Basil", "Caramelized Garlic", "Sesame Oil"],
    dietary: ["Dairy-Free"],
    spiceLevel: 1,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 22,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(33)
  },
  {
    id: "dish-tangerine-chicken",
    categoryId: "cat-chicken",
    name: "Aged Tangerine Peel Crispy Chicken",
    chineseName: "\u9648\u76AE\u9999\u8106\u9E21",
    description: "Delicately battered free-range chicken tossed in a luminous reduction of 10-year Xinhui dried tangerine peel, roasted chili de \xE1rbol, and ginger honey.",
    price: 32,
    ingredients: ["Free-Range Chicken", "10-Year Tangerine Peel", "Chili de \xC1rbol", "Ginger Blossom Honey"],
    dietary: ["Dairy-Free", "Spicy"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 18,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(32)
  },
  {
    id: "dish-wagyu-pepper",
    categoryId: "cat-beef",
    name: "Black Pepper A5 Short Rib",
    chineseName: "\u9ED1\u6912\u96EA\u82B1\u725B\u6392",
    description: "48-hour braised then charcoal-seared short rib lacquered with Sarawak crushed black pepper, charred pearl onions, and Shaoxing jus.",
    price: 68,
    ingredients: ["Prime Short Rib", "Sarawak Black Pepper", "Pearl Onions", "Shaoxing Demi-Glace"],
    dietary: ["Signature"],
    spiceLevel: 1,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: false,
    featured: false,
    prepMinutes: 24,
    visualTone: "obsidian",
    customizations: [],
    createdAt: isoDaysAgo2(30)
  },
  {
    id: "dish-cumin-beef",
    categoryId: "cat-beef",
    name: "Wok-Seared Beef & Toasted Cumin",
    chineseName: "\u5B5C\u7136\u70C8\u706B\u725B\u8089",
    description: "Paper-thin prime bavette tossed briefly over raging flame with cracked cumin seed, shaved red chili, crispy lotus chips, and fresh cilantro stems.",
    price: 42,
    ingredients: ["Prime Bavette", "Whole Cumin Seeds", "Lotus Chips", "Fresh Cilantro", "Red Chili"],
    dietary: ["Spicy", "Dairy-Free"],
    spiceLevel: 3,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 16,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(29)
  },
  {
    id: "dish-steamed-turbot",
    categoryId: "cat-seafood",
    name: "Cantonese Ginger-Scallion Turbot",
    chineseName: "\u6E05\u84B8\u591A\u5B9D\u9C7C",
    description: "Whole-fillet wild turbot steamed precisely seven minutes, perfumed with sizzling peanut oil poured over julienned ginger, sweet scallion, and house seafood soy.",
    price: 58,
    ingredients: ["Wild Turbot Fillet", "Young Ginger", "Scallion Threads", "House Seafood Soy", "Peanut Oil"],
    dietary: ["Gluten-Free Option", "Dairy-Free"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: true,
    seasonal: false,
    featured: false,
    prepMinutes: 20,
    visualTone: "sandstone",
    customizations: [],
    createdAt: isoDaysAgo2(28)
  },
  {
    id: "dish-typhoon-prawns",
    categoryId: "cat-seafood",
    name: "Typhoon Shelter Crispy Prawns",
    chineseName: "\u907F\u98CE\u5858\u5927\u867E",
    description: "Colossal head-on prawns flash-fried and buried under golden toasted garlic crumbs, fermented black beans, and crushed bird-eye chili.",
    price: 44,
    ingredients: ["Head-On Tiger Prawns", "Toasted Garlic", "Fermented Black Beans", "Bird-Eye Chili"],
    dietary: ["Spicy", "Dairy-Free"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 18,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(27)
  },
  {
    id: "dish-eggplant-clay",
    categoryId: "cat-vegetarian",
    name: "Yu-Xiang Blistered Japanese Eggplant",
    chineseName: "\u9C7C\u9999\u7802\u9505\u8304\u5B50",
    description: "Velvety purple eggplant braised in aged black vinegar, pickled red chili, garlic ginger caramel, and crispy basil leaves.",
    price: 24,
    ingredients: ["Japanese Eggplant", "Chinkiang Black Vinegar", "Pickled Chili", "Garlic", "Sweet Basil"],
    dietary: ["Vegan", "Spicy"],
    spiceLevel: 2,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 15,
    visualTone: "plum",
    customizations: [],
    createdAt: isoDaysAgo2(26)
  },
  {
    id: "dish-bokchoy-broth",
    categoryId: "cat-vegetarian",
    name: "Baby Bok Choy & Conpoy Broth",
    chineseName: "\u4E0A\u6C64\u65F6\u852C",
    description: "Tender organic baby bok choy poached inside a deeply savory plant-based roasted mushroom and ginger broth topped with crispy golden garlic.",
    price: 20,
    ingredients: ["Organic Bok Choy", "Shiitake Consomm\xE9", "Crispy Garlic", "Wolfberries"],
    dietary: ["Vegan", "Gluten-Free"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 10,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(25)
  },
  {
    id: "dish-dongpo-pork",
    categoryId: "cat-chef",
    name: "Hangzhou Braised Dongpo Pork Belly",
    chineseName: "\u897F\u6E56\u4E1C\u5761\u8089",
    description: "Our signature tribute to West Lake: square-cut heritage pork belly slowly braised for six hours in aged Shaoxing wine, rock sugar, and dark soy until spoon-tender.",
    price: 48,
    ingredients: ["Heritage Pork Belly", "10-Year Shaoxing Wine", "Amber Rock Sugar", "Star Anise", "Bok Choy"],
    dietary: ["Signature"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: true,
    seasonal: false,
    featured: false,
    prepMinutes: 18,
    visualTone: "copper",
    customizations: [],
    createdAt: isoDaysAgo2(24)
  },
  {
    id: "dish-sesame-mille",
    categoryId: "cat-desserts",
    name: "Roasted Black Sesame Mille-Cr\xEApe",
    chineseName: "\u9ED1\u829D\u9EBB\u5343\u5C42",
    description: "Twenty gossamer hand-griddled cr\xEApes layered with stone-ground roasted black sesame chantilly and delicate salted kinako crumble.",
    price: 17,
    ingredients: ["Black Sesame Paste", "Chantilly Cream", "Kinako Crumble", "Sea Salt"],
    dietary: ["Vegetarian"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 5,
    visualTone: "obsidian",
    customizations: [],
    createdAt: isoDaysAgo2(22)
  },
  {
    id: "dish-osmanthus-jelly",
    categoryId: "cat-desserts",
    name: "Osmanthus & Poached Pear Panna Cotta",
    chineseName: "\u6842\u82B1\u96EA\u68A8\u5976\u51BB",
    description: "Chilled almond-milk curd crowned with translucent crystal jelly infused with golden osmanthus blossoms and spiced Asian pear.",
    price: 15,
    ingredients: ["Sweet Almond Milk", "Golden Osmanthus", "Asian Pear", "Honey Syrup"],
    dietary: ["Gluten-Free", "Vegetarian"],
    spiceLevel: 0,
    available: true,
    popular: false,
    chefSpecial: false,
    seasonal: true,
    featured: false,
    prepMinutes: 5,
    visualTone: "sandstone",
    customizations: [],
    createdAt: isoDaysAgo2(20)
  },
  {
    id: "dish-longjing-tea",
    categoryId: "cat-beverages",
    name: "Pre-Qingming West Lake Longjing",
    chineseName: "\u660E\u524D\u897F\u6E56\u9F99\u4E95",
    description: "Spring-harvested green tea buds steeped in a handmade Yixing glass vessel at 80\xB0C. Delicate notes of toasted chestnut and crisp orchid.",
    price: 16,
    ingredients: ["2026 Spring Longjing Leaves", "Filtered Mountain Spring Water"],
    dietary: ["Vegan", "Gluten-Free"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: true,
    featured: false,
    prepMinutes: 4,
    visualTone: "jade",
    customizations: [],
    createdAt: isoDaysAgo2(18)
  },
  {
    id: "dish-plum-fizz",
    categoryId: "cat-beverages",
    name: "Smoked Plum & Shiso Highball",
    chineseName: "\u7D2B\u82CF\u9178\u6885\u6C14\u6CE1\u996E",
    description: "House-slow-simmered smoked ume plum elixir brightened with muddled red shiso, hawthorn berry, and sparkling mineral water.",
    price: 14,
    ingredients: ["Smoked Ume Plum", "Red Shiso", "Hawthorn Berry", "Sparkling Water"],
    dietary: ["Vegan", "Alcohol-Free"],
    spiceLevel: 0,
    available: true,
    popular: true,
    chefSpecial: false,
    seasonal: false,
    featured: false,
    prepMinutes: 4,
    visualTone: "plum",
    customizations: [],
    createdAt: isoDaysAgo2(16)
  }
];
var seedTables = [
  { id: "tbl-1", label: "C1", zone: "Bamboo Courtyard", capacity: 2, active: true },
  { id: "tbl-2", label: "C2", zone: "Bamboo Courtyard", capacity: 4, active: true },
  { id: "tbl-3", label: "C3", zone: "Bamboo Courtyard", capacity: 4, active: true },
  { id: "tbl-4", label: "M1", zone: "Main Salon", capacity: 2, active: true },
  { id: "tbl-5", label: "M2", zone: "Main Salon", capacity: 4, active: true },
  { id: "tbl-6", label: "M3", zone: "Main Salon", capacity: 6, active: true },
  { id: "tbl-7", label: "M4", zone: "Main Salon", capacity: 6, active: true },
  { id: "tbl-8", label: "H1", zone: "Hearth Counter", capacity: 2, active: true },
  { id: "tbl-9", label: "H2", zone: "Hearth Counter", capacity: 4, active: true },
  { id: "tbl-10", label: "T1", zone: "Private Tea Room", capacity: 10, active: true }
];
var seedCoupons = [
  { id: "cpn-1", code: "LANTERN15", description: "15% off evening tasting & hearth delivery orders", discountType: "percent", value: 15, minOrder: 60, maxUses: 500, usedCount: 128, active: true, expiresAt: "2027-06-30" },
  { id: "cpn-2", code: "FIRSTTABLE", description: "$18 welcome credit on first online order", discountType: "fixed", value: 18, minOrder: 85, maxUses: 300, usedCount: 84, active: true, expiresAt: "2027-03-31" },
  { id: "cpn-3", code: "TEAHOUSE10", description: "10% off lunch noodles & dim sum pickups", discountType: "percent", value: 10, minOrder: 30, maxUses: 400, usedCount: 62, active: true, expiresAt: "2027-09-30" }
];
var seedReviews = [
  {
    id: "rev-1",
    author: "Claire Henderson",
    role: "Architecture Critic",
    source: "Architectural Review",
    quote: "Entering Qinglan at dusk feels like stepping inside a calm cedar lantern. The lacquered duck carries genuine wood-fire restraint rather than theatrical sugar.",
    dishMentioned: "21-Day Lacquered Peking Duck",
    rating: 5,
    date: "2026-11-12"
  },
  {
    id: "rev-2",
    author: "Daniel Park",
    role: "Sommelier & Beverage Director",
    source: "Resy Guest Note",
    quote: "The jade truffle soup dumplings arrive steaming inside dark bamboo with a consomm\xE9 so clear it pairs seamlessly with pre-Qingming Longjing tea.",
    dishMentioned: "Jade Truffle Soup Dumplings",
    rating: 5,
    date: "2026-11-28"
  },
  {
    id: "rev-3",
    author: "Nadia Al-Mansoor",
    role: "Founder, Atelier Form",
    source: "Verified Diner",
    quote: "We booked the Private Tea Room for eight guests. From the crispy sea bass mapo tofu to the black sesame mille-cr\xEApe, every course arrived with quiet choreography.",
    dishMentioned: "Crispy Sea Bass & Silken Mapo Tofu",
    rating: 5,
    date: "2026-12-04"
  }
];
var seedOrders = [
  {
    id: "ord-1001",
    orderNumber: "QL-4801",
    customerName: "Evelyn Chen",
    customerEmail: "evelyn.chen@example.com",
    customerPhone: "(212) 555-0142",
    fulfillment: "delivery",
    address: { street: "112 Mercer St", unit: "4B", city: "New York", postalCode: "10012" },
    items: [
      { dishId: "dish-duck", name: "21-Day Lacquered Peking Duck", unitPrice: 98, quantity: 1, selectedOptions: [{ groupName: "Portion", label: "Half Duck (Serves 2)", priceDelta: 0 }], lineTotal: 98 },
      { dishId: "dish-jade-xlb", name: "Jade Truffle Soup Dumplings", unitPrice: 26, quantity: 1, selectedOptions: [{ groupName: "Basket Size", label: "Six Pieces", priceDelta: 0 }], lineTotal: 26 }
    ],
    subtotal: 124,
    discount: 18.6,
    couponCode: "LANTERN15",
    deliveryFee: 0,
    tax: 9.35,
    total: 114.75,
    paymentMethod: "card",
    paymentStatus: "paid",
    paymentRef: "PAY-92841A",
    status: "completed",
    createdAt: isoDaysAgo2(6, 19, 15),
    updatedAt: isoDaysAgo2(6, 20, 5)
  },
  {
    id: "ord-1002",
    orderNumber: "QL-4802",
    customerName: "Marcus Wright",
    customerEmail: "marcus.wright@example.com",
    customerPhone: "(212) 555-0194",
    fulfillment: "pickup",
    items: [
      { dishId: "dish-wok-noodles", name: "Charred Scallion & Maitake Noodles", unitPrice: 28, quantity: 2, selectedOptions: [], lineTotal: 56 },
      { dishId: "dish-cucumber-jade", name: "Smashed Persian Cucumber & Perilla", unitPrice: 16, quantity: 1, selectedOptions: [], lineTotal: 16 }
    ],
    subtotal: 72,
    discount: 0,
    deliveryFee: 0,
    tax: 6.39,
    total: 78.39,
    paymentMethod: "apple_pay",
    paymentStatus: "paid",
    paymentRef: "PAY-92842B",
    status: "completed",
    createdAt: isoDaysAgo2(5, 13, 10),
    updatedAt: isoDaysAgo2(5, 13, 35)
  },
  {
    id: "ord-1003",
    orderNumber: "QL-4803",
    customerName: "Sora Takahashi",
    customerEmail: "sora.t@example.com",
    customerPhone: "(646) 555-0123",
    fulfillment: "delivery",
    address: { street: "85 Crosby St", city: "New York", postalCode: "10012" },
    items: [
      { dishId: "dish-mapo-bass", name: "Crispy Sea Bass & Silken Mapo Tofu", unitPrice: 46, quantity: 2, selectedOptions: [], lineTotal: 92 },
      { dishId: "dish-crab-rice", name: "Golden Crab Roe Fried Rice", unitPrice: 34, quantity: 1, selectedOptions: [], lineTotal: 34 },
      { dishId: "dish-longjing-tea", name: "Pre-Qingming West Lake Longjing", unitPrice: 16, quantity: 2, selectedOptions: [], lineTotal: 32 }
    ],
    subtotal: 158,
    discount: 0,
    deliveryFee: 0,
    tax: 14.02,
    total: 172.02,
    paymentMethod: "card",
    paymentStatus: "paid",
    paymentRef: "PAY-92843C",
    status: "completed",
    createdAt: isoDaysAgo2(4, 20, 10),
    updatedAt: isoDaysAgo2(4, 21, 0)
  },
  {
    id: "ord-1004",
    orderNumber: "QL-4804",
    customerName: "Helena Novak",
    customerEmail: "helena.novak@example.com",
    customerPhone: "(917) 555-0177",
    fulfillment: "delivery",
    address: { street: "42 Greene St", unit: "2A", city: "New York", postalCode: "10013" },
    items: [
      { dishId: "dish-wagyu-pepper", name: "Black Pepper A5 Short Rib", unitPrice: 68, quantity: 2, selectedOptions: [], lineTotal: 136 },
      { dishId: "dish-eggplant-clay", name: "Yu-Xiang Blistered Japanese Eggplant", unitPrice: 24, quantity: 1, selectedOptions: [], lineTotal: 24 },
      { dishId: "dish-sesame-mille", name: "Roasted Black Sesame Mille-Cr\xEApe", unitPrice: 17, quantity: 2, selectedOptions: [], lineTotal: 34 }
    ],
    subtotal: 194,
    discount: 18,
    couponCode: "FIRSTTABLE",
    deliveryFee: 0,
    tax: 15.62,
    total: 191.62,
    paymentMethod: "card",
    paymentStatus: "paid",
    paymentRef: "PAY-92844D",
    status: "completed",
    createdAt: isoDaysAgo2(3, 19, 45),
    updatedAt: isoDaysAgo2(3, 20, 35)
  },
  {
    id: "ord-1005",
    orderNumber: "QL-4805",
    customerName: "Liam O\u2019Connor",
    customerEmail: "liam.oc@example.com",
    customerPhone: "(212) 555-0166",
    fulfillment: "pickup",
    items: [
      { dishId: "dish-duck", name: "21-Day Lacquered Peking Duck", unitPrice: 166, quantity: 1, selectedOptions: [{ groupName: "Portion", label: "Whole Duck (Serves 4)", priceDelta: 68 }], lineTotal: 166 },
      { dishId: "dish-har-gow", name: "Crystal Wild Prawn Har Gow", unitPrice: 19, quantity: 2, selectedOptions: [], lineTotal: 38 },
      { dishId: "dish-plum-fizz", name: "Smoked Plum & Shiso Highball", unitPrice: 14, quantity: 2, selectedOptions: [], lineTotal: 28 }
    ],
    subtotal: 232,
    discount: 0,
    deliveryFee: 0,
    tax: 20.59,
    total: 252.59,
    paymentMethod: "card",
    paymentStatus: "paid",
    paymentRef: "PAY-92845E",
    status: "completed",
    createdAt: isoDaysAgo2(2, 18, 50),
    updatedAt: isoDaysAgo2(2, 19, 25)
  },
  {
    id: "ord-1006",
    orderNumber: "QL-4806",
    customerName: "Maya Patel",
    customerEmail: "maya.patel@example.com",
    customerPhone: "(646) 555-0189",
    fulfillment: "delivery",
    address: { street: "29 Wooster St", city: "New York", postalCode: "10013" },
    items: [
      { dishId: "dish-lobster-efu", name: "Ginger Scallion Lobster E-Fu Noodles", unitPrice: 54, quantity: 1, selectedOptions: [], lineTotal: 54 },
      { dishId: "dish-jade-xlb", name: "Jade Truffle Soup Dumplings", unitPrice: 26, quantity: 2, selectedOptions: [], lineTotal: 52 },
      { dishId: "dish-osmanthus-jelly", name: "Osmanthus & Poached Pear Panna Cotta", unitPrice: 15, quantity: 2, selectedOptions: [], lineTotal: 30 }
    ],
    subtotal: 136,
    discount: 0,
    deliveryFee: 0,
    tax: 12.07,
    total: 148.07,
    paymentMethod: "apple_pay",
    paymentStatus: "paid",
    paymentRef: "PAY-92846F",
    status: "preparing",
    createdAt: isoDaysAgo2(1, 19, 10),
    updatedAt: isoDaysAgo2(1, 19, 22)
  },
  {
    id: "ord-1007",
    orderNumber: "QL-4807",
    customerName: "Julian Vance",
    customerEmail: "julian.vance@example.com",
    customerPhone: "(212) 555-0155",
    fulfillment: "delivery",
    address: { street: "154 Spring St", unit: "6F", city: "New York", postalCode: "10012" },
    items: [
      { dishId: "dish-dongpo-pork", name: "Hangzhou Braised Dongpo Pork Belly", unitPrice: 48, quantity: 1, selectedOptions: [], lineTotal: 48 },
      { dishId: "dish-dan-dan", name: "Stone-Ground Sesame Dan Dan", unitPrice: 25, quantity: 2, selectedOptions: [], lineTotal: 50 },
      { dishId: "dish-tea-chicken", name: "Longjing Smoked Three-Cup Chicken", unitPrice: 36, quantity: 1, selectedOptions: [], lineTotal: 36 }
    ],
    subtotal: 134,
    discount: 0,
    deliveryFee: 0,
    tax: 11.89,
    total: 145.89,
    paymentMethod: "card",
    paymentStatus: "paid",
    paymentRef: "PAY-92847G",
    status: "pending",
    createdAt: isoDaysAgo2(0, 12, 15),
    updatedAt: isoDaysAgo2(0, 12, 15)
  }
];
var seedReservations = [
  {
    id: "res-101",
    confirmationCode: "QLT-2091",
    guestName: "Arthur Sterling",
    guestEmail: "arthur.s@example.com",
    guestPhone: "(212) 555-0118",
    date: dateFromNow(0),
    time: "19:00",
    guests: 4,
    tableId: "tbl-2",
    tableLabel: "C2",
    zone: "Bamboo Courtyard",
    occasion: "Anniversary",
    specialRequests: "Quiet corner overlooking the bamboo mist garden.",
    status: "confirmed",
    createdAt: isoDaysAgo2(3, 14, 0)
  },
  {
    id: "res-102",
    confirmationCode: "QLT-2092",
    guestName: "Vivian Lau",
    guestEmail: "vivian.lau@example.com",
    guestPhone: "(917) 555-0132",
    date: dateFromNow(0),
    time: "19:30",
    guests: 2,
    tableId: "tbl-8",
    tableLabel: "H1",
    zone: "Hearth Counter",
    occasion: "Chef Tasting",
    specialRequests: "Pairing with non-alcoholic tea flight.",
    status: "seated",
    createdAt: isoDaysAgo2(2, 11, 20)
  },
  {
    id: "res-103",
    confirmationCode: "QLT-2093",
    guestName: "Dr. Samuel Osei",
    guestEmail: "s.osei@example.com",
    guestPhone: "(646) 555-0164",
    date: dateFromNow(1),
    time: "20:00",
    guests: 8,
    tableId: "tbl-10",
    tableLabel: "T1",
    zone: "Private Tea Room",
    occasion: "Private Dinner",
    specialRequests: "Pre-order two whole lacquered Peking ducks.",
    status: "confirmed",
    createdAt: isoDaysAgo2(1, 16, 45)
  },
  {
    id: "res-104",
    confirmationCode: "QLT-2094",
    guestName: "Camille Laurent",
    guestEmail: "camille.l@example.com",
    guestPhone: "(212) 555-0181",
    date: dateFromNow(2),
    time: "18:30",
    guests: 4,
    tableId: "tbl-5",
    tableLabel: "M2",
    zone: "Main Salon",
    occasion: "Birthday",
    status: "confirmed",
    createdAt: isoDaysAgo2(0, 10, 15)
  }
];
function createInitialDatabase() {
  return {
    users: [],
    categories: seedCategories,
    dishes: seedDishes,
    orders: seedOrders,
    tables: seedTables,
    reservations: seedReservations,
    coupons: seedCoupons,
    reviews: seedReviews,
    inquiries: [
      {
        id: "inq-1",
        name: "Sophia Bennett",
        email: "sophia.bennett@example.com",
        subject: "Private Tea Room buyout for gallery opening",
        message: "Looking to reserve the Private Tea Room for 10 guests on the first Friday of next month with custom tea pairings.",
        status: "new",
        createdAt: isoDaysAgo2(1, 15, 20)
      }
    ],
    settings: {
      name: "QINGLAN",
      chineseMark: "\u6E05\u5C9A",
      tagline: "Contemporary Jiangnan & Hearth Dining",
      address: "48 Mercer Courtyard, West SoHo",
      city: "New York, NY 10012",
      phone: "(212) 555-0188",
      email: "concierge@qinglan-dining.com",
      currency: "USD",
      currencySymbol: "$",
      taxRate: 0.08875,
      deliveryFee: 8,
      freeDeliveryThreshold: 85,
      acceptingOrders: true,
      acceptingReservations: true,
      promoBanner: {
        enabled: true,
        text: "Winter Hearth Tasting \u2014 Complimentary delivery over $85 or 15% off with code LANTERN15",
        couponCode: "LANTERN15"
      },
      hours: [
        { dayLabel: "Tuesday \u2013 Thursday", lunch: "11:30 AM \u2013 2:30 PM", dinner: "5:30 PM \u2013 10:30 PM" },
        { dayLabel: "Friday \u2013 Saturday", lunch: "11:30 AM \u2013 3:00 PM", dinner: "5:30 PM \u2013 11:30 PM" },
        { dayLabel: "Sunday", lunch: "11:00 AM \u2013 3:00 PM", dinner: "5:00 PM \u2013 10:00 PM" },
        { dayLabel: "Monday", lunch: "Closed", dinner: "Private Events Only" }
      ],
      heroHeadline: "Fire, Mist & Quiet Craft",
      heroSubheadline: "Seasonal Jiangnan plates, 21-day jujube-wood duck, and single-origin mountain teas inside a serene Mercer courtyard."
    },
    adminClaimed: false
  };
}

// server/store.ts
var IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
var SEED_DB_FILE = path.resolve(process.cwd(), "data", "qinglan-store.json");
var DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), "qinglan-data") : path.resolve(process.cwd(), "data");
var DB_FILE = path.join(DATA_DIR, "qinglan-store.json");
var memoryDb = null;
var cachedPublishedConfig = null;
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function loadDb() {
  if (memoryDb) return memoryDb;
  const sourceFile = fs.existsSync(DB_FILE) ? DB_FILE : IS_VERCEL && fs.existsSync(SEED_DB_FILE) ? SEED_DB_FILE : null;
  if (sourceFile) {
    try {
      const raw = fs.readFileSync(sourceFile, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.dishes) && parsed.settings) {
        const migrated = ensureDatabaseUpgraded(parsed);
        memoryDb = parsed;
        if (migrated || sourceFile !== DB_FILE) saveDb(parsed);
        return memoryDb;
      }
    } catch (err) {
      console.error("Failed to read existing store file; initializing fresh store.", err);
    }
  }
  const initial = createInitialDatabase();
  ensureDatabaseUpgraded(initial);
  saveDb(initial);
  return initial;
}
function saveDb(next) {
  memoryDb = next;
  cachedPublishedConfig = null;
  try {
    ensureDataDir();
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), "utf8");
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error("Failed to persist store file:", err);
  }
}
function mutateDb(updater) {
  const db = loadDb();
  const result = updater(db);
  saveDb(db);
  return result;
}
function getPublishedConfigCached() {
  if (!cachedPublishedConfig) {
    cachedPublishedConfig = loadDb().websiteConfig.published;
  }
  return cachedPublishedConfig;
}
function invalidatePublishedConfigCache() {
  cachedPublishedConfig = null;
}

// server/adminRoutes.ts
import crypto2 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
import { z } from "zod";
function roundMoney(n) {
  return Math.round(n * 100) / 100;
}
function logAudit(db, req, action, entity, detail) {
  db.auditLogs.unshift({
    id: `aud-${crypto2.randomUUID().slice(0, 8)}`,
    actorEmail: req.authUser?.email || "system",
    actorRole: req.authUser?.adminRole || req.authUser?.role || "system",
    action,
    entity,
    detail,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (db.auditLogs.length > 250) db.auditLogs.length = 250;
}
function pushNotification(db, type, title, message) {
  db.notifications.unshift({
    id: `ntf-${crypto2.randomUUID().slice(0, 8)}`,
    type,
    title,
    message,
    read: false,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (db.notifications.length > 100) db.notifications.length = 100;
}
function enforceAutoAvailability(db) {
  let pausedCount = 0;
  for (const dish of db.dishes) {
    if (!dish.ingredientLinks || dish.ingredientLinks.length === 0) continue;
    const outOfStock = dish.ingredientLinks.some((link) => {
      const ing = db.ingredients.find((i) => i.id === link.ingredientId);
      return ing && ing.autoPauseDishes && ing.stockQty <= 0;
    });
    if (outOfStock && dish.available) {
      dish.available = false;
      pausedCount += 1;
      pushNotification(
        db,
        "inventory",
        `Auto-Paused: ${dish.name}`,
        "Required ingredient reached zero stock. Restock to re-enable."
      );
    }
  }
  return pausedCount;
}
function isSafeUrl(url) {
  if (!url) return true;
  if (url.startsWith("#") || url.startsWith("/uploads/") || url.startsWith("/src/assets/")) return true;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
function registerEnterpriseAdminRoutes(app2, requireAuth2, uploadsDir) {
  const requirePerm = (perm) => {
    return (req, res, next) => {
      requireAuth2(req, res, () => {
        if (!hasPermission(req.authUser, perm)) {
          res.status(403).json({
            error: `Access denied. Requires "${perm}" permission.`
          });
          return;
        }
        next();
      });
    };
  };
  app2.get("/api/site-config", (_req, res) => {
    const db = loadDb();
    res.json({
      websiteConfig: db.websiteConfig.published,
      lastPublishedAt: db.websiteConfig.lastPublishedAt
    });
  });
  app2.post("/api/newsletter", (req, res) => {
    const parsed = z.object({
      email: z.string().trim().email(),
      name: z.string().trim().max(80).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    mutateDb((db) => {
      const existing = db.subscribers.find((s) => s.email.toLowerCase() === emailLower);
      if (existing) {
        existing.active = true;
        if (parsed.data.name) existing.name = parsed.data.name;
      } else {
        db.subscribers.unshift({
          id: `sub-${crypto2.randomUUID().slice(0, 8)}`,
          email: emailLower,
          name: parsed.data.name,
          subscribedAt: (/* @__PURE__ */ new Date()).toISOString(),
          active: true
        });
      }
    });
    res.status(201).json({ ok: true });
  });
  app2.post("/api/track/campaign/:id", (req, res) => {
    const action = req.body?.action === "impression" ? "impression" : "click";
    mutateDb((db) => {
      const cmp = db.campaigns.find((c) => c.id === req.params.id);
      if (!cmp) return;
      if (action === "impression") cmp.impressions += 1;
      else cmp.clicks += 1;
    });
    res.json({ ok: true });
  });
  app2.get("/api/admin/bi", requirePerm("analytics"), (req, res) => {
    const db = loadDb();
    const rangeParam = typeof req.query.range === "string" ? req.query.range : "30d";
    const customStart = typeof req.query.start === "string" ? req.query.start : "";
    const customEnd = typeof req.query.end === "string" ? req.query.end : "";
    const now = /* @__PURE__ */ new Date();
    let startMs = now.getTime() - 30 * 864e5;
    let endMs = now.getTime() + 864e5;
    if (rangeParam === "today") {
      const d = /* @__PURE__ */ new Date();
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
    } else if (rangeParam === "yesterday") {
      const d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() - 1);
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
      endMs = d.getTime() + 864e5;
    } else if (rangeParam === "7d") {
      startMs = now.getTime() - 7 * 864e5;
    } else if (rangeParam === "30d") {
      startMs = now.getTime() - 30 * 864e5;
    } else if (rangeParam === "90d") {
      startMs = now.getTime() - 90 * 864e5;
    } else if (rangeParam === "year") {
      startMs = new Date(now.getFullYear(), 0, 1).getTime();
    } else if (rangeParam === "custom" && customStart) {
      startMs = new Date(customStart).getTime();
      if (customEnd) endMs = new Date(customEnd).getTime() + 864e5;
    }
    const inRangeOrders = db.orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= startMs && t < endMs;
    });
    const validOrders = inRangeOrders.filter((o) => o.status !== "cancelled");
    const cancelledOrders = inRangeOrders.filter((o) => o.status === "cancelled");
    const grossRevenue = roundMoney(validOrders.reduce((s, o) => s + o.subtotal, 0));
    const totalDiscounts = roundMoney(validOrders.reduce((s, o) => s + o.discount, 0));
    const totalTax = roundMoney(validOrders.reduce((s, o) => s + o.tax, 0));
    const deliveryRevenue = roundMoney(validOrders.reduce((s, o) => s + o.deliveryFee, 0));
    const netSales = roundMoney(validOrders.reduce((s, o) => s + o.total, 0));
    const rangeRefunds = db.refunds.filter((r) => {
      const t = new Date(r.createdAt).getTime();
      return t >= startMs && t < endMs && r.status === "processed";
    });
    const totalRefunds = roundMoney(rangeRefunds.reduce((s, r) => s + r.amount, 0));
    let totalCogs = 0;
    const dishPerf = /* @__PURE__ */ new Map();
    const categoryPerf = /* @__PURE__ */ new Map();
    const comboCounts = /* @__PURE__ */ new Map();
    for (const order of validOrders) {
      const uniqueNames = Array.from(new Set(order.items.map((i) => i.name))).sort();
      for (let i = 0; i < uniqueNames.length; i++) {
        for (let j = i + 1; j < uniqueNames.length; j++) {
          const pair = `${uniqueNames[i]} + ${uniqueNames[j]}`;
          comboCounts.set(pair, (comboCounts.get(pair) || 0) + 1);
        }
      }
      for (const item of order.items) {
        const dish = db.dishes.find((d) => d.id === item.dishId);
        const unitCost = dish?.costPrice ?? 0;
        const itemCost = roundMoney(unitCost * item.quantity);
        totalCogs = roundMoney(totalCogs + itemCost);
        const dp = dishPerf.get(item.dishId) || {
          dishId: item.dishId,
          name: item.name,
          quantity: 0,
          revenue: 0,
          cost: 0,
          profit: 0
        };
        dp.quantity += item.quantity;
        dp.revenue = roundMoney(dp.revenue + item.lineTotal);
        dp.cost = roundMoney(dp.cost + itemCost);
        dp.profit = roundMoney(dp.revenue - dp.cost);
        dishPerf.set(item.dishId, dp);
        const cat = db.categories.find((c) => c.id === dish?.categoryId);
        const catName = cat?.name || "Other";
        const cp = categoryPerf.get(catName) || { name: catName, revenue: 0, quantity: 0 };
        cp.revenue = roundMoney(cp.revenue + item.lineTotal);
        cp.quantity += item.quantity;
        categoryPerf.set(catName, cp);
      }
    }
    const rangeExpenses = db.expenses.filter((e) => {
      const t = new Date(e.date).getTime();
      return t >= startMs && t < endMs;
    });
    const operatingExpenses = roundMoney(rangeExpenses.reduce((s, e) => s + e.amount, 0));
    const netRevenueAfterRefunds = roundMoney(netSales - totalTax - totalRefunds);
    const grossProfit = roundMoney(grossRevenue - totalDiscounts - totalCogs);
    const estimatedProfit = roundMoney(netRevenueAfterRefunds - totalCogs - operatingExpenses);
    const daysCount = Math.min(365, Math.max(1, Math.round((endMs - startMs) / 864e5)));
    const bucketMode = daysCount <= 31 ? "day" : "month";
    const timeSeriesMap = /* @__PURE__ */ new Map();
    if (bucketMode === "day") {
      const span = Math.min(30, daysCount);
      for (let i = span - 1; i >= 0; i--) {
        const d = new Date(Math.min(Date.now(), endMs - 1));
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        timeSeriesMap.set(key, {
          label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          revenue: 0,
          expenses: 0,
          orders: 0,
          profit: 0
        });
      }
      for (const o of validOrders) {
        const b = timeSeriesMap.get(o.createdAt.slice(0, 10));
        if (b) {
          b.revenue = roundMoney(b.revenue + o.total);
          b.orders += 1;
        }
      }
      for (const e of rangeExpenses) {
        const b = timeSeriesMap.get(e.date.slice(0, 10));
        if (b) b.expenses = roundMoney(b.expenses + e.amount);
      }
    } else {
      for (const o of validOrders) {
        const key = o.createdAt.slice(0, 7);
        const b = timeSeriesMap.get(key) || { label: key, revenue: 0, expenses: 0, orders: 0, profit: 0 };
        b.revenue = roundMoney(b.revenue + o.total);
        b.orders += 1;
        timeSeriesMap.set(key, b);
      }
      for (const e of rangeExpenses) {
        const key = e.date.slice(0, 7);
        const b = timeSeriesMap.get(key) || { label: key, revenue: 0, expenses: 0, orders: 0, profit: 0 };
        b.expenses = roundMoney(b.expenses + e.amount);
        timeSeriesMap.set(key, b);
      }
    }
    const timeSeries = Array.from(timeSeriesMap.values()).map((row) => ({
      ...row,
      profit: roundMoney(row.revenue - row.expenses)
    }));
    const paymentMethods = /* @__PURE__ */ new Map();
    const orderStatuses = /* @__PURE__ */ new Map();
    const fulfillmentSplit = { delivery: 0, pickup: 0 };
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => ({ day: d, orders: 0, revenue: 0 }));
    const hoursMap = /* @__PURE__ */ new Map();
    for (const o of inRangeOrders) {
      orderStatuses.set(o.status, (orderStatuses.get(o.status) || 0) + 1);
      if (o.status !== "cancelled") {
        paymentMethods.set(o.paymentMethod, roundMoney((paymentMethods.get(o.paymentMethod) || 0) + o.total));
        fulfillmentSplit[o.fulfillment] += 1;
        const dt = new Date(o.createdAt);
        weekdays[dt.getDay()].orders += 1;
        weekdays[dt.getDay()].revenue = roundMoney(weekdays[dt.getDay()].revenue + o.total);
        hoursMap.set(dt.getHours(), (hoursMap.get(dt.getHours()) || 0) + 1);
      }
    }
    const peakHours = Array.from(hoursMap.entries()).sort((a, b) => a[0] - b[0]).map(([hour, orders]) => ({ hour: `${String(hour).padStart(2, "0")}:00`, orders }));
    const custOrders = /* @__PURE__ */ new Map();
    for (const o of db.orders.filter((x) => x.status !== "cancelled")) {
      const k = o.customerEmail.toLowerCase();
      const c = custOrders.get(k) || { name: o.customerName, email: o.customerEmail, orders: 0, spent: 0 };
      c.orders += 1;
      c.spent = roundMoney(c.spent + o.total);
      custOrders.set(k, c);
    }
    const custList = Array.from(custOrders.values());
    const returningCount = custList.filter((c) => c.orders > 1).length;
    const newCount = custList.length - returningCount;
    const activeTables = db.tables.filter((t) => t.active).length;
    const occupiedTables = db.tables.filter((t) => t.active && (t.occupancyStatus === "occupied" || t.occupancyStatus === "reserved")).length;
    const activeResvCount = db.reservations.filter((r) => r.status === "confirmed" || r.status === "seated").length;
    const avgPrepMinutes = db.dishes.length > 0 ? Math.round(db.dishes.reduce((s, d) => s + d.prepMinutes, 0) / db.dishes.length) : 0;
    res.json({
      range: rangeParam,
      financials: {
        grossRevenue,
        netSales,
        netRevenueAfterRefunds,
        totalDiscounts,
        totalTax,
        deliveryRevenue,
        totalRefunds,
        totalCogs,
        operatingExpenses,
        grossProfit,
        estimatedProfit
      },
      orders: {
        total: inRangeOrders.length,
        completed: validOrders.filter((o) => o.status === "completed").length,
        cancelled: cancelledOrders.length,
        pending: inRangeOrders.filter((o) => ["pending", "confirmed", "preparing"].includes(o.status)).length,
        avgOrderValue: validOrders.length > 0 ? roundMoney(netSales / validOrders.length) : 0,
        cancellationRate: inRangeOrders.length > 0 ? roundMoney(cancelledOrders.length / inRangeOrders.length * 100) : 0,
        fulfillmentSplit: [
          { name: "Delivery", value: fulfillmentSplit.delivery },
          { name: "Pickup", value: fulfillmentSplit.pickup }
        ],
        byStatus: Array.from(orderStatuses.entries()).map(([name, value]) => ({ name, value })),
        byPayment: Array.from(paymentMethods.entries()).map(([name, value]) => ({ name, value })),
        byWeekday: weekdays,
        peakHours
      },
      products: {
        ranked: Array.from(dishPerf.values()).sort((a, b) => b.revenue - a.revenue),
        leastSelling: db.dishes.filter((d) => !dishPerf.has(d.id)).slice(0, 8).map((d) => ({ dishId: d.id, name: d.name, quantity: 0, revenue: 0 })),
        byCategory: Array.from(categoryPerf.values()).sort((a, b) => b.revenue - a.revenue),
        popularCombinations: Array.from(comboCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([pair, count]) => ({ pair, count }))
      },
      customers: {
        total: custList.length,
        returning: returningCount,
        new: newCount,
        retentionRate: custList.length > 0 ? roundMoney(returningCount / custList.length * 100) : 0,
        avgSpending: custList.length > 0 ? roundMoney(custList.reduce((s, c) => s + c.spent, 0) / custList.length) : 0,
        topCustomers: [...custList].sort((a, b) => b.spent - a.spent).slice(0, 8)
      },
      operations: {
        avgPrepMinutes,
        avgDeliveryMinutes: 28,
        activeTables,
        occupiedTables,
        tableUtilization: activeTables > 0 ? roundMoney(occupiedTables / activeTables * 100) : 0,
        activeReservations: activeResvCount,
        reservationOccupancy: activeTables > 0 ? Math.min(100, roundMoney(activeResvCount / activeTables * 100)) : 0,
        lowStockCount: db.ingredients.filter((i) => i.stockQty <= i.reorderLevel).length
      },
      timeSeries,
      expensesByCategory: Object.entries(
        rangeExpenses.reduce((acc, e) => {
          acc[e.category] = roundMoney((acc[e.category] || 0) + e.amount);
          return acc;
        }, {})
      ).map(([name, value]) => ({ name, value }))
    });
  });
  app2.get("/api/admin/dashboard-layout", requirePerm("overview"), (_req, res) => {
    res.json({ widgets: loadDb().dashboardLayout });
  });
  app2.put("/api/admin/dashboard-layout", requirePerm("overview"), (req, res) => {
    const parsed = z.object({
      widgets: z.array(
        z.object({
          id: z.string(),
          type: z.string(),
          title: z.string(),
          visible: z.boolean(),
          span: z.union([z.literal(1), z.literal(2)])
        })
      )
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid widget layout." });
      return;
    }
    const saved = mutateDb((db) => {
      db.dashboardLayout = parsed.data.widgets;
      return db.dashboardLayout;
    });
    res.json({ widgets: saved });
  });
  app2.post("/api/admin/dashboard-layout/reset", requirePerm("overview"), (_req, res) => {
    const widgets = mutateDb((db) => {
      db.dashboardLayout = createDefaultDashboardLayout();
      return db.dashboardLayout;
    });
    res.json({ widgets });
  });
  app2.get("/api/admin/cms", requirePerm("cms"), (_req, res) => {
    const db = loadDb();
    res.json({ websiteConfig: db.websiteConfig });
  });
  app2.put("/api/admin/cms/draft", requirePerm("cms"), (req, res) => {
    const { content, scheduledPublishAt } = req.body || {};
    if (!content || typeof content !== "object") {
      res.status(400).json({ error: "Draft content is required." });
      return;
    }
    if (content.seo?.ogImage && !isSafeUrl(content.seo.ogImage)) {
      res.status(400).json({ error: "Invalid SEO image URL." });
      return;
    }
    const updated = mutateDb((db) => {
      db.websiteConfig.draft = content;
      if (scheduledPublishAt !== void 0) {
        db.websiteConfig.scheduledPublishAt = scheduledPublishAt || void 0;
      }
      logAudit(db, req, "SAVE_DRAFT", "CMS", "Updated website CMS draft configuration.");
      return db.websiteConfig;
    });
    res.json({ websiteConfig: updated });
  });
  app2.post("/api/admin/cms/publish", requirePerm("cms"), (req, res) => {
    const label = typeof req.body?.label === "string" && req.body.label.trim() ? req.body.label.trim() : "Published Update";
    const updated = mutateDb((db) => {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const snapshotContent = structuredClone(db.websiteConfig.draft);
      db.websiteConfig.published = snapshotContent;
      db.websiteConfig.lastPublishedAt = now;
      db.websiteConfig.lastPublishedBy = req.authUser?.email || "admin";
      db.websiteConfig.scheduledPublishAt = void 0;
      db.websiteConfig.versions.unshift({
        id: `ver-${crypto2.randomUUID().slice(0, 8)}`,
        label,
        author: req.authUser?.email || "admin",
        createdAt: now,
        content: structuredClone(snapshotContent)
      });
      if (db.websiteConfig.versions.length > 25) db.websiteConfig.versions.length = 25;
      db.settings.name = snapshotContent.header.brandName || db.settings.name;
      db.settings.tagline = snapshotContent.header.tagline || db.settings.tagline;
      const heroSec = snapshotContent.homepageSections.find((s) => s.type === "hero");
      if (heroSec) {
        db.settings.heroHeadline = heroSec.title || db.settings.heroHeadline;
        db.settings.heroSubheadline = heroSec.body || db.settings.heroSubheadline;
      }
      pushNotification(db, "system", "Website Published", `${label} is now live on the storefront.`);
      logAudit(db, req, "PUBLISH_CMS", "CMS", `Published "${label}" to live storefront.`);
      return db.websiteConfig;
    });
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });
  app2.post("/api/admin/cms/restore/:versionId", requirePerm("cms"), (req, res) => {
    const updated = mutateDb((db) => {
      const ver = db.websiteConfig.versions.find((v) => v.id === req.params.versionId);
      if (!ver) return null;
      db.websiteConfig.draft = structuredClone(ver.content);
      db.websiteConfig.published = structuredClone(ver.content);
      db.websiteConfig.lastPublishedAt = (/* @__PURE__ */ new Date()).toISOString();
      db.websiteConfig.lastPublishedBy = req.authUser?.email || "admin";
      logAudit(db, req, "RESTORE_VERSION", "CMS", `Restored version "${ver.label}".`);
      return db.websiteConfig;
    });
    if (!updated) {
      res.status(404).json({ error: "Version not found." });
      return;
    }
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });
  app2.post("/api/admin/design/reset", requirePerm("design"), (req, res) => {
    const updated = mutateDb((db) => {
      const fresh = createDefaultWebsiteConfig(db.settings.name, db.settings.tagline);
      db.websiteConfig.draft.design = fresh.design;
      logAudit(db, req, "RESET_DESIGN", "Design", "Reset draft theme & component design tokens to defaults.");
      return db.websiteConfig;
    });
    res.json({ websiteConfig: updated });
  });
  app2.put("/api/admin/design/publish", requirePerm("design"), (req, res) => {
    const designPayload = req.body?.design;
    if (!designPayload || !designPayload.themes) {
      res.status(400).json({ error: "Valid design payload required." });
      return;
    }
    const updated = mutateDb((db) => {
      db.websiteConfig.draft.design = designPayload;
      db.websiteConfig.published.design = structuredClone(designPayload);
      db.websiteConfig.lastPublishedAt = (/* @__PURE__ */ new Date()).toISOString();
      db.websiteConfig.lastPublishedBy = req.authUser?.email || "admin";
      logAudit(db, req, "PUBLISH_DESIGN", "Design", "Published theme and appearance configuration.");
      return db.websiteConfig;
    });
    invalidatePublishedConfigCache();
    res.json({ websiteConfig: updated });
  });
  app2.get("/api/admin/media", requirePerm("cms"), (_req, res) => {
    res.json({ media: loadDb().media });
  });
  app2.post("/api/admin/media", requirePerm("cms"), (req, res) => {
    const { title, dataUrl, folder = "dishes" } = req.body || {};
    if (typeof dataUrl !== "string") {
      res.status(400).json({ error: "Image dataUrl is required." });
      return;
    }
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: "Only PNG, JPEG, and WebP images are supported." });
      return;
    }
    const ext = match[1] === "jpg" ? "jpeg" : match[1];
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: "Image must be 3MB or smaller." });
      return;
    }
    const filename = `media-${crypto2.randomUUID()}.${ext}`;
    const target = path2.resolve(uploadsDir, filename);
    if (!target.startsWith(uploadsDir + path2.sep)) {
      res.status(400).json({ error: "Invalid upload path." });
      return;
    }
    if (!fs2.existsSync(uploadsDir)) {
      fs2.mkdirSync(uploadsDir, { recursive: true });
    }
    fs2.writeFileSync(target, buffer);
    const asset = mutateDb((db) => {
      const rec = {
        id: `med-${crypto2.randomUUID().slice(0, 8)}`,
        title: typeof title === "string" && title.trim() ? title.trim().slice(0, 80) : "Uploaded Image",
        url: `/uploads/${filename}`,
        folder: ["dishes", "salon", "chef", "banners"].includes(folder) ? folder : "dishes",
        uploadedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.media.unshift(rec);
      logAudit(db, req, "UPLOAD_MEDIA", "Media", `Uploaded ${rec.title}.`);
      return rec;
    });
    res.status(201).json({ asset });
  });
  app2.delete("/api/admin/media/:id", requirePerm("cms"), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.media.findIndex((m) => m.id === req.params.id);
      if (idx === -1) return false;
      db.media.splice(idx, 1);
      logAudit(db, req, "DELETE_MEDIA", "Media", `Removed media asset ${req.params.id}.`);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: "Asset not found." });
      return;
    }
    res.json({ ok: true });
  });
  app2.get("/api/admin/tables", requirePerm("operations"), (_req, res) => {
    res.json({ tables: loadDb().tables });
  });
  app2.post("/api/admin/tables", requirePerm("operations"), (req, res) => {
    const parsed = z.object({
      label: z.string().trim().min(1).max(30),
      zone: z.enum(["Bamboo Courtyard", "Main Salon", "Hearth Counter", "Private Tea Room"]),
      capacity: z.number().int().min(1).max(20)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid table details." });
      return;
    }
    const table = mutateDb((db) => {
      const rec = {
        id: `tbl-${crypto2.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        occupancyStatus: "available",
        active: true
      };
      db.tables.push(rec);
      logAudit(db, req, "CREATE_TABLE", "Tables", `Added table ${rec.label} (${rec.zone}).`);
      return rec;
    });
    res.status(201).json({ table });
  });
  app2.patch("/api/admin/tables/:id", requirePerm("operations"), (req, res) => {
    const parsed = z.object({
      label: z.string().trim().min(1).max(30).optional(),
      zone: z.enum(["Bamboo Courtyard", "Main Salon", "Hearth Counter", "Private Tea Room"]).optional(),
      capacity: z.number().int().min(1).max(20).optional(),
      occupancyStatus: z.enum(["available", "reserved", "occupied", "cleaning"]).optional(),
      active: z.boolean().optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid table update." });
      return;
    }
    const updated = mutateDb((db) => {
      const tbl = db.tables.find((t) => t.id === req.params.id);
      if (!tbl) return null;
      Object.assign(tbl, parsed.data);
      return tbl;
    });
    if (!updated) {
      res.status(404).json({ error: "Table not found." });
      return;
    }
    res.json({ table: updated });
  });
  app2.delete("/api/admin/tables/:id", requirePerm("operations"), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.tables.findIndex((t) => t.id === req.params.id);
      if (idx === -1) return false;
      db.tables.splice(idx, 1);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: "Table not found." });
      return;
    }
    res.json({ ok: true });
  });
  app2.patch("/api/admin/kds/orders/:id", requirePerm("kitchen"), (req, res) => {
    const parsed = z.object({
      status: z.enum(["pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"]).optional(),
      priority: z.enum(["normal", "high", "rush"]).optional(),
      assignedDriver: z.string().trim().max(80).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid order update." });
      return;
    }
    const updated = mutateDb((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return null;
      if (parsed.data.status) {
        if (parsed.data.status === "preparing" && !order.prepStartedAt) {
          order.prepStartedAt = (/* @__PURE__ */ new Date()).toISOString();
        }
        if (parsed.data.status === "ready") {
          order.readyAt = (/* @__PURE__ */ new Date()).toISOString();
        }
        order.status = parsed.data.status;
      }
      if (parsed.data.priority) order.priority = parsed.data.priority;
      if (parsed.data.assignedDriver !== void 0) order.assignedDriver = parsed.data.assignedDriver;
      order.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      logAudit(db, req, "UPDATE_ORDER", "Orders", `Order ${order.orderNumber} -> ${order.status}`);
      return order;
    });
    if (!updated) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    res.json({ order: updated });
  });
  app2.get("/api/admin/inventory", requirePerm("inventory"), (_req, res) => {
    const db = loadDb();
    res.json({
      ingredients: db.ingredients,
      suppliers: db.suppliers,
      purchases: db.purchases
    });
  });
  app2.post("/api/admin/ingredients", requirePerm("inventory"), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      sku: z.string().trim().min(2).max(24),
      unit: z.string().trim().min(1).max(20),
      stockQty: z.number().finite().min(0),
      reorderLevel: z.number().finite().min(0),
      unitCost: z.number().finite().min(0),
      supplierId: z.string().optional(),
      autoPauseDishes: z.boolean().default(true)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ingredient details." });
      return;
    }
    const created = mutateDb((db) => {
      const rec = {
        id: `ing-${crypto2.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        lastRestockedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.ingredients.unshift(rec);
      enforceAutoAvailability(db);
      logAudit(db, req, "CREATE_INGREDIENT", "Inventory", `Added ingredient ${rec.name}.`);
      return rec;
    });
    res.status(201).json({ ingredient: created });
  });
  app2.patch("/api/admin/ingredients/:id", requirePerm("inventory"), (req, res) => {
    const parsed = z.object({
      stockQty: z.number().finite().min(0).optional(),
      reorderLevel: z.number().finite().min(0).optional(),
      unitCost: z.number().finite().min(0).optional(),
      autoPauseDishes: z.boolean().optional(),
      adjustDelta: z.number().finite().optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid stock adjustment." });
      return;
    }
    const result = mutateDb((db) => {
      const ing = db.ingredients.find((i) => i.id === req.params.id);
      if (!ing) return null;
      if (parsed.data.adjustDelta !== void 0) {
        ing.stockQty = Math.max(0, roundMoney(ing.stockQty + parsed.data.adjustDelta));
        if (parsed.data.adjustDelta > 0) ing.lastRestockedAt = (/* @__PURE__ */ new Date()).toISOString();
      }
      if (parsed.data.stockQty !== void 0) ing.stockQty = parsed.data.stockQty;
      if (parsed.data.reorderLevel !== void 0) ing.reorderLevel = parsed.data.reorderLevel;
      if (parsed.data.unitCost !== void 0) ing.unitCost = parsed.data.unitCost;
      if (parsed.data.autoPauseDishes !== void 0) ing.autoPauseDishes = parsed.data.autoPauseDishes;
      const pausedCount = enforceAutoAvailability(db);
      logAudit(db, req, "ADJUST_STOCK", "Inventory", `${ing.name} stock -> ${ing.stockQty} ${ing.unit}`);
      return { ingredient: ing, pausedCount };
    });
    if (!result) {
      res.status(404).json({ error: "Ingredient not found." });
      return;
    }
    res.json(result);
  });
  app2.post("/api/admin/suppliers", requirePerm("inventory"), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      contactName: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      phone: z.string().trim().min(5).max(30),
      category: z.string().trim().min(2).max(50),
      leadTimeDays: z.number().int().min(0).max(60)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid supplier details." });
      return;
    }
    const supplier = mutateDb((db) => {
      const rec = { id: `sup-${crypto2.randomUUID().slice(0, 6)}`, ...parsed.data, active: true };
      db.suppliers.unshift(rec);
      return rec;
    });
    res.status(201).json({ supplier });
  });
  app2.post("/api/admin/purchases", requirePerm("inventory"), (req, res) => {
    const parsed = z.object({
      supplierId: z.string().min(1),
      ingredientId: z.string().min(1),
      quantity: z.number().finite().positive(),
      unitCost: z.number().finite().min(0),
      note: z.string().trim().max(160).default("")
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid purchase record." });
      return;
    }
    const purchase = mutateDb((db) => {
      const ing = db.ingredients.find((i) => i.id === parsed.data.ingredientId);
      const totalCost = roundMoney(parsed.data.quantity * parsed.data.unitCost);
      const rec = {
        id: `pur-${crypto2.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        totalCost,
        purchasedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.purchases.unshift(rec);
      if (ing) {
        ing.stockQty = roundMoney(ing.stockQty + parsed.data.quantity);
        ing.unitCost = parsed.data.unitCost;
        ing.lastRestockedAt = rec.purchasedAt;
      }
      logAudit(db, req, "RECORD_PURCHASE", "Inventory", `Purchased ${parsed.data.quantity} units ($${totalCost}).`);
      return rec;
    });
    res.status(201).json({ purchase });
  });
  app2.get("/api/admin/finance", requirePerm("finance"), (_req, res) => {
    const db = loadDb();
    res.json({
      expenses: db.expenses,
      refunds: db.refunds,
      orders: db.orders
    });
  });
  app2.post("/api/admin/expenses", requirePerm("finance"), (req, res) => {
    const parsed = z.object({
      title: z.string().trim().min(2).max(100),
      category: z.enum(["ingredients", "payroll", "rent", "utilities", "marketing", "equipment", "other"]),
      amount: z.number().finite().positive(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      vendor: z.string().trim().min(2).max(80),
      notes: z.string().trim().max(240).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid expense details." });
      return;
    }
    const expense = mutateDb((db) => {
      const rec = { id: `exp-${crypto2.randomUUID().slice(0, 6)}`, ...parsed.data };
      db.expenses.unshift(rec);
      logAudit(db, req, "ADD_EXPENSE", "Finance", `Logged expense "${rec.title}" ($${rec.amount}).`);
      return rec;
    });
    res.status(201).json({ expense });
  });
  app2.delete("/api/admin/expenses/:id", requirePerm("finance"), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.expenses.findIndex((e) => e.id === req.params.id);
      if (idx === -1) return false;
      db.expenses.splice(idx, 1);
      logAudit(db, req, "DELETE_EXPENSE", "Finance", `Removed expense ${req.params.id}.`);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: "Expense not found." });
      return;
    }
    res.json({ ok: true });
  });
  app2.post("/api/admin/refunds", requirePerm("finance"), (req, res) => {
    const parsed = z.object({
      orderId: z.string().min(1),
      amount: z.number().finite().positive(),
      reason: z.string().trim().min(3).max(240)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid refund request." });
      return;
    }
    const refund = mutateDb((db) => {
      const order = db.orders.find((o) => o.id === parsed.data.orderId);
      if (!order) return null;
      const amt = Math.min(order.total, roundMoney(parsed.data.amount));
      const rec = {
        id: `ref-${crypto2.randomUUID().slice(0, 6)}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        amount: amt,
        reason: parsed.data.reason,
        status: "processed",
        processedBy: req.authUser?.email || "admin",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.refunds.unshift(rec);
      order.paymentStatus = "refunded";
      pushNotification(db, "refund", `Refund Processed: ${order.orderNumber}`, `$${amt.toFixed(2)} \u2014 ${parsed.data.reason}`);
      logAudit(db, req, "PROCESS_REFUND", "Finance", `Refunded $${amt.toFixed(2)} for ${order.orderNumber}.`);
      return rec;
    });
    if (!refund) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    res.status(201).json({ refund });
  });
  app2.get("/api/admin/marketing-hub", requirePerm("marketing"), (_req, res) => {
    const db = loadDb();
    res.json({
      campaigns: db.campaigns,
      subscribers: db.subscribers,
      coupons: db.coupons,
      reviews: db.reviews,
      customers: db.users.filter((u) => u.role === "customer").map(toPublicUser)
    });
  });
  app2.post("/api/admin/campaigns", requirePerm("marketing"), (req, res) => {
    const parsed = z.object({
      title: z.string().trim().min(2).max(100),
      channel: z.enum(["banner", "email", "social", "loyalty"]),
      couponCode: z.string().trim().max(24).optional(),
      message: z.string().trim().min(5).max(300),
      status: z.enum(["draft", "active", "scheduled", "ended"]).default("draft"),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid campaign details." });
      return;
    }
    const campaign = mutateDb((db) => {
      const rec = { id: `cmp-${crypto2.randomUUID().slice(0, 6)}`, ...parsed.data, clicks: 0, impressions: 0 };
      db.campaigns.unshift(rec);
      logAudit(db, req, "CREATE_CAMPAIGN", "Marketing", `Created campaign "${rec.title}".`);
      return rec;
    });
    res.status(201).json({ campaign });
  });
  app2.patch("/api/admin/campaigns/:id", requirePerm("marketing"), (req, res) => {
    const parsed = z.object({
      status: z.enum(["draft", "active", "scheduled", "ended"]).optional(),
      title: z.string().trim().min(2).max(100).optional(),
      message: z.string().trim().min(5).max(300).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid update." });
      return;
    }
    const updated = mutateDb((db) => {
      const cmp = db.campaigns.find((c) => c.id === req.params.id);
      if (!cmp) return null;
      Object.assign(cmp, parsed.data);
      return cmp;
    });
    if (!updated) {
      res.status(404).json({ error: "Campaign not found." });
      return;
    }
    res.json({ campaign: updated });
  });
  app2.post("/api/admin/reviews", requirePerm("customers"), (req, res) => {
    const parsed = z.object({
      author: z.string().trim().min(2).max(80),
      role: z.string().trim().max(60).default("Guest"),
      source: z.string().trim().max(40).default("Direct"),
      quote: z.string().trim().min(10).max(400),
      dishMentioned: z.string().trim().max(80).default("House Tasting"),
      rating: z.number().int().min(1).max(5).default(5)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid review data." });
      return;
    }
    const review = mutateDb((db) => {
      const rec = {
        id: `rev-${crypto2.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        date: (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        approved: true,
        featured: false
      };
      db.reviews.unshift(rec);
      return rec;
    });
    res.status(201).json({ review });
  });
  app2.patch("/api/admin/reviews/:id", requirePerm("customers"), (req, res) => {
    const parsed = z.object({ approved: z.boolean().optional(), featured: z.boolean().optional() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid review update." });
      return;
    }
    const updated = mutateDb((db) => {
      const rev = db.reviews.find((r) => r.id === req.params.id);
      if (!rev) return null;
      Object.assign(rev, parsed.data);
      return rev;
    });
    if (!updated) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    res.json({ review: updated });
  });
  app2.delete("/api/admin/reviews/:id", requirePerm("customers"), (req, res) => {
    const ok = mutateDb((db) => {
      const idx = db.reviews.findIndex((r) => r.id === req.params.id);
      if (idx === -1) return false;
      db.reviews.splice(idx, 1);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    res.json({ ok: true });
  });
  app2.patch("/api/admin/customers/:id/loyalty", requirePerm("marketing"), (req, res) => {
    const parsed = z.object({
      deltaPoints: z.number().int().min(-1e4).max(5e4).optional(),
      segment: z.enum(["vip", "regular", "new", "at_risk"]).optional(),
      notes: z.string().max(400).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid loyalty update." });
      return;
    }
    const updated = mutateDb((db) => {
      const u = db.users.find((x) => x.id === req.params.id && x.role === "customer");
      if (!u) return null;
      if (parsed.data.deltaPoints !== void 0) {
        u.loyaltyPoints = Math.max(0, (u.loyaltyPoints || 0) + parsed.data.deltaPoints);
      }
      if (parsed.data.segment) u.segment = parsed.data.segment;
      if (parsed.data.notes !== void 0) u.notes = parsed.data.notes;
      return toPublicUser(u);
    });
    if (!updated) {
      res.status(404).json({ error: "Registered customer not found." });
      return;
    }
    res.json({ customer: updated });
  });
  app2.get("/api/admin/notifications", requirePerm("overview"), (_req, res) => {
    res.json({ notifications: loadDb().notifications });
  });
  app2.patch("/api/admin/notifications/read-all", requirePerm("overview"), (_req, res) => {
    mutateDb((db) => {
      for (const n of db.notifications) n.read = true;
    });
    res.json({ ok: true });
  });
  app2.patch("/api/admin/notifications/:id", requirePerm("overview"), (req, res) => {
    mutateDb((db) => {
      const n = db.notifications.find((x) => x.id === req.params.id);
      if (n) n.read = Boolean(req.body?.read ?? true);
    });
    res.json({ ok: true });
  });
  app2.get("/api/admin/audit-logs", requirePerm("overview"), (_req, res) => {
    res.json({ logs: loadDb().auditLogs });
  });
  app2.get("/api/admin/staff", requirePerm("users"), (_req, res) => {
    const db = loadDb();
    res.json({
      staff: db.users.filter((u) => u.role === "admin").map(toPublicUser),
      roles: Object.entries(ROLE_LABELS).map(([key, label]) => ({
        key,
        label,
        permissions: ROLE_PERMISSIONS[key]
      })),
      allPermissions: ALL_PERMISSIONS
    });
  });
  app2.post("/api/admin/staff", requirePerm("users"), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      password: z.string().min(8).max(128),
      adminRole: z.enum([
        "super_admin",
        "restaurant_manager",
        "order_manager",
        "kitchen_staff",
        "marketing_manager",
        "content_editor",
        "financial_manager"
      ])
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Provide name, valid email, role, and password (8+ chars)." });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const db = loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    const created = mutateDb((state) => {
      const staff = {
        id: `usr-${crypto2.randomUUID().slice(0, 8)}`,
        email: emailLower,
        name: parsed.data.name,
        phone: "",
        role: "admin",
        adminRole: parsed.data.adminRole,
        passwordHash: hashPassword(parsed.data.password),
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      state.users.push(staff);
      logAudit(state, req, "CREATE_STAFF", "Staff", `Added ${staff.email} as ${ROLE_LABELS[staff.adminRole]}.`);
      return staff;
    });
    res.status(201).json({ staff: toPublicUser(created) });
  });
  app2.patch("/api/admin/staff/:id", requirePerm("users"), (req, res) => {
    const parsed = z.object({
      active: z.boolean().optional(),
      adminRole: z.enum([
        "super_admin",
        "restaurant_manager",
        "order_manager",
        "kitchen_staff",
        "marketing_manager",
        "content_editor",
        "financial_manager"
      ]).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid staff update." });
      return;
    }
    const updated = mutateDb((db) => {
      const u = db.users.find((x) => x.id === req.params.id && x.role === "admin");
      if (!u) return null;
      if (parsed.data.active !== void 0) u.active = parsed.data.active;
      if (parsed.data.adminRole) u.adminRole = parsed.data.adminRole;
      logAudit(db, req, "UPDATE_STAFF", "Staff", `Updated ${u.email} role/status.`);
      return toPublicUser(u);
    });
    if (!updated) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }
    res.json({ staff: updated });
  });
  app2.get("/api/admin/backup", requirePerm("system"), (_req, res) => {
    const db = loadDb();
    const safeDump = {
      ...db,
      users: db.users.map(toPublicUser),
      exportedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="qinglan-backup.json"');
    res.send(JSON.stringify(safeDump, null, 2));
  });
  app2.get("/api/admin/themes", requirePerm("design"), (_req, res) => {
    const db = loadDb();
    res.json({
      draft: db.websiteConfig.draft.design,
      published: db.websiteConfig.published.design,
      periods: ["morning", "afternoon", "evening", "night"]
    });
  });
}

// server.ts
var IS_VERCEL2 = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
var PORT = Number(process.env.PORT || 3e3);
var UPLOADS_DIR = IS_VERCEL2 ? path3.join(os2.tmpdir(), "qinglan-uploads") : path3.resolve(process.cwd(), "uploads");
try {
  if (!fs3.existsSync(UPLOADS_DIR)) {
    fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch (err) {
  console.error("Could not initialize uploads directory:", err);
}
var app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "5mb" }));
app.use("/uploads", express.static(UPLOADS_DIR, { maxAge: "7d", dotfiles: "ignore" }));
function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) req.authUser = payload;
  }
  next();
}
function requireAuth(req, res, next) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired session." });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.sub);
  if (payload.sub !== "env-admin" && (!user || !user.active)) {
    res.status(401).json({ error: "Account unavailable." });
    return;
  }
  req.authUser = payload;
  next();
}
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== "admin") {
      res.status(403).json({ error: "Administrator access required." });
      return;
    }
    next();
  });
}
function roundMoney2(n) {
  return Math.round(n * 100) / 100;
}
function csvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
function computeCouponDiscount(coupon, subtotal) {
  if (!coupon.active) return { valid: false, discount: 0, reason: "This code is no longer active." };
  if (coupon.usedCount >= coupon.maxUses) return { valid: false, discount: 0, reason: "Usage limit reached." };
  if (new Date(coupon.expiresAt).getTime() < Date.now() - 864e5) {
    return { valid: false, discount: 0, reason: "This code has expired." };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of $${coupon.minOrder.toFixed(0)} required for ${coupon.code}.`
    };
  }
  const raw = coupon.discountType === "percent" ? subtotal * coupon.value / 100 : coupon.value;
  return { valid: true, discount: roundMoney2(Math.min(raw, subtotal)) };
}
function isEnvAdminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}
app.get("/api/bootstrap", (_req, res) => {
  const db = loadDb();
  const sortedCategories = [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  res.json({
    settings: db.settings,
    categories: sortedCategories,
    dishes: db.dishes,
    reviews: db.reviews.filter((r) => r.approved !== false),
    tablesCount: db.tables.filter((t) => t.active).length,
    zones: Array.from(new Set(db.tables.filter((t) => t.active).map((t) => t.zone))),
    websiteConfig: getPublishedConfigCached()
  });
});
app.get("/api/menu", (req, res) => {
  const db = loadDb();
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const dietary = typeof req.query.dietary === "string" ? req.query.dietary.trim().toLowerCase() : "";
  const filter = typeof req.query.filter === "string" ? req.query.filter.trim().toLowerCase() : "";
  let items = db.dishes;
  if (category && category !== "all") {
    items = items.filter((d) => d.categoryId === category);
  }
  if (q) {
    items = items.filter(
      (d) => d.name.toLowerCase().includes(q) || d.chineseName.includes(q) || d.description.toLowerCase().includes(q) || d.ingredients.some((i) => i.toLowerCase().includes(q))
    );
  }
  if (dietary && dietary !== "all") {
    items = items.filter((d) => d.dietary.some((tag) => tag.toLowerCase().includes(dietary)));
  }
  if (filter === "popular") items = items.filter((d) => d.popular);
  if (filter === "chef") items = items.filter((d) => d.chefSpecial);
  if (filter === "seasonal") items = items.filter((d) => d.seasonal);
  res.json({ dishes: items });
});
var TIME_SLOTS = [
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30"
];
app.get("/api/availability", (req, res) => {
  const db = loadDb();
  const date = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const guests = Math.min(12, Math.max(1, Number(req.query.guests) || 2));
  const preferredZone = typeof req.query.zone === "string" ? req.query.zone : "";
  const eligibleTables = db.tables.filter(
    (t) => t.active && t.capacity >= guests && (!preferredZone || preferredZone === "Any" || t.zone === preferredZone)
  );
  const slots = TIME_SLOTS.map((time) => {
    const reservedTableIds = new Set(
      db.reservations.filter((r) => r.date === date && r.time === time && r.status !== "cancelled" && r.status !== "no_show").map((r) => r.tableId)
    );
    const openTables = eligibleTables.filter((t) => !reservedTableIds.has(t.id));
    return {
      time,
      available: openTables.length > 0,
      remainingTables: openTables.length,
      zones: Array.from(new Set(openTables.map((t) => t.zone)))
    };
  });
  res.json({ date, guests, slots });
});
app.post("/api/coupons/validate", (req, res) => {
  const parsed = z2.object({
    code: z2.string().trim().min(1).max(32),
    subtotal: z2.number().finite().min(0)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid promo code and order subtotal." });
    return;
  }
  const db = loadDb();
  const normalized = parsed.data.code.toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) {
    res.status(404).json({ error: "Promo code not found." });
    return;
  }
  const check = computeCouponDiscount(coupon, parsed.data.subtotal);
  if (!check.valid) {
    res.status(400).json({ error: check.reason });
    return;
  }
  res.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      value: coupon.value,
      discountAmount: check.discount
    }
  });
});
var orderSchema = z2.object({
  customerName: z2.string().trim().min(2).max(80),
  customerEmail: z2.string().trim().email(),
  customerPhone: z2.string().trim().min(7).max(24),
  fulfillment: z2.enum(["delivery", "pickup"]),
  address: z2.object({
    street: z2.string().trim().min(3).max(140),
    unit: z2.string().trim().max(32).optional(),
    city: z2.string().trim().min(2).max(60),
    postalCode: z2.string().trim().min(3).max(20)
  }).optional(),
  items: z2.array(
    z2.object({
      dishId: z2.string().min(1),
      quantity: z2.number().int().min(1).max(25),
      selectedOptionIds: z2.array(z2.string()).default([]),
      notes: z2.string().trim().max(240).optional()
    })
  ).min(1).max(40),
  couponCode: z2.string().trim().max(32).optional(),
  paymentMethod: z2.enum(["card", "apple_pay", "cod"]),
  specialInstructions: z2.string().trim().max(400).optional()
});
app.post("/api/orders", optionalAuth, (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all required order details.", details: parsed.error.flatten() });
    return;
  }
  const input = parsed.data;
  if (input.fulfillment === "delivery" && !input.address) {
    res.status(400).json({ error: "Delivery address is required." });
    return;
  }
  try {
    const order = mutateDb((db) => {
      if (!db.settings.acceptingOrders) {
        throw Object.assign(new Error("Online ordering is temporarily paused."), { status: 409 });
      }
      const lineItems = [];
      for (const reqItem of input.items) {
        const dish = db.dishes.find((d) => d.id === reqItem.dishId);
        if (!dish || !dish.available) {
          throw Object.assign(new Error("One of your selected dishes is currently unavailable."), { status: 400 });
        }
        let extra = 0;
        const selectedOptions = [];
        for (const optId of reqItem.selectedOptionIds) {
          for (const group of dish.customizations) {
            const match = group.options.find((o) => o.id === optId);
            if (match) {
              extra += match.priceDelta;
              selectedOptions.push({ groupName: group.name, label: match.label, priceDelta: match.priceDelta });
            }
          }
        }
        const unitPrice = roundMoney2(dish.price + extra);
        lineItems.push({
          dishId: dish.id,
          name: dish.name,
          unitPrice,
          quantity: reqItem.quantity,
          selectedOptions,
          notes: reqItem.notes,
          lineTotal: roundMoney2(unitPrice * reqItem.quantity)
        });
      }
      const subtotal = roundMoney2(lineItems.reduce((sum, item) => sum + item.lineTotal, 0));
      let discount = 0;
      let appliedCouponCode;
      if (input.couponCode) {
        const normalized = input.couponCode.toUpperCase();
        const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);
        if (coupon) {
          const check = computeCouponDiscount(coupon, subtotal);
          if (check.valid) {
            discount = check.discount;
            appliedCouponCode = coupon.code;
            coupon.usedCount += 1;
          } else {
            throw Object.assign(new Error(check.reason || "Invalid coupon."), { status: 400 });
          }
        } else {
          throw Object.assign(new Error("Promo code not found."), { status: 400 });
        }
      }
      const taxable = Math.max(0, subtotal - discount);
      const deliveryFee = input.fulfillment === "delivery" && subtotal < db.settings.freeDeliveryThreshold ? db.settings.deliveryFee : 0;
      const tax = roundMoney2(taxable * db.settings.taxRate);
      const total = roundMoney2(taxable + deliveryFee + tax);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const orderNumber = `QL-${4801 + db.orders.length + Math.floor(Math.random() * 9)}`;
      const created = {
        id: `ord-${crypto3.randomUUID().slice(0, 8)}`,
        orderNumber,
        userId: req.authUser?.sub,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        fulfillment: input.fulfillment,
        address: input.fulfillment === "delivery" ? input.address : void 0,
        items: lineItems,
        subtotal,
        discount,
        couponCode: appliedCouponCode,
        deliveryFee,
        tax,
        total,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === "cod" ? "pending_cod" : "paid",
        paymentRef: `PAY-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`,
        status: "confirmed",
        specialInstructions: input.specialInstructions,
        createdAt: now,
        updatedAt: now
      };
      db.orders.unshift(created);
      return created;
    });
    res.status(201).json({ order });
  } catch (err) {
    const status = err.status || 500;
    const message = err instanceof Error ? err.message : "Unable to place order.";
    res.status(status).json({ error: message });
  }
});
var reservationSchema = z2.object({
  guestName: z2.string().trim().min(2).max(80),
  guestEmail: z2.string().trim().email(),
  guestPhone: z2.string().trim().min(7).max(24),
  date: z2.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z2.string().regex(/^\d{2}:\d{2}$/),
  guests: z2.number().int().min(1).max(10),
  zone: z2.string().optional(),
  occasion: z2.string().trim().max(60).optional(),
  specialRequests: z2.string().trim().max(400).optional()
});
app.post("/api/reservations", optionalAuth, (req, res) => {
  const parsed = reservationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all reservation fields." });
    return;
  }
  const input = parsed.data;
  try {
    const reservation = mutateDb((db) => {
      if (!db.settings.acceptingReservations) {
        throw Object.assign(new Error("Reservations are temporarily closed."), { status: 409 });
      }
      const bookedIds = new Set(
        db.reservations.filter((r) => r.date === input.date && r.time === input.time && r.status !== "cancelled" && r.status !== "no_show").map((r) => r.tableId)
      );
      const candidates = db.tables.filter((t) => t.active && t.capacity >= input.guests && !bookedIds.has(t.id)).filter((t) => !input.zone || input.zone === "Any" || t.zone === input.zone).sort((a, b) => a.capacity - b.capacity);
      const fallbackCandidates = db.tables.filter((t) => t.active && t.capacity >= input.guests && !bookedIds.has(t.id)).sort((a, b) => a.capacity - b.capacity);
      const chosen = candidates[0] || fallbackCandidates[0];
      if (!chosen) {
        throw Object.assign(new Error("No tables available for that time and party size. Please select another slot."), { status: 409 });
      }
      const record = {
        id: `res-${crypto3.randomUUID().slice(0, 8)}`,
        confirmationCode: `QLT-${Math.floor(1e3 + Math.random() * 8999)}`,
        userId: req.authUser?.sub,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        guestPhone: input.guestPhone,
        date: input.date,
        time: input.time,
        guests: input.guests,
        tableId: chosen.id,
        tableLabel: chosen.label,
        zone: chosen.zone,
        occasion: input.occasion || void 0,
        specialRequests: input.specialRequests || void 0,
        status: "confirmed",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.reservations.unshift(record);
      return record;
    });
    res.status(201).json({ reservation });
  } catch (err) {
    const status = err.status || 500;
    const message = err instanceof Error ? err.message : "Could not complete reservation.";
    res.status(status).json({ error: message });
  }
});
app.post("/api/contact", (req, res) => {
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(80),
    email: z2.string().trim().email(),
    subject: z2.string().trim().min(2).max(120),
    message: z2.string().trim().min(10).max(1500)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all fields (message must be at least 10 characters)." });
    return;
  }
  const inquiry = mutateDb((db) => {
    const rec = {
      id: `inq-${crypto3.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      status: "new",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.inquiries.unshift(rec);
    return rec;
  });
  res.status(201).json({ inquiry });
});
app.get("/api/admin/bootstrap-status", (_req, res) => {
  const db = loadDb();
  const hasAdminInDb = db.users.some((u) => u.role === "admin");
  const envConfigured = isEnvAdminConfigured();
  res.json({
    envConfigured,
    needsSetup: !envConfigured && !hasAdminInDb && !db.adminClaimed,
    defaultAdminEmail: process.env.ADMIN_EMAIL || ""
  });
});
app.post("/api/admin/bootstrap-claim", (req, res) => {
  if (isEnvAdminConfigured()) {
    res.status(403).json({ error: "Admin access is managed by server environment configuration." });
    return;
  }
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(80),
    email: z2.string().trim().email(),
    password: z2.string().min(8).max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid name, email, and password (minimum 8 characters)." });
    return;
  }
  try {
    const result = mutateDb((db) => {
      if (db.adminClaimed || db.users.some((u) => u.role === "admin")) {
        throw Object.assign(new Error("Administrator account has already been claimed."), { status: 409 });
      }
      const emailLower = parsed.data.email.toLowerCase();
      const existing = db.users.find((u) => u.email.toLowerCase() === emailLower);
      if (existing) {
        existing.role = "admin";
        existing.passwordHash = hashPassword(parsed.data.password);
        existing.name = parsed.data.name;
        db.adminClaimed = true;
        return existing;
      }
      const admin = {
        id: `usr-${crypto3.randomUUID().slice(0, 8)}`,
        email: emailLower,
        name: parsed.data.name,
        phone: "",
        role: "admin",
        adminRole: "super_admin",
        passwordHash: hashPassword(parsed.data.password),
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      db.users.push(admin);
      db.adminClaimed = true;
      return admin;
    });
    const token = signAuthToken({ id: result.id, email: result.email, role: result.role, adminRole: result.adminRole || "super_admin" });
    res.status(201).json({ token, user: toPublicUser(result) });
  } catch (err) {
    const status = err.status || 500;
    const message = err instanceof Error ? err.message : "Unable to initialize administrator.";
    res.status(status).json({ error: message });
  }
});
app.post("/api/auth/register", (req, res) => {
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(80),
    email: z2.string().trim().email(),
    phone: z2.string().trim().max(24).default(""),
    password: z2.string().min(8).max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Provide a name, valid email, and password (8+ characters)." });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  const db = loadDb();
  if (db.users.some((u) => u.email.toLowerCase() === emailLower)) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }
  const user = mutateDb((state) => {
    const created = {
      id: `usr-${crypto3.randomUUID().slice(0, 8)}`,
      email: emailLower,
      name: parsed.data.name,
      phone: parsed.data.phone,
      role: "customer",
      passwordHash: hashPassword(parsed.data.password),
      addresses: [],
      favoriteDishIds: [],
      active: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    state.users.push(created);
    return created;
  });
  const token = signAuthToken({ id: user.id, email: user.email, role: user.role });
  res.status(201).json({ token, user: toPublicUser(user) });
});
app.post("/api/auth/login", (req, res) => {
  const parsed = z2.object({
    email: z2.string().trim().email(),
    password: z2.string().min(1).max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter your email and password." });
    return;
  }
  const emailLower = parsed.data.email.toLowerCase();
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || "admin@qinglan-dining.com").toLowerCase();
  if (envAdminPass && emailLower === envAdminEmail && safeCompareStrings(parsed.data.password, envAdminPass)) {
    const token2 = signAuthToken({ id: "env-admin", email: envAdminEmail, role: "admin", adminRole: "super_admin" });
    res.json({
      token: token2,
      user: {
        id: "env-admin",
        email: envAdminEmail,
        name: "Qinglan Director",
        phone: "",
        role: "admin",
        adminRole: "super_admin",
        permissions: ROLE_PERMISSIONS.super_admin,
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === emailLower);
  if (!user || !user.active || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const token = signAuthToken({ id: user.id, email: user.email, role: user.role, adminRole: user.adminRole });
  res.json({ token, user: toPublicUser(user) });
});
app.get("/api/auth/me", requireAuth, (req, res) => {
  if (req.authUser?.sub === "env-admin") {
    res.json({
      user: {
        id: "env-admin",
        email: req.authUser.email,
        name: "Qinglan Director",
        phone: "",
        role: "admin",
        adminRole: "super_admin",
        permissions: ROLE_PERMISSIONS.super_admin,
        addresses: [],
        favoriteDishIds: [],
        active: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.authUser?.sub);
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  res.json({ user: toPublicUser(user) });
});
app.patch("/api/account/profile", requireAuth, (req, res) => {
  if (req.authUser?.sub === "env-admin") {
    res.status(400).json({ error: "Environment admin profile cannot be modified here." });
    return;
  }
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(80).optional(),
    phone: z2.string().trim().max(24).optional(),
    favoriteDishIds: z2.array(z2.string()).max(100).optional(),
    addresses: z2.array(
      z2.object({
        id: z2.string().min(1),
        label: z2.string().trim().min(1).max(40),
        street: z2.string().trim().min(3).max(140),
        unit: z2.string().trim().max(32).optional(),
        city: z2.string().trim().min(2).max(60),
        postalCode: z2.string().trim().min(3).max(20),
        isDefault: z2.boolean().optional()
      })
    ).max(10).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid profile update." });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.authUser?.sub);
    if (!user) return null;
    if (parsed.data.name !== void 0) user.name = parsed.data.name;
    if (parsed.data.phone !== void 0) user.phone = parsed.data.phone;
    if (parsed.data.favoriteDishIds !== void 0) user.favoriteDishIds = parsed.data.favoriteDishIds;
    if (parsed.data.addresses !== void 0) user.addresses = parsed.data.addresses;
    return user;
  });
  if (!updated) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.json({ user: toPublicUser(updated) });
});
app.get("/api/account/orders", requireAuth, (req, res) => {
  const db = loadDb();
  const orders = db.orders.filter(
    (o) => o.userId === req.authUser?.sub || o.customerEmail.toLowerCase() === req.authUser?.email.toLowerCase()
  );
  res.json({ orders });
});
app.get("/api/account/reservations", requireAuth, (req, res) => {
  const db = loadDb();
  const reservations = db.reservations.filter(
    (r) => r.userId === req.authUser?.sub || r.guestEmail.toLowerCase() === req.authUser?.email.toLowerCase()
  );
  res.json({ reservations });
});
app.get("/api/admin/analytics", requireAdmin, (req, res) => {
  const db = loadDb();
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 7));
  const cutoff = Date.now() - days * 864e5;
  const validOrders = db.orders.filter((o) => o.status !== "cancelled");
  const rangeOrders = validOrders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  const revenue = roundMoney2(validOrders.reduce((s, o) => s + o.total, 0));
  const rangeRevenue = roundMoney2(rangeOrders.reduce((s, o) => s + o.total, 0));
  const totalOrders = db.orders.length;
  const pendingOrders = db.orders.filter((o) => ["pending", "confirmed", "preparing"].includes(o.status)).length;
  const completedOrders = db.orders.filter((o) => o.status === "completed").length;
  const avgOrderValue = validOrders.length > 0 ? roundMoney2(revenue / validOrders.length) : 0;
  const activeReservations = db.reservations.filter((r) => r.status === "confirmed" || r.status === "seated").length;
  const uniqueCustomers = /* @__PURE__ */ new Set([
    ...db.users.filter((u) => u.role === "customer").map((u) => u.email.toLowerCase()),
    ...db.orders.map((o) => o.customerEmail.toLowerCase())
  ]);
  const dailyMap = /* @__PURE__ */ new Map();
  for (let i = days - 1; i >= 0; i--) {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: 0,
      orders: 0
    });
  }
  for (const order of validOrders) {
    const key = order.createdAt.slice(0, 10);
    const bucket = dailyMap.get(key);
    if (bucket) {
      bucket.revenue = roundMoney2(bucket.revenue + order.total);
      bucket.orders += 1;
    }
  }
  const dishSales = /* @__PURE__ */ new Map();
  const categorySales = /* @__PURE__ */ new Map();
  for (const order of validOrders) {
    for (const item of order.items) {
      const existingDish = dishSales.get(item.dishId) || {
        dishId: item.dishId,
        name: item.name,
        quantity: 0,
        revenue: 0
      };
      existingDish.quantity += item.quantity;
      existingDish.revenue = roundMoney2(existingDish.revenue + item.lineTotal);
      dishSales.set(item.dishId, existingDish);
      const dishRec = db.dishes.find((d) => d.id === item.dishId);
      const catRec = db.categories.find((c) => c.id === dishRec?.categoryId);
      const catName = catRec?.name || "Other";
      const existingCat = categorySales.get(catName) || { name: catName, revenue: 0, orders: 0 };
      existingCat.revenue = roundMoney2(existingCat.revenue + item.lineTotal);
      existingCat.orders += item.quantity;
      categorySales.set(catName, existingCat);
    }
  }
  res.json({
    kpis: {
      revenue,
      rangeRevenue,
      totalOrders,
      pendingOrders,
      completedOrders,
      activeCustomers: uniqueCustomers.size,
      reservations: activeReservations,
      totalReservations: db.reservations.length,
      avgOrderValue,
      newInquiries: db.inquiries.filter((i) => i.status === "new").length
    },
    revenueSeries: Array.from(dailyMap.values()),
    topDishes: Array.from(dishSales.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    categoryPerformance: Array.from(categorySales.values()).sort((a, b) => b.revenue - a.revenue),
    recentOrders: db.orders.slice(0, 8),
    upcomingReservations: db.reservations.slice(0, 6)
  });
});
app.get("/api/admin/orders", requireAdmin, (_req, res) => {
  res.json({ orders: loadDb().orders });
});
app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
  const parsed = z2.object({
    status: z2.enum(["pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"]).optional(),
    paymentStatus: z2.enum(["paid", "pending_cod", "refunded"]).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid status update." });
    return;
  }
  const updated = mutateDb((db) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) return null;
    if (parsed.data.status) order.status = parsed.data.status;
    if (parsed.data.paymentStatus) order.paymentStatus = parsed.data.paymentStatus;
    order.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    return order;
  });
  if (!updated) {
    res.status(404).json({ error: "Order not found." });
    return;
  }
  res.json({ order: updated });
});
var dishInputSchema = z2.object({
  categoryId: z2.string().min(1),
  name: z2.string().trim().min(2).max(100),
  chineseName: z2.string().trim().max(30).default(""),
  description: z2.string().trim().min(5).max(800),
  price: z2.number().finite().positive().max(2e3),
  compareAtPrice: z2.number().finite().positive().max(2500).optional(),
  costPrice: z2.number().finite().min(0).max(2e3).optional(),
  image: z2.string().trim().max(400).optional(),
  ingredients: z2.array(z2.string().trim().min(1)).default([]),
  dietary: z2.array(z2.string().trim().min(1)).default([]),
  spiceLevel: z2.union([z2.literal(0), z2.literal(1), z2.literal(2), z2.literal(3)]).default(0),
  available: z2.boolean().default(true),
  popular: z2.boolean().default(false),
  chefSpecial: z2.boolean().default(false),
  seasonal: z2.boolean().default(false),
  featured: z2.boolean().default(false),
  prepMinutes: z2.number().int().min(1).max(180).default(15),
  visualTone: z2.enum(["jade", "copper", "obsidian", "sandstone", "plum"]).default("jade")
});
function isSafeImagePath(url) {
  if (!url) return true;
  if (url.startsWith("/uploads/") || url.startsWith("/src/assets/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
app.post("/api/admin/dishes", requireAdmin, (req, res) => {
  const parsed = dishInputSchema.safeParse(req.body);
  if (!parsed.success || !isSafeImagePath(parsed.data.image)) {
    res.status(400).json({ error: "Invalid dish payload or image URL." });
    return;
  }
  const dish = mutateDb((db) => {
    const created = {
      id: `dish-${crypto3.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      customizations: [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.dishes.unshift(created);
    return created;
  });
  res.status(201).json({ dish });
});
app.patch("/api/admin/dishes/:id", requireAdmin, (req, res) => {
  const parsed = dishInputSchema.partial().safeParse(req.body);
  if (!parsed.success || !isSafeImagePath(parsed.data.image)) {
    res.status(400).json({ error: "Invalid dish update payload." });
    return;
  }
  const updated = mutateDb((db) => {
    const dish = db.dishes.find((d) => d.id === req.params.id);
    if (!dish) return null;
    Object.assign(dish, parsed.data);
    return dish;
  });
  if (!updated) {
    res.status(404).json({ error: "Dish not found." });
    return;
  }
  res.json({ dish: updated });
});
app.delete("/api/admin/dishes/:id", requireAdmin, (req, res) => {
  const removed = mutateDb((db) => {
    const idx = db.dishes.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return false;
    db.dishes.splice(idx, 1);
    return true;
  });
  if (!removed) {
    res.status(404).json({ error: "Dish not found." });
    return;
  }
  res.json({ ok: true });
});
app.post("/api/admin/categories", requireAdmin, (req, res) => {
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(60),
    chineseName: z2.string().trim().max(20).default(""),
    description: z2.string().trim().max(240).default("")
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid category data." });
    return;
  }
  const category = mutateDb((db) => {
    const created = {
      id: `cat-${crypto3.randomUUID().slice(0, 6)}`,
      slug: parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: parsed.data.name,
      chineseName: parsed.data.chineseName,
      description: parsed.data.description,
      sortOrder: db.categories.length + 1
    };
    db.categories.push(created);
    return created;
  });
  res.status(201).json({ category });
});
app.delete("/api/admin/categories/:id", requireAdmin, (req, res) => {
  const result = mutateDb((db) => {
    if (db.dishes.some((d) => d.categoryId === req.params.id)) {
      return { error: "Reassign or delete dishes in this category first." };
    }
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return { notFound: true };
    db.categories.splice(idx, 1);
    return { ok: true };
  });
  if (result.error) {
    res.status(409).json({ error: result.error });
    return;
  }
  if (result.notFound) {
    res.status(404).json({ error: "Category not found." });
    return;
  }
  res.json({ ok: true });
});
app.get("/api/admin/customers", requireAdmin, (_req, res) => {
  const db = loadDb();
  const byEmail = /* @__PURE__ */ new Map();
  for (const user of db.users.filter((u) => u.role === "customer")) {
    byEmail.set(user.email.toLowerCase(), {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      registered: true,
      active: user.active,
      ordersCount: 0,
      totalSpent: 0,
      reservationsCount: 0,
      lastActivity: user.createdAt
    });
  }
  for (const order of db.orders) {
    const key = order.customerEmail.toLowerCase();
    const rec = byEmail.get(key) || {
      id: `guest-${key}`,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      registered: false,
      active: true,
      ordersCount: 0,
      totalSpent: 0,
      reservationsCount: 0,
      lastActivity: order.createdAt
    };
    rec.ordersCount += 1;
    if (order.status !== "cancelled") rec.totalSpent = roundMoney2(rec.totalSpent + order.total);
    if (order.createdAt > rec.lastActivity) rec.lastActivity = order.createdAt;
    byEmail.set(key, rec);
  }
  for (const resv of db.reservations) {
    const key = resv.guestEmail.toLowerCase();
    const rec = byEmail.get(key);
    if (rec) {
      rec.reservationsCount += 1;
      if (resv.createdAt > rec.lastActivity) rec.lastActivity = resv.createdAt;
    }
  }
  res.json({
    customers: Array.from(byEmail.values()).sort((a, b) => b.totalSpent - a.totalSpent)
  });
});
app.patch("/api/admin/customers/:id", requireAdmin, (req, res) => {
  const parsed = z2.object({ active: z2.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid update." });
    return;
  }
  const updated = mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.params.id && u.role === "customer");
    if (!user) return null;
    user.active = parsed.data.active;
    return toPublicUser(user);
  });
  if (!updated) {
    res.status(404).json({ error: "Registered customer not found." });
    return;
  }
  res.json({ customer: updated });
});
app.get("/api/admin/reservations", requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ reservations: db.reservations, tables: db.tables });
});
app.patch("/api/admin/reservations/:id", requireAdmin, (req, res) => {
  const parsed = z2.object({
    status: z2.enum(["confirmed", "seated", "completed", "cancelled", "no_show"]).optional(),
    tableId: z2.string().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid reservation update." });
    return;
  }
  const updated = mutateDb((db) => {
    const resv = db.reservations.find((r) => r.id === req.params.id);
    if (!resv) return null;
    if (parsed.data.status) resv.status = parsed.data.status;
    if (parsed.data.tableId) {
      const tbl = db.tables.find((t) => t.id === parsed.data.tableId);
      if (tbl) {
        resv.tableId = tbl.id;
        resv.tableLabel = tbl.label;
        resv.zone = tbl.zone;
      }
    }
    return resv;
  });
  if (!updated) {
    res.status(404).json({ error: "Reservation not found." });
    return;
  }
  res.json({ reservation: updated });
});
app.get("/api/admin/coupons", requireAdmin, (_req, res) => {
  res.json({ coupons: loadDb().coupons });
});
var couponSchema = z2.object({
  code: z2.string().trim().min(3).max(24).transform((s) => s.toUpperCase()),
  description: z2.string().trim().min(3).max(160),
  discountType: z2.enum(["percent", "fixed"]),
  value: z2.number().finite().positive().max(500),
  minOrder: z2.number().finite().min(0).max(2e3),
  maxUses: z2.number().int().min(1).max(1e5),
  active: z2.boolean().default(true),
  expiresAt: z2.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});
app.post("/api/admin/coupons", requireAdmin, (req, res) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid coupon details." });
    return;
  }
  try {
    const coupon = mutateDb((db) => {
      if (db.coupons.some((c) => c.code === parsed.data.code)) {
        throw Object.assign(new Error("Coupon code already exists."), { status: 409 });
      }
      const created = {
        id: `cpn-${crypto3.randomUUID().slice(0, 6)}`,
        ...parsed.data,
        usedCount: 0
      };
      db.coupons.unshift(created);
      return created;
    });
    res.status(201).json({ coupon });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err instanceof Error ? err.message : "Unable to create coupon." });
  }
});
app.patch("/api/admin/coupons/:id", requireAdmin, (req, res) => {
  const parsed = couponSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid coupon update." });
    return;
  }
  const updated = mutateDb((db) => {
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) return null;
    Object.assign(coupon, parsed.data);
    return coupon;
  });
  if (!updated) {
    res.status(404).json({ error: "Coupon not found." });
    return;
  }
  res.json({ coupon: updated });
});
app.delete("/api/admin/coupons/:id", requireAdmin, (req, res) => {
  const ok = mutateDb((db) => {
    const idx = db.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) return false;
    db.coupons.splice(idx, 1);
    return true;
  });
  if (!ok) {
    res.status(404).json({ error: "Coupon not found." });
    return;
  }
  res.json({ ok: true });
});
app.get("/api/admin/inquiries", requireAdmin, (_req, res) => {
  res.json({ inquiries: loadDb().inquiries });
});
app.patch("/api/admin/inquiries/:id", requireAdmin, (req, res) => {
  const parsed = z2.object({ status: z2.enum(["new", "replied", "archived"]) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid inquiry status." });
    return;
  }
  const updated = mutateDb((db) => {
    const inq = db.inquiries.find((i) => i.id === req.params.id);
    if (!inq) return null;
    inq.status = parsed.data.status;
    return inq;
  });
  if (!updated) {
    res.status(404).json({ error: "Inquiry not found." });
    return;
  }
  res.json({ inquiry: updated });
});
app.patch("/api/admin/settings", requireAdmin, (req, res) => {
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(60).optional(),
    chineseMark: z2.string().trim().max(12).optional(),
    tagline: z2.string().trim().max(120).optional(),
    address: z2.string().trim().max(160).optional(),
    city: z2.string().trim().max(80).optional(),
    phone: z2.string().trim().max(32).optional(),
    email: z2.string().trim().email().optional(),
    currency: z2.string().trim().max(8).optional(),
    currencySymbol: z2.string().trim().max(4).optional(),
    taxRate: z2.number().finite().min(0).max(0.3).optional(),
    deliveryFee: z2.number().finite().min(0).max(100).optional(),
    freeDeliveryThreshold: z2.number().finite().min(0).max(1e3).optional(),
    acceptingOrders: z2.boolean().optional(),
    acceptingReservations: z2.boolean().optional(),
    heroHeadline: z2.string().trim().max(100).optional(),
    heroSubheadline: z2.string().trim().max(260).optional(),
    promoBanner: z2.object({
      enabled: z2.boolean(),
      text: z2.string().trim().max(180),
      couponCode: z2.string().trim().max(24)
    }).optional(),
    hours: z2.array(
      z2.object({
        dayLabel: z2.string().trim().max(40),
        lunch: z2.string().trim().max(60),
        dinner: z2.string().trim().max(60)
      })
    ).optional(),
    notifications: z2.object({
      newOrders: z2.boolean(),
      lowStock: z2.boolean(),
      reservations: z2.boolean(),
      reviews: z2.boolean(),
      refunds: z2.boolean()
    }).optional(),
    paymentMethods: z2.object({
      card: z2.boolean(),
      applePay: z2.boolean(),
      cod: z2.boolean()
    }).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid settings update." });
    return;
  }
  const settings = mutateDb((db) => {
    db.settings = { ...db.settings, ...parsed.data };
    return db.settings;
  });
  res.json({ settings });
});
app.post("/api/admin/upload-image", requireAdmin, (req, res) => {
  const parsed = z2.object({ dataUrl: z2.string().min(32).max(45e5) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Provide a valid base64 image (max ~3MB)." });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: "Only PNG, JPEG, and WebP images are supported." });
    return;
  }
  const ext = match[1] === "jpg" ? "jpeg" : match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: "Image must be 3MB or smaller." });
    return;
  }
  const filename = `dish-${crypto3.randomUUID()}.${ext}`;
  const target = path3.resolve(UPLOADS_DIR, filename);
  if (!target.startsWith(UPLOADS_DIR + path3.sep)) {
    res.status(400).json({ error: "Invalid upload path." });
    return;
  }
  if (!fs3.existsSync(UPLOADS_DIR)) {
    fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  fs3.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});
app.get("/api/admin/export/:type", requireAdmin, (req, res) => {
  const db = loadDb();
  const type = req.params.type;
  let rows = [];
  if (type === "orders") {
    rows = [
      ["Order Number", "Date", "Customer", "Email", "Fulfillment", "Status", "Payment", "Subtotal", "Discount", "Tax", "Total"].map(csvCell).join(","),
      ...db.orders.map(
        (o) => [o.orderNumber, o.createdAt, o.customerName, o.customerEmail, o.fulfillment, o.status, o.paymentStatus, o.subtotal, o.discount, o.tax, o.total].map(csvCell).join(",")
      )
    ];
  } else if (type === "reservations") {
    rows = [
      ["Code", "Date", "Time", "Guests", "Table", "Zone", "Guest", "Email", "Status", "Occasion"].map(csvCell).join(","),
      ...db.reservations.map(
        (r) => [r.confirmationCode, r.date, r.time, r.guests, r.tableLabel, r.zone, r.guestName, r.guestEmail, r.status, r.occasion || ""].map(csvCell).join(",")
      )
    ];
  } else if (type === "menu") {
    rows = [
      ["ID", "Name", "Chinese Name", "Category", "Price", "Available", "Chef Special", "Popular", "Seasonal"].map(csvCell).join(","),
      ...db.dishes.map(
        (d) => [d.id, d.name, d.chineseName, d.categoryId, d.price, d.available, d.chefSpecial, d.popular, d.seasonal].map(csvCell).join(",")
      )
    ];
  } else if (type === "customers") {
    const emails = Array.from(/* @__PURE__ */ new Set([...db.users.filter((u) => u.role === "customer").map((u) => u.email), ...db.orders.map((o) => o.customerEmail)]));
    rows = [
      ["Email", "Orders", "Total Spent"].map(csvCell).join(","),
      ...emails.map((email) => {
        const custOrders = db.orders.filter((o) => o.customerEmail.toLowerCase() === email.toLowerCase() && o.status !== "cancelled");
        const total = roundMoney2(custOrders.reduce((s, o) => s + o.total, 0));
        return [email, custOrders.length, total].map(csvCell).join(",");
      })
    ];
  } else {
    res.status(400).json({ error: "Unknown export type." });
    return;
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="qinglan-${type}.csv"`);
  res.send(rows.join("\n"));
});
registerEnterpriseAdminRoutes(app, requireAuth, UPLOADS_DIR);
async function start() {
  loadDb();
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path3.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API route not found." });
        return;
      }
      res.sendFile(path3.join(distDir, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QINGLAN server listening on http://localhost:${PORT}`);
  });
}
var isMainModule = typeof process !== "undefined" && Array.isArray(process.argv) && Boolean(process.argv[1]) && (process.argv[1].endsWith("server.ts") || process.argv[1].endsWith("server.js"));
if (!IS_VERCEL2 && isMainModule) {
  start().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
var server_default = app;
export {
  app,
  server_default as default,
  start
};
