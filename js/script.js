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

    // REMOVED localStorage check completely
    // const localData = localStorage.getItem('rsvp_' + GUEST_ID);
    // ... rest of localStorage code removed ...

    // Always fetch from server to check RSVP status
    jsonp(APP_SCRIPT_URL, {
        type: 'check_rsvp',
        gid: GUEST_ID
    }, function (data) {
        if (data.success && data.rsvp) {
            // User has already submitted
            showSubmittedRSVP(data.rsvp.attendance, data.rsvp.pax, data.rsvp.note);

            // REMOVED localStorage saving
            // localStorage.setItem('rsvp_' + GUEST_ID, JSON.stringify({ ... }));
        }
    });
}

// Helper function to show submitted RSVP (keep this if it exists)
function showSubmittedRSVP(attendance, guestCount, message) {
    const form = document.getElementById('rsvpForm');
    const submittedSection = document.getElementById('submittedRSVP');

    if (form) form.style.display = 'none';

    if (submittedSection) {
        submittedSection.style.display = 'block';

        // Update the displayed information
        const attendanceText = attendance === 'yes' ? 'មក' : 'មិនមក';
        const guestText = attendance === 'yes' ? `${guestCount} នាក់` : '0 នាក់';

        // Update elements if they exist
        const attendanceElement = document.getElementById('displayAttendance');
        const guestElement = document.getElementById('displayGuestCount');
        const messageElement = document.getElementById('displayMessage');

        if (attendanceElement) attendanceElement.textContent = `អព្ភូតហេតុ: ${attendanceText}`;
        if (guestElement) guestElement.textContent = `ចំនួនម្ចាស់ភោគៈ: ${guestText}`;
        if (messageElement) messageElement.textContent = message ? `សារ: ${message}` : 'គ្មានសារ';
    }
}

// Show submitted RSVP details
// function showSubmittedRSVP(attendance, guestCount, message) {
//     const form = document.getElementById('rsvpForm');
//     if (!form) return;

//     const attendanceText = attendance === 'yes' ? 'មក' : 'មិនមក';
//     const guestText = attendance === 'yes' ? `ចំនួនភ្ញៀវ: ${guestCount} នាក់` : '';

//     const submittedHTML = `
//         <div class="submitted-rsvp" style="text-align: center; padding: 40px 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 15px; color: white;">
//             <div style="font-size: 48px; margin-bottom: 20px;">✓</div>
//             <h3 style="margin-bottom: 15px; font-size: 24px;">អរគុណសម្រាប់ការឆ្លើយតប!</h3>
//             <div style="background: rgba(255,255,255,0.2); padding: 20px; border-radius: 10px; margin: 20px 0;">
//                 <p style="margin: 10px 0; font-size: 18px;"><strong>ការចូលរួម:</strong> ${attendanceText}</p>
//                 ${guestText ? `<p style="margin: 10px 0; font-size: 18px;"><strong>${guestText}</strong></p>` : ''}
//                 ${message ? `
//                 <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.3);">
//                     <p style="margin: 5px 0; font-size: 14px; opacity: 0.9;">សារពីអ្នក:</p>
//                     <p style="margin: 10px 0; font-size: 16px; font-style: italic;">"${message}"</p>
//                 </div>
//                 ` : ''}
//             </div>
//             <p style="margin-top: 20px; font-size: 14px; opacity: 0.9;">យើងរំពឹងថានឹងជួបអ្នកនៅក្នុងពិធីបុណ្យ!</p>
//         </div>
//     `;
//     form.innerHTML = submittedHTML;
// }

// ===== NEW FUNCTION: Get all RSVPs =====
function getAllRSVPs() {
    if (!GUEST_ID) {
        console.error('No guest ID available');
        return;
    }

    // Fetch all RSVP data for the current guest
    jsonp(APP_SCRIPT_URL, {
        type: 'all_rsvp',
        gid: GUEST_ID
    }, function (data) {
        if (data.success && data.guest) {
            displayAllRSVPData(data.guest);
        } else {
            console.error('Failed to fetch RSVP data:', data.error);
        }
    });
}

