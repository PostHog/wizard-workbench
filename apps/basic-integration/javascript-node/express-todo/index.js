const express = require('express');
const { setupExpressErrorHandler } = require('posthog-node');
const posthog = require('./posthog');
const { posthogExporterLogger, shutdownPostHogLogs } = require('./posthog-logs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const todos = [];
let nextId = 1;

function emitTodoLog(operation) {
  if (posthogExporterLogger) {
    posthogExporterLogger.emit({
      severityText: 'INFO',
      body: `Todo ${operation}`,
      attributes: { 'todo.operation': operation },
    });
  }
}

app.get('/api/todos', (req, res) => {
  res.json(todos);
});

app.post('/api/todos', (req, res) => {
  const { title } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }

  const todo = { id: nextId++, title, completed: false };
  todos.push(todo);

  if (posthog) {
    posthog.capture({
      event: 'todo_created',
      properties: {},
    });
  }
  emitTodoLog('created');

  res.status(201).json(todo);
});

app.patch('/api/todos/:id', (req, res) => {
  const todo = todos.find((t) => t.id === parseInt(req.params.id));

  if (!todo) {
    return res.status(404).json({ error: 'Not found' });
  }

  const updatedFields = [];

  if (req.body.title !== undefined) {
    todo.title = req.body.title;
    updatedFields.push('title');
  }

  if (req.body.completed !== undefined) {
    todo.completed = req.body.completed;
    updatedFields.push('completed');
  }

  if (posthog) {
    posthog.capture({
      event: 'todo_updated',
      properties: { updated_fields: updatedFields },
    });
  }
  emitTodoLog('updated');

  res.json(todo);
});

app.delete('/api/todos/:id', (req, res) => {
  const index = todos.findIndex((t) => t.id === parseInt(req.params.id));

  if (index === -1) {
    return res.status(404).json({ error: 'Not found' });
  }

  todos.splice(index, 1);

  if (posthog) {
    posthog.capture({
      event: 'todo_deleted',
      properties: {},
    });
  }
  emitTodoLog('deleted');

  res.status(204).send();
});

if (posthog) {
  setupExpressErrorHandler(posthog, app);
}

const server = app.listen(PORT, () => {
  console.log(`Express todo API running on http://localhost:${PORT}`);
});

async function shutdown() {
  server.close(async () => {
    await Promise.all([
      posthog ? posthog.shutdown(2500).catch(() => {}) : Promise.resolve(),
      shutdownPostHogLogs(),
    ]);
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 3000).unref();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
