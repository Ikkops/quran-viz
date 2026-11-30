import { useState } from "react";
import { BookOpenCheck, Pin as PinIcon } from "lucide-react";
import { addDays, dayDate, dayKey } from "../../data/readingLog";
import { khatamPlan, useKhatam, type KhatamPlan } from "../../lib/khatam";
import { useI18n } from "../../i18n/I18nContext";
import type { Messages } from "../../i18n/en";
import { Button, Card, Select } from "../ui";
import type { Pin } from "../../lib/marks";

function statusText(k: Messages["khatam"], plan: KhatamPlan, n: (x: number) => string) {
  const s = plan.status;
  if (s.kind === "behind") return k.behind(s.pages, n(s.pages));
  return k[s.kind];
}

function Bar({ progress, label }: { progress: number; label?: string }) {
  const pct = Math.round(progress * 100);
  return (
    <div
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuenow={label ? pct : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-hidden={label ? undefined : true}
      className="h-1 overflow-hidden rounded-full bg-line"
    >
      <div className="h-full rounded-full bg-illumination" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Home: today's pages towards the tilawah target, opening the reader where
 *  progress stands. Nothing without a target. */
export function KhatamRow({
  pageAt,
  onOpen,
}: {
  /** The mushaf page progress stands at, following `pin` (none: last read). */
  pageAt: (pin?: string) => number;
  onOpen: (pin?: string) => void;
}) {
  const { t, n } = useI18n();
  const k = t.khatam;
  const [target] = useKhatam();
  if (!target) return null;
  const plan = khatamPlan(target, pageAt(target.pin), dayKey(new Date()));
  const done = plan.status.kind === "done";
  return (
    <button
      type="button"
      onClick={() => onOpen(target.pin)}
      className="flex min-h-11 flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-left shadow-soft transition-colors hover:bg-surface-sunken"
    >
      <span className="flex w-full items-center gap-3">
        <BookOpenCheck
          size={20}
          aria-hidden
          className={done ? "shrink-0 text-illumination" : "shrink-0 text-ink-subtle"}
        />
        <span className="min-w-0 flex-1 text-heading tabular-nums text-ink">
          {done
            ? k.done
            : plan.today > 0
              ? k.today(plan.today, n(plan.today))
              : k.todayDone}
        </span>
        {!done && (
          <span className="shrink-0 text-sm tabular-nums text-ink-muted">
            {statusText(k, plan, n)}
          </span>
        )}
      </span>
      <span className="block w-full">
        <Bar progress={plan.progress} />
      </span>
    </button>
  );
}

/** Where progress is measured: the newest last read, or one pin's ayah. */
function TrackSelect({
  pins,
  value,
  onChange,
}: {
  pins: readonly Pin[];
  value: string;
  onChange: (pin: string) => void;
}) {
  const { t } = useI18n();
  const k = t.khatam;
  return (
    <div className="flex flex-col gap-1">
      <Select<string>
        label={k.track}
        size="sm"
        value={pins.some((p) => p.id === value && p.ayah !== null) ? value : ""}
        onChange={onChange}
        options={[
          { value: "", label: k.trackLastRead },
          ...pins.map((p) => ({
            value: p.id,
            label: p.ayah === null ? `${p.name} (${t.marks.notPlaced})` : p.name,
            disabled: p.ayah === null,
            icon: <PinIcon size={14} aria-hidden style={{ color: p.color }} />,
          })),
        ]}
      />
      <p className="text-xs text-ink-subtle">{k.trackHelp}</p>
    </div>
  );
}

/** Activity → Statistics: set, show, change or remove the tilawah target. */
export function KhatamCard({
  pins,
  pageAt,
}: {
  pins: readonly Pin[];
  /** The mushaf page progress stands at, following `pin` (none: last read). */
  pageAt: (pin?: string) => number;
}) {
  const { t, n, lang } = useI18n();
  const k = t.khatam;
  const [target, setTarget] = useKhatam();
  const [pin, setPin] = useState(target?.pin ?? "");
  const [editing, setEditing] = useState(false);
  const today = dayKey(new Date());
  const tomorrow = addDays(today, 1);
  const [date, setDate] = useState("");
  const valid = date >= tomorrow && !Number.isNaN(dayDate(date).getTime());

  const fmt = (key: string) =>
    new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", {
      day: "numeric",
      month: "short",
      year: key.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
    }).format(dayDate(key));

  if (!target || editing) {
    return (
      <Card className="flex flex-col gap-3 p-4">
        <h3 className="text-heading text-ink">{k.title}</h3>
        {!target && <p className="text-sm text-ink-muted">{k.explain}</p>}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            // A new date restarts the line from where progress stands now.
            setTarget({
              start: today,
              end: date,
              from: pageAt(pin || undefined),
              ...(pin && { pin }),
            });
            setEditing(false);
          }}
        >
          <label className="flex flex-col gap-1 text-eyebrow text-ink-muted">
            {k.date}
            <input
              type="date"
              value={date}
              min={tomorrow}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-10 rounded border border-line bg-surface px-3 text-sm font-normal tracking-normal text-ink touch:min-h-11"
            />
          </label>
          <Button type="submit" variant="primary" disabled={!valid}>
            {target ? k.save : k.set}
          </Button>
          {target && (
            <Button variant="quiet" onClick={() => setEditing(false)}>
              {k.cancel}
            </Button>
          )}
        </form>
        {pins.length > 0 && <TrackSelect pins={pins} value={pin} onChange={setPin} />}
      </Card>
    );
  }

  const plan = khatamPlan(target, pageAt(target.pin), today);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="text-heading text-ink">{k.title}</h3>
        <p className="text-sm text-ink-muted">{k.finishBy(fmt(target.end))}</p>
      </div>
      <p className="text-sm font-medium tabular-nums text-ink" aria-live="polite">
        {statusText(k, plan, n)}
      </p>
      <Bar progress={plan.progress} label={k.progress} />
      {plan.status.kind !== "done" && (
        <p className="text-sm tabular-nums text-ink-muted">
          {k.pagesLeft(plan.pagesLeft, n(plan.pagesLeft))} ·{" "}
          {k.perDay(plan.perDay, n(plan.perDay))}
        </p>
      )}
      {pins.length > 0 && (
        <TrackSelect
          pins={pins}
          value={target.pin ?? ""}
          // Same line, measured at another place: no new start.
          onChange={(p) => {
            const { pin: _old, ...rest } = target;
            setTarget(p ? { ...rest, pin: p } : rest);
          }}
        />
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => {
            setPin(target.pin ?? "");
            setDate(target.end >= tomorrow ? target.end : "");
            setEditing(true);
          }}
        >
          {k.change}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setTarget(null)}>
          {k.remove}
        </Button>
      </div>
    </Card>
  );
}
