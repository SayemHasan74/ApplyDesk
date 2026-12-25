import { capture, payload } from './parse.js';
import { sendJob } from './save.js';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({
    id: 'save', title: 'Save selection to ApplyDesk', contexts: ['selection'],
    documentUrlPatterns: ['https://www.linkedin.com/*', 'https://linkedin.com/*']
  }));
});

const pending = new Set();
const key = id => 'draft-' + id;
const label = { saved: 'Saved', duplicate: 'Already tracking this role at this company', busy: 'Saving…', edit: 'Check job details' };

async function status(tabId, state, detail = '') {
  const [text, color] = { saved: ['✓', '#047857'], duplicate: ['DUP', '#4f46a1'],
    busy: ['…', '#334155'], edit: ['EDIT', '#92400e'] }[state];
  await Promise.all([
    chrome.action.setBadgeText({ tabId, text }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setTitle({ tabId, title: label[state] + (detail ? ' · ' + detail : '') })
  ]);
}

async function review(tabId, draft, error) {
  await status(tabId, 'edit', error);
  await chrome.storage.session.set({ [key(tabId)]: { draft, error, time: Date.now() } });
  const url = chrome.runtime.getURL('edit.html?tab=' + tabId);
  await chrome.windows.create({ url, type: 'popup', width: 440, height: 590 });
}

async function save(tabId, draft) {
  if (pending.has(tabId)) return 'A save is in progress.';
  pending.add(tabId);
  try {
    await status(tabId, 'busy');
    const result = await sendJob(payload(draft));
    if (result === 'saved' || result === 'duplicate') {
      await chrome.storage.session.remove(key(tabId));
      await status(tabId, result, draft.role + ' at ' + draft.company);
      return '';
    }
    await status(tabId, 'edit', result);
    return result;
  } catch {
    const message = 'Could not confirm save. Check Jobs before retrying.';
    await status(tabId, 'edit', message);
    return message;
  } finally { pending.delete(tabId); }
}

async function start(tab, selection = '', url = tab.url) {
  if (pending.has(tab.id)) return;
  const draft = capture(url, tab.title, selection);
  return review(tab.id, draft, draft.ready
    ? 'Review the details, then click Save to ApplyDesk. Nothing has been saved yet.'
    : 'Check the role, company and matching job link. Nothing has been saved yet.');
}

chrome.action.onClicked.addListener(tab => start(tab));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'save' && !info.frameId) start(tab, info.selectionText, info.pageUrl);
});
chrome.tabs.onRemoved.addListener(id => chrome.storage.session.remove(key(id)));
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const tabId = message?.tabId;
  if (!Number.isInteger(tabId) || sender.id !== chrome.runtime.id ||
      sender.url !== chrome.runtime.getURL('edit.html?tab=' + tabId)) return;
  save(tabId, message.draft).then(reply, () => reply('Reopen the job tab and try again.'));
  return true;
});
