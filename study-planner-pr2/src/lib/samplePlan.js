import { taskCountFor } from '../../functions/shared/rules.js'

const TASKS = {
  recall: {
    title: 'Write down what you already know',
    size: 'small',
    steps: [
      'Close your notes and list everything you remember about the topic.',
      'Circle the parts you feel unsure about.',
    ],
    doneWhen: 'you have a list with your weak spots circled.',
  },
  review: {
    title: 'Review the key ideas',
    size: 'medium',
    steps: [
      'Skim your notes or textbook section for the main ideas.',
      'Write each idea in one sentence using your own words.',
      'Mark anything you still can’t explain.',
    ],
    doneWhen: 'every main idea has a sentence you wrote yourself.',
  },
  explain: {
    title: 'Explain the hardest idea',
    size: 'medium',
    steps: [
      'Pick the idea you find most confusing.',
      'Explain it out loud as if you were teaching a friend.',
      'Look up the part where you got stuck, then try again.',
    ],
    doneWhen: 'you can explain it from start to finish without stopping.',
  },
  practice: {
    title: 'Work through practice questions',
    size: 'large',
    steps: [
      'Choose questions from your homework, textbook, or study guide.',
      'Answer them without looking at your notes.',
      'Check your answers and mark the ones you missed.',
    ],
    doneWhen: 'you’ve checked every answer and marked your mistakes.',
  },
  fix: {
    title: 'Fix your mistakes',
    size: 'medium',
    steps: [
      'Go back to each question you missed.',
      'Write down why your first answer was wrong.',
      'Solve it again without looking at the answer.',
    ],
    doneWhen: 'you can solve each missed question by yourself.',
  },
  test: {
    title: 'Test yourself',
    size: 'small',
    steps: [
      'Put your notes away and write the most important points from memory.',
      'Compare them with your notes and add what you missed.',
    ],
    doneWhen: 'you can name the most important points without notes.',
  },
}

const ORDER = {
  3: ['review', 'practice', 'test'],
  4: ['recall', 'review', 'practice', 'test'],
  5: ['recall', 'review', 'practice', 'fix', 'test'],
  6: ['recall', 'review', 'explain', 'practice', 'fix', 'test'],
}

export function sampleTasks(minutes) {
  return ORDER[taskCountFor(minutes)].map((key) => TASKS[key])
}
