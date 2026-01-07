# Interactive Engagement Invitation Box

A beautiful, interactive digital invitation box that mimics the experience of opening a physical engagement invitation. The box opens to reveal an elegant invitation card with event details and RSVP functionality.

## 🌟 Features

### Interactive 3D Box
- Realistic wooden box with golden ornament
- Smooth opening animation with 3D perspective
- Confetti celebration when opened
- Touch/click to open interaction

### Multi-Page Experience
1. **Main Invitation Card**
   - Engagement announcement
   - Couple names and date
   - Location information
   - Navigation buttons

2. **Event Details Page**
   - Complete agenda timeline
   - Venue information
   - Dining details
   - Accommodation options

3. **RSVP Form Page**
   - Complete RSVP form
   - Guest count selection
   - Dietary restrictions field
   - Message to the couple

### Mobile-First Design
- Fully responsive design
- Touch-optimized interactions
- Works on all screen sizes
- Performance optimized for mobile

## 🛠️ Technologies Used

- **HTML5**: Semantic structure and content
- **CSS3**: 
  - CSS Grid and Flexbox for layouts
  - CSS Animations and Transitions
  - 3D Transformations
  - Mobile-first responsive design
- **JavaScript (ES6+)**:
  - Interactive box opening
  - Page navigation
  - Form handling
  - Confetti animation

## 📱 Mobile Optimization

- Large touch targets (minimum 44px)
- No horizontal scrolling
- Optimized for one-handed use
- Touch gestures supported
- Fast loading with minimal assets
- Reduced motion options considered

## 🎨 Design Elements

### Visual Design
- Wood-textured box with realistic shadows
- Gold accents and decorative elements
- Elegant serif typography (Playfair Display)
- Warm color palette (browns, golds, creams)
- Subtle animations and transitions

### Interactive Elements
- Hover and active states
- Feedback animations
- Loading states
- Success notifications

## 📂 File Structure

```
engagement-invitation/
│
├── index.html              # Main HTML file
├── README.md               # This file
│
├── assets/                 # Optional assets folder
│   ├── images/            # Image files
│   ├── fonts/             # Custom fonts
│   └── icons/             # Icon files
│
└── (External dependencies loaded via CDN)
    └── Font Awesome 6.4.0
```

## 🚀 Setup Instructions

### Quick Start
1. Download the `index.html` file
2. Open it in any modern web browser
3. No additional setup required!

### Customization
To customize for your event:

1. **Update Text Content**:
   - Edit the couple names in the HTML
   - Update date, time, and location
   - Modify agenda details

2. **Change Colors**:
   - Modify CSS variables in the style section
   - Update gradient colors for the box

3. **Add RSVP Integration**:
   - Set up Google Sheets with Google Apps Script
   - Replace the form submission URL
   - Enable CORS for your web app

### Google Sheets Integration (Optional)
To connect the RSVP form to Google Sheets:

1. Create a new Google Sheet
2. Go to Extensions → Apps Script
3. Replace the default code with the script from the HTML comments
4. Deploy as a web app
5. Update the fetch URL in the JavaScript

## 🌐 Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
- Mobile Safari (iOS 12+)
- Chrome for Android

## 📱 Performance

- **Size**: ~20KB (compressed)
- **Load Time**: < 2 seconds on 3G
- **Animations**: GPU-accelerated
- **Images**: CSS-only (no image downloads)
- **Fonts**: System fonts with fallbacks

## 🔧 Development

### Local Development
Simply open the HTML file in your browser or use a local server:

```bash
# Using Python
python -m http.server 8000

# Using Node.js with http-server
npx http-server
```

### Build Process
This is a single HTML file with no build process required.

## 📝 Code Structure

### HTML
- Semantic HTML5 elements
- ARIA labels for accessibility
- Meta tags for mobile optimization

### CSS
- Mobile-first approach
- BEM-like naming convention
- CSS custom properties for theming
- Responsive design with media queries

### JavaScript
- Modular functions
- Event delegation
- Error handling
- Form validation

## 🎯 User Journey

1. User sees closed invitation box
2. Taps/clicks to open the box (confetti celebration)
3. Views main invitation details
4. Navigates to details page for more information
5. Clicks RSVP button to submit response
6. Receives success confirmation

## ♿ Accessibility

- Semantic HTML structure
- ARIA labels for interactive elements
- Keyboard navigation support
- Sufficient color contrast
- Focus indicators for interactive elements
- Screen reader compatible

## 📊 Analytics (Optional)

To add analytics, insert your tracking code before the closing `</head>` tag:

```html
<!-- Google Analytics Example -->
<script async src="https://www.googletagmanager.com/gtag/js?id=UA-XXXXX-Y"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'UA-XXXXX-Y');
</script>
```

## 🔒 Security Considerations

- Form validation on client side
- HTTPS recommended for production
- No sensitive data collection
- External scripts from trusted CDNs only

## 📈 Performance Optimization

- Minimal external dependencies
- Inline critical CSS
- Deferred JavaScript loading
- No blocking resources
- Optimized animations

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is available for personal and commercial use. Attribution is appreciated but not required.

## 🙏 Acknowledgements

- Font Awesome for icons
- Google Fonts for typography
- Inspired by traditional physical invitations

## 📧 Support

For questions or support:
- Create an issue in the repository
- Contact: your-email@example.com

---

**Made with ❤️ for special celebrations**

*This interactive invitation brings the charm of physical invitations to the digital world, creating memorable experiences for your guests.*