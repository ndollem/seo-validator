# SEO Validator Chrome Extension

Chrome Manifest V3 extension that analyzes article SEO compliance for Liputan6 CMS and published articles.

## Overview

This extension provides a seamless UI for editors to validate their articles against SEO standards before publishing. It works on both CMS backend forms and published articles, extracting content and sending it to the API for AI-powered analysis.

### Key Features

- 🎯 **Dual Mode Support**: Works on CMS forms and published articles
- 📊 **Real-time Preview**: Shows article data before analysis
- 🔄 **Background Processing**: Async analysis doesn't block UI
- 💾 **Persistent Results**: Last session cached for quick access
- 📋 **Copyable Suggestions**: One-click copy for titles, tags, etc.
- 📄 **Full Reports**: Expandable detailed view in new tab
- 🔔 **Notifications**: Desktop alerts when analysis completes
- 🔒 **Concurrent Safety**: Prevents multiple simultaneous analyses

## Architecture

```
ext/
├── manifest.json          # Extension configuration (Manifest V3)
├── popup.html            # Main popup UI structure
├── popup.js              # Popup logic & UI state management
├── popup.css             # Popup styles (400px width)
├── content.js            # Content extraction from web pages
├── background.js         # Service worker (async operations)
├── report/               # Full report page
│   ├── report.html      # Printable report layout
│   ├── report.js        # Report rendering logic
│   └── report.css       # Report styles (full width)
└── img/                  # Icons & favicons
    ├── favicon-*.png    # Various sizes (16x16 to 96x96)
    └── android/apple/ms-icon-*.png
```

## Installation

### Development Setup

1. **Load extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable **"Developer mode"** (toggle in top-right)
   - Click **"Load unpacked"**
   - Select the `ext` folder from this project
   - Extension icon should appear in toolbar

2. **Pin extension** (optional):
   - Click the puzzle icon in Chrome toolbar
   - Find "SEO Validator"
   - Click pin icon to keep it visible

### Verify Installation

1. Click the extension icon
2. You should see the SEO Validator popup
3. Navigate to any article page
4. Extension should show article preview

## How to Use

### For CMS Backend (Editor Mode)

1. **Open CMS article form** in Liputan6 backend
   - URL typically contains `/dashboard/articles/`
   
2. **Fill in article fields**:
   - Title (`input[name="title"]`)
   - Short Description (`textarea[name="short_desc"]`)
   - Tags (JSON format in `#tag_json`)
   - Content sections (`textarea[name="sections[N][content]"]`)
   - Page breaks (`input.cccp-form__input_pagebreak`)

3. **Click extension icon** to open popup

4. **Review preview**:
   - Title, tags, synopsis, word count
   - Verify data extraction is correct

5. **Click "Analyze Article"**

6. **Wait for analysis** (20-60 seconds):
   - Popup shows progress
   - You can close popup and wait for notification
   - Desktop notification appears when complete

7. **Review results**:
   - Overall score (0-100)
   - Quick wins (top 3 improvements)
   - Category scores with issues
   - Expand "Detail Rules" for specific feedback

8. **Copy suggestions**:
   - Click 📋 icon to copy examples
   - Paste directly into CMS fields

9. **Open full report** (optional):
   - Click "📄 Open Full Report" button
   - Opens printable view in new tab

### For Published Articles

1. **Navigate to published article** on Liputan6.com

2. **Click extension icon**

3. Extension extracts from:
   - `<meta property="og:title">` → Title
   - `<meta name="description">` → Synopsis
   - `<meta name="keywords">` → Tags
   - `<article>` or `.article-content-body` → Content
   - `.article-content-body__item-title` → H2 headings

4. **Follow same analysis steps** as CMS mode

## Extension Components

### 1. Manifest V3 Configuration

**File**: `manifest.json`

```json
{
  "manifest_version": 3,
  "name": "SEO Article Validator",
  "version": "1.0.0",
  "permissions": [
    "activeTab",      // Read current page content
    "storage",        // Store results & session
    "notifications"   // Desktop alerts
  ],
  "host_permissions": [
    "http://*/",      // Access all HTTP pages
    "https://*/"      // Access all HTTPS pages
  ],
  "action": {
    "default_popup": "popup.html"
  },
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content.js"],
    "run_at": "document_idle"
  }]
}
```

