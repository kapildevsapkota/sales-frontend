"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

type Order = {
  id: number;
  order_code: string;
  full_name: string;
  phone_number: string;
  payment_method: string;
  order_status: string;
  city?: string;
  order_products?: {
    id: number;
    product: { id: number; name: string };
    quantity: number;
  }[];
};

type Response = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Order[];
};

export default function OrdersSearchPage() {
  const params = useSearchParams();
  const search = params.get("search") || "";
  const [data, setData] = useState<Response | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!search.trim()) {
      setData(null);
      return;
    }
    let active = true;
    setError("");
    api
      .get<Response>("/api/sales/orders/search/", {
        params: {
          ...Object.fromEntries(params.entries()),
          search,
          page,
          page_size: 20,
        },
      })
      .then((r) => {
        if (active) setData(r.data);
      })
      .catch((e) => {
        if (active)
          setError(e?.response?.data?.detail || "Could not search orders.");
      });
    return () => {
      active = false;
    };
  }, [search, page, params]);

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Orders</h1>

      <form
        className="mb-6 flex max-w-xl gap-2"
        action="/order-supervisor/orders"
      >
        <input
          name="search"
          defaultValue={search}
          required
          placeholder="Search by phone, customer, order code, address, city, bill no"
          className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
        <button className="rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800">
          Search
        </button>
      </form>

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {data && (
        <>
          <p className="mb-3 text-sm text-gray-600">
            {data.count} matching orders
          </p>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-xs font-semibold uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-3">Order Code</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Products</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {order.order_code}
                    </td>
                    <td className="px-4 py-3 text-gray-800">
                      {order.full_name}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {order.phone_number}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {order.city || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {order.payment_method}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {order.order_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {order.order_products?.length ? (
                        <ul className="space-y-0.5">
                          {order.order_products.map((line) => (
                            <li key={line.id}>
                              {line.product.name} × {line.quantity}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex items-center gap-3 text-sm">
            <button
              disabled={!data.previous}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-gray-600">Page {page}</span>
            <button
              disabled={!data.next}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-gray-300 bg-white px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
