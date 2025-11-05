// API Configuration
const API_URL = 'http://localhost:8080';
const STORAGE_KEYS = {
  TOKEN: 'seo_validator_token',
  TOKEN_EXPIRY: 'seo_validator_token_expiry',
  ANALYSIS_LOCK: 'analysisLock',
  ANALYSIS_RESULT: 'analysisResult',
  ANALYSIS_ERROR: 'analysisError',
  LAST_SESSION: 'lastSession'
};

// UI Elements
const loading = document.getElementById('loading');
const preview = document.getElementById('preview');
const analyzing = document.getElementById('analyzing');
const locked = document.getElementById('locked');
const error = document.getElementById('error');
const results = document.getElementById('results');
const scoreValue = document.getElementById('score');
const scoreLabel = document.getElementById('scoreLabel');
const startAnalyzeBtn = document.getElementById('startAnalyzeBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const newSessionBtn = document.getElementById('newSessionBtn');
const retryBtn = document.getElementById('retryBtn');
const openReportBtn = document.getElementById('openReportBtn');

// Preview elements
const previewTitle = document.getElementById('previewTitle');
const previewTags = document.getElementById('previewTags');
const previewSynopsis = document.getElementById('previewSynopsis');
const previewContent = document.getElementById('previewContent');
const lockedDetails = document.getElementById('lockedDetails');

// Authentication helpers
async function getToken() {
  const result = await chrome.storage.local.get([STORAGE_KEYS.TOKEN, STORAGE_KEYS.TOKEN_EXPIRY]);
  const token = result[STORAGE_KEYS.TOKEN];
  const expiry = result[STORAGE_KEYS.TOKEN_EXPIRY];
  
  // Check if token exists and is not expired
  if (token && expiry && Date.now() < expiry) {
    return token;
  }
  
  // Token expired or doesn't exist, get new one
  return await loginAndGetToken();
}

async function loginAndGetToken() {
  try {
    // For now, use demo login (TODO: implement proper login UI)
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'demo@example.com',
        password: 'demo'
      })
    });
    
    if (!response.ok) {
      throw new Error('Authentication failed');
    }
    
    const data = await response.json();
    const token = data.token;
    const expiresIn = data.expiresIn || 86400; // 24 hours default
    const expiry = Date.now() + (expiresIn * 1000);
    
    // Store token
    await chrome.storage.local.set({
      [STORAGE_KEYS.TOKEN]: token,
      [STORAGE_KEYS.TOKEN_EXPIRY]: expiry
    });
    
    return token;
  } catch (err) {
    console.error('Login failed:', err);
    throw new Error('Failed to authenticate');
  }
}