### 2. Content Script (content.js)

**Purpose**: Extract article data from web pages

**Detection Logic**:
```javascript
function isCMSFormPage() {
  return document.querySelector('input[name="title"]') !== null ||
         document.querySelector('textarea[name="short_desc"]') !== null;
}
```

**CMS Form Extraction**:
- Title: `input[name="title"]`
- Synopsis: `textarea[name="short_desc"]`
- Tags: `input#tag_json` (JSON parsed)
- Content: `textarea[name="sections[N][content]"]` (all sections)
- H2 Headings: `input.cccp-form__input_pagebreak` (page break sections)
- H3+ Headings: Extracted from HTML content in textareas

**Published Article Extraction**:
- Title: `meta[property="og:title"]` or `<title>`
- Synopsis: `meta[name="description"]`
- Tags: `meta[name="keywords"]` (comma-separated)
- Content: `article` or `.article-content-body` text
- H2 Headings: `.article-content-body__item-title`
- H3+ Headings: `h3, h4, h5, h6` within article

**Heading Hierarchy**:
```javascript
const headings = [
  { level: 'h1', text: title },      // Title is always H1
  ...pageBreaks.map(text => ({ level: 'h2', text })),  // Page breaks = H2
  ...contentHeadings                  // H3-H6 from body
];
```

### 3. Popup UI (popup.js/html/css)

**Purpose**: Main user interface and state management

**UI States**:
- 📄 **Preview**: Shows article data before analysis
- ⏳ **Analyzing**: Progress indicator during API call
- ✅ **Results**: Display analysis with scores
- 🔒 **Locked**: Another analysis in progress
- ❌ **Error**: Show error message
- 🔄 **Loading**: Initial data extraction

**Storage Keys**:
```javascript
const STORAGE_KEYS = {
  TOKEN: 'seo_validator_token',
  TOKEN_EXPIRY: 'seo_validator_token_expiry',
  ANALYSIS_LOCK: 'analysisLock',
  ANALYSIS_RESULT: 'analysisResult',
  ANALYSIS_ERROR: 'analysisError',
  LAST_SESSION: 'lastSession'
};
```

**Result Polling**:
```javascript
// Polls every 1 second for results
pollInterval = setInterval(async () => {
  const storage = await chrome.storage.local.get([
    STORAGE_KEYS.ANALYSIS_RESULT,
    STORAGE_KEYS.ANALYSIS_ERROR,
    STORAGE_KEYS.ANALYSIS_LOCK
  ]);
  
  if (storage[STORAGE_KEYS.ANALYSIS_RESULT]) {
    showResults(storage[STORAGE_KEYS.ANALYSIS_RESULT]);
  }
}, 1000);
```

**Copy Functionality**:
- Detects examples with `(XX karakter)` format
- Detects comma-separated tag lists
- Click 📋 button or text to copy
- Visual feedback (✓ checkmark)

### 4. Background Service Worker (background.js)

**Purpose**: Handle async API calls and lock management

**Lock Mechanism**:
```javascript
const LOCK_TIMEOUT = 360000; // 6 minutes max

async function acquireLock(tabId, articleTitle) {
  const lock = await getLock();
  
  if (lock && lock.isRunning) {
    // Check if expired
    if (Date.now() - lock.startTime > LOCK_TIMEOUT) {
      await releaseLock();
    } else {
      return { success: false, lock }; // Already locked
    }
  }
  
  // Acquire new lock
  const newLock = {
    isRunning: true,
    tabId,
    articleTitle: articleTitle.substring(0, 50),
    startTime: Date.now()
  };
  
  await chrome.storage.local.set({
    analysisLock: newLock
  });
  
  return { success: true };
}
```

