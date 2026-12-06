const nav = document.getElementById('nav');
const toggle = nav.querySelector('.nav-toggle');
const links = nav.querySelectorAll('.nav-links a');

toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});

links.forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }
});

const searchForm = document.getElementById('directory-search');
const searchInput = document.getElementById('resource-search');
const searchFeedback = document.getElementById('search-feedback');
const searchStatus = document.getElementById('search-status');
const suggestionButton = document.getElementById('suggested-search');
const suggestionAnnouncement = document.getElementById('suggestion-announcement');
const clearSearch = document.getElementById('clear-search');
const topicBrowser = document.getElementById('topic-browser');
const searchRecovery = document.getElementById('search-recovery');
const recoveryResources = document.getElementById('recovery-resources');
const recoveryLinks = Array.from(recoveryResources.querySelectorAll('[data-search-terms]'), item => ({
  item,
  terms: item.dataset.searchTerms.split(' ')
}));
const broaderSearch = document.getElementById('broader-search');
const searchResults = document.getElementById('directory-results');
const searchMatches = document.getElementById('directory-matches');
const resourceSections = Array.from(document.querySelectorAll('.resource-section'));

// Match common ways of asking for a service to wording already in the directory.
const searchTopics = [
  {
    term: 'childcare',
    query: /\b(?:child ?care|day ?care)\b/g,
    listing: /\b(?:child ?care|day ?care)\b/
  },
  {
    term: 'rent-assistance',
    query: /\b(?:help with (?:my )?rent|pay(?:ing)? (?:my )?rent|rent(?:al)? (?:assistance|help|relief))\b/g,
    listing: /\b(?:eviction prevention|rent(?:al)? (?:(?:arrears )?assistance|relief|payments?)|rent or utility payments)\b/
  },
  {
    term: 'utility-bills',
    query: /\b(?:(?:help with |pay(?:ing)? )?(?:my )?(?:power|electric(?:ity)?|heating|energy|utility) bills?|(?:energy|utility) assistance)\b/g,
    listing: /\b(?:energy assistance|utility assistance|heating bills?|energy costs|electric bills?|utility payments?|bill credits?|bill discounts?|payment assistance)\b/
  },
  {
    term: 'emergency-shelter',
    query: /\b(?:shelter (?:for )?(?:tonight|right now)|emergency shelter|overnight shelter|(?:somewhere|a place) to (?:sleep|stay) tonight)\b/g,
    listing: /\b(?:shelter access hub|shelter finder|urgent shelter assistance|emergency (?:overnight )?(?:family )?shelter|overnight (?:adult |family )?shelter)\b/
  },
  {
    term: 'domestic-violence',
    query: /\b(?:escape abuse|leave an abusive relationship|domestic violence)\b/g,
    listing: /\b(?:domestic(?:(?: and| or) sexual)? violence|intimate partner violence)\b/
  },
  {
    term: 'food-benefits',
    query: /\b(?:food stamps|basic food|snap benefits)\b/g,
    listing: /\b(?:basic food|snap benefits|food and cash benefits|supplemental nutrition assistance program)\b/
  }
];
const fillerWords = new Set([
  'a', 'am', 'an', 'are', 'can', 'do', 'does', 'find', 'for', 'get', 'help', 'how',
  'i', 'in', 'is', 'me', 'my', 'near', 'nearby', 'need', 'of', 'please', 'show', 'the', 'to',
  'want', 'where', 'with', 'you'
]);
const directoryPlaces = [
  'university place', 'gig harbor', 'lake tapps', 'south hill', 'bonney lake',
  'south tacoma', 'north tacoma', 'east tacoma', 'central tacoma', 'tacoma',
  'lakewood', 'puyallup', 'parkland', 'spanaway', 'steilacoom', 'fircrest',
  'fife', 'milton', 'edgewood', 'sumner', 'ruston', 'dupont', 'orting',
  'graham', 'eatonville', 'buckley', 'roy'
];
const placePattern = new RegExp(
  '\\b(?:(?:in|near|around) )?(?:' + directoryPlaces.join('|') + ')(?: wa(?:shington)?)?\\b',
  'g'
);

