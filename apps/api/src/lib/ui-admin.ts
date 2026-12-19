import type { Config } from "../config";
import { VISIBILITIES } from "../shared";
import type { UserUsage } from "./admin";
import { formatBytes } from "./device";
import { fields, MB, settingsAdminEmails } from "./instance-settings";
import { esc, page } from "./ui";

export const settingsPath = "/dashboard/settings";

export function adminPage(body: string, users: boolean, notice: string) {
  return page({
    title: "Administration",
    staticPage: true,
    activeNav: "dashboard",
    body: `<div class="page-head"><h1>Administration</h1></div>
      <nav class="admin-nav" aria-label="Administration">
        <a class="btn ${users ? "btn-ghost" : "btn-primary"}" href="${settingsPath}" ${users ? "" : 'aria-current="page"'}>Settings</a>
        <a class="btn ${users ? "btn-primary" : "btn-ghost"}" href="${settingsPath}?tab=users" ${users ? 'aria-current="page"' : ""}>Users</a>
      </nav>
      ${notice ? `<p class="card" role="status">${esc(notice)}</p>` : ""}
      ${body}`,
  });
}

export function settingsForm(config: Config, base: Config) {
  const allowed = base.visibility.allowed;
  const choices = VISIBILITIES.map(v =>
    `<label><input type="checkbox" name="allowed" value="${v}"${config.visibility.allowed.includes(v) ? " checked" : ""}${allowed.includes(v) ? "" : " disabled"}> ${v}</label>`).join("");
  const defaults = VISIBILITIES.map(v =>
    `<option value="${v}"${config.visibility.defaultVisibility === v ? " selected" : ""}${allowed.includes(v) && allowed.indexOf(v) <= allowed.indexOf(base.visibility.defaultVisibility) ? "" : " disabled"}>${v}</option>`).join("");
  const inputs = fields.map(([key, label, scale, kind]) => {
    const max = base.limits[key] / scale;
    const unlimited = kind === "quota" && !max;
    const decimal = scale === MB || key.toLowerCase().includes("retention");
    return `<label>${label}
      <input name="${key}" type="number" required min="${kind === "positive" && !decimal ? 1 : 0}" step="${decimal ? "any" : 1}"
        ${unlimited ? "" : `max="${max}"`} value="${config.limits[key] / scale}">
      <small>Environment · ${unlimited ? "Unlimited" : max}</small></label>`;
  });
  return `<form method="post" action="${settingsPath}" class="admin">
    <h2 class="section-title">Artifact settings</h2>
    <section class="card">
      <div class="admin-grid">
        <fieldset><legend>Allowed visibility</legend><div class="admin-nav">${choices}</div></fieldset>
        <label>Default visibility<select name="defaultVisibility">${defaults}</select></label>
      </div>
      <p>Choose an allowed default. Clear all options to pause uploads. Existing shares stay unchanged.</p>
    </section>
    <h2 class="section-title">Storage and files</h2>
    <section class="card"><div class="admin-grid">${inputs.slice(0, 4).join("")}</div>
      <p>Zero restores the environment quota for storage and artifact counts.</p></section>
    <h2 class="section-title">Retention</h2>
    <section class="card"><div class="admin-grid">${inputs.slice(4, 7).join("")}</div>
      <p>Default lifetimes must fit within the maximum. Existing files keep their expiry dates.</p></section>
    <h2 class="section-title">Upload limits</h2>
    <section class="card"><div class="admin-grid">${inputs.slice(7).join("")}</div>
      <p>Zero blocks new or verified devices. Linked device overrides take precedence.</p></section>
    <div class="admin-nav"><button class="btn btn-primary">Save settings</button>
      <button class="btn btn-ghost" name="reset" value="true" formnovalidate>Reset to environment</button></div>
  </form>`;
}

export function usersPanel(rows: UserUsage[], config: Config, admins: string | undefined, n: number) {
  const list = settingsAdminEmails(admins);
  const { maxArtifacts, maxStorageBytes } = config.limits;
  const users = rows.slice(0, 25).map(u => {
    const admin = admins?.trim() ? list.includes(u.email?.toLowerCase() ?? "") : u.first_admin;
    return `<form class="card admin admin-user" method="post">
      <input type="hidden" name="account" value="${esc(u.id)}">
      <div><strong>${esc(u.email || u.id)}</strong> ${admin ? '<span class="badge">Admin</span>' : ""}
        <p>${u.devices} linked devices · ${u.artifacts} artifacts · ${formatBytes(u.bytes)} used</p></div>
      <label>Storage (MB)<input type="number" name="storage" min="0" step="any" placeholder="${maxStorageBytes / MB || "Unlimited"}" value="${u.quota_bytes ? u.quota_bytes / MB : ""}"></label>
      <label>Artifacts<input type="number" name="artifacts" min="1" placeholder="${maxArtifacts || "Unlimited"}" value="${u.quota_artifacts ?? ""}"></label>
      <button class="btn btn-ghost">Save quota</button>
    </form>`;
  });
  return `<h2 class="section-title">Users</h2>
    <p>Blank quotas inherit instance limits. Lowering a quota blocks excess uploads and keeps existing files.</p>
    ${users.join("") || "<p>No users on this page.</p>"}
    <nav class="admin-nav" aria-label="User pages">
      ${n > 1 ? `<a href="?tab=users&amp;page=${n - 1}">Previous</a>` : ""}
      ${rows.length > 25 ? `<a href="?tab=users&amp;page=${n + 1}">Next</a>` : ""}
    </nav>`;
}
