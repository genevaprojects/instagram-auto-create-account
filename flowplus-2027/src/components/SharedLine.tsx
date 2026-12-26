'use client'

import { useState } from 'react'
import { MovementLine } from './movement/MovementLine'
import { useUi } from './providers'

export function SharedLine({ scores }: { scores: number[] }) {
  const { t } = useUi()
  const [at, setAt] = useState(scores.indexOf(Math.max(...scores)))
  return (
    <div className="mt-8">
      <MovementLine scores={scores} height="h-[250px]" ticks={t.months} selected={at} onSelect={setAt} delay={600}
        label={t.reading.chartLabel} valueText={(k) => `${t.monthsLong[k]}, ${scores[k]}`} />
    </div>
  )
}
