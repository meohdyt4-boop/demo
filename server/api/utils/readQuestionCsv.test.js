import assert from 'node:assert/strict'
import test from 'node:test'
import readQuestionCsv from './readQuestionCsv.js'

test('reads CSV questions with quoted fields and multiple correct answers', () => {
  const csv = [
    'Câu hỏi,A,B,C,D,Đáp án đúng,Độ khó,Loại,Giải thích',
    '"Chọn, đáp án đúng",Một,Hai,Ba,Bốn,"A; C",Khó,"Nhiều đáp án","Giải thích, thêm"',
  ].join('\r\n')

  assert.deepEqual(readQuestionCsv(csv, 'subject-id'), [{
    subjectId: 'subject-id',
    content: 'Chọn, đáp án đúng',
    options: ['Một', 'Hai', 'Ba', 'Bốn'],
    correctAnswers: [0, 2],
    difficulty: 'hard',
    type: 'multiple',
    explanation: 'Giải thích, thêm',
  }])
})

test('rejects CSV without the required columns', () => {
  assert.throws(() => readQuestionCsv('Câu hỏi,A,B\nNội dung,1,2', 'subject-id'), /Thiếu cột bắt buộc/)
})

test('reports invalid question rows instead of partially importing', () => {
  const csv = 'Câu hỏi,A,B,C,D,Đáp án đúng\nNội dung,1,2,3,4,E'
  assert.throws(() => readQuestionCsv(csv, 'subject-id'), /dòng 2 không hợp lệ/)
})
