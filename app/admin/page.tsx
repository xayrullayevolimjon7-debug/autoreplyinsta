"use client";

import { useEffect, useState, useCallback } from "react";

type Account = {
  _id: string;
  igUserId: string;
  username: string;
  isActive: boolean;
  expiresAt: string | null;
  dailyLimit: number;
  repliesToday: number;
  createdAt: string;
};

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | "loading">("loading");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/accounts");
    if (res.status === 403) return setAuthed(false);
    setAuthed(true);
    setAccounts((await res.json()).accounts);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function login() {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return setError((await res.json()).error);
    setPassword("");
    setError("");
    load();
  }

  async function patch(id: string, body: Record<string, unknown>) {
    await fetch(`/api/admin/accounts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    load();
  }

  if (authed === "loading") return <p className="p-10 text-slate-500">Yuklanmoqda…</p>;

  if (authed === false)
    return (
      <main className="mx-auto max-w-sm p-10">
        <div className="card space-y-3">
          <h1 className="text-lg font-semibold">Admin kirish</h1>
          <input className="input" type="password" placeholder="Parol" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()} />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button className="btn-primary w-full" onClick={login}>Kirish</button>
        </div>
      </main>
    );

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <h1 className="text-2xl font-bold">Obunalar boshqaruvi</h1>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Akkaunt</th>
              <th className="px-4 py-3">Faol</th>
              <th className="px-4 py-3">Muddat</th>
              <th className="px-4 py-3">Bugun / limit</th>
              <th className="px-4 py-3">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {accounts.map((a) => (
              <tr key={a._id}>
                <td className="px-4 py-3 font-medium">@{a.username || a.igUserId}</td>
                <td className="px-4 py-3">
                  <button className={a.isActive ? "btn-primary" : "btn-ghost"} onClick={() => patch(a._id, { isActive: !a.isActive })}>
                    {a.isActive ? "Faol" : "Yoqish"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="date"
                    className="input w-40"
                    defaultValue={a.expiresAt ? a.expiresAt.slice(0, 10) : ""}
                    onChange={(e) => patch(a._id, { expiresAt: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </td>
                <td className="px-4 py-3">{a.repliesToday} / {a.dailyLimit}</td>
                <td className="px-4 py-3">
                  <button className="btn-ghost" onClick={() => {
                    const v = prompt("Kunlik limit:", String(a.dailyLimit));
                    if (v && !isNaN(Number(v))) patch(a._id, { dailyLimit: Number(v) });
                  }}>Limit</button>
                </td>
              </tr>
            ))}
            {accounts.length === 0 && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan={5}>Hali ulangan akkaunt yo'q</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
