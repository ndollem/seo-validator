/**
 * SEO Validator - Full Report Page
 * Displays analysis results in a spacious, printable format
 */

// DOM Elements
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const mainContent = document.getElementById('mainContent');
const errorMessage = document.getElementById('errorMessage');

// Header elements
const articleTitle = document.getElementById('articleTitle');
const articleUrl = document.getElementById('articleUrl');
const analysisDate = document.getElementById('analysisDate');
const contentType = document.getElementById('contentType');
const contentTypeContainer = document.getElementById('contentTypeContainer');

// Content elements
const overallScore = document.getElementById('overallScore');
const scoreStatus = document.getElementById('scoreStatus');
const summaryContent = document.getElementById('summaryContent');
const quickWinsList = document.getElementById('quickWinsList');
const quickWinsSection = document.getElementById('quickWinsSection');
const categoriesContainer = document.getElementById('categoriesContainer');
const footerTime = document.getElementById('footerTime');

// Action buttons
const printBtn = document.getElementById('printBtn');
const exportBtn = document.getElementById('exportBtn');
const backLink = document.getElementById('backLink');
const backToExtension = document.getElementById('backToExtension');

// Store report data
let reportData = null;

// Initialize
document.addEventListener('DOMContentLoaded', initialize);

async function initialize() {
  try {
    console.log('Initializing report page...');
    
    // Get session ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session');
    
    if (!sessionId) {
      throw new Error('No session ID provided');
    }
    
    console.log('Loading session:', sessionId);
    
    // Load results from storage
    const results = await loadResults(sessionId);
    
    if (!results) {
      throw new Error('No results found for this session');
    }
    
    reportData = results;
    
    // Render the report
    renderReport(results);
    
    // Setup event listeners
    setupEventListeners();
    
    // Show main content
    loadingState.classList.add('hidden');
    mainContent.classList.remove('hidden');
    
  } catch (error) {
    console.error('Error initializing report:', error);
    showError(error.message);
  }
}

async function loadResults(sessionId) {
  try {
    const storageKey = `report_${sessionId}`;
    const storage = await chrome.storage.local.get([storageKey]);
    
    if (storage[storageKey]) {
      console.log('Results loaded successfully');
      return storage[storageKey];
    }
    
    return null;
  } catch (error) {
    console.error('Error loading results from storage:', error);
    return null;
  }
}

function renderReport(data) {
  console.log('Rendering report with data:', data);
  
  // Render header info
  renderHeader(data);
  
  // Render overall score
  renderOverallScore(data);
  
  // Render summary
  renderSummary(data);
  
  // Render quick wins
  renderQuickWins(data);
  
  // Render categories
  renderCategories(data);
  
  // Set footer time
  footerTime.textContent = new Date().toLocaleString('id-ID');
}

function renderHeader(data) {
  // Extract article info from URL or use placeholder
  const url = data.url || '';
  const title = extractTitleFromUrl(url) || 'Article Analysis';
  
  articleTitle.textContent = title;
  articleUrl.href = url;
  articleUrl.textContent = url || 'No URL available';
  
  const now = new Date();
  analysisDate.textContent = now.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  // Content type
  if (data.content_type) {
    contentType.textContent = data.content_type;
    contentTypeContainer.classList.remove('hidden');
  } else {
    contentTypeContainer.classList.add('hidden');
  }
}

function extractTitleFromUrl(url) {
  if (!url) return null;
  try {
    const parts = url.split('/');
    const lastPart = parts[parts.length - 1] || parts[parts.length - 2];
    return lastPart.replace(/-/g, ' ').replace(/_/g, ' ');
  } catch (error) {
    return null;
  }
}

function renderOverallScore(data) {
  const score = data.overall_score || 0;
  overallScore.textContent = score;
  
  // Determine status
  let status = 'Poor';
  let colorClass = 'poor';
  
  if (score >= 80) {
    status = 'Excellent';
    colorClass = 'excellent';
  } else if (score >= 60) {
    status = 'Good';
    colorClass = 'good';
  } else if (score >= 40) {
    status = 'Fair';
    colorClass = 'fair';
  }
  
  scoreStatus.textContent = status;
  
  // Add color class to score circle
  const scoreCircle = document.querySelector('.score-circle-large');
  scoreCircle.classList.add(colorClass);
}

function renderSummary(data) {
  const summary = data.summary || 'No summary available.';
  summaryContent.textContent = summary;
}

function renderQuickWins(data) {
  const quickWins = data.quick_wins || [];
  
  if (quickWins.length === 0) {
    quickWinsSection.classList.add('hidden');
    return;
  }
  
  quickWinsList.innerHTML = quickWins.map((win, index) => `
    <div class="quick-win-item">
      <strong>${index + 1}.</strong> ${win}
    </div>
  `).join('');
}

