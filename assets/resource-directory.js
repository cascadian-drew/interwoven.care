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
const browseSearch = document.getElementById('browse-search');
const topicBrowser = document.getElementById('topic-browser');
const searchRecovery = document.getElementById('search-recovery');
const recoveryResources = document.getElementById('recovery-resources');
const resourceSections = Array.from(document.querySelectorAll('.resource-section'));

// IDs belong to the HTML, so edits to a heading never invalidate shared links.
// Keep controls outside paragraphs: search indexes the heading and paragraphs only.
const directoryURL = document.querySelector('link[rel="canonical"]').href;
const reviewFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
function prepareListing(article) {
  if (!article.id) return;
  article.tabIndex = -1;
  const heading = article.querySelector('h3, h4');
  const title = heading.textContent.trim();
  const url = directoryURL + '#' + article.id;
  if (article.dataset.access) {
    const labels = document.createElement('div');
    labels.className = 'access-labels';
    for (const text of article.dataset.access.split('|')) {
      const label = document.createElement('span');
      label.textContent = text;
      labels.append(label);
    }
    heading.after(labels);
  }
  const row = document.createElement('div');
  row.className = 'listing-actions';
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copy link';
  copy.setAttribute('aria-label', 'Copy link to ' + title);
  copy.dataset.link = url;
  const report = document.createElement('a');
  report.textContent = 'Report a change';
  report.setAttribute('aria-label', 'Report a change to ' + title);
  const body = title + '\n' + url + '\n\nWhat changed? Please leave out personal or family details.\n';
  report.href = 'mailto:bri@interwoven.care?subject=' + encodeURIComponent('Resource update: ' + title)
    + '&body=' + encodeURIComponent(body);
  row.append(copy, report);
  if (article.dataset.reviewed) {
    const reviewed = document.createElement('time');
    reviewed.dateTime = article.dataset.reviewed;
    reviewed.textContent = 'Reviewed ' + reviewFormat.format(new Date(reviewed.dateTime));
    row.append(reviewed);
  }
  article.append(row);
}
for (const section of resourceSections) {
  section.querySelectorAll('.resource-entry').forEach(prepareListing);
}

// One listener also covers search-result copies. Offer a selectable link if
// clipboard permissions are unavailable, including in some in-app browsers.
document.getElementById('main').addEventListener('click', async event => {
  const button = event.target.closest('.listing-actions button');
  if (!button) return;
  const row = button.parentElement;
  row.querySelector('.manual-link')?.remove();
  const message = row.querySelector('[role="status"]') || document.createElement('span');
  message.setAttribute('role', 'status');
  row.append(message);
  try {
    await navigator.clipboard.writeText(button.dataset.link);
    message.textContent = 'Link copied';
  } catch {
    message.textContent = 'Select and copy the link below.';
    const input = document.createElement('input');
    input.className = 'manual-link';
    input.readOnly = true;
    input.value = button.dataset.link;
    input.setAttribute('aria-label', 'Link to this resource');
    row.append(input);
    input.focus();
    input.select();
  }
});

const recoveryLinks = Array.from(recoveryResources.querySelectorAll('[data-search-terms]'), item => ({
  item,
  terms: item.dataset.searchTerms.split(' ')
}));
const broaderSearch = document.getElementById('broader-search');
const searchResults = document.getElementById('directory-results');
const searchMatches = document.getElementById('directory-matches');

// For these requests only a reviewed data-services tag can make a direct
// match. Keep tags and access notes with each listing when updating it.
// The alternatives below are shown separately, never counted as matches.
const serviceSearches = new Map([
  ['resource-information', []],
  ['peer-support', []],
  ['clothing-for-guests', []],
  ['wildlife-visit', []],
  ['shelter', ['shelter-finder', 'shelter-weather']],
  ['walk-in', []],
  ['walk-in-shelter', ['shelter-finder']],
  ['rent-assistance', []],
  ['childcare', ['childcare-support']],
  ['drop-off-childcare', ['childcare-finder']],
  ['drop-in-childcare', ['childcare-finder']],
  ['free-childcare', ['childcare-subsidy', 'childcare-finder']],
  ['respite', []],
  ['suicide-support', []],
  ['crisis-line', []],
  ['domestic-violence', ['dv-pet-support']],
  ['dv-hotline', []],
  ['holiday-meal', ['holiday-groceries']],
  ['holiday-groceries', []]
]);

