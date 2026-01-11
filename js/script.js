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

        // Store form data for later use
        const formDataForSuccess = {
            attendance: attendance,
            guestCount: guestCount,
            message: message
        };

        // Disable submit button to prevent double submission
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.textContent : null;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'កំពុងផ្ញើ...';
        }

        // Submit to Google Sheets via Apps Script with no-cors
        fetch(APP_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors', // Keep no-cors mode
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        })
            .then(() => {
                // With no-cors, we can't read the response
                // So we assume success and show confirmation

                // Show success message
                const successMessage = document.getElementById('successMessage');
                if (successMessage) {
                    successMessage.style.display = 'block';
                    successMessage.classList.add('show');
                } else {
                    alert('RSVP submitted successfully!');
                }

                // Verify submission by checking with server after a delay
                setTimeout(() => {
                    verifyRSVPSubmission(GUEST_ID, formDataForSuccess);
                }, 1000);

                // Immediately show the submitted RSVP (optimistic update)
                setTimeout(() => {
                    if (successMessage) {
                        successMessage.classList.remove('show');
                        setTimeout(() => {
                            successMessage.style.display = 'none';
                        }, 300);
                    }

                    // Show the submitted RSVP instead of form
                    showSubmittedRSVP(attendance, guestCount, message);

                    // Remove view button if it exists
                    const viewBtn = document.getElementById('viewRsvpBtn');
                    if (viewBtn) viewBtn.remove();
                }, 3000);
            })
            .catch(error => {
                console.error('Error:', error);

                // Re-enable submit button
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalBtnText;
                }

                // Try alternative method if fetch fails
                alert('កំពុងព្យាយាមវិធីផ្សេងទៀត...');
                submitViaAlternativeMethod(data, formDataForSuccess);
            });
    });
}

// Check if user has already submitted RSVP
function checkExistingRSVP() {
    if (!GUEST_ID) return;
    jsonp(APP_SCRIPT_URL, {
        type: 'check_rsvp',
        gid: GUEST_ID
    }, function (data) {
        if (data.success && data.rsvp) {
            const form = document.getElementById('rsvpForm');
            const submittedSection = document.getElementById('submittedRSVP');

            if (form) form.style.display = 'none';

            if (submittedSection) {
                submittedSection.style.display = 'block';
            }
        }
    });
}

// ===== Function to get and display all RSVP messages from ALL guests =====
function getAllMessages() {
    const container = document.getElementById('messagesContainer');
    if (container) {
        container.innerHTML = `<div class="messages-header"> <p>មិនទាន់មានសារជូនពរ..!</p> </div>`;
    }

    // Fetch all messages from Google Sheets
    jsonp(APP_SCRIPT_URL, {
        type: 'get_all_messages'
    }, function (data) {
        if (data.success && data.messages) {
            displayAllMessages(data.messages);
        } else {
            console.error('Failed to fetch messages:', data.error);
            displayEmptyMessagesState();
        }
    });
}

// ===== Function to display all messages =====
function displayAllMessages(messages) {
    const container = document.getElementById('messagesContainer');
    if (!container) {
        console.error('Messages container not found');
        return;
    }

    container.innerHTML = '';

    if (!messages || messages.length === 0) {
        displayEmptyMessagesState();
        return;
    }

    // Wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'messages-wrapper';

    messages.forEach(message => {
        wrapper.appendChild(createMessageCard(message));
    });

    container.appendChild(wrapper);

    // Footer count
    const count = document.createElement('div');
    count.className = 'messages-count';
    count.textContent = `សារជូនពរសរុប ${messages.length} សារ`;
    container.appendChild(count);
}

