"use client";

import { useEffect, useState } from "react";
import { downloadBackup } from "@/lib/data-transfer";
import { disableSync, enableSync, getSyncCode, getSyncState, joinSync, oldCopy, syncHistory, syncNow, type SyncState } from "@/lib/sync";

const time = (iso: string) => new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

/** Settings → Dữ liệu: turn sync on, connect another device, sync now. */
export default function SyncPanel() {
  const [code, setCode] = useState<string | null>(null);
  const [state, setState] = useState<SyncState | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [history, setHistory] = useState<{ version: number; at: string }[] | null>(null);

  function refresh() {
    setCode(getSyncCode());
    setState(getSyncState());
  }
  useEffect(refresh, []);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: done });
    } catch (error) {
      setMessage({ ok: false, text: `${(error as Error).message} Dữ liệu trên máy này vẫn còn nguyên.` });
    }
    refresh();
    setBusy(false);
  }

  return (
    <section className="p-5 sm:p-6">
      <h2 className="section-title">Đồng bộ giữa các máy</h2>
      {code ? (
        <>
          <p className="mt-1 text-sm text-muted">
            Nhập mã này trên máy khác, ở cùng mục này. Ai có mã đều xem được dữ liệu học của bạn. Hãy cất mã: mất mã và mất hết máy thì không lấy lại được dữ liệu.
          </p>
          <p className="mt-3 select-all break-all rounded-xl bg-paper px-3 py-2 font-mono text-sm text-ink">{code.match(/.{4}/g)?.join("-")}</p>
          <p className="mt-2 text-sm text-muted">{state?.at ? `Đồng bộ lần cuối: ${time(state.at)}.` : "Chưa đồng bộ lần nào."}</p>
          {state?.error && !message && <p className="mt-1 text-sm text-margin">Lần gần nhất chưa đồng bộ được: {state.error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={() => void run(syncNow, "Đã đồng bộ.")} className="btn btn-primary">Đồng bộ ngay</button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(async () => setHistory(await syncHistory()), "Chọn một bản để tải về.")}
              className="btn btn-secondary"
            >
              Xem bản cũ
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (!window.confirm("Tắt đồng bộ trên máy này? Hãy chép lại mã trước nếu còn cần. Dữ liệu trên máy vẫn giữ nguyên.")) return;
                disableSync();
                setMessage(null);
                setHistory(null);
                refresh();
              }}
              className="btn btn-secondary"
            >
              Tắt trên máy này
            </button>
          </div>
          {history && (
            <ul className="mt-3 space-y-1 text-sm">
              {history.map(({ version, at }) => (
                <li key={version}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void run(async () => downloadBackup(await oldCopy(version), new Date(at)), "Đã tải file sao lưu.")}
                    className="min-h-11 text-ink underline"
                  >
                    Tải bản lúc {time(at)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">Dùng chung từ vựng, lỗi sai và bài làm trên điện thoại và máy tính. Dữ liệu được mã hoá trước khi gửi đi.</p>
          <button type="button" disabled={busy} onClick={() => void run(enableSync, "Đã bật đồng bộ.")} className="btn btn-primary mt-4">Bật đồng bộ</button>
          <form
            className="mt-5"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => joinSync(input), "Đã kết nối và gộp dữ liệu hai máy.");
            }}
          >
            <label htmlFor="sync-code" className="text-sm text-muted">Mã từ máy khác</label>
            <div className="mt-1 flex flex-wrap gap-3">
              <input
                id="sync-code"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="field min-w-0 flex-1 basis-56 font-mono text-sm"
              />
              <button type="submit" disabled={busy || !input.trim()} className="btn btn-secondary">Kết nối</button>
            </div>
          </form>
        </>
      )}
      {(busy || message) && (
        <p role="status" className={`mt-4 text-sm font-medium ${busy ? "text-muted" : message?.ok ? "text-ok" : "text-margin"}`}>
          {busy ? "Đang đồng bộ…" : message?.text}
        </p>
      )}
    </section>
  );
}
