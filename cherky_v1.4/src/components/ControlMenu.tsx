import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Engine } from "../lib/engine";
import { CARD_COLORS, COLORS, VIVID_COLORS } from "../lib/theme";
import { LANG_NAMES, cycleLang, setLang, t, useLang } from "../lib/i18n";
import { isSoundOn, onSoundChange, setSoundOn, toggleSound } from "../lib/sound";
import { metrics, safe, useCompact } from "../lib/ui";
import { PieSlices } from "./ColorWheel";
import LanguageIcon from "./LanguageIcon";
import ThemeIcon from "./ThemeIcon";

/** how long Settings stays open when nothing is touched (ms) */
const IDLE_MS = 5000;

const GEAR = (
  <>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </>
);

/** a folder: Manage folders */
const FOLDER = (
  <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
);

/** a drop: the colour button (the very drop of the button bar of a card) */
const DROP_PATH = "M12 3.2c3.5 4.3 5.8 7.4 5.8 10.4a5.8 5.8 0 0 1-11.6 0c0-3 2.3-6.1 5.8-10.4z";

/** a circular arrow turning back: Reset */
const RESET = (
  <>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </>
);

/** a tick: Reset, asked once and waiting for the second tap */
const TICK = <path d="M5 12.5l4.5 4.5L19 7.5" />;

/** nine dots: the dotted-grid switch in Settings */
const DOTS = [6, 12, 18].flatMap((y) =>
  [6, 12, 18].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" stroke="none" />),
);

/** the sound, on: a speaker with its waves */
const VOLUME = (
  <>
    <path d="M11 5 6 9H2v6h4l5 4V5z" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </>
);

/** the sound, off: the same speaker, crossed out */
const MUTED = (
  <>
    <path d="M11 5 6 9H2v6h4l5 4V5z" />
    <path d="m22 9-6 6" />
    <path d="m16 9 6 6" />
  </>
);

