/**
 * Notification System for Urban Tiffin Hub
 * Toast notifications for user feedback
 */

class NotificationManager {
  constructor() {
    this.notifications = [];
    this.createContainer();
  }

  /**
   * Create notification container in DOM
   */
  createContainer() {
    if (!document.getElementById('notification-container')) {
      const container = document.createElement('div');
      container.id = 'notification-container';
      container.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        max-width: 400px;
      `;
      document.body.appendChild(container);
    }
  }

  /**
   * Show notification
   */
  show(message, type = 'info', duration = 4000) {
    const id = Date.now();
    const notification = {
      id,
      message,
      type,
      duration,
    };

    this.notifications.push(notification);
    this.render(notification);

    if (duration > 0) {
      setTimeout(() => this.remove(id), duration);
    }

    return id;
  }

  /**
   * Success notification
   */
  success(message, duration = 4000) {
    return this.show(message, 'success', duration);
  }

  /**
   * Error notification
   */
  error(message, duration = 4000) {
    return this.show(message, 'error', duration);
  }

  /**
   * Warning notification
   */
  warning(message, duration = 4000) {
    return this.show(message, 'warning', duration);
  }

  /**
   * Info notification
   */
  info(message, duration = 4000) {
    return this.show(message, 'info', duration);
  }

  /**
   * Render notification
   */
  render(notification) {
    const container = document.getElementById('notification-container');
    const notifEl = document.createElement('div');
    notifEl.id = `notification-${notification.id}`;
    notifEl.className = `notification notification-${notification.type}`;

    const colors = {
      success: '#10B981',
      error: '#EF4444',
      warning: '#F59E0B',
      info: '#3B82F6',
    };

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ',
    };

    notifEl.style.cssText = `
      background: white;
      border-left: 4px solid ${colors[notification.type]};
      padding: 16px;
      margin-bottom: 10px;
      border-radius: 6px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      animation: slideIn 0.3s ease-out;
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;

    const iconEl = document.createElement('span');
    iconEl.textContent = icons[notification.type];
    iconEl.style.cssText = `
      color: ${colors[notification.type]};
      font-weight: bold;
      font-size: 20px;
      flex-shrink: 0;
    `;

    const messageEl = document.createElement('span');
    messageEl.textContent = notification.message;
    messageEl.style.cssText = `
      color: #333;
      font-size: 14px;
      flex: 1;
    `;

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      font-size: 24px;
      color: #999;
      cursor: pointer;
      padding: 0;
      flex-shrink: 0;
    `;
    closeBtn.onclick = () => this.remove(notification.id);

    notifEl.appendChild(iconEl);
    notifEl.appendChild(messageEl);
    notifEl.appendChild(closeBtn);
    container.appendChild(notifEl);

    // Add animation keyframes if not already present
    if (!document.getElementById('notification-styles')) {
      const style = document.createElement('style');
      style.id = 'notification-styles';
      style.textContent = `
        @keyframes slideIn {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOut {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(400px);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * Remove notification
   */
  remove(id) {
    const notifEl = document.getElementById(`notification-${id}`);
    if (notifEl) {
      notifEl.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notifEl.remove(), 300);
    }
    this.notifications = this.notifications.filter((n) => n.id !== id);
  }

  /**
   * Clear all notifications
   */
  clearAll() {
    this.notifications.forEach((n) => this.remove(n.id));
  }
}

// Create global notification instance
const notify = new NotificationManager();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = notify;
}