**Analysis Flow**:
```javascript
async function runAnalysisInBackground(articleData, tabId) {
  try {
    const token = await getToken();
    
    const response = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(articleData)
    });
    
    const result = await response.json();
    
    // Store result
    await chrome.storage.local.set({ 
      analysisResult: result,
      lastSession: result
    });
    
    // Release lock
    await releaseLock();
    
    // Notify user
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'img/android-icon-48x48.png',
      title: '✅ SEO Analysis Complete!',
      message: `Score: ${result.overall_score}/100`,
      priority: 2
    });
    
    // Focus tab
    await chrome.tabs.update(tabId, { active: true });
    
  } catch (error) {
    // Store error and notify
    await chrome.storage.local.set({ 
      analysisError: error.message 
    });
    await releaseLock();
  }
}
```

### 5. Full Report Page (report/)

**Purpose**: Printable, detailed analysis view

**Features**:
- Full-width layout (max 1200px)
- All categories expanded by default
- Print-friendly styles (`@media print`)
- Export to JSON button
- Back to extension link

**URL Format**:
```
chrome-extension://[EXTENSION_ID]/report/report.html?session=1234567890
```

**Data Loading**:
```javascript
async function loadResults(sessionId) {
  const storageKey = `report_${sessionId}`;
  const storage = await chrome.storage.local.get([storageKey]);
  return storage[storageKey];
}
```

**Printing**:
- Click "🖨️ Print Report" button
- Uses `window.print()`
- CSS hides buttons and non-printable elements

## Configuration

### API URL

**File**: `popup.js` (line 2)

```javascript
const API_URL = 'http://localhost:8080';  // Change for production
```

For production deployment:
```javascript
const API_URL = 'https://your-api-domain.com';
```

### Timeout Settings

**File**: `background.js`

```javascript
const LOCK_TIMEOUT = 360000; // 6 minutes (360,000ms)
```

**File**: `popup.js`

```javascript
// Polling interval
pollInterval = setInterval(checkResults, 1000); // Every 1 second

// Timeout check
if (elapsedMs > 360000) {
  showError('Analysis timed out after 6 minutes');
}
```

### Storage Persistence

**Popup Reopening**:
- Last session results cached in `chrome.storage.local`
- Popup shows previous results when reopened
- Click "New Session" to clear and start fresh

## UI Components

### Score Display

```html
<div class="score-card">
  <div class="score-circle">
    <span class="score-value" id="score">85</span>
  </div>
  <p class="score-label">Excellent</p>
</div>
```

**Score Ranges**:
- 80-100: Excellent (green)
- 60-79: Good (orange)
- 40-59: Fair (yellow)
- 0-39: Poor (red)

### Category Cards

```html
<div class="category-section">
  <div class="category-header">
    <h3>TITLE</h3>
    <div class="category-score">
      <span class="score-number">85</span>
      <span class="status-badge">Excellent</span>
    </div>
  </div>
  
  <div class="progress-bar-container">
    <div class="progress-bar" style="width: 85%"></div>
  </div>
  
  <div class="issues-section">
    <h4>⚠️ Issues</h4>
    <ul>
      <li>Issue description</li>
    </ul>
  </div>
  
  <div class="suggestions-section">
    <h4>💡 Suggestions</h4>
    <!-- Instructions (narrative) -->
    <div class="suggestion-instruction">
      Persingkat judul menjadi 50-70 karakter
    </div>
    <!-- Examples (copyable) -->
    <div class="suggestion-copyable">
      <button class="copy-btn" data-copy="...">📋</button>
      <code>Bitcoin Kini Jadi Pilihan (45 karakter)</code>
    </div>
  </div>
</div>
```

### Collapsible Rule Details

```html
<div class="rule-details-collapsible">
  <button class="collapsible-header" data-collapsible-trigger>
    <span class="collapsible-icon">▶</span>
    <span>Detail Rules (2)</span>
  </button>
  <div class="collapsible-content">
    <!-- Rule details here -->
  </div>
</div>
```

## Development

### Testing Locally

1. **Load extension** in Chrome (see Installation)

2. **Test on CMS form**:
   - Navigate to Liputan6 CMS
   - Open article form
   - Click extension icon
   - Verify data extraction

3. **Test on published article**:
   - Navigate to Liputan6.com article
   - Click extension icon
   - Verify extraction

