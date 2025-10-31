import mongoose from 'mongoose';

const TestCaseSchema = new mongoose.Schema(
  {
    userId: String,
    requirement: String,
    testCases: [
      {
        testCaseId: { type: String, required: true },
        title: String,
        steps: [String],
        expected: String,
        script: String,
        flowName: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.TestCase ||
  mongoose.model('TestCase', TestCaseSchema);
