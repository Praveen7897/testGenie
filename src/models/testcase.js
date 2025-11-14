import mongoose from 'mongoose';

const TestCaseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: function () {
        return !this.projectId; // required if projectId is not present
      },
    },
    projectId: {
      type: String,
      required: function () {
        return !this.userId; // required if userId is not present
      },
      default: null,
    },
    requirement: { type: String, default: '' },
    testCases: [
      {
        testCaseId: { type: String, required: true },
        title: { type: String, required: true },
        objective: { type: String, default: '' },
        preconditions: { type: [String], default: [] },
        steps: { type: [String], default: [] },
        expected: { type: String, default: '' },
        script: { type: String, default: '' },
        flowName: { type: String, default: '' },
        source: { type: String, enum: ['manual', 'ai'], default: 'ai' },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.TestCase ||
  mongoose.model('TestCase', TestCaseSchema);
