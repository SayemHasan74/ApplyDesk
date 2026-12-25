// Serialized by scripting.executeScript. Keep this function self-contained.
export async function submit(job) {
  if (location.origin !== 'https://apply-desk-six.vercel.app' || window !== window.top)
    return 'Wrong ApplyDesk origin. Nothing sent.';
  const errors = {
    400: 'Check the job details.', 401: 'Sign in to ApplyDesk and try again.',
    403: 'Owner access required. Check your ApplyDesk sign-in.',
    413: 'Select a shorter description.', 429: 'Too many requests. Try later.'
  };
  const options = { credentials: 'same-origin', cache: 'no-store', redirect: 'error' };
  let started = false;
  try {
    const check = await fetch('/api/settings', { ...options, signal: AbortSignal.timeout(8000) });
    if (!check.ok || (await check.json()).ok !== true)
      return errors[check.status] || 'Could not verify owner access.';
    started = true;
    const response = await fetch('/api/jobs', { ...options, method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(job),
      signal: AbortSignal.timeout(12000) });
    if (response.status === 409) return 'duplicate';
    if (response.status !== 201) return errors[response.status] || 'Save unconfirmed. Check Jobs before retrying.';
    const result = await response.json();
    if (result.ok === true && result.data?.id) return 'saved';
  } catch {
    if (!started) return 'Could not connect to ApplyDesk. Check your connection.';
  }
  return 'Save unconfirmed. Check Jobs before retrying.';
}

export async function sendJob(job) {
  const origin = 'https://apply-desk-six.vercel.app';
  const existing = (await chrome.tabs.query({ url: origin + '/*', currentWindow: true }))
    .find(tab => tab.status === 'complete' && !tab.discarded && !tab.pendingUrl);
  const tab = existing || await chrome.tabs.create({ url: origin + '/settings', active: false });
  try {
    if (!existing) {
      const end = Date.now() + 15000;
      while ((await chrome.tabs.get(tab.id)).status !== 'complete') {
        if (Date.now() > end) return 'Timed out opening ApplyDesk.';
        await new Promise(resolve => setTimeout(resolve, 150));
      }
    }
    const current = await chrome.tabs.get(tab.id);
    if (!current.url?.startsWith(origin + '/')) return 'Sign in to ApplyDesk and try again.';
    const [response] = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, func: submit, args: [job]
    });
    return response?.result || 'Save unconfirmed. Check Jobs before retrying.';
  } finally {
    if (!existing) {
      const current = await chrome.tabs.get(tab.id).catch(() => null);
      if (current && !current.active && current.url?.startsWith(origin + '/')) {
        await chrome.tabs.remove(tab.id).catch(() => undefined);
      }
    }
  }
}
