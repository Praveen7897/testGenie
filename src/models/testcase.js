import mongoose from 'mongoose';

const TestCaseSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    requirement: { type: String, default: '' },
    testCases: [
      {
        testCaseId: { type: String, required: true },
        title: { type: String, default: '' },
        objective: { type: String, default: '' },
        preconditions: { type: [String], default: [] },
        steps: { type: [String], default: [] },
        expected: { type: String, default: '' },
        script: { type: String, default: '' },
        flowName: { type: String, default: '' },
        source: { type: String, enum: ['manual', 'ai'], default: 'ai' }, // ✅ new field
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Keep model export compatible with hot reload in Next.js
export default mongoose.models.TestCase ||
  mongoose.model('TestCase', TestCaseSchema);
