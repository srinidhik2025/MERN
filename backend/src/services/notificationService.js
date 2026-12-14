const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

async function createAndEmitNotification({
  recipient,
  sender = null,
  type,
  title,
  message,
  link = '/notifications',
  metadata = {},
}) {
  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (ioInstance) {
    ioInstance.to(`user:${String(recipient)}`).emit('notification:new', notification);
  }

  return notification;
}

module.exports = {
  setSocketIO,
  getSocketIO,
  createAndEmitNotification,
};