const svg = (children: ReactNode, w = 20) => (
  <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

interface Item {
  key: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  on?: boolean;
  toggle?: boolean;
  disabled?: boolean;
}

/* ------------------------------------------------------------------------------------------------------------------------------
 * The sound switch: the same round button as the gear, hanging under it. It opens nothing — it only says whether the app may
 * make its one sound (the low swap of a group's cards), and it remembers the choice.
 * ---------------------------------------------------------------------------------------------------------------------------- */

export function SoundButton({ engine, onChange }: { engine: Engine; onChange: () => void }) {
  const u = metrics(useCompact());
  // (the switch lives outside React: subscribe to it the way the app subscribes to its other small pieces of state)
  const [on, setOn] = useState(isSoundOn());
  useEffect(() => onSoundChange(() => setOn(isSoundOn())), []);

  const dark = engine.dark;
  const ink = dark ? COLORS.card : COLORS.umber;
  const panel = dark ? "#26262a" : "#ffffff";
  const edge = dark ? COLORS.card : COLORS.umber;
  const big = u.btn < 40 ? 18 : 20;
  const label = on ? t("Sound on") : t("Sound off");

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => {
        toggleSound();
        onChange();
      }}
      // (it comes in with the rest of the switches, a beat after the gear opens)
      className="drop-in flex items-center justify-center rounded-full transition-transform active:scale-95"
      style={{
        animationDelay: "48ms",
        width: u.btn,
        height: u.btn,
        // (lit when it is on, exactly like the switches inside Settings)
        background: on ? (dark ? COLORS.card : COLORS.umber) : panel,
        color: on ? (dark ? COLORS.ink : COLORS.card) : ink,
        border: `1.5px solid ${edge}`,
      }}
    >
      {svg(on ? VOLUME : MUTED, big)}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------------------------------------
 * Settings: a round gear and its drop-down of round switches. It is drawn where it is put — in the archive panel, over the top of the
 * search bar — not on the board.
 * ---------------------------------------------------------------------------------------------------------------------------- */

interface SettingsProps {
  engine: Engine;
  /** the floating page where the storage folder is linked */
  onManageFolders: () => void;
  onChange: () => void;
}

export function SettingsMenu({ engine, onManageFolders, onChange }: SettingsProps) {
  const lang = useLang();
  const u = metrics(useCompact());
  const [open, setOpen] = useState(false);
  /** the colour button was pressed: the row of switches is swapped for the colours a new card can be given */
  const [picking, setPicking] = useState(false);
  /** …and it shows the bright colours (the colour wheel was pressed) */
  const [bright, setBright] = useState(false);
  /** Reset was pressed once: it waits for a second tap (a tick shows) and gives up after a few seconds */
  const [armed, setArmed] = useState(false);
  const dark = engine.dark;
  const ink = dark ? COLORS.card : COLORS.umber;
  const panel = dark ? "#26262a" : "#ffffff";
  const edge = dark ? COLORS.card : COLORS.umber;
  const rootRef = useRef<HTMLDivElement>(null);
  /** the width of the frame the gear sits in: the row of switches has to fit between its left edge and the gear */
  const [room, setRoom] = useState(0);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [open]);

  // (put away: the next time it opens it is the row of switches again, and Reset has not been asked)
  useEffect(() => {
    if (open) return;
    setPicking(false);
    setBright(false);
    setArmed(false);
  }, [open]);
  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(id);
  }, [armed]);

  // the row is made to fit: on a narrow phone the buttons are a little smaller rather than running off the panel
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => setRoom(rootRef.current?.parentElement?.clientWidth ?? 0);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  // Settings puts itself away when nothing has been touched for IDLE_MS. Every touch, key or wheel turn while it is open starts the
  // count again (a tap on one of the switches that keep it open included), so it never closes under a hand that is still using it.
  useEffect(() => {
    if (!open) return;
    let id = window.setTimeout(() => setOpen(false), IDLE_MS);
    const touched = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => setOpen(false), IDLE_MS);
    };
    const events = ["pointerdown", "touchstart", "keydown", "wheel"] as const;
    for (const e of events) window.addEventListener(e, touched, true);
    return () => {
      window.clearTimeout(id);
      for (const e of events) window.removeEventListener(e, touched, true);
    };
  }, [open]);

  const run = (fn: () => void, keepOpen = false) => () => {
    setArmed(false); // (any other button: Reset was not meant)
    fn();
    onChange();
    if (!keepOpen) setOpen(false);
  };

  /** Settings → Reset: every setting back to the first visit's. The sound and the language live in modules of their own. */
  const doReset = () => {
    engine.resetSettings();
    setSoundOn(true);
    setLang("en");
    setArmed(false);
    setPicking(false);
    setBright(false);
    onChange();
  };

  const colour = engine.defaultColor;

  const items: Item[] = [
    {
      key: "theme",
      label: dark ? t("Light mode") : t("Dark mode"),
      icon: null,
      onClick: run(() => engine.toggleDark(), true),
      toggle: true,
      on: dark,
    },
    {
      // the dotted grid on the board behind the cards — the same kind of switch as the one above it
      key: "grid",
      label: t("Dotted grid"),
      icon: null,
      onClick: run(() => engine.toggleGrid(), true),
      toggle: true,
      on: engine.gridOn,
    },
    {
      // the colour new cards are made in: the button swaps this row for the colours (the drop is filled with the colour that is chosen now)
      key: "colour",
      label: t("Default colour of new cards"),
      icon: null,
      onClick: run(() => {
        setPicking(true);
        setBright(false);
      }, true),
    },
    {
      // the page where the folder that keeps the boards is linked (it puts the menu away, like a button that opens a page)
      key: "folders",
      label: t("Manage folders"),
      icon: null,
      onClick: run(onManageFolders),
    },
    {
      key: "lang",
      label: t("Language") + ": " + LANG_NAMES[lang],
      icon: null,
      onClick: run(cycleLang, true),
    },
    {
      // asked once (the button lights up with a tick), done by the second tap — it changes a lot at once, so it is never one tap
      key: "reset",
      label: armed ? t("Tap again to reset the settings") : t("Reset settings"),
      icon: null,
      onClick: () => (armed ? doReset() : setArmed(true)),
      on: armed,
    },
  ];

  // sizes that make the whole row fit between the left edge of the frame and the gear
  const gapPx = Math.max(5, u.gap - 1);
  const avail = room ? room - u.btn - Math.max(6, u.gap) : Infinity;
  const fit = (n: number, max: number, min: number) => Math.max(min, Math.min(max, Math.floor((avail - (n - 1) * gapPx) / n)));
  const drop = fit(items.length, u.drop, 26);
  const ic = drop < 30 ? 14 : drop < 38 ? 16 : 18;

  const icons: Record<string, ReactNode> = {
    theme: <ThemeIcon dark={dark} size={ic} />,
    grid: svg(DOTS, ic),
    colour: (
      <svg width={ic} height={ic} viewBox="0 0 24 24" fill={colour} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={DROP_PATH} />
      </svg>
    ),
    folders: svg(FOLDER, ic),
    lang: <LanguageIcon language={lang} />,
    reset: svg(armed ? TICK : RESET, ic),
  };

  const dropBtn = (it: Item, i: number) => {
    const lit = !!it.on;
    return (
      <button
        key={it.key}
        type="button"
        data-setting={it.key}
        role={it.toggle ? "menuitemcheckbox" : "menuitem"}
        aria-label={it.label}
        title={it.label}
        aria-checked={it.toggle ? lit : undefined}
        disabled={it.disabled}
        onClick={it.onClick}
        className="drop-in flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-35"
        style={{
          width: drop,
          height: drop,
          animationDelay: `${i * 16}ms`,
          background: lit ? (dark ? COLORS.card : COLORS.umber) : panel,
          color: lit ? (dark ? COLORS.ink : COLORS.card) : ink,
          border: `1.5px solid ${edge}`,
          boxShadow: "0 8px 18px -10px rgba(71,68,64,0.5)",
        }}
      >
        {icons[it.key]}
      </button>
    );
  };

  /* the colours a new card can be given: the colours of a card — or, once the wheel has been pressed, the bright ones — then the wheel.
     Exactly the circles of a card's colour bar, the one that is chosen now with the heavier ring. A colour of the usual row that is picked
     puts the colours away (back to the switches); the bright ones stay, to be tried one after another. */
  const sd = fit(CARD_COLORS.length + 1, u.drop - 4, 22);
  const palette = bright ? VIVID_COLORS : CARD_COLORS;
  const swatches = (
    <>
      {palette.map((c, i) => (
        <button
          key={`${bright}${c}`}
          type="button"
          data-setting-colour={c}
          role="menuitemradio"
          aria-checked={colour === c}
          aria-label={t("Colour {color}", { color: c })}
          title={t("Colour {color}", { color: c })}
          onClick={() => {
            engine.setDefaultColor(c);
            if (!bright) setPicking(false);
            onChange();
          }}
          className="drop-in shrink-0 rounded-full transition-transform active:scale-95"
          style={{
            width: sd,
            height: sd,
            animationDelay: `${i * 16}ms`,
            background: c,
            boxShadow: `inset 0 0 0 1px rgba(71,68,64,0.35), 0 0 0 ${colour === c ? 3 : 2}px ${panel}`,
          }}
        />
      ))}
      <button
        type="button"
        data-setting-wheel
        aria-pressed={bright}
        aria-label={bright ? t("Back to the usual colours") : t("Bright colours")}
        title={bright ? t("Back to the usual colours") : t("Bright colours")}
        onClick={() => setBright((b) => !b)}
        className="drop-in relative shrink-0 overflow-hidden rounded-full transition-transform active:scale-95"
        style={{
          width: sd,
          height: sd,
          animationDelay: `${palette.length * 16}ms`,
          boxShadow: `inset 0 0 0 1px rgba(71,68,64,0.35), 0 0 0 ${bright || !CARD_COLORS.includes(colour) ? 3 : 2}px ${panel}`,
        }}
      >
        <PieSlices colors={bright ? CARD_COLORS : VIVID_COLORS} size={sd} />
      </button>
    </>
  );

  const big = u.btn < 40 ? 18 : 20;

  return (
    // (`data-settings-open`: the page this sits in leaves the Esc key to the drop-down while it is open)
    <div ref={rootRef} data-ui data-settings-open={open} dir="ltr" className="relative z-50">
      {/* a soft shade over the screen, so the switches stand out — and a tap anywhere else puts the drop-down away (and only that: the
          tap goes no further). It is under the gear and its own switches (they are z-[1]) and over everything else on the page */}
      {open && (
        <div
          className="shade-in fixed inset-0 z-0"
          style={{ background: engine.dark ? "rgba(0,0,0,0.30)" : "rgba(23,23,25,0.14)" }}
          onClick={(e) => { e.stopPropagation(); setOpen(false); }}
        />
      )}
      {/* the gear and, under it, the sound switch: one short column of round buttons at the right end of the search bar */}
      <div className="relative z-[1] flex flex-col items-end" style={{ gap: Math.max(6, Math.round(u.btn / 6)) }}>
        <button
          type="button"
          aria-label={t("Settings")}
          title={t("Settings")}
          aria-haspopup="true"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-center rounded-full transition-transform active:scale-95"
          style={{
            width: u.btn,
            height: u.btn,
            background: open ? (dark ? COLORS.card : COLORS.umber) : panel,
            color: open ? (dark ? COLORS.ink : COLORS.card) : ink,
            border: `1.5px solid ${edge}`,
          }}
        >
          {open ? svg(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />, big) : svg(GEAR, big)}
        </button>
        {/* (only while Settings is open: the switch under the gear is one of the things the gear lets you reach) */}
        {open && <SoundButton engine={engine} onChange={onChange} />}
      </div>

      {open && (
        // (the switches open to the LEFT of the gear, in its own row — that row is empty — so the search bar under it is never covered)
        <div
          role="menu"
          dir="ltr"
          className="absolute right-full z-[1] flex items-center"
          style={{ top: 0, height: u.btn, marginRight: Math.max(6, u.gap), gap: Math.max(5, u.gap - 1) }}
        >
          {picking ? swatches : items.map(dropBtn)}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------------------
 * The board's own round button at the top right: Undo.
 * ---------------------------------------------------------------------------------------------------------------------------- */

interface Props {
  engine: Engine;
  /** take the board back by one change */
  onUndo: () => void;
  onChange: () => void;
}

export default function ControlMenu({ engine, onUndo, onChange }: Props) {
  const u = metrics(useCompact());
  const sa = safe(u.edge);
  const dark = engine.dark;
  const ink = dark ? COLORS.card : COLORS.umber;
  const big = u.btn < 40 ? 18 : 20;
  const can = engine.canUndo;

  return (
    <div data-ui className="fixed z-50" style={{ right: sa.right, top: sa.top }}>
      <button
        type="button"
        aria-label={t("Undo")}
        title={t("Undo")}
        disabled={!can}
        onClick={() => { onUndo(); onChange(); }}
        className="relative flex items-center justify-center rounded-full transition-[transform,opacity] active:scale-95"
        style={{
          width: u.btn,
          height: u.btn,
          opacity: can ? 1 : 0.38,
          background: dark ? "#26262a" : "#ffffff",
          color: ink,
          border: `1.5px solid ${ink}`,
        }}
      >
        {svg(<path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />, big)}
      </button>
    </div>
  );
}