4. **Check DevTools Console** (F12):
   ```javascript
   // Check for errors
   console.log('Extension loaded');
   ```

### Debugging

**Popup Debug**:
1. Right-click extension icon → "Inspect popup"
2. Opens DevTools for popup
3. Check Console, Network tabs

**Content Script Debug**:
1. Open page where extraction fails
2. Press F12 to open DevTools
3. Check Console for errors
4. Verify selectors:
   ```javascript
   document.querySelector('input[name="title"]')
   document.querySelector('.article-content-body')
   ```

**Background Script Debug**:
1. Go to `chrome://extensions/`
2. Find "SEO Validator"
3. Click "Inspect views: service worker"
4. Check Console for background logs

**Storage Inspection**:
```javascript
// In DevTools Console (any context)
chrome.storage.local.get(null, (items) => {
  console.log('All storage:', items);
});

// Clear storage
chrome.storage.local.clear();
```

### Modifying Extraction Logic

**File**: `content.js`

**Add new CMS field**:
```javascript
function extractFromCMSForm() {
  // Add your field
  const customField = document.querySelector('input[name="custom_field"]');
  const customValue = customField?.value || '';
  
  return {
    // ... existing fields
    customField: customValue
  };
}
```

**Add new published article selector**:
```javascript
function extractFromPublishedArticle() {
  // Add custom extraction
  const author = document.querySelector('.article-author')?.textContent || '';
  
  return {
    // ... existing fields
    author
  };
}
```

### Customizing UI

**Colors** (`popup.css`):
```css
:root {
  --primary: #4285f4;    /* Blue */
  --success: #34a853;    /* Green */
  --warning: #fbbc04;    /* Yellow */
  --error: #ea4335;      /* Red */
}
```

**Popup Width**:
```css
body {
  width: 400px;  /* Change to desired width */
}
```

**Add Custom Button**:
```html
<!-- popup.html -->
<button id="myCustomBtn" class="btn-primary">
  Custom Action
</button>
```

```javascript
// popup.js
document.getElementById('myCustomBtn').addEventListener('click', () => {
  // Your custom logic
  console.log('Custom button clicked');
});
```

## Troubleshooting

### Extension Issues

**1. Extension not loading**
```bash
# Check for errors in chrome://extensions/
# Look for red "Errors" button
# Fix manifest.json syntax
```

**2. Popup blank or won't open**
```bash
# Right-click icon → Inspect popup
# Check Console for JavaScript errors
# Verify API_URL is correct
```

**3. Content not extracted**
```bash
# Open page and press F12
# Check Console for content.js errors
# Verify page structure matches selectors
# Test selectors in Console:
document.querySelector('input[name="title"]')
```

**4. Analysis not starting**
```bash
# Check API is running: curl http://localhost:8080/health
# Check network tab in popup DevTools
# Verify no CORS errors
# Check background.js Console
```

**5. Results not showing**
```bash
# Check storage:
chrome.storage.local.get(['analysisResult'], console.log)

# Check for polling errors in Console
# Verify API returned 200 status
```

### Common Errors

**"Could not establish connection"**
- Content script not loaded on page
- Solution: Reload page, then click extension

**"No article found on this page"**
- Page doesn't match CMS or article structure
- Solution: Check if selectors exist on page

**"Analysis timed out"**
- API took > 6 minutes (likely hung)
- Solution: Check API logs, restart API

**CORS errors**
- API not allowing chrome-extension:// origin
- Solution: Check ALLOWED_ORIGINS in API .env

## Deployment

### Prepare for Production

1. **Update API URL**:
   ```javascript
   // popup.js
   const API_URL = 'https://production-api.com';
   
   // background.js
   const API_URL = 'https://production-api.com';
   ```

2. **Update manifest version**:
   ```json
   {
     "version": "1.0.0"  // Increment for each release
   }
   ```

3. **Remove debug code**:
   ```javascript
   // Remove or comment out console.log statements
   // console.log('Debug info'); ❌
   ```

4. **Test thoroughly**:
   - Test on production CMS
   - Test on production articles
   - Test all features (analyze, copy, report)

### Package Extension

