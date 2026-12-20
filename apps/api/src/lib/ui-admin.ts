import { translator, sizeLabel, limitLabel, type Language } from "./i18n";
import type { Config } from "../config";
import type { UserUsage } from "./admin";
import { formatBytes } from "./device";
import { fields, MB, quotaCap } from "./instance-settings";
import { esc } from "./ui-esc";
import { initials, settingsPath } from "./workspace";
import { icon, stack } from "./workspace-art";

export const saveButton = (lang: Language = "en") => `<button class="save" form="policy" type="submit">${icon("check")}${translator(lang)("Save settings")}</button>`;

function visibilityTable(config: Config, base: Config, lang: Language = "en") {
  const tr = translator(lang);
  const modes = [
    ["private", "Private", "Only the owner", "lock"],
    ["secret", "Secret link", "Anyone with the secret link", "link"],
    ["public", "Public", "Anyone with the URL", "globe"],
  ] as const;
  const { allowed, defaultVisibility } = base.visibility;
  const rows = modes.map(([v, name, caption, symbol]) => {
    const permitted = allowed.includes(v);
    const canDefault = permitted && allowed.indexOf(v) <= allowed.indexOf(defaultVisibility);
    const on = config.visibility.allowed.includes(v);
    return `<tr>
      <td><div class="mode"><i>${icon(symbol)}</i><div><strong>${tr(name)}</strong><small>${tr(caption)}</small></div></div></td>
      <td><label class="toggle"><input type="checkbox" name="allowed" value="${v}" aria-label="${tr("Allow")} ${tr(name)}"${on ? " checked" : ""}${permitted ? "" : " disabled"}></label></td>
      <td><label class="radio"><input type="radio" name="defaultVisibility" value="${v}" aria-label="${tr("Default to")} ${tr(name)}"${config.visibility.defaultVisibility === v ? " checked" : ""}${canDefault ? "" : " disabled data-locked"}></label></td>
    </tr>`;
  });
  return `<div class="frame" id="visibility"><div class="card">
    <h2>${tr("Artifact visibility")}</h2><p>${tr("Choose how people can share files and which option new uploads use. Unavailable choices are restricted by the environment or the Allowed column.")}</p>
    <table id="vis" aria-label="${tr("Visibility rules")}">
    <thead><tr><th scope="col">${tr("Access")}</th><th scope="col">${tr("Allowed")}</th><th scope="col">${tr("Default")}</th></tr></thead>
    <tbody>${rows.join("")}</tbody></table>
    <p role="status" id="policyNote"></p>
  </div></div>`;
}

function storagePanel(used: number, max: number, lang: Language = "en") {
  const tr = translator(lang);
  const pct = max ? Math.round(used / max * 100) : 0;
  return `<section class="capacity" aria-label="${tr("Instance capacity")}"><div class="frame"><div class="snapshot">
    ${stack}
    <div class="storage"><h2>${tr("Instance storage")}</h2>
      <div class="figure"><strong class="amount">${sizeLabel(formatBytes(used), lang)}</strong><span>${max ? tr("of") + " " + sizeLabel(formatBytes(max), lang) : tr("Unlimited")}</span></div>
      ${max ? `<progress id="meter" aria-label="${tr("Storage used")}" max="100" value="${Math.min(100, pct)}"></progress>
        <div class="row"><span>${pct}% ${tr("used")}</span><span>${sizeLabel(formatBytes(Math.abs(max - used)), lang)} ${used > max ? tr("over quota") : tr("free")}</span></div>` : ""}
      <a class="storedLink" href="/dashboard">${tr("View artifacts")}<i>${icon("arrow")}</i></a>
    </div>
  </div></div></section>`;
}

