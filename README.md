# 💍 H&L Engagement & Wedding Planning System (2026)

> **Haw-Kar** — this is the actively developed project: [hengloem/haw-kar](https://github.com/hengloem/haw-kar).
> The original legacy version stays at [hengloem/e-engagement-invitation](https://github.com/hengloem/e-engagement-invitation).

A modern, mobile-first **Khmer Engagement Invitation, Guest Management & Planning System** built with **Angular 20 (Standalone Components & Signals)**.

Features a royal Khmer aesthetic, personalized QR code generation, a full-fledged **Budget Planner**, ceremony **Timeline & Run-of-Show**, phased **Wedding Checklist**, **Vendor Directory**, and **Table Seating Planner**.

---

## 📌 Project Overview

Built for the engagement ceremony of:
* **លឹម ហេង (Loem Heng)** & **រី គឹមលី (Ry Kimly)**
* 📅 **Date:** Sunday, 01 March 2026 (០១ មីនា ២០២៦)
* 📍 **Location:** Prasat Bakong District, Siem Reap Province, Cambodia

---

## ✨ System Modules & Features

### 1. 💍 Public Khmer Engagement Invitation (`/` or `/invitation`)
* **Traditional Khmer Royal Aesthetic**: Gold ornamentations, traditional dividers (`kbach`), and responsive video & music player (`nisai.mp3`).
* **Personalized Guest Experience**: Dynamic guest greeting via `?gid=...` (e.g. `?gid=001` welcomes *ឯកឧត្តម ជា សុផារ៉ា*).
* **Live Khmer Countdown Timer**: Khmer numerals (`០, ១, ២, ៣...`) counting down to the auspicious ceremony hour.
* **Ceremony Agenda**: Detailed run of show with Khmer icons.
* **Interactive KHQR Payment**: Instant toggle between USD (\$) and KHR (៛) for traditional monetary gifts (*ចងដៃ*).
* **Location & Maps**: Direct deep-links to Google Maps & "Add to Google Calendar" button.
* **Live RSVP & Wishes Wall**: Submits directly to the Google Apps Script backend with real-time feedback.
* **Mobile Sticky Navigation**: Smooth scroll anchors for mobile visitors.

### 2. 📱 Guest & QR Generator Dashboard (`/dashboard`)
* **High-Definition Canvas Engine**: 857×450px @2x retina rendering with *Khmer OS Muol Light* font and precision QR positioning.
* **Single PNG Download**: Instant card export for any guest.
* **Batch ZIP Download**: Parallel card generation and zipped export via `JSZip` with a visual progress bar.
* **Smart Messaging Templates**: Template editor supporting `{title}`, `{name}`, and `{gid}` placeholders with 1-click clipboard copy for Telegram/Facebook.
* **Live Google Sheet Sync**: Fetches guest rosters, RSVP responses, and saves personalized messages.

### 3. 💰 Wedding & Engagement Budget Planner (`/budget`)
* **Financial Overview**: Total Budget, Estimated Cost, Actual Spent, Paid Amount, and Remaining Due.
* **Visual Progress Meter**: Circular & linear utilization bars with budget variance alerts (under/over budget).
* **Multi-Currency Support**: Real-time USD (\$) ⇄ KHR (៛) switcher with customizable exchange rate.
* **Categorized Expenses**:
  - 👗 Traditional Attire & Jewelry
  - 💍 Engagement Rings
  - 🪷 Monk Blessings & Offerings
  - 🍎 Fruit Procession & Gifts
  - 🍲 Food, Catering & Drinks
  - 🌸 Floral Arch & Venue Decoration
  - 📸 Photography & Cinematography
  - 🎵 Traditional Music & Emcee
  - 💌 Invitations & Souvenirs
  - 🪙 Miscellaneous & Contingency
* **Add/Edit/Delete**: Interactive modal form for managing line items with payment status (`Pending`, `Deposit`, `Paid`).
* **Export & Print**: One-click CSV export and print-friendly report.

### 4. 📋 Ceremony Timeline & Planning Hub (`/planning`)
* **Ceremony Run-of-Show**: 8 traditional Khmer milestones (07:00 AM Monk chanting to 13:30 PM banquet close) with live event-day checkmarks and role assignments.
* **Phased Checklist**: Organized by milestones (*3 Months Before*, *1 Month Before*, *1 Week Before*, *Day Before*, *Event Day*, *Post Event*) with priority badges and progress tracking.
* **Vendor Directory**: Contact hub for Bridal Shop, Caterer, Photographer, Floral Decor, and Makeup Artist with direct phone/Telegram links, quoted prices, and remaining balances.
* **Table Seating Planner**: Interactive layout with seat capacity tracking and guest assignment.

### 5. 💝 Guest Wishes Wall (`/wishes`)
* Dedicated festive gallery showcasing all guest blessings and congratulatory messages with search and RSVP filters.

---

## 🛠️ Technology Stack

* **Framework**: Angular 20 (Standalone Components, Signals, Modern Control Flow `@if` / `@for`)
* **Language**: TypeScript 5.8
* **Styling**: SCSS with Custom CSS variables, Khmer typography, and Print Media styles
* **Icons**: FontAwesome 6
* **QR Generation**: `qrcode` library
* **Archiving & Batch Processing**: `jszip`
* **API Backend**: Firebase Firestore (+ Auth) and/or Google Apps Script (JSONP and POST fetch). Choose with `dataBackend` in `src/environments/environment.ts`: `'firebase'`, `'sheets'`, or `'both'` (Firestore first, Sheets as fallback, Sheets data backfilled into Firestore)
* **Firestore Security**: `firestore.rules` and `firestore.indexes.json`, deployed with `firebase deploy --only firestore`
* **Offline Storage**: LocalStorage with automatic cache fallback

---

## 🚀 Getting Started

### Prerequisites
* Node.js v18+ (tested on Node v22.16.0)
* npm v9+ (tested on npm 11.6.1)

### Installation
```bash
# Install dependencies
npm install
```

### Development Server
```bash
# Run local dev server on http://localhost:4200/
npm start
```

### Production Build
```bash
# Compile optimized production bundle to dist/
npm run build
```

### Running Tests
```bash
# Run unit tests with Karma and ChromeHeadless
npm test -- --watch=false --browsers=ChromeHeadless
```

---

## 📁 Project Structure

```
/
├── legacy/                       # Preserved original HTML/CSS/JS files
├── public/                       # Static assets served directly
│   ├── assets/
│   │   ├── fonts/                # Khmer OS Muol Light, Kantumruy, etc.
│   │   ├── images/               # Logos, covers, QR backgrounds, maps
│   │   ├── music/                # Background music (nisai.mp3)
│   │   └── videos/               # Ambient & intro videos
│   ├── .htaccess                 # Apache rewrite rules for SPA routing
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── models/           # Guest, Budget, Planning TypeScript interfaces
│   │   │   └── services/         # GasApiService, BudgetService, PlanningService, QrGeneratorService
│   │   ├── components/
│   │   │   └── navbar/           # Top responsive navigation bar
│   │   ├── features/
│   │   │   ├── invitation/       # Public engagement ceremony invitation
│   │   │   ├── dashboard/        # Admin QR & guest generator
│   │   │   ├── budget/           # Wedding budget planner
│   │   │   ├── planning/         # Timeline, checklist, vendors, seating
│   │   │   └── wishes/           # Guest wishes wall
│   │   ├── app.ts                # Root component
│   │   ├── app.html              # Root template
│   │   └── app.routes.ts         # Angular routes definition
│   ├── environments/             # Environment configs (Google Apps Script ID, URLs)
│   ├── index.html                # Entry HTML with Khmer metadata & SEO
│   └── styles.scss               # Global styling, Khmer @font-face & gold theme
├── angular.json                  # Angular CLI configuration
├── package.json
└── tsconfig.json
```

---

## 📄 License & Attribution

Designed & Developed by **Loem Heng** (លឹម ហេង)  
Website: [loemheng.com](https://loemheng.com)