// ===== Function to create a single message card =====
function createMessageCard(message) {
    const card = document.createElement('div');
    card.className = 'message-card';

    // Guest name
    let guestName = `${message.title} ${message.name}`;

    // Status text
    let statusText = 'មកចូលរួម';
    if (message.rsvp === 'no') {
        statusText = 'មិនមក';
    }

    // Date format
    let formattedDate = 'មិនមានកាលបរិច្ឆេទ';
    if (message.timestamp) {
        try {
            const d = new Date(message.timestamp);
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            let hours = d.getHours();
            const minutes = String(d.getMinutes()).padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12 || 12;

            formattedDate = `${day}-${month}-${year} | ${hours}:${minutes} ${ampm}`;
        } catch (e) { }
    }

    // Build card
    card.innerHTML = `
        <div class="message-top">
            <span class="message-name">${guestName}</span>
            <span class="message-status">${statusText}</span>
        </div>

        <div class="message-divider"></div>

        <div class="message-body">
            <p>"${message.note || 'មិនមានសារ'}"</p>
        </div>

        <div class="message-footer">
            <span class="message-date">${formattedDate}</span>
        </div>
    `;

    return card;
}

// ===== Function to show empty state =====
function displayEmptyMessagesState() {
    const container = document.getElementById('messagesContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="messages-header">
            <p>មិនទាន់មានសារជូនពរនៅឡើយ</p>
        </div>
    `;
}

// ===== Initialize and automatically load messages section =====
function initMessagesSection(options = {}) {
    const delay = typeof options.delay === 'number' ? options.delay : 600;

    let container = document.getElementById('messagesContainer');

    // Create container if missing
    if (!container) {
        container = document.createElement('div');
        container.id = 'messagesContainer';

        // Insert after RSVP form if possible
        const rsvpForm = document.getElementById('rsvpForm');

        if (rsvpForm && rsvpForm.parentNode) {
            rsvpForm.parentNode.insertBefore(container, rsvpForm.nextSibling);
        } else {
            document.body.appendChild(container);
        }
    }

    // Prevent duplicate loads
    if (container.dataset.loaded === 'true') {
        return;
    }

    // Optional: simple loading placeholder
    container.innerHTML = `
        <div class="messages-header">
            <p>កំពុងផ្ទុកសារជូនពរ…</p>
        </div>
    `;

    // Load messages with slight delay (UX-friendly)
    setTimeout(() => {
        if (typeof getAllMessages === 'function') {
            getAllMessages();
            container.dataset.loaded = 'true';
        } else {
            console.error('getAllMessages() is not defined');
        }
    }, delay);
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function () {
    // CORE PAGE FUNCTIONALITY (immediate)
    showGuestName(); // Show personalized guest name
    trackOpen(); // Track when invitation was opened
    updateCountdown(); // Initialize countdown timer
    setupBottomNav(); // Setup bottom navigation

    // USER INTERACTION & UX
    enhanceTouchExperience(); // Enhance mobile touch interactions
    setupRSVPForm(); // Setup RSVP form submission
    checkExistingRSVP(); // Check for existing RSVP

    // VISUAL EFFECTS & MEDIA
    createFloatingHearts(); // Create animated floating hearts
    setMusicPlayer(); // Setup background music player

    // CONDITIONAL FEATURES
    initMessagesSection();

    // CONTINUOUS UPDATES
    setInterval(updateCountdown, 60000); // Update countdown every minute
});

// ===== JSONP helper function (make sure this exists) =====
function jsonp(url, params, callback) {
    // Create a unique callback name
    const callbackName = 'jsonp_callback_' + Math.round(100000 * Math.random());

    // Add callback parameter
    params.callback = callbackName;

    // Create script element
    const script = document.createElement('script');

    // Build URL with parameters
    const queryString = Object.keys(params)
        .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(params[key]))
        .join('&');

    script.src = url + '?' + queryString;

    // Define the callback function
    window[callbackName] = function (data) {
        delete window[callbackName];
        document.body.removeChild(script);
        callback(data);
    };

    // Handle errors
    script.onerror = function () {
        delete window[callbackName];
        document.body.removeChild(script);
        callback({ success: false, error: 'JSONP request failed' });
    };

    // Add script to document
    document.body.appendChild(script);
}