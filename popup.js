(async () => {
  const $ = (id) => document.getElementById(id);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  function showError(text) {
    $('error').textContent = text;
    $('error').hidden = false;
  }

  let host;
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'ping' });
    host = res.host;
  } catch {
    $('host').textContent = '';
    showError("This extension can't run on this page. If it's a regular website, reload the page and try again. Chrome's internal pages and the Chrome Web Store are blocked for extensions.");
    return;
  }

  const KEY = 'hidden:' + host;
  $('host').textContent = host;
  $('content').hidden = false;

  async function getRules() {
    const r = await chrome.storage.local.get(KEY);
    return r[KEY] || [];
  }

  async function render() {
    const rules = await getRules();
    const list = $('list');
    list.textContent = '';
    $('empty').hidden = rules.length > 0;
    $('clear').hidden = rules.length === 0;

    rules.forEach((sel) => {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = sel;
      code.title = sel;
      const btn = document.createElement('button');
      btn.textContent = 'Show';
      btn.addEventListener('click', async () => {
        const cur = await getRules();
        await chrome.storage.local.set({ [KEY]: cur.filter((s) => s !== sel) });
      });
      li.append(code, btn);
      list.append(li);
    });
  }

  $('pick').addEventListener('click', async () => {
    await chrome.tabs.sendMessage(tab.id, { type: 'startPicker' });
    window.close();
  });

  $('clear').addEventListener('click', async () => {
    await chrome.storage.local.remove(KEY);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY]) render();
  });

  render();
})();