export function settingsForm(config: Config, base: Config, used: number, lang: Language = "en") {
  const tr = translator(lang);
  const inputs = fields.map(([key, label, scale, kind]) => {
    const max = base.limits[key] / scale;
    const unlimited = kind === "quota" && !max;
    const days = key.toLowerCase().includes("retention");
    const unit = scale === MB ? "MB" : days ? "days" : key === "maxArtifacts" ? "files" : "uploads";
    const min = kind !== "positive" ? 0 : scale === MB ? 1 / MB : days ? 0.000001 : 1;
    return `<div class="field"><label for="limit-${key}">${limitLabel(label, lang)}
      <span class="input"><input id="limit-${key}" aria-describedby="cap-${key}" name="${key}" type="number" required min="${min}" step="${days || scale === MB ? "any" : 1}"
        ${unlimited ? "" : `max="${max}"`} value="${config.limits[key] / scale}"><em>${tr(unit)}</em></span></label>
      <small id="cap-${key}">${tr("Environment limit")} · ${unlimited ? tr("Unlimited") : max}</small></div>`;
  });
  function group(title: string, description: string, controls: string[]) {
    return `<section class="frame"><div class="card"><h2>${tr(title)}</h2><p>${tr(description)}</p>
      <div class="fields${controls.length === 3 ? " thirds" : ""}">${controls.join("")}</div></div></section>`;
  }
  return `<section id="settings" aria-label="${tr("Artifact settings")}"><div class="layout">
    ${storagePanel(used, config.limits.maxTotalStorageBytes, lang)}
    <form id="policy" method="post" action="${settingsPath}">
    ${visibilityTable(config, base, lang)}
    ${group("Storage and files", "Set size and count limits for active artifacts. Zero restores the storage or count limit from the environment.", inputs.slice(0,4))}
    ${group("Retention", "Set how long new uploads stay available. Existing expiry dates stay unchanged.", inputs.slice(4,7))}
    <section class="frame"><div class="card"><h2>${tr("Tags and lifecycle")}</h2>
      <p>${tr("One key=value per line. Add an optional lifetime, such as 24h or 30d. The shortest match wins for new files. These suggestions are visible to all devices.")}</p>
      <label class="tag-setting">${tr("Suggested tags and lifetimes")}
        <textarea class="input" name="tagRules" rows="5" spellcheck="false" placeholder="project=website&#10;type=screenshot 7d&#10;stage=release 30d">${esc(Object.entries(config.tagPolicy?.rules ?? {}).map(([tag, ttl]) => (tag+" "+ttl).trim()).join("\n"))}</textarea></label>
      <label class="tag-setting"><input type="checkbox" name="approvedOnly" ${config.tagPolicy?.approvedOnly ? "checked" : ""}> ${tr("Only allow listed tags")}</label>
      <p>${tr("Off by default. Agents can reuse tags or create missing ones.")}</p>
      <label class="tag-setting"><input type="checkbox" name="hardLimit" ${config.tagPolicy?.hardLimit ? "checked" : ""}> ${tr("Enforce lifetimes as maximums")}</label>
      <p>${tr("Otherwise linked devices can shorten or extend the default within instance limits. Untagged files keep the usual lifetime.")}</p>
    </div></section>
    ${group("Upload limits", "Zero blocks new or verified devices. Linked device overrides take precedence.", inputs.slice(7))}
    <div class="row bottom"><button name="reset" value="true" formnovalidate>${icon("reset")}${tr("Reset to environment")}</button>${saveButton(lang)}</div>
    </form>
  </div></section>`;
}

export function usersPanel(rows: UserUsage[], config: Config, n: number, q: string, role: string, lang: Language = "en") {
  const tr = translator(lang);
  const { maxArtifacts, maxStorageBytes } = config.limits;
  const count = rows[0]?.matches ?? 0;
  const users = rows.map((u, i) => {
    const email = esc(u.email || u.id);
    const storage = quotaCap(u.quota_bytes, maxStorageBytes);
    const files = quotaCap(u.quota_artifacts, maxArtifacts);
    const over = (storage && u.bytes > storage) || (files && u.artifacts > files);
    return `<div class="person" role="listitem">
      <div class="user"><div class="avatar" aria-hidden="true">${initials(u.email || u.id)}</div>
        <div><strong>${email}</strong><small>${u.devices} ${tr(u.devices === 1 ? "linked device" : "linked devices")}</small></div></div>
      <div>${sizeLabel(formatBytes(u.bytes), lang)} / ${storage ? sizeLabel(formatBytes(storage), lang) : tr("Unlimited")}
        <small>${u.artifacts}${files ? " " + tr("of") + " " + files : ""} ${tr("artifacts")}${over ? " · " + tr("Over quota") : ""}</small></div>
      <div class="optional">${u.admin ? tr("Admin") : tr("Member")}</div>
      <button class="outline" aria-label="${tr("Edit quota for")} ${email}" data-edit="quota-${i}">${tr("Edit quota")}</button>
      <dialog id="quota-${i}" aria-labelledby="label-${i}"><form method="post">
        <input type="hidden" name="account" value="${esc(u.id)}">
        <h2 id="label-${i}">${tr("Edit quota")}</h2><p>${email}</p>
        <div class="fields"><label>${tr("Storage (MB)")}<span class="input"><input type="number" name="storage" min="${1/MB}" step="any" ${maxStorageBytes ? `max="${maxStorageBytes/MB}"` : ""} placeholder="${maxStorageBytes/MB || tr("Unlimited")}" value="${u.quota_bytes ? u.quota_bytes / MB : ""}"></span></label>
        <label>${tr("Artifacts")}<span class="input"><input type="number" name="artifacts" min="1" ${maxArtifacts ? `max="${maxArtifacts}"` : ""} placeholder="${maxArtifacts || tr("Unlimited")}" value="${u.quota_artifacts ?? ""}"></span></label></div>
        <p>${tr("Leave blank to inherit instance limits. Lower quotas keep existing files.")}</p>
        <div class="actions"><button type="button" data-cancel>${tr("Cancel")}</button><button class="save">${tr("Save quota")}</button></div>
      </form></dialog>
    </div>`;
  });
  function link(page: number, label: string) {
    return `<a class="btn outline" href="?${esc(new URLSearchParams({ tab:"users", q, role, page:String(page) }).toString())}">${tr(label)}</a>`;
  }
  return `<form class="tool" role="search"><input type="hidden" name="tab" value="users">
    <label class="input">${icon("search")}<input type="search" aria-label="${tr("Search users")}" name="q" maxlength="200" value="${esc(q)}" placeholder="${tr("Search email or account")}"></label>
    <select name="role" aria-label="${tr("Role")}"><option value="all">${tr("All roles")}</option>
    <option value="admin"${role === "admin" ? " selected" : ""}>${tr("Admin")}</option>
    <option value="member"${role === "member" ? " selected" : ""}>${tr("Member")}</option></select>
    <button class="outline">${tr("Apply")}</button>${q || role !== "all" ? `<a href="?tab=users">${tr("Clear")}</a>` : ""}
    <span class="count">${count} ${tr(count === 1 ? "user" : "users")}</span></form>
    <div class="frame"><div class="card">${users.length ? `<div role="list" aria-label="${tr("User accounts")}">${users.join("")}</div>` : `<p class="empty">${tr("No matching users.")}</p>`}</div></div>
    ${count > 25 || n > 1 ? `<nav class="pages" aria-label="${tr("User pages")}">${n > 1 ? link(n-1,"Previous") : ""}<span>${tr("Page")} ${n}${count ? " " + tr("of") + " " + Math.ceil(count / 25) : ""}</span>${count > n*25 ? link(n+1,"Next") : ""}</nav>` : ""}`;
}

