import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { parseModuleList, type ModuleKey } from "@/lib/permissions";
import { assignableRoles } from "@/lib/roles";
import { shortBranch, formatDate, initials } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { StaffActiveToggle, EditStaffButton, NewStaffButton, AccessButton } from "./StaffControls";
import RoleManager, { type RoleRow } from "./RoleManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff & Roles" };

export default async function AdminStaff() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "staff")) return <EmptyState title="Access restricted" />;

  await assignableRoles(); // keep the 8 built-in role presets seeded & in sync
  const [staff, branches, presets] = await Promise.all([
    db.user.findMany({ where: { role: { not: "CUSTOMER" } }, include: { branch: true }, orderBy: { createdAt: "asc" } }),
    db.branch.findMany({ where: { active: true }, select: { id: true, name: true } }),
    db.rolePreset.findMany({ orderBy: [{ isSystem: "desc" }, { name: "asc" }] }),
  ]);

  const roleModules: Record<string, ModuleKey[]> = {};
  for (const p of presets) roleModules[p.key] = parseModuleList(p.modules);
  const roleName: Record<string, string> = {};
  for (const p of presets) roleName[p.key] = p.name;

  // role cards for the manager UI, with live staff counts
  const countByRole: Record<string, number> = {};
  for (const s of staff) if (s.active) countByRole[s.role] = (countByRole[s.role] ?? 0) + 1;
  const roleRows: RoleRow[] = presets.map((p) => ({
    id: p.id, key: p.key, name: p.name, description: p.description,
    isSystem: p.isSystem, modules: roleModules[p.key] ?? [], staffCount: countByRole[p.key] ?? 0,
  }));

  const roleOptions = presets.map((p) => ({ key: p.key, name: p.name }));

  return (
    <div>
      <div>
        <p className="kicker">People & Access</p>
        <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Staff & <span className="gold-text">Role Manager</span></h1>
        <p className="mt-2 max-w-2xl text-sm text-white/55">
          Fully dynamic access control: design custom roles from any mix of the 17 module switches, edit the built-in roles, assign any role to any staff member, and fine-tune one person&rsquo;s access without touching their whole team. Every API route still re-validates the session server-side.
        </p>
      </div>

      {/* staff table */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-serif text-xl font-bold text-ivory">Staff Directory ({staff.filter((s) => s.active).length} active)</h2>
        <NewStaffButton branches={branches} roleOptions={roleOptions} />
      </div>
      <div className="card mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Staff</th><th>Role</th><th>Branch</th><th>Contact</th><th>Joined</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {staff.map((s) => {
                const grants = parseModuleList(s.permAdd);
                const revokes = parseModuleList(s.permRemove);
                const overridden = grants.length + revokes.length > 0;
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-ink-950" style={{ background: s.avatarColor }}>{initials(s.name)}</span>
                        <span><span className="block font-medium text-ivory/90">{s.name}</span><span className="block text-[11px] text-white/35">{s.email}</span></span>
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-gold-500/10 text-gold-300">{roleName[s.role] ?? s.role}</span>
                      {overridden && (
                        <span className="badge ml-1.5 bg-emerald-500/10 text-emerald-300" title={`Personal overrides: +${grants.join(", ")} / -${revokes.join(", ")}`}>
                          tuned
                        </span>
                      )}
                    </td>
                    <td className="text-white/55">{shortBranch(s.branch?.name)}</td>
                    <td className="text-white/50">{s.phone ?? "None"}</td>
                    <td className="text-white/45">{formatDate(s.createdAt)}</td>
                    <td><span className={`badge ${s.active ? "bg-green-500/15 text-green-300" : "bg-royal-500/15 text-royal-400"}`}>{s.active ? "Active" : "Inactive"}</span></td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        {s.id !== user.id && s.role !== "MANAGING_DIRECTOR" && (
                          <AccessButton staff={{ id: s.id, name: s.name }} roleModules={roleModules[s.role] ?? []} grants={grants} revokes={revokes} />
                        )}
                        <EditStaffButton staff={{ id: s.id, name: s.name, email: s.email, phone: s.phone, role: s.role, branchId: s.branchId }} branches={branches} roleOptions={roleOptions} canEdit={s.role !== "MANAGING_DIRECTOR" && s.id !== user.id} />
                        {s.id !== user.id && s.role !== "MANAGING_DIRECTOR" && <StaffActiveToggle userId={s.id} active={s.active} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-xs text-white/40">&ldquo;tuned&rdquo; marks staff whose personal access differs from their role&rsquo;s default — open Access to review or reset it.</p>

      {/* dynamic role manager */}
      <RoleManager initialRoles={roleRows} canDelete />

      {/* how it is enforced */}
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["Switches, Not Code", "Roles live in the database now. Create a Marketer with only the Journal, or a Front-Desk role with Appointments + Customers — no developer needed."],
          ["Two Layers Deep", "Start from a role, then use Access to grant or revoke single modules per person. Perfect for promoting one tailor to view inventory."],
          ["Server-Side Enforced", "Every page and API route recomputes the session user's effective modules (role + personal overrides) before a single row of data moves."],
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
