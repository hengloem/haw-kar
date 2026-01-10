// ===== WEB APP CONFIG =====
const APP_SCRIPT_ID = 'AKfycbxRO12Dz9ET6u6BxifEOy6_6NzpOpjSSNdT07E-fQSmRzljYV29HEZyZ_ZUc9IdHM_n';
const APP_SCRIPT_URL = `https://script.google.com/macros/s/${APP_SCRIPT_ID}/exec`;

// Prevent Google from indexing guest URLs accidentally
if (window.location.search.includes('guest=')) {
    const meta = document.createElement('meta');
    meta.name = "robots";
    meta.content = "noindex, follow";
    document.head.appendChild(meta);
}

// Music Toggled
const toggleBtn = document.getElementById('musicToggle');
const music = document.getElementById('bgMusic');

toggleBtn.addEventListener('click', () => {
    if (music.paused) {
        music.play();
        toggleBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
    } else {
        music.pause();
        toggleBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
    }
});

function setMusicPlayer() {
    const music = document.getElementById('bgMusic');
    let started = false;

    music.volume = 0;
    music.muted = true;

    const startMusic = () => {
        if (started) return;
        started = true;

        music.muted = false;
        music.play().catch(() => { });

        let volume = 0;
        const targetVolume = 0.25;
        const fadeInterval = setInterval(() => {
            volume += 0.02;
            if (volume >= targetVolume) {
                music.volume = targetVolume;
                clearInterval(fadeInterval);
            } else {
                music.volume = volume;
            }
        }, 100);
    };

    // Start music on first user interaction
    ['click', 'touchstart', 'keydown'].forEach(event => {
        document.addEventListener(event, startMusic, { once: true });
    });
}

// Create floating hearts
function createFloatingHearts() {
    const container = document.getElementById('floatingHearts');
    const heartIcons = ['🎉', '❤️', '🎊', '💖', '🎈', '💕', '💘', '💍', '💯'];

    const heartCount = Math.min(25, Math.floor(window.innerWidth / 25));

    for (let i = 0; i < heartCount; i++) {
        const heart = document.createElement('div');
        heart.className = 'heart';
        heart.innerHTML = heartIcons[Math.floor(Math.random() * heartIcons.length)];

        const size = Math.random() * 22 + 14;
        const left = Math.random() * 100;
        const delay = Math.random() * 15;
        const duration = Math.random() * 15 + 18;
        const drift = Math.random() * 120 - 60;
        const blur = Math.random() * 2;
        const opacity = Math.random() * 0.4 + 0.4;

        heart.style.fontSize = `${size}px`;
        heart.style.left = `${left}%`;
        heart.style.animationDelay = `${delay}s`;
        heart.style.animationDuration = `${duration}s`;
        heart.style.setProperty('--drift', `${drift}px`);
        heart.style.filter = `blur(${blur}px)`;
        heart.style.opacity = opacity;

        container.appendChild(heart);
    }
}


// Khmer digit map
const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

function toKhmerNumber(num) {
    return num
        .toString()
        .padStart(2, '0')
        .split('')
        .map(d => KHMER_DIGITS[d])
        .join('');
}

// Countdown Timer
function updateCountdown() {
    const engagementDate = new Date('March 1, 2026 16:00:00').getTime();

    // Cache DOM elements (performance best practice)
    const countdownEl = document.getElementById('countdown');
    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minutesEl = document.getElementById('minutes');
    const secondsEl = document.getElementById('seconds');

    // Apply font ONCE (not every second)
    countdownEl.style.fontFamily = '"Khmer OS Muol Pali"';

    function update() {
        const now = Date.now();
        const distance = engagementDate - now;

        if (distance <= 0) {
            countdownEl.innerHTML = `
                <div class="celebration-popover">
                    🎉 ពិធីអបអរសាទរចាប់ផ្តើម! 🎉
                </div>
            `;

            clearInterval(timer);
            setTimeout(() => {
                const pop = document.querySelector('.celebration-popover');
                if (pop) {
                    pop.classList.add('hide');
                }
            }, 5000);

            return;
        }

        const days = Math.floor(distance / 86400000);
        const hours = Math.floor((distance % 86400000) / 3600000);
        const minutes = Math.floor((distance % 3600000) / 60000);
        const seconds = Math.floor((distance % 60000) / 1000);

        daysEl.textContent = toKhmerNumber(days);
        hoursEl.textContent = toKhmerNumber(hours);
        minutesEl.textContent = toKhmerNumber(minutes);
        secondsEl.textContent = toKhmerNumber(seconds);
    }

    update();
    const timer = setInterval(update, 1000);
}

