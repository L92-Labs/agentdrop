export const actionScript = `<div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script>
    const titleToggle = document.getElementById('title-toggle');
    if (titleToggle && window.ResizeObserver) {
      const heading = document.getElementById('file-title');
      heading.classList.add('collapsed');
      new ResizeObserver(() => {
        if (heading.classList.contains('collapsed')) titleToggle.hidden = heading.scrollHeight <= heading.clientHeight + 1;
      }).observe(heading);
      titleToggle.onclick = () => {
        const collapsed = heading.classList.toggle('collapsed');
        titleToggle.setAttribute('aria-expanded', String(!collapsed));
        titleToggle.textContent = collapsed ? 'Show full title' : 'Collapse title';
      };
    }
    let toastTimer;
    function announce(message) {
      const toast = document.getElementById('toast');
      clearTimeout(toastTimer);
      toast.textContent = '';
      toastTimer = setTimeout(() => {
        toast.textContent = message;
        toast.classList.add('show');
        toastTimer = setTimeout(() => {
          toast.classList.remove('show');
          toast.textContent = '';
        }, 3200);
      }, 60);
    }
    function copyText(text, message = 'Link copied') {
      const fallback = () => prompt('Copy this link or text', text);
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(text).then(() => announce(message), fallback);
    }
    function toggleManage(btn) {
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    }
    function targetName(btn) {
      const card = btn.closest('.artifact-card');
      if (card) return card.querySelector('.artifact-name').textContent + ' (' + card.querySelector('.card-file').textContent + ')';
      return document.querySelector('.viewer-title h1').textContent;
    }

    // Re-read counts, permissions and pagination after a change. Retain only
    // the panel ID, list position and outcome in this tab, never names or share URLs.
    const returnKey = 'agentdrop.action';
    function refreshList(btn, message) {
      const device = !!btn.closest('.device-row');
      const row = device ? '.device-row' : '.artifact-card';
      const index = Array.from(document.querySelectorAll(row)).indexOf(btn.closest(row));
      const panel = btn.closest('.manage-panel')?.id;
      try {
        sessionStorage.setItem(returnKey, JSON.stringify({ device, index, message, panel }));
      } catch {}
      location.reload();
    }
    if (document.getElementById('devices')) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(returnKey));
        if (saved) {
          sessionStorage.removeItem(returnKey);
          const items = document.querySelectorAll(saved.device ? '.device-row button' : '.btn-manage');
          const existing = Array.from(items).find(item => saved.panel && item.getAttribute('aria-controls') === saved.panel);
          if (existing) toggleManage(existing);
          const next = existing || items[Math.min(saved.index, items.length - 1)] ||
            document.querySelector(saved.device ? '#devices h2' : 'main h1');
          next.tabIndex = next.matches('button') ? 0 : -1;
          next.focus();
          announce(saved.message);
        }
      } catch {}
    }
    async function mutate(btn, path, method, data) {
      const host = btn.closest('.manage-panel,.device-row,.viewer-actions');
      if (host.hasAttribute('aria-busy')) return;
      host.setAttribute('aria-busy', 'true');
      host.querySelector('.action-error')?.remove();
      const failure = message => {
        const error = document.createElement('p');
        error.className = 'action-error';
        error.setAttribute('role', 'alert');
        error.textContent = message;
        host.append(error);
        return null;
      };
      const login = 'Your session may have expired. Reload to sign in again.';
      try {
        const response = await fetch('/dashboard/' + path, {
          method, redirect: 'manual', credentials: 'same-origin',
          ...(data ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {})
        });
        if (response.type === 'opaqueredirect' || response.status === 401) return failure(login);
        if (!response.headers.get('content-type')?.includes('application/json')) {
          return failure(response.status === 403 ? login : 'Unexpected response. Reload to check your session.');
        }
        const result = await response.json();
        if (response.ok && result.ok) return result;
        const messages = {
          access_required: login, not_found: 'This item is no longer available. Refresh the list.',
          not_secret: 'This link is no longer secret. Refresh the list.',
          retention_limit: 'This file has a maximum lifetime set by its tags. Choose a shorter expiry.',
          invalid_expires: 'Choose a lifetime within the instance limit.'
        };
        return failure(messages[result.error] || 'Could not save this change. Reload and try again.');
      } catch {
        return failure('Change could not be confirmed. Check your connection and reload before retrying.');
      } finally {
        host.removeAttribute('aria-busy');
      }
    }
    async function deleteArtifact(id, btn) {
      if (!id || !confirm('Permanently delete ' + targetName(btn) + '?')) return false;
      const done = await mutate(btn, 'artifacts/' + encodeURIComponent(id), 'DELETE');
      if (done && btn.closest('.artifact-card')) refreshList(btn, 'Artifact deleted');
      return !!done;
    }
    async function deleteArtifactAndGo(id, btn, href) {
      if (await deleteArtifact(id, btn)) location.href = href;
    }
    async function revokeDevice(id, btn) {
      if (!id || !confirm('Revoke ' + btn.closest('.device-row').querySelector('.device-name').innerText + '? Its token will stop working immediately.')) return;
      if (await mutate(btn, 'devices/' + encodeURIComponent(id), 'DELETE')) refreshList(btn, 'Device revoked');
    }
    async function shareAction(id, action, btn) {
      const msg = action === 'rotate' ? 'Rotate the link and invalidate previous links?' : 'Revoke the link and make this file private?';
      if (!id || !confirm(targetName(btn) + ': ' + msg)) return;
      const result = await mutate(btn, 'artifacts/' + encodeURIComponent(id) + '/share/' + action, 'POST');
      if (!result) return;
      if (action === 'revoke') return refreshList(btn, 'Link revoked. Artifact is private.');
      const card = btn.closest('.artifact-card');
      card.querySelector('a.btn-primary').href = result.url;
      card.querySelector('[data-copy-url]').dataset.copyUrl = result.url;
      copyText(result.url, 'New link copied');
    }
    async function setExpiry(id, expires, btn) {
      const current = Date.parse(btn.closest('.artifact-card').querySelector('time').dateTime);
      const proposed = expires === 'now' ? Date.now() : Date.now() + parseInt(expires, 10) * 86400000;
      const change = expires === 'now' ? 'Expire now and disable the link for ' :
        'Shorten expiry to ' + new Date(proposed).toLocaleString() + ' for ';
      if ((expires === 'now' || proposed < current) && !confirm(change + targetName(btn) + '?')) return;
      if (await mutate(btn, 'artifacts/' + encodeURIComponent(id), 'PATCH', { expires })) {
        refreshList(btn, expires === 'now' ? 'Artifact expired' : 'Expiry updated');
      }
    }
  </script>`;
