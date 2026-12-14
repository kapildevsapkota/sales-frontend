"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Entry = { distributor_name: string; inventory: { id: number; product_id: number; product: string; quantity: number }[] };
export default function InventorySupervisorPage() {
  const [data, setData] = useState<Record<string, Entry>>({});
  const [error, setError] = useState("");
  useEffect(() => { api.get<Record<string, Entry>>("/api/sales/franchise-inventory/").then(r => setData(r.data)).catch(() => setError("Could not load franchise inventory.")); }, []);
  return <section><h1 className="mb-6 text-2xl font-bold">Network franchise inventory</h1>{error && <p role="alert">{error}</p>}{Object.entries(data).map(([name, entry]) => <article key={name} className="mb-5 rounded-lg border bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">{name}</h2><p className="mb-3 text-sm text-slate-500">Distributor: {entry.distributor_name}</p><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Product</th><th className="p-2">Quantity ready to dispatch</th></tr></thead><tbody>{entry.inventory.map(item => <tr key={item.id} className="border-t"><td className="p-2">{item.product}</td><td className="p-2">{item.quantity}</td></tr>)}</tbody></table></div></article>)}</section>;
}
