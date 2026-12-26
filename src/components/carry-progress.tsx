"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ArrowLeftRight, Copy, Download, ExternalLink, FolderOpen, Send } from "lucide-react";
import { carryLink, carryText, choose, hasLearned, isBehind, linkIn, putBack, readCarried, replaced, sameLearner, sendAs, summaryOf, type Carried, type Summary } from "@/lib/carry";
import { copyText } from "@/lib/copy-text";
import { CARRY_PATH, chromeIntent, inAppBrowser } from "@/lib/in-app";
import { todayKey, type ProgressState } from "@/lib/progress-core";
import { useProgress } from "@/lib/progress";
import { PersistNotice } from "@/components/ui/persist-notice";

const noop = () => () => {};
const DONE = "?xong";
const NO_ROOM = "Trình duyệt này không lưu được. Chưa có gì thay đổi.";

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** A learner in two figures, and when they were last here. */
function Learner({ of: { days, words, last } }: { of: Summary }) {
  return (
    <div>
      <dl className="flex flex-wrap gap-x-10 gap-y-2">
        {[
          [days, "ngày học"],
          [words, "từ đã học"],
        ].map(([n, what]) => (
          <div key={what} className="flex flex-col-reverse">
            <dt className="text-ink-soft">{what}</dt>
            <dd className="font-display text-4xl font-extrabold tabular-nums leading-none">{n}</dd>
          </div>
        ))}
      </dl>
      {last && <p className="mt-3">Học lần cuối {last}.</p>}
    </div>
  );
}

/**
 * Takes what was learned to another device, or out of the window of Zalo or Facebook: as a link or a file made here,
 * and opened here on the other side. The progress is never sent to a server.
 */
export function CarryProgress() {
  const { state, ready } = useProgress();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const done = useSyncExternalStore(noop, () => window.location.search === DONE, () => false);
  /** what the link of this page, a pasted one or a file held */
  const [read, setRead] = useState<{ from: string; carried: Carried | null } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const open = async (given: string, byHand: boolean) => {
    const carried = await readCarried(given);
    setRead({ from: given, carried });
    if (byHand && carried) requestAnimationFrame(() => heading.current?.focus());
    return carried !== null;
  };
  useEffect(() => {
    if (hash.length > 1) void readCarried(hash).then((carried) => setRead({ from: hash, carried }));
  }, [hash]);

  const waiting = hash.length > 1 && read === null;
  if (!ready || waiting)
    return (
      <>
        <Heading>Mang tiến độ sang máy khác</Heading>
        {/* a screen tall: the footer is not seen first and then pushed away */}
        <div className="mt-4 min-h-dvh" aria-hidden>
          <div className="clay h-64 animate-pulse" />
        </div>
      </>
    );

  const mine = hasLearned(state);
  if (read?.carried) {
    const same = mine && sameLearner(read.carried.state, state);
    // still in the window it is to leave
    const leaving = same && inAppBrowser(navigator.userAgent) !== null;
    return (
      <>
        <Heading ref={heading}>{leaving ? "Mang tiến độ ra trình duyệt" : mine && !same ? "Bạn muốn học tiếp bản nào?" : "Tiến độ của bạn đã tới đây"}</Heading>
        <Offer carried={read.carried} link={linkIn(read.from, window.location.origin)} />
      </>
    );
  }

  return (
    <>
      <Heading>{done && mine ? "Xong, học tiếp thôi" : "Mang tiến độ sang máy khác"}</Heading>
      <div className="mt-4 space-y-6">
        <PersistNotice />
        {read && read.from === hash && (
          <p role="alert" className="clay bg-tangerine-soft p-5 font-semibold">
            Link này không còn đủ, có thể đã bị cắt bớt khi gửi. Hãy gửi lại, hoặc dùng tệp thay cho link.{mine && " Tiến độ ở đây vẫn nguyên."}
          </p>
        )}
        {done && mine ? <Settled now={summaryOf(state, todayKey())} /> : <Give from={state} now={mine ? summaryOf(state, todayKey()) : null} />}
        <Before />
        {!(done && mine) && <Take open={(given) => open(given, true)} />}
      </div>
    </>
  );
}

const Heading = ({ children, ref }: { children: ReactNode; ref?: React.Ref<HTMLHeadingElement> }) => (
  <h1 ref={ref} tabIndex={-1} className="text-balance font-display text-4xl font-extrabold leading-tight focus:outline-none sm:text-5xl">
    {children}
  </h1>
);

