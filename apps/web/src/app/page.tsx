"use client";

import { AnalyticsData, apiFetch } from "@/lib/api";
import React, { useEffect, useState } from "react";

const page = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res: AnalyticsData = await apiFetch(`/api/analytics`);
        setAnalyticsData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
        console.error(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (isLoading) return <p>Loading...</p>;
  if (error || !analyticsData) return <p>{error}</p>;

  return (
    <div className="min-h-screen w-full">
      <h1>Analytics</h1>
      <div>
        <h3>Summary</h3>
        <div className="rounded border p-4">
          <p className="text-sm text-gray-500">Total Requests</p>
          <p className="text-2xl font-bold">
            {analyticsData.summary.total_requests}
          </p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm text-gray-500">cache Hit Rate</p>
          <p className="text-2xl font-bold">
            {analyticsData.summary.cache_hit_rate}
          </p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm text-gray-500">Average Latency(ms)</p>
          <p className="text-2xl font-bold">
            {analyticsData.summary.avg_latency_ms}
          </p>
        </div>
        <div className="rounded border p-4">
          <p className="text-sm text-gray-500">Total Cost</p>
          <p className="text-2xl font-bold">
            {analyticsData.summary.total_cost_usd}
          </p>
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-lg font-semibold">Request Logs</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="p-2">Model</th>
              <th className="p-2">Prompt</th>
              <th className="p-2">Cache</th>
              <th className="p-2">Latency</th>
              <th className="p-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {analyticsData.request_logs.map((log) => (
              <tr key={log.id} className="border-t">
                <td className="p-2">{log.model}</td>
                <td className="p-2">{log.prompt_preview}</td>
                <td className="p-2">{log.cache_status}</td>
                <td className="p-2">{log.latency_ms} ms</td>
                <td className="p-2">${log.estimated_cost_usd.toFixed(5)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default page;
