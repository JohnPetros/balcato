import * as m from 'motion/react-m'
import type { LandingFaqQuestion } from '../content'

export type LandingFaqAnswerProps = {
  question: LandingFaqQuestion
  isSelected: boolean
  isReducedMotion: boolean
}

export const LandingFaqAnswer = ({
  question,
  isSelected,
  isReducedMotion,
}: LandingFaqAnswerProps) => (
  <m.div
    initial={false}
    animate={{ opacity: isSelected ? 1 : 0 }}
    transition={{ duration: isReducedMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
    className='landing-faq-answer'
    id={`landing-faq-answer-${question.id}`}
    hidden={!isSelected}
    role='region'
    aria-labelledby={`landing-faq-question-${question.id}`}
  >
    <h3>{question.title}</h3>
    {question.paragraphs.map((paragraph) => (
      <p key={paragraph}>{paragraph}</p>
    ))}
  </m.div>
)