const serviceMessages = new Map([
  ['walk-in-shelter', 'No listing here confirms walk-in shelter intake. Ask about intake before traveling.'],
  ['drop-off-childcare', 'No listing here confirms drop-off care. Ask a provider whether you can leave and what arrangements are needed.'],
  ['drop-in-childcare', 'No listing here confirms drop-in care. Ask about registration and timing.'],
  ['free-childcare', 'No listing here confirms free childcare. Ask about eligibility, fees and any copayment.'],
  ['shelter', 'No shelter program matches here. Check intake rules and openings before traveling.'],
  ['rent-assistance', 'No rent payment program matches this search. Check the directory link or try fewer words.'],
  ['suicide-support', 'For crisis support, call or text 988 using the links below.'],
  ['crisis-line', 'For crisis support, call or text 988 using the links below.'],
  ['dv-hotline', 'You can reach the National Domestic Violence Hotline using the link below.'],
  ['domestic-violence', 'You can reach the National Domestic Violence Hotline using the link below.']
]);

const searchTopics = [
  { term: 'childcare', query: /\b(?:child ?care|day ?care)\b/g },
  { term: 'rent-assistance', query: /\b(?:help with (?:my )?rent|pay(?:ing)? (?:my )?rent|(?:direct )?rent(?:al)? (?:arrears )?(?:assistance|help|relief|payments?)|rent)\b/g },
  { term: 'walk-in', query: /\bwalk ?(?:ins?|ups?)\b/g },
  { term: 'shelter', query: /\b(?:(?:emergency |overnight |homeless )?shelters?(?: (?:for )?(?:tonight|right now))?|(?:somewhere|a place) to (?:sleep|stay) tonight)\b/g },
  { term: 'domestic-violence', query: /\b(?:dv|d v|ipv|escape abuse|leave an abusive relationship|(?:domestic|(?:intimate )?partner|dating) (?:violence|abuse))\b/g },
  { term: 'suicide-support', query: /\b(?:9 8 8|988|suicide|suicidal(?: thoughts)?)(?: (?:and )?(?:prevention|crisis|lifeline|hot ?line|help ?line|line|support|number))*\b/g },
  { term: 'crisis-line', query: /\b(?:mental health )?crisis (?:hot ?line|help ?line|line|number)\b/g },
  { term: 'hotline', query: /\b(?:hot ?lines?|help ?lines?)(?: number)?\b/g },
  { term: 'respite', query: /\b(?:respite(?: care)?|(?:a )?break from caregiving|caregiver (?:relief|break))\b/g },
  // Keep Christmas as a qualifier so a different holiday meal cannot match.
  { term: 'holiday-meal', query: /(?:(?<=\bchristmas )|\bholiday )(?:meals?|dinners?|supper)\b/g },
  { term: 'holiday-groceries', query: /\b(?:christmas|holiday) (?:groceries|food)\b/g },
  {
    term: 'utility-bills',
    query: /\b(?:(?:help with |pay(?:ing)? )?(?:my )?(?:power|electric(?:ity)?|heating|energy|utility) bills?|(?:energy|utility) assistance)\b/g,
    listing: /\b(?:energy assistance|utility assistance|heating bills?|energy costs|electric bills?|utility payments?|bill credits?|bill discounts?|payment assistance)\b/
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
    if (listing?.test(phrase)) words.push(term);
  }
  return new Set(words);
}

const vocabulary = new Set();
function buildResourceIndex() {
  vocabulary.clear();
  vocabulary.add('daycare');
  return resourceSections.flatMap(section => {
    const category = section.querySelector('h2').textContent.replace(/^\d+\.\s*/, '');
    return Array.from(section.querySelectorAll('.resource-entry'), element => {
      const title = element.querySelector('h3, h4').textContent;
      const body = Array.from(element.querySelectorAll('p'), p => p.textContent)
        .join(' ').replace(/https?:\/\/\S+/gi, '');
      const titleWords = indexWords(title);
      const bodyWords = indexWords([body, element.dataset.searchAliases].filter(Boolean).join(' '));
      for (const word of [...titleWords, ...bodyWords]) vocabulary.add(word);
      const services = new Set((element.dataset.services || '').split(' '));
      return { element, category, titleWords, bodyWords, services };
    });
  });
}
let resourceIndex = buildResourceIndex();

function queryTerms(phrase) {
  phrase = phrase.replace(/\b(?:i(?: am| m) looking for|can t|cannot)\b/g, ' ');
  for (const { term, query } of searchTopics) {
    phrase = phrase.replace(query, term);
  }
  // Keep every other qualifier (including the city) when matching a
  // service. A family may put the access condition before or after it.
  const services = new Map();
  function qualify(service, condition, qualified) {
    if (phrase.split(' ').includes(service) && condition.test(phrase)) {
      services.set(qualified, service);
      phrase = phrase.replace(condition, ' ');
    }
  }
  qualify('shelter', /\b(?:walk-in|without (?:a )?referral|no referral(?: required)?)\b/, 'walk-in-shelter');
  qualify('childcare', /\b(?:free|no cost|at no charge)\b/, 'free-childcare');
  qualify('childcare', /\bdrop ?off\b/, 'drop-off-childcare');
  qualify('childcare', /\bdrop ?in\b/, 'drop-in-childcare');
  qualify('domestic-violence', /\b(?:hotline|crisis-line|phone number)\b/, 'dv-hotline');

  const terms = new Set(phrase.split(' ').filter(word => word && !fillerWords.has(word)));
  if (terms.has('shelter') && terms.delete('families')) terms.add('family');
  for (const service of services.values()) terms.delete(service);
  return [...services.keys(), ...terms];
}

