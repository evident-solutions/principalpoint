import { ExtraPlans } from './ExtraPlans.tsx'
import type { StrategyColumn, StrategyInput, ValidationResult } from '../types.ts'

interface StrategiesProps {
  strategies: StrategyInput[]
  columns: StrategyColumn[]
  activeStrategyId: string
  onSelect: (id: string) => void
  onRename: (id: string, name: string) => void
  onAdd: () => void
  onDuplicate: (id: string) => void
  onRemove: (id: string) => void
  onChangePlan: (
    id: string,
    patch: Partial<Pick<StrategyInput, 'recurring' | 'lumps'>>,
  ) => void
}

const blankValidation: ValidationResult = {
  loanErrors: {},
  recurringErrors: [],
  lumpErrors: [],
  loanOk: false,
  extrasOk: false,
  ok: false,
}

export function Strategies({
  strategies,
  columns,
  activeStrategyId,
  onSelect,
  onRename,
  onAdd,
  onDuplicate,
  onRemove,
  onChangePlan,
}: StrategiesProps) {
  return (
    <section className="panel" aria-labelledby="strategies-heading">
      <div className="panel-header">
        <h2 id="strategies-heading">Strategies</h2>
        <p>
          Same loan, different prepayments. Recurring payments and lump sums are edited on the
          strategy they belong to.
          {strategies.length > 1
            ? ' The chart and schedule follow the strategy marked Details shown.'
            : ''}
        </p>
      </div>
      <div className="card-list" role="list">
        {strategies.map((strategy) => {
          const selected = strategy.id === activeStrategyId
          const column = columns.find((entry) => entry.id === strategy.id)
          return (
            <article
              className={selected ? 'plan-card strategy-card is-selected' : 'plan-card strategy-card'}
              key={strategy.id}
              role="listitem"
              onFocus={() => {
                if (!selected) onSelect(strategy.id)
              }}
            >
              <div className="strategy-head">
                <input
                  aria-label="Strategy name"
                  value={strategy.name}
                  onChange={(event) => onRename(strategy.id, event.target.value)}
                />
                <div className="strategy-actions">
                  {strategies.length > 1 ? (
                    selected ? (
                      <span className="strategy-status">Details shown</span>
                    ) : (
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => onSelect(strategy.id)}
                      >
                        Show details
                      </button>
                    )
                  ) : null}
                  <button type="button" className="text-btn" onClick={() => onDuplicate(strategy.id)}>
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    disabled={strategies.length < 2}
                    onClick={() => onRemove(strategy.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <ExtraPlans
                idPrefix={strategy.id}
                recurring={strategy.recurring}
                lumps={strategy.lumps}
                validation={column?.validation ?? blankValidation}
                result={column?.result ?? null}
                onChange={(patch) => onChangePlan(strategy.id, patch)}
              />
            </article>
          )
        })}
      </div>
      <button type="button" className="ghost-btn" onClick={onAdd}>
        Add strategy
      </button>
    </section>
  )
}
