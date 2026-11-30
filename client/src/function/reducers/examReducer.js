export default function examReducer(state, action) {
  switch (action.type) {
    case 'set':
      return { ...state, [action.questionId]: action.optionIndex }
    case 'toggle': {
      const current = Array.isArray(state[action.questionId])
        ? state[action.questionId]
        : []
      const selected = current.includes(action.optionIndex)
        ? current.filter(optionIndex => optionIndex !== action.optionIndex)
        : [...current, action.optionIndex].sort((a, b) => a - b)
      return selected.length
        ? { ...state, [action.questionId]: selected }
        : (() => {
            const next = { ...state }
            delete next[action.questionId]
            return next
          })()
    }
    case 'clear': {
      const next = { ...state }
      delete next[action.questionId]
      return next
    }
    default:
      return state
  }
}
