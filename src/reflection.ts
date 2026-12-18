import { challenges, ledgeRise, profile } from './challenges'
import { changes, formatMass, type Comparison } from './evidence'
import { labelFor, type ChoiceKey, type RangeKey } from './settings'
import { meters, zoneRange } from './measurements'

export function reflection({ current, previous }: Comparison) {
  const s = current.settings
  const pair = challenges[s.challenge]
  const title = (key: ChoiceKey | RangeKey) => {
    if (key === 'terrain') return 'Terrain'
    if (key === 'firstAge' || key === 'secondAge') return pair[key === 'firstAge' ? 'first' : 'second'].short + ' age'
    if (key === 'firstSex' || key === 'secondSex') return pair[key === 'firstSex' ? 'first' : 'second'].short + ' body mass'
    return labelFor(s.challenge, key)
  }
  const changed = previous && changes(previous.settings, s).map(title)
  const change = changed?.length ? changed.join(' + ') : 'No settings changed'
  const alternatives = [change, 'No settings changed', 'Terrain', title('firstAge'), title('secondAge')]
  const changeOptions = [...new Set(alternatives)].slice(0, 3)
  const a = current.first
  const name = pair.first.short
  const flight = pair.mode === 'flight'
  const jump = pair.mode === 'jump'
  const short = a.reason === 'ground' || a.reason === 'time'
  const gap = flight ? s.gap : s.distance
  const evidence = (flight || jump) && short
    ? `${meters(a.distance)} traveled across a ${meters(gap)} gap`
    : flight ? `${meters(a.height)} at the tree · zone ${zoneRange(s.target)}`
    : jump ? `${meters(a.height)} at the edge · ledge ${meters(3 + ledgeRise(s))}`
    : `${meters(Math.min(a.distance, gap))} in ${a.time.toFixed(2)} s · goal ${meters(gap)} in ${s.seconds} s`
  const options = [evidence, name + ' mass · ' + formatMass(profile(s, 'first').massKg),
    pair.second.short + ' time · ' + current.second.time.toFixed(2) + ' s']
  const rotate = (values: string[], n: number) => values.slice(n % 3).concat(values.slice(0, n % 3))
  return { change: previous ? change : null, changeOptions: rotate(changeOptions, current.number),
    question: `Which measurement best shows why the ${name.toLowerCase()} ${a.reached ? 'reached' : 'missed'} the goal?`,
    evidence, options: rotate(options, current.number + 1) }
}

export function askFirst(root: HTMLElement, comparison: Comparison, done: (correct: boolean, feedback: string) => void) {
  const task = reflection(comparison)
  const form = document.createElement('form')
  form.id = 'explain-first'
  function question(name: string, title: string, options: string[]) {
    const group = document.createElement('fieldset')
    const legend = document.createElement('legend')
    legend.textContent = title
    group.append(legend)
    for (const value of options) {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      Object.assign(radio, { type: 'radio', name, value, required: true })
      label.className = 'choice'
      label.append(radio, value)
      group.append(label)
    }
    form.append(group)
  }
  if (task.change) question('change', 'What did you change since the last run?', task.changeOptions)
  question('evidence', task.question, task.options)
  const submit = document.createElement('button')
  submit.className = 'primary'
  submit.textContent = 'Check my explanation'
  form.append(submit)
  form.onsubmit = e => {
    e.preventDefault()
    const answers = new FormData(form)
    const cause = !task.change || answers.get('change') === task.change
    const measurement = answers.get('evidence') === task.evidence
    const feedback = [
      !cause ? 'Compare the controls again. ' + task.change + '.' : '',
      measurement ? 'You picked the measurement that tests the goal.' :
        'You chose “' + answers.get('evidence') + '.” Compare the result with the goal instead. ' + task.evidence + '.',
    ].filter(Boolean).join(' ')
    done(cause && measurement, feedback)
  }
  root.replaceChildren(form)
  form.querySelector('input')!.focus({ preventScroll: true })
}