function searchWords(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+/gu) || [];
}

function indexWords(text) {
  const words = searchWords(text);
  const phrase = words.join(' ');
  for (const { term, listing } of searchTopics) {
    if (listing.test(phrase)) words.push(term);
  }
  return new Set(words);
}

const vocabulary = new Set(['daycare']);
const resourceIndex = resourceSections.flatMap(section => {
  const category = section.querySelector('h2').textContent.replace(/^\d+\.\s*/, '');
  return Array.from(section.querySelectorAll('.resource-entry'), element => {
    const title = element.querySelector('h3, h4').textContent;
    const body = Array.from(element.querySelectorAll('p'), p => p.textContent)
      .join(' ').replace(/https?:\/\/\S+/gi, '');
    const titleWords = indexWords(title);
    const bodyWords = indexWords(body);
    for (const word of [...titleWords, ...bodyWords]) vocabulary.add(word);
    return { element, category, titleWords, bodyWords };
  });
});

function queryTerms(phrase) {
  phrase = phrase.replace(/\b(?:i(?: am| m) looking for|can t|cannot)\b/g, ' ');
  for (const { term, query } of searchTopics) {
    phrase = phrase.replace(query, term);
  }
  return [...new Set(phrase.split(' ').filter(word => word && !fillerWords.has(word)))];
}

function hasPrefix(words, term) {
  if (term.length < 3) return false;
  for (const word of words) {
    if (word.startsWith(term)) return true;
  }
  return false;
}

function scoreListing({ titleWords, bodyWords }, terms) {
  let score = 0;
  for (const term of terms) {
    if (titleWords.has(term)) score += 8;
    else if (hasPrefix(titleWords, term)) score += 4;
    else if (bodyWords.has(term)) score += 2;
    else if (hasPrefix(bodyWords, term)) score += 1;
    else return 0;
  }
  return score;
}

function matchingListings(terms) {
  if (terms.length === 0) return [];
  return resourceIndex
    .map(entry => ({ entry, score: scoreListing(entry, terms) }))
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(result => result.entry);
}

function isOneEditAway(word, candidate) {
  if (word.length < candidate.length) return isOneEditAway(candidate, word);
  if (word.length - candidate.length > 1) return false;

  let index = 0;
  while (index < candidate.length && word[index] === candidate[index]) index++;
  if (word.length > candidate.length) return word.slice(index + 1) === candidate.slice(index);
  if (index === word.length) return false;
  return word.slice(index + 1) === candidate.slice(index + 1) ||
    (word[index] === candidate[index + 1] && word[index + 1] === candidate[index] &&
      word.slice(index + 2) === candidate.slice(index + 2));
}

function suggestSearch(input, terms) {
  // Offer one plausible correction when the original search returned no results.
  const unknown = terms.filter(term => !vocabulary.has(term) && !hasPrefix(vocabulary, term));
  if (unknown.length !== 1 || !/^\p{L}{4,24}$/u.test(unknown[0])) return '';

  const [typo] = unknown;
  let suggestion = '';
  for (const word of vocabulary) {
    if (!/^\p{L}+$/u.test(word) || !isOneEditAway(typo, word)) continue;
    const correctedQuery = input.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu, token =>
      searchWords(token)[0] === typo ? word : token);
    const correctedTerms = queryTerms(searchWords(correctedQuery).join(' '));
    if (!resourceIndex.some(entry => scoreListing(entry, correctedTerms) > 0)) continue;
    if (suggestion) return '';
    suggestion = correctedQuery;
  }
  return suggestion;
}

function renderMatches(matches) {
  const fragment = document.createDocumentFragment();
  for (const { element, category } of matches) {
    const result = element.cloneNode(true);
    result.removeAttribute('id');
    result.removeAttribute('tabindex');

    const originalTitle = result.querySelector('h3, h4');
    const title = document.createElement('h3');
    title.textContent = originalTitle.textContent;
    originalTitle.replaceWith(title);

    const label = document.createElement('p');
    label.className = 'result-category';
    label.textContent = category;
    result.prepend(label);
    fragment.append(result);
  }
  searchMatches.replaceChildren(fragment);
  searchResults.hidden = matches.length === 0;
}

