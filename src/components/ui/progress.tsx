"use client"

import * as React from "react"
import { cn } from "cn"

type ProgressProps = Omit<React.ComponentProps<"div">, "children"> & {
  steps: readonly string[]
  /** Zero-based index of the active step */
  currentStep: number
}

const fade =
  "pointer-events-none absolute inset-y-0 w-12 from-white to-transparent transition-opacity motion-reduce:transition-none"

function Progress({
  steps,
  currentStep,
  className,
  "aria-label": ariaLabel,
  ...props
}: ProgressProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLOListElement>(null)
  const [overflow, setOverflow] = React.useState({ left: false, right: false })

  // Physical left/right comparison, so it behaves the same in RTL and LTR
  const updateShadows = React.useCallback(() => {
    const scroller = scrollerRef.current
    const list = listRef.current
    if (!scroller || !list) return

    const view = scroller.getBoundingClientRect()
    const content = list.getBoundingClientRect()
    const left = content.left < view.left - 1
    const right = content.right > view.right + 1

    setOverflow((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right }
    )
  }, [])

  // Centers the active step without scrolling the page vertically
  const scrollToCurrent = React.useCallback((behavior: ScrollBehavior) => {
    const scroller = scrollerRef.current
    const item = listRef.current?.children[currentStep]
    if (!scroller || !item) return

    const view = scroller.getBoundingClientRect()
    const target = item.getBoundingClientRect()

    scroller.scrollBy({
      left: target.left + target.width / 2 - (view.left + view.width / 2),
      behavior,
    })
  }, [currentStep])

  React.useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    scrollToCurrent(reduceMotion ? "auto" : "smooth")
    updateShadows()
  }, [scrollToCurrent, updateShadows])

  React.useEffect(() => {
    const observer = new ResizeObserver(updateShadows)
    if (scrollerRef.current) observer.observe(scrollerRef.current)
    if (listRef.current) observer.observe(listRef.current)
    return () => observer.disconnect()
  }, [updateShadows])

  return (
    <div
      dir="rtl"
      data-slot="progress"
      className={cn("relative w-full min-w-0", className)}
      {...props}
    >
      <div
        ref={scrollerRef}
        onScroll={updateShadows}
        role="group"
        aria-label={ariaLabel}
        tabIndex={0}
        className="overflow-x-auto [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-[#12654E] [&::-webkit-scrollbar]:hidden"
      >
        <ol ref={listRef} className="flex w-max min-w-full p-1">
          {steps.map((label, index) => {
            const isCurrent = index === currentStep
            const isDone = index < currentStep

            return (
              <li
                key={label}
                aria-current={isCurrent ? "step" : undefined}
                className="min-w-40 flex-1 last:min-w-0 last:flex-none"
              >
                <div className="flex items-center">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-base",
                      isCurrent && "border-[#12654E] text-[#12654E]",
                      isDone && "border-[#12654E] bg-[#12654E] text-white",
                      !isCurrent && !isDone && "border-[#D2D6DB] text-[#9DA4AE]"
                    )}
                  >
                    {isDone ? "✓" : index + 1}
                  </span>

                  {index < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={cn("h-0.5 flex-1", isDone ? "bg-[#12654E]" : "bg-[#D2D6DB]")}
                    />
                  )}
                </div>

                <span
                  className={cn(
                    "mt-2 block whitespace-nowrap text-start text-base",
                    isCurrent ? "font-semibold text-[#161616]" : "text-[#6C737F]"
                  )}
                >
                  {label}
                  {isDone && <span className="sr-only">، مكتملة</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      <div
        aria-hidden="true"
        className={cn(fade, "left-0 bg-gradient-to-r", overflow.left ? "opacity-100" : "opacity-0")}
      />
      <div
        aria-hidden="true"
        className={cn(fade, "right-0 bg-gradient-to-l", overflow.right ? "opacity-100" : "opacity-0")}
      />
    </div>
  )
}

export { Progress }