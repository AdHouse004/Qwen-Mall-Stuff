// TrustVerify Content Script - AI Review Detection (Feature 1)

(function() {
  'use strict';

  // Configuration for supported e-commerce sites
  const SITE_CONFIGS = {
    'amazon': {
      domains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.fr'],
      reviewSelectors: ['.review-data', '[data-hook="review-body"]', '.a-section.review'],
      ratingSelectors: ['.review-rating', '[data-hook="review-star-rating"]']
    },
    'ebay': {
      domains: ['ebay.com', 'ebay.co.uk', 'ebay.de'],
      reviewSelectors: ['.review-card', '[itemprop="reviewBody"]'],
      ratingSelectors: ['.star-rating']
    },
    'etsy': {
      domains: ['etsy.com'],
      reviewSelectors: ['.wt-text-body-03', '[data-testid="review-content"]'],
      ratingSelectors: ['.wt-icon']
    },
    'generic': {
      domains: [],
      reviewSelectors: ['.review', '[itemprop="review"]', '.customer-review', '.product-review'],
      ratingSelectors: ['.rating', '.stars', '.star-rating']
    }
  };

  // Simple heuristic-based AI detection (can be enhanced with ML models later)
  function detectAIContent(text) {
    if (!text || text.length < 50) return { isAI: false, confidence: 0, reasons: [] };

    const reasons = [];
    let aiScore = 0;

    // Check for overly formal or generic language patterns
    const genericPhrases = [
      'this product exceeded my expectations',
      'i highly recommend this product',
      'great value for money',
      'fast shipping and excellent quality',
      'five stars',
      'best purchase ever',
      'absolutely love it'
    ];

    const genericCount = genericPhrases.filter(phrase => 
      text.toLowerCase().includes(phrase)
    ).length;

    if (genericCount >= 2) {
      aiScore += 0.3;
      reasons.push('Contains multiple generic phrases');
    }

    // Check for repetitive sentence structures
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length >= 3) {
      const avgLength = sentences.reduce((sum, s) => sum + s.length, 0) / sentences.length;
      const variance = sentences.reduce((sum, s) => sum + Math.pow(s.length - avgLength, 2), 0) / sentences.length;
      
      // AI often produces very uniform sentence lengths
      if (variance < 100 && sentences.length > 3) {
        aiScore += 0.25;
        reasons.push('Unusually uniform sentence structure');
      }
    }

    // Check for excessive enthusiasm markers
    const enthusiasmMarkers = (text.match(/!/g) || []).length;
    const positiveAdjectives = ['amazing', 'incredible', 'fantastic', 'perfect', 'outstanding', 'exceptional'];
    const adjCount = positiveAdjectives.filter(adj => text.toLowerCase().includes(adj)).length;

    if (enthusiasmMarkers > 3 || adjCount >= 3) {
      aiScore += 0.2;
      reasons.push('Excessive enthusiasm markers');
    }

    // Check for lack of specific details
    const hasSpecifics = /\d+\s*(days?|weeks?|months?|dollars?|\$)|size|color|specific|bought on|received on/i.test(text);
    if (!hasSpecifics && text.length > 100) {
      aiScore += 0.25;
      reasons.push('Lacks specific details');
    }

    // Normalize score
    const confidence = Math.min(aiScore, 1);
    
    return {
      isAI: confidence > 0.5,
      confidence: confidence,
      reasons: reasons
    };
  }

  // Create visual indicator for detected content
  function createTrustIndicator(element, analysis) {
    // Remove existing indicator if present
    const existing = element.querySelector('.trustverify-indicator');
    if (existing) existing.remove();

    const indicator = document.createElement('div');
    indicator.className = 'trustverify-indicator';
    indicator.style.cssText = `
      display: inline-flex;
      align-items: center;
      margin-left: 8px;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: bold;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      cursor: pointer;
      z-index: 10000;
      position: relative;
    `;

    if (analysis.isAI) {
      indicator.style.backgroundColor = '#fee2e2';
      indicator.style.color = '#dc2626';
      indicator.style.border = '1px solid #fca5a5';
      indicator.innerHTML = '⚠️ AI Detected';
    } else if (analysis.confidence > 0.3) {
      indicator.style.backgroundColor = '#fef3c7';
      indicator.style.color = '#d97706';
      indicator.style.border = '1px solid #fcd34d';
      indicator.innerHTML = '❓ Suspicious';
    } else {
      indicator.style.backgroundColor = '#d1fae5';
      indicator.style.color = '#059669';
      indicator.style.border = '1px solid #6ee7b7';
      indicator.innerHTML = '✓ Likely Authentic';
    }

    // Add tooltip with details
    indicator.title = analysis.reasons.length > 0 
      ? `TrustVerify Analysis:\n${analysis.reasons.join('\n')}`
      : 'No suspicious patterns detected';

    // Add click handler for more details
    indicator.addEventListener('click', (e) => {
      e.stopPropagation();
      showDetailedAnalysis(element, analysis);
    });

    element.appendChild(indicator);
  }

  // Show detailed analysis modal
  function showDetailedAnalysis(reviewElement, analysis) {
    const existingModal = document.querySelector('.trustverify-modal');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.className = 'trustverify-modal';
    modal.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 24px;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      z-index: 100000;
      max-width: 400px;
      width: 90%;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    const statusIcon = analysis.isAI ? '⚠️' : analysis.confidence > 0.3 ? '❓' : '✓';
    const statusText = analysis.isAI ? 'AI-Generated Content Detected' : analysis.confidence > 0.3 ? 'Potentially Suspicious' : 'Likely Authentic';
    const statusColor = analysis.isAI ? '#dc2626' : analysis.confidence > 0.3 ? '#d97706' : '#059669';

    modal.innerHTML = `
      <div style="display: flex; align-items: center; margin-bottom: 16px;">
        <span style="font-size: 24px; margin-right: 12px;">${statusIcon}</span>
        <h3 style="margin: 0; color: ${statusColor};">${statusText}</h3>
      </div>
      <div style="margin-bottom: 16px;">
        <p style="margin: 0 0 8px 0; font-weight: 600;">Confidence Score: ${(analysis.confidence * 100).toFixed(0)}%</p>
        <div style="background: #f3f4f6; border-radius: 8px; overflow: hidden;">
          <div style="width: ${analysis.confidence * 100}%; height: 8px; background: ${statusColor}; transition: width 0.3s;"></div>
        </div>
      </div>
      ${analysis.reasons.length > 0 ? `
        <div style="margin-bottom: 16px;">
          <p style="margin: 0 0 8px 0; font-weight: 600;">Detection Reasons:</p>
          <ul style="margin: 0; padding-left: 20px; color: #4b5563;">
            ${analysis.reasons.map(reason => `<li>${reason}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      <p style="color: #6b7280; font-size: 13px; margin-bottom: 16px;">
        This analysis uses heuristic patterns to identify potentially AI-generated content. Always use your judgment when making purchase decisions.
      </p>
      <button id="trustverify-close" style="width: 100%; padding: 10px; background: ${statusColor}; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
        Close
      </button>
    `;

    document.body.appendChild(modal);

    document.getElementById('trustverify-close').addEventListener('click', () => {
      modal.remove();
    });

    // Close on outside click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });
  }

  // Scan reviews on the page
  function scanReviews() {
    const currentDomain = window.location.hostname;
    let config = SITE_CONFIGS.generic;

    // Find matching site configuration
    for (const [siteName, siteConfig] of Object.entries(SITE_CONFIGS)) {
      if (siteConfig.domains.some(domain => currentDomain.includes(domain))) {
        config = siteConfig;
        break;
      }
    }

    // Find all review elements
    const reviewElements = [];
    config.reviewSelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        if (!reviewElements.includes(el)) {
          reviewElements.push(el);
        }
      });
    });

    console.log(`TrustVerify: Found ${reviewElements.length} reviews to analyze`);

    // Analyze each review
    reviewElements.forEach((reviewEl, index) => {
      // Skip if already analyzed
      if (reviewEl.querySelector('.trustverify-indicator')) return;

      // Extract review text
      const reviewText = reviewEl.textContent || '';
      
      // Analyze content
      const analysis = detectAIContent(reviewText);
      
      // Only show indicator if there's some level of suspicion or after delay for UX
      setTimeout(() => {
        createTrustIndicator(reviewEl, analysis);
      }, index * 50); // Stagger analysis for performance
    });
  }

  // Initialize when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scanReviews);
  } else {
    scanReviews();
  }

  // Re-scan on dynamic content loads (for SPAs)
  const observer = new MutationObserver((mutations) => {
    let shouldRescan = false;
    mutations.forEach(mutation => {
      if (mutation.addedNodes.length > 0) {
        shouldRescan = true;
      }
    });
    
    if (shouldRescan) {
      setTimeout(scanReviews, 500);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log('TrustVerify: AI Review Detection initialized');
})();
