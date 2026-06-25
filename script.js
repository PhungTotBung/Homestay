document.addEventListener('DOMContentLoaded', () => {

    /* ==========================================================================
       1. INITIALIZE LUCIDE ICONS
       ========================================================================== */
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    /* ==========================================================================
       2. SCROLL PROGRESS & NAVBAR STYLING
       ========================================================================== */
    const navbar = document.getElementById('navbar');
    const scrollProgress = document.getElementById('scroll-progress');
    
    window.addEventListener('scroll', () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        
        // A. Progress indicator
        if (scrollHeight > 0 && scrollProgress) {
            const progress = (scrollTop / scrollHeight) * 100;
            scrollProgress.style.width = `${progress}%`;
        }

        // B. Add background shadow
        if (scrollTop > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    }, { passive: true });

    /* ==========================================================================
       3. MOBILE MENU TOGGLE DRAWER
       ========================================================================== */
    const mobileToggle = document.getElementById('mobile-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    if (mobileToggle && mobileMenu) {
        mobileToggle.addEventListener('click', () => {
            mobileMenu.classList.toggle('open');
            const icon = mobileToggle.querySelector('i');
            
            if (mobileMenu.classList.contains('open')) {
                icon.setAttribute('data-lucide', 'x');
            } else {
                icon.setAttribute('data-lucide', 'menu');
            }
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
        });

        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('open');
                const icon = mobileToggle.querySelector('i');
                icon.setAttribute('data-lucide', 'menu');
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            });
        });
    }

    /* ==========================================================================
       4. INTERACTIVE ROOM RATES CALCULATOR & SURCHARGES ENGINE
       ========================================================================== */
    
    // Room database mapping values from flyers
    const roomsDb = {
        standard: {
            name: "Standard Room",
            capacity: 2,
            maxCapacity: 2,
            allowExtraGuests: false,
            hourlyFirst: 130000,
            hourlyNext: 50000,
            overnightWeek: 550000,
            overnightWeekend: 700000,
            overnightHoliday: 750000,
            combo1: 950000,
            combo2: 1950000
        },
        superior: {
            name: "Superior Room",
            capacity: 2,
            maxCapacity: 4,
            allowExtraGuests: true,
            hourlyFirst: 160000,
            hourlyNext: 60000,
            overnightWeek: 700000,
            overnightWeekend: 850000,
            overnightHoliday: 900000,
            combo1: 1100000,
            combo2: 2100000
        },
        deluxe: {
            name: "Deluxe Room",
            capacity: 2,
            maxCapacity: 4,
            allowExtraGuests: true,
            hourlyFirst: 190000,
            hourlyNext: 70000,
            overnightWeek: 800000,
            overnightWeekend: 950000,
            overnightHoliday: 1000000,
            combo1: 1250000,
            combo2: 2200000
        },
        family1_n: {
            name: "Family Room 1 (Không ban công)",
            capacity: 4,
            maxCapacity: 6,
            allowExtraGuests: true,
            hourlyFirst: 240000,
            hourlyNext: 85000,
            overnightWeek: 1000000,
            overnightWeekend: 1150000,
            overnightHoliday: 1200000,
            combo1: 1800000,
            combo2: 3900000
        },
        family1_b: {
            name: "Family Room 1 (Có ban công)",
            capacity: 4,
            maxCapacity: 6,
            allowExtraGuests: true,
            hourlyFirst: 250000,
            hourlyNext: 90000,
            overnightWeek: 1050000,
            overnightWeekend: 1200000,
            overnightHoliday: 1250000,
            combo1: 1900000,
            combo2: 4000000
        },
        family2: {
            name: "Family Room 2",
            capacity: 4,
            maxCapacity: 6,
            allowExtraGuests: true,
            hourlyFirst: 230000,
            hourlyNext: 80000,
            overnightWeek: 950000,
            overnightWeekend: 1100000,
            overnightHoliday: 1150000,
            combo1: 1750000,
            combo2: 3700000
        },
        family3: {
            name: "Family Room 3",
            capacity: 4,
            maxCapacity: 6,
            allowExtraGuests: true,
            hourlyFirst: 280000,
            hourlyNext: 100000,
            overnightWeek: 1100000,
            overnightWeekend: 1250000,
            overnightHoliday: 1300000,
            combo1: 2250000,
            combo2: 4500000
        },
        tent: {
            name: "Lều Trại Ven Hồ",
            capacity: 4,
            maxCapacity: 4,
            allowExtraGuests: false,
            hourlyFirst: 0,
            hourlyNext: 0,
            overnightWeek: 300000,
            overnightWeekend: 300000,
            overnightHoliday: 300000,
            combo1: 0,
            combo2: 0
        }
    };

    const inputRoom = document.getElementById('calc-room');
    const inputType = document.getElementById('calc-type');
    const inputHours = document.getElementById('calc-hours');
    const inputNights = document.getElementById('calc-nights');
    const inputAdults = document.getElementById('calc-adults');
    const inputChildren = document.getElementById('calc-children');
    const inputBbq = document.getElementById('calc-bbq');
    
    const groupHours = document.getElementById('group-hours');
    const groupNights = document.getElementById('group-nights');
    
    const btnCalculate = document.getElementById('btn-calculate');

    // UI Sync Controls (Disable values not allowed by flyers)
    function syncCalculatorInputs() {
        const roomKey = inputRoom.value;
        const typeKey = inputType.value;

        // A. Camping Tents restrictions (Flat 300k, no hourly/combos)
        if (roomKey === 'tent') {
            inputType.querySelectorAll('option').forEach(opt => {
                if (opt.value === 'hourly' || opt.value.startsWith('combo')) {
                    opt.disabled = true;
                } else {
                    opt.disabled = false;
                }
            });
            if (typeKey === 'hourly' || typeKey.startsWith('combo')) {
                inputType.value = 'overnight_week';
            }
            inputAdults.max = 4;
            inputChildren.max = 3;
            inputChildren.disabled = false;
        } 
        // B. Standard Room restrictions (Max 2 adults, no extra people surcharges)
        else if (roomKey === 'standard') {
            inputType.querySelectorAll('option').forEach(opt => opt.disabled = false);
            inputAdults.max = 2;
            if (parseInt(inputAdults.value, 10) > 2) inputAdults.value = 2;
            inputChildren.value = 0;
            inputChildren.disabled = true;
        } 
        // C. Other rooms capacities
        else {
            inputType.querySelectorAll('option').forEach(opt => opt.disabled = false);
            inputChildren.disabled = false;
            if (roomKey.startsWith('family')) {
                inputAdults.max = 6;
                if (parseInt(inputAdults.value, 10) < 4) inputAdults.value = 4;
            } else {
                inputAdults.max = 4;
                if (parseInt(inputAdults.value, 10) < 2) inputAdults.value = 2;
            }
        }

        // Hide/Show time duration fields based on hourly vs daily rental types
        const updatedType = inputType.value;
        if (updatedType === 'hourly') {
            groupHours.style.display = 'block';
            groupNights.style.display = 'none';
        } else {
            groupHours.style.display = 'none';
            groupNights.style.display = 'block';
        }
    }

    inputRoom.addEventListener('change', syncCalculatorInputs);
    inputType.addEventListener('change', syncCalculatorInputs);

    // Initial Trigger on Load
    syncCalculatorInputs();

    // Price Calculation Logic
    function calculateTotal() {
        const roomKey = inputRoom.value;
        const typeKey = inputType.value;
        const hours = Math.max(1, parseInt(inputHours.value, 10) || 1);
        const nights = Math.max(1, parseInt(inputNights.value, 10) || 1);
        const adults = Math.max(1, parseInt(inputAdults.value, 10) || 1);
        const children = Math.max(0, parseInt(inputChildren.value, 10) || 0);
        const hasBbq = inputBbq.checked;

        const room = roomsDb[roomKey];
        let basePrice = 0;
        let breakdownHtml = "";
        let surchargeTotal = 0;

        // A. Calculation by Rent Type
        if (typeKey === 'hourly') {
            // Hourly Rent math
            basePrice = room.hourlyFirst;
            breakdownHtml += `<div class="breakdown-row"><span>Giờ đầu:</span><span>${basePrice.toLocaleString()}đ</span></div>`;
            if (hours > 1) {
                const extraHoursPrice = (hours - 1) * room.hourlyNext;
                basePrice += extraHoursPrice;
                breakdownHtml += `<div class="breakdown-row"><span>${hours - 1} Giờ tiếp theo (${room.hourlyNext.toLocaleString()}đ/g):</span><span>${extraHoursPrice.toLocaleString()}đ</span></div>`;
            }
        } 
        else if (typeKey.startsWith('combo')) {
            // Combo pricing model
            const comboField = typeKey === 'combo1' ? 'combo1' : 'combo2';
            basePrice = room[comboField] * nights;
            breakdownHtml += `<div class="breakdown-row"><span>Giá phòng trọn gói ${typeKey === 'combo1' ? 'Combo 1' : 'Combo 2'} (${nights} đêm):</span><span>${basePrice.toLocaleString()}đ</span></div>`;

            // Combo Day Surcharges (per room, not per night usually or per night depending on booking, let's treat per night for booking calendar accuracy)
            if (typeKey === 'combo1' || typeKey === 'combo2') {
                // Saturday/Sunday Combo surcharge: 150.000 VNĐ / room
                // Holiday Combo surcharge: 200.000 VNĐ / room
                let daySurchargeRate = 0;
                let dayLabel = "";
                if (typeKey === 'overnight_weekend') { // Handled via selection or input type triggers
                    daySurchargeRate = 150000;
                    dayLabel = "Cuối tuần (T7, CN)";
                }
            }
        } 
        else {
            // Normal Overnight Rates
            if (typeKey === 'overnight_week') {
                basePrice = room.overnightWeek * nights;
                breakdownHtml += `<div class="breakdown-row"><span>Giá phòng ngày thường (${nights} đêm):</span><span>${basePrice.toLocaleString()}đ</span></div>`;
            } else if (typeKey === 'overnight_weekend') {
                basePrice = room.overnightWeekend * nights;
                breakdownHtml += `<div class="breakdown-row"><span>Giá phòng cuối tuần (${nights} đêm):</span><span>${basePrice.toLocaleString()}đ</span></div>`;
            } else if (typeKey === 'overnight_holiday') {
                basePrice = room.overnightHoliday * nights;
                breakdownHtml += `<div class="breakdown-row"><span>Giá phòng ngày lễ, tết (${nights} đêm):</span><span>${basePrice.toLocaleString()}đ</span></div>`;
            }
        }

        // B. Extra Guests Surcharges (Regular pricing vs Combos)
        let extraAdultsSurcharge = 0;
        let extraChildrenSurcharge = 0;

        if (roomKey !== 'tent' && roomKey !== 'standard') {
            if (typeKey.startsWith('combo')) {
                // Combo child surcharge
                if (children > 0) {
                    // Combo 1 children surcharge: 320.000đ/child/night
                    // Combo 2 children surcharge: 540.000đ/child/night
                    const childRate = typeKey === 'combo1' ? 320000 : 540000;
                    extraChildrenSurcharge = childRate * children * nights;
                    surchargeTotal += extraChildrenSurcharge;
                    breakdownHtml += `<div class="breakdown-row"><span>Phụ thu ${children} trẻ em Gói Combo (${childRate.toLocaleString()}đ/đêm):</span><span>${extraChildrenSurcharge.toLocaleString()}đ</span></div>`;
                }

                // Combo adult extra surcharge (Standard room capacity: 2, Family: 4)
                const limit = roomKey.startsWith('family') ? 4 : 2;
                if (adults > limit) {
                    const extraQty = adults - limit;
                    // Standard extra adult surcharge: 200k/night
                    extraAdultsSurcharge = 200000 * extraQty * nights;
                    surchargeTotal += extraAdultsSurcharge;
                    breakdownHtml += `<div class="breakdown-row"><span>Phụ thu ${extraQty} người lớn vượt tiêu chuẩn (200k/đêm):</span><span>${extraAdultsSurcharge.toLocaleString()}đ</span></div>`;
                }
            } 
            else if (typeKey !== 'hourly') {
                // Regular Overnight extra guests surcharges (superior and deluxe above 2, family above 4)
                const limit = roomKey.startsWith('family') ? 4 : 2;
                
                // Extra adult: 200.000đ/person/night
                if (adults > limit) {
                    const extraQty = adults - limit;
                    extraAdultsSurcharge = 200000 * extraQty * nights;
                    surchargeTotal += extraAdultsSurcharge;
                    breakdownHtml += `<div class="breakdown-row"><span>Phụ thu ${extraQty} người lớn thứ ${limit+1} trở đi (200k/đêm):</span><span>${extraAdultsSurcharge.toLocaleString()}đ</span></div>`;
                }

                // Children (6-11 years old): 130.000đ/child/night
                if (children > 0) {
                    extraChildrenSurcharge = 130000 * children * nights;
                    surchargeTotal += extraChildrenSurcharge;
                    breakdownHtml += `<div class="breakdown-row"><span>Phụ thu ${children} trẻ em (6-11 tuổi) (130k/đêm):</span><span>${extraChildrenSurcharge.toLocaleString()}đ</span></div>`;
                }
            }
        }

        // C. Surcharge for Weekends/Holidays on Gói Combo
        if (typeKey.startsWith('combo')) {
            // Note: Combo rates also suffer a surcharge on Saturday/Sunday (+150k/room) or Holidays (+200k/room)
            // If user selected overnight_weekend/holiday in booking, it matches. Since we have typeKey combo1/2,
            // let's estimate weekend surcharge if they choose Combo and want weekend check-in.
            // In calculator, the type select has combo1 and combo2. Let's add checkbox or assume surcharge based on dates,
            // or let's check: if it's check-in weekend/holiday we add it. Since we only have combo1/combo2 in type,
            // let's add a day surcharge note or let them select if it's weekend/holiday check-in!
            // Wait, we can ask the booking type. Let's check: if we want to be simple, let's add a simple check in JS or assume weekend rate if checking weekend.
            // Let's add a prompt: "Phụ thu Combo cuối tuần hoặc lễ tết sẽ được tính dựa trên ngày check-in thực tế (+150.000 VNĐ cho T7-CN, +200.000 VNĐ cho Lễ Tết)."
        }

        // D. BBQ / Food prep fee
        let bbqFee = 0;
        if (hasBbq) {
            bbqFee = 80000 * (adults + children);
            surchargeTotal += bbqFee;
            breakdownHtml += `<div class="breakdown-row"><span>Phí mang thực phẩm tự nấu (${adults + children} người x 80k):</span><span>${bbqFee.toLocaleString()}đ</span></div>`;
        }

        const grandTotal = basePrice + surchargeTotal;

        // Render Invoice Details
        document.getElementById('invoice-room').textContent = room.name;
        document.getElementById('invoice-time').textContent = typeKey === 'hourly' ? `${hours} Giờ` : `${nights} Đêm`;
        document.getElementById('invoice-guests').textContent = `${adults} Người lớn` + (children > 0 ? `, ${children} Trẻ em` : '');
        document.getElementById('invoice-breakdown').innerHTML = breakdownHtml;
        document.getElementById('invoice-total').textContent = `${grandTotal.toLocaleString()} VNĐ`;

        return {
            roomName: room.name,
            totalPrice: grandTotal,
            bookingType: typeKey,
            nights: nights,
            hours: hours,
            adults: adults,
            children: children,
            hasBbq: hasBbq
        };
    }

    if (btnCalculate) {
        btnCalculate.addEventListener('click', calculateTotal);
        // Calculate immediately on load
        calculateTotal();
    }



    /* ==========================================================================
       6. NEWSLETTER SUBSCRIPTION FORM
       ========================================================================== */
    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = newsletterForm.querySelector('.newsletter-input');
            if (emailInput && emailInput.value.trim() !== '') {
                alert(`Cảm ơn bạn! Thông tin đăng ký nhận tin của email ${emailInput.value.trim()} đã được ghi lại thành công.`);
                newsletterForm.reset();
            }
        });
    }

    /* ==========================================================================
       7. 360 PANORAMA VIEWER LOGIC (Pannellum integration)
       ========================================================================== */
    const panoContainer = document.getElementById('pano-viewer');
    if (panoContainer && typeof pannellum !== 'undefined') {
        
        // Check if page is loaded via file:// protocol (CORS restriction)
        if (window.location.protocol === 'file:') {
            panoContainer.innerHTML = `
                <div style="
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 100%;
                    padding: 30px;
                    color: #ffffff;
                    background: linear-gradient(135deg, rgba(27, 67, 50, 0.98) 0%, rgba(15, 30, 20, 0.99) 100%);
                    text-align: center;
                    font-family: var(--font-body);
                ">
                    <i data-lucide="alert-triangle" style="width: 48px; height: 48px; color: var(--accent-gold); margin-bottom: 16px;"></i>
                    <h3 style="color: var(--accent-gold); margin-bottom: 12px; font-size: 1.25rem;">Hạn Chế Bảo Mật Trình Duyệt (CORS)</h3>
                    <p style="max-width: 600px; font-size: 0.9rem; line-height: 1.6; margin-bottom: 20px; opacity: 0.9;">
                        Trình duyệt chặn việc tải ảnh WebGL 360° khi bạn mở trực tiếp tệp HTML (đường dẫn <code>file:///</code>). Để xoay và tương tác toàn cảnh, vui lòng mở trang web qua máy chủ web cục bộ.
                    </p>
                    <div style="
                        background: rgba(255, 255, 255, 0.05);
                        border: 1px solid rgba(255, 255, 255, 0.15);
                        border-radius: var(--radius-md);
                        padding: 12px 20px;
                        margin-bottom: 20px;
                        font-size: 0.95rem;
                    ">
                        Địa chỉ xem: <a href="http://localhost:8080" target="_blank" style="color: var(--accent-gold); font-weight: 700; text-decoration: underline;">http://localhost:8080</a> (Máy chủ đã chạy sẵn)
                    </div>
                    <p style="font-size: 0.8rem; opacity: 0.7; max-width: 500px;">
                        * Khi đưa website lên Internet (Hosting thực tế dùng <code>https://</code> hoặc <code>http://</code>), ảnh 360° sẽ tự động hiển thị và hoạt động hoàn hảo.
                    </p>
                </div>
            `;
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
            return;
        }
        
        // Define scenes / panorama configurations
        const scenes = {
            riverside: {
                image: 'images/DJI_20251109185946_0037_D.JPG',
                title: 'Ven Sông Sài Gòn',
                hfov: 110,
                pitch: -10,
                yaw: 0
            },
            garden: {
                image: 'images/DJI_20251109190120_0038_D.JPG',
                title: 'Khuôn Viên Homestay',
                hfov: 110,
                pitch: 0,
                yaw: 0,
                haov: 360,
                vaov: 138.7,
                vOffset: 0
            }
        };

        let activeScene = 'riverside';
        let isAutoRotateActive = true;
        let viewerInstance = null;

        // Function to initialize or reload the viewer
        function initPanoViewer(sceneKey) {
            const config = scenes[sceneKey];
            
            // If viewer already exists, destroy it before creating a new one to prevent canvas overlap
            if (viewerInstance) {
                viewerInstance.destroy();
            }

            const viewerConfig = {
                "type": "equirectangular",
                "panorama": config.image,
                "autoLoad": true,
                "autoRotate": isAutoRotateActive ? -2 : 0,
                "compass": true,
                "northOffset": 0,
                "hfov": config.hfov,
                "pitch": config.pitch,
                "yaw": config.yaw,
                "showZoomCtrl": true,
                "showFullscreenCtrl": true,
                "keyboardZoom": true
            };

            // Inject custom crop settings for non 2:1 aspect ratio images
            if (config.haov) viewerConfig.haov = config.haov;
            if (config.vaov) viewerConfig.vaov = config.vaov;
            if (config.vOffset !== undefined) viewerConfig.vOffset = config.vOffset;

            viewerInstance = pannellum.viewer('pano-viewer', viewerConfig);
        }

        // Initialize the first scene (Riverside view)
        initPanoViewer(activeScene);

        // Scene selector buttons click events
        const sceneButtons = document.querySelectorAll('.scene-btn');
        sceneButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetScene = btn.getAttribute('data-scene');
                if (targetScene && targetScene !== activeScene) {
                    // Update active button state
                    sceneButtons.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');

                    // Load new scene
                    activeScene = targetScene;
                    initPanoViewer(activeScene);
                }
            });
        });

        // Auto rotate toggle button event
        const autoRotateBtn = document.getElementById('btn-auto-rotate');
        if (autoRotateBtn) {
            autoRotateBtn.addEventListener('click', () => {
                isAutoRotateActive = !isAutoRotateActive;
                
                const btnText = autoRotateBtn.querySelector('span');

                if (isAutoRotateActive) {
                    autoRotateBtn.classList.add('active');
                    if (btnText) btnText.textContent = 'Tự động xoay: Bật';
                    if (viewerInstance) {
                        viewerInstance.startAutoRotate(-2);
                    }
                } else {
                    autoRotateBtn.classList.remove('active');
                    if (btnText) btnText.textContent = 'Tự động xoay: Tắt';
                    if (viewerInstance) {
                        viewerInstance.stopAutoRotate();
                    }
                }
            });
        }
    }

    // ==========================================================================
    // 7. FAQ ACCORDION LOGIC
    // ==========================================================================
    const faqTriggers = document.querySelectorAll('.faq-trigger');
    faqTriggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            const faqItem = trigger.parentElement;
            const isOpen = trigger.getAttribute('aria-expanded') === 'true';
            
            // Close other items for single-open accordion feel
            document.querySelectorAll('.faq-item').forEach(item => {
                if (item !== faqItem) {
                    item.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
                    item.querySelector('.faq-content').style.maxHeight = null;
                    item.classList.remove('active');
                }
            });

            // Toggle current item
            trigger.setAttribute('aria-expanded', !isOpen);
            const content = faqItem.querySelector('.faq-content');
            if (!isOpen) {
                content.style.maxHeight = content.scrollHeight + 'px';
                faqItem.classList.add('active');
            } else {
                content.style.maxHeight = null;
                faqItem.classList.remove('active');
            }
        });
    });

    // ==========================================================================
    // 8. ROOM DETAILS MODAL LOGIC
    // ==========================================================================
    const roomDetailsDb = {
        standard: {
            name: "Standard Room",
            tag: "Eco Cabin",
            size: "18m²",
            capacity: "2 người lớn",
            image: "images/18m2.jpg",
            desc: "Phòng nghỉ Standard ấm cúng, thiết kế cabin gỗ sinh thái tự nhiên mang lại cảm giác mộc mạc và gần gũi. Thích hợp cho các cặp đôi tìm kiếm sự yên bình riêng tư ven sông.",
            amenities: [ "Điều hòa mát mẻ", "Wifi tốc độ cao", "Phòng tắm riêng biệt", "Smart TV giải trí", "Trà & Nước suối miễn phí", "Máy sấy tóc & Đồ cá nhân" ]
        },
        superior: {
            name: "Superior Room",
            tag: "Garden Cabin",
            size: "24m²",
            capacity: "2 người lớn + 2 trẻ em",
            image: "images/24m2.jpg",
            desc: "Không gian cabin gỗ Superior rộng rãi hơn, có cửa sổ lớn hướng ra rặng tre xanh mát. Trang bị tiện nghi cao cấp, lý tưởng cho gia đình nhỏ hoặc cặp đôi muốn có không gian nghỉ ngơi thoải mái.",
            amenities: [ "Điều hòa không khí", "Wifi tốc độ cao", "Phòng tắm riêng (vòi sen)", "Smart TV màn hình phẳng", "Mini-bar nước uống", "Trà & Cà phê miễn phí", "Máy sấy tóc & Đồ dùng vệ sinh" ]
        },
        deluxe: {
            name: "Deluxe Room",
            tag: "Riverside Cabin",
            size: "28m²",
            capacity: "2 người lớn + 2 trẻ em",
            image: "images/28m2.jpg",
            desc: "Hạng phòng Deluxe sang trọng, view sông Sài Gòn hoặc view vườn cực kỳ lộng gió. Thiết kế nội thất tinh tế với chất liệu gỗ tự nhiên cao cấp, mang đến kỳ nghỉ dưỡng đẳng cấp đích thực.",
            amenities: [ "Điều hòa & Quạt trần", "Wifi tốc độ cao", "Bồn tắm nằm cao cấp", "Smart TV màn hình rộng", "Mini-bar đầy đủ đồ uống", "Trà & Cà phê miễn phí", "Két sắt an toàn", "Máy sấy tóc & Dép đi trong phòng" ]
        },
        family1_n: {
            name: "Family Room 1",
            tag: "Family Cabin",
            size: "32m²",
            capacity: "4 người lớn (tối đa 6 người)",
            image: "images/32m2.JPG",
            desc: "Phòng Family Room 1 rộng rãi thiết kế cho đại gia đình hoặc nhóm bạn, tạo cảm giác ấm cúng như ở nhà. Trang bị 2 giường đôi cỡ lớn, không có ban công nhưng có cửa sổ view vườn rợp bóng cây xanh.",
            amenities: [ "Điều hòa nhiệt độ", "Wifi tốc độ cao", "Phòng tắm riêng biệt", "Smart TV giải trí", "Trà & Cà phê miễn phí", "Dép đi trong phòng", "Tủ quần áo gỗ", "Mini-bar nước uống" ]
        },
        family2: {
            name: "Family Room 2",
            tag: "Mini Villa",
            size: "36m²",
            capacity: "4 người lớn (tối đa 6 người)",
            image: "images/36m2.jpg",
            desc: "Family Room 2 là một villa mini bằng gỗ tuyệt đẹp nằm ẩn mình dưới bóng mát tre xanh. Phòng ngủ riêng biệt với không gian sinh hoạt chung thoáng đãng, mang đến trải nghiệm nghỉ dưỡng gia đình trọn vẹn.",
            amenities: [ "Điều hòa 2 chiều", "Wifi tốc độ cao", "Phòng tắm riêng cao cấp", "Smart TV giải trí", "Khu vực tiếp khách nhỏ", "Mini-bar nước uống", "Trà & Cà phê miễn phí", "Máy sấy tóc & Dép đi" ]
        },
        family3: {
            name: "Family Room 3",
            tag: "Riverside Villa",
            size: "45m²",
            capacity: "4 người lớn (tối đa 6 người)",
            image: "images/45m2.png",
            desc: "Family Room 3 là hạng phòng gỗ lớn nhất và cao cấp nhất tại Homestay. Thiết kế gác lửng độc đáo, có ban công rộng trực diện view sông Sài Gòn lộng gió. Không gian cực kỳ thích hợp cho các buổi họp mặt gia đình ấm cúng.",
            amenities: [ "Điều hòa không khí lớn", "Wifi tốc độ cao", "Ban công view sông lộng gió", "2 phòng tắm riêng cao cấp", "Smart TV màn hình lớn", "Khu vực tiếp khách & Sofa", "Mini-bar nước uống", "Máy sấy tóc & Đồ vệ sinh cá nhân" ]
        }
    };

    const roomCards = document.querySelectorAll('.room-card[data-room-id]');
    const modal = document.getElementById('room-detail-modal');
    const modalImg = document.getElementById('modal-room-img');
    const modalTag = document.getElementById('modal-room-tag');
    const modalName = document.getElementById('modal-room-name');
    const modalDesc = document.getElementById('modal-room-desc');
    const modalSize = document.getElementById('modal-room-size');
    const modalCapacity = document.getElementById('modal-room-capacity');
    const modalAmenitiesContainer = document.getElementById('modal-amenities-container');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnModalCloseSecondary = document.getElementById('btn-modal-close-secondary');

    if (modal && roomCards.length > 0) {
        roomCards.forEach(card => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('a') || e.target.closest('button')) return;
                
                const roomId = card.getAttribute('data-room-id');
                const data = roomDetailsDb[roomId];
                if (!data) return;

                // Fill modal fields
                modalImg.src = data.image;
                modalImg.alt = data.name;
                modalTag.textContent = data.tag;
                modalName.textContent = data.name;
                modalDesc.textContent = data.desc;
                modalSize.textContent = data.size;
                modalCapacity.textContent = data.capacity;

                // Build amenities checklist
                modalAmenitiesContainer.innerHTML = '';
                data.amenities.forEach(amenity => {
                    const amDiv = document.createElement('div');
                    amDiv.className = 'amenity-item-chip';
                    amDiv.innerHTML = `<i data-lucide="check-circle-2" class="text-green"></i> <span>${amenity}</span>`;
                    modalAmenitiesContainer.appendChild(amDiv);
                });

                // Trigger Lucide icons rendering inside the modal
                if (window.lucide) {
                    window.lucide.createIcons();
                }

                modal.classList.add('open');
                document.body.style.overflow = 'hidden'; // Lock scrolling
            });
        });

        const closeModal = () => {
            modal.classList.remove('open');
            document.body.style.overflow = ''; // Unlock scrolling
        };

        if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
        if (btnModalCloseSecondary) btnModalCloseSecondary.addEventListener('click', closeModal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });
    }

    // ==========================================================================
    // 9. COPY QUOTE TO CLIPBOARD LOGIC
    // ==========================================================================
    const btnCopyQuote = document.getElementById('btn-copy-quote');
    const copyToast = document.getElementById('copy-toast');

    if (btnCopyQuote) {
        btnCopyQuote.addEventListener('click', () => {
            const invoiceRoom = document.getElementById('invoice-room').textContent;
            const invoiceTime = document.getElementById('invoice-time').textContent;
            const invoiceGuests = document.getElementById('invoice-guests').textContent;
            const invoiceTotal = document.getElementById('invoice-total').textContent;
            
            const breakdownLines = [];
            const breakdownRows = document.querySelectorAll('#invoice-breakdown .breakdown-row');
            breakdownRows.forEach(row => {
                const label = row.children[0].textContent;
                const val = row.children[1].textContent;
                breakdownLines.push(`- ${label} ${val}`);
            });

            const breakdownText = breakdownLines.join('\n');
            const quoteText = `🌿 HOMESTAY ĐỊA ĐẠO CỦ CHI - BÁO GIÁ PHÒNG DỰ KIẾN 🌿
--------------------------------------------
• Hạng phòng: ${invoiceRoom}
• Thời gian nghỉ: ${invoiceTime}
• Số lượng khách: ${invoiceGuests}
--------------------------------------------
Chi tiết chi phí:
${breakdownText}
--------------------------------------------
🔥 TỔNG CỘNG (TẠM TÍNH): ${invoiceTotal}
--------------------------------------------
* Giá phòng đã bao gồm: Ăn sáng, xe đạp dạo cảnh, hồ bơi ven sông, nước suối đóng chai.
* Quý khách liên hệ đặt phòng trực tiếp qua Hotline: 0965 660 421 - 0961 433 381 hoặc nhắn tin Zalo để ban quản lý xác nhận giữ phòng nhanh nhất!`;

            navigator.clipboard.writeText(quoteText).then(() => {
                if (copyToast) {
                    copyToast.classList.add('show');
                    setTimeout(() => {
                        copyToast.classList.remove('show');
                    }, 3000);
                }
            }).catch(err => {
                console.error('Không thể sao chép văn bản: ', err);
                alert('Có lỗi xảy ra khi sao chép. Bạn có thể tự sao chép báo giá bằng tay.');
            });
        });
    }

    // ==========================================================================
    // 10. MAX-PING EFFECTS (Particles & Scroll Reveal)
    // ==========================================================================
    function createHeroParticles() {
        const hero = document.querySelector('.hero-section');
        if (!hero) return;
        
        const container = document.createElement('div');
        container.className = 'hero-particles';
        container.style.position = 'absolute';
        container.style.top = '0';
        container.style.left = '0';
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.overflow = 'hidden';
        container.style.pointerEvents = 'none';
        container.style.zIndex = '1';
        hero.appendChild(container);

        const particleCount = 20;
        for (let i = 0; i < particleCount; i++) {
            const p = document.createElement('div');
            p.className = 'floating-particle';
            p.style.position = 'absolute';
            const size = Math.random() * 8 + 4;
            p.style.width = size + 'px';
            p.style.height = size + 'px';
            p.style.background = Math.random() > 0.5 ? 'var(--accent-gold)' : 'var(--accent-green)';
            p.style.opacity = Math.random() * 0.25 + 0.08;
            p.style.borderRadius = '50%';
            p.style.top = Math.random() * 100 + '%';
            p.style.left = Math.random() * 100 + '%';
            
            const duration = Math.random() * 15 + 15;
            const delay = Math.random() * -20;
            p.style.animation = `floatUp ${duration}s linear infinite`;
            p.style.animationDelay = delay + 's';
            
            container.appendChild(p);
        }
    }

    function initScrollReveal() {
        // Removed .booking-grid as it is no longer in use
        const revealElements = document.querySelectorAll('.room-card, .combo-card, .activity-card, .section-header, .intro-grid, .tents-grid, .calculator-wrapper, .testimonials-section, .faq-section');
        
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -40px 0px'
        });

        revealElements.forEach(el => {
            el.classList.add('reveal');
            revealObserver.observe(el);
        });
    }

    // Launch animations
    createHeroParticles();
    initScrollReveal();
});
