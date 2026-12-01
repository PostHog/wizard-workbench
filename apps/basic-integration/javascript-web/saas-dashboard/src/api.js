/**
 * Simulated async API layer.
 *
 * Wraps store operations in Promises with artificial delay
 * to mimic real network calls. In a real app, these would be
 * fetch() calls to a backend.
 */
import { identifyUser, isPostHogEnabled, posthog, posthogLogger } from './posthog.js';
import { store } from './store.js';

const DELAY_MS = 150;

function delay(ms = DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const api = {
  async login(email) {
    await delay();

    const previousUser = store.state.currentUser;
    const success = store.login(email);
    if (!success) {
      if (isPostHogEnabled) posthog.capture('login_failed');
      throw new Error('Invalid credentials. Use a team member email.');
    }

    const user = store.state.currentUser;
    if (isPostHogEnabled && previousUser?.id && previousUser.id !== user.id) {
      posthog.reset();
    }
    identifyUser(user);
    if (isPostHogEnabled) posthog.capture('user_logged_in');
    posthogLogger.info('user_logged_in');
    return user;
  },

  async logout() {
    await delay(50);
    if (isPostHogEnabled) {
      posthog.capture('user_logged_out');
      posthog.reset();
    }
    store.logout();
  },

  async getProjects() {
    await delay();
    return store.state.projects;
  },

  async getProject(id) {
    await delay();
    const project = store.getProject(id);
    if (!project) throw new Error(`Project ${id} not found`);
    return project;
  },

  async createProject(name, description) {
    await delay();

    if (!name.trim()) throw new Error('Project name is required');
    const project = store.createProject(name.trim(), description.trim());
    const has_description = Boolean(description.trim());
    if (isPostHogEnabled) {
      posthog.capture('project_created', { has_description });
    }
    posthogLogger.info('project_created', { has_description });
    return project;
  },

  async deleteProject(id) {
    await delay();
    store.deleteProject(id);
    if (isPostHogEnabled) posthog.capture('project_deleted');
  },

  async addTask(projectId, title, priority) {
    await delay();

    if (!title.trim()) throw new Error('Task title is required');
    const task = store.addTask(projectId, title.trim(), priority);
    if (task && isPostHogEnabled) {
      posthog.capture('task_created', { priority });
    }
    return task;
  },

  async updateTaskStatus(projectId, taskId, status) {
    await delay(50);
    const task = store.getProject(projectId)?.tasks.find((item) => item.id === taskId);
    const previous_status = task?.status;
    store.updateTaskStatus(projectId, taskId, status);
    if (previous_status && isPostHogEnabled) {
      posthog.capture('task_status_updated', { previous_status, status });
      posthogLogger.info('task_status_updated', { previous_status, status });
    }
  },

  async deleteTask(projectId, taskId) {
    await delay(50);
    const task = store.getProject(projectId)?.tasks.find((item) => item.id === taskId);
    store.deleteTask(projectId, taskId);
    if (task && isPostHogEnabled) posthog.capture('task_deleted');
  },

  async assignTask(projectId, taskId, assigneeId) {
    await delay(50);
    const task = store.getProject(projectId)?.tasks.find((item) => item.id === taskId);
    store.assignTask(projectId, taskId, assigneeId);
    if (task && isPostHogEnabled) {
      posthog.capture('task_assignment_updated', {
        is_assigned: Boolean(assigneeId),
      });
    }
  },

  async getStats() {
    await delay();
    return store.getStats();
  },

  async getTeamMembers() {
    await delay();
    return store.state.teamMembers;
  },

  async updateSettings(updates) {
    await delay();
    store.updateSettings(updates);
    if (isPostHogEnabled) {
      posthog.capture('settings_updated', {
        changed_settings: Object.keys(updates),
      });
    }
    return store.state.settings;
  },

  async getSettings() {
    await delay();
    return store.state.settings;
  },

  async getActivities() {
    await delay();
    return store.getActivities();
  },
};