/** This device's own progress (`from`, told by `now`), to be sent away. */
function Give({ from, now }: { from: ProgressState; now: Summary | null }) {
  /** made beforehand: a phone opens its "share" only at the tap itself; and again when more is learned in another tab */
  const [made, setMade] = useState<{ link: string; file: File } | null>(null);
  const [said, setSaid] = useState("");
  const there = now !== null;
  useEffect(() => {
    if (!there) return;
    let late = false;
    const today = new Date();
    const origin = window.location.origin;
    void Promise.all([carryLink(origin), carryText(origin, today)]).then(([link, text]) => {
      if (link && text && !late) setMade({ link, file: new File([text], `crouse-${today.getDate()}-${today.getMonth() + 1}-${today.getFullYear()}.txt`, { type: "text/plain" }) });
    });
    return () => void (late = true);
  }, [there, from]);

  if (!now)
    return (
      <section className="clay p-5 sm:p-7">
        <p className="text-lg">Trình duyệt này chưa có gì để mang đi. Học xong phần đầu tiên là có.</p>
        <Link href="/" className="btn btn-primary mt-4">Bắt đầu học</Link>
      </section>
    );

  // a computer's own "share" is less at hand than a link to paste
  const share = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
  const files = made !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [made.file] });
  const how = sendAs(made?.link.length ?? 0, { share, files });
  const copy = async () =>
    setSaid(
      (await copyText(made!.link))
        ? "Đã chép link. Dán vào tin nhắn gửi cho chính bạn, rồi mở link đó ở máy kia."
        : "Chưa chép được. Hãy dùng nút “Lưu thành tệp”.",
    );
  const send = async () => {
    if (how === "copy") return copy();
    try {
      await navigator.share(how === "file" ? { files: [made!.file] } : { title: "Tiến độ học Crouse English", url: made!.link });
      setSaid(how === "file" ? "Ở máy kia, mở trang này, bấm “Mở tệp” rồi chọn tệp vừa gửi." : "Ở máy kia, mở link vừa gửi rồi bấm “Dùng tiến độ này”.");
    } catch (e) {
      // closed again without sending
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  };
  const keep = () => {
    const url = URL.createObjectURL(made!.file);
    const a = Object.assign(document.createElement("a"), { href: url, download: made!.file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSaid("Đã lưu tệp. Ở máy kia, mở trang này, bấm “Mở tệp” rồi chọn tệp đó.");
  };
  return (
    <>
      <p className="max-w-2xl text-lg text-ink-soft">
        Những gì bạn học được lưu ngay trong trình duyệt này. Muốn học tiếp ở chỗ khác, gửi tiến độ cho chính bạn rồi mở ở đó.
      </p>
      <section aria-label="Tiến độ ở đây" className="clay p-5 sm:p-7">
        <Learner of={now} />
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={send} disabled={!made} className="btn btn-primary">
            {how === "copy" ? <Copy className="size-5" aria-hidden /> : <Send className="size-5" aria-hidden />}
            {how === "copy" ? "Chép link" : "Gửi cho chính tôi"}
          </button>
          <button type="button" onClick={keep} disabled={!made} className="btn btn-ghost">
            <Download className="size-5" aria-hidden />
            Lưu thành tệp
          </button>
        </div>
        <p role="status" className="mt-3 font-semibold empty:hidden">{said}</p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-ink-soft">
          <li>Đi theo bạn: bài và từ đã học, điểm, những câu bạn tự viết.</li>
          <li>Ở lại đây: nông trại và các trò chơi.</li>
          <li>Ai có link hoặc tệp này cũng mở được tiến độ của bạn, nên chỉ gửi cho mình.</li>
        </ul>
      </section>
    </>
  );
}

/** A link or a file from elsewhere, opened by hand: an app on the home screen has no address bar to open a link in. */
function Take({ open }: { open: (given: string) => Promise<boolean> }) {
  const id = useId();
  const [text, setText] = useState("");
  const [bad, setBad] = useState<"link" | "tệp" | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (text.trim() !== "") setBad((await open(text)) ? null : "link");
  };
  return (
    <section aria-labelledby={`${id}-h`} className="clay-soft p-5 sm:p-7">
      <h2 id={`${id}-h`} className="font-display text-2xl font-extrabold">Đã có link hoặc tệp?</h2>
      <p className="mt-2">
        Bấm vào link là được. Nếu bạn học bằng app trên màn hình chính, hãy dán link vào đây: link bấm từ tin nhắn mở ở trình duyệt, không mở trong app.
      </p>
      <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 font-semibold">
          Dán link
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={`${id}-bad`}
            className="mt-1 block min-h-12 w-full rounded-2xl border-[2.5px] border-ink bg-card px-4 text-base font-normal"
          />
        </label>
        <button type="submit" className="btn btn-ghost">Mở link</button>
        <input
          ref={file}
          type="file"
          accept=".txt,text/plain"
          tabIndex={-1}
          aria-hidden
          className="hidden"
          onChange={async (e) => {
            const chosen = e.target.files?.[0];
            e.target.value = "";
            if (chosen) setBad((await open(await chosen.text())) ? null : "tệp");
          }}
        />
        <button type="button" onClick={() => file.current?.click()} className="btn btn-ghost">
          <FolderOpen className="size-5" aria-hidden />
          Mở tệp
        </button>
      </form>
      <p id={`${id}-bad`} role="status" className="mt-3 font-semibold text-tangerine-ink empty:hidden">
        {bad === "link" ? "Không đọc được link này: nó bị thiếu một phần, hoặc không phải link tiến độ." : bad === "tệp" ? "Không đọc được tệp này. Hãy chọn tệp có tên bắt đầu bằng “crouse”." : ""}
      </p>
    </section>
  );
}

/** What has arrived, beside what is here. */
function Offer({ carried, link }: { carried: Carried; link: string }) {
  const { state } = useProgress();
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  const today = todayKey();
  const came = summaryOf(carried.state, today);
  const app = inAppBrowser(navigator.userAgent);
  const android = /Android/i.test(navigator.userAgent);
  const mine = hasLearned(state);

  const wayOut = app && (
    <section aria-label="Mở bằng trình duyệt" className="clay bg-sun-soft p-5 sm:p-7">
      <h2 className="font-display text-2xl font-extrabold">Mở bằng {android ? "Chrome" : "Safari"} đã nhé</h2>
      <p className="mt-2">Bạn đang mở trong {app}. Dùng tiến độ ở đây thì lần sau mở bằng {android ? "Chrome" : "Safari"} sẽ không thấy.</p>
      {android ? (
        <a href={chromeIntent(link)} className="btn btn-primary mt-4">
          <ExternalLink className="size-5" aria-hidden />
          Mở bằng Chrome
        </a>
      ) : (
        <button type="button" className="btn btn-primary mt-4" onClick={async () => setCopied(await copyText(link))}>
          <Copy className="size-5" aria-hidden />
          Chép link
        </button>
      )}
      <p role="status" className="mt-3 font-semibold empty:hidden">
        {copied === true ? "Đã chép. Mở Safari rồi dán vào thanh địa chỉ." : copied === false ? "Chưa chép được." : ""}
      </p>
      <p className="mt-3">Không được thì bấm ba chấm ở góc màn hình, chọn mở bằng trình duyệt.</p>
    </section>
  );

  if (mine && sameLearner(carried.state, state))
    return (
      <div className="mt-6 space-y-6">
        {wayOut}
        <section className="clay p-5 sm:p-7">
          <Learner of={came} />
          <p className="mt-3">Bản này giống hệt bản đang có ở đây, không cần làm gì thêm.</p>
          <Link href="/" className={`btn mt-5 ${app ? "btn-ghost" : "btn-primary"}`}>Học tiếp</Link>
        </section>
      </div>
    );

  const now = summaryOf(state, today);
  const keepIsWiser = mine && isBehind(came, now);
  const use = () => {
    // opened afresh: every part of the site reads what is saved now
    if (choose(carried)) window.location.replace(`${CARRY_PATH}${DONE}`);
    else setFailed(true);
  };
  const strong = (yes: boolean) => (yes && !app ? "btn-primary" : "btn-ghost");
  return (
    <div className="mt-6 space-y-6">
      {wayOut}
      {mine && <p className="max-w-2xl text-lg text-ink-soft">Ở đây chỉ dùng được một bản mỗi lúc. Bản còn lại vẫn được cất, bạn đổi lại được.</p>}
      <div className={mine ? "grid gap-6 sm:grid-cols-2" : ""}>
        <section aria-label="Bản vừa mở" className="clay flex flex-col p-5 sm:p-7">
          {mine && <h2 className="mb-4 font-display text-2xl font-extrabold">Vừa mở</h2>}
          <Learner of={came} />
          <div className="mt-auto pt-5">
            <button type="button" onClick={use} className={`btn ${strong(!keepIsWiser)}`}>Dùng tiến độ này</button>
          </div>
        </section>
        {mine && (
          <section aria-label="Bản đang có ở đây" className="clay flex flex-col p-5 sm:p-7">
            <h2 className="mb-4 font-display text-2xl font-extrabold">Đang có ở đây</h2>
            <Learner of={now} />
            <div className="mt-auto pt-5">
              <Link href="/" className={`btn ${strong(keepIsWiser)}`}>Giữ bản này</Link>
            </div>
          </section>
        )}
      </div>
      <p role="alert" className="font-semibold empty:hidden">{failed ? NO_ROOM : ""}</p>
    </div>
  );
}

/** The learner carried here is in their place. */
function Settled({ now }: { now: Summary }) {
  return (
    <section aria-label="Tiến độ ở đây" className="clay bg-leaf-soft p-5 sm:p-7">
      <Learner of={now} />
      <p className="mt-3">Từ giờ bạn học ở đây. Học ở hai nơi cùng lúc thì mỗi nơi tính riêng.</p>
      <Link href="/" className="btn btn-primary mt-5">Học tiếp</Link>
    </section>
  );
}

/** The learner who was here before another took their place. */
function Before() {
  const [was] = useState(replaced);
  const [failed, setFailed] = useState(false);
  if (!was) return null;
  const { days, words } = summaryOf(was.state, todayKey());
  return (
    <section aria-label="Bản trước đó" className="clay-soft flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
      <p className="min-w-48 flex-1">
        Bản có ở đây trước đó vẫn được cất: {days} ngày học, {words} từ.
      </p>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          if (putBack()) window.location.replace(`${CARRY_PATH}${DONE}`);
          else setFailed(true);
        }}
      >
        <ArrowLeftRight className="size-5" aria-hidden />
        Đổi lại
      </button>
      <p role="alert" className="w-full font-semibold empty:hidden">{failed ? NO_ROOM : ""}</p>
    </section>
  );
}
