import assert from 'node:assert/strict'
import test from 'node:test'
import ExcelJS from 'exceljs'
import readExamWorkbook from './readExamWorkbook.js'

async function createWorkbookBuffer(headers, row) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Câu hỏi')
  sheet.addRow(headers)
  sheet.addRow(row)
  return Buffer.from(await workbook.xlsx.writeBuffer())
}

test('reads workbook questions with multiple correct answers', async () => {
  const buffer = await createWorkbookBuffer(
    ['STT', 'Chương', 'Chủ đề', 'Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án', 'Giải thích'],
    [1, 'Chương 1', 'Chủ đề 1', 'Câu hỏi?', 'Một', 'Hai', 'Ba', 'Bốn', 'A; C', 'Lời giải'],
  )

  assert.deepEqual(await readExamWorkbook(buffer, 'Môn học'), [{
    questionNumber: 1,
    chapter: 'Chương 1',
    topic: 'Chủ đề 1',
    content: 'Câu hỏi?',
    options: ['Một', 'Hai', 'Ba', 'Bốn'],
    correctAnswers: [0, 2],
    explanation: 'Lời giải',
    difficulty: 'medium',
    type: 'multiple',
  }])
})

test('rejects workbooks without the required question sheet', async () => {
  const workbook = new ExcelJS.Workbook()
  workbook.addWorksheet('Sheet1')
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer())

  await assert.rejects(readExamWorkbook(buffer, 'Môn học'), /sheet tên "Câu hỏi"/)
})
