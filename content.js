// ================== SETTINGS ==================
const DEFAULTS = {
  blockedKeywords: [
    "funny", "adult", "satisfying", "18+", "hotviral",
    "telugumemes", "telugu", "entertainment",
    "politics", "violence", "drama", "hate",
    "independence", "independenceday", "reels"
  ],
  blockedAccounts: ["actualarjun"]
};

// ================== HELPERS ==================
function normalize(text) {
  return text.toLowerCase().trim();
}

function collectAllText(el) {
  let walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
  let text = "";
  let node;
  while ((node = walker.nextNode())) {
    text += " " + node.nodeValue;
  }
  return normalize(text);
}

function getUsername(post) {
  let userEl = post.querySelector('header a, header span');
  return userEl ? normalize(userEl.innerText) : "";
}

function getAltText(postOrImg) {
  let img = postOrImg.querySelector ? postOrImg.querySelector('img[alt]') : postOrImg;
  return img && img.alt ? normalize(img.alt) : "";
}

// ================== CHECKS ==================
function shouldBlockByContent(text, username, settings) {
  for (let keyword of settings.blockedKeywords) {
    if (text.includes(keyword.toLowerCase())) {
      return { block: true, reason: `Keyword: ${keyword}` };
    }
  }
  for (let blockedUser of settings.blockedAccounts) {
    if (username.includes(blockedUser.toLowerCase())) {
      return { block: true, reason: `Account: ${blockedUser}` };
    }
  }
  return { block: false };
}

function shouldBlockPost(post, settings) {
  const allText = collectAllText(post);
  const altText = getAltText(post);
  const username = getUsername(post);
  return shouldBlockByContent(allText + " " + altText, username, settings);
}

function shouldBlockImage(img, settings) {
  const altText = getAltText(img);
  return shouldBlockByContent(altText, "", settings);
}

// ================== ACTION ==================
let blockedCount = 0;
let totalChecked = 0;
let filteringEnabled = true;

function blurElement(el, reason) {
  el.style.filter = "blur(25px)";
  el.style.pointerEvents = "none";
  el.style.userSelect = "none";

  let overlay = el.parentNode.querySelector(".safeview-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "safeview-overlay";
    overlay.innerText = `🚫 Hidden — ${reason}\nPress F9 to disable filter`;
    overlay.style.position = "absolute";
    overlay.style.top = "0";
    overlay.style.left = "0";
    overlay.style.width = "100%";
    overlay.style.height = "100%";
    overlay.style.background = "rgba(0,0,0,0.85)";
    overlay.style.color = "white";
    overlay.style.display = "flex";
    overlay.style.alignItems = "center";
    overlay.style.justifyContent = "center";
    overlay.style.fontSize = "14px";
    overlay.style.fontWeight = "bold";
    overlay.style.textAlign = "center";
    overlay.style.padding = "10px";
    overlay.style.zIndex = "99999";
    overlay.style.lineHeight = "1.4";
    overlay.style.whiteSpace = "pre-line";
    overlay.style.borderRadius = "4px";

    el.parentNode.style.position = "relative";
    el.parentNode.appendChild(overlay);
  }
}

function blockPost(post, reason) {
  const placeholder = document.createElement("div");
  placeholder.style.padding = "20px";
  placeholder.style.margin = "10px 0";
  placeholder.style.background = "#222";
  placeholder.style.color = "#fff";
  placeholder.style.textAlign = "center";
  placeholder.style.borderRadius = "8px";
  placeholder.style.fontSize = "13px";
  placeholder.style.opacity = "0.85";
  placeholder.innerText = `🚫 Blocked by SafeView — ${reason} (Press F9 to toggle)`;

  post.style.display = "none";
  post.parentNode.insertBefore(placeholder, post);
}

// ================== OBSERVER ==================
function processFeed(settings) {
  document.querySelectorAll("article").forEach(post => {
    if (!post.dataset.checked) {
      post.dataset.checked = "true";
      totalChecked++;
      const result = shouldBlockPost(post, settings);
      if (filteringEnabled && result.block) {
        blockedCount++;
        blockPost(post, result.reason);
      }
    }
  });
}

function processExplore(settings) {
  document.querySelectorAll('a[href*="/p/"]').forEach(link => {
    const img = link.querySelector('img');
    if (img && !img.dataset.checked) {
      img.dataset.checked = "true";
      totalChecked++;

      // Get alt text (Instagram AI caption)
      const altText = img.alt ? normalize(img.alt) : "";

      // Get any visible hashtags/mini captions near the image
      const nearbyText = collectAllText(link);

      // Combine both
      const combinedText = `${altText} ${nearbyText}`;

      // Check for block match
      const result = shouldBlockByContent(combinedText, "", settings);

      if (filteringEnabled && result.block) {
        blockedCount++;
        blurElement(img, result.reason); // Blur thumbnail in grid
      }
    }
  });
}

function startFiltering(settings) {
  const observer = new MutationObserver(() => {
    processFeed(settings);
    processExplore(settings);
    console.log(`📊 Blocking efficiency: ${Math.round((blockedCount / totalChecked) * 100)}%`);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  processFeed(settings);
  processExplore(settings);
}

// ================== KEYBOARD TOGGLE (F9) ==================
document.addEventListener("keydown", (e) => {
  if (e.key === "F9") {
    filteringEnabled = !filteringEnabled;
    document.querySelectorAll("article, a[href*='/p/'] img[alt]").forEach(el => {
      const placeholder = el.previousElementSibling;
      if (filteringEnabled) {
        if (el.tagName === "ARTICLE" && shouldBlockPost(el, DEFAULTS).block) {
          blockPost(el, shouldBlockPost(el, DEFAULTS).reason);
        }
        if (el.tagName === "IMG" && shouldBlockImage(el, DEFAULTS).block) {
          blurElement(el, shouldBlockImage(el, DEFAULTS).reason);
        }
      } else {
        el.style.display = "";
        el.style.filter = "";
        let overlay = el.parentNode.querySelector(".safeview-overlay");
        if (overlay) overlay.remove();
        if (placeholder && placeholder.innerText.includes("Blocked by SafeView")) {
          placeholder.remove();
        }
      }
    });
    console.log(`🔄 Filtering ${filteringEnabled ? "enabled" : "disabled"}`);
  }
});

// ================== INIT ==================
chrome.storage.sync.get(DEFAULTS, settings => {
  startFiltering(settings);
});
