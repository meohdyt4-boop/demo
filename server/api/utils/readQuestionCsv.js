function parseRows(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')

  for (let index = 0; index < source.length; index++) {
    const character = source[index]
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        cell += '"'
        index++
      } else if (character === '"') {
        quoted = false
      } else {
        cell += character
      }
    } else if (character === '"' && cell.length === 0) {
      quoted = true
    } else if (character === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (character === '\n' || character === '\r') {
      row.push(cell.trim())
      cell = ''
      if (row.some(value => value !== '')) rows.push(row)
      row = []
      if (character === '\r' && source[index + 1] === '\n') index++
    } else {
      cell += character
    }
  }

  if (quoted) throw new Error('File CSV có dấu ngoặc kép chưa đóng.')
  row.push(cell.trim())
  if (row.some(value => value !== '')) rows.push(row)
  return rows
}

function normalizeHeader(value) {
  return value.trim().toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '')
}

export default function readQuestionCsv(text, subjectId) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('File CSV đang trống.')
  const rows = parseRows(text)
  if (rows.length < 2) throw new Error('CSV cần có dòng tiêu đề và ít nhất một câu hỏi.')

  const headers = rows[0].map(normalizeHeader)
  const column = (...names) => headers.findIndex(header => names.includes(header))
  const contentColumn = column('cauhoi', 'content', 'question')
  const optionColumns = ['a', 'b', 'c', 'd'].map(letter => column(letter))
  const answerColumn = column('dapan', 'dapandung', 'answer', 'correctanswer', 'correctanswers')
  const difficultyColumn = column('dokho', 'difficulty')
  const typeColumn = column('loai', 'type')
  const explanationColumn = column('giaithich', 'explanation')

  if (contentColumn < 0 || optionColumns.some(index => index < 0) || answerColumn < 0) {
    throw new Error('Thiếu cột bắt buộc. Dùng tiêu đề: Câu hỏi,A,B,C,D,Đáp án đúng; có thể thêm Độ khó,Loại,Giải thích.')
  }

  return rows.slice(1).map((values, index) => {
    const field = columnIndex => columnIndex < 0 ? '' : values[columnIndex] || ''
    const content = field(contentColumn)
    const options = optionColumns.map(field)
    const answers = [...new Set(field(answerColumn).toUpperCase().split(/[\s,;/|]+/).filter(Boolean))]
    const correctAnswers = answers.map(answer => 'ABCD'.indexOf(answer))
    const requestedType = field(typeColumn).toLocaleLowerCase('vi-VN')
    const type = requestedType
      ? (['multiple', 'nhieu', 'nhieudapan'].includes(normalizeHeader(requestedType)) ? 'multiple'
          : ['single', 'mot', 'motdapan'].includes(normalizeHeader(requestedType)) ? 'single' : '')
      : (correctAnswers.length > 1 ? 'multiple' : 'single')
    const difficultyValue = normalizeHeader(field(difficultyColumn) || 'medium')
    const difficulty = ({ easy: 'easy', de: 'easy', medium: 'medium', trungbinh: 'medium', hard: 'hard', kho: 'hard' })[difficultyValue]

    if (!content || options.some(option => !option) || !correctAnswers.length
      || correctAnswers.some(answer => answer < 0) || !type || !difficulty
      || (type === 'single' && correctAnswers.length !== 1)) {
      throw new Error(`Dữ liệu câu hỏi ở dòng ${index + 2} không hợp lệ.`)
    }

    return {
      subjectId,
      content,
      options,
      correctAnswers,
      difficulty,
      type,
      explanation: field(explanationColumn),
    }
  })
}