// Helper functions for suggestions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function parseSuggestion(suggestion) {
  const trimmed = suggestion.trim();
  const lowerSuggestion = trimmed.toLowerCase();
  
  // Check if this is clearly a narrative explanation (not a copyable example)
  // Only use STRONG indicators of narrative/explanation
  const strongNarrativePatterns = [
    'sangat disarankan', 'tinjau kembali', 'perlu diperbaiki',
    'meskipun ini', 'akan membuat judul', 'ini adalah masalah',
    'fundamental yang perlu', 'disarankan untuk meninjau',
    'namun perlu', 'sebaiknya periksa'
  ];
  
  const hasStrongNarrative = strongNarrativePatterns.some(pattern => lowerSuggestion.includes(pattern));
  
  // If contains "contoh:" or ends with ":", it's introducing examples (instruction)
  if (lowerSuggestion.includes('contoh:') || lowerSuggestion.includes('alternatif:') || lowerSuggestion.endsWith(':')) {
    return {
      type: 'instruction',
      text: trimmed,
      copyText: null
    };
  }
  
  // Pattern 1: Text with character count - "..." (XX karakter)
  const charCountPattern = /^(.+?)\s*\((\d+)\s*karakter\)\s*$/i;
  const match = trimmed.match(charCountPattern);
  
  if (match) {
    const text = match[1].trim();
    
    // Only treat as instruction if:
    // 1. Has STRONG narrative indicators AND is long (>150 chars)
    // 2. OR has strong narrative AND ends with sentence-ending punctuation
    if (hasStrongNarrative && (text.length > 150 || /[\.!?]$/.test(text))) {
      return {
        type: 'instruction',
        text: trimmed,
        copyText: null
      };
    }
    
    // Otherwise it's a copyable example
    return {
      type: 'copyable',
      text: text,
      metadata: `${match[2]} karakter`,
      copyText: text
    };
  }
  
  // Pattern 2: Comma-separated tags - "Tag1, Tag2, Tag3" (5+ items)
  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map(t => t.trim()).filter(t => t);
    
    // If 5+ items and most are short (likely tags, not a sentence)
    // Allow some multi-word tags like "Aset Digital"
    if (parts.length >= 5) {
      const shortParts = parts.filter(p => p.length < 40 && p.split(' ').length <= 3);
      
      // If 80%+ of parts are short, it's likely a tag list
      if (shortParts.length / parts.length >= 0.8) {
        return {
          type: 'tags',
          tags: parts,
          copyText: trimmed
        };
      }
    }
  }
  
  // Default: Regular instruction
  return {
    type: 'instruction',
    text: trimmed,
    copyText: null
  };
}

function renderCopyableExample(example, index) {
  // Parse example to detect type (text with char count vs tags)
  const trimmed = example.trim();
  
  // Check if it's a tag list (comma-separated, 5+ items)
  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map(t => t.trim()).filter(t => t);
    if (parts.length >= 5) {
      const shortParts = parts.filter(p => p.length < 40 && p.split(' ').length <= 3);
      if (shortParts.length / parts.length >= 0.8) {
        // Render as tag chips
        return `
          <div class="suggestion-tags">
            <div class="tags-container">
              ${parts.map(tag => `
                <span class="tag-chip">
                  ${escapeHtml(tag)}
                  <button class="tag-copy-btn" data-copy="${escapeHtml(tag)}" title="Copy tag">📋</button>
                </span>
              `).join('')}
            </div>
            <button class="copy-all-btn" data-copy="${escapeHtml(trimmed)}" title="Copy all tags">
              📋 Copy All Tags
            </button>
          </div>
        `;
      }
    }
  }
  
  // Extract character count if present
  const charCountPattern = /^(.+?)\s*\((\d+)\s*karakter\)\s*$/i;
  const match = trimmed.match(charCountPattern);
  
  let text = trimmed;
  let metadata = null;
  
  if (match) {
    text = match[1].trim();
    metadata = `${match[2]} karakter`;
  }
  
  // Render as copyable text
  return `
    <div class="suggestion-copyable">
      <div class="copyable-header">
        <span class="copy-number">${index + 1}.</span>
        ${metadata ? `<span class="copy-meta">${metadata}</span>` : ''}
        <button class="copy-btn-small" data-copy="${escapeHtml(text)}" title="Copy to clipboard">
          📋
        </button>
      </div>
      <code class="copyable-text" data-copy="${escapeHtml(text)}" title="Click to copy">${escapeHtml(text)}</code>
    </div>
  `;
}

