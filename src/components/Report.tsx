import { useEffect } from 'react'
import { formatLong, parseYearMonth } from '../engine/dates.ts'
import { formatMoney, formatMonthsShortened, formatRatio } from '../engine/format.ts'
import type {
  CalculationResult,
  LumpSumInput,
  MonthRow,
  RecurringWindowInput,
  StrategyInput,
  ValidationResult,
} from '../types.ts'
import './Report.css'

interface ReportProps {
  strategyName: string
  generatedAt: Date
  annualRatePercent: string
  strategy: StrategyInput
  validation: ValidationResult
  result: CalculationResult
  onBack: () => void
  onPrint: () => void
}

interface PlanItem {
  sort: number
  text: string
}

function moneyLabel(value: string): string {
  const n = Number(value.replace(/[$,\s]/g, ''))
  return Number.isFinite(n) ? formatMoney(n) : value.trim()
}

function dateLabel(value: string): string {
  const parsed = parseYearMonth(value)
  return parsed ? formatLong(parsed) : value.trim()
}

function sortKey(value: string): number {
  const parsed = parseYearMonth(value)
  return parsed ? parsed.year * 12 + parsed.month : Number.MAX_SAFE_INTEGER
}

function isBlankRecurring(window: RecurringWindowInput): boolean {
  return (
    window.start.trim() === '' &&
    window.end.trim() === '' &&
    window.extraAmount.trim() === '' &&
    window.targetPrincipal.trim() === ''
  )
}

function isBlankLump(lump: LumpSumInput): boolean {
  return lump.month.trim() === '' && lump.amount.trim() === ''
}