```bash
# Navigate to extension directory
cd ext

# Create ZIP for Chrome Web Store
zip -r seo-validator-v1.0.0.zip . -x "*.DS_Store" "node_modules/*"

# Or create ZIP excluding unnecessary files
zip -r seo-validator.zip \
  manifest.json \
  popup.html popup.js popup.css \
  content.js background.js \
  report/ img/
```

### Publish to Chrome Web Store

1. **Go to** [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)

2. **Create Developer Account** (one-time $5 fee)

3. **Click "New Item"**

4. **Upload ZIP file**

5. **Fill in details**:
   - Name: SEO Article Validator
   - Description: (copy from manifest)
   - Category: Productivity
   - Language: Indonesian
   - Screenshots: (capture popup, results, report)
   - Promotional images: 1280x800 and 440x280

6. **Set pricing**: Free

7. **Submit for review** (usually 1-3 days)

### Enterprise Deployment (Internal)

For internal use without Web Store:

1. **Host extension files** on company server

2. **Share .crx file** or ZIP with team

3. **Install via Enterprise Policy** (recommended):
   ```json
   {
     "ExtensionInstallForcelist": [
       "extension_id;https://company.com/updates.xml"
     ]
   }
   ```

4. **Or manual installation**:
   - Users go to `chrome://extensions/`
   - Enable Developer mode
   - Load unpacked from shared network drive

## Performance

### Extension Resource Usage

- **Memory**: ~10-20 MB (idle)
- **Memory**: ~30-50 MB (during analysis)
- **Storage**: ~5-10 KB per analysis result
- **Network**: 1 API call per analysis (~50-100 KB)

### Optimization Tips

1. **Reduce polling frequency**:
   ```javascript
   // Change from 1s to 2s
   pollInterval = setInterval(checkResults, 2000);
   ```

2. **Clear old storage**:
   ```javascript
   // Auto-clear reports older than 7 days
   function cleanOldReports() {
     const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
     // ... cleanup logic
   }
   ```

3. **Lazy load report CSS**:
   ```html
   <link rel="preload" href="report.css" as="style">
   ```

## Permissions Explained

| Permission | Reason | Used In |
|------------|--------|---------|
| `activeTab` | Read current page content | content.js |
| `storage` | Store analysis results & session | popup.js, background.js |
| `notifications` | Desktop alerts when complete | background.js |
| `http://*/, https://*/` | Access all pages for extraction | content.js |

**Privacy**: Extension does NOT:
- Track user activity
- Send data to third parties
- Access data from other tabs
- Run when not actively used

## File Reference

| File | Lines | Purpose |
|------|-------|---------|
| `manifest.json` | 39 | Extension configuration |
| `popup.html` | 125 | Popup UI structure |
| `popup.js` | 884 | Popup logic & state |
| `popup.css` | 779 | Popup styles |
| `content.js` | 229 | Content extraction |
| `background.js` | 271 | Service worker |
| `report/report.html` | 117 | Full report structure |
| `report/report.js` | 398 | Report rendering |
| `report/report.css` | 659 | Report styles |

## Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome 88+ | ✅ Full | Manifest V3 supported |
| Edge 88+ | ✅ Full | Chromium-based |
| Brave 1.20+ | ✅ Full | Chromium-based |
| Opera 74+ | ✅ Full | Chromium-based |
| Firefox | ❌ Not supported | Requires MV3 porting |

## Support & Resources

- **Chrome Extension Docs**: https://developer.chrome.com/docs/extensions/
- **Manifest V3 Migration**: https://developer.chrome.com/docs/extensions/mv3/intro/
- **Chrome Storage API**: https://developer.chrome.com/docs/extensions/reference/storage/
- **Content Scripts**: https://developer.chrome.com/docs/extensions/mv3/content_scripts/

## Future Enhancements

- [ ] Real-time validation during typing
- [ ] Keyboard shortcuts (Ctrl+Shift+S)
- [ ] Dark mode
- [ ] Multi-language support
- [ ] Offline mode with cached rules
- [ ] Inline editing with suggestions
- [ ] Export to PDF
- [ ] Integration with CMS save button