// Show/hide states
function showResults(data) {
  hideAllStates();
  results.classList.remove('hidden');
  
  // Display overall score from new API response
  const overallScore = data.overall_score || 0;
  scoreValue.textContent = overallScore;
  
  // Set label based on score
  let statusLabel = '';
  if (overallScore >= 80) {
    statusLabel = 'Excellent';
  } else if (overallScore >= 60) {
    statusLabel = 'Good';
  } else if (overallScore >= 40) {
    statusLabel = 'Fair';
  } else {
    statusLabel = 'Needs Work';
  }
  scoreLabel.textContent = statusLabel;
  
  // Display quick wins
  const quickWins = data.quick_wins || [];
  const quickWinsSection = document.getElementById('quickWinsSection');
  const quickWinsList = document.getElementById('quickWinsList');
  
  if (quickWins.length > 0) {
    quickWinsSection.style.display = 'block';
    let quickWinsHTML = '<ul class="bullet-list">';
    quickWins.forEach(win => {
      quickWinsHTML += `<li>${win}</li>`;
    });
    quickWinsHTML += '</ul>';
    quickWinsList.innerHTML = quickWinsHTML;
  } else {
    quickWinsSection.style.display = 'none';
  }
  
  // Display categories
  const categories = data.categories || {};
  const categoriesContainer = document.getElementById('categoriesContainer');
  let categoriesHTML = '';
  
  Object.keys(categories).forEach(categoryName => {
    const cat = categories[categoryName];
    const catScore = cat.score || 0;
    const catStatus = cat.status || 'Unknown';
    
    // Determine color based on score
    let colorClass = '';
    if (catScore >= 80) colorClass = 'status-excellent';
    else if (catScore >= 60) colorClass = 'status-good';
    else if (catScore >= 40) colorClass = 'status-fair';
    else colorClass = 'status-poor';
    
    categoriesHTML += `
      <div class="category-section">
        <div class="category-header">
          <h3 class="category-title">${categoryName.toUpperCase()}</h3>
          <div class="category-score">
            <span class="score-number ${colorClass}">${catScore}</span>
            <span class="status-badge ${colorClass}">${catStatus}</span>
          </div>
        </div>
        
        <div class="progress-bar-container">
          <div class="progress-bar ${colorClass}" style="width: ${catScore}%"></div>
        </div>
        
        ${cat.issues && cat.issues.length > 0 ? `
          <div class="issues-section">
            <h4 class="section-title">⚠️ Issues</h4>
            <ul class="bullet-list">
              ${cat.issues.map(issue => `<li>${issue}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${(cat.instructions && cat.instructions.length > 0) || (cat.examples && cat.examples.length > 0) ? `
          <div class="suggestions-section">
            <h4 class="section-title">💡 Suggestions</h4>
            ${cat.instructions && cat.instructions.length > 0 ? `
              <div class="instructions-list">
                ${cat.instructions.map(instruction => `
                  <div class="suggestion-instruction">${instruction}</div>
                `).join('')}
              </div>
            ` : ''}
            ${cat.examples && cat.examples.length > 0 ? `
              <div class="examples-list">
                ${cat.examples.map((example, idx) => renderCopyableExample(example, idx)).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}
        
        ${cat.rule_details && cat.rule_details.length > 0 ? `
          <div class="rule-details-collapsible">
            <button class="collapsible-header" data-collapsible-trigger>
              <span class="collapsible-icon">▶</span>
              <span>Detail Rules (${cat.rule_details.length})</span>
            </button>
            <div class="collapsible-content">
              ${cat.rule_details.map(rule => `
                <div class="rule-detail-item">
                  <div class="rule-header">
                    <strong>${rule.rule_id}</strong>
                    <span class="rule-score ${rule.passed ? 'passed' : 'failed'}">${rule.score}</span>
                  </div>
                  <div class="rule-severity">
                    <span class="severity-badge ${rule.severity}">${rule.severity}</span>
                  </div>
                  ${rule.reasoning ? `<p class="rule-reasoning">${rule.reasoning}</p>` : ''}
                  ${rule.issues && rule.issues.length > 0 ? `
                    <div class="rule-issues">
                      <strong>Issues:</strong>
                      <ul class="mini-list">
                        ${rule.issues.map(issue => `<li>${issue}</li>`).join('')}
                      </ul>
                    </div>
                  ` : ''}
                  ${(rule.instructions && rule.instructions.length > 0) || (rule.examples && rule.examples.length > 0) ? `
                    <div class="rule-suggestions">
                      <strong>Suggestions:</strong>
                      ${rule.instructions && rule.instructions.length > 0 ? `
                        ${rule.instructions.map(instruction => `
                          <div class="suggestion-instruction">${instruction}</div>
                        `).join('')}
                      ` : ''}
                      ${rule.examples && rule.examples.length > 0 ? `
                        ${rule.examples.map((example, idx) => renderCopyableExample(example, idx)).join('')}
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  });
  
  categoriesContainer.innerHTML = categoriesHTML || '<p class="no-data">No category data available</p>';
  
  // Setup collapsible event listeners after content is loaded
  setupCollapsibles();
  
  // Setup copy button event delegation
  setupCopyButtons();
  
  // Log full details for debugging
  console.log('Full Analysis:', data);
}

// Setup collapsible event listeners using event delegation
function setupCollapsibles() {
  const categoriesContainer = document.getElementById('categoriesContainer');
  
  // Remove any existing listeners to avoid duplicates
  categoriesContainer.removeEventListener('click', handleCollapsibleClick);
  
  // Add event listener with event delegation
  categoriesContainer.addEventListener('click', handleCollapsibleClick);
}

function handleCollapsibleClick(event) {
  // Find the closest collapsible header button
  const button = event.target.closest('[data-collapsible-trigger]');
  
  if (!button) return;
  
  // Toggle active state
  button.classList.toggle('active');
  
  // Get the content div (next sibling)
  const content = button.nextElementSibling;
  
  if (!content) return;
  
  // Toggle max-height for smooth animation
  if (content.style.maxHeight) {
    content.style.maxHeight = null;
  } else {
    content.style.maxHeight = content.scrollHeight + 'px';
  }
}

// Setup copy button functionality
function setupCopyButtons() {
  const categoriesContainer = document.getElementById('categoriesContainer');
  
  // Event delegation for copy buttons
  categoriesContainer.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (!copyBtn) return;
    
    e.stopPropagation();
    
    const textToCopy = copyBtn.getAttribute('data-copy');
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      
      // Visual feedback
      const originalText = copyBtn.textContent;
      const originalBg = copyBtn.style.background;
      
      copyBtn.textContent = '✓';
      copyBtn.style.background = '#34a853';
      
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.style.background = originalBg;
      }, 1500);
    } catch (error) {
      console.error('Copy failed:', error);
      copyBtn.textContent = '❌';
      setTimeout(() => {
        copyBtn.textContent = '📋';
      }, 1500);
    }
  });
  
  // Also allow clicking on copyable-text to copy
  categoriesContainer.addEventListener('click', async (e) => {
    const copyableText = e.target.closest('.copyable-text');
    if (!copyableText && !e.target.classList.contains('copyable-text')) return;
    
    const textToCopy = copyableText ? copyableText.getAttribute('data-copy') : e.target.getAttribute('data-copy');
    if (!textToCopy) return;
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      
      // Brief visual feedback on the text itself
      const element = copyableText || e.target;
      const originalBg = element.style.background;
      element.style.background = '#d1f4e0';
      
      setTimeout(() => {
        element.style.background = originalBg;
      }, 600);
    } catch (error) {
      console.error('Copy from text failed:', error);
    }
  });
}


// Show/Hide UI States
function hideAllStates() {
  loading.classList.add('hidden');
  preview.classList.add('hidden');
  analyzing.classList.add('hidden');
  locked.classList.add('hidden');
  error.classList.add('hidden');
  results.classList.add('hidden');
}

function showPreviewState() {
  hideAllStates();
  preview.classList.remove('hidden');
}

function showAnalyzingState() {
  hideAllStates();
  analyzing.classList.remove('hidden');
}

function showLockedState(lock) {
  hideAllStates();
  locked.classList.remove('hidden');
  if (lock && lock.articleTitle) {
    lockedDetails.innerHTML = `
      <p class="locked-article"><strong>Article:</strong> ${lock.articleTitle}...</p>
      <p class="locked-time"><strong>Started:</strong> ${Math.floor((Date.now() - lock.startTime) / 1000)}s ago</p>
    `;
  }
}

function showResultsState() {
  hideAllStates();
  results.classList.remove('hidden');
}

function showLoadingState() {
  hideAllStates();
  loading.classList.remove('hidden');
}

function showErrorState(message) {
  hideAllStates();
  error.classList.remove('hidden');
  document.querySelector('.error-message').textContent = message;
}

// Extract and display article preview
async function extractAndShowPreview() {
  try {
    showLoadingState();
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Check if we can send messages to this tab
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://')) {
      throw new Error('Cannot analyze Chrome system pages. Please navigate to an article page.');
    }
    
    // Try to send message with timeout
    let response;
    try {
      response = await Promise.race([
        chrome.tabs.sendMessage(tab.id, { action: 'extractArticle' }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Content script timeout')), 5000)
        )
      ]);
    } catch (msgError) {
      console.error('Message error:', msgError);
      
      // More helpful error message
      if (msgError.message && msgError.message.includes('Could not establish connection')) {
        throw new Error('Content script not loaded. Please refresh the page and try again.');
      } else if (msgError.message && msgError.message.includes('timeout')) {
        throw new Error('Page took too long to respond. Please refresh and try again.');
      } else {
        throw msgError;
      }
    }
    
    if (!response || !response.title) {
      throw new Error('No article found on this page');
    }
    
    // Store article data for later use
    window.currentArticleData = {
      url: response.url || tab.url,
      title: response.title,
      content: response.content,
      metaDescription: response.metaDescription,
      headings: response.headings,
      images: response.images,
      tags: response.tags || [],
      primary_keyword: response.primary_keyword || ''
    };
    
    window.currentTabId = tab.id;
    
    // Display preview
    previewTitle.textContent = response.title;
    previewTags.textContent = response.tags && response.tags.length > 0 
      ? `${response.tags.length} tags: ${response.tags.slice(0, 3).join(', ')}${response.tags.length > 3 ? '...' : ''}`
      : 'No tags';
    previewSynopsis.textContent = response.metaDescription 
      ? response.metaDescription.substring(0, 150) + (response.metaDescription.length > 150 ? '...' : '')
      : 'No synopsis';
    
    const wordCount = response.content.split(/\s+/).length;
    previewContent.textContent = `${wordCount} words`;
    
    showPreviewState();
    
  } catch (err) {
    console.error('Failed to extract article:', err);
    showErrorState(err.message || 'Failed to load article data');
  }
}

// Start analysis (send to background)
async function startAnalysis() {
  try {
    if (!window.currentArticleData) {
      throw new Error('No article data available');
    }
    
    console.log('Starting analysis...');
    
    // Send to background worker
    let response;
    try {
      response = await chrome.runtime.sendMessage({
        action: 'startAnalysis',
        data: window.currentArticleData,
        tabId: window.currentTabId
      });
    } catch (bgError) {
      console.error('Background communication error:', bgError);
      throw new Error('Could not communicate with background script. Please reload the extension.');
    }
    
    console.log('Background response:', response);
    
    if (!response) {
      throw new Error('No response from background script. Please reload the extension.');
    }
    
    if (response.locked) {
      showLockedState(response.lock);
    } else if (response.success) {
      showAnalyzingState();
      // Start polling for results
      pollForResults();
    } else {
      throw new Error('Failed to start analysis');
    }
    
  } catch (err) {
    console.error('Failed to start analysis:', err);
    showErrorState(err.message || 'Failed to start analysis');
  }
}

// Poll for results
let pollInterval = null;

function pollForResults() {
  // Clear any existing interval
  if (pollInterval) {
    clearInterval(pollInterval);
  }
  
  pollInterval = setInterval(async () => {
    try {
      // Get fresh storage data each time
      const storage = await chrome.storage.local.get([
        STORAGE_KEYS.ANALYSIS_RESULT,
        STORAGE_KEYS.ANALYSIS_ERROR,
        STORAGE_KEYS.ANALYSIS_LOCK
      ]);
      
      const lock = storage[STORAGE_KEYS.ANALYSIS_LOCK];
      
      // Calculate actual elapsed time from lock start time
      let elapsed = 0;
      if (lock && lock.startTime) {
        elapsed = Math.floor((Date.now() - lock.startTime) / 1000); // in seconds
      }
      
      // Update status message based on elapsed time
      let statusMessage = '';
      if (elapsed < 30) {
        statusMessage = `Initializing analysis... (${elapsed}s)`;
      } else if (elapsed < 60) {
        statusMessage = `Processing with AI... (${elapsed}s)`;
      } else if (elapsed < 120) {
        statusMessage = `AI is analyzing content... (${elapsed}s)`;
      } else if (elapsed < 180) {
        statusMessage = `Still processing... This may take up to 5 minutes (${elapsed}s)`;
      } else if (elapsed < 300) {
        statusMessage = `Almost done... (${elapsed}s / ~5 min)`;
      } else {
        statusMessage = `Taking longer than usual... (${elapsed}s)`;
      }
      
      // Update UI with status
      const statusTextEl = document.querySelector('.status-text');
      if (statusTextEl) {
        statusTextEl.textContent = statusMessage;
      }
      
      console.log(`Polling for results... (${elapsed}s)`);
      
      // Check for results FIRST (highest priority)
      if (storage[STORAGE_KEYS.ANALYSIS_RESULT]) {
        clearInterval(pollInterval);
        pollInterval = null;
        console.log('Results received:', storage[STORAGE_KEYS.ANALYSIS_RESULT]);
        
        // Store in lastSession for persistence
        await chrome.storage.local.set({
          [STORAGE_KEYS.LAST_SESSION]: storage[STORAGE_KEYS.ANALYSIS_RESULT]
        });
        console.log('Results saved to lastSession');
        
        showResults(storage[STORAGE_KEYS.ANALYSIS_RESULT]);
        
        // Clear temporary result (but keep lastSession)
        await chrome.storage.local.remove([STORAGE_KEYS.ANALYSIS_RESULT]);
        return; // Exit immediately
      }
      
      // Check for errors
      if (storage[STORAGE_KEYS.ANALYSIS_ERROR]) {
        clearInterval(pollInterval);
        pollInterval = null;
        console.error('Analysis error:', storage[STORAGE_KEYS.ANALYSIS_ERROR]);
        showErrorState(storage[STORAGE_KEYS.ANALYSIS_ERROR]);
        await chrome.storage.local.remove([STORAGE_KEYS.ANALYSIS_ERROR]);
        return; // Exit immediately
      }
      
      // Check for timeout (6 minutes = 360 seconds since start)
      if (lock && lock.isRunning && lock.startTime) {
        const elapsedMs = Date.now() - lock.startTime;
        if (elapsedMs > 360000) {
          clearInterval(pollInterval);
          pollInterval = null;
          console.warn('Analysis timed out after 6 minutes');
          showErrorState('Analysis timed out after 6 minutes. The AI service may be overloaded. Please try again.');
          // Tell background to release lock
          try {
            await chrome.runtime.sendMessage({ action: 'checkTimeout' });
          } catch (e) {
            console.warn('Could not signal timeout to background:', e);
          }
          return;
        }
      }
      
      // If lock is released but no result/error, something went wrong
      if (!lock || !lock.isRunning) {
        clearInterval(pollInterval);
        pollInterval = null;
        console.warn('Lock released but no result found');
        showErrorState('Analysis completed but no result was found. Please try again.');
        return;
      }
      
    } catch (err) {
      console.error('Polling error:', err);
      // Don't stop polling on errors, just log them
    }
  }, 1000); // Poll every second
}

// Initialize popup
async function initialize() {
  try {
    console.log('Initializing popup...');
    
    // Check if analysis is already running
    let lock = null;
    try {
      lock = await chrome.runtime.sendMessage({ action: 'getLock' });
      console.log('Current lock:', lock);
    } catch (bgError) {
      console.warn('Could not communicate with background script:', bgError);
      // Background script might not be ready yet, continue anyway
      // Check storage directly as fallback
      const lockStorage = await chrome.storage.local.get([STORAGE_KEYS.ANALYSIS_LOCK]);
      lock = lockStorage[STORAGE_KEYS.ANALYSIS_LOCK];
      console.log('Lock from storage:', lock);
    }
    
    if (lock && lock.isRunning) {
      // Analysis in progress
      console.log('Analysis already running, showing analyzing state');
      showAnalyzingState();
      pollForResults();
    } else {
      // Check if we have cached results or last session
      const storage = await chrome.storage.local.get([
        STORAGE_KEYS.ANALYSIS_RESULT,
        STORAGE_KEYS.LAST_SESSION
      ]);
      
      if (storage[STORAGE_KEYS.ANALYSIS_RESULT]) {
        // Fresh result just completed
        console.log('Showing fresh results');
        
        // Save to lastSession
        await chrome.storage.local.set({
          [STORAGE_KEYS.LAST_SESSION]: storage[STORAGE_KEYS.ANALYSIS_RESULT]
        });
        
        showResults(storage[STORAGE_KEYS.ANALYSIS_RESULT]);
        await chrome.storage.local.remove([STORAGE_KEYS.ANALYSIS_RESULT]);
      } else if (storage[STORAGE_KEYS.LAST_SESSION]) {
        // Previous session exists - show it
        console.log('Showing last session results');
        showResults(storage[STORAGE_KEYS.LAST_SESSION]);
      } else {
        // No results, show preview
        await extractAndShowPreview();
      }
    }
    
  } catch (err) {
    console.error('Initialization failed:', err);
    showErrorState('Failed to initialize extension: ' + err.message);
  }
}

// New Session - Clear last session and start fresh
async function startNewSession() {
  try {
    console.log('Starting new session...');
    
    // Clear last session and any temporary data
    await chrome.storage.local.remove([
      STORAGE_KEYS.LAST_SESSION,
      STORAGE_KEYS.ANALYSIS_RESULT,
      STORAGE_KEYS.ANALYSIS_ERROR
    ]);
    
    console.log('Session cleared, showing preview');
    
    // Show preview for new analysis
    await extractAndShowPreview();
    
  } catch (err) {
    console.error('Failed to start new session:', err);
    showErrorState('Failed to start new session: ' + err.message);
  }
}

// Open Full Report in new tab
async function openFullReport() {
  try {
    console.log('Opening full report...');
    
    // Get current results from storage
    const storage = await chrome.storage.local.get([STORAGE_KEYS.LAST_SESSION]);
    
    if (!storage[STORAGE_KEYS.LAST_SESSION]) {
      console.error('No results to display');
      showErrorState('No analysis results available to display.');
      return;
    }
    
    // Generate session ID (timestamp)
    const sessionId = Date.now();
    
    // Store results with session ID for report page
    await chrome.storage.local.set({
      [`report_${sessionId}`]: storage[STORAGE_KEYS.LAST_SESSION]
    });
    
    console.log(`Report data stored with session ID: ${sessionId}`);
    
    // Open report page in new tab
    const reportUrl = chrome.runtime.getURL(`report/report.html?session=${sessionId}`);
    
    await chrome.tabs.create({ url: reportUrl });
    
    console.log('Report opened successfully');
  } catch (error) {
    console.error('Error opening report:', error);
    showErrorState('Failed to open report: ' + error.message);
  }
}

// Event listeners
startAnalyzeBtn.addEventListener('click', startAnalysis);
newSessionBtn.addEventListener('click', startNewSession);
analyzeBtn.addEventListener('click', () => {
  // Re-analyze: clear session and start fresh
  startNewSession();
});
retryBtn.addEventListener('click', extractAndShowPreview);
openReportBtn.addEventListener('click', openFullReport);

// Initialize on load
initialize();

