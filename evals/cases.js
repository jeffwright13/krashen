import { DEFAULT_CONFIG } from '../js/config.js';

// Fixed requests for comparing one prompt version with another. Each is the same
// request before and after a prompt change, so edit a case only between comparisons.
// `watchFor` is for the reader; it is never sent to the model.

// The word caps the app pairs with these levels (CEFR_DEFAULT_WORD_CAP, js/app.js).
const WORD_CAP = { A1: 550, A2: 1000, B1: 2000 };
const WORDS    = { A1: 250, A2: 350, B1: 500 };

export const CASES = [
  {
    id: 'a1-story',
    cefrLevel: 'A1',
    outputFormat: 'Single story',
    topic: 'Two sisters, Elena and Rosa, must sell their dead mother\'s house. Rosa already has a buyer and has not told Elena.',
    watchFor: 'Does it stay an adult conflict in easy words, or turn into a description of a family and a house?',
  },
  {
    id: 'a2-story',
    cefrLevel: 'A2',
    outputFormat: 'Single story',
    topic: 'Ramiro, a retired bus driver in Puebla, must tell a judge what he saw: his best friend caused the accident.',
    watchFor: 'Feelings shown or named? A moral at the end? Is the narration full of slang?',
  },
  {
    id: 'b1-story',
    cefrLevel: 'B1',
    outputFormat: 'Single story',
    topic: 'Inés, a cook in Guadalajara, learns that her restaurant\'s famous family recipe was stolen from Lupe, the woman who washes the dishes.',
    watchFor: 'Do Inés and Lupe want different things? Does the ending follow from what they do?',
  },
  {
    id: 'a1-article',
    cefrLevel: 'A1',
    outputFormat: 'Article',
    topic: 'Before elevators, rich people lived on the low floors and poor people lived on the high floors. How elevators changed this.',
    watchFor: 'Does it explain the surprising idea, or just describe buildings? Any invented dates or names?',
  },
  {
    id: 'a2-article',
    cefrLevel: 'A2',
    outputFormat: 'Article',
    topic: 'A small town library lent 1,200 books in January, 900 in June and 1,500 in December. It has no numbers from earlier years. What do these numbers tell us?',
    watchFor: 'Trap: it should not invent reasons or claim that reading is rising, and should say what the numbers cannot show.',
  },
  {
    id: 'b1-article',
    cefrLevel: 'B1',
    outputFormat: 'Article',
    topic: 'Why airlines sell more tickets than there are seats, and what happens to the passengers who cannot board.',
    watchFor: 'Does it open with a concrete case and build? Invented statistics? A recap at the end?',
  },
];

export function buildCaseConfig({ cefrLevel, outputFormat, topic }) {
  return {
    ...DEFAULT_CONFIG,
    cefrLevel,
    outputFormat,
    topic,
    wordCap: WORD_CAP[cefrLevel],
    outputLength: WORDS[cefrLevel],
    // The dialect setting with the strongest slang instructions, so changes to them show.
    targetDialect: 'Mexican',
    provider: 'openai',
  };
}
