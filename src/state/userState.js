/**
 * Simple in-memory state management for users.
 */

const userStates = new Map();

function getUserState(chatId) {
  if (!userStates.has(chatId)) {
    userStates.set(chatId, {
      chatId,
      step: 'IDLE',
      jobDescription: null,
      resumeText: null,
      analysis: null
    });
  }
  return userStates.get(chatId);
}

function updateUserState(chatId, updates) {
  const currentState = getUserState(chatId);
  userStates.set(chatId, { ...currentState, ...updates });
}

function clearUserState(chatId) {
  userStates.delete(chatId);
}

module.exports = {
  getUserState,
  updateUserState,
  clearUserState
};
