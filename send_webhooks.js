const axios = require('axios');

const WEBHOOK_URL = 'http://localhost:3000/webhook/github';
const CONCURRENCY = 18; // Number of parallel requests

function createPushEvent(i) {
  return {
    event: 'push',
    delivery: `delivery-push-${Date.now()}-${i}`,
    body: {
      ref: 'refs/heads/main',
      before: `before-sha-${i}`,
      after: `after-sha-${i}`,
      forced: false,
      repository: {
        id: 100000 + i,
        name: `test-repo-${i}`,
        full_name: `user/test-repo-${i}`,
        description: 'Load test repo',
        private: false,
        default_branch: 'main',
      },
      pusher: {
        id: 2000 + i,
        name: `user${i}`,
        login: `user${i}`,
        email: `user${i}@example.com`,
      },
      commits: [
        {
          id: `commit-sha-${i}`,
          message: `Test commit ${i}`,
        },
      ],
    },
  };
}

function createIssueEvent(i) {
  return {
    event: 'issues',
    delivery: `delivery-issues-${Date.now()}-${i}`,
    body: {
      action: 'opened',
      issue: {
        number: i,
        title: `Issue title ${i}`,
        body: `Issue body for issue ${i}`,
        state: 'open',
        user: {
          id: 3000 + i,
          login: `issueuser${i}`,
          name: `Issue User ${i}`,
          email: `issueuser${i}@example.com`,
        },
        assignee: null,
      },
      repository: {
        id: 100000 + i,
        name: `test-repo-${i}`,
        full_name: `user/test-repo-${i}`,
        description: 'Load test repo',
        private: false,
        default_branch: 'main',
      },
    },
  };
}

function createPullRequestEvent(i) {
  return {
    event: 'pull_request',
    delivery: `delivery-pr-${Date.now()}-${i}`,
    body: {
      action: 'opened',
      number: i,
      pull_request: {
        number: i,
        title: `PR title ${i}`,
        body: `PR body for PR ${i}`,
        state: 'open',
        merged: false,
        user: {
          id: 4000 + i,
          login: `pruser${i}`,
          name: `PR User ${i}`,
          email: `pruser${i}@example.com`,
        },
        base: {
          ref: 'main',
        },
        head: {
          ref: `feature-branch-${i}`,
        },
      },
      repository: {
        id: 100000 + i,
        name: `test-repo-${i}`,
        full_name: `user/test-repo-${i}`,
        description: 'Load test repo',
        private: false,
        default_branch: 'main',
      },
    },
  };
}

function createRandomEvent(i) {
  const eventTypes = [createPushEvent, createIssueEvent, createPullRequestEvent];
  const fn = eventTypes[i % eventTypes.length]; // rotate through types
  return fn(i);
}

async function sendWebhook(event) {
  try {
    const headers = {
      'X-GitHub-Event': event.event,
      'X-GitHub-Delivery': event.delivery,
      'Content-Type': 'application/json',
    };
    await axios.post(WEBHOOK_URL, event.body, { headers });
    console.log(`Sent: ${event.delivery} (${event.event})`);
  } catch (err) {
    console.error(`Error sending ${event.delivery}:`, err.message);
  }
}

async function run() {
  const totalEvents = 500;
  const queue = [];

  const start = Date.now(); // Start timer

  for (let i = 0; i < totalEvents; i++) {
    queue.push(createRandomEvent(i));
  }

  const workers = Array(CONCURRENCY)
    .fill(0)
    .map(async () => {
      while (queue.length > 0) {
        const event = queue.shift();
        await sendWebhook(event);
      }
    });

  await Promise.all(workers);

  const end = Date.now(); // End timer
  const durationInSec = ((end - start) / 1000).toFixed(2);

  console.log(`Sent all ${totalEvents} webhook events!`);
  console.log(`Total time taken: ${durationInSec} seconds`);
}

run();
