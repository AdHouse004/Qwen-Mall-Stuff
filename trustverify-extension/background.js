// TrustVerify Background Service Worker - Feature 2: Enhanced Detection Engine

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeReview') {
    const result = performAdvancedAnalysis(request.text);
    sendResponse(result);
  } else if (request.action === 'getSettings') {
    chrome.storage.local.get(['sensitivity', 'enabledSites'], (result) => {
      sendResponse(result);
    });
    return true; // Keep channel open for async response
  }
});

// Advanced analysis with multiple detection strategies
function performAdvancedAnalysis(text) {
  if (!text || text.length < 30) {
    return { isAI: false, confidence: 0, reasons: [], score: 0 };
  }

  let totalScore = 0;
  const reasons = [];
  const weights = {
    genericPhrases: 0.25,
    sentenceStructure: 0.20,
    specificity: 0.25,
    emotionalTone: 0.15,
    linguisticPatterns: 0.15
  };

  // 1. Generic Phrase Detection
  const genericScore = detectGenericPhrases(text);
  if (genericScore > 0.5) {
    reasons.push('Contains multiple generic marketing phrases');
  }
  totalScore += genericScore * weights.genericPhrases;

  // 2. Sentence Structure Analysis
  const structureScore = analyzeSentenceStructure(text);
  if (structureScore > 0.6) {
    reasons.push('Unusually uniform sentence patterns detected');
  }
  totalScore += structureScore * weights.sentenceStructure;

  // 3. Specificity Check
  const specificityScore = checkSpecificity(text);
  if (specificityScore > 0.7) {
    reasons.push('Lacks concrete details and specifics');
  }
  totalScore += specificityScore * weights.specificity;

  // 4. Emotional Tone Analysis
  const toneScore = analyzeEmotionalTone(text);
  if (toneScore > 0.6) {
    reasons.push('Overly enthusiastic or emotionally uniform tone');
  }
  totalScore += toneScore * weights.emotionalTone;

  // 5. Linguistic Pattern Detection
  const patternScore = detectLinguisticPatterns(text);
  if (patternScore > 0.5) {
    reasons.push('AI-typical linguistic patterns identified');
  }
  totalScore += patternScore * weights.linguisticPatterns;

  const finalConfidence = Math.min(totalScore, 1);
  
  return {
    isAI: finalConfidence > 0.55,
    confidence: finalConfidence,
    reasons: reasons,
    score: finalConfidence
  };
}

function detectGenericPhrases(text) {
  const genericPhrases = [
    'exceeded my expectations',
    'highly recommend',
    'great value for money',
    'fast shipping',
    'excellent quality',
    'five stars',
    'best purchase',
    'absolutely love',
    'game changer',
    'must buy',
    'worth every penny',
    'could not be happier',
    'perfect in every way'
  ];

  const lowerText = text.toLowerCase();
  const matches = genericPhrases.filter(phrase => lowerText.includes(phrase));
  
  if (matches.length === 0) return 0;
  if (matches.length === 1) return 0.3;
  if (matches.length === 2) return 0.6;
  return 0.9;
}

function analyzeSentenceStructure(text) {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
  
  if (sentences.length < 3) return 0.3;

  const lengths = sentences.map(s => s.length);
  const avgLength = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);
  
  // AI often produces very consistent sentence lengths
  const coefficientOfVariation = stdDev / avgLength;
  
  if (coefficientOfVariation < 0.3) return 0.8;
  if (coefficientOfVariation < 0.5) return 0.5;
  if (coefficientOfVariation < 0.7) return 0.3;
  return 0.1;
}

function checkSpecificity(text) {
  const specificPatterns = [
    /\d+\s*(days?|weeks?|months?|years?)/i,
    /\$\d+|\d+\s*dollars?/i,
    /size\s*\w+|\w+\s*size/i,
    /color|colour/i,
    /bought on|purchased on|ordered on/i,
    /received on|arrived on/i,
    /after\s+\d+\s*(days?|weeks?)/i,
    /model\s*\#?|\#\s*\w+/i,
    /version\s*\d+|\d+\.\d+/i,
    /[A-Z]{2,}\d+[A-Z0-9]*/i // Product codes
  ];

  const hasSpecifics = specificPatterns.some(pattern => pattern.test(text));
  
  // Also check for personal pronouns and experiential language
  const personalMarkers = ['i ', 'my ', 'we ', 'our '];
  const hasPersonal = personalMarkers.some(marker => text.toLowerCase().includes(marker));
  
  if (!hasSpecifics && !hasPersonal) return 0.9;
  if (!hasSpecifics) return 0.6;
  if (!hasPersonal) return 0.4;
  return 0.2;
}

function analyzeEmotionalTone(text) {
  const excessivePunctuation = (text.match(/!/g) || []).length;
  const allCapsWords = (text.match(/\b[A-Z]{2,}\b/g) || []).length;
  
  const positiveAdjectives = [
    'amazing', 'incredible', 'fantastic', 'perfect', 'outstanding',
    'exceptional', 'phenomenal', 'extraordinary', 'magnificent', 'superb'
  ];
  
  const adjCount = positiveAdjectives.filter(adj => 
    text.toLowerCase().includes(adj)
  ).length;

  let score = 0;
  if (excessivePunctuation > 3) score += 0.3;
  if (allCapsWords > 2) score += 0.2;
  if (adjCount >= 3) score += 0.3;
  if (adjCount >= 5) score += 0.2;

  return Math.min(score, 1);
}

function detectLinguisticPatterns(text) {
  const lowerText = text.toLowerCase();
  let score = 0;

  // AI often uses certain transition phrases excessively
  const aiTransitions = [
    'additionally',
    'moreover',
    'furthermore',
    'in conclusion',
    'it is worth noting',
    'one thing to consider'
  ];
  
  const transitionCount = aiTransitions.filter(t => lowerText.includes(t)).length;
  if (transitionCount >= 2) score += 0.4;

  // Check for lack of contractions (AI sometimes avoids them)
  const hasContractions = /don't|can't|won't|I'm|it's|that's|I've|I'd|wouldn't|couldn't/i.test(text);
  if (!hasContractions && text.length > 100) score += 0.3;

  // Check for overly balanced pros/cons structure
  const hasPros = /pros?|advantages?|positives?|good points?/i.test(text);
  const hasCons = /cons?|disadvantages?|negatives?|bad points?|downsides?/i.test(text);
  if (hasPros && hasCons) score += 0.3;

  return Math.min(score, 1);
}

// Store analysis history for potential premium features
function storeAnalysis(data) {
  chrome.storage.local.get(['analysisHistory'], (result) => {
    const history = result.analysisHistory || [];
    history.unshift({
      timestamp: Date.now(),
      ...data
    });
    
    // Keep only last 100 analyses
    if (history.length > 100) {
      history.splice(100);
    }
    
    chrome.storage.local.set({ analysisHistory: history });
  });
}

console.log('TrustVerify Background Service: Enhanced Detection Engine initialized');
