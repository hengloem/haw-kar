# 💍 H&L Engagement Invitation System (2026)

A modern, mobile‑first **Khmer engagement ceremony invitation system**, featuring a **QR invitation dashboard** for personalized guest management, optimized for **SEO**, **performance**, and **privacy‑safe guest tracking**.

🔗 **Live Website:** [https://engagement.loemheng.com/](https://engagement.loemheng.com/)
🔗 **QR Dashboard:** [https://engagement.loemheng.com/dashboard.html](https://engagement.loemheng.com/dashboard.html)

---

## 📌 Project Overview

This project is a **complete invitation system** for the engagement ceremony of:

* **លឹម ហេង (Loem Heng)**
* **រី គឹមលី (Ry Kimly)**

📅 **Date:** Sunday, 01 March 2026
📍 **Location:** Prasat Bakong District, Siem Reap Province, Cambodia

The system consists of two parts:
1. **Public-facing Website** – Beautiful Khmer‑traditional invitation
2. **Admin Dashboard** – QR invitation generator and guest management

---

## ✨ Features

### 🎨 Public Website Features
* Mobile‑first responsive design
* Khmer traditional visual elements
* Floating heart background animation
* Bottom navigation for fast access

### 🗓️ Event Content
* Engagement ceremony details
* Countdown timer
* Program agenda
* Google Maps location link
* KHQR payment (USD / KHR toggle)
* RSVP & congratulation message form

### 📱 QR Invitation Dashboard
* **Personalized QR Generation** – Unique QR codes per guest
* **Guest Management** – Import, search, and manage guest lists
* **Batch Processing** – Generate all invitations as ZIP download
* **Real-time Preview** – See invitation before generation
* **High-resolution Output** – 857×450px @2x retina images
* **Automatic Font Handling** – Proper Khmer OS Muol Light rendering

### 🔍 SEO & Discoverability
* Optimized meta title & description (Khmer + English)
* Open Graph & Twitter Card for social sharing
* Structured Data (Schema.org – Event)
* Sitemap & robots.txt
* Canonical URL handling
* Khmer keyword optimization

### 🔐 Privacy & Security
* Guest‑specific URLs via encoded parameters
* Canonical + noindex protection for guest URLs
* No personal guest data indexed by search engines
* All guest data handled client-side (no server storage)

### 📊 Analytics & Tracking
* Google Analytics 4 (GA4) ready
* Track RSVP submission
* Track KHQR usage (USD / KHR)
* Track Google Maps clicks
* QR scan tracking (via guest-specific URLs)

---

## 🧱 Project Structure

```
/ (root)
├── index.html                    # Main invitation website
├── dashboard.html                # QR invitation dashboard
├── README.md
├── sitemap.xml
├── robots.txt
├── favicon.ico
│
├── css/
│   ├── main.min.css              # Main website styles
│   └── dashboard.min.css         # Dashboard styles (minified)
│
├── js/
│   ├── app.min.js                # Main website scripts
│   ├── dashboard.min.js          # Dashboard scripts (minified)
│   └── config.js                 # Configuration (script URLs, etc.)
│
├── assets/
│   ├── images/
│   │   ├── og-cover.jpg          # Social sharing image
│   │   ├── hl-event-maps.png     # Event location map
│   │   ├── usd.png               # USD QR code
│   │   ├── khr.png               # KHR QR code
│   │   ├── qr-code-cover.png     # QR invitation background
│   │   └── decorative patterns
│   ├── fonts/
│   │   ├── KhmerOSmuollight.ttf  # Khmer OS Muol Light font
│   │   └── Kantumruy-Regular.ttf # Kantumruy Regular font
│   └── videos/
│       └── (optional background video)
```

---

## 🎯 QR Dashboard Technical Features

### 📊 Dashboard Interface
* **Modern Split-panel Design** – Preview left, guest list right
* **Real-time Stats** – Total guests, processed, pending counts
* **Search & Filter** – Instant guest search by name
* **Pagination** – Handles large guest lists efficiently
* **Progress Tracking** – Visual progress bar for batch operations
* **Responsive Design** – Works on desktop and tablet

### 🖼️ QR Generation Engine
* **High-quality Output** – 1714×900px (2x retina) PNG images
* **Khmer Text Wrapping** – Automatic line breaking for long names
* **Precise Positioning** – Exact QR (503×190px) and name (450×90px) placement
* **Background Integration** – Seamless overlay on invitation design
* **Batch Processing** – Parallel generation with progress tracking

### 🔧 Technology Stack
* **Frontend**: Vanilla JavaScript, HTML5 Canvas
* **QR Generation**: QRCode.js library
* **Image Processing**: HTML2Canvas for canvas rendering
* **File Packaging**: JSZip for batch ZIP downloads
* **Font Handling**: Web Fonts with proper Khmer support
* **Data Fetching**: JSONP for cross-domain guest data

---

## 🚀 Setup & Deployment

### 1. Hosting Setup
```bash
# Upload all files to hosting root directory
# Ensure folder structure is preserved
```

### 2. Configuration
Edit `js/config.js`:
```javascript
window.APP_CONFIG = {
    scriptId: 'YOUR_SCRIPT_ID',
    scriptUrl: 'YOUR_SCRIPT_URL',
    scriptExec: 'YOUR_SCRIPT_EXEC'
};
```

### 3. Font Setup
* Ensure Khmer OS Muol Light font is loaded properly
* Test font rendering on different devices
* Implement font loading fallbacks

### 4. SEO Configuration
* Submit sitemap to Google Search Console
* Verify canonical URLs
* Test social sharing previews
* Validate structured data

### 5. Dashboard Testing
1. Load dashboard.html
2. Verify guest data loads correctly
3. Test QR generation for single guest
4. Test batch ZIP download
5. Verify image quality and text rendering

---

## 📈 Performance Optimization

### Website Performance
* Lazy loading images
* Optimized CSS loading
* Reduced animation impact on mobile
* Supports Core Web Vitals (mobile) best practices

### Dashboard Performance
* Client-side processing (no server load)
* Progressive image generation
* Efficient font loading
* Memory-optimized canvas operations
* Batch processing with progress feedback

---

## 🔐 Security Considerations

### Data Privacy
* All guest data processed client-side
* No personal data stored on server
* Guest URLs use encoded parameters
* QR codes contain only guest-specific URLs

### Access Control
* Dashboard should be password-protected
* Guest data fetched via secure endpoints
* API keys stored in client-side config
* No sensitive data in public repository

---

## 💡 Usage Guide

### For Event Organizers
1. **Prepare Guest List**: Create a spreadsheet with guest names
2. **Import to System**: Use the provided data import format
3. **Generate Invitations**: Use dashboard to create QR invitations
4. **Distribute**: Send personalized QR codes to guests
5. **Track RSVPs**: Monitor responses via guest URL tracking

### For Guests
1. **Receive QR Code**: Get personalized invitation
2. **Scan QR Code**: Use smartphone camera
3. **View Invitation**: See personalized event details
4. **RSVP**: Submit attendance confirmation
5. **Share**: Share with family members

---

## 🛠️ Development Commands

### Local Testing
```bash
# Start local server for testing
python3 -m http.server 8000

# Test dashboard at:
http://localhost:8000/dashboard.html
```

### Image Optimization
```bash
# Optimize PNG images (requires pngquant)
pngquant --quality=65-80 qr-code-cover.png
```

### Minification
```bash
# Minify CSS
cssnano css/dashboard.css css/dashboard.min.css

# Minify JavaScript
terser js/dashboard.js -o js/dashboard.min.js
```

---

## 📊 SEO Audit Summary

* **Overall SEO Score:** 97–98 / 100
* Mobile‑friendly (both website and dashboard)
* Khmer‑language optimized
* Event‑based structured data
* Social preview ready
* Fast loading times (< 2s)

---

## 🎨 Design System

### Colors
* Primary: #e63946 (Engagement red)
* Secondary: #4f46e5 (Royal purple)
* Background: #f5f5f5 (Light gray)
* Text: #333333 (Dark gray)
* Khmer Gold: #f5b80f (Name text color)

### Typography
* **Khmer OS Muol Light** – Guest names, headings
* **Kantumruy Regular** – Body text, interface
* **System Sans** – Fallback for unsupported characters

### Spacing
* Base unit: 8px
* Card padding: 25px
* Section margin: 30px
* Button padding: 16px 32px

---

## 🔄 Update Log

### v2.0 (Current)
* Added QR Invitation Dashboard
* Batch QR generation with ZIP download
* Modern dashboard interface
* Khmer text wrapping for long names
* High-resolution image output
* Guest management features

### v1.0
* Initial invitation website launch
* Basic RSVP functionality
* SEO optimization
* Social sharing features

---

## 🤝 Contributing

This is a personal project, but suggestions are welcome:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

Please ensure:
* Khmer language support is maintained
* Performance optimizations are included
* Mobile responsiveness is preserved

---

## 👨‍💻 Author

**Loem Heng**
🌐 [https://loemheng.com](https://loemheng.com)
📣 Telegram: @iamhengofficial
📧 Email: hi@loemheng.com

---

## 📄 License

This project is for **personal event use**.
Design and code may not be redistributed commercially without permission.