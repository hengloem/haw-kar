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
    const heartCount = Math.min(15, Math.floor(window.innerWidth / 30));

    for (let i = 0; i < heartCount; i++) {
        const heart = document.createElement('div');
        heart.className = 'heart';
        heart.innerHTML = '❤️';

        const size = Math.random() * 25 + 15;
        const left = Math.random() * 100;
        const delay = Math.random() * 20;
        const duration = Math.random() * 10 + 20;

        heart.style.fontSize = `${size}px`;
        heart.style.left = `${left}%`;
        heart.style.animationDelay = `${delay}s`;
        heart.style.animationDuration = `${duration}s`;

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
                <div style="
                    text-align:center;
                    padding:20px;
                    color:#028a0f;
                    font-size:1.2rem;
                    font-family:'Khmer OS Muol Pali';
                ">
                    🎉 ពិធីអបអរសាទរបានចាប់ផ្តើមហើយ! 🎉
                </div>
            `;
            clearInterval(timer);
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
    let ticking = false;
    let scrollTimeout;

    function updateActiveNav() {
        let currentSection = '';
        const scrollPos = window.pageYOffset || document.documentElement.scrollTop;

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;

            if (scrollPos >= (sectionTop - 150)) {
                currentSection = section.getAttribute('id');
            }
        });

        navItems.forEach(item => {
            const isActive = item.getAttribute('href') === `#${currentSection}`;
            item.classList.toggle('active', isActive);
        });
    }

    function onScroll() {
        clearTimeout(scrollTimeout);

        if (!ticking) {
            window.requestAnimationFrame(() => {
                updateActiveNav();
                ticking = false;
            });
            ticking = true;
        }

        scrollTimeout = setTimeout(() => {
            updateActiveNav();
        }, 150);
    }

    document.addEventListener('touchend', () => {
        setTimeout(updateActiveNav, 100);
    }, { passive: true });

    navItems.forEach(item => {
        item.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (!targetSection) return;

            navItems.forEach(nav => {
                nav.classList.toggle('active', nav === this);
            });

            window.scrollTo({
                top: targetSection.offsetTop - 20,
                behavior: 'smooth'
            });

            setTimeout(updateActiveNav, 600);
        });

        item.addEventListener('touchstart', function () {
            this.style.opacity = '0.7';
        }, { passive: true });

        item.addEventListener('touchend', function () {
            this.style.opacity = '1';
        }, { passive: true });
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    updateActiveNav();
}

// RSVP Form Submission
function setupRSVPForm() {
    const form = document.getElementById('rsvpForm');
    const successMessage = document.getElementById('successMessage');

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        successMessage.classList.add('show');

        setTimeout(() => {
            successMessage.classList.remove('show');
            form.reset();

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            document.querySelector('.nav-item[href="#home"]').classList.add('active');

        }, 3000);
    });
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

// Invitation Link
const params = new URLSearchParams(window.location.search);
const guest = params.get('guest');

if (guest) {
    const guestEl = document.querySelector('.guest-text');
    if (guestEl) {
        guestEl.textContent = guest;
    }
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function () {
    setMusicPlayer();
    createFloatingHearts();
    updateCountdown();
    setupBottomNav();
    setupRSVPForm();
    enhanceTouchExperience();
});