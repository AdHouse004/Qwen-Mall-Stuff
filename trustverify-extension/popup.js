// TrustVerify Popup Script

document.addEventListener('DOMContentLoaded', () => {
  // Initialize stats from storage
  loadStats();
  
  // Scan now button
  document.getElementById('scanNow').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'scanReviews' });
        
        // Show feedback
        const btn = document.getElementById('scanNow');
        const originalText = btn.textContent;
        btn.textContent = '✓ Scanning...';
        btn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
        
        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.background = '';
        }, 2000);
      }
    });
  });

  // Learn more link
  document.getElementById('learnMore').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://trustverify.app' });
  });

  // Update stats periodically
  setInterval(loadStats, 3000);
});

function loadStats() {
  chrome.storage.local.get(['totalReviewsScanned', 'totalAIDetected'], (result) => {
    const scanned = result.totalReviewsScanned || 0;
    const detected = result.totalAIDetected || 0;
    
    // Animate numbers
    animateValue('reviewsScanned', scanned);
    animateValue('aiDetected', detected);
  });
}

function animateValue(elementId, endValue) {
  const element = document.getElementById(elementId);
  const currentValue = parseInt(element.textContent) || 0;
  
  if (currentValue === endValue) return;
  
  const increment = Math.ceil((endValue - currentValue) / 20);
  let current = currentValue;
  
  const timer = setInterval(() => {
    current += increment;
    if (current >= endValue) {
      current = endValue;
      clearInterval(timer);
    }
    element.textContent = current.toLocaleString();
  }, 50);
}

// Listen for updates from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'updateStats') {
    loadStats();
  }
});
