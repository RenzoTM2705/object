/** Pista visual de un interruptor; va tras un `input.peer` con role="switch". */
export function SwitchTrack({ on, className = '' }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative h-4 w-7 shrink-0 rounded-pieza border-[1.5px] border-control transition-colors peer-checked:border-cobalto peer-checked:bg-cobalto peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalto ${className}`}
    >
      <span
        className={[
          'absolute top-[1.5px] size-2.5 rounded-[1px] transition-[left,background-color] motion-reduce:transition-none',
          on ? 'left-[13px] bg-papel' : 'left-[1.5px] bg-control',
        ].join(' ')}
      />
    </span>
  )
}
