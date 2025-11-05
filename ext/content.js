// Content script - Extract article data from the page

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractArticle') {
    const articleData = extractArticle();
    sendResponse(articleData);
  }
  return true;
});

// Main extraction function - detects page type and extracts accordingly
function extractArticle() {
  // Detect page type
  if (isCMSFormPage()) {
    console.log('Detected CMS form page');
    return extractFromCMSForm();
  } else {
    console.log('Detected published article page');
    return extractFromPublishedArticle();
  }
}

// Check if current page is a CMS form
function isCMSFormPage() {
  // Check for CMS-specific form elements
  return document.querySelector('input[name="title"]') !== null ||
         document.querySelector('textarea[name="short_desc"]') !== null;
}

// Extract article data from CMS form fields
function extractFromCMSForm() {
  console.log('Extracting from CMS form...');
  
  // Extract title from form input
  const titleEl = document.querySelector('input[name="title"]') || 
                  document.querySelector('#title');
  const title = titleEl?.value?.trim() || '';
  
  // Extract short description (meta description)
  const shortDescEl = document.querySelector('textarea[name="short_desc"]') || 
                      document.querySelector('#short_desc');
  const shortDesc = shortDescEl?.value?.trim() || '';
  
  // Extract text content sections (textarea elements)
  const textSections = Array.from(
    document.querySelectorAll('textarea[name^="sections"][name$="[content]"]')
  ).map(el => el.value).filter(val => val.trim());
  
  console.log(`Found ${textSections.length} text content sections`);
  
  // Extract page break sections (these become H2 headings in published article)
  const pageBreakSections = Array.from(
    document.querySelectorAll('input.cccp-form__input_pagebreak[name^="sections"][name$="[content]"]')
  ).map(el => el.value.trim()).filter(val => val);
  
  console.log(`Found ${pageBreakSections.length} page break sections (H2 headings)`);
  
  // Combine all text sections
  const content = textSections.join('\n\n');
  
  // Parse tags from JSON
  const tagJsonEl = document.querySelector('input#tag_json');
  let tags = [];
  if (tagJsonEl?.value) {
    try {
      const tagData = JSON.parse(tagJsonEl.value);
      tags = tagData.map(t => t.text || t.id).filter(t => t);
      console.log(`Extracted ${tags.length} tags:`, tags);
    } catch (e) {
      console.error('Failed to parse tags JSON:', e);
    }
  }
  
  // Create temporary div to parse HTML content and extract headings from body content
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = content;
  
  // Extract H3+ headings from body content (if any)
  const contentHeadings = Array.from(tempDiv.querySelectorAll('h3, h4, h5, h6'))
    .map(h => ({
      level: h.tagName.toLowerCase(),
      text: h.textContent.trim()
    }));
  
  // Build complete headings array
  // Title = H1, Page breaks = H2, Content headings = H3+
  const headings = [
    { level: 'h1', text: title },  // Title is the H1
    ...pageBreakSections.map(text => ({ level: 'h2', text })),  // Page breaks are H2
    ...contentHeadings  // Any H3+ from content
  ];
  
  console.log(`Total headings: ${headings.length} (1 H1 + ${pageBreakSections.length} H2 + ${contentHeadings.length} H3+)`);
  
  // Get plain text content
  const plainContent = tempDiv.textContent.trim();
  const wordCount = plainContent.split(/\s+/).filter(w => w.length > 0).length;
  
  // Extract images from content (if any img tags in HTML)
  const images = Array.from(tempDiv.querySelectorAll('img'))
    .map(img => ({
      src: img.src || img.getAttribute('src') || '',
      alt: img.alt || ''
    }));
  
  const result = {
    url: window.location.href,
    title,
    metaDescription: shortDesc,
    content: plainContent,
    wordCount,
    headings,
    images,
    tags,
    primary_keyword: tags[0] || ''
  };
  
  console.log('CMS extraction result:', {
    title: result.title,
    contentLength: result.content.length,
    wordCount: result.wordCount,
    headingsCount: result.headings.length,
    tagsCount: result.tags.length,
    primaryKeyword: result.primary_keyword
  });
  
  return result;
}

// Extract article data from published article page
function extractFromPublishedArticle() {
  console.log('Extracting from published article...');
  
  // Try to find article element
  const article = document.querySelector('article') ||
                  document.querySelector('[role="article"]') ||
                  document.querySelector('.article-content-body') ||
                  document.querySelector('.article-content') ||
                  document.querySelector('.post-content') ||
                  document.querySelector('main');
  
  if (!article) {
    console.warn('No article element found');
    return {
      title: null,
      content: null,
      metaDescription: null,
      tags: [],
      primary_keyword: ''
    };
  }
  
  // Extract title from meta tags (published articles don't have H1 in body!)
  const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
  const metaTitle = document.querySelector('meta[name="title"]')?.getAttribute('content');
  const pageTitle = document.title;
  const title = ogTitle || metaTitle || pageTitle.split(' - ')[0] || '';
  
  console.log('Title extracted from meta tags:', title);
  
  // Extract meta description
  const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || 
                   document.querySelector('meta[property="og:description"]')?.getAttribute('content') || 
                   '';
  
  // Extract content
  const content = article.textContent?.trim() || '';
  
  // Extract H2 headings (Liputan6 specific: article-content-body__item-title)
  const h2Elements = Array.from(
    document.querySelectorAll('.article-content-body__item-title, h2')
  ).map(h2 => ({
    level: 'h2',
    text: h2.textContent.trim()
  }));
  
  // Extract other headings from content
  const otherHeadings = Array.from(article.querySelectorAll('h3, h4, h5, h6'))
    .map(h => ({
      level: h.tagName.toLowerCase(),
      text: h.textContent.trim()
    }));
  
  // Build complete headings array: Title as H1 + H2s + other headings
  const headings = [
    { level: 'h1', text: title },  // Title is the H1 (not in HTML but semantically it is)
    ...h2Elements,                  // Page section titles (H2)
    ...otherHeadings                // Any H3-H6 from content
  ];
  
  console.log(`Total headings: ${headings.length} (1 H1 title + ${h2Elements.length} H2 + ${otherHeadings.length} H3+)`);
  
  // Extract images
  const images = Array.from(article.querySelectorAll('img'))
    .map(img => ({
      src: img.src,
      alt: img.alt || ''
    }));
  
  // Try to extract tags from meta keywords (if available)
  const metaKeywords = document.querySelector('meta[name="keywords"]')?.getAttribute('content') || '';
  const tags = metaKeywords ? metaKeywords.split(',').map(t => t.trim()).filter(t => t) : [];
  
  const result = {
    url: window.location.href,
    title,
    metaDescription: metaDesc,
    content,
    wordCount: content.split(/\s+/).filter(w => w.length > 0).length,
    headings,
    images,
    tags,
    primary_keyword: tags[0] || ''
  };
  
  console.log('Published article extraction result:', {
    title: result.title,
    contentLength: result.content.length,
    wordCount: result.wordCount,
    headingsCount: result.headings.length,
    tagsCount: result.tags.length
  });
  
  return result;
}

console.log('SEO Validator content script loaded');

