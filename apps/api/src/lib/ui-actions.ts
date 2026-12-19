export const actionScript = `<div class="toast" id="toast" role="status" aria-live="polite">copied</div>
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
    function copyText(t) {
      if (!navigator.clipboard) return prompt('Copy this link or text', t);
      navigator.clipboard.writeText(t).then(function() {
        var el = document.getElementById('toast');
        if (!el) return;
        el.textContent = 'copied';
        el.classList.add('show');
        setTimeout(function() { el.classList.remove('show'); }, 1400);
      }).catch(function() { prompt('Copy this link or text', t); });
    }
    function toggleManage(btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
    }
    function targetName(btn) {
      const card = btn.closest('.artifact-card');
      if (card) return card.querySelector('.artifact-name').textContent + ' (' + card.querySelector('.card-file').textContent + ')';
      return document.querySelector('.viewer-title h1').textContent;
    }
    function deleteArtifact(id, btn) {
      if (!id || !confirm('Permanently delete ' + targetName(btn) + '?')) return Promise.resolve(false);
      if (btn) btn.disabled = true;
      return fetch('/dashboard/artifacts/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin' })
        .then(function(r) { return r.json().then(function(j) { return { ok: r.ok, j: j }; }); })
        .then(function(res) {
          if (!res.ok) {
            alert((res.j && res.j.error) || 'Delete failed');
            if (btn) btn.disabled = false;
            return false;
          }
          if (btn && btn.closest('.artifact-card')) location.reload();
          return true;
        })
        .catch(function() {
          alert('Delete failed');
          if (btn) btn.disabled = false;
          return false;
        });
    }
    function deleteArtifactAndGo(id, btn, href) {
      deleteArtifact(id, btn).then(function(ok) {
        if (ok && href) location.href = href;
      });
    }
    function revokeDevice(id, btn) {
      if (!id || !confirm('Revoke ' + btn.closest('.device-row').querySelector('.device-name').innerText + '? Its token will stop working immediately.')) return;
      if (btn) btn.disabled = true;
      fetch('/dashboard/devices/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin' })
        .then(function(r) { return r.json().then(function(j) { return { ok: r.ok, j: j }; }); })
        .then(function(res) {
          if (!res.ok) {
            alert((res.j && res.j.error) || 'Revoke failed');
            if (btn) btn.disabled = false;
            return;
          }
          location.reload();
        })
        .catch(function() {
          alert('Revoke failed');
          if (btn) btn.disabled = false;
        });
    }
    function shareAction(id, action, btn) {
      if (!id) return;
      var msg = action === 'rotate'
        ? 'Rotate secret link? Old ?s= URLs will stop working.'
        : 'Revoke secret link? Artifact becomes private (Access/device only).';
      if (!confirm(targetName(btn) + ': ' + msg)) return;
      if (btn) btn.disabled = true;
      fetch('/dashboard/artifacts/' + encodeURIComponent(id) + '/share/' + action, {
        method: 'POST',
        credentials: 'same-origin'
      })
        .then(function(r) { return r.json().then(function(j) { return { ok: r.ok, j: j }; }); })
        .then(function(res) {
          if (!res.ok) {
            alert((res.j && res.j.error) || action + ' failed');
            if (btn) btn.disabled = false;
            return;
          }
          if (action === 'revoke') {
            location.reload();
            return;
          }
          if (res.j && res.j.url) {
            var card = btn && btn.closest('.artifact-card');
            if (card) {
              var open = card.querySelector('a.btn-primary');
              var copy = card.querySelector('[data-copy-url]');
              if (open) open.href = res.j.url;
              if (copy) copy.dataset.copyUrl = res.j.url;
            }
            copyText(res.j.url);
          }
          if (btn) btn.disabled = false;
        })
        .catch(function() {
          alert(action + ' failed');
          if (btn) btn.disabled = false;
        });
    }
    function setExpiry(id, expires, btn) {
      if (!id || !expires) return;
      const current = Date.parse(btn.closest('.artifact-card').querySelector('time').dateTime);
      const proposed = expires === 'now' ? Date.now() : Date.now() + parseInt(expires, 10) * 86400000;
      const change = expires === 'now' ? 'Expire now and disable the link for ' :
        'Shorten expiry to ' + new Date(proposed).toLocaleString() + ' for ';
      if ((expires === 'now' || proposed < current) && !confirm(change + targetName(btn) + '?')) return;
      if (btn) btn.disabled = true;
      fetch('/dashboard/artifacts/' + encodeURIComponent(id), {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expires: expires })
      })
        .then(function(r) { return r.json().then(function(j) { return { ok: r.ok, j: j }; }); })
        .then(function(res) {
          if (!res.ok) {
            alert((res.j && res.j.error) || 'Expiry update failed');
            if (btn) btn.disabled = false;
            return;
          }
          location.reload();
        })
        .catch(function() {
          alert('Expiry update failed');
          if (btn) btn.disabled = false;
        });
    }
  </script>`;
