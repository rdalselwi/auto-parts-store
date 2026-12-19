// app.js
(() => {
    // 1. الحالة المركزية (Application State)
    const state = {
        currency: localStorage.getItem('ap_currency') || 'YER',
        selectedCategoryId: null,
        searchQuery: '',
        onlyCompatible: false,
        garageVehicleId: Number(localStorage.getItem('ap_garage_vehicle_id')) || null,
        cart: JSON.parse(localStorage.getItem('ap_cart') || '[]'),
        botOpen: false
    };

    const WHATSAPP_NUMBER = '967770000000'; // استبدله برقم المتجر الفعلي

    // 2. دوال المساعدة الهندسية (Core Engines)
    const escapeHTML = (str) => String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const normalizeOEM = (str) => String(str || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    const formatPrice = (baseUsd, currencyCode) => {
        const c = DB.currencies[currencyCode];
        const value = baseUsd * c.rate;
        const formatted = value.toLocaleString('en-US', {
            minimumFractionDigits: c.decimals,
            maximumFractionDigits: c.decimals
        });
        return `${formatted} ${c.symbol}`;
    };

    const renderMultiCurrencyHTML = (baseUsd) => {
        const primary = state.currency;
        const others = Object.keys(DB.currencies).filter(code => code !== primary);
        return `
            <div class="price-box">
                <div class="price-primary">${formatPrice(baseUsd, primary)}</div>
                <div class="price-secondary">
                    ${others.map(code => `<span>≈ ${formatPrice(baseUsd, code)}</span>`).join('')}
                </div>
            </div>
        `;
    };

    const checkFitment = (partId, vehicleId) => {
        if (!vehicleId) return null;
        return DB.part_vehicle_fitment.some(f => f.part_id === partId && f.vehicle_id === vehicleId);
    };

    const expandSearchTerms = (rawQuery) => {
        const q = rawQuery.trim().toLowerCase();
        if (!q) return [];
        const terms = new Set([q]);
        DB.search_synonyms.forEach(group => {
            if (group.terms.some(t => t.toLowerCase().includes(q) || q.includes(t.toLowerCase()))) {
                group.terms.forEach(t => terms.add(t.toLowerCase()));
                terms.add(group.canonical.toLowerCase());
            }
        });
        return Array.from(terms);
    };

    const getVehicleLabel = (vehicleId) => {
        const v = DB.vehicles.find(item => item.id === vehicleId);
        if (!v) return null;
        const model = DB.vehicle_models.find(m => m.id === v.model_id);
        const make = DB.vehicle_makes.find(mk => mk.id === model.make_id);
        return `${make.name_ar} ${model.name_ar} (${v.year_start}-${v.year_end}) - ${v.trim} [${v.region_spec}]`;
    };

    let toastTimer;
    const showToast = (message) => {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
    };

    // 3. تهيئة محرك YMM
    const initYMM = () => {
        const makeSel = document.getElementById('makeSelect');
        const modelSel = document.getElementById('modelSelect');
        const yearSel = document.getElementById('yearSelect');
        const vehicleSel = document.getElementById('vehicleSelect');
        const saveBtn = document.getElementById('saveGarageBtn');

        DB.vehicle_makes.forEach(mk => {
            makeSel.insertAdjacentHTML('beforeend', `<option value="${mk.id}">${mk.name_ar} (${mk.name_en})</option>`);
        });

        makeSel.addEventListener('change', () => {
            const makeId = Number(makeSel.value);
            modelSel.innerHTML = '<option value="">2. الموديل (Model)</option>';
            yearSel.innerHTML = '<option value="">3. سنة الصنع (Year)</option>';
            vehicleSel.innerHTML = '<option value="">4. المحرك والمواصفات الإقليمية</option>';
            yearSel.disabled = vehicleSel.disabled = saveBtn.disabled = true;

            if (!makeId) { modelSel.disabled = true; return; }
            DB.vehicle_models.filter(m => m.make_id === makeId).forEach(m => {
                modelSel.insertAdjacentHTML('beforeend', `<option value="${m.id}">${m.name_ar} (${m.name_en})</option>`);
            });
            modelSel.disabled = false;
        });

        modelSel.addEventListener('change', () => {
            const modelId = Number(modelSel.value);
            yearSel.innerHTML = '<option value="">3. سنة الصنع (Year)</option>';
            vehicleSel.innerHTML = '<option value="">4. المحرك والمواصفات الإقليمية</option>';
            vehicleSel.disabled = saveBtn.disabled = true;

            if (!modelId) { yearSel.disabled = true; return; }
            const relatedVehicles = DB.vehicles.filter(v => v.model_id === modelId);
            const years = new Set();
            relatedVehicles.forEach(v => {
                for (let y = v.year_end; y >= v.year_start; y--) years.add(y);
            });
            Array.from(years).sort((a, b) => b - a).forEach(y => {
                yearSel.insertAdjacentHTML('beforeend', `<option value="${y}">${y}</option>`);
            });
            yearSel.disabled = false;
        });

        yearSel.addEventListener('change', () => {
            const modelId = Number(modelSel.value);
            const year = Number(yearSel.value);
            vehicleSel.innerHTML = '<option value="">4. المحرك والمواصفات الإقليمية</option>';
            saveBtn.disabled = true;

            if (!year) { vehicleSel.disabled = true; return; }
            DB.vehicles
                .filter(v => v.model_id === modelId && year >= v.year_start && year <= v.year_end)
                .forEach(v => {
                    vehicleSel.insertAdjacentHTML('beforeend', `<option value="${v.id}">${v.trim} - مواصفات ${v.region_spec}</option>`);
                });
            vehicleSel.disabled = false;
        });

        vehicleSel.addEventListener('change', () => { saveBtn.disabled = !vehicleSel.value; });

        document.getElementById('ymmForm').addEventListener('submit', (e) => {
            e.preventDefault();
            state.garageVehicleId = Number(vehicleSel.value);
            localStorage.setItem('ap_garage_vehicle_id', state.garageVehicleId);
            updateGarageUI();
            renderParts();
            showToast('تم حفظ سيارتك في المرآب وتحديث شارات التوافق');
        });

        document.getElementById('clearGarageBtn').addEventListener('click', () => {
            state.garageVehicleId = null;
            state.onlyCompatible = false;
            document.getElementById('onlyCompatibleToggle').checked = false;
            localStorage.removeItem('ap_garage_vehicle_id');
            updateGarageUI();
            renderParts();
        });

        updateGarageUI();
    };

    const updateGarageUI = () => {
        const statusEl = document.getElementById('garageStatus');
        const clearBtn = document.getElementById('clearGarageBtn');
        const label = getVehicleLabel(state.garageVehicleId);
        if (label) {
            statusEl.textContent = label;
            clearBtn.classList.remove('hidden');
        } else {
            statusEl.textContent = 'لم يتم اختيار سيارة بعد';
            clearBtn.classList.add('hidden');
        }
    };

    // 4. عرض الأقسام المصورة
    const renderCategories = () => {
        const grid = document.getElementById('categoriesGrid');
        const resetBtn = document.getElementById('resetCategoryBtn');
        resetBtn.classList.toggle('hidden', !state.selectedCategoryId);

        grid.innerHTML = DB.categories.map((cat, idx) => {
            const count = DB.parts.filter(p => p.category_id === cat.id).length;
            const activeClass = state.selectedCategoryId === cat.id ? 'active' : '';
            return `
                <article class="category-card ${activeClass}" data-cat-id="${cat.id}" style="animation-delay: ${idx * 45}ms">
                    <img src="${cat.image_url}" alt="${cat.name_ar}" class="category-img" loading="lazy">
                    <div class="category-body">
                        <div class="category-title">
                            <span>${cat.icon} ${cat.name_ar}</span>
                            <span class="category-count">${count} قطعة</span>
                        </div>
                        <p class="muted-text">${cat.description_ar}</p>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = Number(card.dataset.catId);
                state.selectedCategoryId = state.selectedCategoryId === id ? null : id;
                renderCategories();
                renderParts();
            });
        });
    };

    // 5. فلترة وعرض القطع
    const renderParts = () => {
        const grid = document.getElementById('partsGrid');
        const feedback = document.getElementById('searchFeedback');
        const normalizedQuery = normalizeOEM(state.searchQuery);
        const expandedTerms = expandSearchTerms(state.searchQuery);

        const filtered = DB.parts.filter(part => {
            if (state.selectedCategoryId && part.category_id !== state.selectedCategoryId) return false;
            if (state.onlyCompatible && state.garageVehicleId && !checkFitment(part.id, state.garageVehicleId)) return false;

            if (state.searchQuery.trim()) {
                const oemMatch = normalizedQuery && part.oem_normalized.includes(normalizedQuery);
                const crossMatch = normalizedQuery && part.cross_references.some(c => normalizeOEM(c).includes(normalizedQuery));
                const textBlob = `${part.name_ar} ${part.name_en} ${part.description_ar} ${part.brand}`.toLowerCase();
                const termMatch = expandedTerms.some(term => textBlob.includes(term));
                return oemMatch || crossMatch || termMatch;
            }
            return true;
        });

        feedback.textContent = state.searchQuery
            ? `نتائج البحث عن "${state.searchQuery}": ${filtered.length} قطعة`
            : `إجمالي القطع المعروضة: ${filtered.length} قطعة`;

        if (!filtered.length) {
            grid.innerHTML = `<p class="muted-text">لا توجد قطع مطابقة للبحث أو السيارة المختارة حالياً.</p>`;
            return;
        }

        grid.innerHTML = filtered.map((part, idx) => {
            const fit = checkFitment(part.id, state.garageVehicleId);
            const fitBadge = fit === true
                ? `<div class="fitment-badge fitment-match">✓ متوافقة مع سيارتك</div>`
                : fit === false
                    ? `<div class="fitment-badge fitment-mismatch">✕ غير متوافقة مع سيارتك</div>`
                    : '';

            return `
                <article class="part-card" style="animation-delay: ${idx * 40}ms">
                    <div class="part-media">
                        <img src="${part.image_url}" alt="${part.name_ar}" loading="lazy">
                        <span class="part-type-tag">${part.part_type}</span>
                    </div>
                    <div class="part-content">
                        ${fitBadge}
                        <h3 class="part-title">${part.name_ar}</h3>
                        <div class="part-oem">OEM: <span class="ltr-code">${part.oem_number}</span> | ${part.brand}</div>
                        ${renderMultiCurrencyHTML(part.base_price)}
                        <div class="part-actions">
                            <button class="btn btn-primary add-cart-btn" data-id="${part.id}">إضافة للسلة</button>
                            <button class="btn btn-outline details-btn" data-id="${part.id}">التفاصيل</button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('.add-cart-btn').forEach(btn => {
            btn.addEventListener('click', () => addToCart(Number(btn.dataset.id)));
        });
        grid.querySelectorAll('.details-btn').forEach(btn => {
            btn.addEventListener('click', () => openProductModal(Number(btn.dataset.id)));
        });
    };

    // 6. نافذة تفاصيل القطعة
    const openProductModal = (partId) => {
        const part = DB.parts.find(p => p.id === partId);
        if (!part) return;

        const specsRows = Object.entries(part.specs)
            .map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');

        const electricalNote = part.is_electrical
            ? `<div class="electrical-alert">⚠️ تنبيه: هذه القطعة كهربائية ولا تخضع للاسترجاع بعد التركيب حفاظاً على سلامة الدوائر.</div>`
            : '';

        const body = document.getElementById('modalBody');
        body.innerHTML = `
            <h2>${part.name_ar}</h2>
            <p class="muted-text">${part.name_en} | OEM: <span class="ltr-code">${part.oem_number}</span></p>
            ${renderMultiCurrencyHTML(part.base_price)}
            <p style="margin: 10px 0;">${part.description_ar}</p>
            ${electricalNote}
            <table class="specs-table">
                <tbody>
                    ${specsRows}
                    <tr><th>مدة الضمان</th><td>${part.warranty_months} أشهر</td></tr>
                    <tr><th>البدائل المعتمدة (Cross-Ref)</th><td class="ltr-code">${part.cross_references.join(' , ')}</td></tr>
                    <tr><th>الكمية المتوفرة</th><td>${part.stock_available} قطعة في المستودع</td></tr>
                </tbody>
            </table>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <button class="btn btn-primary" id="modalAddBtn">إضافة للسلة</button>
                <button class="btn btn-whatsapp" id="modalWaBtn">💬 طلب هذه القطعة عبر واتساب</button>
            </div>
        `;

        document.getElementById('modalAddBtn').onclick = () => { addToCart(part.id); closeModal(); };
        document.getElementById('modalWaBtn').onclick = () => sendWhatsAppOrder([{ part, qty: 1 }]);

        const modal = document.getElementById('productModal');
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    };

    const closeModal = () => {
        const modal = document.getElementById('productModal');
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    };

    // 7. السلة وواتساب
    const saveCart = () => localStorage.setItem('ap_cart', JSON.stringify(state.cart));

    const addToCart = (partId) => {
        const existing = state.cart.find(item => item.partId === partId);
        if (existing) existing.qty += 1;
        else state.cart.push({ partId, qty: 1 });
        saveCart();
        renderCart();
        showToast('تمت إضافة القطعة إلى السلة');
    };

    const removeFromCart = (partId) => {
        state.cart = state.cart.filter(item => item.partId !== partId);
        saveCart();
        renderCart();
    };

    const renderCart = () => {
        const badge = document.getElementById('cartBadge');
        const list = document.getElementById('cartItems');
        const totalsEl = document.getElementById('cartTotals');

        const totalQty = state.cart.reduce((sum, i) => sum + i.qty, 0);
        badge.textContent = totalQty;

        if (!state.cart.length) {
            list.innerHTML = `<p class="muted-text">السلة فارغة حالياً.</p>`;
            totalsEl.innerHTML = '';
            return;
        }

        let totalUsd = 0;
        list.innerHTML = state.cart.map(item => {
            const part = DB.parts.find(p => p.id === item.partId);
            if (!part) return '';
            totalUsd += part.base_price * item.qty;
            return `
                <div class="cart-item">
                    <div>
                        <strong>${part.name_ar}</strong>
                        <div class="muted-text">OEM: <span class="ltr-code">${part.oem_number}</span> × ${item.qty}</div>
                        <div class="text-primary" style="font-weight:800;">${formatPrice(part.base_price * item.qty, state.currency)}</div>
                    </div>
                    <button class="btn btn-outline remove-item-btn" data-id="${part.id}">حذف</button>
                </div>
            `;
        }).join('');

        totalsEl.innerHTML = `
            <strong>الإجمالي بالعملات الثلاث:</strong>
            <div>• ${formatPrice(totalUsd, 'YER')}</div>
            <div>• ${formatPrice(totalUsd, 'SAR')}</div>
            <div>• ${formatPrice(totalUsd, 'USD')}</div>
        `;

        list.querySelectorAll('.remove-item-btn').forEach(btn => {
            btn.addEventListener('click', () => removeFromCart(Number(btn.dataset.id)));
        });
    };

    const sendWhatsAppOrder = (items) => {
        if (!items.length) { showToast('السلة فارغة!'); return; }
        const carText = getVehicleLabel(state.garageVehicleId) || 'غير محددة';
        let totalUsd = 0;

        const lines = items.map(({ part, qty }, i) => {
            const sub = part.base_price * qty;
            totalUsd += sub;
            return `${i + 1}. ${part.name_ar}\n   OEM: ${part.oem_number} | الكمية: ${qty}\n   السعر: ${formatPrice(sub, 'YER')} / ${formatPrice(sub, 'SAR')} / ${formatPrice(sub, 'USD')}`;
        }).join('\n\n');

        const message = [
            'مرحباً، أرغب بطلب القطع التالية من متجر أوتو بارتس برو:',
            `🚗 السيارة: ${carText}`,
            '----------------------------',
            lines,
            '----------------------------',
            `💰 الإجمالي:`,
            `- ${formatPrice(totalUsd, 'YER')}`,
            `- ${formatPrice(totalUsd, 'SAR')}`,
            `- ${formatPrice(totalUsd, 'USD')}`
        ].join('\n');

        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    };

    // 8. محرك السيارة الروبوت التفاعلي (Car-Bot Q&A Engine)
    const initCarBot = () => {
        const triggerBtn = document.getElementById('carBotBtn');
        const panel = document.getElementById('carBotPanel');
        const closeBtn = document.getElementById('closeBotBtn');
        const tooltip = document.getElementById('carBotTooltip');
        const messagesEl = document.getElementById('botMessages');
        const quickRepliesEl = document.getElementById('botQuickReplies');
        const botForm = document.getElementById('botForm');
        const botInput = document.getElementById('botInput');

        const FAQ_ITEMS = [
            {
                id: 'fitment',
                label: '🚗 كيف أتأكد من توافق القطعة؟',
                keywords: ['توافق', 'تركب', 'سيارتي', 'مرآبي', 'موديل'],
                answer: 'اختر سيارتك (الشركة، الموديل، السنة، والمواصفات) من شريط "مرآبي الذكي" بالأعلى، وستظهر لك شارة خضراء (متوافقة) أو حمراء على كل قطعة تلقائياً.',
                action: { text: 'الانتقال إلى مرآبي الآن', run: () => { toggleBot(false); document.getElementById('ymmSection').scrollIntoView({ behavior: 'smooth' }); } }
            },
            {
                id: 'oem',
                label: '🔎 كيف أبحث برقم الـ OEM؟',
                keywords: ['oem', 'رقم', 'كود', 'بحث', 'مرادفات'],
                answer: 'يمكنك لصق رقم الـ OEM في شريط البحث بأي صيغة (مع شرطات أو بدونها مثل 044650K240)، كما يدعم البحث اللهجات المحلية مثل: سفايف، فحمات، سيفون، مارش.',
                action: { text: 'جرّب البحث الآن', run: () => { toggleBot(false); document.getElementById('searchInput').focus(); } }
            },
            {
                id: 'currency',
                label: '💱 كيف أغيّر العملة؟',
                keywords: ['عملة', 'سعر', 'ريال', 'دولار', 'سعودي', 'يمني', 'صرف'],
                answer: 'يتم عرض السعر تلقائياً بالعملات الثلاث (YER / SAR / USD). يمكنك تبديل العملة الرئيسية من الأزرار في أعلى الصفحة وسيتم حفظ تفضيلك تلقائياً.'
            },
            {
                id: 'warranty',
                label: '🛡️ سياسة الضمان والقطع الكهربائية',
                keywords: ['ضمان', 'استرجاع', 'كهرباء', 'كهربائية', 'إرجاع'],
                answer: 'جميع القطع الميكانيكية تشمل ضماناً من 3 إلى 12 شهراً حسب الشركة. ملاحظة: القطع الكهربائية (مثل السلف والبواجي والحساسات) لا تُسترجع بعد التركيب حفاظاً على سلامة الدوائر.'
            },
            {
                id: 'vin',
                label: '📋 فحص برقم الهيكل (VIN) عبر واتساب',
                keywords: ['هيكل', 'شاصي', 'vin', 'واتساب', 'استمارة', 'مساعدة'],
                answer: 'إذا لم تجد قطعتك أو أردت التأكد 100% برقم الشاصي (VIN)، أرسل لنا رقم الهيكل أو صورة الاستمارة وسنجهز لك القطعة المطابقة فوراً.',
                action: {
                    text: '💬 إرسال رقم الهيكل عبر واتساب',
                    run: () => window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('مرحباً، أرغب بالاستفسار عن قطعة غيار باستخدام رقم الهيكل (VIN): ')}`, '_blank')
                }
            }
        ];

        const appendMessage = (sender, text, action = null) => {
            const msgDiv = document.createElement('div');
            msgDiv.className = `bot-msg ${sender}`;
            msgDiv.innerHTML = escapeHTML(text);

            if (action) {
                const btn = document.createElement('button');
                btn.className = 'bot-action-btn';
                btn.textContent = action.text;
                btn.addEventListener('click', action.run);
                msgDiv.appendChild(document.createElement('br'));
                msgDiv.appendChild(btn);
            }

            messagesEl.appendChild(msgDiv);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        };

        const handleQuery = (queryText, matchedItem = null) => {
            appendMessage('user', queryText);

            setTimeout(() => {
                if (matchedItem) {
                    appendMessage('bot', matchedItem.answer, matchedItem.action);
                    return;
                }

                const q = queryText.toLowerCase();
                const foundFaq = FAQ_ITEMS.find(item => item.keywords.some(k => q.includes(k)));
                if (foundFaq) {
                    appendMessage('bot', foundFaq.answer, foundFaq.action);
                    return;
                }

                // البحث في القطع إذا كتب المستخدم اسم قطعة مباشرة للروبوت
                const matchedPart = DB.parts.find(p =>
                    p.name_ar.includes(queryText) ||
                    p.oem_normalized.includes(normalizeOEM(queryText))
                );

                if (matchedPart) {
                    appendMessage(
                        'bot',
                        `وجدت لك: ${matchedPart.name_ar} (OEM: ${matchedPart.oem_number}) بسعر ${formatPrice(matchedPart.base_price, state.currency)}.`,
                        { text: 'عرض تفاصيل القطعة', run: () => { toggleBot(false); openProductModal(matchedPart.id); } }
                    );
                } else {
                    appendMessage(
                        'bot',
                        'لم أجد إجابة دقيقة لهذا الاستفسار، لكن يمكنك اختيار أحد الأسئلة السريعة بالأسفل أو التواصل مباشرة مع فريقنا عبر واتساب.',
                        FAQ_ITEMS[4].action
                    );
                }
            }, 260);
        };

        const toggleBot = (forceState = null) => {
            state.botOpen = forceState !== null ? forceState : !state.botOpen;
            panel.classList.toggle('open', state.botOpen);
            panel.setAttribute('aria-hidden', String(!state.botOpen));
            triggerBtn.setAttribute('aria-expanded', String(state.botOpen));
            tooltip.classList.toggle('hide', state.botOpen);
        };

        // بناء أزرار الأسئلة السريعة
        quickRepliesEl.innerHTML = '';
        FAQ_ITEMS.forEach(item => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'quick-chip';
            chip.textContent = item.label;
            chip.addEventListener('click', () => handleQuery(item.label, item));
            quickRepliesEl.appendChild(chip);
        });

        // رسالة الترحيب الأولى
        appendMessage('bot', 'أهلاً بك! أنا أوتو-بوت 🤖🚗 مساعدك الذكي لقطع الغيار. اختر سؤالاً من الأسفل أو اكتب استفسارك مباشرة.');

        triggerBtn.addEventListener('click', () => toggleBot());
        closeBtn.addEventListener('click', () => toggleBot(false));

        botForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = botInput.value.trim();
            if (!val) return;
            botInput.value = '';
            handleQuery(val);
        });
    };

    // 9. ربط الأحداث والتشغيل الأولي
    const bindGlobalEvents = () => {
        document.querySelectorAll('.curr-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.currency === state.currency);
            btn.addEventListener('click', () => {
                state.currency = btn.dataset.currency;
                localStorage.setItem('ap_currency', state.currency);
                document.querySelectorAll('.curr-btn').forEach(b => b.classList.toggle('active', b === btn));
                renderParts();
                renderCart();
                showToast(`تم تغيير العملة الأساسية إلى ${DB.currencies[state.currency].name_ar}`);
            });
        });

        const searchInput = document.getElementById('searchInput');
        const clearSearchBtn = document.getElementById('clearSearchBtn');
        searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
            renderParts();
        });
        clearSearchBtn.addEventListener('click', () => {
            state.searchQuery = '';
            searchInput.value = '';
            clearSearchBtn.classList.add('hidden');
            renderParts();
        });

        document.getElementById('onlyCompatibleToggle').addEventListener('change', (e) => {
            if (e.target.checked && !state.garageVehicleId) {
                e.target.checked = false;
                showToast('اختر سيارتك من مرآبي أولاً لتفعيل فلتر التوافق');
                return;
            }
            state.onlyCompatible = e.target.checked;
            renderParts();
        });

        document.getElementById('resetCategoryBtn').addEventListener('click', () => {
            state.selectedCategoryId = null;
            renderCategories();
            renderParts();
        });

        document.getElementById('closeModalBtn').addEventListener('click', closeModal);
        document.getElementById('productModal').addEventListener('click', (e) => {
            if (e.target.id === 'productModal') closeModal();
        });

        const cartOverlay = document.getElementById('cartOverlay');
        document.getElementById('openCartBtn').addEventListener('click', () => cartOverlay.classList.add('open'));
        document.getElementById('closeCartBtn').addEventListener('click', () => cartOverlay.classList.remove('open'));
        cartOverlay.addEventListener('click', (e) => {
            if (e.target.id === 'cartOverlay') cartOverlay.classList.remove('open');
        });

        document.getElementById('whatsappCheckoutBtn').addEventListener('click', () => {
            const detailed = state.cart
                .map(i => ({ part: DB.parts.find(p => p.id === i.partId), qty: i.qty }))
                .filter(i => i.part);
            sendWhatsAppOrder(detailed);
        });
    };

    bindGlobalEvents();
    initYMM();
    initCarBot();
    renderCategories();
    renderParts();
    renderCart();
})();

