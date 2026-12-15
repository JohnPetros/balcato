import type { MotionValue } from 'motion/react'
import * as m from 'motion/react-m'
import { useClosingWord } from './use-closing-word'

export type LandingClosingWordProps = {
  word: string
  index: number
  progress: MotionValue<number>
  canHighlight: boolean
}

export const LandingClosingWord = ({
  word,
  index,
  progress,
  canHighlight,
}: LandingClosingWordProps) => {
  const { opacity } = useClosingWord(progress, index)

  return (
    <span className='landing-closing-word' aria-hidden='true'>
      <span className='landing-closing-word-base'>{word}</span>
      <m.span
        className='landing-closing-word-highlight'
        style={{ opacity: canHighlight ? opacity : 1 }}
      >
        {word}
      </m.span>
    </span>
  )
}
