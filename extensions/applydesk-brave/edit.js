import { payload } from './parse.js';
const tabId = Number(new URL(location.href).searchParams.get('tab'));
const key = 'draft-' + tabId;
const entry = (await chrome.storage.session.get(key))[key];
const form = document.querySelector('form');
const button = document.querySelector('button');
const message = document.getElementById('message');
const fields = ['role', 'company', 'url', 'text'].map(id => document.getElementById(id));

if (!entry || Date.now() - entry.time > 600000) {
  message.textContent = 'Reopen Save from your job tab.';
} else {
  await chrome.storage.session.remove(key);
  message.textContent = entry.error;
  for (const field of fields) field.value = entry.draft[field.id];
  button.disabled = false;
  fields.find(field => !field.value)?.focus();
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  const draft = Object.fromEntries(fields.map(field => [field.id, field.value]));
  try { payload(draft); } catch (error) { message.textContent = error.message; return; }
  button.disabled = true;
  message.textContent = 'Saving…';
  try {
    const error = await chrome.runtime.sendMessage({ tabId, draft });
    if (error === '') return window.close();
    message.textContent = error || 'Check Jobs before retrying.';
  } catch { message.textContent = 'Check Jobs before retrying.'; }
  button.disabled = false;
});
