import { FahrplanPrintButton } from "@/components/garden/fahrplan-print-button";
import {
  FAHRPLAN_WATER,
  formatFahrplanDate,
  formatFahrplanNumber,
  type FahrplanPlantTimeline,
  type FahrplanReport,
} from "@/lib/fahrplan";

const locationLabels: Record<string, string> = {
  beet: "Beet",
  fruehbeet: "Frühbeet",
  topf: "Topf",
  anzuch: "Anzucht",
  anzucht: "Anzucht",
};

function formatArea(value: number, digits = 2) {
  return `${formatFahrplanNumber(value, digits)} m²`;
}

function formatShortDate(date: string) {
  return formatFahrplanDate(date).slice(0, 5);
}

function formatHarvest(plant: FahrplanPlantTimeline, short = true) {
  if (!plant.clippedHarvest) {
    return "Keine Erntezeit";
  }
  const format = short ? formatShortDate : formatFahrplanDate;
  return `${format(plant.clippedHarvest.start)}–${format(plant.clippedHarvest.end)}`;
}

function PageShell({
  number,
  position,
  title,
  subtitle,
  gardenName,
  year,
  referenceDate,
  children,
}: {
  number: number;
  position: string;
  title: string;
  subtitle?: string;
  gardenName: string;
  year: number;
  referenceDate: string;
  children: React.ReactNode;
}) {
  return (
    <section className="fahrplan-page" aria-label={`Fahrplan Blatt ${number}: ${title}`}>
      <header className="fahrplan-page-header">
        <span>GARTEN {gardenName.toLocaleUpperCase("de")} {year}</span>
        <span>BLATT {number} VON 4 · {position}</span>
      </header>
      <h2 className="fahrplan-page-title">{title}</h2>
      {subtitle && <p className="fahrplan-page-subtitle">{subtitle}</p>}
      <div className="fahrplan-page-content">{children}</div>
      <footer className="fahrplan-page-footer">
        <span>GARTEN {gardenName.toLocaleUpperCase("de")} {year} · BEET-FAHRPLAN</span>
        <span>STAND {formatFahrplanDate(referenceDate)}</span>
      </footer>
    </section>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="fahrplan-section-title">{children}</h3>;
}

function MonthAxis({ report }: { report: FahrplanReport }) {
  return (
    <div className="fahrplan-month-row" aria-hidden="true">
      <span />
      <div className="fahrplan-months">
        {report.occupiedMonthly.map((month) => <span key={month.month}>{month.label}</span>)}
      </div>
      <span />
    </div>
  );
}

function Gantt({ report, beds }: { report: FahrplanReport; beds: FahrplanReport["beds"] }) {
  return (
    <div className="fahrplan-gantt">
      <MonthAxis report={report} />
      {beds.map((bed) => (
        <div className="fahrplan-gantt-bed" key={bed.id}>
          <div className="fahrplan-gantt-bed-label">
            <strong>{bed.code}</strong>
            <span>{formatArea(bed.areaM2)}</span>
            <span>{bed.name.replace(/^B\d+\s*·\s*/, "")}</span>
          </div>
          {bed.plants.filter((plant) => plant.clippedOccupancy && plant.position).map((plant) => (
            <div className="fahrplan-plant-row" key={plant.id} data-plant-id={plant.id}>
              <span className="fahrplan-plant-name" title={plant.name}>
                {plant.startsBeforeYear && <span title="Beginn vor dem Fahrplanjahr">← </span>}
                {plant.status === "geplant" && <span title="Noch geplant">○ </span>}
                {plant.name}
              </span>
              <div className="fahrplan-track">
                {plant.growthPosition && plant.clippedGrowth && (
                  <span
                    className="fahrplan-bar fahrplan-growth-bar"
                    style={{
                      left: `${plant.growthPosition.left}%`,
                      width: `${Math.max(0.35, plant.growthPosition.width)}%`,
                      backgroundColor: plant.color,
                      opacity: 0.45,
                    }}
                    title={`Wachstum: ${formatFahrplanDate(plant.clippedGrowth.start)} bis ${formatFahrplanDate(plant.clippedGrowth.end)}`}
                  />
                )}
                {plant.harvestPosition && plant.clippedHarvest && (
                  <span
                    className="fahrplan-bar fahrplan-harvest-bar"
                    style={{
                      left: `${plant.harvestPosition.left}%`,
                      width: `${Math.max(0.35, plant.harvestPosition.width)}%`,
                      backgroundColor: plant.color,
                    }}
                    title={`Ernte: ${formatFahrplanDate(plant.clippedHarvest.start)} bis ${formatFahrplanDate(plant.clippedHarvest.end)}`}
                  />
                )}
                {plant.restPosition && plant.clippedRest && (
                  <span
                    className="fahrplan-bar fahrplan-rest-bar"
                    style={{
                      left: `${plant.restPosition.left}%`,
                      width: `${Math.max(0.35, plant.restPosition.width)}%`,
                      backgroundColor: plant.color,
                      opacity: 0.16,
                    }}
                    title={`Rest: ${formatFahrplanDate(plant.clippedRest.start)} bis ${formatFahrplanDate(plant.clippedRest.end)}`}
                  />
                )}
              </div>
              <span className="fahrplan-date">{formatHarvest(plant)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function CssBarChart({ title, data, color = "#173f35" }: { title: string; data: Array<{ label: string; count: number }>; color?: string }) {
  const maximum = Math.max(1, ...data.map((item) => item.count));
  return (
    <section className="fahrplan-section">
      <SectionTitle>{title}</SectionTitle>
      <div className="fahrplan-chart" role="img" aria-label={title}>
        {data.map((item) => (
          <div className="fahrplan-chart-column" key={item.label}>
            <span className="fahrplan-chart-value">{item.count}</span>
            <div className="fahrplan-chart-bar-space">
              <div className="fahrplan-chart-bar" style={{ height: `${(item.count / maximum) * 100}%`, backgroundColor: color }} />
            </div>
            <span className="fahrplan-chart-label">{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function OutsideTable({ plants }: { plants: FahrplanReport["outsidePlants"] }) {
  return (
    <table className="fahrplan-table fahrplan-table-compact">
      <thead><tr><th>Kultur</th><th>Ort</th><th>Ab</th><th>Ernte</th></tr></thead>
      <tbody>
        {plants.map((plant) => (
          <tr key={plant.id}>
            <td>{plant.name}</td>
            <td>{locationLabels[plant.locationType ?? ""] ?? "Kein Platz"}</td>
            <td>{formatShortDate(plant.planted)}</td>
            <td>{formatHarvest(plant)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BedProfileTable({ beds }: { beds: FahrplanReport["beds"] }) {
  return (
    <table className="fahrplan-table fahrplan-table-compact">
      <thead><tr><th>Beet</th><th>Fläche</th><th>Pfl.</th><th>Sonne</th><th>Kulturen</th><th>Ernte</th></tr></thead>
      <tbody>
        {beds.map((bed) => {
          const families = [...new Set(bed.plants.map((plant) => plant.family))].join(", ");
          return (
            <tr key={bed.id}>
              <td><strong>{bed.code}</strong></td>
              <td>{formatArea(bed.areaM2)}</td>
              <td>{bed.plants.length}</td>
              <td>{bed.sunExposure ?? "–"}</td>
              <td>{families || "–"}</td>
              <td>{bed.harvestWindow ? `${formatShortDate(bed.harvestWindow.start)}–${formatShortDate(bed.harvestWindow.end)}` : "–"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function FahrplanPoster({
  report,
  garden,
  referenceDate,
}: {
  report: FahrplanReport;
  garden: { name: string; locationLabel: string | null; locationLat: number | null; locationLon: number | null };
  referenceDate: string;
}) {
  const { summary } = report;
  const coordinates = typeof garden.locationLat === "number" && typeof garden.locationLon === "number"
    ? `${formatFahrplanNumber(Math.abs(garden.locationLat), 4)} ${garden.locationLat >= 0 ? "N" : "S"} ${formatFahrplanNumber(Math.abs(garden.locationLon), 4)} ${garden.locationLon >= 0 ? "O" : "W"}`
    : "Kein Standort gespeichert";
  const location = `${garden.locationLabel ?? garden.name} · ${coordinates}`;
  const firstBeds = report.beds.slice(0, 8);
  const secondBeds = report.beds.slice(8);
  const outsideFirst = report.outsidePlants.slice(0, Math.ceil(report.outsidePlants.length / 2));
  const outsideSecond = report.outsidePlants.slice(Math.ceil(report.outsidePlants.length / 2));
  const profileFirst = report.beds.slice(0, 8);
  const profileSecond = report.beds.slice(8);

  return (
    <>
      <div className="fahrplan-toolbar">
        <form className="fahrplan-year-form" method="get">
          <label htmlFor="fahrplan-year">Fahrplanjahr</label>
          <select id="fahrplan-year" name="jahr" defaultValue={report.year.year}>
            {Array.from({ length: 7 }, (_, index) => report.year.year - 3 + index).map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <button type="submit">Jahr laden</button>
        </form>
        <FahrplanPrintButton />
      </div>
      <p className="fahrplan-print-hint">Zum Kleben als A2-Poster: <strong>100 % drucken</strong>, keine Seitenanpassung, A4 hochkant. Die Blätter erscheinen in Klebereihenfolge.</p>

      <main className="fahrplan-poster">
        <PageShell number={1} position="OBEN LINKS" title={`Der Beet-Fahrplan ${report.year.year}`} subtitle={location} gardenName={garden.name} year={report.year.year} referenceDate={referenceDate}>
          <p className="fahrplan-intro">Garten „{garden.name}“, {formatArea(summary.totalArea, 1)} Beetfläche auf {summary.bedCount} Beeten. Dieses Blatt zeigt nicht den Grundriss, sondern die Zeit: Wachstum, Kulturen, Ernte und Restzeit.</p>
          <div className="fahrplan-kpis">
            <div><strong>{summary.bedCount}</strong><span>BEETE</span><small>{formatArea(summary.totalArea)}</small></div>
            <div><strong>{summary.plantCount}</strong><span>PFLANZEN</span><small>{summary.inBeds} im Beet · {summary.outside} außerhalb</small></div>
            <div><strong>{summary.peakCount}/{summary.bedCount}</strong><span>BELEGT IM SPITZENMONAT</span><small>{summary.peakMonth}</small></div>
            <div><strong>Ø {summary.averageDaysWithoutCulture}</strong><span>TAGE OHNE KULTUR</span><small>je Beet · {summary.daysWithoutCulture} gesamt</small></div>
            <div><strong>{summary.summerGapDays}</strong><span>SOMMERTAGE FREI</span><small>01.05.–30.09.</small></div>
            <div><strong>{summary.reminderCount}</strong><span>TERMINE</span><small>im Jahr {report.year.year}</small></div>
          </div>

          <section className="fahrplan-section">
            <SectionTitle>Legende</SectionTitle>
            <div className="fahrplan-legend">
              {report.categoryLegend.map((item) => <span key={item.family}><i style={{ backgroundColor: item.color }} />{item.family}</span>)}
              <span><i className="fahrplan-legend-growth" />Wachstum</span>
              <span><i className="fahrplan-legend-full" />Erntezeit</span>
              <span><i className="fahrplan-legend-rest" />Rest</span>
              <span>← Beginn vor {report.year.year}</span>
              <span>○ noch „geplant“</span>
            </div>
          </section>

          <section className="fahrplan-section">
            <SectionTitle>Belegung Beet für Beet · B1 bis B8</SectionTitle>
            <Gantt report={report} beds={firstBeds} />
          </section>

          <section className="fahrplan-section">
            <SectionTitle>Berechnete Hinweise</SectionTitle>
            <div className="fahrplan-hints">
              {report.hints.map((hint) => <p className="fahrplan-note" key={hint}>{hint}</p>)}
            </div>
          </section>

          <section className="fahrplan-section">
            <SectionTitle>Schon im Boden · Winter {report.year.year - 1}/{String(report.year.year).slice(2)}</SectionTitle>
            <div className="fahrplan-soil-grid">
              {report.alreadyInSoil.map((plant) => (
                <p key={plant.id}><strong>{plant.name} · {plant.bedCode}</strong><br />seit {formatFahrplanDate(plant.planted)}, Ernte {formatHarvest(plant, false)}</p>
              ))}
            </div>
          </section>
        </PageShell>

        <PageShell number={2} position="OBEN RECHTS" title="Beete 9 bis 15, dazu Murmel" subtitle="Belegung fortgesetzt, Pflanzen außerhalb der Beete und Monatsübersichten" gardenName={garden.name} year={report.year.year} referenceDate={referenceDate}>
          <section className="fahrplan-section">
            <Gantt report={report} beds={secondBeds} />
          </section>
          <section className="fahrplan-section">
            <SectionTitle>Außerhalb der Beete · {report.outsidePlants.length} Pflanzen im Fahrplanjahr</SectionTitle>
            <div className="fahrplan-two-col">
              <OutsideTable plants={outsideFirst} />
              <OutsideTable plants={outsideSecond} />
            </div>
          </section>
          <div className="fahrplan-two-col">
            <CssBarChart title="Belegte Beete pro Monat" data={report.occupiedMonthly} />
            <CssBarChart title="Termine pro Monat" data={report.reminderMonthly} color="#B23A2E" />
          </div>
        </PageShell>

        <PageShell number={3} position="UNTEN LINKS" title="Wann was passiert" subtitle="Voranzucht, Direktsaat, Erntefenster und Termine mit hoher Priorität" gardenName={garden.name} year={report.year.year} referenceDate={referenceDate}>
          <section className="fahrplan-section">
            <SectionTitle>Voranzucht · rückwärts vom Auspflanztermin</SectionTitle>
            <table className="fahrplan-table fahrplan-table-compact">
              <thead><tr><th>Kultur</th><th>Vorziehen</th><th>Ins Beet</th><th>Vorlauf</th><th>Notiz</th></tr></thead>
              <tbody>
                {report.preSowing.map((row) => (
                  <tr key={row.id}>
                    <td>{row.culture}</td>
                    <td>{formatShortDate(row.preSowingDate)}</td>
                    <td>{formatShortDate(row.plantingDate)}</td>
                    <td>{row.weeks} Wochen</td>
                    <td>{row.note || row.plantingTitle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="fahrplan-two-col">
            <section className="fahrplan-section">
              <SectionTitle>Direktsaat · ohne Voranzucht</SectionTitle>
              <table className="fahrplan-table fahrplan-table-compact">
                <thead><tr><th>Termin</th><th>Was und wo</th></tr></thead>
                <tbody>{report.directSowing.map((reminder) => <tr key={reminder.id}><td>{formatShortDate(reminder.date)}</td><td>{reminder.title}</td></tr>)}</tbody>
              </table>
            </section>
            <section className="fahrplan-section">
              <SectionTitle>Hohe Priorität</SectionTitle>
              <table className="fahrplan-table fahrplan-table-compact">
                <thead><tr><th>Datum</th><th>Was</th></tr></thead>
                <tbody>{report.highPriorityReminders.map((reminder) => <tr key={reminder.id}><td>{formatFahrplanDate(reminder.date)}</td><td>{reminder.title}{reminder.done ? " ✓" : ""}</td></tr>)}</tbody>
              </table>
            </section>
          </div>

          <section className="fahrplan-section">
            <SectionTitle>Erntefenster nach Kulturfamilie</SectionTitle>
            <table className="fahrplan-matrix">
              <thead><tr><th>Kultur</th>{report.occupiedMonthly.map((month) => <th key={month.month}>{month.label}</th>)}</tr></thead>
              <tbody>
                {report.harvestFamilies.map((family) => (
                  <tr key={family.family}>
                    <td>{family.family}</td>
                    {family.months.map((active, index) => <td key={index} style={{ backgroundColor: active ? family.color : undefined }}><span className="fahrplan-sr-only">{active ? "Ernte" : "Keine Ernte"}</span></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </PageShell>

        <PageShell number={4} position="UNTEN RECHTS" title="Wo es eng wird" subtitle="Wasser, Leerläufe, offene Punkte und Beet-Steckbrief" gardenName={garden.name} year={report.year.year} referenceDate={referenceDate}>
          <section className="fahrplan-section">
            <SectionTitle>Wasser · {formatFahrplanNumber(FAHRPLAN_WATER.vorratLiter, 0)} Liter Vorrat</SectionTitle>
            <div className="fahrplan-water">
              <div><strong>{formatFahrplanNumber(FAHRPLAN_WATER.vorratLiter, 0)} l</strong><span>Vorrat aus Tonnen und Zisterne</span></div>
              <div><strong>{formatFahrplanNumber(FAHRPLAN_WATER.dachflaecheM2, 0)} m²</strong><span>Dachfläche · bis {FAHRPLAN_WATER.kanisterWocheLiter} l/Woche in Kanistern</span></div>
              <div><strong>{FAHRPLAN_WATER.bedarfWocheLiter[0]}–{FAHRPLAN_WATER.bedarfWocheLiter[1]} l</strong><span>pro Woche normal · {FAHRPLAN_WATER.reichweiteNormalWochen[0]}–{FAHRPLAN_WATER.reichweiteNormalWochen[1]} Wochen</span></div>
              <div><strong>{FAHRPLAN_WATER.bedarfWocheHeissLiter[0]}–{FAHRPLAN_WATER.bedarfWocheHeissLiter[1]} l</strong><span>in heißen Wochen · etwa {FAHRPLAN_WATER.reichweiteHitzeWochen} Wochen</span></div>
            </div>
            <p className="fahrplan-note">Technik: Timer-Tropfer für {FAHRPLAN_WATER.tropfer}. {FAHRPLAN_WATER.ollas} Ollas ({FAHRPLAN_WATER.ollaVerteilung}), {FAHRPLAN_WATER.besucheProWoche} Besuche pro Woche. Reichweite gerechnet ohne Regen.</p>
          </section>

          <div className="fahrplan-two-col">
            <section className="fahrplan-section">
              <SectionTitle>Größte Leerläufe · mehr als 14 Tage</SectionTitle>
              <table className="fahrplan-table fahrplan-table-compact">
                <thead><tr><th>Beet</th><th>Zeitraum</th><th>Tage</th></tr></thead>
                <tbody>{report.gaps.slice(0, 9).map((gap) => <tr key={`${gap.bedId}-${gap.start}`}><td><strong>{gap.bedCode}</strong></td><td>{formatShortDate(gap.start)}–{formatShortDate(gap.end)}</td><td>{gap.days}</td></tr>)}</tbody>
              </table>
              <p className="fahrplan-note">Zusammen {summary.daysWithoutCulture} Tage, Ø {summary.averageDaysWithoutCulture} je Beet. Zwischen 01.05. und 30.09. sind es {summary.summerGapDays} Tage.</p>
            </section>

            <section className="fahrplan-section">
              <SectionTitle>Offene Punkte · Stand {formatFahrplanDate(referenceDate)}</SectionTitle>
              <ol className="fahrplan-open-list">
                <li><strong>{report.openPoints.planned.length} Pflanzen auf „geplant“:</strong> {report.openPoints.planned.map((plant) => plant.name).join(", ") || "Keine"}</li>
                <li><strong>Ohne Beet und ohne Standorttyp:</strong> {report.openPoints.unassigned.map((plant) => plant.name).join(", ") || "Keine"}</li>
                <li><strong>Geplant, aber Pflanzdatum in der Vergangenheit:</strong> {report.openPoints.overdue.map((plant) => plant.name).join(", ") || "Keine"}</li>
                <li><strong>Ohne vollständiges Erntefenster:</strong> {report.openPoints.missingHarvest.length} Pflanzen{report.openPoints.missingHarvest.length > 0 ? `: ${report.openPoints.missingHarvest.slice(0, 6).map((plant) => plant.name).join(", ")}${report.openPoints.missingHarvest.length > 6 ? " …" : ""}` : ""}</li>
              </ol>
            </section>
          </div>

          <section className="fahrplan-section">
            <SectionTitle>Beet-Steckbrief · Größe, Lage, Kulturen und Erntefenster</SectionTitle>
            <div className="fahrplan-two-col">
              <BedProfileTable beds={profileFirst} />
              <BedProfileTable beds={profileSecond} />
            </div>
            <p className="fahrplan-note">Summe der Beetflächen: <strong>{formatArea(summary.totalArea)}</strong></p>
          </section>
        </PageShell>
      </main>
    </>
  );
}
