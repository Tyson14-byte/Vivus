import { BrandMark } from "@/components/site/Brand";
import { CASE_COPY } from "@/lib/case/copy";
import { formatCaseDate } from "@/lib/case/format";
import { buildTimeline, statusSummary } from "@/lib/case/rules";
import {
  buildApplication,
  checklistNote,
  enclosureSuggestions,
} from "@/lib/case/template";
import {
  logModeLabel,
  logOutcomeLabel,
  pensionTypeLabel,
  type CaseState,
} from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";
import { HELPLINES } from "@/lib/site";

/**
 * Hidden on screen; shown only from the browser's print dialog via
 * `html[data-print="application" | "family"]` set by CaseApp.
 */
export function PrintSheet({ state, lang = "hi" }: { state: CaseState; lang?: Lang }) {
  const copy = CASE_COPY[lang].print;
  const app = buildApplication(state, new Date(), lang);
  const summary = statusSummary(state, new Date(), lang);
  const timeline = buildTimeline(state, lang);
  const submission = state.submission;
  const enclosures = enclosureSuggestions(lang);
  const helplineNumbers = HELPLINES.map((h) => h.number).join(" · ");
  const noRef = submission ? submission.hasRef || !submission.refNumber : false;
  const scheme = pensionTypeLabel(state.fields.pensionType, lang);

  return (
    <div className="print-root" aria-hidden="true">
      {/* ---------------- Application letter (A4) ---------------- */}
      <div className="print-panel print-panel--application">
        <article className="print-page print-letter">
          <header className="print-letter-head">
            <div className="print-letter-brand">
              <BrandMark size={34} lang={lang} />
              <div>
                <strong>{copy.appTitle}</strong>
                <span>{copy.appSub}</span>
              </div>
            </div>
            <div className="print-letter-meta">
              {copy.caseNo} <strong>{state.caseNumber}</strong>
            </div>
          </header>

          {state.isSample ? <p className="print-sample-tag">{copy.sampleTagLetter}</p> : null}

          <div className="print-letter-body">
            <p className="a4-to">
              <span>{copy.to}</span>
              {app.addressee.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>

            <p className="a4-subject">
              <strong>{copy.subject}</strong> {app.subject}
            </p>

            <p className="a4-salutation">{app.salutation}</p>

            {app.paragraphs.map((p) => (
              <p className="a4-para" key={p}>
                {p}
              </p>
            ))}

            <p className="a4-para">{app.requestLine}</p>

            <div className="a4-sign">
              <div className="a4-sign-block">
                <p>{app.closing}</p>
                <p className="a4-sign-line">{app.signatureLine}</p>
                <p className="a4-sign-name">{app.signatureName}</p>
                <p>{app.place}</p>
                <p>{app.dateLabel}</p>
              </div>
            </div>

            <div className="a4-enclosures">
              <p className="a4-enclosures-title">{copy.enclosures}</p>
              <ol>
                {app.enclosures.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ol>
            </div>

            <p className="a4-footnote">{app.footnote}</p>
          </div>
        </article>

        <article className="print-page print-guide">
          <header className="print-guide-head">
            <h2>{copy.guideTitle}</h2>
            <span>{copy.guideMeta(state.caseNumber, app.signatureName, state.fields.pppId)}</span>
          </header>

          <section className="print-guide-section">
            <h3>{copy.checklistTitle}</h3>
            <p className="print-guide-note">
              {checklistNote(lang)} {CASE_COPY[lang].application.checklistFoot}
            </p>
            <ul className="print-check-list">
              {enclosures.map((item) => (
                <li key={item}>
                  <span className="print-check-box" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
              <li>
                <span className="print-check-box" aria-hidden="true" />
                <span>{copy.extraItem}</span>
              </li>
            </ul>
          </section>

          <section className="print-guide-section print-guide-cols">
            <div>
              <h3>{copy.submitInfoTitle}</h3>
              <dl className="print-kv">
                <div>
                  <dt>{copy.date}</dt>
                  <dd>{submission ? formatCaseDate(submission.date, lang) : "________________"}</dd>
                </div>
                <div>
                  <dt>{copy.office}</dt>
                  <dd>{submission?.office || "____________________________"}</dd>
                </div>
                <div>
                  <dt>{copy.ref}</dt>
                  <dd>
                    {submission
                      ? noRef
                        ? CASE_COPY[lang].track.seeReceipt
                        : submission.refNumber
                      : "________________"}
                  </dd>
                </div>
                <div>
                  <dt>{copy.nextReminder}</dt>
                  <dd>{formatCaseDate(state.followUpDate, lang)}</dd>
                </div>
              </dl>
            </div>
            <div>
              <h3>{copy.statusTitle}</h3>
              <p className="print-guide-status">
                <strong>{summary.heading}</strong>
                {summary.nextStep}
              </p>
              <h3 className="print-guide-sub">{copy.journey}</h3>
              <ul className="print-timeline">
                {timeline.map((node) => (
                  <li key={node.key} className={`is-${node.state}`}>
                    <span className="print-timeline-mark" aria-hidden="true" />
                    <strong>{node.label}</strong>
                    <small>{node.hint}</small>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {state.logs.length > 0 ? (
            <section className="print-guide-section">
              <h3>{copy.logsTitle(state.logs.length)}</h3>
              <table className="print-log-table">
                <thead>
                  <tr>
                    <th>{copy.thDate}</th>
                    <th>{copy.thMode}</th>
                    <th>{copy.thOutcome}</th>
                    <th>{copy.thNote}</th>
                    <th>{copy.thNext}</th>
                  </tr>
                </thead>
                <tbody>
                  {state.logs.map((log) => (
                    <tr key={log.id}>
                      <td>{formatCaseDate(log.date, lang)}</td>
                      <td>{logModeLabel(log.mode, lang)}</td>
                      <td>{logOutcomeLabel(log.outcome, lang)}</td>
                      <td>{log.note || "—"}</td>
                      <td>{log.nextFollowUp ? formatCaseDate(log.nextFollowUp, lang) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          <footer className="print-guide-foot">
            <p>
              <strong>{copy.guideFootStrong}</strong>
              {copy.guideFootBody}
            </p>
            <p>{copy.helpline(helplineNumbers)}</p>
          </footer>
        </article>
      </div>

      {/* ---------------- Family slip + wallet cards ---------------- */}
      <div className="print-panel print-panel--family">
        <article className="print-page print-slip-page">
          <header className="print-letter-head">
            <div className="print-letter-brand">
              <BrandMark size={34} lang={lang} />
              <div>
                <strong>{copy.slipTitle}</strong>
                <span>{copy.slipSub}</span>
              </div>
            </div>
            <div className="print-letter-meta">
              {copy.caseNo} <strong>{state.caseNumber}</strong>
            </div>
          </header>

          {state.isSample ? <p className="print-sample-tag">{copy.sampleTagSlip}</p> : null}

          <section className="print-slip">
            <div className="print-slip-top">
              <div>
                <span className="print-slip-kicker">{copy.slipKicker}</span>
                <p className="print-slip-name">{app.signatureName}</p>
                <p className="print-slip-sub">
                  {copy.slipGuardian} {state.fields.guardianName} · {state.fields.village},{" "}
                  {state.fields.district}
                </p>
                <p className="print-slip-sub">
                  {copy.slipPpp} <strong>{state.fields.pppId}</strong> · {scheme}
                </p>
              </div>
              <div className="print-slip-stamp">
                <span>{copy.slipStatus}</span>
                <strong>{summary.heading}</strong>
              </div>
            </div>

            <p className="print-slip-flag">{copy.slipFlag}</p>

            <div className="print-slip-grid">
              <div>
                <span>{copy.slipOffice}</span>
                <strong>{submission?.office || copy.slipNotSet}</strong>
              </div>
              <div>
                <span>{copy.slipDate}</span>
                <strong>
                  {submission ? formatCaseDate(submission.date, lang) : "________________"}
                </strong>
              </div>
              <div>
                <span>{copy.ref}</span>
                <strong>
                  {submission
                    ? noRef
                      ? CASE_COPY[lang].track.seeReceipt
                      : submission.refNumber
                    : "________________"}
                </strong>
              </div>
              <div className="print-slip-grid-accent">
                <span>{copy.slipNextAsk}</span>
                <strong>{formatCaseDate(state.followUpDate, lang)}</strong>
              </div>
            </div>

            <div className="print-slip-next">
              <span>{copy.slipNext}</span>
              <p>{summary.nextStep}</p>
            </div>

            <p className="print-slip-small">{copy.slipSmall(helplineNumbers)}</p>
          </section>

          <section className="print-wallet">
            <h3 className="print-wallet-title">{copy.walletTitle}</h3>
            <div className="print-wallet-row">
              <div className="print-wallet-card">
                <div className="print-wallet-head">
                  <BrandMark size={26} lang={lang} />
                  <span>{copy.walletCard}</span>
                  <small>{copy.walletCase(state.caseNumber)}</small>
                </div>
                <p className="print-wallet-name">{app.signatureName}</p>
                <p className="print-wallet-line">
                  {copy.slipPpp} <strong>{state.fields.pppId}</strong>
                </p>
                <p className="print-wallet-line">
                  {scheme} · {state.fields.village}, {state.fields.district}
                </p>
                <p className="print-wallet-note">{copy.walletNote}</p>
              </div>

              <div className="print-wallet-card print-wallet-card--back">
                <div className="print-wallet-head">
                  <span>{copy.walletBackHead}</span>
                </div>
                <dl className="print-wallet-dl">
                  <div>
                    <dt>{copy.office}</dt>
                    <dd>{submission?.office || "____________________________"}</dd>
                  </div>
                  <div>
                    <dt>{copy.ref}</dt>
                    <dd>
                      {submission
                        ? noRef
                          ? CASE_COPY[lang].track.seeReceipt
                          : submission.refNumber
                        : "________________"}
                    </dd>
                  </div>
                  <div>
                    <dt>{copy.thNext}</dt>
                    <dd>{formatCaseDate(state.followUpDate, lang)}</dd>
                  </div>
                </dl>
                <p className="print-wallet-note">{copy.walletNote2}</p>
                <p className="print-wallet-help">{copy.walletHelp(helplineNumbers)}</p>
              </div>
            </div>
            <p className="print-wallet-foot">{copy.walletFoot}</p>
          </section>
        </article>
      </div>
    </div>
  );
}
