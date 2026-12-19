// js/data.js
// محاكاة الجداول العلائقية (Relational Schema & Seeders)

const DB = {
    // 1. جدول العملات وأسعار الصرف (العملة الأساسية: USD)
    currencies: {
        USD: { code: 'USD', name_ar: 'دولار أمريكي', symbol: '$', rate: 1, decimals: 2, is_base: true },
        SAR: { code: 'SAR', name_ar: 'ريال سعودي', symbol: 'ر.س', rate: 3.75, decimals: 2, is_base: false },
        YER: { code: 'YER', name_ar: 'ريال يمني', symbol: 'ر.ي', rate: 535, decimals: 0, is_base: false }
    },

    // 2. الشركات المصنعة والموديلات والمركبات (YMM + المواصفات الإقليمية)
    vehicle_makes: [
        { id: 1, name_ar: 'تويوتا', name_en: 'Toyota' },
        { id: 2, name_ar: 'هيونداي', name_en: 'Hyundai' }
    ],

    vehicle_models: [
        { id: 101, make_id: 1, name_ar: 'هايلكس', name_en: 'Hilux' },
        { id: 102, make_id: 1, name_ar: 'كامري', name_en: 'Camry' },
        { id: 201, make_id: 2, name_ar: 'إلنترا', name_en: 'Elantra' }
    ],

    vehicles: [
        { id: 1001, model_id: 101, year_start: 2016, year_end: 2024, trim: '2.7L 2TR-FE', region_spec: 'GCC' },
        { id: 1002, model_id: 101, year_start: 2016, year_end: 2024, trim: '2.4L 2GD-FTV Diesel', region_spec: 'GCC' },
        { id: 1003, model_id: 102, year_start: 2018, year_end: 2024, trim: '2.5L A25A-FKS', region_spec: 'GCC' },
        { id: 1004, model_id: 102, year_start: 2018, year_end: 2024, trim: '2.5L Hybrid', region_spec: 'US' },
        { id: 2001, model_id: 201, year_start: 2021, year_end: 2025, trim: '2.0L MPI', region_spec: 'KR' }
    ],

    // 3. الأقسام المصورة (Hierarchical Categories)
    categories: [
        {
            id: 1, parent_id: null, slug: 'brakes',
            name_ar: 'نظام الفرامل', name_en: 'Brake System',
            description_ar: 'فحمات، هوبات، كليبرات، ومضخات فرامل أصلية وتجارية.',
            icon: '🛑',
            image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80'
        },
        {
            id: 2, parent_id: null, slug: 'engine-filters',
            name_ar: 'المحرك والزيوت والفلاتر', name_en: 'Engine & Filters',
            description_ar: 'فلاتر زيت وهواء، بواجي إيريديوم، سيور، ومكونات المحرك.',
            icon: '⚙️',
            image_url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80'
        },
        {
            id: 3, parent_id: null, slug: 'electrical-sensors',
            name_ar: 'الكهرباء والحساسات', name_en: 'Electrical & Sensors',
            description_ar: 'سلفات، دينمو، حساسات أكسجين وكرنك، وكويلات إشعال.',
            icon: '⚡',
            image_url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80'
        },
        {
            id: 4, parent_id: null, slug: 'cooling-ac',
            name_ar: 'التبريد والتكييف', name_en: 'Cooling & A/C',
            description_ar: 'رديترات ألمنيوم، كمبريسرات مكيف، ومراوح تبريد.',
            icon: '❄️',
            image_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80'
        }
    ],

    // 4. جدول المرادفات العربية للبحث الذكي (Arabic Dialect Synonyms)
    search_synonyms: [
        { canonical: 'فحمات فرامل', terms: ['فحمات', 'قماشات', 'سفايف', 'تيل فرامل', 'brake pads'] },
        { canonical: 'بواجي', terms: ['بواجي', 'شمعات احتراق', 'بوجيهات', 'spark plugs'] },
        { canonical: 'فلتر زيت', terms: ['فلتر زيت', 'سيفون', 'مصفاة زيت', 'oil filter'] },
        { canonical: 'سلف', terms: ['سلف', 'مارش', 'موتور تشغيل', 'starter'] },
        { canonical: 'رديتر', terms: ['رديتر', 'رادياتير', 'مبرد ماء', 'radiator'] }
    ],

    // 5. جدول القطع (Parts)
    parts: [
        {
            id: 501,
            sku: 'TOY-BRK-04465',
            oem_number: '04465-0K240',
            oem_normalized: '044650K240',
            name_ar: 'طقم فحمات فرامل أمامية أصلية - تويوتا',
            name_en: 'Genuine Front Disc Brake Pad Kit',
            description_ar: 'فحمات فرامل أمامية أصلية (OEM) توفر كبحاً ثابتاً في درجات الحرارة العالية مع تقليل الغبار والضوضاء.',
            brand: 'Toyota Genuine',
            category_id: 1,
            part_type: 'OEM', // OEM | Aftermarket | Used
            base_price: 58.00, // USD
            cost_price: 42.00,
            warranty_months: 6,
            weight_kg: 1.8,
            shipping_class: 'small',
            is_electrical: false,
            is_returnable: true,
            stock_available: 14,
            image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80',
            specs: {
                'بلد المنشأ': 'اليابان (Japan)',
                'الموقع': 'المحور الأمامي (Front Axle)',
                'مادة الاحتكاك': 'سيراميك منخفض الغبار',
                'الحالة': 'أصلي وكالة (OEM)'
            },
            cross_references: ['D2275 (Advics)', 'PN-1521 (NIBK)']
        },
        {
            id: 502,
            sku: 'TOY-FLT-90915',
            oem_number: '90915-YZZD4',
            oem_normalized: '90915YZZD4',
            name_ar: 'فلتر زيت محرك أصلي (سيفون) - تويوتا',
            name_en: 'Genuine Engine Oil Filter',
            description_ar: 'فلتر زيت عالي الكفاءة مصمم لحماية المحرك من الشوائب المعدنية الدقيقة وضمان تدفق مستقر للزيت.',
            brand: 'Toyota Genuine',
            category_id: 2,
            part_type: 'OEM',
            base_price: 8.50,
            cost_price: 5.00,
            warranty_months: 3,
            weight_kg: 0.35,
            shipping_class: 'small',
            is_electrical: false,
            is_returnable: true,
            stock_available: 45,
            image_url: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=80',
            specs: {
                'بلد المنشأ': 'تايلاند (بترخيص تويوتا)',
                'النوع': 'Spin-on Filter',
                'صمام عدم الرجوع': 'سيليكون مقاوم للحرارة',
                'الحالة': 'أصلي وكالة (OEM)'
            },
            cross_references: ['C-111 (VIC)', 'OC 217 (Mahle)']
        },
        {
            id: 503,
            sku: 'DEN-SPK-90919',
            oem_number: '90919-01253',
            oem_normalized: '9091901253',
            name_ar: 'طقم بواجي إيريديوم (4 حبات) - دينسو',
            name_en: 'Denso Iridium Spark Plugs Set (4 pcs)',
            description_ar: 'شمعات احتراق إيريديوم طويلة العمر (حتى 100 ألف كم) لتحسين كفاءة استهلاك الوقود وسرعة الاستجابة.',
            brand: 'DENSO',
            category_id: 2,
            part_type: 'OEM',
            base_price: 36.00,
            cost_price: 25.00,
            warranty_months: 12,
            weight_kg: 0.3,
            shipping_class: 'small',
            is_electrical: true,
            is_returnable: false,
            stock_available: 20,
            image_url: 'https://images.unsplash.com/photo-1635784063388-1ff609731d7d?auto=format&fit=crop&w=600&q=80',
            specs: {
                'بلد المنشأ': 'اليابان (Japan)',
                'المادة': 'إيريديوم (Iridium TT)',
                'الكمية': '4 حبات في العلبة',
                'الحالة': 'أصلي OEM (DENSO)'
            },
            cross_references: ['SC20HR11 (Denso)', 'ILKAR7B11 (NGK)']
        },
        {
            id: 504,
            sku: 'HYU-STR-36100',
            oem_number: '36100-2E121',
            oem_normalized: '361002E121',
            name_ar: 'سلف تشغيل المحرك (مارش) - هيونداي / كيا',
            name_en: 'Starter Motor Assembly',
            description_ar: 'سلف تشغيل عالي العزم 12 فولت مصمم للمحركات الكورية بقدرة تحمل عالية في الأجواء الحارة.',
            brand: 'Mando (Aftermarket Grade A)',
            category_id: 3,
            part_type: 'Aftermarket',
            base_price: 115.00,
            cost_price: 82.00,
            warranty_months: 6,
            weight_kg: 3.4,
            shipping_class: 'heavy',
            is_electrical: true,
            is_returnable: false,
            stock_available: 5,
            image_url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=600&q=80',
            specs: {
                'بلد المنشأ': 'كوريا الجنوبية',
                'الجهد الكهربائي': '12V - 1.2kW',
                'عدد الأسنان': '11 سن',
                'الحالة': 'تجاري درجة أولى (Mando)'
            },
            cross_references: ['36100-2E120 (Hyundai OEM)']
        },
        {
            id: 505,
            sku: 'TOY-RAD-16400',
            oem_number: '16400-0L370',
            oem_normalized: '164000L370',
            name_ar: 'رديتر ماء ألمنيوم كامل - تويوتا هايلكس',
            name_en: 'Aluminum Engine Coolant Radiator',
            description_ar: 'رديتر تبريد ألمنيوم عالي الكفاءة مصمم خصيصاً لتحمل الأجواء الخليجية الحارة والقيادة الشاقة.',
            brand: 'Koyorad',
            category_id: 4,
            part_type: 'Aftermarket',
            base_price: 145.00,
            cost_price: 105.00,
            warranty_months: 12,
            weight_kg: 5.8,
            shipping_class: 'oversized',
            is_electrical: false,
            is_returnable: true,
            stock_available: 7,
            image_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=80',
            specs: {
                'بلد المنشأ': 'اليابان / إندونيسيا',
                'مادة التصنيع': 'ألمنيوم + خزانات PA66',
                'عدد الرصات': 'رصتين (2-Row Heavy Duty)',
                'الحالة': 'تجاري درجة أولى (Koyorad)'
            },
            cross_references: ['16400-0L371 (Toyota OEM)']
        }
    ],

    // 6. جدول توافق القطع مع المركبات (part_vehicle_fitment)
    part_vehicle_fitment: [
        { part_id: 501, vehicle_id: 1001, notes: 'مناسب للدفع الرباعي والثنائي' },
        { part_id: 501, vehicle_id: 1002, notes: 'مناسب لموديلات الديزل GCC' },
        { part_id: 502, vehicle_id: 1001, notes: 'توافق مباشر' },
        { part_id: 502, vehicle_id: 1002, notes: 'توافق مباشر' },
        { part_id: 502, vehicle_id: 1003, notes: 'توافق مباشر' },
        { part_id: 503, vehicle_id: 1003, notes: 'محرك 4 سلندر بنزين' },
        { part_id: 503, vehicle_id: 1004, notes: 'محرك هايبرد' },
        { part_id: 504, vehicle_id: 2001, notes: 'إلنترا 2.0L كوري' },
        { part_id: 505, vehicle_id: 1001, notes: 'جير عادي وأوتوماتيك' },
        { part_id: 505, vehicle_id: 1002, notes: 'مبرد إضافي مدمج' }
    ]
};
