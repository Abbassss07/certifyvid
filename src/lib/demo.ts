/**
 * Demo questions for the test page UI only.
 * These are clearly labelled as demo questions in the UI, they are never
 * generated from a video, and a demo test never issues a certificate.
 * The real test only runs after Groq and Supabase are configured.
 */
export interface DemoQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    id: "demo-1",
    question:
      "A video explains that spaced repetition works best when review happens just before you forget. What should you do the day after watching a lesson?",
    options: [
      "Rewatch the whole video from the start",
      "Test yourself on the key ideas without notes",
      "Wait a month, then read the transcript once",
      "Copy the transcript into a notebook",
    ],
    correctIndex: 1,
  },
  {
    id: "demo-2",
    question:
      "A creator says a 25 second limit exists so a question cannot be typed into a phone assistant in time. What does the limit mainly defend against?",
    options: [
      "Slow internet connections",
      "Using an outside assistant during the test",
      "Videos that are too long",
      "Questions that are too easy",
    ],
    correctIndex: 1,
  },
  {
    id: "demo-3",
    question:
      "You watched 80 percent of a 60 minute video at 2x speed. How much of the video did you cover for the watch gate?",
    options: [
      "40 percent, because speed halves the credit",
      "80 percent, speed up to 2x counts in full",
      "100 percent, because you finished faster",
      "0 percent, 2x speed never counts",
    ],
    correctIndex: 1,
  },
  {
    id: "demo-4",
    question:
      "A test gives you 20 questions and you need 75 percent to pass. How many correct answers is that?",
    options: ["10", "12", "15", "18"],
    correctIndex: 2,
  },
  {
    id: "demo-5",
    question:
      "Why does CertifyVid hide the correct answers after a test?",
    options: [
      "To save database space",
      "To stop people harvesting the question pool",
      "Because the answers are not stored",
      "To make the certificate look cleaner",
    ],
    correctIndex: 1,
  },
];
