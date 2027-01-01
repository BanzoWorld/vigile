// Un clic sur l'icône ouvre le rapport complet de la page en cours.
chrome.action.onClicked.addListener((tab) =>
  chrome.tabs.create({
    url:
      chrome.runtime.getURL('app.html') +
      (/^https:\/\/(?:github\.com|huggingface\.co|www\.npmjs\.com|pypi\.org)\//.test(tab.url || '')
        ? '#scan=' + encodeURIComponent(tab.url)
        : ''),
  }),
);
