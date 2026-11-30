import ExcelJS from 'exceljs'

const philosophyHeaders = ['STT', 'Chương', 'Chủ đề', 'Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án', 'Giải thích']
const mathHeaders = ['STT', 'Chủ đề', 'Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng', 'Bạn chọn (A/B/C/D)', 'Kết quả', 'Giải thích']
const answerLetters = ['A', 'B', 'C', 'D']

function cellText(value) {
  if (value && typeof value === 'object') {
    if (Array.isArray(value.richText)) return value.richText.map(part => part.text).join('').trim()
    if (value.text !== undefined) return String(value.text).trim()
    if (value.result !== undefined) return String(value.result).trim()
  }
  return String(value ?? '').trim()
}

function headersMatch(actual, expected) {
  return expected.every((header, index) => actual[index] === header)
}

export default async function readExamWorkbook(buffer, subjectName) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)
  const sheet = workbook.getWorksheet('Câu hỏi')
  if (!sheet) throw new Error('File Excel cần có sheet tên "Câu hỏi".')

  const headerRow = sheet.getRow(1)
  const actualHeaders = Array.from({ length: 11 }, (_, index) => cellText(headerRow.getCell(index + 1).value))
  const isPhilosophyFormat = headersMatch(actualHeaders, philosophyHeaders)
  const isMathFormat = headersMatch(actualHeaders, mathHeaders)
  if (!isPhilosophyFormat && !isMathFormat) {
    throw new Error('Cấu trúc cột không đúng. Hãy dùng mẫu Excel câu hỏi Toán hoặc Triết hiện có.')
  }

  const questions = []
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber)
    if (!cellText(row.getCell(1).value)) continue

    const questionNumber = Number(cellText(row.getCell(1).value))
    const chapter = isPhilosophyFormat
      ? cellText(row.getCell(2).value)
      : subjectName
    const topic = cellText(row.getCell(isPhilosophyFormat ? 3 : 2).value)
    const content = cellText(row.getCell(isPhilosophyFormat ? 4 : 3).value)
    const firstOptionColumn = isPhilosophyFormat ? 5 : 4
    const options = Array.from({ length: 4 }, (_, index) => cellText(row.getCell(firstOptionColumn + index).value))
    const answerColumn = isPhilosophyFormat ? 9 : 8
    const answerTokens = cellText(row.getCell(answerColumn).value)
      .toUpperCase()
      .split(/[\s,;/|]+/)
      .filter(Boolean)
    const correctAnswers = [...new Set(answerTokens.map(answer => answerLetters.indexOf(answer)))]
    const explanation = cellText(row.getCell(isPhilosophyFormat ? 10 : 11).value)

    if (!Number.isInteger(questionNumber) || !content || options.some(option => !option)
      || correctAnswers.length === 0 || correctAnswers.some(answer => answer < 0)) {
      throw new Error(`Dữ liệu câu hỏi ở dòng ${rowNumber} thiếu nội dung, lựa chọn hoặc đáp án hợp lệ.`)
    }

    questions.push({
      questionNumber,
      chapter,
      topic,
      content,
      options,
      correctAnswers,
      explanation,
      difficulty: 'medium',
      type: correctAnswers.length > 1 ? 'multiple' : 'single',
    })
  }

  if (!questions.length) throw new Error('File Excel không có câu hỏi để nhập.')
  return questions
}