// Switching KHQR
const toggle = document.getElementById("currencyToggle");
const indicator = document.getElementById("toggleIndicator");
const image = document.getElementById("khqrImage");
const buttons = toggle.querySelectorAll(".khqr-btn");

const qrImages = {
    usd: "assets/images/usd.png",
    khr: "assets/images/riel.png"
};

toggle.addEventListener("click", (e) => {
    if (!e.target.dataset.currency) return;

    const currency = e.target.dataset.currency;

    // Move slider
    indicator.style.left = currency === "usd" ? "4px" : "50%";

    // Active state
    buttons.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.currency === currency);
    });

    // Swap image
    image.src = qrImages[currency];
});

// Bottom Navigation
function setupBottomNav() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('section');

    function updateActiveNav() {
        let currentSectionId = null;
        const viewportMiddle = window.innerHeight / 2;

        sections.forEach(section => {
            const rect = section.getBoundingClientRect();

            if (rect.top <= viewportMiddle && rect.bottom >= viewportMiddle) {
                currentSectionId = section.id;
            }
        });

        navItems.forEach(item => {
            item.classList.toggle(
                'active',
                item.getAttribute('href') === `#${currentSectionId}`
            );
        });
    }

    // Scroll listener
    window.addEventListener('scroll', updateActiveNav, { passive: true });

    // Click handling
    navItems.forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();

            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            if (!targetSection) return;

            window.scrollTo({
                top: targetSection.offsetTop - 20,
                behavior: 'smooth'
            });

            // Temporary active state (feels instant)
            navItems.forEach(nav =>
                nav.classList.toggle('active', nav === this)
            );
        });
    });

    updateActiveNav();
}

// Touch-friendly improvements
function enhanceTouchExperience() {
    document.querySelectorAll('button, .map-button').forEach(button => {
        button.addEventListener('touchstart', function () {
            this.classList.add('active');
        }, { passive: true });

        button.addEventListener('touchend', function () {
            this.classList.remove('active');
        }, { passive: true });
    });

    document.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('focus', function () {
            setTimeout(() => {
                this.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        });
    });
}

// Add To Calendar
document.getElementById('addToCalendarBtn').addEventListener('click', function () {
    console.log("click")
    const title = encodeURIComponent('សិរីមង្គលពិធីភ្ជាប់ពាក្យ លឹម ហេង & រី គឹមលី');
    const details = encodeURIComponent(
        'ពិធីសិរីមង្គលភ្ជាប់ពាក្យ\n\n' +
        'ទីតាំង៖ ភូមិអន្លង់ពីរ ឃុំត្រពាំងធ ស្រុកប្រាសាទបាគង ខេត្តសៀមរាប'
    );
    const location = encodeURIComponent(
        'ផ្ទះពុកក្មេក បាគង សៀមរាប, 825P+M7, Prasat Bakong, Cambodia'
    );

    // March 1, 2026 | 08:00–11:00 (Cambodia UTC+7)
    const start = '20260301T010000Z'; // 08:00 AM GMT+7
    const end = '20260301T040000Z'; // 11:00 AM GMT+7

    const googleCalendarUrl =
        `https://www.google.com/calendar/render?action=TEMPLATE` +
        `&text=${title}` +
        `&details=${details}` +
        `&location=${location}` +
        `&dates=${start}/${end}`;

    window.open(googleCalendarUrl, '_blank');
});

