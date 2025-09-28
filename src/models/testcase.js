import mongoose from 'mongoose';

const TestCaseSchema = new mongoose.Schema({
  userId: String,
  requirement: String,
  testCases: [
    {
      testCaseId: { type: String, required: true },
      title: String,
      steps: [String],
      expected: String,
      script: String,
    },
  ],
});

export default mongoose.models.TestCase ||
  mongoose.model('TestCase', TestCaseSchema);
