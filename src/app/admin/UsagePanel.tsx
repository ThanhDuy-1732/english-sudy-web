"use client";

import { useEffect, useRef, useState } from "react";
import { AI_USE_LABEL } from "@/lib/ai-usage";
import type { LogEntry, Usage } from "@/lib/db-events";
import { Bar, Card, Empty } from "./ui";

const label = (name: string) => AI_USE_LABEL[name] ?? name;
const machine = (device: string) => `Máy ${device.slice(0, 4)}`;
const when = (at: string) =>
  new Date(at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function duration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} giây`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ ${m % 60} phút`;
}

const TH = "py-1 pr-3 font-normal";

export default function UsagePanel({ usage, days, secret }: { usage: Usage; days: number; secret: string }) {
  const [feature, setFeature] = useState("");
  const [device, setDevice] = useState<string | null>(null);
  const [deviceLog, setDeviceLog] = useState<LogEntry[] | null>(null);
  const [logError, setLogError] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  // `usage` is a dependency so "Làm mới" reloads the open device too.
  useEffect(() => {
    if (!device) return;
    let cancelled = false;
    setDeviceLog(null);
    setLogError("");
    fetch(`/api/admin/usage?days=${days}&device=${encodeURIComponent(device)}`, { headers: { "x-admin-secret": secret }, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { recent: LogEntry[] }) => { if (!cancelled) setDeviceLog(data.recent); })
      .catch(() => { if (!cancelled) setLogError("Không tải được nhật ký của máy này."); });
    return () => { cancelled = true; };
  }, [device, days, secret, usage]);

  function openDevice(id: string) {
    setDevice(id);
    logRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const maxCount = usage.features[0]?.count ?? 0;
  const withInput = usage.features.filter((f) => usage.top.some((t) => t.name === f.name));
  const selected = withInput.some((f) => f.name === feature) ? feature : withInput[0]?.name;
  const top = usage.top.filter((t) => t.name === selected);
  const log = device ? deviceLog : usage.recent;
  const deviceButton = (id: string) => (
    <button type="button" onClick={() => openDevice(id)} className="whitespace-nowrap font-medium text-ink underline underline-offset-2">{machine(id)}</button>
  );

  return (
    <>
      <Card title="Người dùng dùng AI để làm gì">
        {usage.features.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm tabular-nums">
              <thead className="text-left text-muted"><tr><th className={TH}>Tính năng</th><th className={TH}>Lượt</th><th className="w-40 font-normal" /><th className={TH}>Thiết bị</th><th className={TH}>Lỗi</th></tr></thead>
              <tbody>
                {usage.features.map((f) => (
                  <tr key={f.name} className="border-t border-rule/60">
                    <td className="py-1.5 pr-3 font-medium text-ink">{label(f.name)}</td><td className="pr-3">{f.count}</td>
                    <td className="pr-3"><Bar value={f.count} max={maxCount} /></td><td className="pr-3">{f.devices}</td>
                    <td className={f.errorPct > 5 ? "font-semibold text-warn" : ""}>{f.errorPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">Một số lượt do app tự gọi: câu ví dụ và đồng nghĩa khi mở thẻ từ, bài viết mẫu, câu hỏi thi nạp sẵn.</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Nội dung được dùng nhiều nhất">
          {!selected ? <Empty /> : (
            <>
              <label className="mb-3 block text-sm text-muted">
                Tính năng
                <select value={selected} onChange={(e) => setFeature(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-card px-3 py-2 text-ink">
                  {withInput.map((f) => <option key={f.name} value={f.name}>{label(f.name)}</option>)}
                </select>
              </label>
              <ul className="space-y-2 text-sm">
                {top.map((t) => (
                  <li key={t.input}>
                    <div className="flex justify-between gap-2"><span className="min-w-0 break-words text-ink">{t.input}</span><span className="shrink-0 tabular-nums text-muted">{t.count} lượt · {t.devices} máy</span></div>
                    <Bar value={t.count} max={top[0].count} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card title="Từ AI đã tạo ra">
          {usage.words.length === 0 ? <Empty /> : ["words-random", "words"].map((name) => {
            const words = usage.words.filter((w) => w.name === name);
            return words.length > 0 && (
              <div key={name} className="mb-4 last:mb-0">
                <h3 className="mb-2 text-sm text-muted">{name === "words" ? "Theo chủ đề" : "Ngẫu nhiên"}</h3>
                <ul className="flex flex-wrap gap-1.5 text-sm">
                  {words.map((w) => (
                    <li key={w.word} className="rounded-full border border-rule px-2.5 py-0.5 text-ink">{w.word}{w.count > 1 && <span className="text-muted"> ×{w.count}</span>}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Card>

        <Card title="Thời gian ở lại theo người dùng">
          {usage.devices.length === 0 ? <Empty /> : (
            <>
              <p className="mb-3 text-sm text-muted">
                Trung bình <strong className="font-semibold text-ink">{duration(usage.visits.avgMs)}</strong> mỗi lượt ghé, {usage.visits.count} lượt ghé. Chỉ tính khi trang đang hiển thị.
              </p>
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-sm tabular-nums">
                  <thead className="text-left text-muted"><tr><th className={TH}>Thiết bị</th><th className={TH}>Tổng</th><th className={TH}>Lượt ghé</th><th className={TH}>Dùng AI</th><th className={TH}>Gần nhất</th></tr></thead>
                  <tbody>
                    {usage.devices.map((d) => (
                      <tr key={d.device} className="border-t border-rule/60">
                        <td className="py-1.5 pr-3">{deviceButton(d.device)}</td><td className="whitespace-nowrap pr-3">{duration(d.ms)}</td><td className="pr-3">{d.visits}</td><td className="pr-3">{d.uses}</td><td className="whitespace-nowrap">{when(d.lastAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>

        <Card title="Thời gian ở lại theo trang">
          {usage.pageTime.length === 0 ? <Empty /> : (
            <ul className="space-y-2 text-sm">
              {usage.pageTime.map((p) => (
                <li key={p.name}>
                  <div className="flex justify-between gap-2"><span className="truncate text-ink">{p.name}</span><span className="shrink-0 tabular-nums text-muted">{duration(p.ms)} · {duration(p.avgMs)}/máy</span></div>
                  <Bar value={p.ms} max={usage.pageTime[0].ms} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div ref={logRef} className="scroll-mt-4">
        <Card title={device ? `Nhật ký AI của ${machine(device)}` : "Nhật ký dùng AI gần đây"}>
          {device && <button type="button" onClick={() => setDevice(null)} className="mb-3 rounded-full border border-rule px-3 py-1 text-sm text-ink">Xem tất cả thiết bị</button>}
          {device && logError ? <p role="alert" className="text-sm text-warn">{logError}</p>
            : !log ? <p className="text-sm text-muted">Đang tải…</p>
            : log.length === 0 ? <Empty /> : (
              <div className="max-h-[32rem] overflow-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead className="text-left text-muted"><tr><th className={TH}>Lúc</th><th className={TH}>Thiết bị</th><th className={TH}>Tính năng</th><th className={TH}>Nội dung</th></tr></thead>
                  <tbody>
                    {log.map((e, i) => (
                      <tr key={`${e.at}-${i}`} className="border-t border-rule/60 align-top">
                        <td className="whitespace-nowrap py-1.5 pr-3 tabular-nums text-muted">{when(e.at)}</td>
                        <td className="py-1.5 pr-3">{deviceButton(e.device)}</td>
                        <td className="py-1.5 pr-3 text-ink">{label(e.name)}{!e.ok && <span className="text-warn"> (lỗi)</span>}</td>
                        <td className="break-words py-1.5 text-ink">{e.input}{e.output && <span className="text-muted">{e.input ? " · " : ""}{e.output}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </Card>
      </div>
    </>
  );
}
