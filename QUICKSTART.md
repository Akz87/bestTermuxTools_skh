# i-Sultan OS - Quick Start Guide

## 🚀 Get Started in 3 Minutes

### Step 1: Open the Application

**Option A: Direct File Access**
```bash
# Simply open in your browser
open i-sultan-os.html
# or double-click the file
```

**Option B: Local Server (Recommended)**
```bash
# Start a local server
python3 -m http.server 9000

# Open in browser
http://localhost:9000/i-sultan-os.html
```

### Step 2: Configure AI Agents (Optional)

1. Get your free Gemini API key: https://makersuite.google.com/app/apikey
2. Open `i-sultan-os.html` in a text editor
3. Find line 1009: `const apiKey = "";`
4. Add your key: `const apiKey = "YOUR_KEY_HERE";`
5. Save and refresh

### Step 3: Explore the Platform

#### 📊 Dashboard (Default View)
- View project health metrics
- Monitor cash flow (R 12.5M)
- Check safety logs (14 today)
- Review live risks (2 active)

#### 👥 Council of Intelligence
- Click the second icon (👥) in the sidebar
- Click "✨ Consult" on any agent
- Test AI consultation (requires API key)

#### 👷 Site Operations
- Click the third icon (👷)
- Explore sub-contractor portal
- View daily diary, HSE checks, material booking

#### 🛒 Procurement & BOQ
- Click the fourth icon (🛒)
- Review "The Living BOQ" with market trends
- Check live plant marketplace bids
- Click "BUY" or "ACCEPT BID" to test actions

#### 📑 Tendering
- Click the fifth icon (📑)
- View AI estimation progress
- See CESA document parsing simulation

## 🎯 Key Features to Try

### 1. Project Switcher
- Click the dropdown at the top right
- Switch between:
  - Project Alpha: Midrand Residential (R 145.2M)
  - Project Beta: Cape Harbour Tower (R 85.4M)
  - Project Gamma: Stellies Earthworks (R 12.8M)

### 2. AI Agent Consultation
- Navigate to "Council of Intelligence"
- Click "✨ Consult" on "The Scout"
- See the modal with loading animation
- (Will show connection error without API key)

### 3. Live Marketplace
- Go to Procurement tab
- Scroll to "Live Plant Marketplace"
- See real-time bids from suppliers
- Click "ACCEPT BID" to test toast notification

### 4. Interactive Charts
- Dashboard shows financial velocity chart
- Hover over data points for details
- Click "Export Report" button

## 💡 Pro Tips

1. **Navigation:** Use the sidebar icons for quick tab switching
2. **Modals:** Click the X or "Close" button to dismiss
3. **Toast Notifications:** Appear bottom-right for 3 seconds
4. **Responsive:** Best viewed on desktop (900px+ width)

## 🎨 Visual Guide

```
┌─────────────────────────────────────────────────────┐
│  iS  │  i-SULTAN OS                    [Project ▼] │
├──────┼──────────────────────────────────────────────┤
│  📊  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐       │
│  👥  │  │ 98%  │ │ R12M │ │  14  │ │  2   │       │
│  👷  │  └──────┘ └──────┘ └──────┘ └──────┘       │
│  🛒  │                                              │
│  📑  │  ┌─────────────────┐ ┌──────────────┐      │
│      │  │  Financial      │ │  Live Feed   │      │
│      │  │  Chart          │ │  • Scout     │      │
│      │  │                 │ │  • Site Ops  │      │
│      │  └─────────────────┘ └──────────────┘      │
└──────┴──────────────────────────────────────────────┘
```

## 🔧 Troubleshooting

### Issue: AI Agents Not Working
**Solution:** Add Gemini API key (see Step 2 above)

### Issue: Charts Not Displaying
**Solution:** Ensure internet connection (Chart.js loads from CDN)

### Issue: Emojis Not Showing
**Solution:** This is a known browser limitation. Functionality is not affected.

### Issue: 404 Error
**Solution:** Use a local server instead of opening file directly

## 📱 Mobile Access

While optimized for desktop, you can access on mobile:
1. Deploy to a hosting service (Vercel, Netlify)
2. Access via mobile browser
3. Rotate to landscape for best experience

## 🎓 Learning Path

1. **Day 1:** Explore all 5 tabs, understand the layout
2. **Day 2:** Configure AI agents, test consultations
3. **Day 3:** Customize projects, add your own data
4. **Day 4:** Deploy to production, share with team

## 📚 Next Steps

- Read `DEPLOYMENT_GUIDE.md` for production deployment
- Review `i_sultan_council.md` for AI agent details
- Check `README.md` for project overview

## 🎉 You're Ready!

The i-Sultan OS is now running. Start exploring the future of construction management!

---

**Need Help?** Check the full documentation in `DEPLOYMENT_GUIDE.md`
