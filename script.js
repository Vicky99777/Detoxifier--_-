const defaults = {
  blockedKeywords: ["politics","violence","drama","hate"],
  whitelist: [],
  replacementMessage: "You've eradicated your feed. Go do something awesome!",
  enabled: true,
  hideThreshold: 0.6
};

function $(id) { return document.getElementById(id); }

function load() {
  chrome.storage.sync.get(defaults, items => {
    $('blocked').value = (items.blockedKeywords || []).join("\n");
    $('whitelist').value = (items.whitelist || []).join("\n");
    $('replacement').value = items.replacementMessage || defaults.replacementMessage;
    $('enabled').checked = (typeof items.enabled === 'undefined') ? defaults.enabled : !!items.enabled;
    $('threshold').value = (typeof items.hideThreshold === 'undefined') ? defaults.hideThreshold : items.hideThreshold;
  });
}

function save() {
  const blocked = $('blocked').value.split(/\n/).map(s => s.trim()).filter(Boolean);
  const whitelist = $('whitelist').value.split(/\n/).map(s => s.trim()).filter(Boolean);
  const replacementMessage = $('replacement').value.trim() || defaults.replacementMessage;
  let hideThreshold = parseFloat($('threshold').value);
  if (isNaN(hideThreshold) || hideThreshold < 0 || hideThreshold > 1) hideThreshold = defaults.hideThreshold;

  const enabled = !!$('enabled').checked;

  chrome.storage.sync.set({
    blockedKeywords: blocked,
    whitelist: whitelist,
    replacementMessage: replacementMessage,
    enabled: enabled,
    hideThreshold: hideThreshold
  }, () => {
    alert('Settings saved.');
    chrome.runtime.sendMessage({ type: 'ERADICATOR_RELOAD' }, () => {});
  });
}

function testReload() {
  chrome.runtime.sendMessage({ type: 'ERADICATOR_RELOAD' }, () => {
    alert('Reload message sent to active IG tabs (if any).');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  load();
  $('save').addEventListener('click', save);
  $('test').addEventListener('click', testReload);
});
