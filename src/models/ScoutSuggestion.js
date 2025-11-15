// models/ScoutSuggestion.js
import mongoose from 'mongoose';

const SuggestionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    projectId: { type: String, default: null },
    flowName: { type: String, required: true },
    suggestions: [
      {
        testCaseId: { type: String, required: true },
        title: { type: String, required: true },
        objective: { type: String, default: '' },
        preconditions: { type: [String], default: [] },
        steps: { type: [String], default: [] },
        expected: { type: String, default: '' },
        script: { type: String, default: '' },
        flowName: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.ScoutSuggestion ||
  mongoose.model('ScoutSuggestion', SuggestionSchema);