// ===== NEW FUNCTION: Display all RSVP data =====
function displayAllRSVPData(guestData) {
    // Create a modal or display area for showing all RSVP data
    const modal = document.createElement('div');
    modal.id = 'rsvpDetailsModal';
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 30px;
        border-radius: 15px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3);
        z-index: 1000;
        max-width: 500px;
        width: 90%;
        max-height: 80vh;
        overflow-y: auto;
    `;

    const formattedDate = guestData.opened_at ?
        new Date(guestData.opened_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) : 'Not opened yet';

    const attendanceStatus = guestData.rsvp === 'yes' ? 'Attending' :
        guestData.rsvp === 'no' ? 'Not Attending' : 'Not responded yet';

    modal.innerHTML = `
        <div style="text-align: center;">
            <h3 style="color: #333; margin-bottom: 20px; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
                📋 Your RSVP Details
            </h3>
            
            <div style="text-align: left; margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong style="color: #555;">Guest Name:</strong>
                    <span style="color: #333;">${guestData.title || ''} ${guestData.name || ''}</span>
                </div>
                
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong style="color: #555;">Invitation Opened:</strong>
                    <span style="color: #666;">${formattedDate}</span>
                </div>
                
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong style="color: #555;">RSVP Status:</strong>
                    <span style="color: ${guestData.rsvp === 'yes' ? '#2ecc71' :
            guestData.rsvp === 'no' ? '#e74c3c' : '#f39c12'}; 
                           font-weight: bold;">
                        ${attendanceStatus}
                    </span>
                </div>
                
                ${guestData.rsvp ? `
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong style="color: #555;">Number of Guests:</strong>
                    <span style="color: #333;">${guestData.pax || '0'}</span>
                </div>
                ` : ''}
                
                ${guestData.note ? `
                <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #eee;">
                    <strong style="color: #555; display: block; margin-bottom: 5px;">Your Message:</strong>
                    <div style="background: #f8f9fa; padding: 10px; border-radius: 5px; color: #333; font-style: italic;">
                        "${guestData.note}"
                    </div>
                </div>
                ` : ''}
            </div>
            
            <button onclick="closeRSVPDetails()" 
                    style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                           color: white; 
                           border: none; 
                           padding: 10px 30px; 
                           border-radius: 25px; 
                           cursor: pointer; 
                           font-size: 16px;
                           transition: transform 0.3s ease;">
                Close
            </button>
        </div>
    `;

    // Add overlay
    const overlay = document.createElement('div');
    overlay.id = 'rsvpOverlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 999;
    `;

    overlay.onclick = closeRSVPDetails;

    document.body.appendChild(overlay);
    document.body.appendChild(modal);
}

// ===== NEW FUNCTION: Close RSVP details modal =====
function closeRSVPDetails() {
    const modal = document.getElementById('rsvpDetailsModal');
    const overlay = document.getElementById('rsvpOverlay');

    if (modal) modal.remove();
    if (overlay) overlay.remove();
}