// Apply Scroll Up or Down
const scrollBtn = document.getElementById('scrollToggleBtn');
const scrollIcon = document.getElementById('scrollIcon');

let isScrollDown = true;

// Detect scroll position
window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    // Near bottom → switch to UP
    if (scrollTop > maxScroll * 0.4) {
        isScrollDown = false;
        scrollIcon.className = 'fa-solid fa-arrow-up';
    }
    // Near top → switch to DOWN
    else {
        isScrollDown = true;
        scrollIcon.className = 'fa-solid fa-arrow-down';
    }
});

// Button click behavior
scrollBtn.addEventListener('click', () => {
    if (isScrollDown) {
        window.scrollBy({
            top: window.innerHeight,
            behavior: 'smooth'
        });
    } else {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }
});

// Get guest ID from URL
function getGuestId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('gid');
}

const GUEST_ID = getGuestId();

// JSONP helper
function jsonp(url, params, callback) {
    const callbackName = 'jsonp_callback_' + Math.round(100000 * Math.random());
    window[callbackName] = function (data) {
        delete window[callbackName];
        document.body.removeChild(script);
        callback(data);
    };

    const script = document.createElement('script');
    const queryParams = new URLSearchParams({ ...params, callback: callbackName });
    script.src = url + '?' + queryParams.toString();
    document.body.appendChild(script);
}

// Update guest name dynamically
function showGuestName() {
    const guestTextEl = document.querySelector('.guest-text');
    if (!GUEST_ID || !guestTextEl) return;

    jsonp(APP_SCRIPT_URL, {
        type: 'get',
        gid: GUEST_ID
    }, function (data) {
        if (data.success && data.guest) {
            guestTextEl.textContent = `${data.guest.title} ${data.guest.name}`;
        } else {
            guestTextEl.textContent = 'ភ្ញៀវកិត្តិយស';
        }
    });
}

// Track invitation open
function trackOpen() {
    if (!GUEST_ID) return;

    fetch(APP_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            type: 'open',
            gid: GUEST_ID
        })
    }).catch(err => console.error('Error tracking open:', err));
}

// RSVP Form Submission
function setupRSVPForm() {
    const form = document.getElementById('rsvpForm');
    const attendanceRadios = document.querySelectorAll('input[name="attendance"]');
    const guestCountGroup = document.getElementById('guestCountGroup');
    const guestCountSelect = document.getElementById('guestCount');

    if (!form) return;

    // Show/hide guest count based on attendance
    attendanceRadios.forEach(radio => {
        radio.addEventListener('change', function () {
            if (this.value === 'no') {
                guestCountGroup.style.display = 'none';
                guestCountSelect.removeAttribute('required');
            } else {
                guestCountGroup.style.display = 'block';
                guestCountSelect.setAttribute('required', 'required');
            }
        });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        if (!GUEST_ID) {
            alert('Invalid invitation link.');
            return;
        }

        const formData = new FormData(form);
        const attendance = formData.get('attendance');
        const guestCount = attendance === 'yes' ? formData.get('guestCount') : '0';
        const message = formData.get('message') || '';

        // Prepare data for Apps Script
        const data = {
            type: 'rsvp',
            gid: GUEST_ID,
            rsvp: attendance,
            pax: guestCount,
            note: message
        };

        // Submit to Google Sheets via Apps Script
        fetch(APP_SCRIPT_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        })
            .then(res => res.json())
            .then(resp => {
                if (!resp.success) throw new Error(resp.error || 'Submission failed');

                // Show success message
                const successMessage = document.getElementById('successMessage');
                if (successMessage) {
                    successMessage.style.display = 'block';
                    successMessage.classList.add('show');
                } else {
                    alert('RSVP submitted!');
                }

                // Mark as submitted
                localStorage.setItem('rsvp_' + GUEST_ID, JSON.stringify({
                    attendance: attendance,
                    guestCount: guestCount,
                    message: message,
                    timestamp: new Date().toISOString()
                }));

                setTimeout(() => {
                    if (successMessage) {
                        successMessage.classList.remove('show');
                        successMessage.style.display = 'none';
                    }

                    // Show the submitted RSVP instead of form
                    showSubmittedRSVP(attendance, guestCount, message);
                }, 3000);
            })
            .catch(error => {
                console.error('Error:', error);
                alert('មានបញ្ហាក្នុងការផ្ញើទិន្នន័យ។ សូមព្យាយាមម្តងទៀត។');
            });
    });
}

