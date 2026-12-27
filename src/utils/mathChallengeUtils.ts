// Utilitas pembuat soal matematika acak untuk tantangan mematikan alarm

import type { AlarmChallengeDifficulty } from "@/types/alarm";

export interface MathQuestion {
  questionText: string;
  correctAnswer: number;
  operator: "+" | "-" | "×";
}

// Menghasilkan soal aritmatika acak sesuai tingkat kesulitan (mudah, sedang, sulit)
export function generateMathQuestion(
  difficulty: AlarmChallengeDifficulty = "medium"
): MathQuestion {
  if (difficulty === "easy") {
    const a = Math.floor(Math.random() * 15) + 5; // 5..19
    const b = Math.floor(Math.random() * 10) + 3; // 3..12
    return {
      questionText: `${a} + ${b}`,
      correctAnswer: a + b,
      operator: "+",
    };
  }

  if (difficulty === "hard") {
    const usePlus = Math.random() >= 0.5;
    if (usePlus) {
      const a = Math.floor(Math.random() * 6) + 4; // 4..9
      const b = Math.floor(Math.random() * 6) + 3; // 3..8
      const c = Math.floor(Math.random() * 14) + 5; // 5..18
      return {
        questionText: `${a} × ${b} + ${c}`,
        correctAnswer: a * b + c,
        operator: "×",
      };
    }

    const a = Math.floor(Math.random() * 6) + 5; // 5..10
    const b = Math.floor(Math.random() * 5) + 4; // 4..8
    const c = Math.floor(Math.random() * 10) + 3; // 3..12
    return {
      questionText: `${a} × ${b} - ${c}`,
      correctAnswer: a * b - c,
      operator: "×",
    };
  }

  const operators: ("+" | "-" | "×")[] = ["+", "-", "×"];
  const operator = operators[Math.floor(Math.random() * operators.length)];

  if (operator === "×") {
    const a = Math.floor(Math.random() * 8) + 3; // 3..10
    const b = Math.floor(Math.random() * 7) + 2; // 2..8
    return {
      questionText: `${a} × ${b}`,
      correctAnswer: a * b,
      operator,
    };
  }

  if (operator === "-") {
    const a = Math.floor(Math.random() * 30) + 20; // 20..49
    const b = Math.floor(Math.random() * 18) + 2; // 2..19
    return {
      questionText: `${a} - ${b}`,
      correctAnswer: a - b,
      operator,
    };
  }

  const a = Math.floor(Math.random() * 35) + 12; // 12..46
  const b = Math.floor(Math.random() * 25) + 8; // 8..32
  return {
    questionText: `${a} + ${b}`,
    correctAnswer: a + b,
    operator: "+",
  };
}

// Memvalidasi apakah jawaban input pengguna sesuai dengan kunci jawaban
export function verifyMathAnswer(
  rawInput: string,
  expectedAnswer: number
): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  const parsed = Number(trimmed);
  if (Number.isNaN(parsed)) return false;
  return parsed === expectedAnswer;
}

