import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

it('opens review for complete selections and only writes after form submission', async () => {
  const events = { action: vi.fn(), menu: vi.fn(), message: vi.fn() };
  const create = vi.fn().mockResolvedValue({});
  const executeScript = vi.fn().mockResolvedValue([{ result: 'saved' }]);
  const set = vi.fn();
  vi.stubGlobal('chrome', {
    runtime: { id: 'private-extension', getURL: (path: string) => 'chrome-extension://private-extension/' + path,
      onInstalled: { addListener: vi.fn() }, onMessage: { addListener: events.message } },
    action: { onClicked: { addListener: events.action }, setBadgeText: vi.fn(), setBadgeBackgroundColor: vi.fn(), setTitle: vi.fn() },
    contextMenus: { onClicked: { addListener: events.menu } },
    tabs: { onRemoved: { addListener: vi.fn() }, query: vi.fn().mockResolvedValue([
      { id: 20, status: 'complete', url: 'https://apply-desk-six.vercel.app/jobs' }
    ]), get: vi.fn().mockResolvedValue({ url: 'https://apply-desk-six.vercel.app/jobs' }) },
    storage: { session: { set, remove: vi.fn() } }, windows: { create },
    scripting: { executeScript }
  });
  await import('../../extensions/applydesk-brave/worker.js');
  await events.menu.mock.calls[0][0]({
    menuItemId: 'save', pageUrl: 'https://www.linkedin.com/feed/foryou/',
    selectionText: 'Example is Hiring Analyst\nApply Now: https://example.com/job'
  }, { id: 10, title: 'Feed | LinkedIn' });
  // Browser event listeners return void. Wait for the async review to open.
  await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(1));
  expect(executeScript).not.toHaveBeenCalled();
  const draft = set.mock.calls[0][0]['draft-10'].draft;
  expect(draft).toMatchObject({ company: 'Example', role: 'Analyst', ready: true });
  const reply = vi.fn();
  events.message.mock.calls[0][0]({ tabId: 10, draft },
    { id: 'private-extension', url: 'chrome-extension://private-extension/edit.html?tab=10' }, reply);
  await vi.waitFor(() => expect(reply).toHaveBeenCalledWith(''));
  expect(executeScript).toHaveBeenCalledTimes(1);
});
