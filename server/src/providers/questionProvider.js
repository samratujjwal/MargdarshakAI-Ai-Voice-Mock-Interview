const QUESTIONS = [
  { id: 'react-1', text: 'What is JSX and how does it differ from plain HTML?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-2', text: 'What is a React component and how do you create a functional component?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-7', text: 'What is the difference between props and state in React and when do you use each one?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-3', text: 'Explain useState and useEffect with a real example where both are needed together.', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-4', text: 'How does React reconciliation work and why are keys important when rendering lists?', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-5', text: 'Explain how React Fiber works and how it improves rendering compared to the old stack reconciler.', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-6', text: 'How would you optimise a large React app that suffers from unnecessary re-renders across many components?', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'node-1', text: 'What is Node.js and how is it different from JavaScript running in a browser?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-2', text: 'What is the event loop in Node.js and why does it matter for non-blocking code?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-3', text: 'Explain streams in Node.js and describe a situation where you would use them instead of reading a whole file.', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-4', text: 'How do you handle errors in asynchronous code when you use async and await in Express routes?', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-5', text: 'How would you design a Node.js service to handle 10000 concurrent connections without blocking the event loop?', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-6', text: 'Explain clustering and worker threads in Node.js and when you would choose each one.', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'dsa-1', text: 'Explain the time complexity of binary search and the condition that makes it possible.', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-2', text: 'How does a hash map work and what happens when two keys produce the same hash?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-3', text: 'How would you detect a cycle in a linked list and how would you find where the cycle starts?', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-4', text: 'Explain the difference between breadth-first search and depth-first search and when you would use each.', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-5', text: 'Design an LRU cache that supports get and put in constant time and explain your data structure choice.', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-6', text: 'How would you find the median of two sorted arrays in logarithmic time?', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'system-design-1', text: 'What is load balancing and why is it needed when a service grows beyond one server?', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-2', text: 'Explain the difference between SQL and NoSQL databases and when you would choose each.', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-3', text: 'Design a URL shortener and explain how you would generate short codes and handle collisions.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-4', text: 'How would you design a rate limiter for an API that serves millions of requests per day?', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-5', text: 'Design a chat system for millions of users and explain how messages are delivered in real time.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-6', text: 'How would you design a distributed cache and handle consistency when data changes on the primary store?', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'sql-1', text: 'What is the difference between WHERE and HAVING in SQL and when do you use each?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-2', text: 'Explain primary key and foreign key with an example of two related tables.', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-3', text: 'Explain inner join, left join, right join and full outer join with one example each.', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-4', text: 'What is an index in SQL and how does it speed up a query while slowing down writes?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-5', text: 'How would you optimise a slow query on a table with millions of rows?', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-6', text: 'Explain transaction isolation levels and what a dirty read means in practice.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' }
];
function getQuestions({ topics, difficulty, count }) {
  if (!Array.isArray(topics) || topics.length === 0) {
    return [];
  }
  if (!Number.isInteger(count) || count <= 0) {
    return [];
  }
  const validDifficulties = ['Easy', 'Medium', 'Hard', 'Mixed'];
  if (difficulty && !validDifficulties.includes(difficulty)) {
    return [];
  }
  let filtered = QUESTIONS.filter((question) => topics.includes(question.topic));
  if (difficulty === 'Mixed') {
    const groups = { Easy: [], Medium: [], Hard: [] };
    filtered.forEach((question) => {
      if (groups[question.difficulty]) {
        groups[question.difficulty].push(question);
      }
    });
    const picked = [];
    const pointers = { Easy: 0, Medium: 0, Hard: 0 };
    while (picked.length < count) {
      let took = false;
      for (const level of ['Easy', 'Medium', 'Hard']) {
        if (picked.length >= count) {
          break;
        }
        const group = groups[level];
        if (pointers[level] < group.length) {
          picked.push(group[pointers[level]]);
          pointers[level] += 1;
          took = true;
        }
      }
      if (!took) {
        break;
      }
    }
    const shuffledPicked = [...picked];
    for (let i = shuffledPicked.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffledPicked[i];
      shuffledPicked[i] = shuffledPicked[j];
      shuffledPicked[j] = temp;
    }
    return shuffledPicked;
  }
  if (difficulty) {
    filtered = filtered.filter((question) => question.difficulty === difficulty);
  }
  const shuffled = [...filtered];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled.slice(0, count);
}
module.exports = { getQuestions };
