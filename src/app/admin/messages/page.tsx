import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import MessageActions from "./MessageActions";
import { Inbox, MailOpen } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Website Messages" };

export default async function AdminMessagesPage() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "customers")) return <EmptyState title="Access restricted" />;

  const messages = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  const unread = messages.filter((m) => !m.handled);
  const handled = messages.filter((m) => m.handled);

  const Card = ({ m }: { m: (typeof messages)[number] }) => (
    <div className={`card flex flex-col gap-3 p-5 sm:flex-row sm:items-start ${m.handled ? "opacity-65" : "border-gold-500/30"}`}>
      <span className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${m.handled ? "bg-white/5 text-white/35" : "bg-gold-500/15 text-gold-300"}`}>
        {m.handled ? <MailOpen size={16} /> : <Inbox size={16} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-semibold text-ivory">{m.name}</p>
          <span className="font-mono text-xs text-gold-400">{m.email}</span>
          {m.phone && <span className="text-xs text-white/45">{m.phone}</span>}
          <span className="text-xs text-white/35">{timeAgo(m.createdAt)}</span>
          {!m.handled && <span className="badge bg-gold-500/15 text-gold-300">New</span>}
        </div>
        <p className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-white/45">{m.subject || "Website enquiry"}</p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/65">{m.message}</p>
      </div>
      <MessageActions id={m.id} handled={m.handled} />
    </div>
  );

  return (
    <div>
      <p className="kicker">Front Of House</p>
      <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Website <span className="gold-text">Messages</span></h1>
      <p className="mt-2 text-sm text-white/45">
        Every enquiry a customer sends from the website contact form lands here instantly · {unread.length} awaiting a reply, {handled.length} handled.
      </p>

      <div className="mt-6 space-y-3">
        {messages.length === 0 ? (
          <EmptyState icon={<Inbox size={26} />} title="No messages yet" hint="When a customer writes from the website contact page, the message appears here and management is notified." />
        ) : (
          <>
            {unread.length > 0 && (
              <div className="space-y-3">
                {unread.map((m) => <Card key={m.id} m={m} />)}
              </div>
            )}
            {handled.length > 0 && (
              <>
                <p className="pt-4 text-xs font-semibold uppercase tracking-wider text-white/35">Handled ({handled.length})</p>
                <div className="space-y-3">
                  {handled.map((m) => <Card key={m.id} m={m} />)}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