// ===== NEW FUNCTION: Add "View My RSVP" button to the page =====
function addViewRSVPButton() {
    // Check if button already exists
    if (document.getElementById('viewRsvpBtn')) return;

    const viewRsvpBtn = document.createElement('button');
    viewRsvpBtn.id = 'viewRsvpBtn';
    viewRsvpBtn.textContent = '👁️ View My RSVP Details';
    viewRsvpBtn.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #4CAF50 0%, #2E7D32 100%);
        color: white;
        border: none;
        padding: 12px 24px;
        border-radius: 25px;
        cursor: pointer;
        font-size: 14px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 100;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
    `;

    viewRsvpBtn.onmouseenter = function () {
        this.style.transform = 'translateY(-2px)';
        this.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
    };

    viewRsvpBtn.onmouseleave = function () {
        this.style.transform = 'translateY(0)';
        this.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
    };

    viewRsvpBtn.onclick = function () {
        getAllRSVPs();
    };

    document.body.appendChild(viewRsvpBtn);
}

// ===== Function to get and display all RSVP messages from ALL guests =====
function getAllMessages() {
    const container = document.getElementById('messagesContainer');
    if (container) {
        container.innerHTML = `
            <div class="text-center py-8">
                <div class="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#A5AE79] mb-4"></div>
                <p class="text-[#A5AE79] text-sm">កំពុងផ្ទុកសារជូនពរ...</p>
            </div>
        `;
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

    // Clear existing content
    container.innerHTML = '';

    if (messages.length === 0) {
        displayEmptyMessagesState();
        return;
    }

    // Add section title
    const titleSection = document.createElement('div');
    titleSection.className = 'text-center mb-8 mt-4';
    titleSection.innerHTML = `
        <h2 class="text-2xl md:text-3xl font-bold text-[#A5AE79] mb-2">សារជូនពរពីភ្ញៀវ</h2>
        <p class="text-[#A5AE79]/70 text-sm md:text-base">សារពីមិត្តភក្តិ និងក្រុមគ្រួសារ</p>
    `;
    container.appendChild(titleSection);

    // Create messages grid
    const messagesGrid = document.createElement('div');
    messagesGrid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6';

    // Create and append each message card
    messages.forEach(message => {
        const messageCard = createMessageCard(message);
        messagesGrid.appendChild(messageCard);
    });

    container.appendChild(messagesGrid);

    // Add "All messages shown" footer
    const footer = document.createElement('div');
    footer.className = 'flex justify-center py-6 mt-6';
    footer.innerHTML = `
        <div class="text-[#A5AE79]/60 text-sm font-medium">
            បានបង្ហាញអស់សារជូនពរទាំងអស់ • ${messages.length} សារ
        </div>
    `;
    container.appendChild(footer);
}

// ===== Function to create a single message card =====
function createMessageCard(message) {
    const card = document.createElement('div');

    // Format the guest name
    let guestName = '';
    if (message.title && message.name) {
        guestName = `${message.title} ${message.name}`;
    } else if (message.name) {
        guestName = message.name;
    } else {
        guestName = 'ភ្ញៀវ';
    }

    // Add couple indicator if attending with more than 1 person
    const isCouple = message.rsvp === 'yes' && message.pax && parseInt(message.pax) > 1;
    if (isCouple) {
        guestName += ' និងភរិយា';
    }

    // Format date nicely
    let formattedDate = '';
    if (message.timestamp) {
        try {
            const date = new Date(message.timestamp);
            const day = date.getDate().toString().padStart(2, '0');
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const year = date.getFullYear();
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const formattedHours = hours % 12 || 12;

            formattedDate = `${day}-${month}-${year} | ${formattedHours}:${minutes}${ampm}`;
        } catch (e) {
            formattedDate = 'មិនមានកាលបរិច្ឆេទ';
        }
    } else {
        formattedDate = 'មិនមានកាលបរិច្ឆេទ';
    }

    // Determine card styling based on RSVP status
    let cardClasses = 'bg-gradient-to-br from-[#A5AE79]/20 to-[#A5AE79]/5 backdrop-blur-sm p-5 md:p-6 rounded-2xl border border-[#A5AE79]/20 hover:border-[#A5AE79]/40 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg';
    let nameColor = 'text-[#A5AE79]';
    let borderColor = 'border-[#A5AE79]/40';
    let guestCountBadge = '';

    if (message.rsvp === 'yes') {
        // Attending - keep the elegant green theme
        if (isCouple) {
            guestCountBadge = `
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#A5AE79]/20 text-[#A5AE79] border border-[#A5AE79]/30 ml-2">
                    👫 ${message.pax} នាក់
                </span>
            `;
        }
    } else if (message.rsvp === 'no') {
        // Not attending - subtle red theme
        cardClasses = 'bg-gradient-to-br from-red-400/10 to-red-400/5 backdrop-blur-sm p-5 md:p-6 rounded-2xl border border-red-400/20 hover:border-red-400/40 transition-all duration-300';
        nameColor = 'text-red-600';
        borderColor = 'border-red-400/40';
    }

    // Build the beautiful card
    card.className = cardClasses;
    card.innerHTML = `
        <div class="flex flex-col h-full">
            <!-- Guest Name with Status -->
            <div class="flex items-start justify-between mb-3">
                <div class="${nameColor} text-lg md:text-xl font-semibold leading-tight">
                    ${guestName}
                </div>
                ${message.rsvp === 'no' ?
            '<span class="text-xs px-2 py-1 bg-red-400/20 text-red-600 rounded-full border border-red-400/30">មិនមក</span>' :
            '<span class="text-xs px-2 py-1 bg-[#A5AE79]/20 text-[#A5AE79] rounded-full border border-[#A5AE79]/30">មកចូលរួម</span>'
        }
            </div>
            
            <!-- Divider -->
            <div class="border-b ${borderColor} mb-4"></div>
            
            <!-- Message -->
            <div class="flex-grow">
                <div class="${nameColor} text-base md:text-lg leading-relaxed mb-4 italic min-h-[60px]">
                    "${message.note || 'មិនមានសារ'}"
                </div>
            </div>
            
            <!-- Footer -->
            <div class="flex items-center justify-between mt-auto pt-4 border-t ${borderColor}/30">
                <div class="flex items-center">
                    ${guestCountBadge}
                </div>
                <div class="${nameColor} text-xs md:text-sm font-medium">
                    ${formattedDate}
                </div>
            </div>
        </div>
    `;

    return card;
}

// ===== Function to show empty state =====
function displayEmptyMessagesState() {
    const container = document.getElementById('messagesContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="text-center py-12">
            <div class="text-[#A5AE79]/40 text-6xl mb-6">💌</div>
            <h3 class="text-[#A5AE79] text-xl font-semibold mb-3">មិនទាន់មានសារជូនពរនៅឡើយ</h3>
            <p class="text-[#A5AE79]/60 text-sm mb-6">សូមជាអ្នកដំបូងដែលបានផ្ញើសារជូនពរ!</p>
            <button onclick="scrollToRSVPForm()" 
                    class="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[#A5AE79] to-[#8B9667] text-white rounded-full font-medium hover:shadow-lg transition-all duration-300">
                <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                </svg>
                សរសេរសារជូនពរ
            </button>
        </div>
    `;
}