let suggestedQuery = '';
let countywideQuery = '';

function updateRecovery(phrase, terms, noMatches) {
  let hasFinder = false;
  for (const link of recoveryLinks) {
    const relevant = noMatches && link.terms.some(term => terms.includes(term));
    link.item.hidden = !relevant;
    hasFinder ||= relevant;
  }

  countywideQuery = '';
  if (noMatches) {
    const withoutPlace = phrase.replace(placePattern, ' ').replace(/\s+/g, ' ').trim();
    const broaderTerms = queryTerms(withoutPlace);
    if (withoutPlace !== phrase && resourceIndex.some(entry => scoreListing(entry, broaderTerms) > 0)) {
      countywideQuery = withoutPlace;
    }
  }

  recoveryResources.hidden = !hasFinder;
  broaderSearch.hidden = !countywideQuery;
  broaderSearch.textContent = countywideQuery ? 'Search countywide for "' + countywideQuery + '"' : '';
  searchRecovery.hidden = !hasFinder && !countywideQuery;
}

function filterResources() {
  const input = searchInput.value.trim();
  const phrase = searchWords(input).join(' ');
  const searching = phrase.length > 0;
  const terms = queryTerms(phrase);
  const matches = matchingListings(terms);
  const noMatches = searching && matches.length === 0;
  suggestedQuery = noMatches ? suggestSearch(input, terms) : '';
  const suggestionLabel = suggestedQuery ? 'Did you mean “' + suggestedQuery + '”?' : '';

  for (const section of resourceSections) section.hidden = searching;
  topicBrowser.hidden = matches.length > 0;
  searchFeedback.classList.toggle('has-query', searching);
  suggestionButton.hidden = !suggestedQuery;
  suggestionButton.textContent = suggestionLabel;
  suggestionAnnouncement.textContent = suggestionLabel ? ' ' + suggestionLabel : '';
  clearSearch.hidden = !searching;
  renderMatches(matches);
  updateRecovery(phrase, terms, noMatches);

  if (!searching) {
    searchStatus.textContent = '';
  } else if (matches.length === 0) {
    searchStatus.textContent = suggestedQuery || !searchRecovery.hidden
      ? 'No matching listings. Try one of the options below.'
      : 'No matching listings. Try fewer words or browse by topic below.';
  } else {
    const message = [matches.length === 1 ? '1 matching listing.' : matches.length + ' matching listings.'];
    if (/\b(?:near me|nearby)\b/.test(phrase)) message.push('Add a city to narrow these results.');
    if (terms.includes('emergency-shelter') && /\b(?:tonight|right now)\b/.test(phrase)) {
      message.push('Contact the provider to ask about current openings.');
    }
    searchStatus.textContent = message.join(' ');
  }
  return searching;
}

searchInput.addEventListener('input', filterResources);
searchForm.addEventListener('submit', event => {
  event.preventDefault();
  if (filterResources()) {
    searchFeedback.focus({ preventScroll: true });
    searchForm.scrollIntoView({ block: 'start' });
  }
});
suggestionButton.addEventListener('click', () => {
  searchInput.value = suggestedQuery;
  filterResources();
  searchInput.focus();
});
clearSearch.addEventListener('click', () => {
  searchInput.value = '';
  filterResources();
  searchInput.focus();
});
broaderSearch.addEventListener('click', () => {
  searchInput.value = countywideQuery;
  filterResources();
  searchInput.focus();
});

// Restore the directory before following a shortcut from an empty search.
for (const panel of [topicBrowser, searchRecovery]) {
  panel.addEventListener('click', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!event.target.closest('a[href^="#"]') || !searchInput.value) return;
    searchInput.value = '';
    filterResources();
  });
}

window.addEventListener('pageshow', filterResources);
searchForm.hidden = false;
