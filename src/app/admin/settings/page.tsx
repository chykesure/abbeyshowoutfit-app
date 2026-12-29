import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { MODULE_LABELS, parseModuleList, type ModuleKey } from "@/lib/permissions";
import { assignableRoles } from "@/lib/roles";
import { cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { ShieldCheck } from "lucide-react";
import TwoFactorCard from "./TwoFactorCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Roles & Permissions" };

export default async function AdminSettings() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "settings")) return <EmptyState title="Access restricted" />;

  const presets = await assignableRoles(); // live roles: built-ins + custom
  const modules = Object.keys(MODULE_LABELS) as ModuleKey[];
  const me = await db.user.findUnique({ where: { id: user.id }, select: { twoFactorEnabled: true } });

  return (
    <div>
      <div>
        <p className="kicker">System Configuration</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Roles & <span className="gold-text">Permissions</span> <ShieldCheck size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          The live module-switch matrix read straight from the database — built-in roles and every custom role you design in the Staff &amp; Role Manager. Every module is a switch per role, and every API route re-validates the session&rsquo;s effective modules (role switches + personal grants &minus; revokes) server-side before serving or mutating data. Customer date-range restrictions (Reports) apply to MD and GM only.
        </p>
      </div>

      <div className="card mt-8 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead>
              <tr>
                <th>Role</th>
                {modules.map((m) => <th key={m} className="text-center text-[10px]">{MODULE_LABELS[m].split(" (")[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {presets.map((p) => {
                const has = parseModuleList(p.modules);
                return (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap font-medium text-ivory/90">
                      {p.name}
                      {!p.isSystem && <span className="badge ml-2 bg-royal-500/15 text-royal-400">Custom</span>}
                    </td>
                    {modules.map((m) => (
                      <td key={m} className="text-center">
                        <span className={cx("inline-block h-3 w-3 rounded-full border", has.includes(m) ? "border-gold-300 bg-gold-400" : "border-white/15 bg-white/5")} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-xs text-white/40">Gold dot = module switch on. Edit any role&rsquo;s switches from <span className="text-gold-300">Staff &amp; Roles → Role Manager</span>; personal overrides live on each staff row&rsquo;s <span className="text-gold-300">Access</span> button.</p>

      <TwoFactorCard enabled={!!me?.twoFactorEnabled} name={user.name} />

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          ["Enforcement Layer", "requireModule() runs on every admin API route, a role without the switch receives HTTP 403 before any data moves."],
          ["Tailor Isolation", "Tailors can only read and update production tasks assigned to them; even the production list is filtered by session identity."],
          ["Finance Gate", "Payment confirmation (bank transfer verification) is restricted to roles holding the Orders module switch, verified per session."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <h3 className="font-semibold text-gold-300">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
