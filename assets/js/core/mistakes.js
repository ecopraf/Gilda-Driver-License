function accuracyOf(correct, seen) {
  return seen ? correct / seen : 0;
}

export function recurringMistakes(state, questionsById, topics = [], { limit = 6, minWrong = 2 } = {}) {
  const rows = [];
  for (const [id, stat] of Object.entries(state.questionStats || {})) {
    const wrong = Number(stat.wrong) || 0;
    if (wrong <= 0) continue;
    const question = questionsById?.get?.(id);
    if (!question) continue;
    const seen = Number(stat.seen) || 0;
    const correct = Number(stat.correct) || 0;
    rows.push({
      question,
      stat,
      seen,
      correct,
      wrong,
      accuracy: accuracyOf(correct, seen),
      repeated: wrong >= minWrong,
      lastSeen: stat.lastSeen || null
    });
  }
  rows.sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy || String(b.lastSeen || '').localeCompare(String(a.lastSeen || '')));

  const topicMap = new Map();
  for (const row of rows) {
    const id = row.question.topic || 'altro';
    const entry = topicMap.get(id) || { id, seen: 0, correct: 0, wrong: 0, questions: [] };
    entry.seen += row.seen;
    entry.correct += row.correct;
    entry.wrong += row.wrong;
    entry.questions.push(row);
    topicMap.set(id, entry);
  }
  const labels = new Map(topics.map((topic) => [topic.id, topic.short || topic.label || topic.id]));
  const topicRows = [...topicMap.values()]
    .map((entry) => ({
      ...entry,
      label: labels.get(entry.id) || entry.id,
      accuracy: accuracyOf(entry.correct, entry.seen)
    }))
    .sort((a, b) => b.wrong - a.wrong || a.accuracy - b.accuracy);

  const repeated = rows.filter((row) => row.repeated);
  return {
    questions: rows.slice(0, limit),
    repeatedQuestions: repeated.slice(0, limit),
    topics: topicRows.slice(0, limit),
    totalWrong: rows.reduce((sum, row) => sum + row.wrong, 0),
    repeatedCount: repeated.length,
    topTopic: topicRows[0] || null,
    hasData: rows.length > 0
  };
}