function planItems(strategy: StrategyInput, validation: ValidationResult): {
  items: PlanItem[]
  omitted: number
} {
  const recurringErrors = new Set(validation.recurringErrors.map((entry) => entry.id))
  const lumpErrors = new Set(validation.lumpErrors.map((entry) => entry.id))
  const items: PlanItem[] = []
  let omitted = 0

  for (const window of strategy.recurring) {
    if (isBlankRecurring(window)) continue
    if (recurringErrors.has(window.id)) {
      omitted += 1
      continue
    }
    const range = `${dateLabel(window.start)}–${dateLabel(window.end)}`
    items.push({
      sort: sortKey(window.start),
      text:
        window.mode === 'goal'
          ? `Principal target ${moneyLabel(window.targetPrincipal)} each month, ${range}`
          : `Extra ${moneyLabel(window.extraAmount)} each month, ${range}`,
    })
  }

  for (const lump of strategy.lumps) {
    if (isBlankLump(lump)) continue
    if (lumpErrors.has(lump.id)) {
      omitted += 1
      continue
    }
    items.push({
      sort: sortKey(lump.month),
      text: `Lump sum ${moneyLabel(lump.amount)} in ${dateLabel(lump.month)}`,
    })
  }

  items.sort((a, b) => a.sort - b.sort)
  return { items, omitted }
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function Schedule({ rows }: { rows: MonthRow[] }) {
  return (
    <div className="report-table-wrap">
      <table>
        <caption className="sr-only">Month-by-month amortization schedule</caption>
        <thead>
          <tr>
            <th>Date</th>
            <th>Beginning balance</th>
            <th>Scheduled payment</th>
            <th>P&I</th>
            <th>Escrow</th>
            <th>Extra payment</th>
            <th>Total payment</th>
            <th>Interest</th>
            <th>Principal</th>
            <th>Ending balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slashDate} data-extra={row.extraPayment > 0 ? 'true' : undefined}>
              <td>{row.slashDate}</td>
              <td>{formatMoney(row.beginningBalance)}</td>
              <td>{formatMoney(row.scheduledPayment)}</td>
              <td>{formatMoney(row.scheduledPi)}</td>
              <td>{formatMoney(row.escrow)}</td>
              <td>{formatMoney(row.extraPayment)}</td>
              <td>{formatMoney(row.totalPayment)}</td>
              <td>{formatMoney(row.interest)}</td>
              <td>{formatMoney(row.principal)}</td>
              <td>{formatMoney(row.endingBalance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Report({
  strategyName,
  generatedAt,
  annualRatePercent,
  strategy,
  validation,
  result,
  onBack,
  onPrint,
}: ReportProps) {
  const name = strategyName.trim() || 'Strategy'
  const generated = generatedAt.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const opening = result.baseline[0]
  const plan = planItems(strategy, validation)
  const rows = result.modified.length > 0 ? result.modified : result.baseline
  const planned = result.modified.length > 0

  useEffect(() => {
    const previous = document.title
    document.title = `${name} mortgage paydown report`
    return () => {
      document.title = previous
    }
  }, [name])

  return (
    <article className="report">
      <div className="report-toolbar">
        <button type="button" className="text-btn" onClick={onBack}>
          Back
        </button>
        <button type="button" className="ghost-btn" onClick={onPrint}>
          Print
        </button>
      </div>
      <div className="report-sheet">
        <header>
          <p className="eyebrow">Mortgage paydown report</p>
          <h1>{name}</h1>
          <p className="report-date">Generated {generated}</p>
        </header>

        <section aria-labelledby="report-loan-heading">
          <h2 id="report-loan-heading">Loan</h2>
          <dl className="fact-grid">
            <Fact label="Current balance" value={opening ? formatMoney(opening.beginningBalance) : '—'} />
            <Fact label="Annual interest rate" value={`${annualRatePercent.trim()}%`} />
            <Fact label="Next payment" value={opening?.dateLabel ?? '—'} />
            <Fact
              label="Scheduled payment"
              value={opening ? formatMoney(opening.scheduledPayment) : '—'}
            />
            <Fact label="Escrow" value={opening ? formatMoney(opening.escrow) : '—'} />
            <Fact label="P&I" value={opening ? formatMoney(opening.scheduledPi) : '—'} />
          </dl>
        </section>

        <section aria-labelledby="report-plan-heading">
          <h2 id="report-plan-heading">Paydown plan</h2>
          {plan.items.length > 0 ? (
            <ul className="plan-lines">
              {plan.items.map((item, index) => (
                <li key={`${item.sort}-${index}`}>{item.text}</li>
              ))}
            </ul>
          ) : (
            <p className="report-note">No extra principal.</p>
          )}
          {plan.omitted > 0 ? (
            <p className="report-note">
              {plan.omitted === 1
                ? '1 unfinished entry left out.'
                : `${plan.omitted} unfinished entries left out.`}
            </p>
          ) : null}
        </section>

        <section aria-labelledby="report-results-heading">
          <h2 id="report-results-heading">Results</h2>
          <dl className="fact-grid">
            <Fact label="Payments left" value={String(result.remainingMonths)} />
            <Fact
              label="Payoff with scheduled payments only"
              value={result.baselinePayoff ? formatLong(result.baselinePayoff) : '—'}
            />
            <Fact label="Interest left if no extras" value={formatMoney(result.remainingInterest)} />
            {planned ? (
              <>
                <Fact
                  label="Payoff with this plan"
                  value={result.modifiedPayoff ? formatLong(result.modifiedPayoff) : '—'}
                />
                <Fact label="Time saved" value={formatMonthsShortened(result.monthsShortened)} />
                <Fact label="Interest saved" value={formatMoney(result.interestSaved)} />
                <Fact label="Extra principal" value={formatMoney(result.totalExtraPrincipal)} />
                <Fact
                  label="Interest saved per extra dollar"
                  value={
                    result.returnPerDollar === null
                      ? '—'
                      : `${formatRatio(result.returnPerDollar)}`
                  }
                />
              </>
            ) : null}
          </dl>
        </section>

        <section aria-labelledby="report-schedule-heading">
          <h2 id="report-schedule-heading">Amortization schedule</h2>
          <p className="report-note">{planned ? 'This plan.' : 'Scheduled payments only.'}</p>
          <Schedule rows={rows} />
        </section>

        <p className="report-footer">
          Projection from the amounts entered. Escrow is drafted each month and is not applied to principal.
        </p>
      </div>
    </article>
  )
}
