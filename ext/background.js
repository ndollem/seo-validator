// Background Service Worker for SEO Validator
// Handles analysis in background with request locking

const API_URL = 'http://localhost:8080';
const LOCK_TIMEOUT = 360000; // 6 minutes max (360 seconds)
const STORAGE_KEYS = {
  TOKEN: 'seo_validator_token',
  TOKEN_EXPIRY: 'seo_validator_token_expiry',
  ANALYSIS_LOCK: 'analysisLock',
  ANALYSIS_RESULT: 'analysisResult',
  ANALYSIS_ERROR: 'analysisError',
  LAST_SESSION: 'lastSession'
};

// Lock Management
async function acquireLock(tabId, articleTitle) {
  const storage = await chrome.storage.local.get([STORAGE_KEYS.ANALYSIS_LOCK]);
  const lock = storage[STORAGE_KEYS.ANALYSIS_LOCK];
  
  // Check existing lock
  if (lock && lock.isRunning) {
    // Check if expired
    if (Date.now() - lock.startTime > LOCK_TIMEOUT) {
      console.log('Lock expired, releasing...');
      await releaseLock();
    } else {
      console.log('Lock is active, cannot acquire');
      return { success: false, lock };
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
    [STORAGE_KEYS.ANALYSIS_LOCK]: newLock
  });
  
  console.log('Lock acquired:', newLock);
  return { success: true };
}

async function releaseLock() {
  await chrome.storage.local.set({
    [STORAGE_KEYS.ANALYSIS_LOCK]: {
      isRunning: false,
      tabId: null,
      articleTitle: null,
      startTime: null
    }
  });
  console.log('Lock released');
}

async function getLock() {
  const storage = await chrome.storage.local.get([STORAGE_KEYS.ANALYSIS_LOCK]);
  return storage[STORAGE_KEYS.ANALYSIS_LOCK] || { isRunning: false };
}

// Authentication
async function getToken() {
  const result = await chrome.storage.local.get([STORAGE_KEYS.TOKEN, STORAGE_KEYS.TOKEN_EXPIRY]);
  const token = result[STORAGE_KEYS.TOKEN];
  const expiry = result[STORAGE_KEYS.TOKEN_EXPIRY];
  
  if (token && expiry && Date.now() < expiry) {
    return token;
  }
  
  return await loginAndGetToken();
}

async function loginAndGetToken() {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'demo@example.com', password: 'demo' })
    });
    
    if (!response.ok) throw new Error('Authentication failed');
    
    const data = await response.json();
    const token = data.token;
    const expiresIn = data.expiresIn || 86400;
    const expiry = Date.now() + (expiresIn * 1000);
    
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

// Analysis
async function runAnalysisInBackground(articleData, tabId) {
  console.log('Starting background analysis for tab:', tabId);
  
  try {
    // Get authentication token
    const token = await getToken();
    
    if (!token) {
      throw new Error('Authentication failed');
    }
    
    console.log('Calling API...');
    
    // Call API
    const response = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(articleData)
    });
    
    if (response.status === 401) {
      // Token expired, clear it and retry
      await chrome.storage.local.remove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.TOKEN_EXPIRY]);
      throw new Error('Session expired. Please try again.');
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API error: ${response.status}`);
    }
    
    const result = await response.json();
    console.log('Analysis completed successfully');
    console.log('Overall score:', result.overall_score);
    console.log('Categories:', Object.keys(result.categories || {}));
    
    // Store result (both temporary and persistent)
    console.log('Storing result in chrome.storage.local...');
    await chrome.storage.local.set({ 
      [STORAGE_KEYS.ANALYSIS_RESULT]: result,
      [STORAGE_KEYS.LAST_SESSION]: result
    });
    console.log('Result stored successfully (analysisResult + lastSession)');
    
    // Clear any previous errors
    await chrome.storage.local.remove([STORAGE_KEYS.ANALYSIS_ERROR]);
    
    // Release lock
    await releaseLock();
    
    // Send notification
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'img/android-icon-48x48.png',
      title: '✅ SEO Analysis Complete!',
      message: `Score: ${result.overall_score}/100 - Click to view details`,
      priority: 2
    });
    
    // Focus article tab
    try {
      await chrome.tabs.update(tabId, { active: true });
      console.log('Focused tab:', tabId);
    } catch (err) {
      console.warn('Could not focus tab (may be closed):', err);
    }
    
  } catch (error) {
    console.error('Analysis failed:', error);
    
    // Store error
    await chrome.storage.local.set({ 
      [STORAGE_KEYS.ANALYSIS_ERROR]: error.message 
    });
    
    // Release lock
    await releaseLock();
    
    // Send error notification
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'img/android-icon-48x48.png',
      title: '❌ Analysis Failed',
      message: error.message || 'An error occurred during analysis',
      priority: 2
    });
  }
}

// Message Handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);
  
  if (message.action === 'startAnalysis') {
    handleStartAnalysis(message.data, message.tabId)
      .then(sendResponse);
    return true; // Will respond asynchronously
  }
  
  if (message.action === 'getLock') {
    getLock().then(sendResponse);
    return true;
  }
  
  if (message.action === 'checkTimeout') {
    handleCheckTimeout().then(sendResponse);
    return true;
  }
});

async function handleStartAnalysis(articleData, tabId) {
  console.log('Handle start analysis:', articleData.title);
  
  // Try to acquire lock
  const lockResult = await acquireLock(tabId, articleData.title);
  
  if (!lockResult.success) {
    console.log('Cannot start - already locked');
    return { 
      success: false,
      locked: true, 
      lock: lockResult.lock 
    };
  }
  
  // Clear previous results
  await chrome.storage.local.remove([
    STORAGE_KEYS.ANALYSIS_RESULT, 
    STORAGE_KEYS.ANALYSIS_ERROR
  ]);
  
  // Run analysis in background (don't await)
  runAnalysisInBackground(articleData, tabId);
  
  return { success: true, locked: false };
}

async function handleCheckTimeout() {
  const lock = await getLock();
  
  if (lock.isRunning && Date.now() - lock.startTime > LOCK_TIMEOUT) {
    console.log('Lock timeout detected (6 minutes), releasing...');
    await releaseLock();
    
    // Store timeout error
    await chrome.storage.local.set({ 
      [STORAGE_KEYS.ANALYSIS_ERROR]: 'Analysis timed out after 6 minutes. Please try again.' 
    });
    
    return { timeout: true };
  }
  
  return { timeout: false };
}

// Handle notification clicks
chrome.notifications.onClicked.addListener((notificationId) => {
  console.log('Notification clicked:', notificationId);
  // Notification click will already focus the tab via the update call
});

console.log('SEO Validator background service worker loaded');
