import { translator, sizeLabel, type Language } from "./i18n";
import { actionScript } from "./ui-actions";
import { esc } from "./ui-esc";
import type { DashboardDevice } from "./ui";
import { workspacePage } from "./workspace";

export function pageDevices(
  email: string,
  devices: DashboardDevice[],
  opts: { lang?: Language; logoutUrl?: string; maxFileLabel?: string; settings?: boolean } = {},
): string {
  const lang = opts.lang ?? "en";
  const tr = translator(lang);
  const rows = devices.length
    ? `<ul class="device-list">${devices.map((d) => {
      const name = d.label
        ? `<span>${esc(d.label)}</span><code class="device-id">${esc(d.id)}</code>`
        : `<code>${esc(d.id)}</code>`;
      return `<li class="device-row">
        <span class="badge">${tr("Device")}</span>
        <span class="device-name">${name}</span>
        <button class="btn btn-danger" type="button" aria-label="${tr("Revoke")} ${esc(d.label || d.id)}" data-device-id="${esc(d.id)}" onclick="revokeDevice(this.dataset.deviceId, this)">${tr("Revoke")}</button>
      </li>`;
    }).join("")}</ul>`
    : `<div class="empty"><p>${tr("No linked devices yet.")}</p></div>`;
  return workspacePage({
    title: "Devices", lang, email,
    admin: !!opts.settings,
    logoutUrl: opts.logoutUrl,
    description: "Machines connected to your account. Revoke a device to stop its token immediately.",
    action: `<a class="btn btn-ghost" href="/dashboard" data-warm>${tr("Back to artifacts")}</a>`,
    script: actionScript(lang),
    body: `<section id="devices" class="frame" aria-labelledby="devices-heading"><div class="card">
      <h2 id="devices-heading">${tr("Linked devices")} <span class="count">${devices.length}</span></h2>
      <p>${tr("Run")} <code>agentdrop link</code> ${tr("on a machine to connect it.")}${opts.maxFileLabel ? tr(" Maximum file size ") + esc(sizeLabel(opts.maxFileLabel, lang)) + "." : ""}</p>
      ${rows}
    </div></section>`,
  });
}
