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
  { id: 'sql-6', text: 'Explain transaction isolation levels and what a dirty read means in practice.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'react-8', text: 'What is the virtual DOM and how does it help React update the page faster?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-9', text: 'What are props in React and how do you pass data from a parent component to a child component?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-10', text: 'What is the difference between a functional component and a class component in React?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-11', text: 'What is state in React and how do you update it in a functional component?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-12', text: 'What is JSX and why do you need to return a single root element from a component?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-13', text: 'What is conditional rendering in React and how do you show or hide an element based on a value?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-14', text: 'What is a list in React and why does each item need a unique key?', category: 'Technical', topic: 'React', difficulty: 'Easy' },
  { id: 'react-15', text: 'Explain the useEffect cleanup function and describe a case where forgetting it causes a bug.', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-16', text: 'What is prop drilling and how do you avoid it using context in a React app?', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-17', text: 'Explain controlled and uncontrolled components in React with an example of each.', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-18', text: 'What is React memo and when does it actually prevent a component from re-rendering?', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-19', text: 'Explain how you would fetch data from an API in a React component and handle loading and error states.', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-20', text: 'What are custom hooks in React and how do you extract shared logic into one?', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-21', text: 'Explain the difference between useMemo and useCallback and when you would use each one.', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-22', text: 'How do you handle forms in React and validate user input before submitting?', category: 'Technical', topic: 'React', difficulty: 'Medium' },
  { id: 'react-23', text: 'How would you design a large React app with code splitting so the first page loads fast?', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-24', text: 'Explain server-side rendering in React and what problems it solves compared to client-side rendering.', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-25', text: 'How would you debug a React app where a component re-renders in an infinite loop?', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-26', text: 'Explain error boundaries in React and what kinds of errors they can and cannot catch.', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-27', text: 'How would you manage state in a large React app and when would you choose Redux over context?', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-28', text: 'Explain how React 18 concurrent features like useTransition improve the user experience.', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-29', text: 'How would you test a React component that fetches data and updates state after user interaction?', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'react-30', text: 'Explain hydration in React and what causes a hydration mismatch between server and client HTML.', category: 'Technical', topic: 'React', difficulty: 'Hard' },
  { id: 'node-7', text: 'What is npm and how do you add a package to a Node.js project?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-8', text: 'What is the difference between require and import in Node.js?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-9', text: 'What is a callback in Node.js and what is callback hell?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-10', text: 'How do you read a file in Node.js and what is the difference between synchronous and asynchronous file reading?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-11', text: 'What is Express and how do you create a simple route that returns JSON?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-12', text: 'What is middleware in Express and how does it run between a request and a response?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-13', text: 'How do you handle JSON data sent in a POST request body in Express?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-14', text: 'What is the difference between process.env and a hard-coded value and why do you use environment variables?', category: 'Technical', topic: 'Node.js', difficulty: 'Easy' },
  { id: 'node-15', text: 'Explain how you would build a REST API in Express with proper status codes for success and errors.', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-16', text: 'What is the difference between a promise and async await and how do you catch errors in each?', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-17', text: 'Explain how you would validate user input in an Express route before saving it to a database.', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-18', text: 'What is JWT and how do you use it to protect routes in a Node.js API?', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-19', text: 'Explain how you would connect a Node.js app to MongoDB and handle a lost database connection.', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-20', text: 'What is the difference between a child process and a worker thread in Node.js?', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-21', text: 'How do you log errors in a Node.js production app and why is console.log not enough?', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-22', text: 'Explain how you would upload a file in Express and store it safely on the server.', category: 'Technical', topic: 'Node.js', difficulty: 'Medium' },
  { id: 'node-23', text: 'How would you design a Node.js API to survive a sudden spike to ten times the normal traffic?', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-24', text: 'Explain backpressure in Node.js streams and what happens when a fast producer overwhelms a slow consumer.', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-25', text: 'How would you build a real-time chat backend in Node.js and keep messages in order across many servers?', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-26', text: 'Explain how you would secure a Node.js API against common attacks like injection and brute force.', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-27', text: 'How would you debug a memory leak in a long-running Node.js service in production?', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-28', text: 'Explain the difference between horizontal and vertical scaling for a Node.js service and when you would pick each.', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-29', text: 'How would you design a job queue in Node.js so that a failed job retries without running twice?', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'node-30', text: 'Explain graceful shutdown in Node.js and what your server should do when it receives a SIGTERM signal.', category: 'Technical', topic: 'Node.js', difficulty: 'Hard' },
  { id: 'dsa-7', text: 'What is the difference between an array and a linked list and when would you use each?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-8', text: 'Explain what a stack is and describe a real problem you would solve with one.', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-9', text: 'What is a queue and how is it different from a stack?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-10', text: 'Explain linear search and binary search and when binary search is the better choice.', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-11', text: 'What is Big O notation and what does O(n) mean in plain words?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-12', text: 'How do you reverse a string and what is the time complexity of your approach?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-13', text: 'What is a set and how does it help you remove duplicates from a list?', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-14', text: 'Explain what a binary tree is and how you would visit every node in order.', category: 'Technical', topic: 'DSA', difficulty: 'Easy' },
  { id: 'dsa-15', text: 'How would you find the first non-repeating character in a string in one pass?', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-16', text: 'Explain the two-pointer technique and use it to find a pair that sums to a target in a sorted array.', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-17', text: 'How would you merge two sorted arrays into one sorted array without extra sorting?', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-18', text: 'Explain the sliding window technique and use it to find the longest substring without repeating characters.', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-19', text: 'How would you check whether a string is a valid palindrome ignoring spaces and punctuation?', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-20', text: 'Explain how quicksort works and what makes its worst case slow.', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-21', text: 'How would you find the kth largest element in an unsorted array without sorting the whole array?', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-22', text: 'Explain the difference between a min-heap and a max-heap and where you would use each.', category: 'Technical', topic: 'DSA', difficulty: 'Medium' },
  { id: 'dsa-23', text: 'How would you design an algorithm to find all anagrams of a word in a long text efficiently?', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-24', text: 'Explain dynamic programming with the example of finding the longest common subsequence of two strings.', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-25', text: 'How would you count the number of islands in a grid of land and water?', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-26', text: 'Explain how you would solve the trapping rain water problem and what your time complexity is.', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-27', text: 'How would you find the shortest path in a weighted graph and when would Dijkstra fail?', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-28', text: 'Design a data structure that supports insert, delete and getRandom in average constant time.', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-29', text: 'Explain how you would detect and remove a cycle in a directed graph.', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'dsa-30', text: 'How would you find the longest palindromic substring in a string in better than quadratic time?', category: 'Technical', topic: 'DSA', difficulty: 'Hard' },
  { id: 'system-design-7', text: 'What is a database index and why does it make reads faster?', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-8', text: 'Explain the difference between vertical scaling and horizontal scaling with an example.', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-9', text: 'What is caching and where would you add a cache in a web application?', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-10', text: 'Explain what a CDN does and why it makes a website load faster for users far away.', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-11', text: 'What is the difference between a monolith and microservices in simple words?', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-12', text: 'Explain what an API gateway does in a system with many services.', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-13', text: 'What is a message queue and why do services use one instead of calling each other directly?', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-14', text: 'Explain the difference between synchronous and asynchronous communication between services.', category: 'Technical', topic: 'System Design', difficulty: 'Easy' },
  { id: 'system-design-15', text: 'Design a notification system that sends email, SMS and push alerts without delaying the main request.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-16', text: 'How would you design a search autocomplete feature that returns suggestions as the user types?', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-17', text: 'Explain how you would store and serve profile pictures for millions of users.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-18', text: 'Design a leaderboard for a game with millions of players and explain how scores update in real time.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-19', text: 'How would you design a payment system that never charges a user twice for the same order?', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-20', text: 'Explain how you would shard a database when one table grows too large for a single server.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-21', text: 'Design a file-sharing service like Google Drive and explain how uploads and downloads work.', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-22', text: 'How would you design a news feed that shows the most relevant posts first for each user?', category: 'Technical', topic: 'System Design', difficulty: 'Medium' },
  { id: 'system-design-23', text: 'Design a video streaming service for millions of viewers and explain how playback stays smooth.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-24', text: 'How would you design a ride-hailing system that matches riders with nearby drivers in seconds?', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-25', text: 'Design a distributed lock and explain how it prevents two services from updating the same record at once.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-26', text: 'Explain the CAP theorem and how it shapes the design of a globally distributed database.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-27', text: 'How would you design a system that processes a billion events a day and never loses one?', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-28', text: 'Design an online code execution platform and explain how you would run untrusted code safely.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-29', text: 'How would you design a social network graph that finds friends of friends quickly at massive scale?', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'system-design-30', text: 'Explain eventual consistency and how you would handle a user seeing stale data after an update.', category: 'Technical', topic: 'System Design', difficulty: 'Hard' },
  { id: 'sql-7', text: 'What is a table in a database and what do rows and columns represent?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-8', text: 'Explain the difference between DELETE and TRUNCATE in SQL.', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-9', text: 'What is the difference between UNION and UNION ALL in SQL?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-10', text: 'How do you sort query results and limit them to the first 10 rows in SQL?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-11', text: 'What is a NULL value in SQL and how is it different from zero or an empty string?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-12', text: 'Explain the difference between COUNT(*) and COUNT(column) in SQL.', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-13', text: 'What is a GROUP BY clause and when would you use it with an aggregate function?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-14', text: 'How do you find duplicate rows in a table using SQL?', category: 'Technical', topic: 'SQL', difficulty: 'Easy' },
  { id: 'sql-15', text: 'Explain a subquery and rewrite a query that uses one as a join.', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-16', text: 'What is a window function in SQL and how would you rank rows without collapsing them into groups?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-17', text: 'How would you find the second highest salary in a table without using LIMIT?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-18', text: 'Explain the difference between a clustered and a non-clustered index in SQL.', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-19', text: 'What is a stored procedure and when is it better than running the same SQL from application code?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-20', text: 'How would you copy data from one table to another in SQL without exporting it?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-21', text: 'Explain what a trigger is and describe a case where using one causes more harm than good.', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-22', text: 'How do you handle a query that joins three tables and returns duplicate rows?', category: 'Technical', topic: 'SQL', difficulty: 'Medium' },
  { id: 'sql-23', text: 'How would you design a database schema for an e-commerce site with orders, products and inventory?', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-24', text: 'Explain deadlocks in a database and how you would prevent them in a high-traffic application.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-25', text: 'How would you migrate a live table with millions of rows to a new schema without downtime?', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-26', text: 'Explain query execution plans and how you would use one to find why a query is slow.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-27', text: 'How would you enforce data consistency across two databases that must stay in sync?', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-28', text: 'Explain the difference between optimistic and pessimistic locking and when you would use each.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-29', text: 'How would you partition a table by date so old data can be archived without slowing current queries?', category: 'Technical', topic: 'SQL', difficulty: 'Hard' },
  { id: 'sql-30', text: 'Explain how you would recover a database after a crash and what role the write-ahead log plays.', category: 'Technical', topic: 'SQL', difficulty: 'Hard' }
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