// Check if user has already submitted RSVP
function checkExistingRSVP() {
    if (!GUEST_ID) return;

    // First check localStorage
    const localData = localStorage.getItem('rsvp_' + GUEST_ID);
    if (localData) {
        try {
            const rsvpData = JSON.parse(localData);
            showSubmittedRSVP(rsvpData.attendance, rsvpData.guestCount, rsvpData.message);
            return;
        } catch (e) {
            // Invalid data, clear it
            localStorage.removeItem('rsvp_' + GUEST_ID);
        }
    }

    // If not in localStorage, fetch from server
    jsonp(APP_SCRIPT_URL, {
        type: 'check_rsvp',
        gid: GUEST_ID
    }, function (data) {
        if (data.success && data.rsvp) {
            // User has already submitted
            showSubmittedRSVP(data.rsvp.attendance, data.rsvp.pax, data.rsvp.note);

            // Save to localStorage for faster future checks
            localStorage.setItem('rsvp_' + GUEST_ID, JSON.stringify({
                attendance: data.rsvp.attendance,
                guestCount: data.rsvp.pax,
                message: data.rsvp.note,
                timestamp: new Date().toISOString()
            }));
        }
    });
}

// Show submitted RSVP details
function showSubmittedRSVP(attendance, guestCount, message) {
    const form = document.getElementById('rsvpForm');
    if (!form) return;

    const attendanceText = attendance === 'yes' ? 'មក' : 'មិនមក';
    const guestText = attendance === 'yes' ? `ចំនួនភ្ញៀវ: ${guestCount} នាក់` : '';

    const submittedHTML = `
        <div class="submitted-rsvp" style="text-align: center; padding: 40px 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 15px; color: white;">
            <div style="font-size: 48px; margin-bottom: 20px;">✓</div>
            <h3 style="margin-bottom: 15px; font-size: 24px;">អរគុណសម្រាប់ការឆ្លើយតប!</h3>
            <div style="background: rgba(255,255,255,0.2); padding: 20px; border-radius: 10px; margin: 20px 0;">
                <p style="margin: 10px 0; font-size: 18px;"><strong>ការចូលរួម:</strong> ${attendanceText}</p>
                ${guestText ? `<p style="margin: 10px 0; font-size: 18px;"><strong>${guestText}</strong></p>` : ''}
                ${message ? `
                <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.3);">
                    <p style="margin: 5px 0; font-size: 14px; opacity: 0.9;">សារពីអ្នក:</p>
                    <p style="margin: 10px 0; font-size: 16px; font-style: italic;">"${message}"</p>
                </div>
                ` : ''}
            </div>
            <p style="margin-top: 20px; font-size: 14px; opacity: 0.9;">យើងរំពឹងថានឹងជួបអ្នកនៅក្នុងពិធីបុណ្យ!</p>
        </div>
    `;
    form.innerHTML = submittedHTML;
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function () {
    showGuestName();
    trackOpen();
    setMusicPlayer();
    createFloatingHearts();
    updateCountdown();
    setupBottomNav();
    setupRSVPForm();
    enhanceTouchExperience();
    setupRSVPForm();
    checkExistingRSVP();
});