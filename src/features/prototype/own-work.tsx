import { useId, useState, type ChangeEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { FileImage, Info, Link2, Mic, Quote, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PRIVATE } from "@/lib/analytics";
import {
  MAX_OWN_WORK_ATTACHMENTS,
  briefCriteria,
  type AttachmentKind,
  type Brief,
  type BriefCriterion,
  type OwnWork,
} from "./model";

const kindLabels: Record<AttachmentKind, string> = {
  link: "Link",
  image: "Zrzut ekranu",
  audio: "Notatka głosowa",
  video: "Nagranie",
};
const kindIcons = { link: Link2, image: FileImage, audio: Mic, video: Video };

export const criterionLabels: Record<BriefCriterion, string> = {
  responsibility: "Własna odpowiedzialność",
  task: "Konkretne zadanie",
  effect: "Efekt w użyciu",
  boundary: "Granica roli",
};
/** Interview prompt suggested to the recruiter when a criterion is missing. */
const criterionQuestions: Record<BriefCriterion, string> = {
  responsibility: "Za jaki wynik ta osoba odpowiadała sama?",
  task: "Jaki konkretny problem albo krok pracy zmieniała?",
  effect: "Czy rozwiązanie weszło do pracy ludzi i jak to sprawdzono?",
  boundary: "Gdzie kończyła się jej część, a kto zrobił resztę?",
};

/** Candidate-side editor: optional text plus link/file attachments (names only are stored). */
export function OwnWorkEditor({
  value,
  onChange,
  disabled,
}: {
  value: OwnWork;
  onChange: (next: OwnWork) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const full = value.attachments.length >= MAX_OWN_WORK_ATTACHMENTS;
  const add = (kind: AttachmentKind, name: string, url = "") =>
    onChange({ ...value, attachments: [...value.attachments, { kind, name, url }] });
  const addFile = (kind: AttachmentKind) => (event: ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(event.target.files ?? [])) {
      if (value.attachments.length >= MAX_OWN_WORK_ATTACHMENTS) break;
      add(kind, file.name.slice(0, 200));
    }
    event.target.value = "";
  };
  function addLink() {
    const url = link.trim();
    if (!/^https?:\/\/\S+$/.test(url)) {
      setLinkError("Wklej pełny adres zaczynający się od https://.");
      return;
    }
    setLinkError("");
    add("link", url.replace(/^https?:\/\//, "").slice(0, 200), url.slice(0, 500));
    setLink("");
  }
  return (
    <section className="application-form-section own-work-editor" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Co zrobiłeś(-aś) sam(a)? (opcjonalnie)</h3>
      <p className="application-help" id={`${id}-help`}>
        Pracodawcy czytają tę część jako pierwszą, przed CV. Opisz jeden projekt: co zrobiłeś(-aś)
        sam(a), jaki był efekt i gdzie kończyła się Twoja część. Dobry opis może dać lepsze efekty
        aplikacji.
      </p>
      <label className="field">
        <span>Twoja część pracy w jednym projekcie</span>
        <Textarea
          disabled={disabled}
          maxLength={12000}
          rows={5}
          aria-describedby={`${id}-help`}
          value={value.text}
          onChange={(e) => onChange({ ...value, text: e.target.value })}
        />
      </label>
      <div className="own-work-add" role="group" aria-label="Dodaj materiały">
        <div className="own-work-link">
          <label className="field">
            <span>Link (portfolio, repozytorium, case study, Loom)</span>
            <Input
              type="url"
              inputMode="url"
              disabled={disabled || full}
              value={link}
              aria-invalid={linkError ? true : undefined}
              aria-describedby={linkError ? `${id}-link-error` : undefined}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
            />
          </label>
          <Button type="button" variant="outline" disabled={disabled || full} onClick={addLink}>
            Dodaj link
          </Button>
        </div>
        {linkError && (
          <p id={`${id}-link-error`} className="error-message" role="alert">
            {linkError}
          </p>
        )}
        <div className="own-work-files">
          {(["image", "audio", "video"] as const).map((kind) => {
            const Icon = kindIcons[kind];
            return (
              <label
                key={kind}
                className="own-work-file"
                data-disabled={disabled || full || undefined}
              >
                <Icon aria-hidden="true" />
                <span>Dodaj: {kindLabels[kind].toLocaleLowerCase("pl")}</span>
                <input
                  type="file"
                  className="sr-only"
                  disabled={disabled || full}
                  accept={`${kind}/*`}
                  multiple={kind === "image"}
                  onChange={addFile(kind)}
                />
              </label>
            );
          })}
        </div>
        <p className="application-help">
          Nagrania i notatki głosowe obejrzy albo odsłucha osoba rekrutująca. AI przygotowuje tylko
          ich streszczenie. Prototyp: zapisujemy nazwę pliku, nie jego zawartość.
        </p>
      </div>
      {value.attachments.length > 0 && (
        <AttachmentList
          attachments={value.attachments}
          onRemove={
            disabled
              ? undefined
              : (index) =>
                  onChange({
                    ...value,
                    attachments: value.attachments.filter((_, i) => i !== index),
                  })
          }
        />
      )}
    </section>
  );
}

export function AttachmentList({
  attachments,
  onRemove,
}: {
  attachments: OwnWork["attachments"];
  onRemove?: (index: number) => void;
}) {
  return (
    <ul className={`own-work-attachments ${PRIVATE}`} aria-label="Dodane materiały">
      {attachments.map((item, index) => {
        const Icon = kindIcons[item.kind];
        return (
          <li key={`${index}-${item.name}`}>
            <Icon aria-hidden="true" />
            <span className="own-work-kind">{kindLabels[item.kind]}</span>
            {item.url ? (
              <a href={item.url} target="_blank" rel="noreferrer noopener">
                {item.name}
              </a>
            ) : (
              <span>{item.name}</span>
            )}
            {onRemove && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Usuń: ${item.name}`}
                onClick={() => onRemove(index)}
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The four rule answers shown instead of a score: described / missing, never a total. */
export function CriteriaList({ brief, questions }: { brief: Brief; questions?: boolean }) {
  return (
    <ul className="brief-criteria" aria-label="Co kandydat opisał">
      {briefCriteria.map((key) => (
        <li key={key} data-met={brief.criteria[key] || undefined}>
          <span>
            {criterionLabels[key]}: <strong>{brief.criteria[key] ? "opisane" : "brak"}</strong>
          </span>
          {questions && !brief.criteria[key] && (
            <span className="brief-question">Zapytaj: {criterionQuestions[key]}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

const ownPartLabel = "Co zrobił(a) sam(a)";

export function BriefSummary({ brief, questions }: { brief: Brief | null; questions?: boolean }) {
  if (!brief)
    return <p className="record-caption">Brief niedostępny dla tej aplikacji w scenariuszu.</p>;
  const rows = [
    ["Projekt", brief.project],
    [ownPartLabel, brief.ownPart ? `„${brief.ownPart}”` : ""],
    ["Efekt", brief.effect],
    ["Czego brakuje", brief.missing],
  ].filter(([, v]) => v);
  return (
    <div className="brief">
      <dl className="brief-rows">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={label === ownPartLabel ? PRIVATE : undefined}>{value}</dd>
          </div>
        ))}
      </dl>
      <CriteriaList brief={brief} questions={questions} />
    </div>
  );
}

/**
 * "Jasny opis własnej roli" badge. When the brief has simulated summaries of the attached
 * materials, the badge is a popover trigger: it opens on hover, keyboard focus + Enter/Space
 * and tap (touch has no hover). It adds what the card does not show: what is inside the files.
 */
export function ClearRoleBadge({ brief }: { brief: Brief }) {
  const label = (
    <>
      <Quote aria-hidden="true" />
      Jasny opis własnej roli
    </>
  );
  if (brief.materialsSummary.length === 0) return <span className="brief-badge">{label}</span>;
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={150}
        closeDelay={150}
        className="brief-badge brief-badge-trigger"
        aria-label="Jasny opis własnej roli: pokaż, co jest w materiałach"
      >
        {label}
        <Info aria-hidden="true" className="brief-badge-info" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="brief-summary-positioner"
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={12}
        >
          <Popover.Popup className="brief-summary-popup">
            <Popover.Title className="brief-summary-title">
              Co jest w materiałach (podsumowanie AI)
            </Popover.Title>
            <ul className={`brief-materials ${PRIVATE}`}>
              {brief.materialsSummary.map((item, index) => {
                const Icon = kindIcons[item.kind];
                return (
                  <li key={`${index}-${item.name}`}>
                    <span className="brief-material-name">
                      <Icon aria-hidden="true" />
                      {kindLabels[item.kind]}: {item.name}
                    </span>
                    <span className="brief-summary-text">{item.summary}</span>
                  </li>
                );
              })}
            </ul>
            <Popover.Description className="brief-summary-note">
              Symulacja scenariusza: prototyp nie otwiera plików. AI streszcza materiały, nie ocenia
              kandydata. Obejrzyj je przed rozmową.
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