// No account or form values are interpolated into this script.
export function adminControls(nonce: string, lang: Language = "en") {
  const tr = translator(lang);
  return `<script nonce="${nonce}">
  document.querySelectorAll('[data-edit]').forEach(button => {
    const dialog = document.getElementById(button.dataset.edit);
    button.onclick = () => dialog.showModal();
    dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    dialog.onclose = () => dialog.querySelector('form').reset();
  });
  document.querySelectorAll('form[method="post"]').forEach(form => {
    const error = document.createElement('p');
    error.className = 'form-error';
    error.id = 'error-' + (form.closest('dialog')?.id || 'policy');
    error.setAttribute('role', 'alert');
    error.tabIndex = -1;
    error.hidden = true;
    form.prepend(error);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (form.hasAttribute('aria-busy')) return;
      if (event.submitter?.name === 'reset' && !confirm(${JSON.stringify(tr("Reset all instance settings to environment defaults? User quotas will stay unchanged."))})) return;
      const data = new FormData(form, event.submitter);
      error.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(input => {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-errormessage');
      });
      form.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch(form.action, {
          method: 'POST', body: data, headers: { Accept: 'application/json' }, redirect: 'manual'
        });
        if (response.type === 'opaqueredirect' || [401,403].includes(response.status)) {
          error.textContent = ${JSON.stringify(tr("Sign in again in another tab, then retry your changes."))};
        } else {
          const result = await response.json();
          if (response.ok && result.url) {
            location.assign(result.url);
            return;
          }
          const input = form.elements.namedItem(result.field);
          if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-errormessage', error.id);
          }
          error.textContent = result.message || ${JSON.stringify(tr("Unable to save. Check your changes and retry."))};
        }
      } catch {
        error.textContent = ${JSON.stringify(tr("Save could not be confirmed. Check your connection and retry."))};
      } finally {
        form.removeAttribute('aria-busy');
      }
      error.hidden = false;
      error.focus();
    });
  });
  const policy = document.getElementById('policy');
  if (policy) {
    const radios = Array.from(policy.querySelectorAll('[name=defaultVisibility]'));
    const note = document.getElementById('policyNote');
    const allowed = Array.from(policy.querySelectorAll('[name=allowed]'));
    const initial = radios.find(r => r.checked)?.value;
    function sync() {
      radios.forEach((r,i) => r.disabled = !allowed[i].checked || r.hasAttribute('data-locked'));
      const fallback = radios.find(r => !r.disabled);
      if (fallback && !radios.some(r => r.checked && !r.disabled)) fallback.checked = true;
      const paused = !allowed.some(c => c.checked);
      note.textContent = paused ? ${JSON.stringify(tr("All uploads will pause. Existing shares stay active."))} :
        !fallback ? ${JSON.stringify(tr("Allow a default visibility permitted by the environment."))} :
        radios.find(r => r.checked)?.value !== initial ? ${JSON.stringify(tr("New default on save: "))} + radios.find(r => r.checked).closest("tr").querySelector("strong").textContent + '.' : '';
      policy.querySelectorAll('.save').forEach(b => b.disabled = !fallback && !paused);
      document.querySelector('.intro .save').disabled = !fallback && !paused;
      const limit = policy.elements.maxRetentionDays.valueAsNumber;
      for (const field of [policy.elements.retentionDays, policy.elements.retentionDaysLinked]) {
        field.setCustomValidity(field.valueAsNumber > limit ? ${JSON.stringify(tr("Use a lifetime within the maximum retention period."))} : '');
      }
    }
    policy.addEventListener('input',sync);
    sync();
  }
  </script>`;
}