function hasPrefix(words, term) {
  if (term.length < 3) return false;
  for (const word of words) {
    if (word.startsWith(term)) return true;
  }
  return false;
}

function scoreListing({ titleWords, bodyWords, services }, terms) {
  let score = 0;
  for (const term of terms) {
    if (serviceSearches.has(term) && !services.has(term)) return 0;
    if (titleWords.has(term)) score += 8;
    else if (services.has(term)) score += 4;
    else if (hasPrefix(titleWords, term)) score += 4;
    else if (bodyWords.has(term)) score += 2;
    else if (hasPrefix(bodyWords, term)) score += 1;
    else return 0;
  }
  return score;
}

function matchingListings(terms) {
  const matches = [];
  const related = [];
  if (terms.length) {
    const service = terms.find(term => serviceSearches.get(term)?.length);
    const alternatives = serviceSearches.get(service);
    const filters = terms.filter(term => term !== service);
    for (const entry of resourceIndex) {
      const score = scoreListing(entry, terms);
      if (score) {
        matches.push({ entry, score });
      } else if (alternatives?.some(tag => entry.services.has(tag)) &&
                 (!filters.length || scoreListing(entry, filters))) {
        related.push(entry);
      }
    }
  }
  matches.sort((a, b) => b.score - a.score);
  return { matches: matches.map(result => result.entry), related };
}

function hasResults(terms) {
  const { matches, related } = matchingListings(terms);
  return matches.length + related.length > 0;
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
    if (!hasResults(correctedTerms)) continue;
    if (suggestion) return '';
    suggestion = correctedQuery;
  }
  return suggestion;
}