// ===== Helper function to scroll to RSVP form =====
function scrollToRSVPForm() {
    const rsvpForm = document.getElementById('rsvpForm');
    if (rsvpForm) {
        rsvpForm.scrollIntoView({ behavior: 'smooth', block: 'center' });

        // Focus on message textarea
        const messageTextarea = document.querySelector('#rsvpForm textarea[name="message"]');
        if (messageTextarea) {
            setTimeout(() => messageTextarea.focus(), 500);
        }
    }
}

// ===== Initialize and automatically load messages section =====
function initMessagesSection() {
    // Create messages container if it doesn't exist
    let container = document.getElementById('messagesContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'messagesContainer';
        container.className = 'px-4 md:px-6 lg:px-8 py-8 md:py-12';

        // Find where to insert it (after the RSVP form)
        const rsvpForm = document.getElementById('rsvpForm');
        if (rsvpForm && rsvpForm.parentNode) {
            rsvpForm.parentNode.insertBefore(container, rsvpForm.nextSibling);
        } else {
            // If no RSVP form, add to body
            document.body.appendChild(container);
        }
    }

    // Load all messages with a slight delay for better UX
    setTimeout(() => {
        getAllMessages();
    }, 800);
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function () {
    // A. CORE PAGE FUNCTIONALITY (immediate)
    showGuestName(); // Show personalized guest name
    trackOpen(); // Track when invitation was opened
    updateCountdown(); // Initialize countdown timer
    setupBottomNav(); // Setup bottom navigation

    // B. USER INTERACTION & UX
    enhanceTouchExperience(); // Enhance mobile touch interactions
    setupRSVPForm(); // Setup RSVP form submission
    checkExistingRSVP(); // Check for existing RSVP

    // C. VISUAL EFFECTS & MEDIA
    createFloatingHearts(); // Create animated floating hearts
    setMusicPlayer(); // Setup background music player

    // D. DELAYED UI COMPONENTS (after page loads)
    setTimeout(() => {
        addViewRSVPButton(); // Floating button for RSVP details
        addViewAllMessagesLink(); // Link to view all messages
    }, 1000);

    // E. CONDITIONAL FEATURES
    initMessagesSection();

    // F. CONTINUOUS UPDATES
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