"use client";

import { useEffect, useState, useCallback } from "react";

type Rule = {
  _id: string;
  name: string;
  enabled: boolean;
  channel: "comment" | "dm";
  triggerType: "keyword" | "any" | "default";
  keywords: string[];
  matchMode: "contains" | "exact" | "begins" | "full_word";
  excludeWords: string[];
  scope: "any_post" | "specific_post";
  mediaId: string;
  commentReplies: string[];
  sendPrivateReply: boolean;
  dmMessage: string;
};

type Me = {
  username: string;
  isActive: boolean;
  expiresAt: string | null;
  dailyLimit: number;
  repliesToday: number;
  sentLast24h: number;
  recent: Array<{ _id: string; kind: string; status: string; error: string; sourceText: string; createdAt: string }>;
};

const EMPTY: Omit<Rule, "_id"> = {
  name: "",
  enabled: true,
  channel: "comment",
  triggerType: "keyword",
  keywords: [],
  matchMode: "contains",
  excludeWords: [],
  scope: "any_post",
  mediaId: "",
  commentReplies: [],
  sendPrivateReply: true,
  dmMessage: "",
};

const toText = (arr: string[]) => arr.join(", ");
const fromText = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);

export default function Dashboard() {
  const [me, setMe] = useState<Me | null | "loading">("loading");
  const [rules, setRules] = useState<Rule[]>([]);
  const [editing, setEditing] = useState<(Omit<Rule, "_id"> & { _id?: string }) | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [meRes, rulesRes] = await Promise.all([fetch("/api/me"), fetch("/api/rules")]);
    if (meRes.status === 401) return setMe(null);
    setMe(await meRes.json());
    if (rulesRes.ok) setRules((await rulesRes.json()).rules);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!editing) return;
    setSaving(true);
    setError("");
    const { _id, ...payload } = editing;
    const res = await fetch(_id ? `/api/rules/${_id}` : "/api/rules", {
      method: _id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    const json = await res.json();
    if (!res.ok) return setError(json.error || "Xatolik");
    setEditing(null);
    load();
  }

  async function remove(id: string) {
    if (!confirm("Qoidani o'chirasizmi?")) return;
    await fetch(`/api/rules/${id}`, { method: "DELETE" });
    load();
  }

  async function toggle(rule: Rule) {
    await fetch(`/api/rules/${rule._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...rule, enabled: !rule.enabled, _id: undefined }),
    });
    load();
  }

  if (me === "loading") return <p className="p-10 text-slate-500">Yuklanmoqda…</p>;
  if (me === null)
    return (
      <main className="mx-auto max-w-md p-10">
        <div className="card text-center">
          <p className="mb-4">Avval Instagram hisobingizni ulang.</p>
          <a href="/api/auth/login" className="btn-primary">Ulash</a>
        </div>
      </main>
    );

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">@{me.username}</h1>
          <p className="text-sm text-slate-500">
            Holat:{" "}
            {me.isActive ? (
              <span className="font-semibold text-emerald-600">faol</span>
            ) : (
              <span className="font-semibold text-rose-600">faol emas (obuna yo'q)</span>
            )}
            {me.expiresAt && <> · muddat: {new Date(me.expiresAt).toLocaleDateString("uz-UZ")}</>}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" onClick={() => setEditing({ ...EMPTY })}>+ Yangi qoida</button>
          <button className="btn-ghost" onClick={() => fetch("/api/auth/logout", { method: "POST" }).then(() => location.reload())}>
            Chiqish
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Bugungi javoblar" value={`${me.repliesToday} / ${me.dailyLimit}`} />
        <Stat label="So'nggi 24 soat (yuborildi)" value={String(me.sentLast24h)} />
        <Stat label="Qoidalar soni" value={String(rules.length)} />
      </section>

      {editing && (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">{editing._id ? "Qoidani tahrirlash" : "Yangi qoida"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Nomi</label>
              <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Kanal</label>
              <select className="input" value={editing.channel} onChange={(e) => setEditing({ ...editing, channel: e.target.value as Rule["channel"] })}>
                <option value="comment">Post izohlari</option>
                <option value="dm">Direct xabarlar (DM)</option>
              </select>
            </div>
            <div>
              <label className="label">Trigger</label>
              <select className="input" value={editing.triggerType} onChange={(e) => setEditing({ ...editing, triggerType: e.target.value as Rule["triggerType"] })}>
                <option value="keyword">Kalit so'z</option>
                <option value="any">Har qanday xabar/izoh</option>
                {editing.channel === "dm" && <option value="default">Standart javob (fallback)</option>}
              </select>
            </div>
            <div>
              <label className="label">Moslash usuli</label>
              <select className="input" value={editing.matchMode} onChange={(e) => setEditing({ ...editing, matchMode: e.target.value as Rule["matchMode"] })}>
                <option value="contains">Ichida bor</option>
                <option value="full_word">To'liq so'z</option>
                <option value="exact">Aynan shu</option>
                <option value="begins">Shu so'z bilan boshlanadi</option>
              </select>
            </div>
            <div>
              <label className="label">Kalit so'zlar (vergul bilan)</label>
              <input className="input" value={toText(editing.keywords)} onChange={(e) => setEditing({ ...editing, keywords: fromText(e.target.value) })} placeholder="narx, price, link" />
            </div>
            <div>
              <label className="label">Istisno so'zlar</label>
              <input className="input" value={toText(editing.excludeWords)} onChange={(e) => setEditing({ ...editing, excludeWords: fromText(e.target.value) })} />
            </div>
            {editing.channel === "comment" && (
              <>
                <div>
                  <label className="label">Qamrov</label>
                  <select className="input" value={editing.scope} onChange={(e) => setEditing({ ...editing, scope: e.target.value as Rule["scope"] })}>
                    <option value="any_post">Barcha postlar</option>
                    <option value="specific_post">Aniq post (media ID)</option>
                  </select>
                </div>
                {editing.scope === "specific_post" && (
                  <div>
                    <label className="label">Media ID</label>
                    <input className="input" value={editing.mediaId} onChange={(e) => setEditing({ ...editing, mediaId: e.target.value })} />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="label">Izohga javoblar (har qatorda bittasi, tasodifiy tanlanadi)</label>
                  <textarea className="input" rows={3} value={editing.commentReplies.join("\n")} onChange={(e) => setEditing({ ...editing, commentReplies: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} />
                </div>
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input type="checkbox" checked={editing.sendPrivateReply} onChange={(e) => setEditing({ ...editing, sendPrivateReply: e.target.checked })} />
                  Shaxsiy DM ham yuborilsin (private reply)
                </label>
              </>
            )}
            <div className="sm:col-span-2">
              <label className="label">{editing.channel === "dm" ? "DM javob matni" : "Shaxsiy DM matni"}</label>
              <textarea className="input" rows={3} value={editing.dmMessage} onChange={(e) => setEditing({ ...editing, dmMessage: e.target.value })} />
            </div>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex gap-3">
            <button className="btn-primary" disabled={saving} onClick={save}>{saving ? "Saqlanmoqda…" : "Saqlash"}</button>
            <button className="btn-ghost" onClick={() => setEditing(null)}>Bekor qilish</button>
          </div>
        </section>
      )}

      <section className="space-y-3">
        {rules.length === 0 && <p className="text-slate-500">Hali qoida yo'q. "Yangi qoida" tugmasini bosing.</p>}
        {rules.map((r) => (
          <div key={r._id} className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{r.name}</p>
              <p className="text-xs text-slate-500">
                {r.channel === "comment" ? "Izoh" : "DM"} · {r.triggerType === "keyword" ? `kalit: ${r.keywords.join(", ")} (${r.matchMode})` : r.triggerType === "any" ? "har qanday" : "standart javob"}
                {r.excludeWords.length > 0 && ` · istisno: ${r.excludeWords.join(", ")}`}
              </p>
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost" onClick={() => toggle(r)}>{r.enabled ? "O'chirish" : "Yoqish"}</button>
              <button className="btn-ghost" onClick={() => setEditing({ ...r })}>Tahrirlash</button>
              <button className="btn-danger" onClick={() => remove(r._id)}>O'chirish</button>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-3 text-lg font-semibold">So'nggi faoliyat</h2>
        <ul className="divide-y text-sm">
          {me.recent.length === 0 && <li className="py-2 text-slate-500">Hali faoliyat yo'q</li>}
          {me.recent.map((l) => (
            <li key={l._id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="truncate max-w-md">{l.kind === "comment" ? "💬" : "✉️"} {l.sourceText}</span>
              <span className={l.status === "sent" ? "text-emerald-600" : "text-rose-600"}>
                {l.status}{l.error ? ` — ${l.error}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