function renderMatches(matches, related) {
  const fragment = document.createDocumentFragment();
  function appendResult({ element, category }) {
    const result = element.cloneNode(true);
    result.querySelectorAll('.manual-link, .listing-actions [role="status"]').forEach(node => node.remove());
    result.removeAttribute('id');
    result.removeAttribute('tabindex');

    const originalTitle = result.querySelector('h3, h4');
    const title = document.createElement('h3');
    title.textContent = originalTitle.textContent;
    originalTitle.replaceWith(title);
    if (element.dataset.searchNote) {
      const note = document.createElement('p');
      note.className = 'result-note';
      note.textContent = element.dataset.searchNote;
      title.after(note);
    }

    const label = document.createElement('p');
    label.className = 'result-category';
    label.textContent = category;
    result.prepend(label);
    fragment.append(result);
  }
  matches.forEach(appendResult);
  if (related.length) {
    if (matches.length) {
      const heading = document.createElement('h2');
      heading.className = 'related-heading';
      heading.textContent = 'Related help';
      fragment.append(heading);
    }
    related.forEach(appendResult);
  }
  searchResults.querySelector('h2').textContent = matches.length ? 'Search results' : 'Related help';
  searchMatches.replaceChildren(fragment);
  searchResults.hidden = !matches.length && !related.length;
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
    if (withoutPlace !== phrase && hasResults(broaderTerms)) {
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
  const { matches, related } = matchingListings(terms);
  const noMatches = searching && !matches.length;
  const empty = noMatches && !related.length;
  suggestedQuery = empty ? suggestSearch(input, terms) : '';
  const suggestionLabel = suggestedQuery ? 'Did you mean “' + suggestedQuery + '”?' : '';

  for (const section of resourceSections) section.hidden = searching;
  topicBrowser.hidden = Boolean(matches.length || related.length);
  browseSearch.hidden = !topicBrowser.hidden;
  browseSearch.setAttribute('aria-expanded', 'false');
  searchFeedback.classList.toggle('has-query', searching);
  suggestionButton.hidden = !suggestedQuery;
  suggestionButton.textContent = suggestionLabel;
  suggestionAnnouncement.textContent = suggestionLabel ? ' ' + suggestionLabel : '';
  clearSearch.hidden = !input;
  renderMatches(matches, related);
  updateRecovery(phrase, terms, empty);

  const message = [];
  if (matches.length) {
    message.push(matches.length === 1 ? '1 matching listing.' : matches.length + ' matching listings.');
    if (/\b(?:near me|nearby)\b/.test(phrase)) message.push('Add a city to narrow these results.');
    if (terms.includes('shelter')) message.push('Call first to check intake rules and openings.');
  } else if (noMatches) {
    const guidance = terms.map(term => serviceMessages.get(term)).find(Boolean);
    message.push(guidance || 'No matching listings here.');
    if (empty && !guidance) message.push('Try fewer words or browse by topic below.');
  }
  if (related.length) message.push(related.length === 1 ? '1 related resource below.' : related.length + ' related resources below.');
  searchStatus.textContent = message.join(' ');
  if (terms.includes('walk-in-shelter') || terms.includes('shelter')) {
    const hub = document.createElement('a');
    hub.className = 'shelter-call';
    hub.href = 'tel:+12534444563';
    hub.textContent = 'Call the Shelter Access Hub at 253‑444‑4563';
    searchStatus.append(' ', hub);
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

browseSearch.addEventListener('click', () => {
  topicBrowser.hidden = !topicBrowser.hidden;
  browseSearch.setAttribute('aria-expanded', String(!topicBrowser.hidden));
});

// Restore the directory before following a shortcut from a search.
for (const panel of [topicBrowser, searchRecovery, searchResults]) {
  panel.addEventListener('click', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!event.target.closest('a[href^="#"]') || !searchInput.value) return;
    searchInput.value = '';
    filterResources();
  });
}

// Use the published offsets, independent of the visitor's time zone. A cutoff
// can apply to one occurrence or note without retiring the entire listing.
function retireEndedDates(sections, now) {
  let changed = false;
  let next = Infinity;
  for (const section of sections) {
    for (const item of section.querySelectorAll('[data-end]')) {
      const end = Date.parse(item.dataset.end);
      if (!Number.isFinite(end)) continue;
      if (end <= now) {
        item.remove();
        changed = true;
      } else {
        next = Math.min(next, end);
      }
    }
  }
  return { changed, next };
}

// Keep the seasonal URL and section anchors valid throughout the year.
const seasonal = topicBrowser.hasAttribute('data-seasonal');
const pageTitle = document.getElementById('page-title');
const regularTitle = pageTitle.textContent;
const pacificMonth = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', month: 'numeric', year: 'numeric'
});
function updateSeason(now) {
  if (!seasonal) return Infinity;
  const parts = pacificMonth.formatToParts(now);
  const month = Number(parts.find(part => part.type === 'month').value);
  const year = Number(parts.find(part => part.type === 'year').value);
  const holidays = month >= 11;
  const title = holidays ? pageTitle.dataset.holidayTitle :
    month <= 2 ? pageTitle.dataset.winterTitle : regularTitle;
  if (pageTitle.textContent !== title) {
    document.title = document.title.replace(pageTitle.textContent, title);
    pageTitle.textContent = title;
  }
  for (const item of topicBrowser.querySelectorAll('[data-off-season]')) {
    const section = document.getElementById(item.querySelector('a').hash.slice(1));
    if (!section) continue;
    const inactive = !holidays && !section.querySelector('.resource-entry');
    if (item.hidden !== inactive) {
      item.hidden = inactive;
      if (inactive) resourceSections.at(-1).after(section);
      else document.getElementById('family-activities').before(section);
    }
  }
  // Pacific midnight on Jan 1 and Mar 1 uses standard time. Nov 1 midnight
  // is before the autumn clock change, even when it falls on a Sunday.
  if (holidays) return Date.UTC(year + 1, 0, 1, 8);
  return month <= 2 ? Date.UTC(year, 2, 1, 8) : Date.UTC(year, 10, 1, 7);
}

if (seasonal || document.querySelector('.resource-section [data-end]')) {
  let expiryTimer;
  function refreshDates() {
    clearTimeout(expiryTimer);
    const now = Date.now();
    const { changed, next: expiry } = retireEndedDates(resourceSections, now);
    const next = Math.min(expiry, updateSeason(now));
    if (changed) {
      resourceIndex = buildResourceIndex();
      filterResources();
    }
    if (Number.isFinite(next)) {
      // Browsers cap the duration of one timeout. Check at least daily.
      expiryTimer = setTimeout(refreshDates, Math.max(0, Math.min(next - Date.now(), 86400000)));
    }
  }
  refreshDates();
  window.addEventListener('pageshow', refreshDates);
  document.addEventListener('visibilitychange', refreshDates);
}

// A texted link or a Back/Forward navigation can arrive during a search.
function revealDirectoryTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.closest('.resource-section') || !searchInput.value) return;
  searchInput.value = '';
  filterResources();
  target.scrollIntoView();
}
window.addEventListener('hashchange', revealDirectoryTarget);
window.addEventListener('pageshow', () => {
  filterResources();
  revealDirectoryTarget();
});
searchForm.hidden = false;
