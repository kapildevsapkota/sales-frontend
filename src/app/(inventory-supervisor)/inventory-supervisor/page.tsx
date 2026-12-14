"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Entry = { distributor_name: string; inventory: { id: number; product_id: number; product: string; quantity: number }[] };
export default function InventorySupervisorPage() {
  const [data, setData] = useState<Record<string, Entry>>({});
  const [error, setError] = useState("");
  useEffect(() => { api.get<Record<string, Entry>>("/api/sales/franchise-inventory/").then(r => setData(r.data)).catch(() => setError("Could not load franchise inventory.")); }, []);
  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Franchise inventory</h1>
      {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
      {Object.entries(data).map(([name, entry]) => (
        <article key={name} className="mb-5 rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">{name}</h2>
          <p className="mb-3 text-sm text-gray-500">Distributor: {entry.distributor_name}</p>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-xs font-semibold uppercase text-gray-600">
                <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Quantity ready to dispatch</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entry.inventory.map(item => <tr key={item.id} className="hover:bg-gray-50"><td className="px-4 py-3 text-gray-800">{item.product}</td><td className="px-4 py-3 text-gray-600">{item.quantity}</td></tr>)}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </section>
  );
}