function renderCategories(data) {
  const categories = data.categories || {};
  
  if (Object.keys(categories).length === 0) {
    categoriesContainer.innerHTML = '<p>No category data available.</p>';
    return;
  }
  
  const categoryOrder = ['title', 'synopsis', 'content', 'hashtags', 'metadata'];
  
  const categoriesHTML = categoryOrder.map(categoryKey => {
    const category = categories[categoryKey];
    if (!category) return '';
    
    return renderCategory(categoryKey, category);
  }).join('');
  
  categoriesContainer.innerHTML = categoriesHTML;
}

function renderCategory(categoryName, category) {
  const score = category.score || 0;
  const status = category.status || 'Unknown';
  const issues = category.issues || [];
  const suggestions = category.suggestions || [];
  const ruleDetails = category.rule_details || [];
  
  // Determine color class
  let colorClass = 'poor';
  if (score >= 80) colorClass = 'excellent';
  else if (score >= 60) colorClass = 'good';
  else if (score >= 40) colorClass = 'fair';
  
  return `
    <div class="category-card">
      <div class="category-header">
        <h3 class="category-title">${categoryName.toUpperCase()}</h3>
        <div class="category-score-display">
          <span class="category-score-number ${colorClass}">${score}</span>
          <span class="category-status-badge ${colorClass.toLowerCase()}">${status}</span>
        </div>
      </div>
      
      <div class="progress-bar-container">
        <div class="progress-bar ${colorClass}" style="width: ${score}%"></div>
      </div>
      
      <div class="category-content">
        ${issues.length > 0 ? `
          <div class="category-section issues-section">
            <h4 class="section-title">⚠️ Issues</h4>
            <ul class="bullet-list">
              ${issues.map(issue => `<li>${issue}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${suggestions.length > 0 ? `
          <div class="category-section suggestions-section">
            <h4 class="section-title">💡 Suggestions</h4>
            <ul class="bullet-list">
              ${suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${ruleDetails.length > 0 ? `
          <div class="category-section rule-details-section">
            <h4 class="section-title">📋 Rule Details (${ruleDetails.length})</h4>
            ${ruleDetails.map(rule => renderRuleDetail(rule)).join('')}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderRuleDetail(rule) {
  const passed = rule.passed || false;
  const score = rule.score || 0;
  const severity = rule.severity || 'warning';
  const issues = rule.issues || [];
  const suggestions = rule.suggestions || [];
  const reasoning = rule.reasoning || '';
  
  const passedClass = passed ? 'passed' : 'failed';
  const icon = passed ? '✓' : '✗';
  
  return `
    <div class="rule-detail-item ${passedClass}">
      <div class="rule-header">
        <span class="rule-id">${rule.rule_id}</span>
        <div class="rule-score-badge">
          <span class="rule-passed-icon">${icon}</span>
          <span class="rule-score-value">${score}</span>
        </div>
      </div>
      
      <span class="rule-severity-badge ${severity}">${severity}</span>
      
      ${reasoning ? `
        <p class="rule-reasoning">${reasoning}</p>
      ` : ''}
      
      ${issues.length > 0 ? `
        <div class="rule-issues">
          <strong>Issues:</strong>
          <ul class="mini-list">
            ${issues.map(issue => `<li>${issue}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      
      ${suggestions.length > 0 ? `
        <div class="rule-suggestions">
          <strong>Suggestions:</strong>
          <ul class="mini-list">
            ${suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    </div>
  `;
}

function setupEventListeners() {
  // Print button
  printBtn.addEventListener('click', () => {
    window.print();
  });
  
  // Export button
  exportBtn.addEventListener('click', exportToJSON);
  
  // Back links
  backLink.addEventListener('click', (e) => {
    e.preventDefault();
    openExtensionPopup();
  });
  
  backToExtension.addEventListener('click', (e) => {
    e.preventDefault();
    openExtensionPopup();
  });
}

function exportToJSON() {
  try {
    if (!reportData) {
      alert('No data to export');
      return;
    }
    
    // Create JSON string
    const jsonString = JSON.stringify(reportData, null, 2);
    
    // Create blob
    const blob = new Blob([jsonString], { type: 'application/json' });
    
    // Create download link
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo-analysis-${Date.now()}.json`;
    
    // Trigger download
    document.body.appendChild(a);
    a.click();
    
    // Cleanup
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    console.log('Export successful');
  } catch (error) {
    console.error('Export failed:', error);
    alert('Failed to export data: ' + error.message);
  }
}

function openExtensionPopup() {
  // Try to open the extension popup
  // Note: This will open in a new window since we can't programmatically open popup
  chrome.action.openPopup().catch(() => {
    // If fails, just close this tab
    window.close();
  });
}

function showError(message) {
  loadingState.classList.add('hidden');
  mainContent.classList.add('hidden');
  errorState.classList.remove('hidden');
  errorMessage.textContent = message || 'An error occurred while loading the report.';
}

