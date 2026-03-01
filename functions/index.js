// ===========================================
// index.js — Firebase Cloud Functions (TerangaJob)
// Point d'entrée principal
// ===========================================

const auth = require('./auth');
const payments = require('./payments');
const notifications = require('./notifications');
const escrow = require('./escrow');

// Auth triggers
exports.onUserCreated = auth.onUserCreated;
exports.onUserDeleted = auth.onUserDeleted;

// Payment functions
exports.processPayment = payments.processPayment;
exports.verifyPayment = payments.verifyPayment;
exports.paydunyaIPN = payments.paydunyaIPN;

// Notification functions
exports.sendPushOnNewMessage = notifications.sendPushOnNewMessage;
exports.sendPushOnTaskUpdate = notifications.sendPushOnTaskUpdate;
exports.notifyAllOnNewTask = notifications.notifyAllOnNewTask;

// Escrow functions
exports.releaseEscrowOnComplete = escrow.releaseEscrowOnComplete;
exports.autoRefundExpiredEscrow = escrow.autoRefundExpiredEscrow;
