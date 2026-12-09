import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding FARMORA development database...");

  // Clear existing data in dependency order
  await prisma.logisticsBooking.deleteMany();
  await prisma.farmerExpense.deleteMany();
  await prisma.offerMessage.deleteMany();
  await prisma.buyerOffer.deleteMany();
  await prisma.buyerInterest.deleteMany();
  await prisma.harvestPlan.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.review.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.marketPrice.deleteMany();
  await prisma.market.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.businessBuyerProfile.deleteMany();
  await prisma.farmerProfile.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.platformSetting.deleteMany();

  const adminPass = await bcrypt.hash("Admin@123", 10);
  const farmerPass = await bcrypt.hash("Farmer@123", 10);
  const customerPass = await bcrypt.hash("Customer@123", 10);
  const businessPass = await bcrypt.hash("Business@123", 10);

  // 1. Users
  const admin = await prisma.user.create({
    data: {
      name: "Arjun Krishnan",
      email: "admin@farmora.in",
      phone: "+91 98400 10001",
      passwordHash: adminPass,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Priya Sundaram",
      email: "priya@farmora.in",
      phone: "+91 98422 20002",
      passwordHash: customerPass,
      role: "CUSTOMER",
      status: "ACTIVE",
      customerProfile: {
        create: { preferredDistrict: "Coimbatore" },
      },
      addresses: {
        create: [
          {
            label: "Home",
            fullName: "Priya Sundaram",
            phone: "+91 98422 20002",
            line1: "42, DB Road, RS Puram",
            city: "Coimbatore",
            district: "Coimbatore",
            state: "Tamil Nadu",
            pincode: "641002",
            isDefault: true,
          },
          {
            label: "Parents Home",
            fullName: "Sundaram R",
            phone: "+91 98422 20099",
            line1: "18, Race Course Road",
            city: "Coimbatore",
            district: "Coimbatore",
            state: "Tamil Nadu",
            pincode: "641018",
            isDefault: false,
          },
        ],
      },
    },
    include: { addresses: true },
  });

  const businessBuyer = await prisma.user.create({
    data: {
      name: "Karthik Raja",
      email: "pazhamudhir@farmora.in",
      phone: "+91 98940 30003",
      passwordHash: businessPass,
      role: "BUSINESS_BUYER",
      status: "ACTIVE",
      businessBuyerProfile: {
        create: {
          businessName: "Kovai Pazhamudhir Nilayam",
          businessType: "Pazhamudhir Retail Chain",
          gstNumber: "33AABCK1234F1Z5",
          city: "Coimbatore",
        },
      },
      addresses: {
        create: [
          {
            label: "Store Hub",
            fullName: "Kovai Pazhamudhir Nilayam",
            phone: "+91 98940 30003",
            line1: "115, Avinashi Road, Peelamedu",
            city: "Coimbatore",
            district: "Coimbatore",
            state: "Tamil Nadu",
            pincode: "641004",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  });

  // Farmers
  const sivaUser = await prisma.user.create({
    data: {
      name: "Siva Kumar",
      email: "siva@farmora.in",
      phone: "+91 97890 40001",
      passwordHash: farmerPass,
      role: "FARMER",
      status: "ACTIVE",
      farmerProfile: {
        create: {
          farmName: "Siva Farms",
          description:
            "Third-generation family farm in Pollachi growing vine-ripened tomatoes, red onions, and tender coconuts using drip irrigation.",
          location: "Pollachi Main Road, Kinathukadavu",
          district: "Coimbatore",
          state: "Tamil Nadu",
          latitude: 10.6609,
          longitude: 77.0048,
          farmingMethod: "Natural & Drip Irrigated",
          verificationStatus: "APPROVED",
          verifiedAt: new Date(),
          rating: 4.9,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const kavithaUser = await prisma.user.create({
    data: {
      name: "Kavitha Devi",
      email: "kavitha@farmora.in",
      phone: "+91 97890 40002",
      passwordHash: farmerPass,
      role: "FARMER",
      status: "ACTIVE",
      farmerProfile: {
        create: {
          farmName: "Green Valley Organics",
          description:
            "Certified chemical-free farm at the foothills of Mettupalayam specializing in leafy greens, hill carrots, and seasonal fruits.",
          location: "Sirumugai Road, Mettupalayam",
          district: "Coimbatore",
          state: "Tamil Nadu",
          latitude: 11.2997,
          longitude: 76.9355,
          farmingMethod: "Certified Organic",
          verificationStatus: "APPROVED",
          verifiedAt: new Date(),
          rating: 4.8,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const muruganUser = await prisma.user.create({
    data: {
      name: "Muruganandam S",
      email: "murugan@farmora.in",
      phone: "+91 97890 40003",
      passwordHash: farmerPass,
      role: "FARMER",
      status: "ACTIVE",
      farmerProfile: {
        create: {
          farmName: "Cauvery Delta Farms",
          description:
            "Traditional heirloom rice, poovan bananas, and cold-pressed turmeric directly from fertile Cauvery delta soil.",
          location: "Thiruvaiyaru Bypass",
          district: "Thanjavur",
          state: "Tamil Nadu",
          latitude: 10.8819,
          longitude: 79.1045,
          farmingMethod: "Traditional Regenerative",
          verificationStatus: "APPROVED",
          verifiedAt: new Date(),
          rating: 4.7,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const anithaUser = await prisma.user.create({
    data: {
      name: "Anitha Rajendran",
      email: "anitha@farmora.in",
      phone: "+91 97890 40004",
      passwordHash: farmerPass,
      role: "FARMER",
      status: "PENDING",
      farmerProfile: {
        create: {
          farmName: "Nilgiri Mist Gardens",
          description:
            "High-altitude hillside farm growing English carrots, broccoli, and wildflower honey.",
          location: "Kotagiri Road, Coonoor",
          district: "Nilgiris",
          state: "Tamil Nadu",
          latitude: 11.353,
          longitude: 76.7959,
          farmingMethod: "Hillside Eco-Farm",
          verificationStatus: "PENDING",
          verificationDocUrl: "/docs/nilgiri-kyc-sample.pdf",
          rating: 4.6,
        },
      },
    },
    include: { farmerProfile: true },
  });

  // 2. Categories
  const catVeg = await prisma.category.create({
    data: {
      name: "Fresh Vegetables",
      slug: "vegetables",
      description: "Daily harvested farm vegetables",
      iconName: "Carrot",
      sortOrder: 1,
    },
  });
  const catFruits = await prisma.category.create({
    data: {
      name: "Seasonal Fruits",
      slug: "fruits",
      description: "Tree-ripened orchard fruits",
      iconName: "Apple",
      sortOrder: 2,
    },
  });
  const catGreens = await prisma.category.create({
    data: {
      name: "Fresh Greens",
      slug: "greens",
      description: "Morning-cut keerai and leafy herbs",
      iconName: "Leaf",
      sortOrder: 3,
    },
  });
  const catGrains = await prisma.category.create({
    data: {
      name: "Grains & Pulses",
      slug: "grains",
      description: "Heirloom rice, millets & pulses",
      iconName: "Wheat",
      sortOrder: 4,
    },
  });
  const catDairy = await prisma.category.create({
    data: {
      name: "Farm Dairy & Honey",
      slug: "dairy-honey",
      description: "Raw forest honey & A2 farm ghee",
      iconName: "Droplets",
      sortOrder: 5,
    },
  });
  const catSpices = await prisma.category.create({
    data: {
      name: "Spices & Herbs",
      slug: "spices",
      description: "Sun-dried farm spices",
      iconName: "Sparkles",
      sortOrder: 6,
    },
  });

  const sivaId = sivaUser.farmerProfile!.id;
  const kavithaId = kavithaUser.farmerProfile!.id;
  const muruganId = muruganUser.farmerProfile!.id;

  // 3. Products
  const products = await Promise.all([
    prisma.product.create({
      data: {
        farmerId: sivaId,
        categoryId: catVeg.id,
        name: "Farm Fresh Tomato",
        slug: "farm-fresh-tomato",
        description:
          "Juicy, vine-ripened country tomatoes harvested at dawn in Pollachi. Ideal for rasam, curries, and fresh salads.",
        unit: "1 kg",
        price: 42,
        compareAtPrice: 50,
        bulkPrice: 34,
        bulkMinQty: 20,
        stockQty: 140,
        lowStockThreshold: 20,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: true,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Pollachi, Coimbatore",
        harvestDate: "Harvested Today 5:30 AM",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: sivaId,
        categoryId: catVeg.id,
        name: "Small Red Shallots (Sambar Onion)",
        slug: "small-red-shallots",
        description:
          "Aromatic, crisp Pollachi sambar onions cured naturally without chemical sprays.",
        unit: "1 kg",
        price: 68,
        compareAtPrice: 80,
        bulkPrice: 56,
        bulkMinQty: 25,
        stockQty: 85,
        lowStockThreshold: 15,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: false,
        isFeatured: true,
        isTrending: true,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Kinathukadavu, Coimbatore",
        harvestDate: "Harvested Yesterday",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: kavithaId,
        categoryId: catVeg.id,
        name: "Ooty Hill Carrots",
        slug: "ooty-hill-carrots",
        description:
          "Sweet, crunchy orange hill carrots washed in spring water and packed fresh.",
        unit: "1 kg",
        price: 58,
        compareAtPrice: 70,
        bulkPrice: 46,
        bulkMinQty: 15,
        stockQty: 60,
        lowStockThreshold: 15,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: false,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Mettupalayam Foothills",
        harvestDate: "Harvested Today 6:00 AM",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: kavithaId,
        categoryId: catGreens.id,
        name: "Organic Baby Spinach (Palak)",
        slug: "organic-baby-spinach",
        description:
          "Tender, pesticide-free spinach bunches cut early morning for maximum nutrition.",
        unit: "250 g bunch",
        price: 28,
        compareAtPrice: 35,
        bulkPrice: 20,
        bulkMinQty: 30,
        stockQty: 8, // Low stock alert trigger!
        lowStockThreshold: 12,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: true,
        isBestSeller: false,
        status: "ACTIVE",
        originLocation: "Mettupalayam, Coimbatore",
        harvestDate: "Harvested Today 5:00 AM",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: kavithaId,
        categoryId: catGreens.id,
        name: "Fresh Coriander & Curry Leaf Combo",
        slug: "fresh-coriander-curry-leaf",
        description:
          "Fragrant native coriander paired with aromatic garden curry leaves.",
        unit: "200 g",
        price: 24,
        compareAtPrice: 30,
        bulkPrice: 18,
        bulkMinQty: 25,
        stockQty: 72,
        lowStockThreshold: 10,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1600626333392-59a20e646d97?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: false,
        isTrending: true,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Mettupalayam, Coimbatore",
        harvestDate: "Harvested Today 5:15 AM",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: muruganId,
        categoryId: catFruits.id,
        name: "Poovan Banana Bunch",
        slug: "poovan-banana-bunch",
        description:
          "Naturally ripened sweet Poovan bananas from the fertile banks of the Cauvery.",
        unit: "1 dozen",
        price: 65,
        compareAtPrice: 78,
        bulkPrice: 52,
        bulkMinQty: 20,
        stockQty: 95,
        lowStockThreshold: 15,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: false,
        isFeatured: true,
        isTrending: true,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Thiruvaiyaru, Thanjavur",
        harvestDate: "Harvested Yesterday",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: sivaId,
        categoryId: catFruits.id,
        name: "Pollachi Tender Coconut",
        slug: "pollachi-tender-coconut",
        description:
          "Sweet, mineral-rich green tender coconuts plucked fresh from Pollachi groves.",
        unit: "4 pcs",
        price: 160,
        compareAtPrice: 190,
        bulkPrice: 135,
        bulkMinQty: 15,
        stockQty: 110,
        lowStockThreshold: 20,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: false,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Pollachi, Coimbatore",
        harvestDate: "Harvested Today",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: kavithaId,
        categoryId: catFruits.id,
        name: "Alphonso Orchard Mangoes",
        slug: "alphonso-orchard-mangoes",
        description:
          "Carbide-free, hay-ripened sweet mangoes with rich golden pulp and aroma.",
        unit: "1 kg",
        price: 185,
        compareAtPrice: 220,
        bulkPrice: 155,
        bulkMinQty: 15,
        stockQty: 45,
        lowStockThreshold: 10,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: true,
        isBestSeller: false,
        status: "ACTIVE",
        originLocation: "Mettupalayam Orchard",
        harvestDate: "Harvested 2 Days Ago",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: muruganId,
        categoryId: catGrains.id,
        name: "Mapillai Samba Heirloom Rice",
        slug: "mapillai-samba-rice",
        description:
          "Nutrient-dense traditional Tamil red rice unpolished and stone-milled in small batches.",
        unit: "5 kg",
        price: 490,
        compareAtPrice: 560,
        bulkPrice: 430,
        bulkMinQty: 10,
        stockQty: 38,
        lowStockThreshold: 10,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: false,
        isBestSeller: true,
        status: "ACTIVE",
        originLocation: "Thanjavur Delta",
        harvestDate: "Current Season Mill",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: muruganId,
        categoryId: catSpices.id,
        name: "Erode Salem Turmeric Powder",
        slug: "erode-turmeric-powder",
        description:
          "High-curcumin single-origin sun-dried turmeric fingers ground fresh on the farm.",
        unit: "500 g",
        price: 145,
        compareAtPrice: 175,
        bulkPrice: 120,
        bulkMinQty: 15,
        stockQty: 6, // Low stock trigger!
        lowStockThreshold: 10,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: false,
        isTrending: true,
        isBestSeller: false,
        status: "ACTIVE",
        originLocation: "Erode / Thanjavur",
        harvestDate: "Fresh Batch",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: kavithaId,
        categoryId: catDairy.id,
        name: "Western Ghats Wildflower Honey",
        slug: "western-ghats-wildflower-honey",
        description:
          "Raw, unfiltered forest honey ethically harvested from Western Ghats apiaries.",
        unit: "500 g",
        price: 340,
        compareAtPrice: 390,
        bulkPrice: 295,
        bulkMinQty: 10,
        stockQty: 28,
        lowStockThreshold: 8,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: true,
        isFeatured: true,
        isTrending: false,
        isBestSeller: false,
        status: "ACTIVE",
        originLocation: "Sirumugai Forest Edge",
        harvestDate: "Seasonal Harvest",
      },
    }),
    prisma.product.create({
      data: {
        farmerId: sivaId,
        categoryId: catVeg.id,
        name: "Country Green Okra (Lady's Finger)",
        slug: "country-green-okra",
        description:
          "Tender, snap-fresh green bhindi picked before sunrise for crisp cooking.",
        unit: "500 g",
        price: 32,
        compareAtPrice: 40,
        bulkPrice: 25,
        bulkMinQty: 20,
        stockQty: 55,
        lowStockThreshold: 10,
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=800&q=80",
        ]),
        isOrganic: false,
        isFeatured: false,
        isTrending: false,
        isBestSeller: false,
        status: "PENDING_APPROVAL", // For Admin moderation queue!
        originLocation: "Pollachi, Coimbatore",
        harvestDate: "Harvested Today",
      },
    }),
  ]);

  // 4. Markets & 7-Day Reference Market Prices (clearly labeled as Dev Seed Reference)
  const m1 = await prisma.market.create({
    data: {
      name: "Coimbatore Uzhavar Sandhai",
      district: "Coimbatore",
      state: "Tamil Nadu",
      latitude: 11.0168,
      longitude: 76.9558,
      dataSource: "AGMARKNET Reference (Dev Seed)",
    },
  });
  const m2 = await prisma.market.create({
    data: {
      name: "Pollachi Gandhi Market",
      district: "Coimbatore",
      state: "Tamil Nadu",
      latitude: 10.658,
      longitude: 77.008,
      dataSource: "State Mandi Reference (Dev Seed)",
    },
  });
  const m3 = await prisma.market.create({
    data: {
      name: "Mettupalayam Vegetable Mandi",
      district: "Coimbatore",
      state: "Tamil Nadu",
      latitude: 11.299,
      longitude: 76.936,
      dataSource: "State Mandi Reference (Dev Seed)",
    },
  });
  const m4 = await prisma.market.create({
    data: {
      name: "Oddanchatram Wholesale Market",
      district: "Dindigul",
      state: "Tamil Nadu",
      latitude: 10.483,
      longitude: 77.75,
      dataSource: "AGMARKNET Reference (Dev Seed)",
    },
  });

  const marketList = [m1, m2, m3, m4];
  const priceSeries: Array<{
    productName: string;
    categoryId: string;
    unit: string;
    base: number;
  }> = [
    { productName: "Farm Fresh Tomato", categoryId: catVeg.id, unit: "1 kg", base: 40 },
    { productName: "Small Red Shallots (Sambar Onion)", categoryId: catVeg.id, unit: "1 kg", base: 65 },
    { productName: "Ooty Hill Carrots", categoryId: catVeg.id, unit: "1 kg", base: 55 },
    { productName: "Poovan Banana Bunch", categoryId: catFruits.id, unit: "1 dozen", base: 62 },
    { productName: "Organic Baby Spinach (Palak)", categoryId: catGreens.id, unit: "250 g bunch", base: 26 },
  ];

  const now = new Date();
  const marketPriceRows = [];
  for (const item of priceSeries) {
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const date = new Date(now);
      date.setDate(now.getDate() - dayOffset);
      for (let mIdx = 0; mIdx < marketList.length; mIdx++) {
        const wave = Math.sin(dayOffset + mIdx) * 4;
        const avg = Math.round(item.base + wave + (6 - dayOffset) * 0.6);
        marketPriceRows.push({
          marketId: marketList[mIdx].id,
          categoryId: item.categoryId,
          productName: item.productName,
          unit: item.unit,
          minPrice: Math.max(5, avg - 6),
          avgPrice: avg,
          maxPrice: avg + 8,
          sourceLabel: "Dev Seed Reference (AGMARKNET Sample)",
          isVerifiedSource: false,
          recordedAt: date,
        });
      }
    }
  }
  await prisma.marketPrice.createMany({ data: marketPriceRows });

  // 5. Sample Orders
  const tomato = products[0];
  const shallots = products[1];
  const carrots = products[2];
  const banana = products[5];

  const order1 = await prisma.order.create({
    data: {
      orderNumber: "FRM-2026-1001",
      buyerId: customer.id,
      buyerType: "CUSTOMER",
      addressId: customer.addresses[0].id,
      deliverySlot: "Morning (6 AM - 9 AM)",
      subtotal: 194,
      deliveryFee: 25,
      discount: 0,
      total: 219,
      paymentMethod: "UPI",
      paymentStatus: "PAID",
      fulfillmentStatus: "DELIVERED",
      items: {
        create: [
          {
            productId: tomato.id,
            farmerId: sivaId,
            productNameSnapshot: tomato.name,
            unitSnapshot: tomato.unit,
            unitPriceSnapshot: 42,
            quantity: 2,
            lineTotal: 84,
          },
          {
            productId: shallots.id,
            farmerId: sivaId,
            productNameSnapshot: shallots.name,
            unitSnapshot: shallots.unit,
            unitPriceSnapshot: 68,
            quantity: 1,
            lineTotal: 68,
          },
          {
            productId: tomato.id,
            farmerId: sivaId,
            productNameSnapshot: tomato.name,
            unitSnapshot: tomato.unit,
            unitPriceSnapshot: 42,
            quantity: 1,
            lineTotal: 42,
          },
        ],
      },
      payment: {
        create: {
          provider: "FARMORA_PAY_SANDBOX",
          transactionRef: "TXN-FRM-901234",
          amount: 219,
          status: "PAID",
          paidAt: new Date(Date.now() - 86400000 * 2),
        },
      },
      delivery: {
        create: {
          deliveryType: "FARMORA_EXPRESS",
          scheduledDate: "Yesterday, 7:30 AM",
          trackingNotes: "Delivered at doorstep",
          dispatchedAt: new Date(Date.now() - 86400000 * 2),
          deliveredAt: new Date(Date.now() - 86400000),
        },
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "FRM-2026-1002",
      buyerId: businessBuyer.id,
      buyerType: "BUSINESS_BUYER",
      addressId: businessBuyer.addresses[0].id,
      deliverySlot: "Early Wholesale (5 AM - 7 AM)",
      subtotal: 2120,
      deliveryFee: 0,
      discount: 0,
      total: 2120,
      paymentMethod: "UPI",
      paymentStatus: "PAID",
      fulfillmentStatus: "PROCESSING",
      notes: "Pack in ventilated crates for Pazhamudhir display.",
      items: {
        create: [
          {
            productId: tomato.id,
            farmerId: sivaId,
            productNameSnapshot: tomato.name,
            unitSnapshot: tomato.unit,
            unitPriceSnapshot: 34,
            quantity: 30,
            lineTotal: 1020,
          },
          {
            productId: carrots.id,
            farmerId: kavithaId,
            productNameSnapshot: carrots.name,
            unitSnapshot: carrots.unit,
            unitPriceSnapshot: 46,
            quantity: 15,
            lineTotal: 690,
          },
          {
            productId: banana.id,
            farmerId: muruganId,
            productNameSnapshot: banana.name,
            unitSnapshot: banana.unit,
            unitPriceSnapshot: 52,
            quantity: 8,
            lineTotal: 416,
          },
        ],
      },
      payment: {
        create: {
          provider: "FARMORA_PAY_SANDBOX",
          transactionRef: "TXN-FRM-901288",
          amount: 2120,
          status: "PAID",
          paidAt: new Date(),
        },
      },
      delivery: {
        create: {
          deliveryType: "BULK_COLD_CHAIN",
          scheduledDate: "Tomorrow, 5:30 AM",
          trackingNotes: "Farmer packing in progress",
        },
      },
    },
  });

  // 6. Reviews, Wishlists, Notifications, Settings, AuditLog
  await prisma.review.createMany({
    data: [
      {
        productId: tomato.id,
        userId: customer.id,
        rating: 5,
        comment: "Super fresh and firm tomatoes, arrived within 3 hours of harvest!",
      },
      {
        productId: carrots.id,
        userId: customer.id,
        rating: 5,
        comment: "Very sweet hill carrots, kids loved them.",
      },
    ],
  });

  await prisma.wishlist.create({
    data: {
      userId: customer.id,
      productId: products[7].id, // Alphonso Mangoes
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: customer.id,
        title: "Order Delivered",
        message: `Your order ${order1.orderNumber} from Siva Farms has been delivered.`,
        type: "ORDER",
        link: `/orders/${order1.id}`,
      },
      {
        userId: sivaUser.id,
        title: "New Bulk Order Received",
        message: "Kovai Pazhamudhir Nilayam ordered 30 kg of Farm Fresh Tomato.",
        type: "ORDER",
        link: "/farmer/orders",
      },
      {
        userId: kavithaUser.id,
        title: "Low Stock Alert",
        message: "Organic Baby Spinach (Palak) has only 8 bunches remaining.",
        type: "STOCK",
        link: "/farmer/products",
      },
      {
        userId: admin.id,
        title: "Farmer Verification Pending",
        message: "Nilgiri Mist Gardens submitted farm documents for approval.",
        type: "SYSTEM",
        link: "/admin/users",
      },
    ],
  });

  await prisma.platformSetting.createMany({
    data: [
      {
        key: "commission_rate_percent",
        valueJson: JSON.stringify({ retail: 5, bulk: 2.5 }),
      },
      {
        key: "delivery_config",
        valueJson: JSON.stringify({
          freeDeliveryThreshold: 499,
          standardFee: 25,
          bulkFreeThreshold: 1500,
          serviceAreas: ["Coimbatore", "Pollachi", "Mettupalayam", "Thanjavur", "Nilgiris"],
        }),
      },
      {
        key: "payment_gateways",
        valueJson: JSON.stringify({
          upiEnabled: true,
          codEnabled: true,
          cardSandboxEnabled: true,
        }),
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "SEED_INITIALIZED",
      entityType: "SYSTEM",
      entityId: "farmora-dev",
      detailsJson: JSON.stringify({ message: "Initial development seed loaded" }),
    },
  });

  // 7. Seed Harvest Plans & Buyer Interest (Development Sample)
  const hp1 = await prisma.harvestPlan.create({
    data: {
      farmerId: sivaId,
      productId: tomato.id,
      productName: "Country Vine Tomato (Next Batch)",
      cropVariety: "PKM-1 Heirloom",
      expectedDate: new Date(Date.now() + 86400000 * 5),
      expectedQty: 450,
      unit: "kg",
      location: "Plot B, Kinathukadavu",
      indicativePrice: 38,
      notes: "Drip-irrigated batch, pesticide-free.",
      status: "APPROACHING_HARVEST",
      isPublished: true,
    },
  });

  await prisma.harvestPlan.create({
    data: {
      farmerId: sivaId,
      productId: shallots.id,
      productName: "Pollachi Sambar Onion",
      cropVariety: "CO-4 Red",
      expectedDate: new Date(Date.now() + 86400000 * 12),
      expectedQty: 600,
      unit: "kg",
      location: "Plot A, Pollachi",
      indicativePrice: 60,
      notes: "Natural sun-curing planned for 3 days post-harvest.",
      status: "GROWING",
      isPublished: true,
    },
  });

  await prisma.buyerInterest.create({
    data: {
      harvestPlanId: hp1.id,
      buyerId: businessBuyer.id,
      buyerName: "Kovai Pazhamudhir Nilayam",
      requestedQty: 120,
      message: "Interested in reserving 120 kg for weekend store restock.",
      isPreOrder: true,
      status: "PENDING",
    },
  });

  // 8. Seed Buyer Offers & Negotiation
  await prisma.buyerOffer.create({
    data: {
      offerNumber: "OFR-2026-501",
      farmerId: sivaId,
      buyerId: businessBuyer.id,
      buyerName: "Kovai Pazhamudhir Nilayam",
      productId: tomato.id,
      productName: tomato.name,
      unit: "kg",
      requestedQty: 80,
      offeredPricePerUnit: 33,
      totalValue: 2640,
      requiredDeliveryDate: new Date(Date.now() + 86400000 * 2),
      deliveryLocation: "Peelamedu Hub, Coimbatore",
      expiresAt: new Date(Date.now() + 86400000 * 3),
      status: "NEW",
      messages: {
        create: [
          {
            senderId: businessBuyer.id,
            senderName: "Kovai Pazhamudhir Nilayam",
            senderRole: "BUSINESS_BUYER",
            message:
              "Can you supply 80 kg Grade-A tomatoes at ₹33/kg for our Peelamedu branch?",
            proposedPrice: 33,
            proposedQty: 80,
          },
        ],
      },
    },
  });

  // 9. Seed Farmer Expenses (Real Profit Calculator)
  await prisma.farmerExpense.createMany({
    data: [
      {
        farmerId: sivaId,
        productId: tomato.id,
        category: "SEEDS",
        amount: 220,
        expenseDate: new Date(Date.now() - 86400000 * 14),
        notes: "PKM-1 Tomato nursery seedlings",
      },
      {
        farmerId: sivaId,
        productId: tomato.id,
        category: "FERTILIZERS",
        amount: 180,
        expenseDate: new Date(Date.now() - 86400000 * 10),
        notes: "Vermicompost & neem cake",
      },
      {
        farmerId: sivaId,
        productId: null, // Shared farm expense
        category: "LABOUR",
        amount: 300,
        expenseDate: new Date(Date.now() - 86400000 * 3),
        notes: "Morning harvest & crate sorting labour",
      },
      {
        farmerId: sivaId,
        productId: null, // Shared farm expense
        category: "TRANSPORTATION",
        amount: 140,
        expenseDate: new Date(Date.now() - 86400000 * 1),
        notes: "Local collection point transport",
      },
    ],
  });

  // 10. Seed Smart Logistics Booking
  await prisma.logisticsBooking.create({
    data: {
      bookingNumber: "LOG-2026-301",
      farmerId: sivaId,
      pickupLocation: "Siva Farms, Kinathukadavu, Pollachi",
      deliveryLocation: "Peelamedu Hub, Coimbatore",
      productSummary: "Farm Fresh Tomato (30 kg)",
      quantity: 30,
      weightKg: 30,
      packagingType: "Ventilated Crates",
      pickupDate: new Date(Date.now() + 86400000),
      preferredTime: "Early Morning (5 AM - 7 AM)",
      vehicleType: "MINI_GOODS",
      estimatedDistanceKm: 28,
      estimatedCost: 420,
      providerName: "FARMORA Local Fleet (Estimated)",
      specialInstructions: "Keep crates shaded and ventilated.",
      status: "CONFIRMED",
    },
  });

  console.log("FARMORA seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
